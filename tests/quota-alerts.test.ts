import assert from 'node:assert/strict';
import test from 'node:test';
import { alertDedupeKey, normalizeQuotaObservation, quotaAlertKind } from '../lib/quota/normalize';

const base = {
  agentName: 'June', provider: 'openai', accountRef: 'acct_redacted_01', model: 'codex',
  quotaWindow: 'five-hour', quotaScope: 'AUTONOMOUS', remaining: 20, limit: 100,
  source: 'provider-reported' as const, idempotencyKey: 'quota-alert-dedupe-1',
};
const now = new Date('2026-12-11T17:00:00.000Z');

test('deduplicates repeated AUTONOMOUS pre-exhaustion observations in one reset window', () => {
  const first = normalizeQuotaObservation(base, now);
  const second = normalizeQuotaObservation({ ...base, remaining: 15, idempotencyKey: 'quota-alert-dedupe-2' }, now);
  assert.equal(quotaAlertKind(first), 'pre-exhaustion');
  assert.equal(alertDedupeKey('agent-1', first, 'pre-exhaustion'), alertDedupeKey('agent-1', second, 'pre-exhaustion'));
});

test('deduplicates shared-account alerts across reporter agents', () => {
  const shared = normalizeQuotaObservation({ ...base, quotaScope: 'shared-account', accountRef: 'openrouter-shared-account', idempotencyKey: 'quota-alert-shared-1' }, now);
  assert.equal(alertDedupeKey('mateo-id', shared, 'pre-exhaustion'), alertDedupeKey('paco-id', shared, 'pre-exhaustion'));
});

test('keeps individual-agent alert keys distinct', () => {
  const individual = normalizeQuotaObservation({ ...base, quotaScope: 'AUTONOMOUS', accountRef: 'acct_redacted_01', idempotencyKey: 'quota-alert-individual-1' }, now);
  assert.notEqual(alertDedupeKey('mateo-id', individual, 'pre-exhaustion'), alertDedupeKey('paco-id', individual, 'pre-exhaustion'));
});

test('keeps self-review and exhaustion alert keys distinct', () => {
  const selfReview = normalizeQuotaObservation({ ...base, quotaScope: 'self-review', remaining: 0, idempotencyKey: 'quota-alert-dedupe-3' }, now);
  const autonomous = normalizeQuotaObservation({ ...base, remaining: 0, idempotencyKey: 'quota-alert-dedupe-4' }, now);
  assert.equal(quotaAlertKind(selfReview), 'exhaustion');
  assert.notEqual(alertDedupeKey('agent-1', selfReview, 'exhaustion'), alertDedupeKey('agent-1', autonomous, 'exhaustion'));
});

test('starts a new alert key after the provider reset window changes', () => {
  const first = normalizeQuotaObservation({ ...base, resetAt: '2026-12-11T18:00:00.000Z', idempotencyKey: 'quota-alert-dedupe-5' }, now);
  const next = normalizeQuotaObservation({ ...base, resetAt: '2026-12-12T00:00:00.000Z', idempotencyKey: 'quota-alert-dedupe-6' }, now);
  assert.notEqual(alertDedupeKey('agent-1', first, 'pre-exhaustion'), alertDedupeKey('agent-1', next, 'pre-exhaustion'));
});
