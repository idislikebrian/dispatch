import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeExecutionObservation } from '../lib/phase2/ingest';
import { normalizeAgentClassification } from '../lib/phase2/classification';

test('normalizes a measured execution observation without inventing optional timestamps', () => {
  const value = normalizeExecutionObservation({ correlationId: 'corr-1', state: 'executed' }, 'measured');
  assert.equal(value.state, 'executed');
  assert.equal(value.provenance, 'measured');
  assert.equal(value.deliveredAt, null);
  assert.equal(value.verificationState, 'unverified');
});

test('keeps unsupported provenance unavailable and rejects unknown states', () => {
  const value = normalizeExecutionObservation({ correlationId: 'corr-2', state: 'unavailable' }, 'guess');
  assert.equal(value.provenance, 'unavailable');
  assert.throws(() => normalizeExecutionObservation({ correlationId: 'corr-3', state: 'complete' }, 'measured'));
});

test('does not infer agent lifecycle classification from an unknown value', () => {
  assert.equal(normalizeAgentClassification('online'), 'unknown');
  assert.equal(normalizeAgentClassification('persistent'), 'persistent');
});
