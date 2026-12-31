import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { activityBuckets, buildAwayRecap } from '../lib/away-recap';

test('uses fallback window and marks missing sections unavailable', () => {
  const now = new Date('2026-12-31T12:00:00Z');
  const recap = buildAwayRecap({ now });
  assert.equal(recap.windowLabel, 'Last 24 hours (last Office visit unavailable)');
  assert.equal(recap.needsYou.available, false);
  assert.equal(recap.failed.available, false);
  assert.equal(recap.done.available, false);
});

test('preserves a known last Office visit', () => {
  const recap = buildAwayRecap({ now: new Date('2026-12-31T12:00:00Z'), lastOfficeVisit: new Date('2026-12-31T08:00:00Z') });
  assert.match(recap.windowLabel, /Since your last Office visit/);
});

test('clusters away activity into a small chart', () => {
  const start = new Date('2026-12-30T12:00:00Z');
  const end = new Date('2026-12-31T12:00:00Z');
  const bars = activityBuckets([new Date('2026-12-30T13:00:00Z'), new Date('2026-12-30T13:30:00Z'), new Date('2026-12-31T11:59:00Z')], start, end);
  assert.equal(bars.length, 12);
  assert.equal(bars[0], 2);
  assert.equal(bars[11], 1);
});
