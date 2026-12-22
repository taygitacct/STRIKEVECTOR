/**
 * Project G-COMMAND (Mobile Suit Command) — M1.5a Headless Camera Math & Motion
 * (`src/render3d/gundam/gundamCameraMath.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals so every camera solver, collision
 * pull-in raycast, orbital dive curve, and minimal-bob motion clamp runs cleanly
 * in Node unit tests.
 *
 * Coordinate Convention (Right-Handed Y-Up, matches `gundamTypes.ts` & `gundamRigTypes.ts`):
 * - `+X`: East / Starboard / Unit Right
 * - `+Y`: Up / Altitude
 * - `+Z`: South / Aft (`-Z` = Forward)
 * - Yaw `0` faces `-Z`; positive yaw turns LEFT (counter-clockwise looking down `+Y`).
 * - Positive pitch looks UP toward `+Y`.
 */

import type {
  GundamCameraMode,
  GundamObstacleDef,
  GundamScenarioDef,
  GundamTheaterId,
  GundamUnitClass,
} from '../../gundam/gundamTypes.ts';
import { computeThirdPersonCameraAnchor } from './gundamRigTypes.ts';

// ── Camera Clip & Timing Standards ──────────────────────────────────────────

/** World camera near plane — keeps kilometer depth buffer razor sharp. */
export const GUNDAM_WORLD_CAMERA_NEAR = 0.5;
/**
 * World camera far plane — expanded past the blueprint's initial `2400m` to
 * `4500m` so Battle of Loum's curved Earth limb (~2600m far edge), skyDome,
 * and outer starfields never clip from any angle.
 */
export const GUNDAM_WORLD_CAMERA_FAR = 4500;

/** Zero-clip cockpit interior camera near/far planes (rendered post-clearDepth). */
export const GUNDAM_COCKPIT_CAMERA_NEAR = 0.01;
export const GUNDAM_COCKPIT_CAMERA_FAR = 12;

/** Standard orbital-dive transition duration (`Tab` / `V`). */
export const GUNDAM_ORBIT_DIVE_DURATION_SEC = 0.6;

/** Comfortable FOV bounds across RTS, Cockpit, ADS, and Bridge views. */
export const GUNDAM_BASE_WORLD_FOV_DEG = 62;
export const GUNDAM_ADS_WORLD_FOV_DEG = 50;
export const GUNDAM_BOOST_FOV_BONUS_DEG = 3.5;
export const GUNDAM_BRIDGE_FOV_DEG = 66;
export const GUNDAM_RTS_FOV_DEG = 52;
export const GUNDAM_COCKPIT_FOV_DEG = 64;

/** Safety standoff buffer when pulling the 3rd-person camera off walls/ground. */
export const CAMERA_COLLISION_MARGIN_M = 0.85;
export const CAMERA_MIN_GROUND_CLEARANCE_M = 0.75;

/** Maximum per-event look delta accepted before spike-guard clamping (px). */
export const MAX_LOOK_DELTA_PX = 180;

// ── Pure Contracts & Pre-Allocated Mutable State ────────────────────────────

export interface GundamCameraPose {
  posX: number;
  posY: number;
  posZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fovDeg: number;
  rollRad: number;
}

export interface GundamRtsOrbitState {
  targetX: number;
  targetY: number;
  targetZ: number;
  yawRad: number;
  pitchRad: number;
  distanceM: number;
  minDistanceM: number;
  maxDistanceM: number;
  minPitchRad: number;
  maxPitchRad: number;
}

export interface GundamTransitionState {
  active: boolean;
  elapsedSec: number;
  durationSec: number;
  fromMode: GundamCameraMode;
  toMode: GundamCameraMode;
  arcLiftM: number;
  fromPose: GundamCameraPose;
}

/** Minimal crisp cockpit/chase motion accumulator (fatigue-free by default). */
export interface GundamMinimalMotionState {
  bobPhase: number;
  bobOffsetX: number;
  bobOffsetY: number;
  bobRollRad: number;
  recoilKickZ: number;
  recoilPitchRad: number;
  boostLeanPitchRad: number;
  fovSmoothDeg: number;
  adsBlend: number;
  landingDipY: number;
  /** Lever deflection outputs driven into cockpit 3D interior handles. */
  stickPitchRad: number;
  stickRollRad: number;
  throttle01: number;
}

