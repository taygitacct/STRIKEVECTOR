/**
 * Pure deterministic AI-native simulation core for LATENT DRIFT v2.0.
 *
 * Implements Phase A of docs/MODE_SPEC_RESONANCE_ARCHIVE.md (§8):
 *  - Zero-floor continuous Embedding-Space Arena & mid-flight construct morphing
 *  - Progressive Fractal Cathedral Ascent profiles calibrated across Movements I–IV
 *  - Perplexity Combat (14-token ring buffer, Shannon n-gram entropy, Mode Collapse, Perplexity Crit)
 *  - Live Branch Sampling (temperature-coupled probability ghost trees & override collision)
 *  - Online Markov Habit Predictor & Cathedral Mandala 4-bastion Finale Boss state
 *
 * Intentionally free of React, DOM, Canvas, and WebGL imports so every formula
 * and boundary condition is fast and unit-testable in Node.
 */

import {
  LATENT_ARENA_H,
  LATENT_ARENA_W,
  getTemperatureBand,
  type TemperatureBand,
} from './latentDriftLogic.ts';

// ---------------------------------------------------------------------------
// 1. Embedding-Space Arena (§8.1) & Mid-Flight Construct Morphing (§8.6)
// ---------------------------------------------------------------------------

export type EmbeddingAxisId = 'crystal' | 'gravity' | 'mirror' | 'void';
export type ConstructFamilyId = 'oktas' | 'torsion_core' | 'shatter_prism' | 'hollow_loom';
export type QuadrantToken = 'Q_N' | 'Q_S' | 'Q_E' | 'Q_W';

export const EMBEDDING_HALF_W = LATENT_ARENA_W * 0.5;
export const EMBEDDING_HALF_H = LATENT_ARENA_H * 0.5;
export const EMBEDDING_BOUNDARY_RADIUS = 0.94;
export const CONSTRUCT_MORPH_DURATION_SEC = 0.35;
export const ORIGIN_APERTURE_RADIUS = 0.34;
export const ORIGIN_SYNTHESIS_BONUS = 0.6;

export interface EmbeddingAxisSpec {
  id: EmbeddingAxisId;
  label: string;
  directionLabel: string;
  primaryHex: string;
  secondaryHex: string;
  constructFamily: ConstructFamilyId;
  constructLabel: string;
  drag: number;
  maxSpeed: number;
  parryBonusSec: number;
  knockbackMult: number;
  ricochetStrength: number;
  enemyTimeScale: number;
}

export const EMBEDDING_AXES: Readonly<Record<EmbeddingAxisId, EmbeddingAxisSpec>> = {
  crystal: {
    id: 'crystal',
    label: 'Crystal Basin',
    directionLabel: 'North (-Y)',
    primaryHex: '#67e8f9',
    secondaryHex: '#e2e8f0',
    constructFamily: 'oktas',
    constructLabel: 'Oktas',
    drag: 2.35,
    maxSpeed: 420,
    parryBonusSec: 0.05,
    knockbackMult: 1.0,
    ricochetStrength: 0.15,
    enemyTimeScale: 1.0,
  },
  gravity: {
    id: 'gravity',
    label: 'Gravity Well',
    directionLabel: 'South (+Y)',
    primaryHex: '#f59e0b',
    secondaryHex: '#fb7185',
    constructFamily: 'torsion_core',
    constructLabel: 'Torsion Core',
    drag: 1.35,
    maxSpeed: 335,
    parryBonusSec: 0,
    knockbackMult: 1.35,
    ricochetStrength: 0.1,
    enemyTimeScale: 1.0,
  },
  mirror: {
    id: 'mirror',
    label: 'Mirror Lattice',
    directionLabel: 'East (+X)',
    primaryHex: '#a78bfa',
    secondaryHex: '#38bdf8',
    constructFamily: 'shatter_prism',
    constructLabel: 'Shatter Prism',
    drag: 2.0,
    maxSpeed: 385,
    parryBonusSec: 0.015,
    knockbackMult: 1.05,
    ricochetStrength: 1.0,
    enemyTimeScale: 1.0,
  },
  void: {
    id: 'void',
    label: 'Void Damping',
    directionLabel: 'West (-X)',
    primaryHex: '#34d399',
    secondaryHex: '#94a3b8',
    constructFamily: 'hollow_loom',
    constructLabel: 'Hollow Loom',
    drag: 2.65,
    maxSpeed: 365,
    parryBonusSec: 0.02,
    knockbackMult: 0.92,
    ricochetStrength: 0.05,
    enemyTimeScale: 0.82,
  },
};

export interface ConstructBlendWeights {
  wCrystal: number;
  wGravity: number;
  wMirror: number;
  wVoid: number;
}

export interface EmbeddingSample extends ConstructBlendWeights {
  nx: number;
  ny: number;
  radialDist: number;
  originAperture: number;
  dominantAxis: EmbeddingAxisId;
  constructFamily: ConstructFamilyId;
  drag: number;
  maxSpeed: number;
  parryBonusSec: number;
  knockbackMult: number;
  ricochetStrength: number;
  enemyTimeScale: number;
  synthesisRateMult: number;
  accentHex: string;
  secondaryHex: string;
}

