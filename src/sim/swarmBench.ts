/**
 * HD-2D Overhaul — Phase 3 Headless Swarm Simulation Benchmark
 * (`src/sim/swarmBench.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Simulates the Phase 3 exit gate workload:
 *   500 enemies + 200 projectiles + 250 pickups
 * using `FixedTimestepAccumulator`, `EntitySoA`, `Int32SpatialHashGrid`,
 * `stepSwarmSteering`, `sweptSegmentCircleT`, and `createSimRngStreams`.
 */

import {
  COLLISION_LAYERS,
  computeFnv1aChecksum,
  createEntitySoA,
} from './contracts.ts';
import {
  createSimRngStreams,
  FixedTimestepAccumulator,
  snapshotPrevPositions,
} from './simClock.ts';
import { Int32SpatialHashGrid, sweptSegmentCircleT } from './spatialHash.ts';
import { createKnockbackBuffer, stepSwarmSteering } from './swarmAi.ts';

export interface SwarmBenchResult {
  ticks: number;
  enemies: number;
  projectiles: number;
  pickups: number;
  avgTickMs: number;
  p95TickMs: number;
  maxTickMs: number;
  minEnemyPairDist: number;
  sweptHits: number;
  pickupMerges: number;
  hasNaN: boolean;
  checksum: string;
}

