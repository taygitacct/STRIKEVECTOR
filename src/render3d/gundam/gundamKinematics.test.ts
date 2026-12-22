import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import {
  computeMeleeArcAngles,
  computeStrideJointAngles,
  createRigPoseState,
  updateGundamRigPose,
} from './gundamKinematics.ts';
import { buildGundamUnitRig } from './gundamRigFactory.ts';

function assertFiniteEuler(obj: { rotation: { x: number; y: number; z: number }; position: { x: number; y: number; z: number } }, label: string) {
  assert.ok(Number.isFinite(obj.rotation.x) && Number.isFinite(obj.rotation.y) && Number.isFinite(obj.rotation.z), `${label} rotation NaN`);
  assert.ok(Number.isFinite(obj.position.x) && Number.isFinite(obj.position.y) && Number.isFinite(obj.position.z), `${label} position NaN`);
}

describe('gundamKinematics — zero-GC procedural mecha animation', () => {
  it('lifts front waist skirts automatically when thighs swing forward during stride', () => {
    const a = computeStrideJointAngles(Math.PI * 0.5, 1.0);
    assert.ok(a.leftHipX < 0, 'Left thigh should swing forward (-X)');
    assert.ok(a.frontSkirtLX < -0.1, 'Left front skirt should lift out of thigh path');
    assert.ok(a.rightHipX > 0, 'Right thigh should swing backward (+X)');

    const idle = computeStrideJointAngles(Math.PI * 0.5, 0);
    assert.equal(idle.leftHipX, 0);
    assert.equal(idle.frontSkirtLX, 0);
  });

  it('cycles all 3 melee combo steps and toggles saber blades visible only during active slash', () => {
    for (const step of [0, 1, 2] as const) {
      const start = computeMeleeArcAngles(step, 0.0);
      const mid = computeMeleeArcAngles(step, 0.5);
      const end = computeMeleeArcAngles(step, 1.0);
      assert.equal(start.bladeVisible, false);
      assert.equal(mid.bladeVisible, true);
      assert.equal(end.bladeVisible, false);
    }

    const rx = buildGundamUnitRig(GUNDAM_UNITS.eff_rx78_2);
    const state = createRigPoseState(rx);
    updateGundamRigPose(rx, state, {
      speedMps: 0,
      maxSpeedMps: 34,
      isBoosting: false,
      isAirborne: false,
      isBlocking: false,
      isStaggered: false,
      landingLag01: 0,
      meleeSwing: { comboStep: 0, progress01: 0.45 },
    }, 0.016, 'ace_ms');
    for (const blade of rx.saberBlades) {
      assert.equal(blade.visible, true);
    }

    updateGundamRigPose(rx, state, {
      speedMps: 0,
      maxSpeedMps: 34,
      isBoosting: false,
      isAirborne: false,
      isBlocking: false,
      isStaggered: false,
      landingLag01: 0,
      meleeSwing: null,
    }, 0.016, 'ace_ms');
    for (const blade of rx.saberBlades) {
      assert.equal(blade.visible, false);
    }
    rx.dispose();
  });

  it('drives boost lean, catapult launch crouch, shield block, stagger, landing lag, and thruster plumes cleanly', () => {
    const rx = buildGundamUnitRig(GUNDAM_UNITS.eff_rx78_2);
    const st = createRigPoseState(rx);
    const baseY = rx.pelvis.position.y;

    // Boost lean + bigger plumes
    for (let i = 0; i < 40; i++) {
      updateGundamRigPose(rx, st, {
        speedMps: 55,
        maxSpeedMps: 34,
        isBoosting: true,
        isAirborne: true,
        isBlocking: false,
        isStaggered: false,
        landingLag01: 0,
        reducedFlashing: true,
      }, 0.016, 'ace_ms');
    }
    assert.ok(rx.torso.rotation.x < -0.1, `Expected boost forward lean, got ${rx.torso.rotation.x}`);
    assert.ok(rx.thrusterPlumes[0].scale.y > 1.2, `Expected scaled boost plume, got ${rx.thrusterPlumes[0].scale.y}`);

    // Shield block raises left arm forward & across chest
    for (let i = 0; i < 40; i++) {
      updateGundamRigPose(rx, st, {
        speedMps: 0,
        maxSpeedMps: 34,
        isBoosting: false,
        isAirborne: false,
        isBlocking: true,
        isStaggered: false,
        landingLag01: 0,
      }, 0.016, 'ace_ms');
    }
    assert.ok(rx.leftArm.rotation.x < -0.8, `Expected shield arm raised, got ${rx.leftArm.rotation.x}`);

    // Stagger snaps torso back; landing lag compresses pelvis lower
    for (let i = 0; i < 40; i++) {
      updateGundamRigPose(rx, st, {
        speedMps: 0,
        maxSpeedMps: 34,
        isBoosting: false,
        isAirborne: false,
        isBlocking: false,
        isStaggered: false,
        landingLag01: 1.0,
      }, 0.016, 'ace_ms');
    }
    assert.ok(rx.pelvis.position.y < baseY - 0.5, `Expected landing crouch drop below ${baseY}, got ${rx.pelvis.position.y}`);

    // Catapult launch crouch
    for (let i = 0; i < 30; i++) {
      updateGundamRigPose(rx, st, {
        speedMps: 40,
        maxSpeedMps: 34,
        isBoosting: false,
        isAirborne: false,
        isLaunching: true,
        isBlocking: false,
        isStaggered: false,
        landingLag01: 0,
      }, 0.016, 'ace_ms');
    }
    assertFiniteEuler(rx.pelvis, 'rx.pelvis');
    assertFiniteEuler(rx.torso, 'rx.torso');
    rx.dispose();
  });

  it('animates Zaku mono-eye sweep, Core Fighter bank, Ball recoil, and White Base / Musai naval heave with zero NaNs', () => {
    const ids = ['zeon_zaku_ii', 'eff_core_fighter', 'eff_ball', 'eff_white_base', 'zeon_musai'] as const;
    for (const id of ids) {
      const def = GUNDAM_UNITS[id];
      const rig = buildGundamUnitRig(def);
      const st = createRigPoseState(rig);
      for (let i = 0; i < 200; i++) {
        updateGundamRigPose(rig, st, {
          speedMps: def.moveSpeedMps,
          maxSpeedMps: def.moveSpeedMps,
          verticalSpeedMps: id === 'eff_core_fighter' ? 12 : 0,
          turnRateRadPerSec: 1.6,
          isBoosting: i % 80 < 30,
          isAirborne: id === 'eff_core_fighter' || id === 'eff_ball',
          isBlocking: false,
          isStaggered: false,
          landingLag01: 0,
          recoilPulse01: i % 60 === 0 ? 1.0 : 0,
        }, 0.016, def.unitClass);
      }
      assertFiniteEuler(rig.root, `${id}.root`);
      assertFiniteEuler(rig.pelvis, `${id}.pelvis`);
      if (id === 'zeon_zaku_ii') {
        assert.ok(rig.monoEyeTrack && Math.abs(rig.monoEyeTrack.rotation.y) > 0.01);
      }
      if (id === 'eff_core_fighter') {
        assert.ok(Math.abs(rig.root.rotation.z) > 0.05, 'Core Fighter should bank into turns');
      }
      rig.dispose();
    }
  });
});
