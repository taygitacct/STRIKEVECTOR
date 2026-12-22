/**
 * Unit tests for M1.6 zero-GC Combat VFX Pool (`src/render3d/gundam/gundamVfx.test.ts`).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createGundamVfxPool } from './gundamVfx.ts';

describe('gundamVfx — M1.6 pooled InstancedMesh combat VFX', () => {
  it('enforces pool capacity caps cleanly without throwing or overflowing', () => {
    const pool = createGundamVfxPool({ maxBolts: 8, maxRibbons: 4, maxSpheres: 6, maxRings: 4, maxSparks: 12 });
    for (let i = 0; i < 20; i++) {
      pool.spawnBolt({
        x: i, y: 10, z: 0, dirX: 0, dirY: 0, dirZ: -1, speedMps: 180,
        style: i % 2 === 0 ? 'beam_pink' : 'ballistic_gold',
      });
    }
    const stats = pool.getStats();
    assert.equal(stats.activeBolts, 8, 'active bolts must clamp to pool capacity');
    assert.equal(stats.maxBolts, 8);
    pool.dispose();
  });

  it('advances projectiles, expires lifetimes cleanly, and never emits NaNs', () => {
    const pool = createGundamVfxPool();
    pool.spawnBolt({
      x: 0, y: 12, z: 0, dirX: 0, dirY: 0, dirZ: -1, speedMps: 100, lifetimeSec: 0.25, style: 'mega_cyan',
    });
    pool.spawnMeleeRibbon({ x: 2, y: 11, z: -3, yawRad: 0.4, comboStep: 1, style: 'beam_saber_pink', lifetimeSec: 0.2 });
    pool.spawnExplosion({ x: 0, y: 8, z: -20, radiusM: 9, lifetimeSec: 0.3, sparkCount: 10 });
    pool.spawnShieldBlock({ x: 0, y: 10, z: -2, normalX: 0, normalY: 0, normalZ: 1 });
    pool.spawnStaggerBurst(0, 10, -4, 6);

    pool.update(0.05, false);
    let stats = pool.getStats();
    assert.ok(stats.activeBolts === 1 && stats.activeRibbons === 1 && stats.activeSpheres >= 1 && stats.activeRings >= 2);

    const arr = pool.boltMesh.instanceMatrix.array;
    for (let i = 0; i < arr.length; i++) {
      assert.ok(Number.isFinite(arr[i]!), `instanceMatrix[${i}] must be finite`);
    }

    // Expire all slots safely
    for (let k = 0; k < 20; k++) pool.update(0.08, false);
    stats = pool.getStats();
    assert.equal(stats.activeBolts, 0);
    assert.equal(stats.activeRibbons, 0);
    assert.equal(stats.activeSpheres, 0);
    assert.equal(stats.activeRings, 0);
    assert.equal(stats.activeSparks, 0);
    pool.dispose();
  });

  it('softens sphere/ring peak opacity under reducedFlashing and clears safely on dispose', () => {
    const pool = createGundamVfxPool();
    pool.spawnExplosion({ x: 0, y: 5, z: 0, radiusM: 6 });
    pool.update(0.016, false);
    const brightOpacity = pool.getStats().lastSpherePeakOpacity;
    pool.update(0.016, true);
    const calmOpacity = pool.getStats().lastSpherePeakOpacity;
    assert.ok(calmOpacity < brightOpacity * 0.5, 'reducedFlashing must meaningfully soften flash opacity');

    pool.dispose();
    assert.equal(pool.getStats().activeSpheres, 0);
    assert.equal(pool.spawnBolt({ x: 0, y: 0, z: 0, dirX: 0, dirY: 0, dirZ: -1, speedMps: 50, style: 'beam_pink' }), false);
  });
});
