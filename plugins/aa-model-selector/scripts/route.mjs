import { select, dispatch } from './selector.mjs';

// The parent normally supplies a semantic pick. These rules handle omitted fields.
// Match the assignment before pasted logs, examples or file content.
const rules = [
  ['terminal', /(?:terminal|shell|cli|终端|命令行).{0,45}(?:repeatedly failed|still failing|failed again|多次失败|仍然失败)/i],
  ['unresolved', /(?:unresolved after|still (?:unresolved|failing) after|failed (?:multiple|several) attempts|多次尝试.*(?:未解决|失败)|反复排查.*无果)/i],
  ['read', /^(?:please |请)?(?:read\b|summari[sz]e\b|digest\b|阅读|总结|概括|归纳)/i],
  ['search', /^(?:please |请)?(?:list\b|locate\b|find (?:all|every|where|references|files)\b|search (?:for|the repo)\b|grep\b|查找|列出|定位文件|搜索)/i],
  ['debug', /\b(?:debug|diagnose|troubleshoot|root cause|intermittent|flaky|regression|deadlock|race condition|investigate (?:a |the )?(?:failure|bug|crash))\b|排查|调试|诊断|根因|偶发|死锁|崩溃|失败原因/i],
  ['architecture', /\b(?:architect(?:ure|ural)?|system design|design (?:a |the )?(?:schema|algorithm|protocol|migration|api))\b|架构|系统设计|设计算法|设计接口/i],
  ['visual', /\b(?:screenshot|rendered image|visual review|visual regression|pixel comparison|video review|frame.by.frame review)s?\b|截图|渲染图|视觉审查|视觉复核|逐帧|视频审查|慢放|动画审查/i],
  ['research', /\b(?:research|fact.check|verify (?:facts|sources)|compare sources)\b|调研|核实|查证/i],
  ['final', /\b(?:proofread|finali[sz]e|final (?:document|draft|report|spec))\b|定稿|校对|审阅终稿/i],
  ['draft', /\b(?:draft|write (?:a |the )?(?:spec|report|proposal|documentation|readme))\b|起草|撰写|写文档/i],
  ['implement', /\b(?:complex implementation|multi[- ](?:module|service|package)|cross[- ](?:cutting|service)|end.to.end implementation|refactor across)\b|跨模块|跨服务|复杂实现|大规模重构/i],
  ['script', /\b(?:script|one.liner|shell utility)\b|脚本/i],
  ['tools', /\b(?:batch processing|multi.step|automation|pipeline|mcp calls)\b|批处理|流水线|多步操作/i],
  ['code', /\b(?:implement|refactor|fix|patch|unit tests?|code review|edit (?:the |a )?(?:file|code)|review (?:the )?(?:code|diff|pr)|add (?:a |the )?(?:test|feature|validation))\b|实现|修复|重构|单元测试|代码审查|审查代码|(?:编辑|修改|改动)(?:文件|代码)/i],
  ['read', /\b(?:summari[sz]e|read (?:the )?(?:logs|docs|pdf)|extract key points)\b|读日志|总结|概括/i],
  ['search', /\b(?:find|locate|lookup|search|grep|rename|typo|list files)\b|查找|搜索|重命名|错别字/i],
];

export function classify(task) {
  const text = task.trim().split(/\r?\n\s*\r?\n|```/, 1)[0].slice(0, 600);
  return rules.find(([, pattern]) => pattern.test(text))?.[0];
}

const codexNames = new Set(['spawn_agent', 'collaboration.spawn_agent', 'multi_agent.spawn_agent']);
const claudeNames = new Set(['Agent', 'Task']);

export function route(event, options = {}) {
  const { tool_name: name, tool_input: input } = event ?? {};
  const codex = codexNames.has(name);
  if (!codex && !claudeNames.has(name)) return;
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  if (event.hook_event_name !== 'PreToolUse' || event.agent_id || input.resume || input.fork_context || input.fork) return;
  if (input.model != null || input.reasoning_effort != null || input.effort != null) return;

  let task;
  if (codex) {
    // v2 defaults to a full-history fork. Never discard history to enable routing.
    if ((input.task_name != null || input.fork_turns != null) && input.fork_turns !== 'none') return;
    if (!options.available || ![undefined, null, 'default', 'worker', 'explorer'].includes(input.agent_type)) return;
    task = input.message ?? input.items?.find?.(item => item?.type === 'text')?.text;
  } else {
    if (![undefined, null, 'general-purpose', 'Explore', 'Plan'].includes(input.subagent_type)) return;
    task = input.prompt;
  }
  if (typeof task !== 'string' || !task.trim()) return;
  const key = classify(task) ?? (typeof input.description === 'string' && classify(input.description));
  if (!key) return;
  const pick = select(codex ? 'codex' : 'claude', key, options);
  if (!pick) return;
  const [model, effort] = pick.split(' ');
  const updatedInput = { ...input, model, [codex ? 'reasoning_effort' : 'effort']: effort };
  // Codex requires "allow" for updatedInput. Claude keeps normal permission handling.
  return { hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    ...(codex ? { permissionDecision: 'allow' } : {}),
    updatedInput,
  } };
}

// Existing sessions have no writable model fields. The caller must check
// actual settings before invoking these tools. Never forge an allow decision.
export function reuseContext(event, options = {}) {
  const { tool_name: name, tool_input: input } = event ?? {};
  if (event?.hook_event_name !== 'PreToolUse' || !input || event.agent_id) return;
  const codex = ['followup_task', 'collaboration.followup_task', 'multi_agent.followup_task'].includes(name);
  if (!codex && !(claudeNames.has(name) && input.resume)) return;
  const message = codex ? input.message : input.prompt;
  if (typeof message !== 'string' || !message.trim()) return;
  const task = classify(message);
  const plan = task && dispatch(codex ? 'codex' : 'claude', task, options);
  const detail = plan ? JSON.stringify(plan) : 'Classify this task with pick.mjs before dispatch.';
  return { hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    additionalContext: 'AA Model Selector: require host-confirmed model and effort for reuse. ' +
      'Without a verified match, assign new work to a fresh independent agent. ' + detail,
  } };
}
