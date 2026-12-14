import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const agents = readFileSync(new URL('../app/(dashboard)/dashboard/agents/page.tsx', import.meta.url), 'utf8');
const officeControl = readFileSync(new URL('../components/office/InterruptPanel.tsx', import.meta.url), 'utf8');

test('Agents workspace is telemetry-only and keeps administration behind the protected boundary', () => {
  assert.match(agents, /Read-only runtime status/);
  assert.match(agents, /Protected administration/);
  assert.match(agents, /ordinary Agents workspace/);
  assert.match(agents, /no credential or enrollment action is available here/);
  assert.doesNotMatch(agents, /api\/auth\/identities|api\/enrollment\/requests/);
  assert.doesNotMatch(agents, /provision credential|>rotate<|>revoke<|>approve<|>reject</);
});

test('Office presents live control as deferred without a control request path', () => {
  assert.match(officeControl, /Deferred for this release/);
  assert.match(officeControl, /observation-only/);
  assert.match(officeControl, /no interrupt request is sent/);
  assert.doesNotMatch(officeControl, /fetch\(|api\/interrupt|Send Interrupt/);
});
