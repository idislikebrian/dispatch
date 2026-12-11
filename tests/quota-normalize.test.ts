import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeQuotaObservation } from '../lib/quota/normalize';

const base = {
  agentName: 'June', provider: 'openai', accountRef: 'acct_redacted_01', model: 'codex',
  quotaWindow: 'five-hour', quotaScope: 'shared-account', remaining: 99, limit: 100,
  source: 'provider-reported' as const, idempotencyKey: 'quota-1',
};

const now = new Date('2026-12-11T17:00:00.000Z');

test('preserves provider-reported fresh values and unknown reset', () => {
  const result = normalizeQuotaObservation(base, now);
  assert.equal(result.status, 'fresh');
  assert.equal(result.remaining, 99);
  assert.equal(result.resetAt, null);
  assert.equal(result.source, 'provider-reported');
});

test('classifies old observations as stale without changing values', () => {
  const result = normalizeQuotaObservation({ ...base, observedAt: '2026-12-11T16:00:00.000Z', idempotencyKey: 'quota-2' }, now);
  assert.equal(result.status, 'stale');
  assert.equal(result.remaining, 99);
});

test('does not infer exhaustion from missing values', () => {
  const result = normalizeQuotaObservation({ ...base, remaining: null, limit: null, idempotencyKey: 'quota-3' }, now);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.remaining, null);
  assert.equal(result.limit, null);
});

test('marks contradictory values and preserves the evidence', () => {
  const result = normalizeQuotaObservation({ ...base, remaining: 101, idempotencyKey: 'quota-4' }, now);
  assert.equal(result.status, 'contradictory');
  assert.equal(result.remaining, 101);
  assert.equal(result.limit, 100);
});

test('preserves explicit unsupported status and rejects secret-like identifiers', () => {
  const result = normalizeQuotaObservation({ ...base, status: 'unsupported', idempotencyKey: 'quota-5' }, now);
  assert.equal(result.status, 'unsupported');
  assert.throws(() => normalizeQuotaObservation({ ...base, accountRef: 'sk-secret', idempotencyKey: 'quota-6' }, now));
});

test('accepts zero as a measured value, not missing data', () => {
  const result = normalizeQuotaObservation({ ...base, remaining: 0, source: 'measured', idempotencyKey: 'quota-7' }, now);
  assert.equal(result.status, 'fresh');
  assert.equal(result.remaining, 0);
});
