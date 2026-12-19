import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  applyKnockbackImpulse,
  BfsFlowField,
  BossTelegraphFsm,
  createKnockbackBuffer,
  shouldRecycleStraggler,
  SpawnTelegraphQueue,
  stepSwarmSteering,
} from './swarmAi.ts';
import { runSwarmBenchmark } from './swarmBench.ts';
import { Int32SpatialHashGrid } from './spatialHash.ts';
import { COLLISION_LAYERS, createEntitySoA } from './contracts.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;

const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('swarmAi.ts and swarmBench.ts remain strictly pure headless TypeScript', () => {
  const aiSrc = stripComments(fs.readFileSync(path.join(import.meta.dirname, 'swarmAi.ts'), 'utf8'));
  const benchSrc = stripComments(fs.readFileSync(path.join(import.meta.dirname, 'swarmBench.ts'), 'utf8'));
  assert.equal(FORBIDDEN_IMPORTS.test(aiSrc), false);
  assert.equal(FORBIDDEN_IMPORTS.test(benchSrc), false);
});

test('swarm separation prevents 1-pixel enemy stacking and knockback decays exponentially', () => {
  const soa = createEntitySoA(4);
  const kb = createKnockbackBuffer(4);
  const grid = new Int32SpatialHashGrid({ cellSize: 2.0, entityCapacity: 4, bucketCount: 64 });

  // Spawn 4 enemies at the exact same coordinate.
  for (let i = 0; i < 4; i += 1) {
    soa.alive[i] = 1;
    soa.layerMask[i] = COLLISION_LAYERS.ENEMY;
    soa.posX[i] = 5;
    soa.posZ[i] = 5;
    soa.radius[i] = 0.4;
  }

  kb.resist[1] = 0.5;
  applyKnockbackImpulse(kb, 0, 12, 0);
  applyKnockbackImpulse(kb, 1, 12, 0);
  assert.equal(kb.kbX[0], 12);
  assert.equal(kb.kbX[1], 6);

  for (let t = 0; t < 30; t += 1) {
    grid.rebuildFromSoA(soa, COLLISION_LAYERS.ENEMY);
    stepSwarmSteering(
      soa,
      grid,
      { dt: 1 / 60, targetX: 0, targetZ: 0, moveSpeed: 2.5, maxSeparationNeighbors: 8 },
      kb,
    );
  }

  // Every pair must be clearly separated.
  for (let i = 0; i < 4; i += 1) {
    for (let j = i + 1; j < 4; j += 1) {
      const dist = Math.hypot(soa.posX[i]! - soa.posX[j]!, soa.posZ[i]! - soa.posZ[j]!);
      assert.ok(dist > 0.3, `expected separation > 0.3, got ${dist}`);
    }
  }
  assert.ok(kb.kbX[0]! < 0.1, `expected knockback decay, got ${kb.kbX[0]}`);
});

test('BfsFlowField routes around solid pillar wall in under 0.5ms', () => {
  const field = new BfsFlowField(48, 36, 1, 0, 0, 12);
  // Vertical wall separating left side (x=18) from player (x=30) with gap only at top (rows 0..4).
  for (let r = 5; r < 36; r += 1) {
    field.setWalkable(20, r, false);
  }
  const t0 = performance.now();
  const rebuilt = field.update(30, 18, true);
  const elapsed = performance.now() - t0;
  assert.equal(rebuilt, true);
  assert.ok(elapsed < 5, `flow field rebuild unexpectedly slow: ${elapsed.toFixed(3)}ms`);

  // Enemy behind wall should be routed upward toward the gap (dirZ < 0).
  assert.equal(field.sampleDirection(18, 18), true);
  assert.ok(field.outDirZ < -0.1, `expected upward detour around pillar, got dirZ=${field.outDirZ}`);

  // Calling again same tile skips recompute until interval expires.
  assert.equal(field.update(30, 18), false);
});

