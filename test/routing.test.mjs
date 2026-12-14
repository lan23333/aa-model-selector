import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, route } from '../plugins/aa-model-selector/scripts/route.mjs';
import { picks } from '../plugins/aa-model-selector/scripts/selector.mjs';

const root = fileURLToPath(new URL('../plugins/aa-model-selector/', import.meta.url));
const event = (tool_name, tool_input) => ({ hook_event_name: 'PreToolUse', tool_name, tool_input });
const independent = { task_name: 'investigate', message: '排查支付接口偶发超时', fork_turns: 'none' };
const options = { available: new Map([['gpt-6.3-astra', new Set(['high'])]]) };

test('the fallback recognizes all task categories in English and Chinese', () => {
  const examples = {
    search: ['Find all references to API keys', '列出所有接口'],
    read: ['Summarize these logs\n\nDebug a deadlock', '阅读日志并总结故障'],
    tools: ['Run a multi-step pipeline', '批处理这些文件'],
    script: ['Write a small script', '写一个脚本'],
    code: ['Implement unit tests', '为订单添加单元测试'],
    implement: ['Implement a cross-service refactor', '实现跨模块的会话管理'],
    debug: ['Find the root cause of a flaky test', '排查内存泄漏'],
    research: ['Research optimal settings', '核实来源'],
    draft: ['Draft a report', '起草产品文案'],
    final: ['Proofread the final report', '校对最终版本'],
    architecture: ['Design an API architecture', '设计系统架构'],
    visual: ['Review these screenshots', '检查截图'],
    terminal: ['Shell command still failing', '终端操作多次失败'],
    unresolved: ['Still unresolved after several attempts', '多次尝试仍未解决'],
  };
  assert.deepEqual(Object.keys(examples), Object.keys(picks));
  for (const [key, tasks] of Object.entries(examples)) {
    for (const task of tasks) assert.equal(classify(task), key, task);
  }
});

test('Codex only updates independent launches and keeps the other fields intact', () => {
  for (const name of ['spawn_agent', 'collaboration.spawn_agent', 'multi_agent.spawn_agent']) {
    const input = { ...independent, service_tier: 'default' };
    assert.deepEqual(route(event(name, input), options), { hookSpecificOutput: {
      hookEventName: 'PreToolUse', permissionDecision: 'allow',
      updatedInput: { ...input, model: 'gpt-6.3-astra', reasoning_effort: 'high' },
    } });
  }
  const legacy = { items: [{ type: 'text', text: 'Diagnose this regression' }], fork_context: false };
  assert.equal(route(event('spawn_agent', legacy), options).hookSpecificOutput.updatedInput.model, 'gpt-6.3-astra');
});

test('Claude uses its own aliases and leaves permission handling to the host', () => {
  const input = { prompt: 'Debug an intermittent error', run_in_background: true, isolation: 'worktree' };
  for (const name of ['Agent', 'Task']) {
    assert.deepEqual(route(event(name, input)), { hookSpecificOutput: {
      hookEventName: 'PreToolUse', updatedInput: { ...input, model: 'fable', effort: 'low' },
    } });
  }
  assert.equal(route(event('Agent', input), { noFable: true }).hookSpecificOutput.updatedInput.model, 'opus');
});

test('never replace explicit choices, full history, named profiles or unrelated tools', () => {
  for (const patch of [{ model: 'custom' }, { reasoning_effort: 'low' }, { fork_turns: 'all' },
    { fork_turns: undefined }, { fork_context: true }, { agent_type: 'reviewer' }]) {
    assert.equal(route(event('spawn_agent', { ...independent, ...patch }), options), undefined);
  }
  for (const patch of [{ model: 'haiku' }, { effort: 'max' }, { resume: 'id' }, { fork: true },
    { subagent_type: 'custom' }, { prompt: 'Do the thing' }]) {
    assert.equal(route(event('Agent', { prompt: 'Diagnose a deadlock', ...patch })), undefined);
  }
  for (const name of ['Bash', 'mcp__other__spawn_agent', 'followup_task']) {
    assert.equal(route(event(name, independent), options), undefined);
  }
  assert.equal(route(event('spawn_agent', independent)), undefined);
  assert.equal(route(event('spawn_agent', independent), { available: new Map() }), undefined);
  assert.equal(route({ ...event('spawn_agent', independent), agent_id: 'child' }, options), undefined);
  assert.equal(route({ ...event('spawn_agent', independent), hook_event_name: 'PostToolUse' }, options), undefined);
});

test('registered command uses the local catalog and leaves malformed input alone', t => {
  const home = mkdtempSync(join(tmpdir(), 'aa-route-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const config = JSON.parse(readFileSync(join(root, 'hooks/hooks.json'), 'utf8')).hooks.PreToolUse[0];
  assert.match('spawn_agent', new RegExp(config.matcher));
  assert.match('Agent', new RegExp(config.matcher));
  assert.doesNotMatch('mcp__server__Agent', new RegExp(config.matcher));
  const script = config.hooks[0].command.match(/\/scripts\/([a-z-]+\.mjs)/)[1];
  const run = input => execFileSync(process.execPath, [join(root, 'scripts', script)], {
    input, encoding: 'utf8', env: { ...process.env, CODEX_HOME: home },
  });
  assert.equal(run('invalid'), '');
  const request = JSON.stringify(event('spawn_agent', independent));
  assert.equal(run(request), '');
  writeFileSync(join(home, 'models_cache.json'), JSON.stringify({ models: [
    { slug: 'gpt-6.3-astra', visibility: 'hide', supported_reasoning_levels: [{ effort: 'high' }] },
    { slug: 'gpt-6.2-astra', visibility: 'list', supported_reasoning_levels: [{ effort: 'high' }] },
  ] }));
  assert.deepEqual(JSON.parse(run(request)).hookSpecificOutput.updatedInput,
    { ...independent, model: 'gpt-6.2-astra', reasoning_effort: 'high' });
});
