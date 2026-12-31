import { existsSync, readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const globals = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

test('Dispatch defaults to self-hosted ET Book with a single sans switch', () => {
  assert.match(globals, /--font-serif:\s*'ET Book'/);
  assert.match(globals, /--font-sans:\s*Archivo, 'Franklin Gothic Medium', 'Arial Narrow', Arial, sans-serif/);
  assert.match(globals, /--font-body:\s*var\(--font-serif\)/);
  assert.match(globals, /\.sans\s*\{/);
  assert.match(globals, /@import url\('https:\/\/fonts\.googleapis\.com\/css2\?family=Archivo/);
});

test('Dispatch keeps Courier New first and loads Courier Prime as the fallback', () => {
  assert.match(globals, /--font-mono:\s*'Courier New', 'Courier Prime', monospace/);
  assert.match(globals, /family=Courier\+Prime/);
});

test('Dispatch ships the ET Book files required by the default type system', () => {
  for (const file of [
    'et-book-roman-line-figures.woff',
    'et-book-roman-old-style-figures.woff',
    'et-book-bold-line-figures.woff',
    'et-book-display-italic-old-style-figures.woff',
  ]) {
    assert.equal(existsSync(new URL(`../public/fonts/et-book/${file}`, import.meta.url)), true, file);
  }
});

test('Thin Rule geometry remains square and quiet', () => {
  assert.match(globals, /border-radius:\s*0/);
  assert.match(globals, /--white:\s*#fffff8/);
  assert.match(globals, /--black:\s*#111111/);
});
