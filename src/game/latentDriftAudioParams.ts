/**
 * Pure audio synthesis parameter curves for LATENT DRIFT v2.0 Phase D
 * (Cathedral Audio Synthesis, docs/MODE_SPEC_RESONANCE_ARCHIVE.md §8.7).
 *
 * Intentionally free of Web Audio / DOM globals so every quadrant timbre,
 * Origin Aperture swell, Mode Collapse detune, and chord voicing is unit-testable.
 */

export interface CathedralDroneInput {
  wCrystal: number;
  wGravity: number;
  wMirror: number;
  wVoid: number;
  originAperture: number;
  modeCollapse: boolean;
  movement: 1 | 2 | 3 | 4;
  paused: boolean;
}

export interface CathedralDroneTargets {
  gain: number;
  cutoffHz: number;
  qValue: number;
  rootFreqHz: number;
  fifthGain: number;
  padDetuneCents: number;
  subDetuneCents: number;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

const MOVEMENT_ROOT_HZ: Record<1 | 2 | 3 | 4, number> = {
  1: 65.41, // C2 — calm Outer Nave
  2: 73.42, // D2 — rising Cloister
  3: 87.31, // F2 — luminous Filigree Vaults
  4: 65.41, // C2 — deep Infinite Manifold Cathedral resolution
};

/**
 * Computes target parameters for the continuous dual-oscillator manifold drone:
 *  - Glassy bright cutoff in Crystal
 *  - Warm deep sub-bass in Gravity
 *  - Shimmering chorus detune in Mirror
 *  - Airy muted cutoff in Void
 *  - Low-pass opens wide inside the Origin Aperture
 *  - Flattens downward & clamps narrowly under Mode Collapse
 */
export function computeCathedralDroneTargets(
  input: CathedralDroneInput,
): CathedralDroneTargets {
  if (input.paused) {
    return {
      gain: 0,
      cutoffHz: 280,
      qValue: 0.7,
      rootFreqHz: MOVEMENT_ROOT_HZ[input.movement],
      fifthGain: 0,
      padDetuneCents: 0,
      subDetuneCents: 0,
    };
  }

  const wc = clamp01(input.wCrystal);
  const wg = clamp01(input.wGravity);
  const wm = clamp01(input.wMirror);
  const wv = clamp01(input.wVoid);
  const wSum = wc + wg + wm + wv || 1;
  const nc = wc / wSum;
  const ng = wg / wSum;
  const nm = wm / wSum;
  const nv = wv / wSum;
  const aperture = clamp01(input.originAperture);

  // Per-quadrant cutoff timbre
  const baseCutoff = nc * 980 + ng * 340 + nm * 780 + nv * 460;
  const ascentLift = (input.movement - 1) * 95;
  const rawCutoff = baseCutoff + aperture * 460 + ascentLift;

  // Per-quadrant stereo-like chorus spread
  const chorusSpread = nc * 2 + ng * 4 + nm * 12 + nv * 6;

  // Subtle level lift as the cathedral unfolds (respectful bed beneath OST)
  const baseGain = 0.022 + (input.movement - 1) * 0.006 + aperture * 0.012;
  const fifthGain = input.modeCollapse ? 0.04 : 0.14 + aperture * 0.16 + (input.movement - 1) * 0.04;

  if (input.modeCollapse) {
    return {
      gain: Math.min(0.028, baseGain * 0.8),
      cutoffHz: Math.min(260, rawCutoff),
      qValue: 2.1,
      rootFreqHz: MOVEMENT_ROOT_HZ[input.movement],
      fifthGain,
      padDetuneCents: -28,
      subDetuneCents: -14,
    };
  }

  return {
    gain: Math.min(0.052, baseGain),
    cutoffHz: Math.max(220, Math.min(1850, rawCutoff)),
    qValue: 0.75 + aperture * 0.65,
    rootFreqHz: MOVEMENT_ROOT_HZ[input.movement],
    fifthGain: Math.min(0.42, fifthGain),
    padDetuneCents: chorusSpread,
    subDetuneCents: -chorusSpread * 0.35,
  };
}

/** Crystalline Lydian Maj9 chime frequencies shifted lightly by Temperature. */
export function buildPerplexityCritVoicing(temperature: number): number[] {
  const t = Math.max(0, Math.min(1.5, temperature));
  const mult = t > 0.85 ? 1.122 : t <= 0.35 ? 1.0 : 1.059; // C -> C# -> D shimmer lift
  return [261.63, 329.63, 369.99, 493.88, 587.33, 783.99].map((f) => f * mult);
}

/** Plucked harmonic string leaping up an ascending fifth (or major-6th + fifth on rare). */
export function buildBranchOverrideIntervals(rare = false): {
  baseHz: number;
  targetHz: number;
  overtoneHz: number;
} {
  const baseHz = 329.63; // E4
  return {
    baseHz,
    targetHz: rare ? 554.37 : 493.88, // C#5 or B4 (fifth)
    overtoneHz: rare ? 739.99 : 659.25, // F#5 or E5
  };
}

/** Glass-fracture cathedral resonance chord triggered on boss WEIGHT MISMATCH feints. */
export function buildBossFeintChord(): number[] {
  return [220.0, 311.13, 466.16, 659.25, 932.33]; // Suspended glass tritone cluster
}
