/**
 * Project G-COMMAND (Mobile Suit Command) — Procedural Pose Kinematics Driver
 * (`src/render3d/gundam/gundamKinematics.ts`)
 *
 * Zero-GC procedural animation controller driving ANY `GundamArticulatedRig`:
 * - Humanoid MS (`RX-78-2`, `GM`, `Zaku I`, `Zaku II`, `Char's Zaku II`, `Gouf`)
 * - Human Pilots (`EVA Normal Suit`)
 * - Support Pods & Jets (`RB-79 Ball`, `FF-X7 Core Fighter`)
 * - Capital Carriers (`SCV-70 White Base`, `Musai Cruiser`)
 *
 * States smoothly damped using frame-rate-independent exponential smoothing:
 * - Idle breathing + Zaku mono-eye sentry sweep
 * - Heavy stride walk cycle (with automatic front-skirt lift so thighs never clip!)
 * - Boost-hover dash lean + knee tuck + scaled additive vernier plumes
 * - Catapult Launch crouch-and-brace pose (for White Base & Musai bay launches!)
 * - Directional Shield Block (left forearm raised across chest)
 * - Ranged Aim Pitch + Recoil kickback
 * - 3-hit Melee Combo Arcs (toggles `saberBlades` visibility during active slash!)
 * - Stagger / Guard Break knockback jerk
 * - Earth Gravity Landing Lag knee compression
 */

import type { GundamUnitClass } from '../../gundam/gundamTypes.ts';
import type { GundamArticulatedRig } from './gundamRigBuilderShared.ts';

export type GundamChassisPoseKind = 'humanoid' | 'ball' | 'fighter' | 'carrier';

/** Read-only per-frame kinematic inputs emitted from `GundamSim` or Hangar preview. */
export interface RigPoseInput {
  /** Horizontal speed in m/s (0 = stationary). */
  readonly speedMps: number;
  /** Nominal cruise speed in m/s (used to normalize stride & lean). */
  readonly maxSpeedMps: number;
  /** Vertical speed in m/s (+up, -down). */
  readonly verticalSpeedMps?: number;
  /** Turning yaw angular velocity in rad/s (+left, -right). */
  readonly turnRateRadPerSec?: number;
  /** True when thruster boost is actively firing. */
  readonly isBoosting: boolean;
  /** True when airborne (Zero-G or jumping/hovering above ground plane). */
  readonly isAirborne: boolean;
  /** True when executing a carrier catapult bay launch exit. */
  readonly isLaunching?: boolean;
  /** True when raising directional shield guard. */
  readonly isBlocking: boolean;
  /** True when currently staggered / guard-broken. */
  readonly isStaggered: boolean;
  /** Remaining Earth gravity landing recovery ratio (`0..1`). */
  readonly landingLag01: number;
  /** Weapon aim vertical pitch in radians (`+` up, `-` down). */
  readonly aimPitchRad?: number;
  /** Instantaneous ranged recoil impulse (`0..1`, typically triggered on shot). */
  readonly recoilPulse01?: number;
  /** Active melee swing state (`null` when idle/ranged). */
  readonly meleeSwing?: {
    /** Combo step index (`0` = R→L slash, `1` = L→R cut, `2` = overhead cleave). */
    readonly comboStep: 0 | 1 | 2;
    /** Normalized swing progress (`0..1`). */
    readonly progress01: number;
  } | null;
  /** Optional accessibility flag suppressing rapid plume flicker. */
  readonly reducedFlashing?: boolean;
}

/** Mutable pre-allocated pose state per rig (zero per-frame heap allocations). */
export interface RigPoseState {
  stridePhase: number;
  idlePhase: number;
  speedNorm: number;
  boostBlend: number;
  airBlend: number;
  launchBlend: number;
  shieldBlend: number;
  staggerBlend: number;
  landingBlend: number;
  recoil: number;
  turnBank: number;
  aimPitch: number;
  plumeThrottle: number;
  basePelvisY: number;
  capturedBasePose: boolean;
}

