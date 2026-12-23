import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { catalog, recommendations } from './selector.mjs';

const host = process.env.PLUGIN_ROOT ? 'codex' : 'claude';
function hasClaudePicks() {
  const dir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
  try { return readFileSync(join(dir, 'CLAUDE.md'), 'utf8').includes('<!-- model-picks'); }
  catch { return false; }
}

const picker = fileURLToPath(new URL('./pick.mjs', import.meta.url)).replaceAll('\\', '/');
console.log(`AA Model Selector: before each independently authorized subagent launch, retry, followup_task or resume, run node "${picker}" ${host} TASK --dispatch for the new deliverable. Use the returned fields on a fresh independent launch. Only pass --confirmed MODEL EFFORT from host evidence for that agent. Reuse requires action=reuse. For unknown or mismatched settings start fresh. For verify check live availability first. For local or failed selection do the work locally. Verify actual model and effort after launch or report unverified. Preserve explicit choices, required history, profiles and the main chat. This never authorizes delegation.`);
if (host === 'codex') {
  console.log('For independent spawn_agent tasks, include the necessary context in message and use fork_turns="none" when supported. Set model and reasoning_effort only where the host permits overrides and the pair is available. Full-history forks inherit the parent settings. Keep them when the task needs that history.');
} else {
  console.log('For new non-fork Agent calls use model and effort. Preserve custom agent settings.');
}
const eco = process.env.AA_ECO === '1';
const noFable = host === 'claude' && process.env.AA_NO_FABLE === '1';
if (host === 'codex' || eco || noFable || !hasClaudePicks()) {
  console.log(recommendations(host, { available: host === 'codex' ? catalog() : null, noFable, eco }));
}
