import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const load = name => JSON.parse(readFileSync(new URL('../data/' + name, import.meta.url), 'utf8'));
export const picks = load('picks.json');
const models = Object.values(load('codex.json').models);

export function catalog(env = process.env) {
  const dir = env.CODEX_HOME || join(homedir(), '.codex');
  try {
    const { models } = JSON.parse(readFileSync(join(dir, 'models_cache.json'), 'utf8'));
    if (!Array.isArray(models)) return null;
    return new Map(models.filter(m => m.visibility === 'list').map(m =>
      [m.slug, new Set(m.supported_reasoning_levels.map(level => level.effort))]));
  } catch { return null; }
}

const ecoPicks = load('eco.json');

function preset(key, eco) {
  if (!Object.hasOwn(picks, key)) throw new Error('Unknown task. Choose ' + Object.keys(picks).join(', '));
  return eco ? { ...picks[key], ...ecoPicks[key] } : picks[key];
}

export function select(host, key, { available = null, noFable = false, eco = false } = {}) {
  const row = preset(key, eco);
  if (host === 'claude') return noFable && row.claude.startsWith('fable ') && row.alternate ? row.alternate : row.claude;
  if (host !== 'codex') throw new Error('Choose claude or codex.');
  if (!available) return row.codex;
  const [preferred, effort] = row.codex.split(' ');
  // Stay within the requested effort, preferring the same model family.
  const family = preferred.split('-').at(-1);
  const same = models.filter(name => name.endsWith('-' + family));
  const model = [preferred, ...same, ...models].find(name => available.get(name)?.has(effort));
  return model ? model + ' ' + effort : null;
}

export function recommendations(host, options, keys = Object.keys(picks)) {
  const lines = [];
  if (options.eco) lines.push('Eco mode. Keep planning and final review in the main chat. For authorized code changes, give the implementer a scoped plan and acceptance tests. Review the diff and test results. Reclassify failures as debugging before retrying.');
  if (host === 'codex' && !options.available) lines.push('Account catalog unavailable. Check these suggestions in /model.');
  for (const key of keys) {
    const result = select(host, key, options);
    const fallback = result && result !== preset(key, options.eco)[host] ? ' (fallback)' : '';
    lines.push(picks[key].task + ' — ' + (result || 'no compatible preset') + fallback);
  }
  return lines.join('\n');
}

// Only host-confirmed settings for the specific agent are eligible for reuse.
// A requested model, profile name or previous recommendation is insufficient.
export function dispatch(host, task, options = {}, confirmed = null) {
  const pair = select(host, task, options);
  if (!pair) return { task, action: 'local', reason: 'no compatible preset' };
  const [model, effort] = pair.split(' ');
  const fields = host === 'codex'
    ? { model, reasoning_effort: effort, fork_turns: 'none' }
    : { model, effort };
  const fallback = pair !== preset(task, options.eco)[host];
  const verify = host === 'codex' && !options.available;
  const match = confirmed?.model === model && confirmed?.effort === effort;
  const action = verify ? 'verify' : match ? 'reuse' : 'spawn';
  return { task, action, fallback, fields };
}