export interface ChassisKinematicsProfile {
  readonly kind: GundamChassisPoseKind;
  readonly strideFreqHz: number;
  readonly maxHipSwingRad: number;
  readonly maxKneeBendRad: number;
  readonly boostLeanRad: number;
  readonly maxTurnBankRad: number;
  readonly plumeIdleScale: number;
  readonly plumeBoostScale: number;
}

const _profileCache: Record<GundamChassisPoseKind, ChassisKinematicsProfile> = {
  humanoid: {
    kind: 'humanoid',
    strideFreqHz: 0.92,
    maxHipSwingRad: 0.52,
    maxKneeBendRad: 0.64,
    boostLeanRad: 0.34,
    maxTurnBankRad: 0.24,
    plumeIdleScale: 0.22,
    plumeBoostScale: 1.85,
  },
  ball: {
    kind: 'ball',
    strideFreqHz: 0.4,
    maxHipSwingRad: 0,
    maxKneeBendRad: 0,
    boostLeanRad: 0.22,
    maxTurnBankRad: 0.26,
    plumeIdleScale: 0.32,
    plumeBoostScale: 1.65,
  },
  fighter: {
    kind: 'fighter',
    strideFreqHz: 0.5,
    maxHipSwingRad: 0,
    maxKneeBendRad: 0,
    boostLeanRad: 0.14,
    maxTurnBankRad: 0.62,
    plumeIdleScale: 0.55,
    plumeBoostScale: 2.1,
  },
  carrier: {
    kind: 'carrier',
    strideFreqHz: 0.16,
    maxHipSwingRad: 0,
    maxKneeBendRad: 0,
    boostLeanRad: 0.035,
    maxTurnBankRad: 0.06,
    plumeIdleScale: 0.45,
    plumeBoostScale: 1.35,
  },
};

/** Resolve procedural kinematics tuning for any unit class. */
export function getChassisKinematicsProfile(unitClass: GundamUnitClass): ChassisKinematicsProfile {
  if (unitClass === 'carrier') return _profileCache.carrier;
  if (unitClass === 'fighter') return _profileCache.fighter;
  if (unitClass === 'worker') return _profileCache.ball;
  return _profileCache.humanoid;
}

/** Resolve chassis pose category directly from rig unit ID / class. */
export function inferChassisPoseKind(rig: GundamArticulatedRig, unitClass?: GundamUnitClass): GundamChassisPoseKind {
  if (unitClass) return getChassisKinematicsProfile(unitClass).kind;
  const id = rig.unitId;
  if (id.includes('white_base') || id.includes('musai')) return 'carrier';
  if (id.includes('core_fighter')) return 'fighter';
  if (id.includes('_ball')) return 'ball';
  return 'humanoid';
}

/** Allocate a reusable zero-GC pose state once when spawning a rig. */
export function createRigPoseState(rig?: GundamArticulatedRig): RigPoseState {
  return {
    stridePhase: 0,
    idlePhase: 0,
    speedNorm: 0,
    boostBlend: 0,
    airBlend: 0,
    launchBlend: 0,
    shieldBlend: 0,
    staggerBlend: 0,
    landingBlend: 0,
    recoil: 0,
    turnBank: 0,
    aimPitch: 0,
    plumeThrottle: 0.25,
    basePelvisY: rig ? rig.pelvis.position.y : 0,
    capturedBasePose: Boolean(rig),
  };
}

/** Pure frame-rate-independent exponential damp (mirrors THREE.MathUtils.damp without importing Three). */
export function dampScalar(current: number, target: number, lambda: number, dt: number): number {
  const safeDt = dt > 0 ? Math.min(dt, 0.1) : 0;
  return target + (current - target) * Math.exp(-lambda * safeDt);
}

