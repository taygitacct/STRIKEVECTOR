/**
 * Unit tests for M1.5b Dual-Camera Zero-Clip Orchestrator (`src/render3d/gundam/gundamCameraRig.test.ts`).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { GUNDAM_SCENARIOS, GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import { buildGundamArena } from './gundamArenas.ts';
import {
  GUNDAM_COCKPIT_CAMERA_FAR,
  GUNDAM_COCKPIT_CAMERA_NEAR,
  GUNDAM_WORLD_CAMERA_FAR,
  GUNDAM_WORLD_CAMERA_NEAR,
  requestCameraModeTransition,
} from './gundamCameraMath.ts';
import { createGundamDualCameraRig, type DualPassRendererLike } from './gundamCameraRig.ts';
import { buildGundamUnitRig } from './gundamRigFactory.ts';

describe('gundamCameraRig — M1.5b dual-camera pass & self-occlusion', () => {
  it('configures world and cockpit projection frustums with zero-clip ranges', () => {
    const rig = createGundamDualCameraRig({ aspect: 16 / 9 });
    assert.equal(rig.worldCamera.near, GUNDAM_WORLD_CAMERA_NEAR);
    assert.equal(rig.worldCamera.far, GUNDAM_WORLD_CAMERA_FAR);
    assert.equal(rig.cockpitCamera.near, GUNDAM_COCKPIT_CAMERA_NEAR);
    assert.equal(rig.cockpitCamera.far, GUNDAM_COCKPIT_CAMERA_FAR);
    rig.setAspect(21 / 9);
    assert.ok(Math.abs(rig.worldCamera.aspect - 21 / 9) < 1e-6);
    assert.ok(Math.abs(rig.cockpitCamera.aspect - 21 / 9) < 1e-6);
    rig.dispose();
  });

  it('renders world pass -> hides hull in FPS -> restores hull -> clearDepth() -> cockpit pass', () => {
    const rig = createGundamDualCameraRig({ aspect: 16 / 9 });
    const worldScene = new THREE.Scene();
    const exteriorMesh = new THREE.Group();
    exteriorMesh.visible = true;

    const events: string[] = [];
    const mockRenderer: DualPassRendererLike = {
      autoClear: true,
      clear: () => events.push('clear'),
      clearDepth: () => events.push('clearDepth'),
      render: (scene) => {
        if (scene === worldScene) {
          events.push(`world(hullVisible=${exteriorMesh.visible})`);
        } else if (scene === rig.cockpitScene) {
          events.push('cockpit');
        }
      },
    };

    const rx = Object.values(GUNDAM_UNITS).find((u) => u.id === 'eff_rx78_2')!;
    rig.setActiveCockpitTheme(rx.cockpitEra, rx.camp, rx.id, rx.unitClass);

    // 1. RTS mode: single world pass, hull visible, no clearDepth cockpit pass
    rig.update(null, { dt: 0.016, elapsedSec: 0, theaterId: 'oneill_colony' });
    rig.renderDualPass(mockRenderer, worldScene, exteriorMesh);
    assert.deepEqual(events, ['clear', 'world(hullVisible=true)']);
    assert.equal(mockRenderer.autoClear, true, 'must restore renderer.autoClear');

    // 2. FPS Cockpit mode: hull hidden ONLY during world pass, restored immediately, then clearDepth + cockpit
    events.length = 0;
    requestCameraModeTransition(rig.state, 'fps_cockpit', {
      unitId: rx.id,
      unitYawRad: 0,
      reducedFlashing: true,
    });
    rig.update(
      {
        id: rx.id,
        unitClass: rx.unitClass,
        posX: 0,
        posY: 0,
        posZ: 0,
        yawRad: 0,
        heightM: rx.heightM,
        radiusM: rx.radiusM,
        cockpitEyeRatio: rx.cockpitEyeRatio,
        speedMps: 18,
        maxSpeedMps: rx.moveSpeedMps,
        isBoosting: false,
        isAirborne: false,
        isAimingDownSights: false,
      },
      { dt: 0.016, elapsedSec: 0.5, theaterId: 'oneill_colony', reducedFlashing: true },
    );
    rig.renderDualPass(mockRenderer, worldScene, exteriorMesh);
    assert.deepEqual(events, ['clear', 'world(hullVisible=false)', 'clearDepth', 'cockpit']);
    assert.equal(exteriorMesh.visible, true, 'exterior mesh must be restored after world pass');

    // 3. Third-person chase mode: hull visible, no cockpit interior pass
    events.length = 0;
    requestCameraModeTransition(rig.state, 'third_person', {
      unitId: rx.id,
      reducedFlashing: true,
    });
    rig.update(
      {
        id: rx.id,
        unitClass: rx.unitClass,
        posX: 0,
        posY: 0,
        posZ: 0,
        yawRad: 0,
        heightM: rx.heightM,
        radiusM: rx.radiusM,
        cockpitEyeRatio: rx.cockpitEyeRatio,
        speedMps: 18,
        maxSpeedMps: rx.moveSpeedMps,
        isBoosting: false,
        isAirborne: false,
        isAimingDownSights: false,
      },
      { dt: 0.016, elapsedSec: 1.0, theaterId: 'oneill_colony', reducedFlashing: true },
    );
    rig.renderDualPass(mockRenderer, worldScene, exteriorMesh);
    assert.deepEqual(events, ['clear', 'world(hullVisible=true)']);

    rig.dispose();
  });

  it('audits all 12 UC 1979 units for safe finite eye/bridge & chase poses', () => {
    const rig = createGundamDualCameraRig({ aspect: 16 / 9 });
    for (const unit of Object.values(GUNDAM_UNITS)) {
      const theme = rig.setActiveCockpitTheme(unit.cockpitEra, unit.camp, unit.id, unit.unitClass);
      assert.ok(theme.length > 0);
      const targetMode = unit.unitClass === 'carrier' ? 'bridge' : 'fps_cockpit';
      requestCameraModeTransition(rig.state, targetMode, {
        unitId: unit.id,
        unitYawRad: 0,
        reducedFlashing: true,
      });
      rig.update(
        {
          id: unit.id,
          unitClass: unit.unitClass,
          posX: 10,
          posY: 0,
          posZ: -5,
          yawRad: 0,
          heightM: unit.heightM,
          radiusM: unit.radiusM,
          cockpitEyeRatio: unit.cockpitEyeRatio,
          speedMps: 0,
          maxSpeedMps: unit.moveSpeedMps,
          isBoosting: false,
          isAirborne: false,
          isAimingDownSights: false,
        },
        { dt: 0.016, elapsedSec: 1.0, theaterId: 'zero_g_space', reducedFlashing: true },
      );
      assert.ok(Number.isFinite(rig.worldCamera.position.y), `${unit.id} camera Y must be finite`);
      assert.ok(rig.worldCamera.fov >= 48 && rig.worldCamera.fov <= 70, `${unit.id} FOV out of comfortable band`);
    }
    rig.dispose();
  });

  it('matches catalog cockpitEyeRatio to live 3D rig cockpitEyeAnchor within 0.35m for all 12 UC 1979 units', () => {
    const anchorPos = new THREE.Vector3();
    for (const unit of Object.values(GUNDAM_UNITS)) {
      const rig = buildGundamUnitRig(unit);
      rig.root.updateMatrixWorld(true);
      rig.cockpitEyeAnchor.getWorldPosition(anchorPos);
      const catalogEyeY = unit.heightM * unit.cockpitEyeRatio;
      const diffM = Math.abs(catalogEyeY - anchorPos.y);
      assert.ok(
        diffM <= 0.35,
        `${unit.id}: catalog eyeY ${catalogEyeY.toFixed(2)}m vs rig anchor ${anchorPos.y.toFixed(2)}m (diff ${diffM.toFixed(2)}m)`,
      );
      rig.dispose();
    }
  });

  it('scales cockpit landingDipY proportionally between pilots and mobile suits', () => {
    const pilot = GUNDAM_UNITS.eff_pilot!;
    const rx = GUNDAM_UNITS.eff_rx78_2!;

    const measureDip = (unit: typeof pilot) => {
      const rig = createGundamDualCameraRig({ aspect: 16 / 9 });
      requestCameraModeTransition(rig.state, 'fps_cockpit', {
        unitId: unit.id,
        unitYawRad: 0,
        reducedFlashing: true,
      });
      const baseTarget = {
        id: unit.id,
        unitClass: unit.unitClass,
        posX: 0,
        posY: 0,
        posZ: 0,
        yawRad: 0,
        heightM: unit.heightM,
        radiusM: unit.radiusM,
        cockpitEyeRatio: unit.cockpitEyeRatio,
        speedMps: 0,
        maxSpeedMps: unit.moveSpeedMps,
        isBoosting: false,
        isAirborne: false,
        isAimingDownSights: false,
      };
      rig.update(baseTarget, { dt: 0.016, elapsedSec: 0, theaterId: 'earth_gravity', reducedFlashing: true });
      const baselineY = rig.worldCamera.position.y;
      rig.update(
        { ...baseTarget, landingLag01: 1.0 },
        { dt: 0.05, elapsedSec: 0.05, theaterId: 'earth_gravity', reducedFlashing: false },
      );
      const dipM = Math.abs(baselineY - rig.worldCamera.position.y);
      rig.dispose();
      return dipM;
    };

    const pilotDip = measureDip(pilot);
    const msDip = measureDip(rx);
    assert.ok(pilotDip < 0.08, `pilot landing dip ${pilotDip.toFixed(3)}m must stay subtle (< 0.08m)`);
    assert.ok(msDip > pilotDip * 2.5, `MS landing dip ${msDip.toFixed(3)}m should exceed pilot ${pilotDip.toFixed(3)}m`);
    assert.ok(msDip <= 0.36, `MS landing dip ${msDip.toFixed(3)}m must remain clamped <= 0.36m`);
  });

  it('keeps farthest astronomical landmarks inside GUNDAM_WORLD_CAMERA_FAR across all UC arenas', () => {
    const tmp = new THREE.Vector3();
    for (const sc of GUNDAM_SCENARIOS) {
      const arena = buildGundamArena(sc, { isSoftwareGl: true, reducedFlashing: true });
      arena.root.updateMatrixWorld(true);
      const corner = new THREE.Vector3(sc.halfWidthM, 0, sc.halfDepthM);
      let maxDist = 0;
      arena.astronomicalLayer.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          obj.geometry.computeBoundingSphere();
          const bs = obj.geometry.boundingSphere;
          if (!bs) return;
          obj.getWorldPosition(tmp);
          const dist = tmp.distanceTo(corner) + bs.radius;
          if (dist > maxDist) maxDist = dist;
        }
      });
      assert.ok(
        maxDist < GUNDAM_WORLD_CAMERA_FAR,
        `${sc.id}: farthest landmark ${maxDist.toFixed(0)}m exceeds far clip ${GUNDAM_WORLD_CAMERA_FAR}m`,
      );
      arena.dispose();
    }
  });
});
