import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
    const data = readFileSync(join(root, 'data', 'aa-' + host + '-2026-12-21.md'), 'utf8').toLowerCase();
    for (const eco of [false, true]) for (const key of Object.keys(picks)) {
      const pick = select(host, key, { eco });
      assert.ok(data.includes('|' + pick + '|'), pick);
      const alternate = select(host, key, { eco, noFable: true });
      assert.ok(!alternate.includes('fable') && data.includes('|' + alternate + '|'));
    }
  }
});

test('Eco picker and hooks share presets and preserve non-Fable overrides', () => {
  const run = (...args) => execFileSync(process.execPath, [join(root, 'scripts/pick.mjs'), ...args], {
    encoding: 'utf8', env: { ...process.env, AA_ECO: '0', CODEX_HOME: join(root, '../../test/fixtures/missing') },
  });
  assert.match(run('claude', 'code'), /opus medium/);
  assert.match(run('claude', 'code', '--eco'), /haiku xhigh/);
  const implementation = run('claude', '--eco', 'implement', '--no-fable');
  assert.match(implementation, /opus medium/);
  assert.doesNotMatch(implementation, /fallback/);
  assert.match(run('claude', 'debug', '--eco', '--no-fable'), /opus high .*fallback/);
  assert.match(run('codex', 'script', '--eco'), /gpt-6.1-terra medium/);
  assert.match(run('codex', 'code', '--eco'), /gpt-6.2-sol medium/);
  assert.match(run('codex', 'implement', '--eco'), /gpt-6.3-astra medium/);
});

test('unsupported effort and missing models yield an explicit fallback or no preset', () => {
  const available = new Map([['gpt-6.3-astra', new Set(['low'])], ['gpt-6.2-astra', new Set(['high'])]]);
  assert.equal(select('codex', 'debug', { available }), 'gpt-6.2-astra high');
  assert.match(recommendations('codex', { available }, ['debug']), /fallback/);
  assert.equal(select('codex', 'architecture', { available }), null);
  assert.throws(() => select('codex', 'constructor'), /Unknown task/);
});

test('session hook isolates providers, filters hidden models and respects existing Claude rules', () => {
  const fixture = join(root, '../../test/fixtures/catalog');
  const empty = join(root, '../../test/fixtures/missing');
  const run = (host, dir = empty, AA_ECO = '') => execFileSync(process.execPath, [join(root, 'scripts/start.mjs')], {
    encoding: 'utf8', env: { ...process.env, AA_ECO, CODEX_HOME: dir, CLAUDE_CONFIG_DIR: dir, AA_NO_FABLE: '',
      PLUGIN_ROOT: host === 'codex' ? root : '' }
  });
  assert.match(run('claude', fixture, '1'), /haiku xhigh/);
  assert.match(run('claude'), /opus medium/);
  const existing = run('claude', fixture);
  assert.match(existing, /before each independently authorized subagent launch/);
  assert.doesNotMatch(existing, /opus medium/);
  assert.match(run('codex'), /fork_turns="none"/);
  assert.match(run('codex'), /catalog unavailable/);
  const output = run('codex', fixture);
  assert.match(output, /gpt-6.2-sol medium/);
  assert.doesNotMatch(output, /6\.3-astra|opus/);
});
