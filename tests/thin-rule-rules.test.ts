import { existsSync, readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const rulesPath = new URL('../THIN_RULE.md', import.meta.url);

test('Thin Rule agent rules are installed at the repository root', () => {
  assert.equal(existsSync(rulesPath), true);
});

test('Thin Rule rules state the frozen typography and visual constraints', () => {
  const rules = readFileSync(rulesPath, 'utf8');
  for (const phrase of [
    'serif version is the default',
    'ET Book',
    'Archivo',
    'Courier New',
    'Courier Prime',
    'thin rules',
    'square corners',
    'paper and ink',
    'mono for data',
    'restrained signal color',
    'decorative motion',
  ]) {
    assert.match(rules, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  }
});

test('Thin Rule rules explain component reuse and project theming boundaries', () => {
  const rules = readFileSync(rulesPath, 'utf8');
  assert.match(rules, /Install and reuse an existing component/i);
  assert.match(rules, /propose a new component/i);
  assert.match(rules, /core tokens/i);
  assert.match(rules, /bad example/i);
});
