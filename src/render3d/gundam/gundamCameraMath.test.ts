/**
 * Unit tests for M1.5a Gundam Camera Math & Motion (`src/render3d/gundam/gundamCameraMath.test.ts`).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { GundamObstacleDef } from '../../gundam/gundamTypes.ts';
import {
  applyCameraLookDelta,
  applyRtsPanZoom,
  createGundamCameraState,
  GUNDAM_ADS_WORLD_FOV_DEG,
  GUNDAM_BASE_WORLD_FOV_DEG,
  GUNDAM_COCKPIT_CAMERA_FAR,
  GUNDAM_COCKPIT_CAMERA_NEAR,
  GUNDAM_ORBIT_DIVE_DURATION_SEC,
  GUNDAM_WORLD_CAMERA_FAR,
  GUNDAM_WORLD_CAMERA_NEAR,
  MAX_LOOK_DELTA_PX,
  requestCameraModeTransition,
  resolveCameraCollisionPullIn,
  resolveChaseToggleMode,
  resolvePossessToggleMode,
  sanitizeLookDelta,
  stepGundamCameraState,
  type CameraUnitTarget,
} from './gundamCameraMath.ts';

function makeRxTarget(overrides: Partial<CameraUnitTarget> = {}): CameraUnitTarget {
  return {
    id: 'rx78_1',
    unitClass: 'ace_ms',
    posX: 0,
    posY: 0,
    posZ: 0,
    yawRad: 0,
    heightM: 18,
    radiusM: 4.5,
    cockpitEyeRatio: 0.56,
    speedMps: 0,
    maxSpeedMps: 42,
    turnRateRadPerSec: 0,
    isBoosting: false,
    isAirborne: false,
    isAimingDownSights: false,
    ...overrides,
  };
}

describe('gundamCameraMath — M1.5a headless camera solvers', () => {
  it('locks world far plane >= 4500m and cockpit near plane <= 0.01m', () => {
    assert.equal(GUNDAM_WORLD_CAMERA_NEAR, 0.5);
    assert.ok(GUNDAM_WORLD_CAMERA_FAR >= 4500, 'far plane must clear Loum Earth limb (~2600m)');
    assert.equal(GUNDAM_COCKPIT_CAMERA_NEAR, 0.01);
    assert.ok(GUNDAM_COCKPIT_CAMERA_FAR >= 10);
    assert.equal(GUNDAM_ORBIT_DIVE_DURATION_SEC, 0.6);
  });

  it('guards against Pointer Lock exit/re-entry delta spikes and clamps pitch', () => {
    const spiked = sanitizeLookDelta(5000, -5000);
    const maxExpected = MAX_LOOK_DELTA_PX * 0.0024;
    assert.ok(Math.abs(spiked.dYawRad) <= maxExpected + 1e-9);
    assert.ok(Math.abs(spiked.dPitchRad) <= maxExpected + 1e-9);

    const state = createGundamCameraState({ mode: 'fps_cockpit' });
    applyCameraLookDelta(state, 0, 99, 'ace_ms');
    assert.ok(state.aimPitchRad <= 1.18 + 1e-6);
    applyCameraLookDelta(state, 0, -99, 'carrier');
    assert.ok(state.aimPitchRad >= -0.42 - 1e-6);
  });

  it('clamps RTS orbit pan/zoom safely inside scenario dimensions', () => {
    const state = createGundamCameraState({ mode: 'rts' });
    applyRtsPanZoom(state, 5000, -5000, 9999, { halfWidthM: 360, halfDepthM: 300 });
    assert.ok(state.rts.targetX <= 360);
    assert.ok(state.rts.targetZ <= 300);
    assert.equal(state.rts.distanceM, state.rts.maxDistanceM);
    applyRtsPanZoom(state, 0, 0, -9999, { halfWidthM: 360, halfDepthM: 300 });
    assert.equal(state.rts.distanceM, state.rts.minDistanceM);
  });

  it('pans RTS camera forward (W), back (S), right (D), and left (A) relative to screen yaw', () => {
    const bounds = { halfWidthM: 500, halfDepthM: 500 };

    // Yaw 0: camera sits at +Z looking down -Z
    const s0 = createGundamCameraState({ mode: 'rts', targetX: 0, targetZ: 0 });
    applyRtsPanZoom(s0, 0, 20, 0, bounds);
    assert.ok(Math.abs(s0.rts.targetX) < 1e-6);
    assert.ok(s0.rts.targetZ < -19.9, 'W (panForward > 0) must move target into screen (-Z)');

    applyRtsPanZoom(s0, 20, 0, 0, bounds);
    assert.ok(s0.rts.targetX > 19.9, 'D (panRight > 0) must move target screen-right (+X)');

    // Yaw +PI/2: camera sits at +X looking down -X (screen right = -Z)
    const s90 = createGundamCameraState({ mode: 'rts', targetX: 0, targetZ: 0 });
    s90.rts.yawRad = Math.PI / 2;
    applyRtsPanZoom(s90, 0, 20, 0, bounds);
    assert.ok(s90.rts.targetX < -19.9, 'W at yaw=PI/2 must move target down -X');
    assert.ok(Math.abs(s90.rts.targetZ) < 1e-6);

    applyRtsPanZoom(s90, 20, 0, 0, bounds);
    assert.ok(s90.rts.targetZ < -19.9, 'D at yaw=PI/2 must move target down -Z');
  });

  it('toggles Tab/V and F5/Y cleanly across MS and Battleship carriers', () => {
    assert.equal(resolvePossessToggleMode('rts', 'ace_ms'), 'fps_cockpit');
    assert.equal(resolvePossessToggleMode('rts', 'carrier'), 'bridge');
    assert.equal(resolvePossessToggleMode('fps_cockpit', 'ace_ms'), 'rts');
    assert.equal(resolveChaseToggleMode('fps_cockpit', 'ace_ms'), 'third_person');
    assert.equal(resolveChaseToggleMode('third_person', 'ace_ms'), 'fps_cockpit');
    assert.equal(resolveChaseToggleMode('bridge', 'carrier'), 'third_person');
    assert.equal(resolveChaseToggleMode('third_person', 'carrier'), 'bridge');
    assert.equal(resolveChaseToggleMode('rts', 'ace_ms'), 'rts');
  });

  it('executes 0.6s orbital dive with arc lift and hides exterior hull in FPS cockpit', () => {
    const state = createGundamCameraState({ mode: 'rts', targetX: 0, targetZ: 0, distanceM: 180 });
    const rx = makeRxTarget();
    stepGundamCameraState(state, null, { dt: 0.016, theaterId: 'oneill_colony' });

    requestCameraModeTransition(state, 'fps_cockpit', { unitId: rx.id, unitYawRad: 0 });
    assert.equal(state.transition.active, true);
    assert.equal(state.transition.durationSec, 0.6);

    // Mid-dive: exterior hull still visible and interior pass not popped yet
    stepGundamCameraState(state, rx, { dt: 0.15, theaterId: 'oneill_colony' });
    assert.equal(state.hidePossessedExteriorMesh, false);
    assert.equal(state.renderCockpitInteriorPass, false);

    // Complete dive across clamped 0.1s frames: cockpit pass on, exterior hull hidden
    for (let i = 0; i < 6; i++) {
      stepGundamCameraState(state, rx, { dt: 0.1, theaterId: 'oneill_colony' });
    }
    assert.equal(state.transition.active, false);
    assert.equal(state.hidePossessedExteriorMesh, true);
    assert.equal(state.renderCockpitInteriorPass, true);
    assert.ok(Number.isFinite(state.worldPose.posY));

    // Under reducedFlashing, transition snaps immediately with zero arc
    requestCameraModeTransition(state, 'rts', { unitPosX: 0, unitPosZ: 0, reducedFlashing: true });
    assert.equal(state.transition.active, false);
    stepGundamCameraState(state, rx, { dt: 0.016, theaterId: 'oneill_colony', reducedFlashing: true });
    assert.equal(state.hidePossessedExteriorMesh, false);
    assert.equal(state.renderCockpitInteriorPass, false);
  });

  it('maintains fixed right-shoulder offset and tightens FOV smoothly on ADS', () => {
    const state = createGundamCameraState({ mode: 'third_person' });
    const rx = makeRxTarget({ isAimingDownSights: false });
    for (let i = 0; i < 40; i++) {
      stepGundamCameraState(state, rx, { dt: 0.03, theaterId: 'earth_gravity' });
    }
    const hipX = state.worldPose.posX;
    const hipZ = state.worldPose.posZ;
    assert.ok(hipX > 0.5, 'right-shoulder chase camera must sit on +X right side');
    assert.ok(hipZ > 6, 'chase camera must trail behind -Z forward axis');
    assert.ok(Math.abs(state.worldPose.fovDeg - GUNDAM_BASE_WORLD_FOV_DEG) < 0.5);

    const rxAds = makeRxTarget({ isAimingDownSights: true });
    for (let i = 0; i < 45; i++) {
      stepGundamCameraState(state, rxAds, { dt: 0.03, theaterId: 'earth_gravity' });
    }
    assert.ok(state.worldPose.posZ < hipZ, 'ADS must tighten closer over the shoulder');
    assert.ok(Math.abs(state.worldPose.fovDeg - GUNDAM_ADS_WORLD_FOV_DEG) < 0.6);
  });

  it('pulls chase camera cleanly in front of box, cylinder, asteroid, and ground obstacles', () => {
    const obstacles: GundamObstacleDef[] = [
      {
        id: 'wall_a',
        shape: 'box',
        label: 'Bulkhead Wall',
        x: 0,
        y: 0,
        z: 8,
        radiusOrHalfW: 12,
        halfD: 2,
        heightM: 40,
        blocksMovement: true,
        blocksLineOfSight: true,
        destructible: false,
        maxHp: 0,
      },
      {
        id: 'silo_b',
        shape: 'cylinder',
        label: 'Mining Silo',
        x: 20,
        y: 0,
        z: 8,
        radiusOrHalfW: 4,
        halfD: 4,
        heightM: 32,
        blocksMovement: true,
        blocksLineOfSight: true,
        destructible: true,
        maxHp: 500,
      },
      {
        id: 'rock_c',
        shape: 'asteroid',
        label: 'Space Asteroid',
        x: -20,
        y: 12,
        z: 8,
        radiusOrHalfW: 5,
        halfD: 5,
        heightM: 10,
        blocksMovement: true,
        blocksLineOfSight: true,
        destructible: false,
        maxHp: 0,
      },
    ];

    const wallHit = resolveCameraCollisionPullIn(0, 12, 0, 0, 12, 18, obstacles, 'oneill_colony');
    assert.equal(wallHit.collided, true);
    assert.ok(wallHit.z < 6, 'camera must stop cleanly in front of box wall');

    const cylHit = resolveCameraCollisionPullIn(20, 12, 0, 20, 12, 18, obstacles, 'earth_gravity');
    assert.equal(cylHit.collided, true);
    assert.ok(cylHit.z < 4.5, 'camera must stop cleanly outside cylinder');

    // Destroyed destructible obstacle must be ignored
    const destroyedHit = resolveCameraCollisionPullIn(
      20,
      12,
      0,
      20,
      12,
      18,
      obstacles,
      'earth_gravity',
      new Set(['silo_b']),
    );
    assert.equal(destroyedHit.collided, false);

    // Zero-G asteroid sphere pull-in
    const rockHit = resolveCameraCollisionPullIn(-20, 12, 0, -20, 12, 18, obstacles, 'zero_g_space');
    assert.equal(rockHit.collided, true);
    assert.ok(rockHit.z < 3.5);

    // Earth ground clearance clamp
    const groundHit = resolveCameraCollisionPullIn(0, 4, 0, 0, -10, 12, [], 'earth_gravity');
    assert.equal(groundHit.collided, true);
    assert.ok(groundHit.y >= 0.74);
  });

  it('keeps cockpit bob minimal and suppresses all motion cleanly under reducedFlashing', () => {
    const state = createGundamCameraState({ mode: 'fps_cockpit' });
    const moving = makeRxTarget({ speedMps: 38, isBoosting: false, recoilPulse01: 1 });
    for (let i = 0; i < 30; i++) {
      stepGundamCameraState(state, moving, { dt: 0.02, theaterId: 'earth_gravity' });
    }
    // Deliberately minimal fatigue-free amplitudes
    assert.ok(Math.abs(state.cockpitOffset.y) < 0.05);
    assert.ok(Math.abs(state.cockpitOffset.x) < 0.03);
    assert.ok(state.motion.recoilKickZ >= 0 && state.motion.recoilKickZ < 0.05);

    // Reduced flashing zeroes bob, recoil, lean, and dip completely
    stepGundamCameraState(state, moving, {
      dt: 0.02,
      theaterId: 'earth_gravity',
      reducedFlashing: true,
    });
    assert.equal(state.cockpitOffset.x, 0);
    assert.equal(state.cockpitOffset.y, 0);
    assert.equal(state.cockpitOffset.z, 0);
    assert.equal(state.worldPose.rollRad, 0);
  });
});
