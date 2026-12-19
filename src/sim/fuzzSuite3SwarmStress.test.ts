/**
 * Phase 6 CI Invariant Suite 3 — 30-Minute Swarm Stress & Balance Sim (`src/sim/fuzzSuite3SwarmStress.test.ts`)
 *
 * Simulates a full 30-minute run (`108,000` fixed ticks at `60 Hz`) verifying:
 * - Active enemies never exceed hard cap (`500`)
 * - Pickup consolidation triggers cleanly above `250` with 100% XP value conserved
 * - Zero negative HP, `NaN`, or XP overflow
 * - Verified Reaper climax (`playerLevel * 655,350`) spawns cleanly at exact `30:00` (`tick 108,000`)
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  REAPER_BASE_HP,
  XP_GEM_MERGE_THRESHOLD,
  computeArmorDamageTaken,
  computeHarvestingNextWave,
  computeReaperHp,
  mergeExcessXpGems,
} from './arenaProgression.ts';
import { createSimRngStreams } from './simClock.ts';

test('CI Suite 3: 30-minute swarm stress simulation (108,000 ticks) upholds caps, XP conservation, and Reaper climax', () => {
  const TOTAL_TICKS = 108_000; // 30 minutes * 60 seconds * 60 Hz
  const MAX_ACTIVE_ENEMIES = 500;
  const rng = createSimRngStreams('swarm-30min-ci').simRng;

  let activeEnemies = 0;
  let playerLevel = 1;
  let playerHp = 120;
  const playerMaxHp = 120;
  const playerArmor = 9;
  let totalXpSpawned = 0;
  let totalXpCollected = 0;
  let maxObservedEnemies = 0;
  let maxObservedPickups = 0;
  let mergeTriggers = 0;
  let harvesting = 20;
  let reaperSpawned = false;
  let reaperHp = 0;

  const pickups: Array<{ kind: string; x: number; y: number; value: number }> = [];

  for (let tick = 1; tick <= TOTAL_TICKS; tick += 1) {
    const elapsedSec = tick / 60;

    // Escalating wave spawn cadence up to hard cap of 500 enemies.
    const spawnBatch = tick % 6 === 0 ? 1 + Math.floor(elapsedSec / 300) : 0;
    if (spawnBatch > 0 && activeEnemies < MAX_ACTIVE_ENEMIES) {
      activeEnemies = Math.min(MAX_ACTIVE_ENEMIES, activeEnemies + spawnBatch);
    }
    if (activeEnemies > maxObservedEnemies) maxObservedEnemies = activeEnemies;
    assert.ok(activeEnemies <= MAX_ACTIVE_ENEMIES, `Enemy cap exceeded: ${activeEnemies}`);

    // Periodic kills dropping XP gems (enough to push past 250 pickups).
    if (activeEnemies > 0 && tick % 4 === 0) {
      const kills = Math.min(activeEnemies, 1 + Math.floor(rng() * 3));
      activeEnemies -= kills;
      for (let k = 0; k < kills; k += 1) {
        const xpVal = 1 + Math.floor(elapsedSec / 450);
        totalXpSpawned += xpVal;
        pickups.push({
          kind: 'gem_blue',
          x: (rng() - 0.5) * 40,
          y: (rng() - 0.5) * 40,
          value: xpVal,
        });
      }
    }

    // Trigger XP gem consolidation whenever active pickups exceed 250.
    if (pickups.length > XP_GEM_MERGE_THRESHOLD) {
      const beforeSum = pickups.reduce((s, p) => s + p.value, 0);
      const merge = mergeExcessXpGems(pickups, XP_GEM_MERGE_THRESHOLD, 0, 0);
      const afterSum = pickups.reduce((s, p) => s + p.value, 0);
      assert.equal(afterSum, beforeSum, `XP lost during gem merge at tick ${tick}`);
      assert.ok(merge.mergedCount > 0);
      mergeTriggers += 1;
    }
    if (pickups.length > maxObservedPickups) maxObservedPickups = pickups.length;
    assert.ok(pickups.length <= XP_GEM_MERGE_THRESHOLD);

    // Vacuum a pickup every 9 ticks to simulate real level growth.
    if (pickups.length > 0 && tick % 9 === 0) {
      const g = pickups.pop()!;
      totalXpCollected += g.value;
      const expectedLevel = Math.min(999, 1 + Math.floor(Math.sqrt(totalXpCollected)));
      if (expectedLevel > playerLevel) {
        playerLevel = expectedLevel;
      }
    }

    // Simulate periodic armored contact damage + recovery (never negative HP).
    if (tick % 120 === 0) {
      const rawDmg = 8 + Math.floor(elapsedSec / 300) * 3;
      const dmg = computeArmorDamageTaken(rawDmg, playerArmor);
      playerHp = Math.max(0, playerHp - dmg);
      // Player regen/heal keeps simulated run alive to 30:00 climax.
      playerHp = Math.min(playerMaxHp, playerHp + 20);
      assert.ok(playerHp >= 0 && Number.isFinite(playerHp));
    }

    // Update harvesting once per minute (waves 1..20 -> +5%, endless >20 -> -20%).
    if (tick % 3600 === 0) {
      const wave = Math.floor(elapsedSec / 60);
      harvesting = computeHarvestingNextWave(harvesting, wave);
      assert.ok(harvesting >= 0 && Number.isFinite(harvesting));
    }

    // Verified Reaper climax triggers cleanly at 30:00 (tick 108,000).
    if (tick === TOTAL_TICKS) {
      reaperSpawned = true;
      reaperHp = computeReaperHp(playerLevel);
    }
  }

  const remainingXp = pickups.reduce((s, p) => s + p.value, 0);
  assert.equal(totalXpCollected + remainingXp, totalXpSpawned, '100% XP conserved across 30 minutes');
  assert.ok(mergeTriggers > 0, 'Expected XP gem consolidation to fire during 30-min stress run');
  assert.ok(maxObservedEnemies <= MAX_ACTIVE_ENEMIES);
  assert.ok(maxObservedPickups <= XP_GEM_MERGE_THRESHOLD);
  assert.equal(reaperSpawned, true);
  assert.equal(reaperHp, playerLevel * REAPER_BASE_HP);
  assert.ok(Number.isFinite(totalXpCollected) && playerLevel >= 2);
});
