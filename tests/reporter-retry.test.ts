import assert from 'node:assert/strict';
import test from 'node:test';
import { reportSignedRequest } from '../integrations/june-adapter';

const request = { url: 'https://dispatch.invalid/api/ingest/event', body: '{}', headers: {} };

const response = (status: number) => new Response(null, { status });

test('reporter does not retry authentication failures', async () => {
  let calls = 0;
  const result = await reportSignedRequest(request, {
    fetchImpl: async () => { calls += 1; return response(401); },
    sleep: async () => undefined,
  });
  assert.equal(result.response.status, 401);
  assert.equal(result.attempts, 1);
  assert.equal(calls, 1);
});

test('reporter does not retry validation failures', async () => {
  let calls = 0;
  const result = await reportSignedRequest(request, {
    fetchImpl: async () => { calls += 1; return response(422); },
    sleep: async () => undefined,
  });
  assert.equal(result.response.status, 422);
  assert.equal(result.attempts, 1);
  assert.equal(calls, 1);
});

test('reporter caps transient retries', async () => {
  let calls = 0;
  const result = await reportSignedRequest(request, {
    maxAttempts: 3,
    fetchImpl: async () => { calls += 1; return response(503); },
    sleep: async () => undefined,
  });
  assert.equal(result.response.status, 503);
  assert.equal(result.attempts, 3);
  assert.equal(calls, 3);
});

test('reporter caps network retries', async () => {
  let calls = 0;
  await assert.rejects(() => reportSignedRequest(request, {
    maxAttempts: 2,
    fetchImpl: async () => { calls += 1; throw new Error('network'); },
    sleep: async () => undefined,
  }), /network/);
  assert.equal(calls, 2);
});