export function runSwarmBenchmark(
  ticks = 120,
  seed: number | string = 'phase3-bench',
  enemyCount = 500,
  projectileCount = 200,
  pickupCount = 250,
): SwarmBenchResult {
  const streams = createSimRngStreams(seed);
  const rng = streams.simRng;
  const clock = new FixedTimestepAccumulator();
  const dt = clock.fixedDt;

  const totalCapacity = enemyCount;
  const soa = createEntitySoA(totalCapacity);
  const kb = createKnockbackBuffer(totalCapacity);
  const grid = new Int32SpatialHashGrid({
    cellSize: 2.25,
    entityCapacity: totalCapacity,
    bucketCount: 1024,
  });

  // Seed 500 enemies on concentric rings around player (0, 0).
  for (let i = 0; i < enemyCount; i += 1) {
    const angle = (i / enemyCount) * Math.PI * 2 * 7 + rng() * 0.25;
    const dist = 6 + rng() * 14;
    soa.alive[i] = 1;
    soa.layerMask[i] = COLLISION_LAYERS.ENEMY;
    soa.posX[i] = Math.cos(angle) * dist;
    soa.posZ[i] = Math.sin(angle) * dist;
    soa.prevX[i] = soa.posX[i]!;
    soa.prevZ[i] = soa.posZ[i]!;
    soa.radius[i] = 0.42;
    soa.hp[i] = 20;
    soa.maxHp[i] = 20;
  }
  soa.activeCount = enemyCount;

  // Seed 200 fast projectiles (speed enough to tunnel without swept checks).
  const projX = new Float32Array(projectileCount);
  const projZ = new Float32Array(projectileCount);
  const projVX = new Float32Array(projectileCount);
  const projVZ = new Float32Array(projectileCount);
  const projRadius = 0.18;
  for (let p = 0; p < projectileCount; p += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 28 + rng() * 22;
    projX[p] = (rng() - 0.5) * 4;
    projZ[p] = (rng() - 0.5) * 4;
    projVX[p] = Math.cos(angle) * speed;
    projVZ[p] = Math.sin(angle) * speed;
  }

  // Seed 250 XP pickups with simple magnet drift.
  const pickX = new Float32Array(pickupCount);
  const pickZ = new Float32Array(pickupCount);
  const pickAlive = new Uint8Array(pickupCount);
  for (let g = 0; g < pickupCount; g += 1) {
    pickX[g] = (rng() - 0.5) * 26;
    pickZ[g] = (rng() - 0.5) * 26;
    pickAlive[g] = 1;
  }

  const queryBuf = new Int32Array(64);
  const tickTimes: number[] = [];
  let sweptHits = 0;
  let pickupMerges = 0;
  let hasNaN = false;

  const nowMs = (): number =>
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  // Warm up 5 ticks to let V8 JIT stabilize before timing.
  for (let w = 0; w < 5; w += 1) {
    grid.rebuildFromSoA(soa, COLLISION_LAYERS.ENEMY);
    stepSwarmSteering(soa, grid, {
      dt,
      targetX: 0,
      targetZ: 0,
      moveSpeed: 3.1,
      maxSeparationNeighbors: 8,
    }, kb);
  }

  const playerX = 0;
  const playerZ = 0;

  for (let t = 0; t < ticks; t += 1) {
    const t0 = nowMs();

    snapshotPrevPositions(soa);
    grid.rebuildFromSoA(soa, COLLISION_LAYERS.ENEMY);

    stepSwarmSteering(
      soa,
      grid,
      {
        dt,
        targetX: playerX,
        targetZ: playerZ,
        moveSpeed: 3.1,
        maxSeparationNeighbors: 8,
        separationWeight: 2.8,
        timeSec: t * dt,
      },
      kb,
    );

    // Swept projectile collision queries against the spatial hash grid.
    for (let p = 0; p < projectileCount; p += 1) {
      const x0 = projX[p]!;
      const z0 = projZ[p]!;
      const x1 = x0 + projVX[p]! * dt;
      const z1 = z0 + projVZ[p]! * dt;
      const midX = (x0 + x1) * 0.5;
      const midZ = (z0 + z1) * 0.5;
      const searchR = Math.hypot(x1 - x0, z1 - z0) * 0.5 + 0.65;
      const count = grid.queryRadiusInto(midX, midZ, searchR, soa.posX, soa.posZ, queryBuf);
      for (let q = 0; q < count; q += 1) {
        const ei = queryBuf[q]!;
        const hitT = sweptSegmentCircleT(
          x0,
          z0,
          x1,
          z1,
          soa.posX[ei]!,
          soa.posZ[ei]!,
          soa.radius[ei]! + projRadius,
        );
        if (hitT >= 0) {
          sweptHits += 1;
          break;
        }
      }
      if (Math.abs(x1) > 22 || Math.abs(z1) > 22) {
        projX[p] = 0;
        projZ[p] = 0;
      } else {
        projX[p] = x1;
        projZ[p] = z1;
      }
    }

    // Update 250 pickups (magnet pull + light merge distance check).
    for (let g = 0; g < pickupCount; g += 1) {
      if (pickAlive[g] === 0) continue;
      const dx = playerX - pickX[g]!;
      const dz = playerZ - pickZ[g]!;
      const dSq = dx * dx + dz * dz;
      if (dSq < 18 && dSq > 0.01) {
        const d = Math.sqrt(dSq);
        pickX[g] = pickX[g]! + (dx / d) * 6.5 * dt;
        pickZ[g] = pickZ[g]! + (dz / d) * 6.5 * dt;
      } else if (dSq <= 0.09) {
        pickupMerges += 1;
        // Respawn outward to maintain steady 250 active pickups for benchmark.
        const a = rng() * Math.PI * 2;
        pickX[g] = Math.cos(a) * 16;
        pickZ[g] = Math.sin(a) * 16;
      }
    }

    const elapsed = nowMs() - t0;
    tickTimes.push(elapsed);
  }

  // Verify no NaN & measure minimum pairwise separation across enemies.
  let minPairDistSq = Infinity;
  let checksumAcc = 0;
  for (let i = 0; i < enemyCount; i += 1) {
    const xi = soa.posX[i]!;
    const zi = soa.posZ[i]!;
    if (!Number.isFinite(xi) || !Number.isFinite(zi)) {
      hasNaN = true;
    }
    checksumAcc += Math.round(xi * 1000) + Math.round(zi * 1000);
    for (let j = i + 1; j < enemyCount; j += 1) {
      const dx = xi - soa.posX[j]!;
      const dz = zi - soa.posZ[j]!;
      const dSq = dx * dx + dz * dz;
      if (dSq < minPairDistSq) minPairDistSq = dSq;
    }
  }

  const sorted = [...tickTimes].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avgTickMs = sum / sorted.length;
  const p95TickMs = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!;
  const maxTickMs = sorted[sorted.length - 1]!;

  return {
    ticks,
    enemies: enemyCount,
    projectiles: projectileCount,
    pickups: pickupCount,
    avgTickMs,
    p95TickMs,
    maxTickMs,
    minEnemyPairDist: Number.isFinite(minPairDistSq) ? Math.sqrt(minPairDistSq) : 0,
    sweptHits,
    pickupMerges,
    hasNaN,
    checksum: computeFnv1aChecksum(`${seed}:${checksumAcc}:${sweptHits}`),
  };
}
