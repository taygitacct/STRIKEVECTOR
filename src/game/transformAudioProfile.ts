export type TransformAudioFamily =
  | 'latent'
  | 'kaioken'
  | 'super_saiyan'
  | 'god'
  | 'ultra_instinct'
  | 'omni';

export interface TransformAudioProfile {
  tier: number;
  family: TransformAudioFamily;
  label: string;
  /** Seconds from power-up start until the explosive aura shatter/ignition peak */
  ignitionSec: number;
  /** Total duration of the aura tail in seconds */
  totalDurationSec: number;
  /** Helicopter/flame aura tremolo modulation rate (Hz) */
  auraFlutterHz: number;
  /** Sub-bass drop start -> end frequencies (Hz) */
  subStartHz: number;
  subEndHz: number;
  /** Primary aura noise bandpass sweep (Hz) */
  noiseStartHz: number;
  noisePeakHz: number;
  noiseTailHz: number;
  /** Dual-oscillator rising ki sweep frequencies (Hz) */
  kiStartHz: number;
  kiPeakHz: number;
  /** Number of stereo bio-electric lightning zaps after ignition */
  lightningBursts: number;
  /** Harmonic chord notes played across the stereo hall on ignition */
  chordHz: number[];
  /** Crystalline bell shimmer tones (Ultra Instinct / God / Omni) */
  bellHz: number[];
  /** High-pitched jet-scream whistle used by Kaioken */
  screamHz: [number, number] | null;
  /** Overall intensity multiplier (0.6..1.25) */
  intensity: number;
}

/**
 * Maps each of STRIKEVECTOR's 10 DBZ-style transformation tiers onto an
 * anime-inspired synthesis profile (fluttering aura roar, explosive ignition,
 * bio-electric crackles, Kaioken jet whistle, Ultra Instinct crystal chime).
 */
