import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { isCronAuthorized } from '../lib/cron-auth';

test('cron auth accepts only an exact bearer secret', () => {
  assert.equal(isCronAuthorized('Bearer morning-secret', 'morning-secret'), true);
  assert.equal(isCronAuthorized('Bearer wrong', 'morning-secret'), false);
  assert.equal(isCronAuthorized('Basic morning-secret', 'morning-secret'), false);
  assert.equal(isCronAuthorized(null, 'morning-secret'), false);
  assert.equal(isCronAuthorized('Bearer morning-secret', undefined), false);
});