/** Pure helper: compute grounded humanoid stride hip/knee/ankle & skirt lift angles (in radians). */
export function computeStrideJointAngles(
  phaseRad: number,
  weight01: number,
  profile: ChassisKinematicsProfile = _profileCache.humanoid,
): {
  readonly leftHipX: number;
  readonly leftKneeX: number;
  readonly leftAnkleX: number;
  readonly rightHipX: number;
  readonly rightKneeX: number;
  readonly rightAnkleX: number;
  readonly frontSkirtLX: number;
  readonly frontSkirtRX: number;
  readonly pelvisBobY: number;
  readonly torsoYawY: number;
} {
  const w = Math.max(0, Math.min(1, weight01));
  const sL = Math.sin(phaseRad);
  const sR = Math.sin(phaseRad + Math.PI);
  // Negative X rotation swings thigh forward toward `-Z`
  const leftHipX = -sL * profile.maxHipSwingRad * w;
  const rightHipX = -sR * profile.maxHipSwingRad * w;
  // Positive X rotation bends knee backward during swing forward
  const leftKneeX = Math.max(0, Math.cos(phaseRad - 0.5)) * profile.maxKneeBendRad * w;
  const rightKneeX = Math.max(0, Math.cos(phaseRad + Math.PI - 0.5)) * profile.maxKneeBendRad * w;
  const leftAnkleX = -(leftHipX + leftKneeX) * 0.55;
  const rightAnkleX = -(rightHipX + rightKneeX) * 0.55;
  // Front skirt armor lifts automatically forward/up when the corresponding leg kicks forward
  const frontSkirtLX = -Math.max(0, -leftHipX) * 0.92;
  const frontSkirtRX = -Math.max(0, -rightHipX) * 0.92;
  // Double-frequency heavy mecha stride bob
  const pelvisBobY = (Math.abs(Math.sin(phaseRad)) - 0.35) * 0.28 * w;
  const torsoYawY = -sL * 0.14 * w;

  return {
    leftHipX: leftHipX || 0,
    leftKneeX: leftKneeX || 0,
    leftAnkleX: leftAnkleX || 0,
    rightHipX: rightHipX || 0,
    rightKneeX: rightKneeX || 0,
    rightAnkleX: rightAnkleX || 0,
    frontSkirtLX: frontSkirtLX || 0,
    frontSkirtRX: frontSkirtRX || 0,
    pelvisBobY: pelvisBobY || 0,
    torsoYawY: torsoYawY || 0,
  };
}

/** Pure helper: compute 3-hit Beam Saber / Heat Hawk melee slash arm & torso angles. */
export function computeMeleeArcAngles(
  comboStep: 0 | 1 | 2,
  progress01: number,
): {
  readonly rightArmX: number;
  readonly rightArmY: number;
  readonly rightArmZ: number;
  readonly rightElbowX: number;
  readonly torsoYawY: number;
  readonly torsoPitchX: number;
  readonly bladeVisible: boolean;
} {
  const t = Math.max(0, Math.min(1, progress01));
  // Smooth anticipation (0..0.2), snap cleave (0.2..0.68), follow-through recover (0.68..1.0)
  let e: number;
  if (t < 0.2) {
    e = (t / 0.2) * 0.15;
  } else if (t < 0.68) {
    const u = (t - 0.2) / 0.48;
    e = 0.15 + (1 - Math.pow(1 - u, 3)) * 0.85;
  } else {
    e = 1.0 - ((t - 0.68) / 0.32) * 0.25;
  }

  const bladeVisible = t >= 0.08 && t <= 0.92;

  if (comboStep === 0) {
    // Horizontal slash R → L
    return {
      rightArmX: -1.15,
      rightArmY: -0.9 + e * 2.05,
      rightArmZ: 0.35 - e * 0.3,
      rightElbowX: -0.35 + e * 0.2,
      torsoYawY: -0.38 + e * 0.82,
      torsoPitchX: 0.18,
      bladeVisible,
    };
  }
  if (comboStep === 1) {
    // Diagonal rising slash L → R
    return {
      rightArmX: -0.4 - e * 1.15,
      rightArmY: 1.05 - e * 1.95,
      rightArmZ: -0.25 + e * 0.4,
      rightElbowX: -0.55 + e * 0.35,
      torsoYawY: 0.42 - e * 0.86,
      torsoPitchX: 0.12 - e * 0.16,
      bladeVisible,
    };
  }
  // Heavy overhead finisher cleave
  return {
    rightArmX: -2.45 + e * 2.15,
    rightArmY: 0.05,
    rightArmZ: 0.08,
    rightElbowX: -0.4 + e * 0.32,
    torsoYawY: -0.15 + e * 0.18,
    torsoPitchX: -0.18 + e * 0.48,
    bladeVisible,
  };
}

