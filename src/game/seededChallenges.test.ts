import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatResetCountdown,
  getActiveSeededChallenges,
  getIsoWeekKey,
  getMsUntilWeeklyReset,
  getSeededMegaSonicStartStage,
  getSeededVsStageIndex,
  getUtcDateKey,
  hashSeedCode,
} from './seededChallenges';

test('Daily & weekly seeds are deterministic and unique per period', () => {
  const d1 = new Date('2026-12-19T12:00:00Z');
  const d2 = new Date('2026-12-19T23:59:59Z');
  const d3 = new Date('2026-12-20T00:05:00Z');

  assert.equal(getUtcDateKey(d1), '2026-12-19');
  assert.equal(getUtcDateKey(d3), '2026-12-20');
  assert.equal(getIsoWeekKey(d1), getIsoWeekKey(d3)); // Same ISO week (Sat -> Sun)

  const a = getActiveSeededChallenges(d1);
  const b = getActiveSeededChallenges(d2);
  const c = getActiveSeededChallenges(d3);

  assert.equal(a.daily.length, 3);
  assert.equal(a.weekly.length, 3);
  assert.equal(a.daily[0]!.seedCode, b.daily[0]!.seedCode);
  assert.notEqual(a.daily[0]!.seedCode, c.daily[0]!.seedCode);
  assert.equal(a.weekly[0]!.seedCode, c.weekly[0]!.seedCode);
});

test('Weekly reset countdown and deterministic stage helpers stay bounded', () => {
  const sat = new Date('2026-12-19T12:00:00Z');
  const ms = getMsUntilWeeklyReset(sat);
  assert.ok(ms > 24 * 3600 * 1000 && ms < 48 * 3600 * 1000);
  assert.match(formatResetCountdown(ms), /^\d+d \d+h \d+m$/);

  const h = hashSeedCode('SVW-MS-TEST');
  const msStage = getSeededMegaSonicStartStage(h);
  const vsStage = getSeededVsStageIndex(h, 8);
  assert.ok(msStage >= 1 && msStage <= 324);
  assert.ok(vsStage >= 0 && vsStage < 8);
});
