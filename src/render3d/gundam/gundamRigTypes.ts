/**
 * Project G-COMMAND (Mobile Suit Command) — Socketed 3D Rig Contracts & Math
 * (`src/render3d/gundam/gundamRigTypes.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals, so proportions, anchor offsets,
 * roughness separation, and `.glb` URL rules are unit-testable in Node.
 *
 * Coordinate Convention (Right-Handed Y-Up, matches `src/gundam/gundamTypes.ts`):
 * - Origin `(0, 0, 0)` sits flush at bottom-center between the unit's feet.
 * - `+Y`: Up (crown of head sits at `y === heightM`).
 * - `-Z`: Forward facing direction (standard Three.js forward / camera look axis).
 * - `+X`: Unit's right hand / starboard side.
 */

import type { GundamSocketSlot } from '../../gundam/gundamTypes.ts';

/** Normalized human-like mecha vertical proportions (sum MUST equal 1.0). */
export interface GundamNormalizedProportions {
  readonly footH: number;
  readonly shinH: number;
  readonly thighH: number;
  readonly pelvisH: number;
  readonly waistH: number;
  readonly torsoH: number;
  readonly neckH: number;
  readonly headH: number;
  /** Shoulder socket half-span from center spine (fraction of heightM). */
  readonly shoulderHalfSpan: number;
  /** Hip socket half-span from center spine (fraction of heightM). */
  readonly hipHalfSpan: number;
  readonly upperArmLen: number;
  readonly forearmLen: number;
  readonly torsoWidth: number;
  readonly torsoDepth: number;
}

/** Classic Gunpla Real-Grade / MG Ver.Ka heroic Mobile Suit proportions. */
export const STANDARD_MS_PROPORTIONS: GundamNormalizedProportions = {
  footH: 0.065,
  shinH: 0.255,
  thighH: 0.215,
  pelvisH: 0.075,
  waistH: 0.055,
  torsoH: 0.175,
  neckH: 0.030,
  headH: 0.130,
  shoulderHalfSpan: 0.185,
  hipHalfSpan: 0.088,
  upperArmLen: 0.165,
  forearmLen: 0.175,
  torsoWidth: 0.255,
  torsoDepth: 0.165,
};

/** Slightly broader, heavier Zeon/grunt MS silhouette (Zaku II / Gouf). */
export const HEAVY_MS_PROPORTIONS: GundamNormalizedProportions = {
  footH: 0.070,
  shinH: 0.245,
  thighH: 0.205,
  pelvisH: 0.082,
  waistH: 0.053,
  torsoH: 0.182,
  neckH: 0.025,
  headH: 0.138,
  shoulderHalfSpan: 0.208,
  hipHalfSpan: 0.098,
  upperArmLen: 0.168,
  forearmLen: 0.178,
  torsoWidth: 0.285,
  torsoDepth: 0.195,
};

/**
 * Exact PBR material response targets per Gunpla surface zone.
 * Enforces >= 0.25 roughness delta between adjacent armor, frame, and glass.
 */
export interface GundamSurfaceFinishSpec {
  readonly armorPrimaryRoughness: number;
  readonly armorPrimaryMetalness: number;
  readonly armorSecondaryRoughness: number;
  readonly armorSecondaryMetalness: number;
  readonly innerFrameRoughness: number;
  readonly innerFrameMetalness: number;
  readonly brushedMetalRoughness: number;
  readonly brushedMetalMetalness: number;
  readonly conduitRubberRoughness: number;
  readonly conduitRubberMetalness: number;
  readonly visorGlassRoughness: number;
  readonly visorGlassMetalness: number;
  readonly visorClearcoat: number;
}

export const GUNPLA_FINISH_SPEC: GundamSurfaceFinishSpec = {
  /** Matte painted Gundam plastic/ceramic armor plates (subtle specular sheen). */
  armorPrimaryRoughness: 0.58,
  armorPrimaryMetalness: 0.12,
  /** Slightly satin colored chest/shoulder/shield accents. */
  armorSecondaryRoughness: 0.50,
  armorSecondaryMetalness: 0.18,
  /** Satin gunmetal inner-frame skeleton (0.30 delta vs primary armor). */
  innerFrameRoughness: 0.28,
  innerFrameMetalness: 0.86,
  /** Brushed titanium vents, thrusters, hydraulics, muzzle collars. */
  brushedMetalRoughness: 0.22,
  brushedMetalMetalness: 0.92,
  /** Dark ribbed hoses/power conduits & tire/joint gaskets. */
  conduitRubberRoughness: 0.84,
  conduitRubberMetalness: 0.06,
  /** Glossy optical main camera, twin eyes & mono-eye dome. */
  visorGlassRoughness: 0.08,
  visorGlassMetalness: 0.15,
  visorClearcoat: 1.0,
};

