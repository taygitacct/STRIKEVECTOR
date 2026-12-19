import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  computeChestJackpotPulse,
  createVsEventState,
  getActiveVsEventBadge,
  spawnVsPulseWave,
  stepVsEvents,
} from './vsEvents';

describe('Vampire Survivors Mini-Events & Biome Hazards (Section 1.4)', () => {
  test('spawns capture shrine, charges when player stands inside, and awards burst rewards', () => {
    const st = createVsEventState();
    const spawned = stepVsEvents(st, {
      dt: 0.1,
      elapsedSeconds: 40,
      px: 0,
      py: 0,
      rng: () => 0.25,
    });
    assert.equal(spawned.shrineSpawned, true);
    assert.ok(st.shrine);
    assert.equal(getActiveVsEventBadge(st), 'SHRINE 0%');

    let completed = null;
    for (let i = 0; i < 55; i++) {
      const r = stepVsEvents(st, {
        dt: 0.1,
        elapsedSeconds: 40 + i * 0.1,
        px: st.shrine!.x,
        py: st.shrine!.y,
      });
      if (r.shrineCompleted) {
        completed = r.shrineCompleted;
        break;
      }
    }
    assert.ok(completed, 'Expected shrine to complete after holding inside');
    assert.ok(completed!.bonusGold >= 140);
    assert.equal(completed!.healPct, 0.28);
    assert.equal(st.shrine, null);
  });

  test('triggers magnet storm on schedule and clears cleanly after duration', () => {
    const st = createVsEventState();
    const start = stepVsEvents(st, { dt: 0.1, elapsedSeconds: 66, px: 10, py: 20 });
    assert.equal(start.magnetStormStarted, true);
    assert.ok(st.magnetStorm);
    assert.match(getActiveVsEventBadge(st) ?? '', /^MAGNET STORM/);

    stepVsEvents(st, { dt: 6.5, elapsedSeconds: 72.5, px: 10, py: 20 });
    assert.equal(st.magnetStorm, null);
  });

  test('keeps South Park snowdrift hazards matte slate and spawns jackpot pulses', () => {
    const st = createVsEventState();
    stepVsEvents(st, {
      dt: 0.1,
      elapsedSeconds: 30,
      px: 0,
      py: 0,
      hazardKind: 'snowdrift',
      isSouthPark: true,
      rng: () => 0,
    });
    assert.equal(st.hazards.length, 1);
    assert.equal(st.hazards[0].color, '#cbd5e1');

    spawnVsPulseWave(st, 0, 0, 320, '#facc15', 0.5, 'EVOLVED!');
    assert.equal(st.pulses.length, 1);
    stepVsEvents(st, { dt: 0.6, elapsedSeconds: 31, px: 0, py: 0 });
    assert.equal(st.pulses.length, 0);

    const penta = computeChestJackpotPulse(5);
    assert.equal(penta.bonusGold, 220);
    assert.ok(penta.damage > computeChestJackpotPulse(3).damage);
  });
});