export function clampUnit(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function clampRange(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function formatHexRgb(r: number, g: number, b: number): string {
  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function blendHexColors(hexA: string, hexB: string, t: number): string {
  const k = clampUnit(t);
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  return formatHexRgb(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function blendFourHexColors(
  weights: ConstructBlendWeights,
  pick: (spec: EmbeddingAxisSpec) => string,
): string {
  const [rc, gc, bc] = parseHexRgb(pick(EMBEDDING_AXES.crystal));
  const [rg, gg, bg] = parseHexRgb(pick(EMBEDDING_AXES.gravity));
  const [rm, gm, bm] = parseHexRgb(pick(EMBEDDING_AXES.mirror));
  const [rv, gv, bv] = parseHexRgb(pick(EMBEDDING_AXES.void));
  return formatHexRgb(
    rc * weights.wCrystal + rg * weights.wGravity + rm * weights.wMirror + rv * weights.wVoid,
    gc * weights.wCrystal + gg * weights.wGravity + gm * weights.wMirror + gv * weights.wVoid,
    bc * weights.wCrystal + bg * weights.wGravity + bm * weights.wMirror + bv * weights.wVoid,
  );
}

export function toEmbeddingCoords(x: number, y: number): { nx: number; ny: number } {
  return {
    nx: (x - EMBEDDING_HALF_W) / EMBEDDING_HALF_W,
    ny: (y - EMBEDDING_HALF_H) / EMBEDDING_HALF_H,
  };
}

export function toArenaCoords(nx: number, ny: number): { x: number; y: number } {
  return {
    x: EMBEDDING_HALF_W + nx * EMBEDDING_HALF_W,
    y: EMBEDDING_HALF_H + ny * EMBEDDING_HALF_H,
  };
}

export function getDominantAxis(weights: ConstructBlendWeights): EmbeddingAxisId {
  let best: EmbeddingAxisId = 'crystal';
  let bestW = weights.wCrystal;
  if (weights.wGravity > bestW) {
    best = 'gravity';
    bestW = weights.wGravity;
  }
  if (weights.wMirror > bestW) {
    best = 'mirror';
    bestW = weights.wMirror;
  }
  if (weights.wVoid > bestW) {
    best = 'void';
  }
  return best;
}

export function getQuadrantTokenForCoords(nx: number, ny: number): QuadrantToken {
  if (Math.abs(ny) >= Math.abs(nx)) {
    return ny <= 0 ? 'Q_N' : 'Q_S';
  }
  return nx >= 0 ? 'Q_E' : 'Q_W';
}

/**
 * Samples continuous cosine-blended embedding weights for normalized arena
 * coordinates `(nx, ny)` in `[-1, 1] x [-1, 1]` where:
 *   North (`ny < 0`) = Crystal Basin
 *   South (`ny > 0`) = Gravity Well
 *   East  (`nx > 0`) = Mirror Lattice
 *   West  (`nx < 0`) = Void Damping
 *   Center `(0, 0)`  = The Aperture (Origin)
 */
export function sampleEmbeddingWeights(nxRaw: number, nyRaw: number): EmbeddingSample {
  const nx = clampRange(nxRaw, -1.25, 1.25);
  const ny = clampRange(nyRaw, -1.25, 1.25);
  const radialDist = Math.hypot(nx, ny);

  // Smooth cosine falloff over angle around the unit plane with zero borders.
  let rawCrystal = 0.25;
  let rawGravity = 0.25;
  let rawMirror = 0.25;
  let rawVoid = 0.25;

  if (radialDist > 1e-4) {
    const dirStrength = clampUnit(radialDist / 0.45);
    const cosFloor = 0.5 * (1 - Math.cos(Math.PI * dirStrength));
    const ux = nx / radialDist;
    const uy = ny / radialDist;

    // Cosine lobe per cardinal direction: cos^2(theta/2) = 0.5 * (1 + dot)
    // Blended toward uniform (0.25) inside the Origin Aperture.
    const lobeCrystal = Math.pow(Math.max(0, 0.5 * (1 - uy)), 2);
    const lobeGravity = Math.pow(Math.max(0, 0.5 * (1 + uy)), 2);
    const lobeMirror = Math.pow(Math.max(0, 0.5 * (1 + ux)), 2);
    const lobeVoid = Math.pow(Math.max(0, 0.5 * (1 - ux)), 2);
    const lobeSum = lobeCrystal + lobeGravity + lobeMirror + lobeVoid || 1;

    rawCrystal = 0.25 * (1 - cosFloor) + (lobeCrystal / lobeSum) * cosFloor;
    rawGravity = 0.25 * (1 - cosFloor) + (lobeGravity / lobeSum) * cosFloor;
    rawMirror = 0.25 * (1 - cosFloor) + (lobeMirror / lobeSum) * cosFloor;
    rawVoid = 0.25 * (1 - cosFloor) + (lobeVoid / lobeSum) * cosFloor;
  }

  const total = rawCrystal + rawGravity + rawMirror + rawVoid || 1;
  const wCrystal = rawCrystal / total;
  const wGravity = rawGravity / total;
  const wMirror = rawMirror / total;
  const wVoid = rawVoid / total;

  // Smooth raised-cosine aperture presence peaking at (0, 0)
  const apertureT = clampUnit(1 - radialDist / ORIGIN_APERTURE_RADIUS);
  const originAperture = 0.5 * (1 - Math.cos(Math.PI * apertureT));

  const weights: ConstructBlendWeights = { wCrystal, wGravity, wMirror, wVoid };
  const dominantAxis = getDominantAxis(weights);

  const drag =
    EMBEDDING_AXES.crystal.drag * wCrystal +
    EMBEDDING_AXES.gravity.drag * wGravity +
    EMBEDDING_AXES.mirror.drag * wMirror +
    EMBEDDING_AXES.void.drag * wVoid;
  const maxSpeed =
    EMBEDDING_AXES.crystal.maxSpeed * wCrystal +
    EMBEDDING_AXES.gravity.maxSpeed * wGravity +
    EMBEDDING_AXES.mirror.maxSpeed * wMirror +
    EMBEDDING_AXES.void.maxSpeed * wVoid;
  const parryBonusSec =
    EMBEDDING_AXES.crystal.parryBonusSec * wCrystal +
    EMBEDDING_AXES.gravity.parryBonusSec * wGravity +
    EMBEDDING_AXES.mirror.parryBonusSec * wMirror +
    EMBEDDING_AXES.void.parryBonusSec * wVoid;
  const knockbackMult =
    EMBEDDING_AXES.crystal.knockbackMult * wCrystal +
    EMBEDDING_AXES.gravity.knockbackMult * wGravity +
    EMBEDDING_AXES.mirror.knockbackMult * wMirror +
    EMBEDDING_AXES.void.knockbackMult * wVoid;
  const ricochetStrength =
    EMBEDDING_AXES.crystal.ricochetStrength * wCrystal +
    EMBEDDING_AXES.gravity.ricochetStrength * wGravity +
    EMBEDDING_AXES.mirror.ricochetStrength * wMirror +
    EMBEDDING_AXES.void.ricochetStrength * wVoid;
  const enemyTimeScale =
    EMBEDDING_AXES.crystal.enemyTimeScale * wCrystal +
    EMBEDDING_AXES.gravity.enemyTimeScale * wGravity +
    EMBEDDING_AXES.mirror.enemyTimeScale * wMirror +
    EMBEDDING_AXES.void.enemyTimeScale * wVoid;

  return {
    nx,
    ny,
    radialDist,
    originAperture,
    wCrystal,
    wGravity,
    wMirror,
    wVoid,
    dominantAxis,
    constructFamily: EMBEDDING_AXES[dominantAxis].constructFamily,
    drag,
    maxSpeed,
    parryBonusSec,
    knockbackMult,
    ricochetStrength,
    enemyTimeScale,
    synthesisRateMult: 1 + ORIGIN_SYNTHESIS_BONUS * originAperture,
    accentHex: blendFourHexColors(weights, (s) => s.primaryHex),
    secondaryHex: blendFourHexColors(weights, (s) => s.secondaryHex),
  };
}

export function sampleEmbeddingWeightsAt(x: number, y: number): EmbeddingSample {
  const { nx, ny } = toEmbeddingCoords(x, y);
  return sampleEmbeddingWeights(nx, ny);
}

/**
 * Smoothly morphs a construct's geometric blend weights toward its current
 * embedding location over `CONSTRUCT_MORPH_DURATION_SEC` (0.35s) with zero pop-in.
 */
export function lerpConstructWeights(
  current: ConstructBlendWeights,
  target: ConstructBlendWeights,
  dt: number,
  durationSec = CONSTRUCT_MORPH_DURATION_SEC,
): ConstructBlendWeights {
  const alpha = clampUnit(dt / Math.max(0.01, durationSec));
  const wCrystal = current.wCrystal + (target.wCrystal - current.wCrystal) * alpha;
  const wGravity = current.wGravity + (target.wGravity - current.wGravity) * alpha;
  const wMirror = current.wMirror + (target.wMirror - current.wMirror) * alpha;
  const wVoid = current.wVoid + (target.wVoid - current.wVoid) * alpha;
  const sum = wCrystal + wGravity + wMirror + wVoid || 1;
  return {
    wCrystal: wCrystal / sum,
    wGravity: wGravity / sum,
    wMirror: wMirror / sum,
    wVoid: wVoid / sum,
  };
}

export interface EmbeddingGlideEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dashTimer: number;
  dashCd: number;
  braking: boolean;
  observationRingScale: number;
}

export interface EmbeddingGlideInput {
  moveX: number; // -1..1
  moveY: number; // -1..1
  brakeHeld: boolean; // Space / Resonance Brake
  dashPressed: boolean; // Shift / C
  threadAnchor?: { x: number; y: number } | null;
}

export interface EmbeddingGlideStepResult {
  weights: EmbeddingSample;
  rebounded: boolean;
  reboundStrength: number;
  dashed: boolean;
  braking: boolean;
}

/**
 * Steps zero-floor 360° vector gliding with harmonic drag, turnaround snap,
 * Resonance Brake (`Space`), Vector Dash curved lightly around an active
 * Attention Thread anchor, and soft curved cathedral balustrade rebound.
 */
export function stepEmbeddingGlide(
  entity: EmbeddingGlideEntity,
  input: EmbeddingGlideInput,
  dt: number,
): EmbeddingGlideStepResult {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  const weights = sampleEmbeddingWeightsAt(entity.x, entity.y);

  entity.dashTimer = Math.max(0, entity.dashTimer - clampedDt);
  entity.dashCd = Math.max(0, entity.dashCd - clampedDt);

  const mag = Math.hypot(input.moveX, input.moveY);
  const ix = mag > 1e-4 ? input.moveX / Math.max(1, mag) : 0;
  const iy = mag > 1e-4 ? input.moveY / Math.max(1, mag) : 0;

  let dashed = false;
  if (input.dashPressed && entity.dashCd <= 0) {
    let dx = ix;
    let dy = iy;
    if (Math.hypot(dx, dy) < 1e-3) {
      const spd = Math.hypot(entity.vx, entity.vy);
      if (spd > 10) {
        dx = entity.vx / spd;
        dy = entity.vy / spd;
      } else {
        dx = 1;
        dy = 0;
      }
    }
    // Bend Vector Dash softly toward the nearest active Attention Thread anchor
    if (input.threadAnchor) {
      const ax = input.threadAnchor.x - entity.x;
      const ay = input.threadAnchor.y - entity.y;
      const alen = Math.hypot(ax, ay);
      if (alen > 24) {
        const bx = ax / alen;
        const by = ay / alen;
        const mx = dx * 0.78 + bx * 0.22;
        const my = dy * 0.78 + by * 0.22;
        const mlen = Math.hypot(mx, my) || 1;
        dx = mx / mlen;
        dy = my / mlen;
      }
    }
    const dashSpeed = weights.maxSpeed * 1.95;
    entity.vx = dx * dashSpeed;
    entity.vy = dy * dashSpeed;
    entity.dashTimer = 0.16;
    entity.dashCd = 0.58;
    dashed = true;
  }

  entity.braking = input.brakeHeld && entity.dashTimer <= 0;
  if (entity.braking) {
    const brakeDecay = Math.exp(-9.5 * clampedDt);
    entity.vx *= brakeDecay;
    entity.vy *= brakeDecay;
    entity.observationRingScale = Math.min(1.65, entity.observationRingScale + clampedDt * 3.8);
  } else {
    entity.observationRingScale = Math.max(1.0, entity.observationRingScale - clampedDt * 2.6);
    if (entity.dashTimer <= 0) {
      const accel = weights.maxSpeed * (weights.drag + 3.2);
      // Snappy directional turnaround when reversing against current momentum
      const dot = entity.vx * ix + entity.vy * iy;
      const turnaroundBoost = dot < -20 ? 1.85 : 1.0;
      entity.vx += ix * accel * turnaroundBoost * clampedDt;
      entity.vy += iy * accel * turnaroundBoost * clampedDt;

      const dragFactor = Math.exp(-weights.drag * clampedDt);
      entity.vx *= dragFactor;
      entity.vy *= dragFactor;

      const spd = Math.hypot(entity.vx, entity.vy);
      if (spd > weights.maxSpeed) {
        const s = weights.maxSpeed / spd;
        entity.vx *= s;
        entity.vy *= s;
      }
    }
  }

  entity.x += entity.vx * clampedDt;
  entity.y += entity.vy * clampedDt;

  // Soft curved cathedral balustrade elastic containment (never hard black walls)
  const { nx, ny } = toEmbeddingCoords(entity.x, entity.y);
  const r = Math.hypot(nx, ny);
  let rebounded = false;
  let reboundStrength = 0;

  if (r > EMBEDDING_BOUNDARY_RADIUS) {
    const ux = nx / r;
    const uy = ny / r;
    const excess = r - EMBEDDING_BOUNDARY_RADIUS;
    const clampedPos = toArenaCoords(ux * EMBEDDING_BOUNDARY_RADIUS, uy * EMBEDDING_BOUNDARY_RADIUS);
    entity.x = clampedPos.x;
    entity.y = clampedPos.y;

    const outwardVel = entity.vx * ux + entity.vy * uy;
    if (outwardVel > 0) {
      const elasticBounce = 1.48;
      entity.vx -= elasticBounce * outwardVel * ux;
      entity.vy -= elasticBounce * outwardVel * uy;
      reboundStrength = clampUnit(outwardVel / 340 + excess * 4);
      rebounded = true;
    } else {
      reboundStrength = clampUnit(excess * 4);
      rebounded = excess > 0.01;
    }
  }

  return {
    weights: sampleEmbeddingWeightsAt(entity.x, entity.y),
    rebounded,
    reboundStrength,
    dashed,
    braking: entity.braking,
  };
}

// ---------------------------------------------------------------------------
// 2. Progressive Fractal Cathedral Ascent (§8.5 + per-level reference arc)
// ---------------------------------------------------------------------------

export type CathedralMoodId =
  | 'jade_periwinkle'
  | 'orchid_chartreuse'
  | 'antique_gold_emerald'
  | 'verdigris_ivory'
  | 'amethyst_lime';

export interface CathedralMoodPalette {
  id: CathedralMoodId;
  label: string;
  referenceTimestampSec: number;
  baseBgHex: string;
  ribPrimaryHex: string;
  ribSecondaryHex: string;
  apertureCoreHex: string;
}

/**
 * Calibrated directly to the 5 keyframes extracted from
 * `docs/references/Recording_2026-12-21_202237_e19b724b.mp4`.
 */
export const CATHEDRAL_REFERENCE_MOODS: readonly CathedralMoodPalette[] = [
  {
    id: 'jade_periwinkle',
    label: 'Seafoam Jade & Periwinkle',
    referenceTimestampSec: 0.8,
    baseBgHex: '#070c18',
    ribPrimaryHex: '#6ee7b7',
    ribSecondaryHex: '#818cf8',
    apertureCoreHex: '#a5b4fc',
  },
  {
    id: 'orchid_chartreuse',
    label: 'Orchid Violet & Chartreuse',
    referenceTimestampSec: 3.2,
    baseBgHex: '#0d0a1a',
    ribPrimaryHex: '#c084fc',
    ribSecondaryHex: '#a3e635',
    apertureCoreHex: '#e879f9',
  },
  {
    id: 'antique_gold_emerald',
    label: 'Antique Gold & Emerald',
    referenceTimestampSec: 6.2,
    baseBgHex: '#0f0e0c',
    ribPrimaryHex: '#eab308',
    ribSecondaryHex: '#34d399',
    apertureCoreHex: '#6ee7b7',
  },
  {
    id: 'verdigris_ivory',
    label: 'Verdigris & Bone Ivory',
    referenceTimestampSec: 11.6,
    baseBgHex: '#081112',
    ribPrimaryHex: '#4ade80',
    ribSecondaryHex: '#e2e8f0',
    apertureCoreHex: '#5eead4',
  },
  {
    id: 'amethyst_lime',
    label: 'Amethyst & Electric Lime',
    referenceTimestampSec: 9.2,
    baseBgHex: '#11081c',
    ribPrimaryHex: '#a855f7',
    ribSecondaryHex: '#84cc16',
    apertureCoreHex: '#f0abfc',
  },
] as const;

export const MAX_BACKDROP_LUMINANCE_CAP = 0.38;

export interface CathedralAscentProfile {
  movement: 1 | 2 | 3 | 4;
  stageLabel: string;
  /** Strictly monotonic `0..1` progression across Movements I → IV (Finale). */
  ascentProgress: number;
  /** Recursive KIFS/Mandelbox depth `0.22..1.0`. */
  fractalDepth: number;
  /** Rotational symmetry order (`4` outer nave → `6` cloister → `8` full cathedral). */
  foldSymmetry: 4 | 6 | 8;
  /** Number of receding perspective coffer rings/layers. */
  vaultLayerCount: number;
  /** Hairline micro-circuit relief & window-grid density `0.16..1.0`. */
  microCircuitDensity: number;
  /** Radial dual-tone chromatic tide intensity `0..1`. */
  chromaticTideStrength: number;
  /** Chromatic tide frequency in Hz (clamped <= 0.12 under reducedFlashing). */
  chromaticTideSpeedHz: number;
  /** Central square aperture luminance scale `0.28..1.0`. */
  apertureGlow: number;
  /** Tunnel forward drift speed factor (clamped <= 0.35 under reducedFlashing). */
  driftVelocity: number;
  /** Max player-coupled vanishing-point parallax tilt in degrees. */
  parallaxTiltDeg: number;
  /** Strict anti-soup backdrop luminance ceiling (always <= 0.38). */
  backdropLuminanceCap: number;
  /** Whether Re-Weighting 45° Z-axis tunnel rolls are permitted. */
  zRollEnabled: boolean;
  /** Number of reference moods unlocked at this level (1..5). */
  unlockedMoodCount: number;
  activeMood: CathedralMoodPalette;
  nextMood: CathedralMoodPalette;
  moodBlend: number;
  desaturation: number;
  referenceMilestones: string[];
}

export interface CathedralAscentOptions {
  reducedFlashing?: boolean;
  modeCollapseActive?: boolean;
  cyclePhaseSec?: number;
}

/**
 * Computes the progressive Fractal Cathedral visual profile for the current
 * Movement (`1..4`) and within-movement progress (`0..1`, or boss damage ratio
 * `1 - hp/maxHp` during Movement 4). Every level unfolds noticeably more of
 * `Recording_2026-12-21_202237_e19b724b.mp4` until the finale realizes the
 * complete living 8-fold cathedral.
 */
export function getCathedralAscentProfile(
  movement: 1 | 2 | 3 | 4,
  progressInMovement = 0,
  options: CathedralAscentOptions = {},
): CathedralAscentProfile {
  const localT = clampUnit(progressInMovement);
  const reduced = Boolean(options.reducedFlashing);
  const collapsed = Boolean(options.modeCollapseActive);

  // Span Movements 1..4 smoothly across [0, 1] with slight overlap headroom
  const stageBase = (movement - 1) / 4;
  const ascentProgress = clampUnit(stageBase + localT * 0.25);

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  let stageLabel: string;
  let foldSymmetry: 4 | 6 | 8;
  let unlockedMoodCount: number;
  let referenceMilestones: string[];

  if (movement === 1) {
    stageLabel = 'I. Outer Nave';
    foldSymmetry = 4;
    unlockedMoodCount = 1;
    referenceMilestones = [
      '4-fold outer sanctuary frame',
      'Faint central square aperture',
      'Calm seafoam-periwinkle undertone',
    ];
  } else if (movement === 2) {
    stageLabel = 'II. Coffered Cloister';
    foldSymmetry = localT >= 0.55 ? 6 : 4;
    unlockedMoodCount = 2;
    referenceMilestones = [
      'Stepped Mandelbox piers & flanking columns',
      'Emerging lit window-grid micro-reliefs',
      'Orchid-violet & chartreuse tide accents',
    ];
  } else if (movement === 3) {
    stageLabel = 'III. Filigree Vaults';
    foldSymmetry = localT >= 0.4 ? 8 : 6;
    unlockedMoodCount = 4;
    referenceMilestones = [
      'Recursive buttresses & dense filigree grids',
      'Gold-emerald & verdigris-ivory palette shifts',
      'Active radial chromatic waves & parallax tilt',
    ];
  } else {
    stageLabel = 'IV. Infinite Manifold Cathedral';
    foldSymmetry = 8;
    unlockedMoodCount = CATHEDRAL_REFERENCE_MOODS.length;
    referenceMilestones = [
      'Full 8-fold KIFS/Mandelbox hyper-depth tunnel',
      'Maximum micro-circuit strip density & core radiance',
      'All 5 reference chromatic moods & 45° Re-Weight rolls',
    ];
  }

  const fractalDepth = lerp(0.22, 1.0, ascentProgress);
  const vaultLayerCount = Math.round(lerp(3, 10, ascentProgress));
  const microCircuitDensity = lerp(0.16, 1.0, Math.pow(ascentProgress, 0.92));
  const rawTideStrength = lerp(0.2, 1.0, ascentProgress);
  const rawTideSpeed = lerp(0.14, 0.68, ascentProgress);
  const apertureGlow = lerp(0.28, 1.0, ascentProgress);
  const rawDrift = lerp(0.24, 1.0, ascentProgress);
  const rawTilt = lerp(1.2, 3.5, ascentProgress);

  const cycleRate = reduced ? 0.08 : 0.22;
  const moodFloat =
    unlockedMoodCount <= 1
      ? 0
      : ((options.cyclePhaseSec ?? 0) * cycleRate + localT * (unlockedMoodCount - 1)) %
        unlockedMoodCount;
  const activeIdx = Math.floor(moodFloat) % unlockedMoodCount;
  const nextIdx = (activeIdx + 1) % unlockedMoodCount;
  const moodBlend = unlockedMoodCount <= 1 ? 0 : moodFloat - Math.floor(moodFloat);

  let profile: CathedralAscentProfile = {
    movement,
    stageLabel,
    ascentProgress,
    fractalDepth,
    foldSymmetry,
    vaultLayerCount,
    microCircuitDensity,
    chromaticTideStrength: reduced ? Math.min(0.45, rawTideStrength) : rawTideStrength,
    chromaticTideSpeedHz: reduced ? Math.min(0.12, rawTideSpeed) : rawTideSpeed,
    apertureGlow: reduced ? Math.min(0.75, apertureGlow) : apertureGlow,
    driftVelocity: reduced ? Math.min(0.35, rawDrift) : rawDrift,
    parallaxTiltDeg: reduced ? Math.min(1.2, rawTilt) : rawTilt,
    backdropLuminanceCap: MAX_BACKDROP_LUMINANCE_CAP,
    zRollEnabled: movement === 4 && !reduced,
    unlockedMoodCount,
    activeMood: CATHEDRAL_REFERENCE_MOODS[activeIdx]!,
    nextMood: CATHEDRAL_REFERENCE_MOODS[nextIdx]!,
    moodBlend,
    desaturation: 0,
    referenceMilestones,
  };

  if (collapsed) {
    profile = applyModeCollapseToAscent(profile);
  }
  return profile;
}

export function applyModeCollapseToAscent(
  profile: CathedralAscentProfile,
): CathedralAscentProfile {
  return {
    ...profile,
    chromaticTideStrength: Math.min(profile.chromaticTideStrength, 0.12),
    chromaticTideSpeedHz: 0,
    driftVelocity: 0.04,
    apertureGlow: Math.min(profile.apertureGlow, 0.35),
    zRollEnabled: false,
    desaturation: 0.85,
  };
}

// ---------------------------------------------------------------------------
// 3. Perplexity Combat — Anti-Repeat / Mode Collapse (§8.2)
// ---------------------------------------------------------------------------

export type SemanticActionToken =
  | 'STRIKE'
  | 'DASH'
  | 'PARRY'
  | 'BRAKE'
  | 'POLY_CLOSE'
  | 'TEMP_UP'
  | 'TEMP_DOWN'
  | 'BRANCH_RIDE'
  | QuadrantToken;

export const PERPLEXITY_BUFFER_SIZE = 14;
export const MODE_COLLAPSE_THRESHOLD = 0.28;
export const PERPLEXITY_CRIT_THRESHOLD = 0.72;
export const NOVEL_BIGRAM_LOOKBACK = 8;

export interface PerplexityTrackerState {
  tokens: SemanticActionToken[];
  recentCritCount: number;
  collapseCount: number;
  lastEntropy: number;
  sumEntropy: number;
  sampleCount: number;
}

export interface PerplexityEvaluation {
  /** Normalized Shannon entropy / surprise score in `[0, 1]`. */
  entropy: number;
  modeCollapse: boolean;
  isPerplexityCrit: boolean;
  novelBigram: boolean;
  repeatedMacro: boolean;
  habitShieldActive: boolean;
  habitShieldDeflect: number;
  damageMult: number;
  threadPullMult: number;
  backdropDesaturation: number;
  glyph: 'COLLAPSE' | 'CRIT' | null;
}

export function createPerplexityTracker(): PerplexityTrackerState {
  return {
    tokens: [],
    recentCritCount: 0,
    collapseCount: 0,
    lastEntropy: 0.62,
    sumEntropy: 0,
    sampleCount: 0,
  };
}

function normalizedShannonEntropy(items: readonly string[]): number {
  if (items.length <= 1) return 0.62;
  const counts = new Map<string, number>();
  for (const key of items) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const unique = counts.size;
  if (unique <= 1) return 0;

  let h = 0;
  const n = items.length;
  for (const count of counts.values()) {
    const p = count / n;
    h -= p * Math.log2(p);
  }
  // Normalize against the maximum entropy possible for the window size itself
  // so short repeated loops (e.g. only 2 distinct bigrams over 13 slots) score low.
  const maxH = Math.log2(n);
  return maxH > 0 ? clampUnit(h / maxH) : 0;
}

function detectRepeatedMacro(tokens: readonly SemanticActionToken[]): boolean {
  const n = tokens.length;
  // Detect exact 2-token macro repeat: A B A B
  if (n >= 4 && tokens[n - 1] === tokens[n - 3] && tokens[n - 2] === tokens[n - 4]) {
    return true;
  }
  // Detect exact 3-token macro repeat: A B C A B C
  if (
    n >= 6 &&
    tokens[n - 1] === tokens[n - 4] &&
    tokens[n - 2] === tokens[n - 5] &&
    tokens[n - 3] === tokens[n - 6]
  ) {
    return true;
  }
  return false;
}

function isLatestBigramNovel(tokens: readonly SemanticActionToken[]): boolean {
  const n = tokens.length;
  if (n < 2) return false;
  const latest = `${tokens[n - 2]}>${tokens[n - 1]}`;
  const start = Math.max(0, n - 2 - NOVEL_BIGRAM_LOOKBACK);
  const end = n - 2;
  for (let i = start; i < end; i++) {
    if (`${tokens[i]}>${tokens[i + 1]}` === latest) {
      return false;
    }
  }
  return true;
}

export function evaluatePerplexity(tracker: PerplexityTrackerState): PerplexityEvaluation {
  const tokens = tracker.tokens;
  if (tokens.length < 4) {
    return {
      entropy: 0.62,
      modeCollapse: false,
      isPerplexityCrit: false,
      novelBigram: false,
      repeatedMacro: false,
      habitShieldActive: false,
      habitShieldDeflect: 0,
      damageMult: 1.0,
      threadPullMult: 1.0,
      backdropDesaturation: 0,
      glyph: null,
    };
  }

  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]}>${tokens[i + 1]}`);
  }
  const trigrams: string[] = [];
  for (let i = 0; i < tokens.length - 2; i++) {
    trigrams.push(`${tokens[i]}>${tokens[i + 1]}>${tokens[i + 2]}`);
  }

  const hBi = normalizedShannonEntropy(bigrams);
  const hTri = normalizedShannonEntropy(trigrams);
  const repeatedMacro = detectRepeatedMacro(tokens);
  const macroPenalty = repeatedMacro ? 0.14 : 0;
  const entropy = clampUnit(hBi * 0.62 + hTri * 0.38 - macroPenalty);

  const novelBigram = isLatestBigramNovel(tokens);
  const modeCollapse = entropy < MODE_COLLAPSE_THRESHOLD;
  const isPerplexityCrit = entropy > PERPLEXITY_CRIT_THRESHOLD && novelBigram;
  const habitShieldActive = modeCollapse && repeatedMacro;

  let damageMult = 1.0;
  let threadPullMult = 1.0;
  let backdropDesaturation = 0;
  let glyph: 'COLLAPSE' | 'CRIT' | null = null;

  if (modeCollapse) {
    damageMult = 0.68;
    backdropDesaturation = 0.85;
    glyph = 'COLLAPSE';
  } else if (isPerplexityCrit) {
    damageMult = 1.65;
    threadPullMult = 1.35;
    glyph = 'CRIT';
  }

  return {
    entropy,
    modeCollapse,
    isPerplexityCrit,
    novelBigram,
    repeatedMacro,
    habitShieldActive,
    habitShieldDeflect: habitShieldActive ? 0.4 : 0,
    damageMult,
    threadPullMult,
    backdropDesaturation,
    glyph,
  };
}

export function recordSemanticToken(
  tracker: PerplexityTrackerState,
  token: SemanticActionToken,
): PerplexityEvaluation {
  tracker.tokens.push(token);
  if (tracker.tokens.length > PERPLEXITY_BUFFER_SIZE) {
    tracker.tokens.shift();
  }
  const result = evaluatePerplexity(tracker);
  tracker.lastEntropy = result.entropy;
  tracker.sumEntropy += result.entropy;
  tracker.sampleCount += 1;
  if (result.modeCollapse) tracker.collapseCount += 1;
  if (result.isPerplexityCrit) tracker.recentCritCount += 1;
  return result;
}

export function getAveragePerplexity(tracker: PerplexityTrackerState): number {
  return tracker.sampleCount > 0 ? tracker.sumEntropy / tracker.sampleCount : 0.62;
}

// ---------------------------------------------------------------------------
// 4. Live Branch Sampling ("Choose the Enemy's Next Token", §8.3)
// ---------------------------------------------------------------------------

export type BranchTier = 'primary' | 'secondary' | 'rare';

export type BranchOutcomeKind =
  | 'direct_lunge'
  | 'sweeping_ray'
  | 'blink_flank'
  | 'radial_burst'
  | 'ally_misfire'
  | 'self_stagger'
  | 'prism_split'
  | 'resonance_drop';

export interface BranchGhostPath {
  tier: BranchTier;
  probability: number;
  outcome: BranchOutcomeKind;
  startX: number;
  startY: number;
  controlX: number;
  controlY: number;
  endX: number;
  endY: number;
  sabotageFriendly: boolean;
}

export interface BranchTree {
  sourceId: number;
  sourceX: number;
  sourceY: number;
  temperature: number;
  band: TemperatureBand;
  branches: [BranchGhostPath, BranchGhostPath, BranchGhostPath];
  lockedTier: BranchTier | null;
}

export function getBranchProbabilities(temperature: number): [number, number, number] {
  const t = clampRange(temperature, 0, 1.5);
  // Anchor ratios from spec §8.3:
  // Crystal (0.18): [0.88, 0.10, 0.02]
  // Flow    (0.62): [0.58, 0.28, 0.14]
  // Fracture(1.20): [0.40, 0.33, 0.27]
  let p0: number;
  let p1: number;
  let p2: number;

  if (t <= 0.18) {
    p0 = 0.88;
    p1 = 0.10;
    p2 = 0.02;
  } else if (t <= 0.62) {
    const k = (t - 0.18) / (0.62 - 0.18);
    p0 = 0.88 + (0.58 - 0.88) * k;
    p1 = 0.10 + (0.28 - 0.10) * k;
    p2 = 0.02 + (0.14 - 0.02) * k;
  } else if (t <= 1.2) {
    const k = (t - 0.62) / (1.2 - 0.62);
    p0 = 0.58 + (0.40 - 0.58) * k;
    p1 = 0.28 + (0.33 - 0.28) * k;
    p2 = 0.14 + (0.27 - 0.14) * k;
  } else {
    p0 = 0.40;
    p1 = 0.33;
    p2 = 0.27;
  }

  const sum = p0 + p1 + p2;
  return [p0 / sum, p1 / sum, p2 / sum];
}

const PRIMARY_OUTCOMES: readonly BranchOutcomeKind[] = ['direct_lunge', 'sweeping_ray'];
const SECONDARY_OUTCOMES: readonly BranchOutcomeKind[] = ['blink_flank', 'radial_burst'];
const RARE_OUTCOMES: readonly BranchOutcomeKind[] = [
  'ally_misfire',
  'self_stagger',
  'prism_split',
  'resonance_drop',
];

export function generateBranchTree(
  sourceId: number,
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  temperature: number,
  rng: () => number,
): BranchTree {
  const [pPrimary, pSecondary, pRare] = getBranchProbabilities(temperature);
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const baseAngle = Math.atan2(dy, dx);
  const dist = Math.max(96, Math.min(280, Math.hypot(dx, dy) * 0.95));

  const primaryOutcome = PRIMARY_OUTCOMES[Math.floor(rng() * PRIMARY_OUTCOMES.length)]!;
  const secondaryOutcome = SECONDARY_OUTCOMES[Math.floor(rng() * SECONDARY_OUTCOMES.length)]!;
  const rareOutcome = RARE_OUTCOMES[Math.floor(rng() * RARE_OUTCOMES.length)]!;

  const side = rng() >= 0.5 ? 1 : -1;
  const secAngle = baseAngle + side * (0.55 + rng() * 0.22);
  const rareAngle = baseAngle - side * (0.95 + rng() * 0.35);

  const makeBranch = (
    tier: BranchTier,
    probability: number,
    outcome: BranchOutcomeKind,
    angle: number,
    length: number,
    curveOffset: number,
    sabotageFriendly: boolean,
  ): BranchGhostPath => {
    const endX = sourceX + Math.cos(angle) * length;
    const endY = sourceY + Math.sin(angle) * length;
    const midX = (sourceX + endX) * 0.5;
    const midY = (sourceY + endY) * 0.5;
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    return {
      tier,
      probability,
      outcome,
      startX: sourceX,
      startY: sourceY,
      controlX: midX + perpX * curveOffset,
      controlY: midY + perpY * curveOffset,
      endX,
      endY,
      sabotageFriendly,
    };
  };

  return {
    sourceId,
    sourceX,
    sourceY,
    temperature,
    band: getTemperatureBand(temperature),
    branches: [
      makeBranch('primary', pPrimary, primaryOutcome, baseAngle, dist, 0, false),
      makeBranch('secondary', pSecondary, secondaryOutcome, secAngle, dist * 0.92, side * 44, false),
      makeBranch('rare', pRare, rareOutcome, rareAngle, dist * 0.88, -side * 58, true),
    ],
    lockedTier: null,
  };
}

export function sampleBranchFromTree(tree: BranchTree, rng: () => number): BranchGhostPath {
  if (tree.lockedTier) {
    const locked = tree.branches.find((b) => b.tier === tree.lockedTier);
    if (locked) return locked;
  }
  const r = clampUnit(rng());
  let accum = 0;
  for (const branch of tree.branches) {
    accum += branch.probability;
    if (r <= accum) return branch;
  }
  return tree.branches[tree.branches.length - 1]!;
}

function distToQuadraticBezier(
  px: number,
  py: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  samples = 8,
): number {
  let minDist = Infinity;
  let prevX = x0;
  let prevY = y0;
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    const inv = 1 - t;
    const sx = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const sy = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;

    const abx = sx - prevX;
    const aby = sy - prevY;
    const abLenSq = abx * abx + aby * aby;
    const u = abLenSq > 1e-6 ? clampUnit(((px - prevX) * abx + (py - prevY) * aby) / abLenSq) : 0;
    const qx = prevX + abx * u;
    const qy = prevY + aby * u;
    const d = Math.hypot(px - qx, py - qy);
    if (d < minDist) minDist = d;

    prevX = sx;
    prevY = sy;
  }
  return minDist;
}

export interface BranchOverrideResult {
  overridden: boolean;
  branch: BranchGhostPath | null;
  token: 'BRANCH_RIDE' | null;
}

/**
 * Checks whether a player dash, parry pulse, or Attention Thread segment
 * intersects a `secondary` or `rare` ghost path to force-lock that outcome.
 * Prioritizes `rare` when overlapping both.
 */
export function checkBranchOverrideCollision(
  tree: BranchTree,
  px: number,
  py: number,
  hitRadius = 26,
): BranchOverrideResult {
  if (tree.lockedTier) {
    return { overridden: false, branch: null, token: null };
  }
  const candidates = [tree.branches[2], tree.branches[1]]; // rare first, then secondary
  for (const branch of candidates) {
    const d = distToQuadraticBezier(
      px,
      py,
      branch.startX,
      branch.startY,
      branch.controlX,
      branch.controlY,
      branch.endX,
      branch.endY,
    );
    if (d <= hitRadius) {
      tree.lockedTier = branch.tier;
      return { overridden: true, branch, token: 'BRANCH_RIDE' };
    }
  }
  return { overridden: false, branch: null, token: null };
}

/**
 * Caps simultaneously rendered full branch trees to the closest winding-up
 * constructs (default `3`) to keep visual hierarchy razor-clean.
 */
export function selectVisibleBranchTrees(
  trees: readonly BranchTree[],
  playerX: number,
  playerY: number,
  cap = 3,
): { full: BranchTree[]; primaryOnly: BranchTree[] } {
  const sorted = [...trees].sort(
    (a, b) =>
      Math.hypot(a.sourceX - playerX, a.sourceY - playerY) -
      Math.hypot(b.sourceX - playerX, b.sourceY - playerY),
  );
  return {
    full: sorted.slice(0, Math.max(0, cap)),
    primaryOnly: sorted.slice(Math.max(0, cap)),
  };
}

// ---------------------------------------------------------------------------
// 5. Habit-Predicting Finale Boss (`THE UNFINISHED SENTENCE v2`, §8.4)
// ---------------------------------------------------------------------------

export type PostParryReaction = 'dash_left' | 'dash_right' | 'strike' | 'brake' | 'shift_temp';

const POST_PARRY_ACTIONS: readonly PostParryReaction[] = [
  'dash_left',
  'dash_right',
  'strike',
  'brake',
  'shift_temp',
];

const ESCAPE_QUADRANTS: readonly QuadrantToken[] = ['Q_N', 'Q_S', 'Q_E', 'Q_W'];

export const PREDICTION_HORIZON_SEC = 0.45;
export const MARKOV_LAPLACE_ALPHA = 0.5;
export const MARKOV_RECENCY_DECAY = 0.92;
export const BOSS_REWEIGHT_STEP_RATIO = 0.25;
export const BOSS_FRACTURE_FINISH_HP_RATIO = 0.08;
export const BOSS_BASTION_COUNT = 4;

export interface HabitPredictorState {
  /** Sparse online Markov transition table (`StateKey -> Float32Array`). */
  transitions: Map<string, Float32Array>;
  postParryCounts: Float32Array;
  escapeQuadrantCounts: Float32Array;
  tempBandCounts: Record<TemperatureBand, number>;
  orbitCwWeight: number;
  orbitCcwWeight: number;
  avgPerplexity: number;
  perplexitySamples: number;
  branchRideCount: number;
}

export function createHabitPredictor(): HabitPredictorState {
  return {
    transitions: new Map(),
    postParryCounts: new Float32Array(POST_PARRY_ACTIONS.length).fill(MARKOV_LAPLACE_ALPHA),
    escapeQuadrantCounts: new Float32Array(ESCAPE_QUADRANTS.length).fill(MARKOV_LAPLACE_ALPHA),
    tempBandCounts: { crystal: 0, flow: 0, fracture: 0 },
    orbitCwWeight: 1,
    orbitCcwWeight: 1,
    avgPerplexity: 0.55,
    perplexitySamples: 0,
    branchRideCount: 0,
  };
}

function decayAndBump(arr: Float32Array, index: number, decay = MARKOV_RECENCY_DECAY): void {
  for (let i = 0; i < arr.length; i++) {
    arr[i] = Math.max(MARKOV_LAPLACE_ALPHA, arr[i]! * decay);
  }
  if (index >= 0 && index < arr.length) {
    arr[index] = arr[index]! + 1;
  }
}

export function recordMarkovTransition(
  predictor: HabitPredictorState,
  stateKey: string,
  actionIdx: number,
  actionCount = 5,
): void {
  let row = predictor.transitions.get(stateKey);
  if (!row || row.length !== actionCount) {
    row = new Float32Array(actionCount).fill(MARKOV_LAPLACE_ALPHA);
    predictor.transitions.set(stateKey, row);
  }
  decayAndBump(row, actionIdx);
}

export function recordPostParryReaction(
  predictor: HabitPredictorState,
  reaction: PostParryReaction,
): void {
  const idx = POST_PARRY_ACTIONS.indexOf(reaction);
  decayAndBump(predictor.postParryCounts, idx);
}

export function recordEscapeQuadrant(
  predictor: HabitPredictorState,
  quadrant: QuadrantToken,
): void {
  const idx = ESCAPE_QUADRANTS.indexOf(quadrant);
  decayAndBump(predictor.escapeQuadrantCounts, idx);
}

export function recordOrbitSample(
  predictor: HabitPredictorState,
  playerX: number,
  playerY: number,
  vx: number,
  vy: number,
): void {
  const rx = playerX - EMBEDDING_HALF_W;
  const ry = playerY - EMBEDDING_HALF_H;
  const cross = rx * vy - ry * vx;
  if (Math.abs(cross) < 400) return;
  predictor.orbitCwWeight = Math.max(0.5, predictor.orbitCwWeight * 0.992);
  predictor.orbitCcwWeight = Math.max(0.5, predictor.orbitCcwWeight * 0.992);
  if (cross > 0) {
    predictor.orbitCwWeight += 0.08;
  } else {
    predictor.orbitCcwWeight += 0.08;
  }
}

export function recordTempObservation(
  predictor: HabitPredictorState,
  temperature: number,
  dt: number,
): void {
  const band = getTemperatureBand(temperature);
  predictor.tempBandCounts[band] += Math.max(0, dt);
}

export function recordPerplexityObservation(
  predictor: HabitPredictorState,
  entropy: number,
  rodeBranch = false,
): void {
  const n = predictor.perplexitySamples;
  predictor.avgPerplexity = (predictor.avgPerplexity * n + entropy) / (n + 1);
  predictor.perplexitySamples = n + 1;
  if (rodeBranch) predictor.branchRideCount += 1;
}

export function getDominantPostParryReaction(predictor: HabitPredictorState): {
  reaction: PostParryReaction;
  confidence: number;
} {
  let bestIdx = 0;
  let total = 0;
  for (let i = 0; i < predictor.postParryCounts.length; i++) {
    total += predictor.postParryCounts[i]!;
    if (predictor.postParryCounts[i]! > predictor.postParryCounts[bestIdx]!) {
      bestIdx = i;
    }
  }
  return {
    reaction: POST_PARRY_ACTIONS[bestIdx]!,
    confidence: total > 0 ? predictor.postParryCounts[bestIdx]! / total : 0.2,
  };
}

export function getMostAvoidedQuadrant(predictor: HabitPredictorState): EmbeddingAxisId {
  let minIdx = 0;
  for (let i = 1; i < predictor.escapeQuadrantCounts.length; i++) {
    if (predictor.escapeQuadrantCounts[i]! < predictor.escapeQuadrantCounts[minIdx]!) {
      minIdx = i;
    }
  }
  const q = ESCAPE_QUADRANTS[minIdx]!;
  return q === 'Q_N' ? 'crystal' : q === 'Q_S' ? 'gravity' : q === 'Q_E' ? 'mirror' : 'void';
}

export interface PredictionGhostTarget {
  x: number;
  y: number;
  horizonSec: number;
  confidence: number;
  biasLabel: string;
}

/**
 * Predicts where the player expects to be in `horizonSec` (`0.45s` default)
 * using live velocity blended with learned orbit direction & escape quadrant.
 */
export function predictNextPosition(
  predictor: HabitPredictorState,
  playerX: number,
  playerY: number,
  vx: number,
  vy: number,
  horizonSec = PREDICTION_HORIZON_SEC,
): PredictionGhostTarget {
  const rx = playerX - EMBEDDING_HALF_W;
  const ry = playerY - EMBEDDING_HALF_H;
  const rLen = Math.hypot(rx, ry) || 1;
  const tangentSign = predictor.orbitCwWeight >= predictor.orbitCcwWeight ? 1 : -1;
  const tx = (-ry / rLen) * tangentSign;
  const ty = (rx / rLen) * tangentSign;

  const totalOrbit = predictor.orbitCwWeight + predictor.orbitCcwWeight;
  const orbitConfidence = clampUnit(Math.abs(predictor.orbitCwWeight - predictor.orbitCcwWeight) / Math.max(1, totalOrbit));

  let maxEscapeIdx = 0;
  let totalEscape = 0;
  for (let i = 0; i < predictor.escapeQuadrantCounts.length; i++) {
    totalEscape += predictor.escapeQuadrantCounts[i]!;
    if (predictor.escapeQuadrantCounts[i]! > predictor.escapeQuadrantCounts[maxEscapeIdx]!) {
      maxEscapeIdx = i;
    }
  }
  const escapeConfidence = totalEscape > 0 ? predictor.escapeQuadrantCounts[maxEscapeIdx]! / totalEscape : 0.25;
  const escapeVec: [number, number] =
    maxEscapeIdx === 0 ? [0, -1] : maxEscapeIdx === 1 ? [0, 1] : maxEscapeIdx === 2 ? [1, 0] : [-1, 0];

  const leadX =
    playerX +
    vx * horizonSec +
    tx * 74 * orbitConfidence * (horizonSec / PREDICTION_HORIZON_SEC) +
    escapeVec[0] * 48 * Math.max(0, escapeConfidence - 0.25);
  const leadY =
    playerY +
    vy * horizonSec +
    ty * 74 * orbitConfidence * (horizonSec / PREDICTION_HORIZON_SEC) +
    escapeVec[1] * 48 * Math.max(0, escapeConfidence - 0.25);

  const x = clampRange(leadX, 40, LATENT_ARENA_W - 40);
  const y = clampRange(leadY, 40, LATENT_ARENA_H - 40);

  return {
    x,
    y,
    horizonSec,
    confidence: clampUnit(0.32 + orbitConfidence * 0.4 + Math.max(0, escapeConfidence - 0.25) * 0.45),
    biasLabel:
      orbitConfidence > 0.2
        ? tangentSign > 0
          ? 'ORBIT CW'
          : 'ORBIT CCW'
        : ESCAPE_QUADRANTS[maxEscapeIdx]!,
  };
}

export function evaluatePredictionFeint(
  predicted: { x: number; y: number },
  actual: { x: number; y: number },
  thresholdPx = 95,
): { mismatched: boolean; distancePx: number; label: 'WEIGHT MISMATCH' | null } {
  const distancePx = Math.hypot(actual.x - predicted.x, actual.y - predicted.y);
  const mismatched = distancePx >= thresholdPx;
  return {
    mismatched,
    distancePx,
    label: mismatched ? 'WEIGHT MISMATCH' : null,
  };
}

export interface MandalaBossState {
  hp: number;
  maxHp: number;
  bastionsRemaining: number;
  reweightThresholdHp: number;
  reweightTimerSec: number;
  zRollTargetDeg: number;
  apertureExposedSec: number;
  avoidedQuadrant: EmbeddingAxisId;
  fractureReady: boolean;
  resolved: boolean;
}

export function createMandalaBossState(
  maxHp: number,
  predictor: HabitPredictorState,
): MandalaBossState {
  return {
    hp: maxHp,
    maxHp,
    bastionsRemaining: BOSS_BASTION_COUNT,
    reweightThresholdHp: maxHp * (1 - BOSS_REWEIGHT_STEP_RATIO),
    reweightTimerSec: 0,
    zRollTargetDeg: 0,
    apertureExposedSec: 0,
    avoidedQuadrant: getMostAvoidedQuadrant(predictor),
    fractureReady: false,
    resolved: false,
  };
}

export interface MandalaBossStepEvents {
  reweighted: boolean;
  bastionShattered: boolean;
  enteredFractureThreshold: boolean;
}

export function applyMandalaBossDamage(
  boss: MandalaBossState,
  dmg: number,
  predictor: HabitPredictorState,
  feintMismatch = false,
): MandalaBossStepEvents {
  const events: MandalaBossStepEvents = {
    reweighted: false,
    bastionShattered: false,
    enteredFractureThreshold: false,
  };
  if (boss.resolved) return events;

  const mult = boss.apertureExposedSec > 0 ? 1.45 : 1.0;
  const floorHp = boss.maxHp * BOSS_FRACTURE_FINISH_HP_RATIO;
  boss.hp = Math.max(floorHp, boss.hp - Math.max(0, dmg) * mult);

  if (feintMismatch) {
    boss.apertureExposedSec = Math.max(boss.apertureExposedSec, 2.2);
    if (boss.bastionsRemaining > 0) {
      boss.bastionsRemaining -= 1;
      events.bastionShattered = true;
    }
  }

  // Re-Weighting every 25% HP lost
  if (boss.hp <= boss.reweightThresholdHp && boss.reweightThresholdHp > floorHp) {
    boss.reweightTimerSec = 1.1;
    boss.zRollTargetDeg = (boss.zRollTargetDeg + 45) % 360;
    boss.avoidedQuadrant = getMostAvoidedQuadrant(predictor);
    while (boss.reweightThresholdHp >= boss.hp && boss.reweightThresholdHp > floorHp) {
      boss.reweightThresholdHp = Math.max(
        floorHp,
        boss.reweightThresholdHp - boss.maxHp * BOSS_REWEIGHT_STEP_RATIO,
      );
    }
    events.reweighted = true;
  }

  if (boss.hp <= floorHp && !boss.fractureReady) {
    boss.fractureReady = true;
    events.enteredFractureThreshold = true;
  }

  return events;
}

export function stepMandalaBossTimers(boss: MandalaBossState, dt: number): void {
  boss.reweightTimerSec = Math.max(0, boss.reweightTimerSec - dt);
  boss.apertureExposedSec = Math.max(0, boss.apertureExposedSec - dt);
}

/**
 * Victory requires closing a final 5-node Star once the boss reaches the
 * `<= 8% HP` fracture threshold.
 */
export function resolveMandalaSentence(
  boss: MandalaBossState,
  closedPolygonKind: 'triangle' | 'quad' | 'star' | null,
): boolean {
  if (!boss.fractureReady || closedPolygonKind !== 'star') return false;
  boss.hp = 0;
  boss.resolved = true;
  return true;
}

export function buildRunHabitAxiom(predictor: HabitPredictorState): [string, string, string] {
  const orbitDiff = Math.abs(predictor.orbitCwWeight - predictor.orbitCcwWeight);
  const wordA =
    orbitDiff > 0.45
      ? 'ORBIT'
      : predictor.postParryCounts[POST_PARRY_ACTIONS.indexOf('brake')]! > 2.2
        ? 'ANCHOR'
        : 'VECTOR';

  const wordB =
    predictor.branchRideCount >= 3
      ? 'RARE-RIDE'
      : predictor.avgPerplexity >= 0.68
        ? 'NOVEL'
        : predictor.avgPerplexity < 0.35
          ? 'RIGID'
          : 'DRIFT';

  const bands: Array<[TemperatureBand, number]> = [
    ['crystal', predictor.tempBandCounts.crystal],
    ['flow', predictor.tempBandCounts.flow],
    ['fracture', predictor.tempBandCounts.fracture],
  ];
  bands.sort((a, b) => b[1] - a[1]);
  const topBand = bands[0]![0];
  const wordC = topBand === 'crystal' ? 'CRYSTAL' : topBand === 'flow' ? 'FLOW' : 'FRACTURE';

  return [wordA, wordB, wordC];
}
