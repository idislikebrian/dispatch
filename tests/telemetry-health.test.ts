import assert from 'node:assert/strict';
import test from 'node:test';
import { freshness, healthReadback, resolveAgentScope } from '../lib/telemetry/health';

test('health readback reports fresh and stale heartbeat/event freshness', () => {
  const now = Date.parse('2026-12-10T15:00:00.000Z');
  const result = healthReadback({
    id: 'agent-a', name: 'June', type: 'openclaw',
    heartbeat: { status: 'online', createdAt: new Date(now - 10_000) },
    event: { type: 'info', createdAt: new Date(now - 120_000) },
  }, 'reachable', now);
  assert.equal(result.database.status, 'reachable');
  assert.equal(result.heartbeat.freshness.status, 'fresh');
  assert.equal(result.event.freshness.status, 'stale');
  assert.deepEqual(resolveAgentScope('agent-a', null), { agentId: 'agent-a', denied: false });
  assert.deepEqual(resolveAgentScope('agent-a', 'agent-b'), { denied: true });
});


test('health readback makes missing telemetry explicit', () => {
  assert.deepEqual(freshness(null), { status: 'unavailable', ageMs: null });
  const result = healthReadback({ id: 'agent-b', name: 'Other', type: 'openclaw', heartbeat: null, event: null }, 'reachable');
  assert.equal(result.heartbeat.status, 'unavailable');
  assert.equal(result.event.status, 'unavailable');
});
