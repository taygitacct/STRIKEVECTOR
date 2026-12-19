import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  CameraChoreographyRig,
  HITSTOP_DURATIONS_SEC,
  clampCameraPivot,
  computeTransitionEaseOut,
} from './cameraRig.ts';
import type { CameraPreset, CameraPresetId } from './contracts.ts';

const cameraPresetsData = JSON.parse(
  fs.readFileSync(new URL('../data/camera-presets.json', import.meta.url), 'utf8'),
) as { version: number; presets: Record<CameraPresetId, CameraPreset> };

test('cameraRig stays pure headless TS without rendering/DOM imports', () => {
  const src = fs.readFileSync(new URL('./cameraRig.ts', import.meta.url), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\bfrom\s+['"](three|pixi\.js|react)['"]/);
  assert.doesNotMatch(code, /\b(window|document|requestAnimationFrame)\b/);
});

test('camera presets include all 6 required modes with valid ranges', () => {
  const expected: CameraPresetId[] = [
    'explore_town',
    'explore_route',
    'explore_interior',
    'swarm_arena',
    'battle_idle',
    'battle_closeup',
  ];
  for (const id of expected) {
    const p = cameraPresetsData.presets[id];
    assert.ok(p, `Missing preset ${id}`);
    assert.equal(p.id, id);
    assert.ok(p.fovDeg >= 20 && p.fovDeg <= 60);
    assert.ok(p.distance > 4 && p.distance < 40);
    assert.ok(p.letterboxRatio >= 0 && p.letterboxRatio <= 0.15);
  }
  assert.ok(cameraPresetsData.presets.battle_idle.letterboxRatio > 0);
  assert.equal(cameraPresetsData.presets.explore_town.letterboxRatio, 0);
});

test('spring-damped transition smoothly converges toward battle_idle', () => {
  const rig = new CameraChoreographyRig(cameraPresetsData.presets.explore_town);
  rig.snapTo(2, 0, -1);
  rig.setTargetPreset(cameraPresetsData.presets.battle_idle);

  const mid = rig.step(2, 0, -1, 0.08);
  assert.ok(mid.distance < 16 && mid.distance > 11.5);
  assert.ok(mid.letterboxRatio > 0 && mid.letterboxRatio < 0.055);

  let end = mid;
  for (let i = 0; i < 60; i += 1) {
    end = rig.step(2, 0, -1, 1 / 60);
  }
  assert.ok(Math.abs(end.distance - 11.5) < 0.05);
  assert.ok(Math.abs(end.fovDeg - 30) < 0.1);
  assert.ok(Math.abs(end.letterboxRatio - 0.055) < 0.002);
});

test('trauma² shake leaves unshaken DoF pivot invariant and respects shakeScale=0', () => {
  const rig = new CameraChoreographyRig(cameraPresetsData.presets.explore_town);
  rig.snapTo(4, 0, 5);
  const baseline = { ...rig.step(4, 0, 5, 0) };

  rig.addTrauma(0.8);
  const shaken = { ...rig.step(4, 0, 5, 0.016) };
  // Unshaken pivot strictly invariant for DoF lock
  assert.equal(shaken.pivotX, baseline.pivotX);
  assert.equal(shaken.pivotY, baseline.pivotY);
  assert.equal(shaken.pivotZ, baseline.pivotZ);
  // Quadratic trauma amplitude strictly below linear trauma
  assert.ok(shaken.shakeAmplitude > 0 && shaken.shakeAmplitude < 0.8);
  // Camera position actually offsets under shake
  assert.notEqual(shaken.camX, baseline.camX);

  rig.setShakeScale(0);
  const calm = { ...rig.step(4, 0, 5, 0.016) };
  assert.equal(calm.shakeAmplitude, 0);
  assert.equal(calm.camX, baseline.camX);
  assert.equal(calm.camY, baseline.camY);
  assert.equal(calm.camZ, baseline.camZ);
});

test('hitstop durations freeze heavy/break impacts and boss_ko adds slow-mo tail', () => {
  assert.equal(HITSTOP_DURATIONS_SEC.light, 0);
  assert.ok(HITSTOP_DURATIONS_SEC.heavy >= 0.035 && HITSTOP_DURATIONS_SEC.heavy <= 0.055);
  assert.ok(HITSTOP_DURATIONS_SEC.break >= 0.08 && HITSTOP_DURATIONS_SEC.break <= 0.12);

  const rig = new CameraChoreographyRig(cameraPresetsData.presets.swarm_arena);
  rig.triggerHitstop('heavy');
  assert.equal(rig.step(0, 0, 0, 0.02).hitstopFrozen, true);
  assert.equal(rig.step(0, 0, 0, 0.04).hitstopFrozen, true);
  assert.equal(rig.step(0, 0, 0, 0.016).hitstopFrozen, false);

  rig.triggerHitstop('boss_ko');
  assert.equal(rig.step(0, 0, 0, 0.05).timeScale, 0);
  // Exhaust remaining 0.15s hitstop, then verify slow-mo tail
  rig.step(0, 0, 0, 0.1);
  rig.step(0, 0, 0, 0.06);
  const tail = rig.step(0, 0, 0, 0.05);
  assert.equal(tail.hitstopFrozen, false);
  assert.equal(tail.timeScale, 0.25);
});

test('21:9 bounds clamping keeps pivot inside margins and transition ease-out ends at 1', () => {
  const clamped = clampCameraPivot(40, -30, {
    minX: -20,
    maxX: 20,
    minZ: -15,
    maxZ: 15,
    marginX: 6.5,
    marginZ: 4,
  });
  assert.equal(clamped.x, 13.5);
  assert.equal(clamped.z, -11);
  assert.equal(computeTransitionEaseOut(0, 0.5), 0);
  assert.ok(computeTransitionEaseOut(0.25, 0.5) > 0.8);
  assert.equal(computeTransitionEaseOut(0.5, 0.5), 1);
});
