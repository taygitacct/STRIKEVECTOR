/**
 * Project G-COMMAND (Mobile Suit Command) — Pure Composite Rig & Hangar Math
 * (`src/render3d/gundam/gundamCompositeMath.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals, so all anchor offsets, socket
 * compatibility guards, paint validation, and Hangar camera preset framing
 * are unit-testable in Node.
 */

import type { GundamBuilderMount } from '../../gundam/gundamMeta.ts';
import type { GundamFactionPalette, GundamSocketSlot, GundamUnitClass, GundamUnitDef } from '../../gundam/gundamTypes.ts';
import type { GundamRigMetrics } from './gundamRigTypes.ts';

export const BODY_KITBASH_SLOTS: readonly GundamSocketSlot[] = [
  'head',
  'torso',
  'left_arm',
  'right_arm',
  'legs',
  'backpack',
];

export const WEAPON_KITBASH_SLOTS: readonly GundamSocketSlot[] = [
  'left_weapon',
  'right_weapon',
  'shield',
];

export type GundamHangarCameraPreset =
  | 'full'
  | 'upper'
  | 'back'
  | 'weapon'
  | 'low_hero';

export interface HangarVec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface BuilderMountTransform {
  readonly position: HangarVec3;
  readonly rotation: HangarVec3;
  readonly scale: number;
}

