import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { dispatch } from '../plugins/aa-model-selector/scripts/selector.mjs';
import { classify } from '../plugins/aa-model-selector/scripts/route.mjs';

const root = fileURLToPath(new URL('../plugins/aa-model-selector/', import.meta.url));
const run = (script, args, input, env = {}) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], {
  encoding: 'utf8', input, env: { ...process.env, CODEX_HOME: join(root, '../../test/fixtures/catalog'),
    AA_ECO: '0', AA_NO_FABLE: '0', ...env },
});
const pick = (...args) => {
  const result = run('pick.mjs', args);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
};

test('a new assignment needs its own pair, including fallback and effort', () => {
  const plan = pick('codex', 'debug', '--dispatch');
  assert.deepEqual(plan, { task: 'debug', action: 'spawn', fallback: true,
    fields: { model: 'gpt-6.2-astra', reasoning_effort: 'high', fork_turns: 'none' } });
  const decide = (...args) => pick('codex', 'debug', '--dispatch', '--confirmed', ...args).action;
  assert.equal(decide('gpt-6.2-astra', 'high'), 'reuse');
  assert.equal(decide('gpt-6.2-astra', 'medium'), 'spawn');
  assert.equal(decide('gpt-6.3-astra', 'high'), 'spawn');
  assert.equal(pick('codex', 'code', '--dispatch', '--confirmed', 'gpt-6.2-astra', 'high').action, 'spawn');
  assert.equal(pick('codex', 'debug', '--dispatch', '--eco').fields.model, 'gpt-6.2-sol');
});

test('unknown or unsupported settings never approve reuse', () => {
  assert.equal(dispatch('codex', 'code', {}, { model: 'gpt-6.2-sol', effort: 'medium' }).action, 'verify');
  assert.equal(dispatch('codex', 'code', { available: new Map() }).action, 'local');
  assert.equal(run('pick.mjs', ['codex', 'architecture', '--dispatch']).status, 3);
  for (const args of [[], ['code', '--confirmed', 'model'], ['nonsense']]) {
    assert.equal(run('pick.mjs', ['codex', '--dispatch', ...args]).status, 2);
  }
  assert.deepEqual(pick('claude', 'debug', '--dispatch', '--no-fable').fields, { model: 'opus', effort: 'high' });
  const envPlan = run('pick.mjs', ['claude', 'debug', '--dispatch'], '', { AA_NO_FABLE: '1' });
  assert.equal(JSON.parse(envPlan.stdout).fields.model, 'opus');
  assert.equal(pick('claude', 'code', '--dispatch', '--confirmed', 'opus', 'medium').action, 'reuse');
});

test('each reuse hook selects for the new assignment without changing an existing session', () => {
  const config = JSON.parse(readFileSync(join(root, 'hooks/hooks.json'), 'utf8'));
  const matcher = new RegExp(config.hooks.PreToolUse[0].matcher);
  for (const name of ['followup_task', 'collaboration.followup_task', 'multi_agent.followup_task', 'Agent', 'Task']) {
    assert.ok(matcher.test(name));
    const message = '逐帧审查动画 private-task-123';
    const tool_input = name.endsWith('followup_task') ? { target: 'id', message } : { resume: 'id', prompt: message };
    const { stdout } = run('pre-spawn.mjs', [], JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: name, tool_input }));
    const hook = JSON.parse(stdout).hookSpecificOutput;
    assert.match(hook.additionalContext, /"task":"visual"/);
    assert.doesNotMatch(stdout, /private-task-123|updatedInput|permissionDecision/);
  }
  assert.equal(classify('请直接编辑文件'), 'code');
  assert.equal(classify('Frame-by-frame review of the sprint animation'), 'visual');
  assert.ok(!matcher.test('mcp__other__followup_task'));
});

test('the dispatch rule reaches both hosts even with a preexisting table', () => {
  for (const host of ['claude', 'codex']) {
    const { stdout } = run('start.mjs', [], '', { PLUGIN_ROOT: host === 'codex' ? root : '',
      CLAUDE_CONFIG_DIR: join(root, '../../test/fixtures/catalog') });
    assert.ok(stdout.includes('pick.mjs" ' + host + ' TASK --dispatch'));
    assert.match(stdout, /followup_task.*--confirmed.*action=reuse.*unverified/);
  }
});