/** Complete zero-GC mutable camera state owned by the 3D rig (never React state). */
export interface GundamCameraState {
  mode: GundamCameraMode;
  possessedUnitId: string | null;
  lastCombatMode: 'fps_cockpit' | 'third_person' | 'bridge';
  aimYawRad: number;
  aimPitchRad: number;
  rts: GundamRtsOrbitState;
  transition: GundamTransitionState;
  motion: GundamMinimalMotionState;
  /** Active computed world pose for the current frame (reused in place). */
  worldPose: GundamCameraPose;
  /** Active computed cockpit interior local pose offset (reused in place). */
  cockpitOffset: { x: number; y: number; z: number };
  /** True when the possessed unit's exterior rig must be hidden on world pass. */
  hidePossessedExteriorMesh: boolean;
  /** True when the dedicated `clearDepth()` cockpit interior pass should draw. */
  renderCockpitInteriorPass: boolean;
}

export interface CameraUnitTarget {
  readonly id: string;
  readonly unitClass: GundamUnitClass;
  readonly posX: number;
  readonly posY: number;
  readonly posZ: number;
  readonly yawRad: number;
  readonly heightM: number;
  readonly radiusM: number;
  readonly cockpitEyeRatio: number;
  /** Optional world-space eye anchor override sourced from the live 3D rig. */
  readonly eyeWorldX?: number;
  readonly eyeWorldY?: number;
  readonly eyeWorldZ?: number;
  readonly speedMps: number;
  readonly maxSpeedMps: number;
  readonly turnRateRadPerSec?: number;
  readonly isBoosting: boolean;
  readonly isAirborne: boolean;
  readonly isAimingDownSights: boolean;
  readonly isStaggered?: boolean;
  readonly recoilPulse01?: number;
  readonly landingLag01?: number;
}

export interface CameraMotionSampleInput {
  readonly speedMps: number;
  readonly maxSpeedMps: number;
  readonly turnRateRadPerSec: number;
  readonly isBoosting: boolean;
  readonly isAirborne: boolean;
  readonly isAimingDownSights: boolean;
  readonly recoilPulse01: number;
  readonly landingLag01: number;
  readonly isStaggered: boolean;
  readonly reducedFlashing: boolean;
}

export interface CameraCollisionResult {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly hitFraction01: number;
  readonly collided: boolean;
}

// ── Math Helpers ────────────────────────────────────────────────────────────