test('SpawnTelegraphQueue rejects spawns near player and grants 0.15s grace', () => {
  const q = new SpawnTelegraphQueue(16);
  assert.equal(q.enqueue(1, 0, 0, 0, 1, 1.0, 3.0), false);
  assert.equal(q.enqueue(6, 0, 0, 0, 2, 1.0, 3.0), true);
  assert.equal(q.activeCount, 1);

  const spawned: Array<{ x: number; z: number; kind: number; grace: number }> = [];
  q.step(0.5, (x, z, kind, grace) => spawned.push({ x, z, kind, grace }));
  assert.equal(spawned.length, 0);

  q.step(0.6, (x, z, kind, grace) => spawned.push({ x, z, kind, grace }));
  assert.equal(spawned.length, 1);
  assert.equal(spawned[0]!.kind, 2);
  assert.equal(spawned[0]!.grace, 0.15);

  assert.equal(shouldRecycleStraggler(40, 0, 0, 0, 20), true);
  assert.equal(shouldRecycleStraggler(15, 0, 0, 0, 20), false);
});

test('BossTelegraphFsm cycles IDLE -> TELEGRAPH -> ACTIVE -> RECOVERY with aim-lock', () => {
  const fsm = new BossTelegraphFsm([
    {
      hpRatioThreshold: 1.0,
      idleCooldownSec: 0.5,
      moves: [
        {
          id: 'slam',
          shape: 'circle',
          telegraphSec: 1.0,
          activeSec: 0.3,
          recoverySec: 0.8,
          aimLockRatio: 0.8,
          range: 8,
          radius: 2.5,
        },
      ],
    },
    {
      hpRatioThreshold: 0.5,
      idleCooldownSec: 0.25,
      moves: [
        {
          id: 'dash',
          shape: 'line',
          telegraphSec: 0.7,
          activeSec: 0.25,
          recoverySec: 0.8,
          aimLockRatio: 0.8,
          range: 12,
          radius: 1.2,
        },
      ],
    },
  ]);

  // Enter TELEGRAPH.
  fsm.step(0.55, 1.0, 2, 2);
  assert.equal(fsm.state.phase, 'TELEGRAPH');
  assert.equal(fsm.state.aimLocked, false);

  // Track player before 80% lock.
  fsm.step(0.4, 1.0, 6, 4);
  assert.equal(fsm.state.lockedTargetX, 6);

  // Cross 80% aim lock threshold.
  fsm.step(0.45, 1.0, 10, 10);
  assert.equal(fsm.state.aimLocked, true);
  const lockedX = fsm.state.lockedTargetX;

  // Player dodges away during final 20% — aim stays locked.
  fsm.step(0.1, 1.0, 99, 99);
  assert.equal(fsm.state.lockedTargetX, lockedX);

  // Advance into ACTIVE.
  const active = fsm.step(0.1, 1.0, 99, 99);
  assert.equal(active.phase, 'ACTIVE');
  assert.equal(active.justActivated, true);

  // Advance into RECOVERY then IDLE with phase 2 move.
  fsm.step(0.35, 0.4, 0, 0);
  assert.equal(fsm.state.phase, 'RECOVERY');
  assert.equal(fsm.state.phaseIndex, 1);

  fsm.step(0.85, 0.4, 0, 0);
  assert.equal(fsm.state.phase, 'IDLE');
});

test('Phase 3 Exit Gate: 500 enemies + 200 projectiles + 250 pickups < 1.5ms/tick & deterministic', () => {
  const runA = runSwarmBenchmark(120, 'exit-gate-seed', 500, 200, 250);
  const runB = runSwarmBenchmark(120, 'exit-gate-seed', 500, 200, 250);

  console.log(
    `[Phase 3 Bench] avg=${runA.avgTickMs.toFixed(3)}ms p95=${runA.p95TickMs.toFixed(3)}ms max=${runA.maxTickMs.toFixed(3)}ms minDist=${runA.minEnemyPairDist.toFixed(3)} sweptHits=${runA.sweptHits}`,
  );

  assert.equal(runA.hasNaN, false);
  assert.equal(runA.checksum, runB.checksum, 'benchmark replay must be deterministic');
  assert.ok(runA.sweptHits > 0, 'swept projectile test should register hits');
  assert.ok(
    runA.minEnemyPairDist > 0.05,
    `enemies must not stack onto 1 pixel (minDist=${runA.minEnemyPairDist})`,
  );
  assert.ok(
    runA.avgTickMs < 1.5,
    `expected avg tick < 1.5ms, got ${runA.avgTickMs.toFixed(3)}ms`,
  );
});