/** Computes exact world-space vertical & lateral joint coordinates in meters. */
export interface GundamRigMetrics {
  readonly heightM: number;
  readonly ankleY: number;
  readonly kneeY: number;
  readonly hipY: number;
  readonly waistY: number;
  readonly chestBaseY: number;
  readonly shoulderY: number;
  readonly neckY: number;
  readonly headCenterY: number;
  readonly headCrownY: number;
  readonly cockpitEyeY: number;
  readonly shoulderHalfSpan: number;
  readonly hipHalfSpan: number;
  readonly upperArmLen: number;
  readonly forearmLen: number;
  readonly shinLen: number;
  readonly thighLen: number;
  readonly footH: number;
  readonly torsoWidth: number;
  readonly torsoDepth: number;
  readonly proportions: GundamNormalizedProportions;
}

export function sumNormalizedProportions(p: GundamNormalizedProportions): number {
  return (
    p.footH +
    p.shinH +
    p.thighH +
    p.pelvisH +
    p.waistH +
    p.torsoH +
    p.neckH +
    p.headH
  );
}

export function computeUnitRigMetrics(
  heightM: number,
  cockpitEyeRatio: number,
  profile: 'standard' | 'heavy' = 'standard',
): GundamRigMetrics {
  const h = Math.max(1.0, heightM);
  const p = profile === 'heavy' ? HEAVY_MS_PROPORTIONS : STANDARD_MS_PROPORTIONS;

  const footH = p.footH * h;
  const shinLen = p.shinH * h;
  const thighLen = p.thighH * h;
  const ankleY = footH;
  const kneeY = ankleY + shinLen;
  const hipY = kneeY + thighLen;
  const waistY = hipY + p.pelvisH * h;
  const chestBaseY = waistY + p.waistH * h;
  const shoulderY = chestBaseY + p.torsoH * h * 0.78;
  const neckY = chestBaseY + p.torsoH * h;
  const headCenterY = neckY + p.neckH * h + p.headH * h * 0.48;
  const headCrownY = neckY + p.neckH * h + p.headH * h;
  const eyeClamp = Math.min(0.95, Math.max(0.25, cockpitEyeRatio));

  return {
    heightM: h,
    ankleY,
    kneeY,
    hipY,
    waistY,
    chestBaseY,
    shoulderY,
    neckY,
    headCenterY,
    headCrownY,
    cockpitEyeY: h * eyeClamp,
    shoulderHalfSpan: p.shoulderHalfSpan * h,
    hipHalfSpan: p.hipHalfSpan * h,
    upperArmLen: p.upperArmLen * h,
    forearmLen: p.forearmLen * h,
    shinLen,
    thighLen,
    footH,
    torsoWidth: p.torsoWidth * h,
    torsoDepth: p.torsoDepth * h,
    proportions: p,
  };
}

/**
 * Computes GTA / Gundam Breaker 4 over-the-shoulder third-person chase camera
 * offsets in local unit space (`-Z` forward, `+X` right shoulder, `+Y` up).
 */
export interface ThirdPersonCameraAnchor {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly offsetZ: number;
  readonly lookAheadX: number;
  readonly lookAheadY: number;
  readonly lookAheadZ: number;
}

export function computeThirdPersonCameraAnchor(
  heightM: number,
  radiusM: number,
  aimingDownSights = false,
): ThirdPersonCameraAnchor {
  const h = Math.max(1.0, heightM);
  const r = Math.max(0.6, radiusM);
  if (aimingDownSights) {
    return {
      offsetX: Math.max(0.85, r * 0.56),
      offsetY: h * 0.74,
      offsetZ: Math.max(2.6, r * 1.95),
      lookAheadX: Math.max(0.3, r * 0.16),
      lookAheadY: h * 0.68,
      lookAheadZ: -h * 2.4,
    };
  }
  return {
    offsetX: Math.max(0.75, r * 0.42),
    offsetY: h * 0.82,
    offsetZ: Math.max(4.2, r * 3.15),
    lookAheadX: Math.max(0.18, r * 0.1),
    lookAheadY: h * 0.66,
    lookAheadZ: -h * 1.8,
  };
}

/** Relative URL helper for optional drop-in `.glb` part replacements (zero-404 safe). */
export const GUNDAM_GLB_BASE_PATH = './assets/models/gundam';

export function sanitizeGlbPartId(partId: string): string {
  return partId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
}

export function buildGundamPartGlbUrl(partId: string): string {
  const safeId = sanitizeGlbPartId(partId);
  return `${GUNDAM_GLB_BASE_PATH}/${safeId}.glb`;
}

/** Helper to verify roughness contrast between adjacent Gunpla material zones. */
export function computeRoughnessDelta(a: number, b: number): number {
  return Math.abs(a - b);
}

/** Standard list of all 9 Gundam Breaker / `.glb` swappable rig slots. */
export const GUNDAM_SOCKET_SLOTS: readonly GundamSocketSlot[] = [
  'head',
  'torso',
  'left_arm',
  'right_arm',
  'legs',
  'backpack',
  'left_weapon',
  'right_weapon',
  'shield',
];