export interface HangarCameraPose {
  readonly position: HangarVec3;
  readonly target: HangarVec3;
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidHexColor(hex: string): boolean {
  return HEX_COLOR_RE.test(hex.trim());
}

export function sanitizeHexColor(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return trimmed.toLowerCase();
}

export function sanitizeGunplaPalette(
  paint: GundamFactionPalette,
  fallback: GundamFactionPalette,
): GundamFactionPalette {
  return {
    primary: sanitizeHexColor(paint.primary, fallback.primary),
    secondary: sanitizeHexColor(paint.secondary, fallback.secondary),
    accent: sanitizeHexColor(paint.accent, fallback.accent),
    visor: sanitizeHexColor(paint.visor, fallback.visor),
  };
}

/** True for bipedal Mobile Suit classes that share humanoid articulated joints. */
export function isMsChassisClass(unitClass: GundamUnitClass): boolean {
  return (
    unitClass === 'grunt_ms' ||
    unitClass === 'heavy_ms' ||
    unitClass === 'ace_ms'
  );
}

/** Checks whether a donor unit's body/weapon socket can graft onto a base chassis. */
export function canSwapSocketBetweenUnits(
  baseDef: Pick<GundamUnitDef, 'id' | 'unitClass'>,
  donorDef: Pick<GundamUnitDef, 'id' | 'unitClass'> | undefined,
  slot: GundamSocketSlot,
): boolean {
  if (!donorDef) return false;
  if (donorDef.id === baseDef.id) return false;
  const baseIsMs = isMsChassisClass(baseDef.unitClass);
  const donorIsMs = isMsChassisClass(donorDef.unitClass);
  // Both must be bipedal Mobile Suits for clean joint & proportion seating.
  if (!baseIsMs || !donorIsMs) return false;
  return BODY_KITBASH_SLOTS.includes(slot) || WEAPON_KITBASH_SLOTS.includes(slot);
}

/** Clamped scale factor when fitting a donor MS part onto a base MS skeleton. */
export function computeCompositeScaleFactor(baseHeightM: number, donorHeightM: number): number {
  const b = Math.max(4, baseHeightM);
  const d = Math.max(4, donorHeightM);
  return Math.min(1.22, Math.max(0.82, b / d));
}

/**
 * Computes flush local anchor transform inside the base rig's joint space:
 * - `backpack`: attached to `rig.backpack`
 * - `left_shoulder`: attached to `rig.leftShoulder`
 * - `right_shoulder`: attached to `rig.rightShoulder`
 * - `waist`: attached to `rig.pelvis`
 *
 * `stackIndex` nudges duplicate accessories on the same mount slightly so
 * up to 4 builder parts never interpenetrate awkwardly.
 */
export function computeBuilderMountTransform(
  mount: GundamBuilderMount,
  metrics: GundamRigMetrics,
  stackIndex = 0,
): BuilderMountTransform {
  const s = metrics.heightM / 18.0;
  const step = Math.max(0, Math.min(3, stackIndex));

  switch (mount) {
    case 'backpack':
      return {
        position: {
          x: 0,
          // Seat flush against the rear brushed-metal backpack plate (~1.2–1.36s aft)
          y: (0.28 + step * 0.92) * s,
          z: (1.24 + step * 0.56) * s,
        },
        rotation: { x: 0, y: 0, z: 0 },
        scale: s,
      };
    case 'left_shoulder':
      return {
        position: {
          x: (-1.42 - step * 0.25) * s,
          y: (1.18 + step * 0.58) * s,
          z: (0.04 + step * 0.28) * s,
        },
        rotation: { x: 0, y: 0, z: 0.08 },
        scale: s,
      };
    case 'right_shoulder':
      return {
        position: {
          x: (1.42 + step * 0.25) * s,
          y: (1.18 + step * 0.58) * s,
          z: (0.04 + step * 0.28) * s,
        },
        rotation: { x: 0, y: 0, z: -0.08 },
        scale: s,
      };
    case 'waist':
      return {
        position: {
          x: 0,
          y: (-0.12 + step * 0.42) * s,
          // Advance forward so front waist crests clear the pelvis front skirt cleanly
          z: (-0.58 + step * 0.2) * s,
        },
        rotation: { x: 0, y: 0, z: 0 },
        scale: s,
      };
  }
}

/** Drydock bay scale factor ensuring zero clipping across 3.4m pilots to 130m carriers. */
export const HANGAR_BASE_WALL_RADIUS_M = 48;
export const HANGAR_BASE_TURNTABLE_RADIUS_M = 11.6;
export const HANGAR_BASE_GANTRY_X_M = 19.5;
export const HANGAR_BASE_LIGHT_RING_Y_M = 26.8;

export interface HangarStageScaleMetrics {
  readonly stageScale: number;
  readonly wallRadiusM: number;
  readonly turntableRadiusM: number;
  readonly gantryOffsetXM: number;
  readonly lightRingYM: number;
  readonly minDistanceM: number;
  readonly maxDistanceM: number;
  readonly cameraFarM: number;
  readonly fogDensity: number;
}

export function computeHangarStageScale(
  unitClass: GundamUnitClass,
  heightM: number,
  radiusM: number,
): HangarStageScaleMetrics {
  // Carriers are ~2.1× longer than heightM (e.g. White Base 64m tall → ~130m long, ±65m)
  const effectiveHalfSpan =
    unitClass === 'carrier'
      ? Math.max(radiusM * 1.55, heightM * 1.18)
      : unitClass === 'pilot'
        ? Math.max(2.4, heightM * 0.85)
        : Math.max(radiusM * 1.25, heightM * 0.56);

  // Ensure unit fits comfortably inside the gantry towers (~17.0m inner face at scale 1)
  // while keeping MS right at scale 1.0 for crispest deck texel density.
  let stageScale: number;
  if (unitClass === 'carrier') {
    stageScale = Math.max(4.5, (effectiveHalfSpan * 1.12) / 17.0);
  } else if (unitClass === 'pilot') {
    stageScale = 0.36;
  } else if (unitClass === 'fighter') {
    stageScale = Math.max(0.55, Math.min(0.95, effectiveHalfSpan / 8.5));
  } else if (unitClass === 'worker') {
    stageScale = Math.max(0.75, Math.min(1.1, effectiveHalfSpan / 9.0));
  } else {
    stageScale = Math.max(1.0, Math.min(1.5, effectiveHalfSpan / 10.5));
  }

  const wallRadiusM = HANGAR_BASE_WALL_RADIUS_M * stageScale;
  return {
    stageScale,
    wallRadiusM,
    turntableRadiusM: HANGAR_BASE_TURNTABLE_RADIUS_M * stageScale,
    gantryOffsetXM: HANGAR_BASE_GANTRY_X_M * stageScale,
    lightRingYM: HANGAR_BASE_LIGHT_RING_Y_M * stageScale,
    minDistanceM: Math.max(2.2, Math.min(heightM * 0.55, effectiveHalfSpan * 0.72)),
    // Always clamp camera strictly inside the curved drydock bulkhead wall (84% radius)
    maxDistanceM: Math.min(wallRadiusM * 0.84, Math.max(22 * stageScale, effectiveHalfSpan * 2.85)),
    cameraFarM: Math.max(240, wallRadiusM * 3.2),
    fogDensity: 0.0115 / Math.max(0.65, stageScale),
  };
}

/**
 * Computes hero showroom camera poses framing any UC 1979 unit (18m MS, 12m Ball,
 * 130m White Base, or 3.4m pilot) cleanly inside the scaled drydock bay wall with
 * generous headroom above the collapsible bottom dock.
 */
export function computeHangarCameraPose(
  preset: GundamHangarCameraPreset,
  heightM: number,
  radiusM: number,
  aspect = 16 / 9,
  unitClass: GundamUnitClass = 'ace_ms',
): HangarCameraPose {
  const h = Math.max(1.6, heightM);
  const r = Math.max(0.8, radiusM);
  const isCarrier = unitClass === 'carrier';
  const span = isCarrier ? Math.max(h * 1.45, r * 2.45) : Math.max(h, r * 1.45);
  const stage = computeHangarStageScale(unitClass, h, r);
  const maxSafeDist = stage.wallRadiusM * 0.8;
  const narrowBoost = aspect < 1.35 ? 1.18 : 1.0;

  // Offset target slightly lower than center so the unit floats visually above
  // the bottom dock strip in the unobstructed upper-center 72% viewport band.
  const centerY = h * (isCarrier ? 0.36 : 0.43);

  const clampInsideBay = (x: number, y: number, z: number): HangarVec3 => {
    const horiz = Math.hypot(x, z);
    if (horiz > maxSafeDist) {
      const k = maxSafeDist / horiz;
      return { x: x * k, y, z: z * k };
    }
    return { x, y, z };
  };

  switch (preset) {
    case 'upper':
      return {
        position: clampInsideBay(
          -span * 0.54 * narrowBoost,
          h * (isCarrier ? 0.92 : 0.84),
          -span * 0.68 * narrowBoost,
        ),
        target: { x: 0, y: h * 0.74, z: 0 },
      };
    case 'back':
      return {
        position: clampInsideBay(
          span * 0.76 * narrowBoost,
          h * 0.68,
          span * 1.28 * narrowBoost,
        ),
        target: { x: 0, y: centerY + h * 0.08, z: 0 },
      };
    case 'weapon':
      return {
        position: clampInsideBay(
          span * 0.84 * narrowBoost,
          h * 0.56,
          -span * 0.62 * narrowBoost,
        ),
        target: { x: r * 0.28, y: h * 0.52, z: -r * 0.25 },
      };
    case 'low_hero':
      return {
        position: clampInsideBay(
          -span * 0.74 * narrowBoost,
          Math.max(0.9, h * 0.19),
          -span * 1.48 * narrowBoost,
        ),
        target: { x: 0, y: h * 0.5, z: 0 },
      };
    case 'full':
    default:
      return {
        position: clampInsideBay(
          -span * 0.84 * narrowBoost,
          h * 0.62,
          -span * 1.52 * narrowBoost,
        ),
        target: { x: 0, y: centerY, z: 0 },
      };
  }
}

export function getSocketAnchorKind(slot: GundamSocketSlot): 'body' | 'weapon' {
  return WEAPON_KITBASH_SLOTS.includes(slot) ? 'weapon' : 'body';
}
