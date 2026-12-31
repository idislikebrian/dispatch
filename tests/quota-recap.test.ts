import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { dedupeQuotaAlerts } from '../lib/away-recap';

test('deduplicates equivalent quota alerts while retaining the latest item', () => {
  const rows = dedupeQuotaAlerts([
    { id: 'new', provider: 'openrouter', kind: 'pre-exhaustion', quotaWindow: 'daily', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date('2026-12-31T12:00:00Z'), agent: { id: 'mateo', name: 'Mateo' } },
    { id: 'old', provider: 'openrouter', kind: 'pre-exhaustion', quotaWindow: 'daily', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date('2026-12-31T11:00:00Z'), agent: { id: 'mateo', name: 'Mateo' } },
  ]);
  assert.deepEqual(rows.map((row) => row.id), ['new']);
});

test('does not hide distinct quota alerts', () => {
  const rows = dedupeQuotaAlerts([
    { id: 'scope-a', provider: 'openrouter', kind: 'pre-exhaustion', quotaWindow: 'daily', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date(), agent: { id: 'mateo', name: 'Mateo' } },
    { id: 'scope-b', provider: 'openrouter', kind: 'pre-exhaustion', quotaWindow: 'daily', quotaScope: 'INTERACTIVE', lastObservedAt: new Date(), agent: { id: 'mateo', name: 'Mateo' } },
    { id: 'window-b', provider: 'openrouter', kind: 'pre-exhaustion', quotaWindow: 'monthly', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date(), agent: { id: 'mateo', name: 'Mateo' } },
    { id: 'kind-b', provider: 'openrouter', kind: 'exhaustion', quotaWindow: 'daily', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date(), agent: { id: 'mateo', name: 'Mateo' } },
    { id: 'provider-b', provider: 'anthropic', kind: 'pre-exhaustion', quotaWindow: 'daily', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date(), agent: { id: 'mateo', name: 'Mateo' } },
    { id: 'agent-b', provider: 'openrouter', kind: 'pre-exhaustion', quotaWindow: 'daily', quotaScope: 'AUTONOMOUS', lastObservedAt: new Date(), agent: { id: 'paco', name: 'Paco' } },
  ]);
  assert.deepEqual(rows.map((row) => row.id), ['scope-a', 'scope-b', 'window-b', 'kind-b', 'provider-b', 'agent-b']);
});
