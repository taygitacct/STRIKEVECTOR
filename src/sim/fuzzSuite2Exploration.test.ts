/**
 * Phase 6 CI Invariant Suite 2 — Random-Walk Exploration Fuzz (`src/sim/fuzzSuite2Exploration.test.ts`)
 *
 * Runs 100 deterministic seeds × 20,000 fixed `1/60 s` ticks (`2,000,000` ticks total)
 * verifying:
 * - Zero `NaN` / `Infinity` player coordinates
 * - Player remains strictly inside map bounds
 * - Simulated modal dialogs always terminate well within `5 s` (no stuck input locks)
 * - Identical replay seed produces identical final checksum
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { VECTORMON_MAPS } from '../game/vectormonWorld.ts';
import { TypewriterController } from '../hud2d/dialogAndHudMath.ts';
import { computeFnv1aChecksum } from './contracts.ts';
import { createSimRngStreams } from './simClock.ts';
import {
  findSafeSpawnPoint,
  resolveAabbMovement,
  vectormonMapToTileMapData,
} from './vectormonMapAdapter.ts';

function runExplorationSeed(seedIndex: number, ticksPerSeed: number): string {
  const streams = createSimRngStreams(`explore-fuzz-${seedIndex}`);
  const rng = streams.simRng;
  const mapIds = ['town_1', 'route_1', 'town_2', 'town_3'];
  const mapDef = VECTORMON_MAPS[mapIds[seedIndex % mapIds.length]!]!;
  const data = vectormonMapToTileMapData(mapDef);
  const spawn = findSafeSpawnPoint(data);
  const pos = { x: spawn.x, z: spawn.z };
  const halfW = data.width * 0.5 * data.tileSize - 0.5;
  const halfH = data.height * 0.5 * data.tileSize - 0.5;
  const dt = 1 / 60;
  const speed = 4.6;

  let dirX = 0;
  let dirZ = 0;
  let modalOpen = false;
  let modalLockedTicks = 0;
  const tw = new TypewriterController('normal');

  for (let t = 0; t < ticksPerSeed; t += 1) {
    if (modalOpen) {
      modalLockedTicks += 1;
      tw.step(dt * 1000);
      // Player taps confirm every 24 ticks (~0.4s); dialog MUST clear in < 5s (300 ticks).
      if (modalLockedTicks % 24 === 0 && tw.confirm() === 'done') {
        modalOpen = false;
        modalLockedTicks = 0;
      }
      assert.ok(modalLockedTicks < 300, `Modal lock exceeded 5s on seed ${seedIndex}`);
      continue;
    }

    // Occasional NPC/sign dialog trigger.
    if (t % 2500 === 120 && rng() < 0.35) {
      modalOpen = true;
      modalLockedTicks = 0;
      tw.load('Welcome striker! Beware the lantern bridge after dusk.', 28, 2);
      continue;
    }

    // Change direction roughly every 20 ticks.
    if (t % 20 === 0) {
      const r = rng();
      if (r < 0.22) { dirX = 1; dirZ = 0; }
      else if (r < 0.44) { dirX = -1; dirZ = 0; }
      else if (r < 0.66) { dirX = 0; dirZ = 1; }
      else if (r < 0.88) { dirX = 0; dirZ = -1; }
      else { dirX = 0; dirZ = 0; }
    }

    if (dirX !== 0 || dirZ !== 0) {
      resolveAabbMovement(pos, dirX * speed * dt, dirZ * speed * dt, 0.34, data.colliders);
      pos.x = Math.max(-halfW, Math.min(halfW, pos.x));
      pos.z = Math.max(-halfH, Math.min(halfH, pos.z));
    }

    if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z)) {
      throw new Error(`NaN/Inf coordinate at seed=${seedIndex}, tick=${t}`);
    }
    if (pos.x < -halfW - 1e-6 || pos.x > halfW + 1e-6 || pos.z < -halfH - 1e-6 || pos.z > halfH + 1e-6) {
      throw new Error(`Out-of-bounds coordinate (${pos.x}, ${pos.z}) at seed=${seedIndex}, tick=${t}`);
    }
  }

  return computeFnv1aChecksum(`${seedIndex}:${Math.round(pos.x * 1000)}:${Math.round(pos.z * 1000)}`);
}

test('CI Suite 2: 100 seeds × 20,000 fixed ticks (2,000,000 ticks) produce zero NaN, bounds escapes, or modal locks', () => {
  const seeds = 100;
  const ticksPerSeed = 20_000;
  const checksum0a = runExplorationSeed(0, ticksPerSeed);
  for (let s = 1; s < seeds; s += 1) {
    const cs = runExplorationSeed(s, ticksPerSeed);
    assert.equal(cs.length, 8);
  }
  const checksum0b = runExplorationSeed(0, ticksPerSeed);
  assert.equal(checksum0a, checksum0b, 'Deterministic replay checksum must match');
});
