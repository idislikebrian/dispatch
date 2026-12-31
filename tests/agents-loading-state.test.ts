import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const source = readFileSync(new URL('../app/(dashboard)/dashboard/agents/page.tsx', import.meta.url), 'utf8');

test('Agents distinguishes a pending request from a confirmed empty result', () => {
  assert.match(source, /const \[loading, setLoading\] = useState\(true\)/);
  assert.match(source, /setLoading\(false\)/);
  assert.match(source, /loading && .*Loading/);
  assert.match(source, /!loading && items\.length === 0/);
});
