import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { select, picks, recommendations } from '../plugins/aa-model-selector/scripts/selector.mjs';

const root = fileURLToPath(new URL('../plugins/aa-model-selector/', import.meta.url));
const json = file => JSON.parse(readFileSync(join(root, file), 'utf8'));

test('each marketplace resolves the same plugin version and both skills', () => {
  const manifest = json('plugin.json');
  assert.equal(manifest.extensions['com.openai'].hooks, './hooks/hooks.json');
  assert.equal(json('.claude-plugin/plugin.json').version, manifest.version);
  for (const file of ['.agents/plugins/marketplace.json', '.claude-plugin/marketplace.json']) {
    const [entry] = json('../../' + file).plugins;
    if (entry.version) assert.equal(entry.version, manifest.version);
    assert.equal(entry.name, manifest.name);
    assert.equal(entry.source.path || entry.source, './plugins/' + manifest.name);
  }
  for (const name of ['pick', 'refresh']) {
    assert.ok(readFileSync(join(root, 'skills', name, 'SKILL.md'), 'utf8').includes('name: ' + name));
  }
});

test('the seven ChatGPT presets match the requested efforts', () => {
  const expected = { search: 'gpt-6-luna medium', read: 'gpt-6-luna high', code: 'gpt-6.2-sol medium',
    implement: 'gpt-6.3-astra medium', debug: 'gpt-6.3-astra high',
    architecture: 'gpt-6.3-astra xhigh', unresolved: 'gpt-6.3-astra max' };
  for (const [key, pick] of Object.entries(expected)) assert.equal(select('codex', key), pick);
});

test('presets have a benchmark row and a non-Fable path', () => {
  for (const host of ['codex', 'claude']) {
    const data = readFileSync(join(root, 'data', 'aa-' + host + '-2026-12-14.md'), 'utf8').toLowerCase();
    for (const key of Object.keys(picks)) {
      const pick = select(host, key);
      assert.ok(data.includes('|' + pick + '|'), pick);
      const alternate = select(host, key, { noFable: true });
      assert.ok(!alternate.includes('fable') && data.includes('|' + alternate + '|'));
    }
  }
});

test('unsupported effort and missing models yield an explicit fallback or no preset', () => {
  const available = new Map([['gpt-6.3-astra', new Set(['low'])], ['gpt-6.2-astra', new Set(['high'])]]);
  assert.equal(select('codex', 'debug', { available }), 'gpt-6.2-astra high');
  assert.match(recommendations('codex', { available }, ['debug']), /fallback/);
  assert.equal(select('codex', 'architecture', { available }), null);
  assert.throws(() => select('codex', 'constructor'), /Unknown task/);
});

test('session hook isolates providers, filters hidden models and respects existing Claude rules', t => {
  const dir = mkdtempSync(join(tmpdir(), 'aa-selector-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (host) => execFileSync(process.execPath, [join(root, 'scripts/start.mjs')], {
    encoding: 'utf8', env: { ...process.env, CODEX_HOME: dir, CLAUDE_CONFIG_DIR: dir, AA_NO_FABLE: '',
      PLUGIN_ROOT: host === 'codex' ? root : '' }
  });
  assert.match(run('claude'), /opus medium/);
  writeFileSync(join(dir, 'CLAUDE.md'), '<!-- model-picks: short form -->');
  const existing = run('claude');
  assert.match(existing, /before each independently authorized subagent launch/);
  assert.doesNotMatch(existing, /opus medium/);
  assert.match(run('codex'), /fork_turns="none"/);
  assert.match(run('codex'), /catalog unavailable/);
  writeFileSync(join(dir, 'models_cache.json'), JSON.stringify({ models:
    ['gpt-6.3-astra', 'gpt-6.2-sol'].map((slug, i) => ({ slug, visibility: i ? 'list' : 'hide',
      supported_reasoning_levels: [{ effort: 'medium' }] })) }));
  const output = run('codex');
  assert.match(output, /gpt-6.2-sol medium/);
  assert.doesNotMatch(output, /astra|opus/);
});
