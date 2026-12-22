/**
 * Pure palette, geometry, and accessibility helpers for the LATENT DRIFT
 * Canvas 2D arena renderer.
 *
 * Intentionally free of DOM, React, and Pixi imports so visual contracts
 * (temperature transitions, reducedFlashing clamping, starfield seeding,
 * and boss volley telegraph geometry) are directly unit-testable in Node.
 */

import { hashSeedCode, createSeededRng } from '../game/seededChallenges.ts';
import type {
  LatentDriftState,
  TemperatureBand,
  UnfinishedBossState,
} from '../game/latentDriftLogic.ts';

export type TemperatureShapeMotif = 'crystal_diamond' | 'flow_arc' | 'fracture_chevron';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ObservatoryPalette {
  band: TemperatureBand;
  motif: TemperatureShapeMotif;
  skyTop: string;
  skyBottom: string;
  horizonGlow: string;
  gridColor: string;
  stringColor: string;
  accentHex: string;
  secondaryHex: string;
  floorFill: string;
  floorTrim: string;
  platformFill: string;
  platformTrim: string;
  stringVibrationAmp: number;
  stringVibrationSpeed: number;
  ambientGlowAlpha: number;
  shakeScale: number;
  flashScale: number;
}

export interface StarMote {
  nx: number;
  ny: number;
  radius: number;
  twinklePhase: number;
  twinkleSpeed: number;
  alpha: number;
  tintMix: number;
}

const CRYSTAL_SKY_TOP: RgbColor = { r: 6, g: 12, b: 24 };
const CRYSTAL_SKY_BOT: RgbColor = { r: 10, g: 24, b: 42 };
const CRYSTAL_HORIZON: RgbColor = { r: 103, g: 232, b: 249 };
const CRYSTAL_ACCENT: RgbColor = { r: 103, g: 232, b: 249 };
const CRYSTAL_SECOND: RgbColor = { r: 226, g: 232, b: 240 };

const FLOW_SKY_TOP: RgbColor = { r: 7, g: 10, b: 24 };
const FLOW_SKY_BOT: RgbColor = { r: 15, g: 23, b: 50 };
const FLOW_HORIZON: RgbColor = { r: 56, g: 189, b: 248 };
const FLOW_ACCENT: RgbColor = { r: 56, g: 189, b: 248 };
const FLOW_SECOND: RgbColor = { r: 251, g: 191, b: 36 };

const FRACTURE_SKY_TOP: RgbColor = { r: 19, g: 8, b: 36 };
const FRACTURE_SKY_BOT: RgbColor = { r: 52, g: 12, b: 84 };
const FRACTURE_HORIZON: RgbColor = { r: 244, g: 114, b: 182 };
const FRACTURE_ACCENT: RgbColor = { r: 244, g: 114, b: 182 };
const FRACTURE_SECOND: RgbColor = { r: 250, g: 204, b: 21 };

const REDUCED_SKY_TOP: RgbColor = { r: 7, g: 10, b: 20 };
const REDUCED_SKY_BOT: RgbColor = { r: 13, g: 20, b: 38 };

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function lerpRgb(a: RgbColor, b: RgbColor, t: number): RgbColor {
  const k = clamp01(t);
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  };
}

