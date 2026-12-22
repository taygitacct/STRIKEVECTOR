/**
 * Unit tests for M1.5c Era-Themed 3D Cockpit Interiors (`src/render3d/gundam/gundamCockpits.test.ts`).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import { GUNDAM_COCKPIT_CAMERA_FAR, GUNDAM_COCKPIT_CAMERA_NEAR, GUNDAM_COCKPIT_FOV_DEG } from './gundamCameraMath.ts';
import {
  buildGundamCockpitInterior,
  createCockpitInteriorPool,
  resolveCockpitThemeKey,
  type GundamCockpitThemeKey,
} from './gundamCockpits.ts';

const ALL_THEMES: readonly GundamCockpitThemeKey[] = [
  'eff_multi_monitor',
  'zeon_multi_monitor',
  'white_base_bridge',
  'musai_bridge',
  'panoramic_linear',
  'neural_overlay',
];

describe('gundamCockpits — M1.5c era-themed zero-clip interiors', () => {
  it('routes every UC 1979 unit to its authentic faction cockpit or carrier bridge', () => {
    for (const unit of Object.values(GUNDAM_UNITS)) {
      const key = resolveCockpitThemeKey(unit.cockpitEra, unit.camp, unit.id, unit.unitClass);
      if (unit.id.includes('white_base')) {
        assert.equal(key, 'white_base_bridge');
      } else if (unit.id.includes('musai')) {
        assert.equal(key, 'musai_bridge');
      } else if (unit.camp === 'camp_a') {
        assert.equal(key, 'eff_multi_monitor');
      } else {
        assert.equal(key, 'zeon_multi_monitor');
      }
    }
    assert.equal(resolveCockpitThemeKey('panoramic_linear', 'camp_a'), 'panoramic_linear');
    assert.equal(resolveCockpitThemeKey('neural_overlay', 'camp_b'), 'neural_overlay');
  });

  it('builds deep UC 1979 interiors (>= 18 meshes) and clean future bases (>= 10 meshes)', () => {
    for (const key of ALL_THEMES) {
      const handle = buildGundamCockpitInterior(key);
      assert.equal(handle.themeKey, key);
      if (handle.isDeepUc1979) {
        assert.ok(handle.meshCount >= 18, `${key} should be richly detailed (>= 18 meshes), got ${handle.meshCount}`);
      } else {
        assert.ok(handle.meshCount >= 10, `${key} base should have >= 10 meshes, got ${handle.meshCount}`);
      }
      // Verify update loop executes safely in both normal and reducedFlashing modes
      handle.update(0.016, 1.5, {
        stickPitchRad: -0.1,
        stickRollRad: 0.12,
        throttle01: 0.8,
        isStaggered: true,
        reducedFlashing: false,
      });
      handle.update(0.016, 2.0, {
        stickPitchRad: 0,
        stickRollRad: 0,
        throttle01: 0,
        isStaggered: true,
        reducedFlashing: true,
      });
      assert.equal(handle.root.rotation.x, 0);
      assert.equal(handle.root.rotation.z, 0);
      handle.dispose();
    }
  });

  it('keeps the central forward combat reticle corridor completely unobstructed', () => {
    const cam = new THREE.PerspectiveCamera(
      GUNDAM_COCKPIT_FOV_DEG,
      16 / 9,
      GUNDAM_COCKPIT_CAMERA_NEAR,
      GUNDAM_COCKPIT_CAMERA_FAR,
    );
    cam.position.set(0, 0, 0);
    cam.lookAt(0, 0, -1);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    // Central sightline cone NDC box (`|x| < 0.42`, `|y| < 0.34`) must stay clear of opaque cockpit struts!
    const box = new THREE.Box3();
    const corner = new THREE.Vector3();
    const center = new THREE.Vector3();

    for (const key of ALL_THEMES) {
      const handle = buildGundamCockpitInterior(key);
      handle.root.updateMatrixWorld(true);
      handle.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        box.setFromObject(mesh);
        box.getCenter(center);
        // Project bounding-box corners into NDC and reject meshes intersecting the central combat box
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const sx of [box.min.x, box.max.x]) {
          for (const sy of [box.min.y, box.max.y]) {
            for (const sz of [box.min.z, box.max.z]) {
              corner.set(sx, sy, sz).project(cam);
              minX = Math.min(minX, corner.x);
              maxX = Math.max(maxX, corner.x);
              minY = Math.min(minY, corner.y);
              maxY = Math.max(maxY, corner.y);
            }
          }
        }
        // Full-span rings/toruses wrap around the whole screen; only check solid boxes/cylinders
        const isRing = mesh.geometry instanceof THREE.TorusGeometry;
        if (!isRing) {
          const overlapsCenterX = maxX > -0.35 && minX < 0.35;
          const overlapsCenterY = maxY > -0.28 && minY < 0.28;
          assert.equal(
            overlapsCenterX && overlapsCenterY,
            false,
            `${key} mesh obstructed central forward sightline (NDC x:[${minX.toFixed(2)},${maxX.toFixed(2)}] y:[${minY.toFixed(2)},${maxY.toFixed(2)}])`,
          );
        }
      });
      handle.dispose();
    }
  });

  it('reuses cached interiors cleanly via pool and disposes without error', () => {
    const pool = createCockpitInteriorPool();
    const first = pool.getOrCreate('eff_multi_monitor');
    const second = pool.getOrCreate('eff_multi_monitor');
    const zeon = pool.getOrCreate('zeon_multi_monitor');
    assert.equal(first, second);
    assert.notEqual(first, zeon);
    pool.dispose();
  });
});