/** Update rig joints, skirts, mono-eye, saber blades, and vernier plumes in place (Zero-GC). */
export function updateGundamRigPose(
  rig: GundamArticulatedRig,
  state: RigPoseState,
  input: RigPoseInput,
  dt: number,
  unitClass?: GundamUnitClass,
): void {
  const safeDt = dt > 0 ? Math.min(dt, 0.1) : 0;
  if (!state.capturedBasePose) {
    state.basePelvisY = rig.pelvis.position.y;
    state.capturedBasePose = true;
  }

  const kind = inferChassisPoseKind(rig, unitClass);
  const profile = _profileCache[kind];
  const maxSpd = Math.max(1, input.maxSpeedMps);
  const rawSpeedNorm = Math.max(0, Math.min(1.5, input.speedMps / maxSpd));
  const rawTurnBank = Math.max(
    -profile.maxTurnBankRad,
    Math.min(profile.maxTurnBankRad, (input.turnRateRadPerSec ?? 0) * 0.12),
  );

  // Smooth exponential transitions (heavy mecha weight!)
  state.speedNorm = dampScalar(state.speedNorm, rawSpeedNorm, 7.5, safeDt);
  state.boostBlend = dampScalar(state.boostBlend, input.isBoosting ? 1 : 0, 9.0, safeDt);
  state.airBlend = dampScalar(state.airBlend, input.isAirborne ? 1 : 0, 6.5, safeDt);
  state.launchBlend = dampScalar(state.launchBlend, input.isLaunching ? 1 : 0, 8.5, safeDt);
  state.shieldBlend = dampScalar(state.shieldBlend, input.isBlocking && !input.isStaggered ? 1 : 0, 12.0, safeDt);
  state.staggerBlend = dampScalar(state.staggerBlend, input.isStaggered ? 1 : 0, 14.0, safeDt);
  state.landingBlend = dampScalar(state.landingBlend, Math.max(0, Math.min(1, input.landingLag01)), 12.0, safeDt);
  state.turnBank = dampScalar(state.turnBank, rawTurnBank, 6.0, safeDt);
  state.aimPitch = dampScalar(state.aimPitch, Math.max(-0.55, Math.min(0.65, input.aimPitchRad ?? 0)), 10.0, safeDt);
  const recoilTarget = input.recoilPulse01 ? Math.max(state.recoil, Math.min(1, input.recoilPulse01)) : 0;
  state.recoil = dampScalar(state.recoil, recoilTarget, input.recoilPulse01 ? 26.0 : 11.0, safeDt);

  state.idlePhase += safeDt * 1.45;
  state.stridePhase += safeDt * Math.PI * 2 * profile.strideFreqHz * Math.max(0.25, state.speedNorm);

  // Update additive vernier thruster plumes (honors reducedFlashing!)
  const targetThrottle = input.isBoosting || input.isLaunching
    ? profile.plumeBoostScale
    : profile.plumeIdleScale + Math.min(1, state.speedNorm) * (profile.plumeBoostScale * 0.45);
  state.plumeThrottle = dampScalar(state.plumeThrottle, targetThrottle, 11.0, safeDt);
  const flicker = input.reducedFlashing ? 1.0 : 0.92 + Math.sin(state.idlePhase * 19.0) * 0.08;
  const plumeScaleY = Math.max(0.08, state.plumeThrottle * flicker);
  const plumeScaleXZ = 0.78 + Math.min(0.45, state.boostBlend * 0.35 + state.launchBlend * 0.3);
  for (let i = 0; i < rig.thrusterPlumes.length; i++) {
    const plume = rig.thrusterPlumes[i];
    const baseY = typeof plume.userData.baseScaleY === 'number' ? plume.userData.baseScaleY : 1;
    plume.scale.set(plumeScaleXZ, baseY * plumeScaleY, plumeScaleXZ);
    plume.visible = plumeScaleY > 0.09;
  }

  // Vehicle / Capital Ship kinematics
  if (kind !== 'humanoid') {
    const heave = Math.sin(state.idlePhase * (kind === 'carrier' ? 0.55 : 1.15));
    if (kind === 'fighter') {
      const climbPitch = Math.max(-0.38, Math.min(0.38, (input.verticalSpeedMps ?? 0) * 0.015));
      rig.root.rotation.set(climbPitch - state.recoil * 0.03, 0, state.turnBank);
      rig.pelvis.position.y = state.basePelvisY + heave * 0.16;
    } else if (kind === 'ball') {
      rig.root.rotation.set(-state.boostBlend * profile.boostLeanRad - state.recoil * 0.08, 0, state.turnBank);
      rig.pelvis.position.y = state.basePelvisY + heave * 0.22;
      // Recoilless 180mm cannon kickback via backpack socket group
      rig.rightWeaponMount.position.z = state.recoil * 0.62;
    } else {
      // White Base / Musai dignified naval roll & heave
      rig.root.rotation.set(heave * 0.012 - state.boostBlend * profile.boostLeanRad, 0, state.turnBank + Math.cos(state.idlePhase * 0.42) * 0.014);
      rig.pelvis.position.y = state.basePelvisY + heave * 0.35;
    }
    return;
  }

  // ── Humanoid Mobile Suit / Pilot Full Articulated Kinematics ─────────────
  const breathe = Math.sin(state.idlePhase);
  const groundMoveWeight = Math.min(1, state.speedNorm) * (1 - state.airBlend * 0.85) * (1 - state.launchBlend) * (1 - state.staggerBlend);
  const stride = computeStrideJointAngles(state.stridePhase, groundMoveWeight, profile);

  // Pelvis position: grounded base + stride bob + landing crouch + idle breathe
  const crouchDrop = state.landingBlend * (rig.metrics.heightM * 0.07) + state.launchBlend * (rig.metrics.heightM * 0.045);
  const hoverBob = (state.airBlend * 0.55 + state.boostBlend * 0.25) * Math.sin(state.idlePhase * 1.9);
  rig.pelvis.position.y = state.basePelvisY + stride.pelvisBobY + hoverBob - crouchDrop + breathe * 0.045 * (1 - groundMoveWeight);

  // Torso lean: boost forward lean + launch brace + landing hunch + stagger recoil jerk + roll bank
  const boostPitch = -(state.boostBlend * profile.boostLeanRad + state.launchBlend * 0.22);
  const staggerPitch = state.staggerBlend * 0.36;
  const landingPitch = state.landingBlend * -0.22;
  rig.pelvis.rotation.set(boostPitch * 0.35 + landingPitch * 0.35, 0, state.turnBank);
  rig.torso.rotation.set(
    boostPitch * 0.65 + staggerPitch + landingPitch * 0.65 + state.recoil * 0.1 + breathe * 0.018,
    stride.torsoYawY + state.shieldBlend * 0.26,
    state.staggerBlend * Math.sin(state.idlePhase * 10.0) * 0.08,
  );
  rig.head.rotation.set(
    -state.aimPitch * 0.45 - boostPitch * 0.45 + state.staggerBlend * 0.28,
    -stride.torsoYawY * 0.5 - state.shieldBlend * 0.2,
    0,
  );

  // Iconic Zeon Zaku / Gouf mono-eye sentry sweep inside curved track slit
  if (rig.monoEyeTrack) {
    const sweep = state.staggerBlend > 0.2 ? 0 : Math.sin(state.idlePhase * 0.72) * 0.36;
    rig.monoEyeTrack.rotation.y = dampScalar(rig.monoEyeTrack.rotation.y, sweep, 6.0, safeDt);
  }

  // Legs: grounded stride blended into Zero-G/boost tucked flight pose & landing squat
  const airLegPitchL = state.airBlend * 0.28 + state.boostBlend * 0.22 + state.launchBlend * -0.45 + state.landingBlend * -0.52;
  const airKneeL = state.airBlend * 0.42 + state.boostBlend * 0.32 + state.launchBlend * 0.75 + state.landingBlend * 0.92;
  const airLegPitchR = state.airBlend * -0.06 + state.boostBlend * 0.38 + state.launchBlend * 0.18 + state.landingBlend * -0.48;
  const airKneeR = state.airBlend * 0.22 + state.boostBlend * 0.54 + state.launchBlend * 0.38 + state.landingBlend * 0.88;

  const hipLX = stride.leftHipX + airLegPitchL;
  const hipRX = stride.rightHipX + airLegPitchR;
  const kneeLX = stride.leftKneeX + airKneeL;
  const kneeRX = stride.rightKneeX + airKneeR;
  const ankleLX = stride.leftAnkleX - (state.airBlend * 0.25 + state.landingBlend * 0.38);
  const ankleRX = stride.rightAnkleX - (state.airBlend * 0.3 + state.landingBlend * 0.38);

  rig.leftHip.rotation.set(hipLX + state.staggerBlend * -0.25, 0, -state.staggerBlend * 0.08);
  rig.rightHip.rotation.set(hipRX + state.staggerBlend * 0.18, 0, state.staggerBlend * 0.08);
  rig.leftKnee.rotation.set(kneeLX + state.staggerBlend * 0.32, 0, 0);
  rig.rightKnee.rotation.set(kneeRX + state.staggerBlend * 0.18, 0, 0);
  rig.leftAnkle.rotation.set(ankleLX, 0, 0);
  rig.rightAnkle.rotation.set(ankleRX, 0, 0);

  // Front waist skirt armor lifts dynamically so thighs NEVER clip the skirts!
  if (rig.frontSkirtL) {
    rig.frontSkirtL.rotation.x = Math.min(stride.frontSkirtLX, -Math.max(0, -hipLX) * 0.88);
  }
  if (rig.frontSkirtR) {
    rig.frontSkirtR.rotation.x = Math.min(stride.frontSkirtRX, -Math.max(0, -hipRX) * 0.88);
  }

  // Left arm: counter-swing → directional shield guard raise → stagger fling
  const armCounterL = -stride.leftHipX * 0.48;
  const blockArmX = state.shieldBlend * -1.18;
  const blockArmY = state.shieldBlend * 0.56;
  const blockElbowX = state.shieldBlend * -1.05;
  rig.leftArm.rotation.set(
    armCounterL + blockArmX + state.staggerBlend * -0.75 + state.boostBlend * 0.22,
    blockArmY + state.staggerBlend * -0.35,
    -0.12 - state.staggerBlend * 0.52,
  );
  rig.leftElbow.rotation.set(-0.28 + blockElbowX - state.boostBlend * 0.18, 0, 0);

  // Right arm: ranged aim + recoil kick OR 3-hit melee combo slash arc
  const melee = input.meleeSwing;
  if (melee) {
    const arc = computeMeleeArcAngles(melee.comboStep, melee.progress01);
    rig.rightArm.rotation.set(arc.rightArmX, arc.rightArmY, arc.rightArmZ);
    rig.rightElbow.rotation.set(arc.rightElbowX, 0, 0);
    rig.torso.rotation.y += arc.torsoYawY;
    rig.torso.rotation.x += arc.torsoPitchX;
    for (let i = 0; i < rig.saberBlades.length; i++) {
      rig.saberBlades[i].visible = arc.bladeVisible;
    }
  } else {
    for (let i = 0; i < rig.saberBlades.length; i++) {
      rig.saberBlades[i].visible = false;
    }
    const aimRaise = -0.32 - state.aimPitch * 0.85 - state.recoil * 0.28;
    const armCounterR = -stride.rightHipX * 0.22 * (1 - state.shieldBlend);
    rig.rightArm.rotation.set(
      aimRaise + armCounterR + state.staggerBlend * -0.82 + state.launchBlend * -0.45,
      state.staggerBlend * 0.42,
      0.1 + state.staggerBlend * 0.52,
    );
    rig.rightElbow.rotation.set(-0.42 - state.recoil * 0.34, 0, 0);
  }
}