export function getTransformAudioProfile(rawTier: number): TransformAudioProfile {
  const tier = Math.max(1, Math.min(10, Math.round(rawTier)));

  if (tier <= 2) {
    return {
      tier,
      family: 'latent',
      label: 'Latent Ki Spark',
      ignitionSec: 0.24,
      totalDurationSec: 1.15,
      auraFlutterHz: 15,
      subStartHz: 105,
      subEndHz: 44,
      noiseStartHz: 260,
      noisePeakHz: 2100,
      noiseTailHz: 640,
      kiStartHz: 120,
      kiPeakHz: 420,
      lightningBursts: 0,
      chordHz: [293.66, 440, 587.33],
      bellHz: [],
      screamHz: null,
      intensity: 0.65,
    };
  }

  if (tier === 3) {
    return {
      tier,
      family: 'kaioken',
      label: 'Kaioken Surge',
      ignitionSec: 0.3,
      totalDurationSec: 1.45,
      auraFlutterHz: 22,
      subStartHz: 132,
      subEndHz: 38,
      noiseStartHz: 320,
      noisePeakHz: 3800,
      noiseTailHz: 920,
      kiStartHz: 165,
      kiPeakHz: 680,
      lightningBursts: 1,
      chordHz: [220, 329.63, 440, 659.25],
      bellHz: [],
      screamHz: [620, 1520],
      intensity: 0.85,
    };
  }

  if (tier === 4) {
    // Super Saiyan 1 — iconic fluttering roar + golden ignition boom
    return {
      tier,
      family: 'super_saiyan',
      label: 'Super Saiyan I',
      ignitionSec: 0.38,
      totalDurationSec: 1.85,
      auraFlutterHz: 20,
      subStartHz: 145,
      subEndHz: 35,
      noiseStartHz: 280,
      noisePeakHz: 5200,
      noiseTailHz: 1050,
      kiStartHz: 130,
      kiPeakHz: 740,
      lightningBursts: 2,
      chordHz: [220, 329.63, 440, 659.25, 880],
      bellHz: [880],
      screamHz: null,
      intensity: 0.96,
    };
  }

  if (tier === 5) {
    // Super Saiyan 2 — sharper rise + crackling bio-electric lightning arcs
    return {
      tier,
      family: 'super_saiyan',
      label: 'Super Saiyan II',
      ignitionSec: 0.42,
      totalDurationSec: 2.05,
      auraFlutterHz: 25,
      subStartHz: 158,
      subEndHz: 32,
      noiseStartHz: 310,
      noisePeakHz: 6100,
      noiseTailHz: 1180,
      kiStartHz: 145,
      kiPeakHz: 880,
      lightningBursts: 5,
      chordHz: [246.94, 369.99, 493.88, 739.99, 987.77],
      bellHz: [987.77],
      screamHz: null,
      intensity: 1.04,
    };
  }

  if (tier === 6) {
    // Super Saiyan 3 — prolonged turbine roar, thunderous low end, relentless arcs
    return {
      tier,
      family: 'super_saiyan',
      label: 'Super Saiyan III',
      ignitionSec: 0.52,
      totalDurationSec: 2.4,
      auraFlutterHz: 28,
      subStartHz: 170,
      subEndHz: 28,
      noiseStartHz: 240,
      noisePeakHz: 6800,
      noiseTailHz: 1280,
      kiStartHz: 118,
      kiPeakHz: 990,
      lightningBursts: 8,
      chordHz: [146.83, 220, 293.66, 440, 587.33, 880],
      bellHz: [1174.66],
      screamHz: [420, 1180],
      intensity: 1.14,
    };
  }

  if (tier === 7 || tier === 8) {
    // Mystic / Super Saiyan God & Blue — divine crystalline hush + electric halo
    const isPrism = tier === 8;
    return {
      tier,
      family: 'god',
      label: isPrism ? 'Prism God' : 'Vector Mystic',
      ignitionSec: 0.46,
      totalDurationSec: 2.35,
      auraFlutterHz: isPrism ? 24 : 18,
      subStartHz: 138,
      subEndHz: 30,
      noiseStartHz: 340,
      noisePeakHz: isPrism ? 6200 : 4900,
      noiseTailHz: 1450,
      kiStartHz: 196,
      kiPeakHz: isPrism ? 1046.5 : 880,
      lightningBursts: isPrism ? 6 : 4,
      chordHz: isPrism
        ? [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
        : [293.66, 440.0, 587.33, 739.99, 880.0],
      bellHz: isPrism ? [1046.5, 1567.98, 2093.0] : [880, 1318.5],
      screamHz: null,
      intensity: isPrism ? 1.15 : 1.06,
    };
  }

  if (tier === 9) {
    // Ultra Instinct — iconic glassy void chime + rushing silver aura + deep pulse
    return {
      tier,
      family: 'ultra_instinct',
      label: 'Ultra Instinct',
      ignitionSec: 0.48,
      totalDurationSec: 2.55,
      auraFlutterHz: 16,
      subStartHz: 150,
      subEndHz: 26,
      noiseStartHz: 420,
      noisePeakHz: 7200,
      noiseTailHz: 1900,
      kiStartHz: 261.63,
      kiPeakHz: 1174.66,
      lightningBursts: 6,
      chordHz: [261.63, 392.0, 523.25, 783.99, 1046.5],
      bellHz: [1046.5, 1567.98, 2093.0, 2637.02],
      screamHz: null,
      intensity: 1.2,
    };
  }

  // Tier 10: Omni Ascendant — full cosmic convergence
  return {
    tier: 10,
    family: 'omni',
    label: 'Omni Ascendant',
    ignitionSec: 0.54,
    totalDurationSec: 2.75,
    auraFlutterHz: 29,
    subStartHz: 180,
    subEndHz: 24,
    noiseStartHz: 240,
    noisePeakHz: 7600,
    noiseTailHz: 1650,
    kiStartHz: 146.83,
    kiPeakHz: 1318.5,
    lightningBursts: 9,
    chordHz: [196, 293.66, 392, 587.33, 783.99, 1174.66, 1567.98],
    bellHz: [1174.66, 1760, 2349.32, 3135.96],
    screamHz: [520, 1480],
    intensity: 1.25,
  };
}