export function clampScalar(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

export function cameraDamp(current: number, target: number, lambda: number, dt: number): number {
  const safeDt = dt > 0 && Number.isFinite(dt) ? Math.min(dt, 0.1) : 0;
  if (safeDt === 0) return current;
  return target + (current - target) * Math.exp(-lambda * safeDt);
}

/** Smooth cubic ease-in-out (`0..1 -> 0..1`). */
export function easeInOutCubic(t: number): number {
  const u = clampScalar(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

/** Normalize angle into `(-PI, PI]`. */
export function wrapAngleRad(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  let a = rad % (Math.PI * 2);
  if (a <= -Math.PI) a += Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  return a;
}

function makePose(
  posX = 0,
  posY = 120,
  posZ = 160,
  lookX = 0,
  lookY = 0,
  lookZ = 0,
  fovDeg = GUNDAM_RTS_FOV_DEG,
  rollRad = 0,
): GundamCameraPose {
  return { posX, posY, posZ, lookX, lookY, lookZ, fovDeg, rollRad };
}

function copyPose(dst: GundamCameraPose, src: Readonly<GundamCameraPose>): void {
  dst.posX = src.posX;
  dst.posY = src.posY;
  dst.posZ = src.posZ;
  dst.lookX = src.lookX;
  dst.lookY = src.lookY;
  dst.lookZ = src.lookZ;
  dst.fovDeg = src.fovDeg;
  dst.rollRad = src.rollRad;
}

/** Allocate reusable zero-GC camera state once per session. */
export function createGundamCameraState(initial?: {
  mode?: GundamCameraMode;
  targetX?: number;
  targetZ?: number;
  distanceM?: number;
}): GundamCameraState {
  const mode = initial?.mode ?? 'rts';
  const tx = initial?.targetX ?? 0;
  const tz = initial?.targetZ ?? 0;
  const dist = initial?.distanceM ?? 190;
  const state: GundamCameraState = {
    mode,
    possessedUnitId: null,
    lastCombatMode: 'fps_cockpit',
    aimYawRad: 0,
    aimPitchRad: 0,
    rts: {
      targetX: tx,
      targetY: 0,
      targetZ: tz,
      yawRad: 0,
      pitchRad: 0.78, // ~45° crisp SC2-inspired battlefield tilt
      distanceM: dist,
      minDistanceM: 42,
      maxDistanceM: 640,
      minPitchRad: 0.36, // ~20° low cinematic skim
      maxPitchRad: 1.38, // ~79° near top-down command
    },
    transition: {
      active: false,
      elapsedSec: 0,
      durationSec: GUNDAM_ORBIT_DIVE_DURATION_SEC,
      fromMode: mode,
      toMode: mode,
      arcLiftM: 0,
      fromPose: makePose(),
    },
    motion: {
      bobPhase: 0,
      bobOffsetX: 0,
      bobOffsetY: 0,
      bobRollRad: 0,
      recoilKickZ: 0,
      recoilPitchRad: 0,
      boostLeanPitchRad: 0,
      fovSmoothDeg: GUNDAM_BASE_WORLD_FOV_DEG,
      adsBlend: 0,
      landingDipY: 0,
      stickPitchRad: 0,
      stickRollRad: 0,
      throttle01: 0,
    },
    worldPose: makePose(),
    cockpitOffset: { x: 0, y: 0, z: 0 },
    hidePossessedExteriorMesh: mode === 'fps_cockpit',
    renderCockpitInteriorPass: mode === 'fps_cockpit' || mode === 'bridge',
  };
  writeRtsOrbitPose(state.rts, state.worldPose);
  return state;
}

// ── Steering Input Sanitization & Arbitration ───────────────────────────────

/**
 * Guard against browser Pointer Lock exit/re-entry delta spikes where browsers
 * occasionally emit a single massive synthetic `movementX/Y` jump.
 */
export function sanitizeLookDelta(
  rawDx: number,
  rawDy: number,
  sensitivityRadPerPx = 0.0024,
): { readonly dYawRad: number; readonly dPitchRad: number } {
  const safeDx = clampScalar(Number.isFinite(rawDx) ? rawDx : 0, -MAX_LOOK_DELTA_PX, MAX_LOOK_DELTA_PX);
  const safeDy = clampScalar(Number.isFinite(rawDy) ? rawDy : 0, -MAX_LOOK_DELTA_PX, MAX_LOOK_DELTA_PX);
  return {
    // Moving mouse right (`+dx`) turns right (negative yaw around `+Y`).
    dYawRad: -safeDx * sensitivityRadPerPx,
    // Moving mouse up (`-dy`) looks up (positive pitch).
    dPitchRad: -safeDy * sensitivityRadPerPx,
  };
}

/**
 * Apply normalized look deltas (from Pointer Lock, drag fallback, or gamepad right-stick)
 * strictly respecting each camera mode's vertical comfort limits.
 */
export function applyCameraLookDelta(
  state: GundamCameraState,
  dYawRad: number,
  dPitchRad: number,
  unitClass?: GundamUnitClass,
): void {
  const safeYaw = Number.isFinite(dYawRad) ? dYawRad : 0;
  const safePitch = Number.isFinite(dPitchRad) ? dPitchRad : 0;
  if (state.mode === 'rts') {
    state.rts.yawRad = wrapAngleRad(state.rts.yawRad + safeYaw);
    state.rts.pitchRad = clampScalar(
      state.rts.pitchRad - safePitch,
      state.rts.minPitchRad,
      state.rts.maxPitchRad,
    );
    return;
  }

  // Carrier bridges restrict pitch slightly tighter so players stay framed on broadside lanes.
  const isCarrierBridge = state.mode === 'bridge' || unitClass === 'carrier';
  const minPitch = isCarrierBridge ? -0.42 : -1.08;
  const maxPitch = isCarrierBridge ? 0.56 : 1.18;
  state.aimYawRad = wrapAngleRad(state.aimYawRad + safeYaw);
  state.aimPitchRad = clampScalar(state.aimPitchRad + safePitch, minPitch, maxPitch);
}

/** Smoothly pan and zoom the RTS orbit camera clamped to scenario bounds. */
export function applyRtsPanZoom(
  state: GundamCameraState,
  panRightM: number,
  panForwardM: number,
  zoomDeltaM: number,
  scenario?: Pick<GundamScenarioDef, 'halfWidthM' | 'halfDepthM'>,
): void {
  const cosY = Math.cos(state.rts.yawRad);
  const sinY = Math.sin(state.rts.yawRad);
  // Local screen right = `(+cosY, -sinY)`, local forward = `(-sinY, -cosY)`
  const dx = panRightM * cosY - panForwardM * sinY;
  const dz = -panRightM * sinY - panForwardM * cosY;

  const limitX = scenario ? Math.max(120, scenario.halfWidthM * 0.96) : 900;
  const limitZ = scenario ? Math.max(120, scenario.halfDepthM * 0.96) : 900;
  state.rts.targetX = clampScalar(state.rts.targetX + dx, -limitX, limitX);
  state.rts.targetZ = clampScalar(state.rts.targetZ + dz, -limitZ, limitZ);
  state.rts.distanceM = clampScalar(
    state.rts.distanceM + zoomDeltaM,
    state.rts.minDistanceM,
    state.rts.maxDistanceM,
  );
}

// ── Mode Switching & 0.6s Orbital Dive Transitions ──────────────────────────

/**
 * Resolve the target mode for `Tab` / `V` possession toggles.
 * Carriers automatically enter `bridge`; all other possessable units enter
 * the player's last non-RTS combat perspective (default: `fps_cockpit`).
 */
export function resolvePossessToggleMode(
  currentMode: GundamCameraMode,
  selectedUnitClass: GundamUnitClass | null,
  preferredCombatMode: 'fps_cockpit' | 'third_person' = 'fps_cockpit',
): GundamCameraMode {
  if (currentMode !== 'rts') return 'rts';
  if (!selectedUnitClass) return 'rts';
  return selectedUnitClass === 'carrier' ? 'bridge' : preferredCombatMode;
}

/**
 * Resolve the target mode for `F5` / `Y` perspective toggle.
 * Preserves seamless flip between `fps_cockpit` ↔ `third_person` (and
 * `bridge` ↔ `third_person` so players can inspect *White Base* / *Musai* externally).
 */
export function resolveChaseToggleMode(
  currentMode: GundamCameraMode,
  unitClass: GundamUnitClass | null,
): GundamCameraMode {
  if (currentMode === 'rts') return 'rts';
  if (currentMode === 'third_person') {
    return unitClass === 'carrier' ? 'bridge' : 'fps_cockpit';
  }
  return 'third_person';
}

/**
 * Trigger a camera mode switch with a smooth `0.6s` orbital dive when entering/exiting
 * RTS, snappy blend between cockpit ↔ 3rd-person, or instant snap under `reducedFlashing`.
 */
export function requestCameraModeTransition(
  state: GundamCameraState,
  nextMode: GundamCameraMode,
  opts: {
    unitId?: string | null;
    unitYawRad?: number;
    unitPosX?: number;
    unitPosZ?: number;
    reducedFlashing?: boolean;
    durationSec?: number;
  } = {},
): void {
  const prevMode = state.mode;
  const targetUnitId = opts.unitId !== undefined ? opts.unitId : state.possessedUnitId;

  if (prevMode === nextMode && targetUnitId === state.possessedUnitId) {
    return;
  }

  // Remember player's preferred view for next `V` / `Tab` dive-in
  if (nextMode === 'fps_cockpit' || nextMode === 'third_person') {
    state.lastCombatMode = nextMode;
  }

  // Align aim yaw cleanly when diving into a unit from RTS
  if (prevMode === 'rts' && nextMode !== 'rts' && opts.unitYawRad !== undefined) {
    state.aimYawRad = wrapAngleRad(opts.unitYawRad);
    state.aimPitchRad = nextMode === 'bridge' ? -0.06 : 0;
  }

  // Re-center RTS orbit smoothly over the unit we just exited
  if (prevMode !== 'rts' && nextMode === 'rts' && opts.unitPosX !== undefined && opts.unitPosZ !== undefined) {
    state.rts.targetX = opts.unitPosX;
    state.rts.targetZ = opts.unitPosZ;
  }

  state.mode = nextMode;
  state.possessedUnitId = nextMode === 'rts' ? targetUnitId : targetUnitId;

  const isOrbitalDive = prevMode === 'rts' || nextMode === 'rts';
  const duration = opts.reducedFlashing
    ? 0
    : opts.durationSec ?? (isOrbitalDive ? GUNDAM_ORBIT_DIVE_DURATION_SEC : 0.22);

  copyPose(state.transition.fromPose, state.worldPose);
  state.transition.fromMode = prevMode;
  state.transition.toMode = nextMode;
  state.transition.elapsedSec = 0;
  state.transition.durationSec = Math.max(0, duration);
  state.transition.arcLiftM = isOrbitalDive && !opts.reducedFlashing ? 24 : 0;
  state.transition.active = duration > 0;
}

// ── Pose Solvers (Zero-GC In-Place Writes) ──────────────────────────────────

/** Write RTS orbit world pose directly into `out`. */
export function writeRtsOrbitPose(rts: Readonly<GundamRtsOrbitState>, out: GundamCameraPose): void {
  const cosP = Math.cos(rts.pitchRad);
  const sinP = Math.sin(rts.pitchRad);
  const cosY = Math.cos(rts.yawRad);
  const sinY = Math.sin(rts.yawRad);
  out.posX = rts.targetX + sinY * cosP * rts.distanceM;
  out.posY = rts.targetY + sinP * rts.distanceM;
  out.posZ = rts.targetZ + cosY * cosP * rts.distanceM;
  out.lookX = rts.targetX;
  out.lookY = rts.targetY;
  out.lookZ = rts.targetZ;
  out.fovDeg = GUNDAM_RTS_FOV_DEG;
  out.rollRad = 0;
}

/**
 * Step minimal crisp cockpit/chase motion (fatigue-free defaults).
 * Under `reducedFlashing`, all bob, sway, lean, and shake values settle cleanly to 0.
 */
export function stepMinimalCockpitMotion(
  motion: GundamMinimalMotionState,
  input: CameraMotionSampleInput,
  dt: number,
): void {
  const safeDt = dt > 0 && Number.isFinite(dt) ? Math.min(dt, 0.1) : 0;
  const speedNorm = clampScalar(input.speedMps / Math.max(1, input.maxSpeedMps), 0, 1.35);

  // ADS blend always transitions cleanly (even under Reduced Flashing, no flash/strobe)
  motion.adsBlend = cameraDamp(motion.adsBlend, input.isAimingDownSights ? 1 : 0, 13.0, safeDt);
  motion.throttle01 = cameraDamp(
    motion.throttle01,
    input.isBoosting ? 1.0 : clampScalar(speedNorm * 0.72, 0, 0.75),
    10.0,
    safeDt,
  );
  motion.stickPitchRad = cameraDamp(
    motion.stickPitchRad,
    clampScalar((input.isBoosting ? -0.18 : -speedNorm * 0.1), -0.24, 0.2),
    11.0,
    safeDt,
  );
  motion.stickRollRad = cameraDamp(
    motion.stickRollRad,
    clampScalar(-input.turnRateRadPerSec * 0.16, -0.22, 0.22),
    11.0,
    safeDt,
  );

  // Target FOV: calm narrowing on ADS; subtle boost kick only when Reduced Flashing is off
  const boostFov = !input.reducedFlashing && input.isBoosting ? GUNDAM_BOOST_FOV_BONUS_DEG : 0;
  const targetFov =
    GUNDAM_BASE_WORLD_FOV_DEG +
    (GUNDAM_ADS_WORLD_FOV_DEG - GUNDAM_BASE_WORLD_FOV_DEG) * motion.adsBlend +
    boostFov;
  motion.fovSmoothDeg = cameraDamp(motion.fovSmoothDeg, targetFov, 11.0, safeDt);

  if (input.reducedFlashing) {
    motion.bobOffsetX = 0;
    motion.bobOffsetY = 0;
    motion.bobRollRad = 0;
    motion.recoilKickZ = 0;
    motion.recoilPitchRad = 0;
    motion.boostLeanPitchRad = 0;
    motion.landingDipY = 0;
    return;
  }

  // Minimal crisp footstep impulse (deliberately gentle for long RTS/FPS sessions)
  const groundStrideWeight = input.isAirborne || input.isBoosting ? 0 : Math.min(1, speedNorm);
  motion.bobPhase += safeDt * Math.PI * 2 * (0.95 + speedNorm * 0.28);
  const targetBobY = Math.sin(motion.bobPhase * 2) * 0.012 * groundStrideWeight;
  const targetBobX = Math.sin(motion.bobPhase) * 0.008 * groundStrideWeight;
  const targetRoll =
    clampScalar(input.turnRateRadPerSec * 0.012, -0.022, 0.022) +
    (input.isStaggered ? Math.sin(motion.bobPhase * 3.5) * 0.018 : 0);

  motion.bobOffsetY = cameraDamp(motion.bobOffsetY, targetBobY, 16.0, safeDt);
  motion.bobOffsetX = cameraDamp(motion.bobOffsetX, targetBobX, 16.0, safeDt);
  motion.bobRollRad = cameraDamp(motion.bobRollRad, targetRoll, 12.0, safeDt);

  const recoilPeak = clampScalar(input.recoilPulse01, 0, 1);
  motion.recoilKickZ = cameraDamp(
    motion.recoilKickZ,
    recoilPeak > 0 ? Math.max(motion.recoilKickZ, recoilPeak * 0.028) : 0,
    recoilPeak > 0 ? 30.0 : 14.0,
    safeDt,
  );
  motion.recoilPitchRad = cameraDamp(
    motion.recoilPitchRad,
    recoilPeak > 0 ? Math.max(motion.recoilPitchRad, recoilPeak * 0.016) : 0,
    recoilPeak > 0 ? 28.0 : 13.0,
    safeDt,
  );
  motion.boostLeanPitchRad = cameraDamp(
    motion.boostLeanPitchRad,
    input.isBoosting ? -0.018 : 0,
    9.0,
    safeDt,
  );
  motion.landingDipY = cameraDamp(
    motion.landingDipY,
    clampScalar(input.landingLag01, 0, 1) * -0.032,
    14.0,
    safeDt,
  );
}

// ── Ray/Obstacle Collision Pull-In (Ground + Boxes + Cylinders + Asteroids) ─

function intersectRayAabb(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
): number | null {
  let tMin = 0;
  let tMax = 1;

  const slabs: ReadonlyArray<readonly [number, number, number, number]> = [
    [ox, dx, minX, maxX],
    [oy, dy, minY, maxY],
    [oz, dz, minZ, maxZ],
  ];
  for (let i = 0; i < 3; i++) {
    const o = slabs[i][0];
    const d = slabs[i][1];
    const lo = slabs[i][2];
    const hi = slabs[i][3];
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return null;
    } else {
      let t1 = (lo - o) / d;
      let t2 = (hi - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return null;
    }
  }
  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

function intersectRaySphere(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
): number | null {
  const fx = ox - cx;
  const fy = oy - cy;
  const fz = oz - cz;
  const a = dx * dx + dy * dy + dz * dz;
  if (a < 1e-8) return null;
  const b = 2 * (fx * dx + fy * dy + fz * dz);
  const c = fx * fx + fy * fy + fz * fz - radius * radius;
  if (c <= 0) return 0; // Origin already inside inflated shell
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}

function intersectRayVerticalCylinder(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  cx: number,
  minY: number,
  maxY: number,
  cz: number,
  radius: number,
): number | null {
  const fx = ox - cx;
  const fz = oz - cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-8) return null;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const candidates = [(-b - sqrtD) / (2 * a), (-b + sqrtD) / (2 * a)];
  for (let i = 0; i < 2; i++) {
    const t = candidates[i];
    if (t >= 0 && t <= 1) {
      const hy = oy + dy * t;
      if (hy >= minY && hy <= maxY) return t;
    }
  }
  return null;
}

/**
 * Pull a trailing 3rd-person camera cleanly forward along the segment from
 * `pivot` → `desired` so it never penetrates the ground plane (on Earth/Colony)
 * or any intact arena obstacle (`box`, `cylinder`, `asteroid`).
 */
export function resolveCameraCollisionPullIn(
  pivotX: number,
  pivotY: number,
  pivotZ: number,
  desiredX: number,
  desiredY: number,
  desiredZ: number,
  obstacles: readonly GundamObstacleDef[],
  theaterId: GundamTheaterId,
  destroyedObstacleIds?: ReadonlySet<string>,
  marginM = CAMERA_COLLISION_MARGIN_M,
): CameraCollisionResult {
  const dx = desiredX - pivotX;
  const dy = desiredY - pivotY;
  const dz = desiredZ - pivotZ;
  const segLen = Math.hypot(dx, dy, dz);
  if (segLen < 1e-4) {
    return { x: desiredX, y: desiredY, z: desiredZ, hitFraction01: 1, collided: false };
  }

  let bestT = 1.0;

  // Ground plane clamp for non-Zero-G theaters
  if (theaterId !== 'zero_g_space' && dy < -1e-6 && desiredY < CAMERA_MIN_GROUND_CLEARANCE_M) {
    const tGround = (CAMERA_MIN_GROUND_CLEARANCE_M - pivotY) / dy;
    if (tGround >= 0 && tGround < bestT) {
      bestT = tGround;
    }
  }

  // Test intact obstacles with small safety padding
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (destroyedObstacleIds?.has(obs.id)) continue;

    let hitT: number | null = null;
    if (obs.shape === 'box') {
      hitT = intersectRayAabb(
        pivotX,
        pivotY,
        pivotZ,
        dx,
        dy,
        dz,
        obs.x - obs.radiusOrHalfW - marginM,
        obs.y - marginM,
        obs.z - obs.halfD - marginM,
        obs.x + obs.radiusOrHalfW + marginM,
        obs.y + obs.heightM + marginM,
        obs.z + obs.halfD + marginM,
      );
    } else if (obs.shape === 'cylinder') {
      hitT = intersectRayVerticalCylinder(
        pivotX,
        pivotY,
        pivotZ,
        dx,
        dy,
        dz,
        obs.x,
        obs.y - marginM,
        obs.y + obs.heightM + marginM,
        obs.z,
        obs.radiusOrHalfW + marginM,
      );
    } else {
      const cy = theaterId === 'zero_g_space' ? obs.y : obs.y + obs.heightM * 0.42;
      hitT = intersectRaySphere(
        pivotX,
        pivotY,
        pivotZ,
        dx,
        dy,
        dz,
        obs.x,
        cy,
        obs.z,
        obs.radiusOrHalfW + marginM,
      );
    }

    if (hitT !== null && hitT < bestT) {
      bestT = hitT;
    }
  }

  const clampedT = clampScalar(bestT, 0.16, 1.0);
  const finalY =
    theaterId !== 'zero_g_space'
      ? Math.max(CAMERA_MIN_GROUND_CLEARANCE_M, pivotY + dy * clampedT)
      : pivotY + dy * clampedT;

  return {
    x: pivotX + dx * clampedT,
    y: finalY,
    z: pivotZ + dz * clampedT,
    hitFraction01: clampedT,
    collided: bestT < 0.999,
  };
}

// ── Unified Per-Frame Camera Solver ─────────────────────────────────────────

function writeTargetPoseForMode(
  mode: GundamCameraMode,
  state: GundamCameraState,
  unit: CameraUnitTarget | null,
  obstacles: readonly GundamObstacleDef[],
  theaterId: GundamTheaterId,
  destroyedObstacleIds: ReadonlySet<string> | undefined,
  out: GundamCameraPose,
): void {
  if (mode === 'rts' || !unit) {
    writeRtsOrbitPose(state.rts, out);
    return;
  }

  const cosY = Math.cos(state.aimYawRad);
  const sinY = Math.sin(state.aimYawRad);
  const cosP = Math.cos(state.aimPitchRad);
  const sinP = Math.sin(state.aimPitchRad);
  // Look direction vector (`yaw=0, pitch=0` -> `(0, 0, -1)`)
  const fwdX = -sinY * cosP;
  const fwdY = sinP;
  const fwdZ = -cosY * cosP;
  // Horizontal right vector (`yaw=0` -> `(+1, 0, 0)`)
  const rightX = cosY;
  const rightZ = -sinY;

  if (mode === 'fps_cockpit' || mode === 'bridge') {
    const eyeX = unit.eyeWorldX ?? unit.posX;
    const eyeY = unit.eyeWorldY ?? unit.posY + unit.heightM * unit.cockpitEyeRatio;
    const eyeZ = unit.eyeWorldZ ?? unit.posZ;
    // Slight forward clearance ensures bridge/fighter viewports sit cleanly ahead of glass trim
    const forwardLeadM = mode === 'bridge' ? 2.4 : unit.unitClass === 'fighter' ? 0.55 : 0.35;
    // Scale landing dip proportionally to unit height (pilots ~0.05m, MS ~0.26m, carriers <= 0.36m)
    const landingScale = Math.max(1.5, Math.min(11.0, unit.heightM * 0.45));
    out.posX = eyeX + fwdX * forwardLeadM;
    out.posY = eyeY + fwdY * forwardLeadM * 0.4 + state.motion.landingDipY * landingScale;
    out.posZ = eyeZ + fwdZ * forwardLeadM;
    const lookDist = 140;
    out.lookX = out.posX + fwdX * lookDist;
    out.lookY = out.posY + fwdY * lookDist;
    out.lookZ = out.posZ + fwdZ * lookDist;
    out.fovDeg = mode === 'bridge' ? GUNDAM_BRIDGE_FOV_DEG : state.motion.fovSmoothDeg;
    out.rollRad = state.motion.bobRollRad;
    return;
  }

  // Fixed Right-Shoulder GTA / Gundam Breaker 4 Third-Person Chase Camera
  const hipAnchor = computeThirdPersonCameraAnchor(unit.heightM, unit.radiusM, false);
  const adsAnchor = computeThirdPersonCameraAnchor(unit.heightM, unit.radiusM, true);
  const t = state.motion.adsBlend;

  const offX = hipAnchor.offsetX + (adsAnchor.offsetX - hipAnchor.offsetX) * t;
  const offY = hipAnchor.offsetY + (adsAnchor.offsetY - hipAnchor.offsetY) * t;
  const offZ = hipAnchor.offsetZ + (adsAnchor.offsetZ - hipAnchor.offsetZ) * t;
  const lookAheadX = hipAnchor.lookAheadX + (adsAnchor.lookAheadX - hipAnchor.lookAheadX) * t;
  const lookAheadY = hipAnchor.lookAheadY + (adsAnchor.lookAheadY - hipAnchor.lookAheadY) * t;
  const lookAheadZ = hipAnchor.lookAheadZ + (adsAnchor.lookAheadZ - hipAnchor.lookAheadZ) * t;

  // Collision origin sits at upper shoulder pivot inside the unit silhouette
  const pivotX = unit.posX + rightX * (offX * 0.35);
  const pivotY = unit.posY + Math.min(unit.heightM * 0.78, offY);
  const pivotZ = unit.posZ + rightZ * (offX * 0.35);

  const desiredX = unit.posX + rightX * offX - fwdX * offZ;
  const desiredY = unit.posY + offY - sinP * offZ * 0.65;
  const desiredZ = unit.posZ + rightZ * offX - fwdZ * offZ;

  const hit = resolveCameraCollisionPullIn(
    pivotX,
    pivotY,
    pivotZ,
    desiredX,
    desiredY,
    desiredZ,
    obstacles,
    theaterId,
    destroyedObstacleIds,
  );

  // Look target tracks cleanly down the right-shoulder firing line
  const lookDist = Math.abs(lookAheadZ);
  out.posX = hit.x;
  out.posY = hit.y;
  out.posZ = hit.z;
  out.lookX = unit.posX + rightX * lookAheadX + fwdX * lookDist;
  out.lookY = unit.posY + lookAheadY + fwdY * lookDist;
  out.lookZ = unit.posZ + rightZ * lookAheadX + fwdZ * lookDist;
  out.fovDeg = state.motion.fovSmoothDeg;
  out.rollRad = state.motion.bobRollRad * 0.45;
}

const _targetPoseScratch: GundamCameraPose = makePose();

/**
 * Advance the camera state machine by `dt` seconds (zero heap allocations).
 * Writes final world camera pose into `state.worldPose`, local cockpit offset
 * into `state.cockpitOffset`, and updates `hidePossessedExteriorMesh` /
 * `renderCockpitInteriorPass` flags.
 */
export function stepGundamCameraState(
  state: GundamCameraState,
  unit: CameraUnitTarget | null,
  opts: {
    readonly dt: number;
    readonly theaterId: GundamTheaterId;
    readonly obstacles?: readonly GundamObstacleDef[];
    readonly destroyedObstacleIds?: ReadonlySet<string>;
    readonly reducedFlashing?: boolean;
  },
): void {
  const dt = opts.dt > 0 && Number.isFinite(opts.dt) ? Math.min(opts.dt, 0.1) : 0;
  const reducedFlashing = Boolean(opts.reducedFlashing);
  const obstacles = opts.obstacles ?? [];

  if (unit) {
    stepMinimalCockpitMotion(
      state.motion,
      {
        speedMps: unit.speedMps,
        maxSpeedMps: unit.maxSpeedMps,
        turnRateRadPerSec: unit.turnRateRadPerSec ?? 0,
        isBoosting: unit.isBoosting,
        isAirborne: unit.isAirborne,
        isAimingDownSights: unit.isAimingDownSights,
        recoilPulse01: unit.recoilPulse01 ?? 0,
        landingLag01: unit.landingLag01 ?? 0,
        isStaggered: Boolean(unit.isStaggered),
        reducedFlashing,
      },
      dt,
    );
  }

  writeTargetPoseForMode(
    state.mode,
    state,
    unit,
    obstacles,
    opts.theaterId,
    opts.destroyedObstacleIds,
    _targetPoseScratch,
  );

  if (state.transition.active) {
    if (reducedFlashing || state.transition.durationSec <= 0) {
      state.transition.active = false;
      copyPose(state.worldPose, _targetPoseScratch);
    } else {
      state.transition.elapsedSec += dt;
      const rawT = state.transition.elapsedSec / state.transition.durationSec;
      if (rawT >= 1) {
        state.transition.active = false;
        copyPose(state.worldPose, _targetPoseScratch);
      } else {
        const e = easeInOutCubic(rawT);
        const arc = Math.sin(rawT * Math.PI) * state.transition.arcLiftM;
        const fp = state.transition.fromPose;
        state.worldPose.posX = fp.posX + (_targetPoseScratch.posX - fp.posX) * e;
        state.worldPose.posY = fp.posY + (_targetPoseScratch.posY - fp.posY) * e + arc;
        state.worldPose.posZ = fp.posZ + (_targetPoseScratch.posZ - fp.posZ) * e;
        state.worldPose.lookX = fp.lookX + (_targetPoseScratch.lookX - fp.lookX) * e;
        state.worldPose.lookY = fp.lookY + (_targetPoseScratch.lookY - fp.lookY) * e;
        state.worldPose.lookZ = fp.lookZ + (_targetPoseScratch.lookZ - fp.lookZ) * e;
        state.worldPose.fovDeg = fp.fovDeg + (_targetPoseScratch.fovDeg - fp.fovDeg) * e;
        state.worldPose.rollRad = fp.rollRad + (_targetPoseScratch.rollRad - fp.rollRad) * e;
      }
    }
  } else {
    copyPose(state.worldPose, _targetPoseScratch);
  }

  // Update dedicated zero-clip cockpit offset in camera space
  state.cockpitOffset.x = state.motion.bobOffsetX;
  state.cockpitOffset.y = state.motion.bobOffsetY + state.motion.landingDipY;
  state.cockpitOffset.z = state.motion.recoilKickZ;

  // Hide exterior rig ONLY during settled/active FPS Cockpit so chest armor never clips.
  const settledIntoCockpit =
    state.mode === 'fps_cockpit' &&
    (!state.transition.active || state.transition.elapsedSec >= state.transition.durationSec * 0.55);
  state.hidePossessedExteriorMesh = settledIntoCockpit;

  // Render near-space 3D interior pass strictly in FPS Cockpit or Battleship Bridge.
  const showInterior =
    (state.mode === 'fps_cockpit' || state.mode === 'bridge') &&
    (!state.transition.active || state.transition.elapsedSec >= state.transition.durationSec * 0.6);
  state.renderCockpitInteriorPass = showInterior;
}
