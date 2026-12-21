import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AMMO_DRAIN_PER_SEC,
  AMMO_MAX,
  AMMO_START,
  computeShotAmmoCost,
  consumeAmmoForShot,
  getAmmoReadoutLabel,
  getAmmoReadoutState,
  isAmmoSystemSupportedMode,
  rollEnemyAmmoDrops,
} from './ammo';
import { RANGED_WEAPONS, SOUTH_PARK_RANGED_WEAPONS } from './weapons';

function makeRng(sequence: number[]): () => number {
  let idx = 0;
  return () => {
    const value = sequence[idx % sequence.length] ?? 0;
    idx += 1;
    return value;
  };
}

describe('Ranged Ammo System rules', () => {
  it('drains the exact same ammo per second across every standard and South Park ranged weapon', () => {
    const allWeapons = [...RANGED_WEAPONS, ...SOUTH_PARK_RANGED_WEAPONS];
    for (const weapon of allWeapons) {
      for (const fireRateMult of [0.65, 1.0, 1.42, 2.2]) {
        const effectiveCd = weapon.fireCooldown / fireRateMult;
        const shotsPerSec = 1 / effectiveCd;
        const ammoPerSec = shotsPerSec * computeShotAmmoCost(effectiveCd);
        assert.ok(
          Math.abs(ammoPerSec - AMMO_DRAIN_PER_SEC) < 1e-9,
          `${weapon.id} @ ${fireRateMult}x drained ${ammoPerSec}/s instead of ${AMMO_DRAIN_PER_SEC}/s`,
        );
      }
    }
  });

  it('starts scarce (2 seconds of continuous fire) and gives 5 seconds at full tank', () => {
    assert.equal(AMMO_START / AMMO_DRAIN_PER_SEC, 2);
    assert.equal(AMMO_MAX / AMMO_DRAIN_PER_SEC, 5);
  });

  it('allows a partial final shot and clamps ammo to zero instead of stranding sliver ammo', () => {
    const heavyCostCd = 0.54; // 10.8 ammo per shot
    const result = consumeAmmoForShot(2.5, heavyCostCd);
    assert.equal(result.fired, true);
    assert.equal(result.nextAmmo, 0);
    assert.equal(result.spent, 2.5);

    const empty = consumeAmmoForShot(0, heavyCostCd);
    assert.equal(empty.fired, false);
    assert.equal(empty.nextAmmo, 0);
    assert.equal(empty.spent, 0);
  });

  it('applies to all Stickfighter arena modes except Dark Souls, PvP, and standalone engines', () => {
    const supported = [
      'survival',
      'story',
      'roguelike',
      'south_park',
      'coop_survival',
      'coop_story',
      'coop_roguelike',
      'dragon_ball',
      'matrix',
      'doom',
      'jujutsu_kaisen',
    ] as const;
    for (const mode of supported) {
      assert.equal(isAmmoSystemSupportedMode(mode), true, `Expected ${mode} to support ammo`);
    }

    const excluded = [
      'dark_souls',
      'pvp',
      'vampire_survivors',
      'mega_sonic',
      'vectormon',
    ] as const;
    for (const mode of excluded) {
      assert.equal(isAmmoSystemSupportedMode(mode), false, `Expected ${mode} to exclude ammo`);
    }
  });

  it('rolls scarce minion drops, guaranteed mini-boss drops, and co-op-scaled boss showers', () => {
    // Minions miss above 0.28 and grant 8..12 when hitting
    assert.deepEqual(rollEnemyAmmoDrops('rusher', 1, makeRng([0.35])), []);
    const minionHit = rollEnemyAmmoDrops('striker', 1, makeRng([0.1, 0.99]));
    assert.equal(minionHit.length, 1);
    assert.ok(minionHit[0] >= 8 && minionHit[0] <= 12);

    // Brutes miss above 0.45 and grant 14..18 when hitting
    assert.deepEqual(rollEnemyAmmoDrops('brute', 1, makeRng([0.5])), []);
    const bruteHit = rollEnemyAmmoDrops('brute', 1, makeRng([0.2, 0.5]));
    assert.equal(bruteHit.length, 1);
    assert.ok(bruteHit[0] >= 14 && bruteHit[0] <= 18);

    // Mini-boss always drops 25..35
    const miniLow = rollEnemyAmmoDrops('dread_knight', 1, makeRng([0.0]));
    const miniHigh = rollEnemyAmmoDrops('dread_knight', 1, makeRng([0.99]));
    assert.deepEqual(miniLow, [25]);
    assert.deepEqual(miniHigh, [35]);

    // Boss always drops 2-3 crates totaling 45..60 for solo
    const bossSoloMin = rollEnemyAmmoDrops('boss', 1, makeRng([0.1, 0.0]));
    assert.equal(bossSoloMin.length, 2);
    assert.equal(
      bossSoloMin.reduce((a, b) => a + b, 0),
      45,
    );

    const bossSoloMax = rollEnemyAmmoDrops('boss', 1, makeRng([0.9, 0.99]));
    assert.equal(bossSoloMax.length, 3);
    assert.equal(
      bossSoloMax.reduce((a, b) => a + b, 0),
      60,
    );

    // Co-op bosses add one bonus crate per extra player
    const bossCoop3 = rollEnemyAmmoDrops('boss', 3, makeRng([0.1, 0.5, 0.0, 0.99]));
    assert.equal(bossCoop3.length, 4);
    assert.ok(bossCoop3[2] >= 14 && bossCoop3[2] <= 18);
    assert.ok(bossCoop3[3] >= 14 && bossCoop3[3] <= 18);
  });

  it('classifies empty, low, and normal ammo states with explicit labels', () => {
    assert.equal(getAmmoReadoutState(0), 'empty');
    assert.equal(getAmmoReadoutLabel('empty'), 'EMPTY');
    assert.equal(getAmmoReadoutState(25), 'low');
    assert.equal(getAmmoReadoutLabel('low'), 'LOW');
    assert.equal(getAmmoReadoutState(26), 'normal');
    assert.equal(getAmmoReadoutLabel('normal'), 'AMMO');
  });
});
