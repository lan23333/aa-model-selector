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

if (host === 'codex' || !hasClaudePicks()) {
  console.log('AA Model Selector recommendations for ' + host + '. Use only when choosing a model is permitted or requested. Respect explicit choices. This does not switch the current session.');
  console.log(recommendations(host, { available: host === 'codex' ? catalog() : null }));
}