export function rgbToHex(c: RgbColor): string {
  const r = Math.max(0, Math.min(255, Math.round(c.r)));
  const g = Math.max(0, Math.min(255, Math.round(c.g)));
  const b = Math.max(0, Math.min(255, Math.round(c.b)));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function rgbToRgba(c: RgbColor, alpha: number): string {
  const a = clamp01(alpha);
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${a.toFixed(3)})`;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  } else if (clean.length === 6) {
    const num = parseInt(clean, 16);
    if (Number.isFinite(num)) {
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }
  }
  return { r: 129, g: 140, b: 248 };
}

export function getTemperatureShapeMotif(band: TemperatureBand): TemperatureShapeMotif {
  if (band === 'crystal') return 'crystal_diamond';
  if (band === 'flow') return 'flow_arc';
  return 'fracture_chevron';
}

/**
 * Smoothly blends observatory colors and motion budgets across Temperature `0.0 -> 1.5`.
 * Under `reducedFlashing`, background drift is clamped to calm linear slate-indigo tints
 * while preserving distinct shape motifs and legible accents.
 */
export function sampleObservatoryPalette(
  temperature: number,
  reducedFlashing = false,
): ObservatoryPalette {
  const t = Math.max(0, Math.min(1.5, Number.isFinite(temperature) ? temperature : 0.55));
  const band: TemperatureBand = t <= 0.35 ? 'crystal' : t <= 0.85 ? 'flow' : 'fracture';

  let skyTopRgb: RgbColor;
  let skyBotRgb: RgbColor;
  let horizonRgb: RgbColor;
  let accentRgb: RgbColor;
  let secondRgb: RgbColor;

  if (t <= 0.6) {
    const k = clamp01((t - 0.15) / 0.45);
    skyTopRgb = lerpRgb(CRYSTAL_SKY_TOP, FLOW_SKY_TOP, k);
    skyBotRgb = lerpRgb(CRYSTAL_SKY_BOT, FLOW_SKY_BOT, k);
    horizonRgb = lerpRgb(CRYSTAL_HORIZON, FLOW_HORIZON, k);
    accentRgb = lerpRgb(CRYSTAL_ACCENT, FLOW_ACCENT, k);
    secondRgb = lerpRgb(CRYSTAL_SECOND, FLOW_SECOND, k);
  } else {
    const k = clamp01((t - 0.6) / 0.72);
    skyTopRgb = lerpRgb(FLOW_SKY_TOP, FRACTURE_SKY_TOP, k);
    skyBotRgb = lerpRgb(FLOW_SKY_BOT, FRACTURE_SKY_BOT, k);
    horizonRgb = lerpRgb(FLOW_HORIZON, FRACTURE_HORIZON, k);
    accentRgb = lerpRgb(FLOW_ACCENT, FRACTURE_ACCENT, k);
    secondRgb = lerpRgb(FLOW_SECOND, FRACTURE_SECOND, k);
  }

  if (reducedFlashing) {
    skyTopRgb = lerpRgb(REDUCED_SKY_TOP, skyTopRgb, 0.25);
    skyBotRgb = lerpRgb(REDUCED_SKY_BOT, skyBotRgb, 0.3);
    horizonRgb = lerpRgb(FLOW_HORIZON, horizonRgb, 0.45);
  }

  const floorRgb = lerpRgb(skyTopRgb, { r: 18, g: 24, b: 46 }, 0.65);
  const platRgb = lerpRgb(skyBotRgb, accentRgb, 0.12);

  return {
    band,
    motif: getTemperatureShapeMotif(band),
    skyTop: rgbToHex(skyTopRgb),
    skyBottom: rgbToHex(skyBotRgb),
    horizonGlow: rgbToRgba(horizonRgb, reducedFlashing ? 0.12 : band === 'fracture' ? 0.26 : 0.18),
    gridColor: rgbToRgba(secondRgb, band === 'crystal' ? 0.08 : 0.055),
    stringColor: rgbToRgba(accentRgb, reducedFlashing ? 0.14 : band === 'fracture' ? 0.28 : 0.2),
    accentHex: rgbToHex(accentRgb),
    secondaryHex: rgbToHex(secondRgb),
    floorFill: rgbToHex(floorRgb),
    floorTrim: rgbToRgba(accentRgb, reducedFlashing ? 0.48 : 0.75),
    platformFill: rgbToRgba(platRgb, 0.76),
    platformTrim: rgbToRgba(accentRgb, 0.85),
    stringVibrationAmp: reducedFlashing ? 0 : band === 'crystal' ? 0.6 : band === 'flow' ? 2.4 : 6.2,
    stringVibrationSpeed: reducedFlashing ? 0 : band === 'crystal' ? 0.9 : band === 'flow' ? 2.1 : 4.8,
    ambientGlowAlpha: reducedFlashing ? 0.14 : 0.32,
    shakeScale: reducedFlashing ? 0 : 1,
    flashScale: reducedFlashing ? 0.35 : 1,
  };
}

/** Deterministic starfield tied to the run's Axiom seed code. */
export function buildSeededStarPositions(seedCode: string, count = 58): StarMote[] {
  const rng = createSeededRng((hashSeedCode(seedCode) ^ 0x51a7c3d5) >>> 0);
  const out: StarMote[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      nx: rng(),
      ny: rng() * 0.82,
      radius: 0.7 + rng() * 1.85,
      twinklePhase: rng() * Math.PI * 2,
      twinkleSpeed: 0.7 + rng() * 1.8,
      alpha: 0.22 + rng() * 0.56,
      tintMix: rng(),
    });
  }
  return out;
}

/** Matches `stepLatentDrift` boss volley fan math so telegraph lines are exact. */
export function computeBossTelegraphAngles(
  boss: Pick<UnfinishedBossState, 'x' | 'y' | 'avoidedBand' | 'phase'>,
  playerX: number,
  playerY: number,
): number[] {
  const avoidedIsHot = boss.avoidedBand === 'fracture';
  const shots = avoidedIsHot ? (boss.phase === 2 ? 7 : 5) : boss.phase === 2 ? 6 : 4;
  const spread = avoidedIsHot ? 0.24 : 0.16;
  const center = Math.atan2(playerY - 30 - (boss.y - 60), playerX - boss.x);
  const angles: number[] = [];
  for (let s = 0; s < shots; s++) {
    angles.push(center + (s - (shots - 1) * 0.5) * spread);
  }
  return angles;
}

export function getTemperatureBandColor(band: TemperatureBand): string {
  if (band === 'crystal') return '#67e8f9';
  if (band === 'flow') return '#38bdf8';
  return '#f472b6';
}

export function computeRenderShakeOffset(
  state: Pick<LatentDriftState, 'shake' | 'elapsedSec'>,
  reducedFlashing: boolean,
): { ox: number; oy: number } {
  if (reducedFlashing || state.shake <= 0.15) {
    return { ox: 0, oy: 0 };
  }
  const amp = Math.min(12, state.shake);
  const phase = state.elapsedSec * 67.3;
  return {
    ox: Math.sin(phase) * amp,
    oy: Math.cos(phase * 1.37) * amp * 0.72,
  };
}
