export interface TransformTierSpec {
  tier: number; // 1..10 (Mode 1 = Base, Modes 2..10 = Ascending DBZ-style forms)
  roman: string;
  name: string;
  subtitle: string;
  powerThreshold: number;
  hairStyle:
    | 'none'
    | 'spark_tuft'
    | 'kaioken_swept'
    | 'ssj_spikes'
    | 'ssj2_tall'
    | 'ssj3_mane'
    | 'mystic_crown'
    | 'god_radiance'
    | 'ultra_silver'
    | 'omni_ascendant';
  auraIntensity: number; // 0..1.5
  lightningCount: number;
  orbitOrbs: number;
  shiftAuraColors: boolean;
  shiftSpeed: number;
  whiteTipHighlight: boolean;
  haloWings: boolean;
}

export const PLAYER_TRANSFORMATION_MODES: TransformTierSpec[] = [
  {
    tier: 1,
    roman: 'I',
    name: 'Base Vector',
    subtitle: 'Unleashed Form',
    powerThreshold: 0,
    hairStyle: 'none',
    auraIntensity: 0,
    lightningCount: 0,
    orbitOrbs: 0,
    shiftAuraColors: false,
    shiftSpeed: 0,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 2,
    roman: 'II',
    name: 'Latent Spark',
    subtitle: 'First Awakening',
    powerThreshold: 3,
    hairStyle: 'spark_tuft',
    auraIntensity: 0.28,
    lightningCount: 0,
    orbitOrbs: 0,
    shiftAuraColors: false,
    shiftSpeed: 0,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 3,
    roman: 'III',
    name: 'Kaioken Surge',
    subtitle: 'Rising Ki Flame',
    powerThreshold: 6,
    hairStyle: 'kaioken_swept',
    auraIntensity: 0.45,
    lightningCount: 0,
    orbitOrbs: 0,
    shiftAuraColors: false,
    shiftSpeed: 0,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 4,
    roman: 'IV',
    name: 'Super Vector I',
    subtitle: 'Spiked Ki Crown',
    powerThreshold: 10,
    hairStyle: 'ssj_spikes',
    auraIntensity: 0.62,
    lightningCount: 1,
    orbitOrbs: 0,
    shiftAuraColors: false,
    shiftSpeed: 0,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 5,
    roman: 'V',
    name: 'Super Vector II',
    subtitle: 'Bio-Electric Overload',
    powerThreshold: 15,
    hairStyle: 'ssj2_tall',
    auraIntensity: 0.78,
    lightningCount: 3,
    orbitOrbs: 0,
    shiftAuraColors: false,
    shiftSpeed: 0,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 6,
    roman: 'VI',
    name: 'Super Vector III',
    subtitle: 'Flowing Titan Mane',
    powerThreshold: 21,
    hairStyle: 'ssj3_mane',
    auraIntensity: 0.94,
    lightningCount: 4,
    orbitOrbs: 2,
    shiftAuraColors: false,
    shiftSpeed: 0,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 7,
    roman: 'VII',
    name: 'Vector Mystic',
    subtitle: 'Condensed Plasma Halo',
    powerThreshold: 28,
    hairStyle: 'mystic_crown',
    auraIntensity: 1.05,
    lightningCount: 4,
    orbitOrbs: 4,
    shiftAuraColors: true,
    shiftSpeed: 0.08,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 8,
    roman: 'VIII',
    name: 'Prism God',
    subtitle: 'Chromatic Flame Shift',
    powerThreshold: 36,
    hairStyle: 'god_radiance',
    auraIntensity: 1.18,
    lightningCount: 5,
    orbitOrbs: 5,
    shiftAuraColors: true,
    shiftSpeed: 0.18,
    whiteTipHighlight: false,
    haloWings: false,
  },
  {
    tier: 9,
    roman: 'IX',
    name: 'Ultra Instinct',
    subtitle: 'Silver Reflex Edge',
    powerThreshold: 45,
    hairStyle: 'ultra_silver',
    auraIntensity: 1.32,
    lightningCount: 6,
    orbitOrbs: 6,
    shiftAuraColors: true,
    shiftSpeed: 0.28,
    whiteTipHighlight: true,
    haloWings: false,
  },
  {
    tier: 10,
    roman: 'X',
    name: 'Omni Ascendant',
    subtitle: 'Transcendent Spectral Form',
    powerThreshold: 56,
    hairStyle: 'omni_ascendant',
    auraIntensity: 1.5,
    lightningCount: 8,
    orbitOrbs: 8,
    shiftAuraColors: true,
    shiftSpeed: 0.42,
    whiteTipHighlight: true,
    haloWings: true,
  },
];

export function getTransformSpecByTier(tier: number): TransformTierSpec {
  const clamped = Math.max(1, Math.min(10, Math.round(tier)));
  return PLAYER_TRANSFORMATION_MODES[clamped - 1] ?? PLAYER_TRANSFORMATION_MODES[0];
}

export function computePlayerPowerScore(params: {
  runLevel: number;
  waveOrStage: number;
  kills: number;
  perkCount: number;
  damageStat: number;
  maxHpStat: number;
  critChance: number;
}): number {
  const levelContrib = Math.max(0, params.runLevel - 1) * 2.2;
  const stageContrib = Math.max(0, params.waveOrStage - 1) * 1.15;
  const killContrib = Math.floor(params.kills / 12) * 0.85;
  const perkContrib = params.perkCount * 1.1;
  const statContrib =
    Math.max(0, params.damageStat - 18) * 0.22 +
    Math.max(0, params.maxHpStat - 100) * 0.04 +
    Math.max(0, params.critChance - 0.12) * 24;
  return levelContrib + stageContrib + killContrib + perkContrib + statContrib;
}

export function resolveTransformTierFromPower(powerScore: number): TransformTierSpec {
  let active = PLAYER_TRANSFORMATION_MODES[0];
  for (const spec of PLAYER_TRANSFORMATION_MODES) {
    if (powerScore >= spec.powerThreshold) {
      active = spec;
    }
  }
  return active;
}
