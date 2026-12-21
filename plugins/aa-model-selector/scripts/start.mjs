import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { catalog, recommendations } from './selector.mjs';

const host = process.env.PLUGIN_ROOT ? 'codex' : 'claude';
function hasClaudePicks() {
  const dir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
  try { return readFileSync(join(dir, 'CLAUDE.md'), 'utf8').includes('<!-- model-picks'); }
  catch { return false; }
}

// Existing Claude tables suppress duplicate rows only. Always supply the dispatch rule.
console.log('AA Model Selector: before each independently authorized subagent launch, classify the delegated task by its actual deliverable. Use the corresponding model and effort below or in your existing model-picks table. Preserve explicit settings and agent profiles. This rule never authorizes delegation. Keep the main chat unchanged.');
if (host === 'codex') {
  console.log('For independent spawn_agent tasks, include the necessary context in message and use fork_turns="none" when supported. Set model and reasoning_effort only where the host permits overrides and the pair is available. Full-history forks inherit the parent settings. Keep them when the task needs that history.');
} else {
  console.log('For new non-fork Agent calls use model and effort. Preserve existing sessions and custom agent settings.');
}
const eco = process.env.AA_ECO === '1';
const noFable = host === 'claude' && process.env.AA_NO_FABLE === '1';
if (host === 'codex' || eco || noFable || !hasClaudePicks()) {
  console.log(recommendations(host, { available: host === 'codex' ? catalog() : null, noFable, eco }));
}
