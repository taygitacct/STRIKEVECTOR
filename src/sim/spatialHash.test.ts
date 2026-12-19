import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BossColliderList,
  computeProjectileSubsteps,
  Int32SpatialHashGrid,
  needsProjectileSubstep,
  sweptSegmentCircleT,
  sweptSegmentCircleTest,
} from './spatialHash.ts';
import { COLLISION_LAYERS, createEntitySoA } from './contracts.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;

test('spatialHash.ts remains strictly pure headless TypeScript', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, 'spatialHash.ts'), 'utf8');
  assert.equal(FORBIDDEN_IMPORTS.test(src), false);
});

test('Int32SpatialHashGrid rebuilds from SoA and queries accurately without duplicates', () => {
  const soa = createEntitySoA(1200);
  const grid = new Int32SpatialHashGrid({
    cellSize: 2.25,
    entityCapacity: 1200,
    bucketCount: 1024,
  });

  // Populate across negative and positive coordinates, mix layers.
  for (let i = 0; i < 1000; i += 1) {
    soa.alive[i] = 1;
    soa.layerMask[i] = i % 2 === 0 ? COLLISION_LAYERS.ENEMY : COLLISION_LAYERS.PICKUP;
    soa.posX[i] = ((i % 40) - 20) * 1.1;
    soa.posZ[i] = (Math.floor(i / 40) - 12) * 1.1;
  }

  const inserted = grid.rebuildFromSoA(soa, COLLISION_LAYERS.ENEMY);
  assert.equal(inserted, 500);

  const out = new Int32Array(256);
  const radius = 5.0;
  const count = grid.queryRadiusInto(0, 0, radius, soa.posX, soa.posZ, out);

  // Brute-force ground truth check + uniqueness check.
  const got = new Set<number>();
  for (let i = 0; i < count; i += 1) {
    const idx = out[i]!;
    assert.equal(got.has(idx), false, `duplicate index ${idx} returned`);
    got.add(idx);
  }

  const expected = new Set<number>();
  for (let i = 0; i < 1000; i += 2) {
    if (Math.hypot(soa.posX[i]!, soa.posZ[i]!) <= radius) {
      expected.add(i);
    }
  }
  assert.equal(got.size, expected.size);
  for (const idx of expected) {
    assert.equal(got.has(idx), true);
  }

  const nearest = grid.findNearest(0.05, 0.05, 3, soa.posX, soa.posZ);
  assert.ok(nearest >= 0);
  assert.equal(soa.layerMask[nearest], COLLISION_LAYERS.ENEMY);
});

test('sweptSegmentCircleTest eliminates high-speed tunneling', () => {
  // Projectile jumps from x=-10 to x=+10 across a thin target at (0, 0.2) radius 0.4.
  const hit = sweptSegmentCircleTest(-10, 0, 10, 0, 0, 0.2, 0.4);
  assert.equal(hit.hit, true);
  assert.ok(hit.t > 0.45 && hit.t < 0.55);

  // Segment stops before target -> miss.
  assert.equal(sweptSegmentCircleT(-10, 0, -2, 0, 0, 0, 0.4), -1);

  // Already overlapping -> t === 0.
  assert.equal(sweptSegmentCircleT(0, 0, 10, 0, 0.1, 0, 0.4), 0);

  // Miss perpendicular.
  assert.equal(sweptSegmentCircleT(-10, 1.5, 10, 1.5, 0, 0, 0.4), -1);

  // Substep heuristic.
  assert.equal(needsProjectileSubstep(60, 0, 1 / 60, 0.4), true);
  assert.equal(needsProjectileSubstep(5, 0, 1 / 60, 0.4), false);
  assert.ok(computeProjectileSubsteps(120, 0, 1 / 60, 0.4) >= 4);
});

test('BossColliderList handles oversized boss swept hits independently of grid', () => {
  const bosses = new BossColliderList(4);
  assert.equal(bosses.add(99, 5, 0, 3.2), true);
  assert.equal(bosses.add(100, 14, 0, 4.0), true);

  const slot = bosses.sweepSegment(0, 0, 20, 0, 0.25);
  assert.equal(slot, 0);
  assert.equal(bosses.entityIndex[slot], 99);

  assert.equal(bosses.sweepSegment(0, 10, 20, 10, 0.25), -1);
});
