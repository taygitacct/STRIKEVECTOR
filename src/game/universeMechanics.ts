import type { GameMode, ThemedUniverseId } from './types';

export type SignatureUniverseId = ThemedUniverseId;

export interface SignatureDashRule {
  cooldown: number;
  callout: string;
  radius?: number;
  damageMult?: number;
  bossDamageMult?: number;
  knockback?: number;
  stunSec?: number;
  energyGain?: number;
  shieldGain?: number;
  invulnSec?: number;
  slowMoSec?: number;
  /** Keeps 20% velocity on affected foes (e.g. Cyberpunk Quickhack EMP). */
  slowEnemies?: boolean;
  /** Hollow Knight Soul Focus heal-on-dash gate (>= 45 energy while hurt). */
  usesSoulFocus?: boolean;
}

export interface SignatureComboRule {
  interval: number;
  callout: string;
  radius: number;
  damageMult: number;
  knockback?: number;
  stunSec?: number;
  energyGain?: number;
  shieldGain?: number;
  invulnSec?: number;
  hitstopSec?: number;
  /** Uses JoJo combo-tier damage scaling. */
  scalesWithCombo?: boolean;
}

export interface SignatureKillRule {
  callout: string;
  energyGain?: number;
  bossEnergyGain?: number;
  shieldGain?: number;
  bruteShieldGain?: number;
  bossShieldGain?: number;
  healPct?: number;
  bossHealPct?: number;
  /** Only restores HP/Energy when player is below this HP ratio (e.g. 0.4 for Zenkai). */
  lowHpThreshold?: number;
  /** Uses Doom close-range & boss Glory Kill scaling. */
  usesGloryKill?: boolean;
  blastRadius?: number;
  blastDamageMult?: number;
}

export interface SignatureMechanicDef {
  id: SignatureUniverseId;
  badgeLabel: string;
  shortHint: string;
  accentHex: string;
  accentColor: number;
  glowColor: number;
  dash?: SignatureDashRule;
  combo?: SignatureComboRule;
  kill?: SignatureKillRule;
}

export const SIGNATURE_MECHANICS: Record<SignatureUniverseId, SignatureMechanicDef> = {
  // --- Pilot Batch (5) ---
  matrix: {
    id: 'matrix',
    badgeLabel: 'Bullet Time',
    shortHint: 'Dash triggers slow-mo focus',
    accentHex: '#22c55e',
    accentColor: 0x22c55e,
    glowColor: 0x4ade80,
    dash: {
      cooldown: 2.6,
      callout: 'BULLET TIME',
      slowMoSec: 0.65,
      energyGain: 15,
    },
  },
  jojo: {
    id: 'jojo',
    badgeLabel: 'Stand Barrage',
    shortHint: 'Every 5-hit combo unleashes ORA shockwave',
    accentHex: '#c084fc',
    accentColor: 0xc084fc,
    glowColor: 0xfacc15,
    combo: {
      interval: 5,
      callout: 'ORA! STAND BARRAGE',
      radius: 250,
      damageMult: 0.9,
      stunSec: 0.28,
      scalesWithCombo: true,
    },
  },
  hollow_knight: {
    id: 'hollow_knight',
    badgeLabel: 'Soul Focus',
    shortHint: 'Dash while hurt with 45+ Soul to heal',
    accentHex: '#e0f2fe',
    accentColor: 0xbae6fd,
    glowColor: 0xffffff,
    dash: {
      cooldown: 0,
      callout: 'SOUL FOCUS',
      usesSoulFocus: true,
    },
    kill: {
      callout: '',
      energyGain: 12,
      bossEnergyGain: 28,
    },
  },
  doom: {
    id: 'doom',
    badgeLabel: 'Glory Kill',
    shortHint: 'Kills restore HP & Armor (bonus close-range)',
    accentHex: '#ef4444',
    accentColor: 0xef4444,
    glowColor: 0xf97316,
    kill: {
      callout: 'GLORY',
      usesGloryKill: true,
    },
  },
  cyberpunk: {
    id: 'cyberpunk',
    badgeLabel: 'Quickhack EMP',
    shortHint: 'Dash breaches nearby foes & slows them',
    accentHex: '#06b6d4',
    accentColor: 0x22d3ee,
    glowColor: 0xf472b6,
    dash: {
      cooldown: 2.2,
      callout: 'QUICKHACK: EMP',
      radius: 320,
      damageMult: 1.05,
      bossDamageMult: 0.65,
      stunSec: 0.72,
      slowEnemies: true,
    },
  },

  // --- Remaining 14 Universes (Complete 19/19 Rollout) ---
  dragon_ball: {
    id: 'dragon_ball',
    badgeLabel: 'Zenkai Burst',
    shortHint: '7-hit Ki Surge; low-HP kills trigger Zenkai',
    accentHex: '#facc15',
    accentColor: 0xfacc15,
    glowColor: 0x38bdf8,
    combo: {
      interval: 7,
      callout: 'KI SURGE!',
      radius: 265,
      damageMult: 1.15,
      knockback: 340,
      stunSec: 0.3,
      energyGain: 22,
    },
    kill: {
      callout: 'ZENKAI BOOST!',
      lowHpThreshold: 0.4,
      healPct: 0.11,
      bossHealPct: 0.22,
      energyGain: 18,
      bossEnergyGain: 32,
    },
  },
  one_piece: {
    id: 'one_piece',
    badgeLabel: "Conqueror's Haki",
    shortHint: 'Every 6-hit combo stuns & knocks back foes',
    accentHex: '#ef4444',
    accentColor: 0xdc2626,
    glowColor: 0xfef08a,
    combo: {
      interval: 6,
      callout: "CONQUEROR'S HAKI!",
      radius: 295,
      damageMult: 0.85,
      knockback: 460,
      stunSec: 0.68,
      hitstopSec: 0.04,
    },
  },
  sega_genesis: {
    id: 'sega_genesis',
    badgeLabel: 'Spin Dash',
    shortHint: 'Dash blasts close foes & restores +12 Energy',
    accentHex: '#3b82f6',
    accentColor: 0x3b82f6,
    glowColor: 0xfacc15,
    dash: {
      cooldown: 1.6,
      callout: 'SPIN DASH!',
      radius: 210,
      damageMult: 0.82,
      bossDamageMult: 0.55,
      knockback: 300,
      stunSec: 0.28,
      energyGain: 12,
    },
  },
  homestar: {
    id: 'homestar',
    badgeLabel: 'Burninate!',
    shortHint: 'Every 4-hit combo sparks Trogdor flames',
    accentHex: '#f97316',
    accentColor: 0xf97316,
    glowColor: 0xfde047,
    combo: {
      interval: 4,
      callout: 'BURNINATE!',
      radius: 225,
      damageMult: 0.88,
      knockback: 260,
      stunSec: 0.24,
      energyGain: 8,
    },
  },
  playstation: {
    id: 'playstation',
    badgeLabel: 'Spartan Rage',
    shortHint: 'Kills restore Rage Shield & shock close foes',
    accentHex: '#38bdf8',
    accentColor: 0x2563eb,
    glowColor: 0xef4444,
    kill: {
      callout: 'SPARTAN RAGE',
      shieldGain: 10,
      bruteShieldGain: 22,
      bossShieldGain: 35,
      blastRadius: 170,
      blastDamageMult: 0.55,
    },
  },
  nintendo: {
    id: 'nintendo',
    badgeLabel: 'Star Power',
    shortHint: '8-hit combo grants shield, energy & Star wave',
    accentHex: '#fbbf24',
    accentColor: 0xfbbf24,
    glowColor: 0xfef08a,
    combo: {
      interval: 8,
      callout: 'STAR POWER!',
      radius: 260,
      damageMult: 1.0,
      knockback: 320,
      stunSec: 0.35,
      energyGain: 20,
      shieldGain: 14,
      invulnSec: 0.65,
    },
  },
  xbox: {
    id: 'xbox',
    badgeLabel: 'Overshield',
    shortHint: 'Dash recharges Spartan Overshield (+18)',
    accentHex: '#4ade80',
    accentColor: 0x22c55e,
    glowColor: 0xbef264,
    dash: {
      cooldown: 2.8,
      callout: 'OVERSHIELD +18',
      shieldGain: 18,
      energyGain: 8,
      invulnSec: 0.24,
    },
  },
  jujutsu_kaisen: {
    id: 'jujutsu_kaisen',
    badgeLabel: 'Black Flash',
    shortHint: '4-hit combo lands a critical cursed shockwave',
    accentHex: '#f43f5e',
    accentColor: 0xe11d48,
    glowColor: 0x1e1b4b,
    combo: {
      interval: 4,
      callout: 'BLACK FLASH!',
      radius: 245,
      damageMult: 1.4,
      knockback: 360,
      stunSec: 0.34,
      energyGain: 18,
      hitstopSec: 0.055,
    },
  },
  demon_slayer: {
    id: 'demon_slayer',
    badgeLabel: 'Total Concentration',
    shortHint: 'Dash releases a slicing Breathing wave',
    accentHex: '#2dd4bf',
    accentColor: 0x14b8a6,
    glowColor: 0xf97316,
    dash: {
      cooldown: 2.0,
      callout: 'BREATHING FORM!',
      radius: 240,
      damageMult: 0.95,
      bossDamageMult: 0.6,
      knockback: 220,
      stunSec: 0.32,
      energyGain: 12,
    },
  },
  chainsaw_man: {
    id: 'chainsaw_man',
    badgeLabel: 'Blood Rev',
    shortHint: 'Kills rev chainsaws: restore HP & Energy',
    accentHex: '#dc2626',
    accentColor: 0xef4444,
    glowColor: 0xfca5a5,
    kill: {
      callout: 'BLOOD REV',
      healPct: 0.07,
      bossHealPct: 0.18,
      energyGain: 14,
      bossEnergyGain: 28,
    },
  },
  hazbin_hotel: {
    id: 'hazbin_hotel',
    badgeLabel: 'Overlord Encore',
    shortHint: 'Kills erupt in crimson blasts & +16 Energy',
    accentHex: '#fb7185',
    accentColor: 0xf43f5e,
    glowColor: 0xfbbf24,
    kill: {
      callout: 'ENCORE!',
      energyGain: 16,
      bossEnergyGain: 32,
      blastRadius: 215,
      blastDamageMult: 0.72,
    },
  },
  hades: {
    id: 'hades',
    badgeLabel: 'Athena Deflect',
    shortHint: 'Dash grants brief deflect i-frames & pulse',
    accentHex: '#f59e0b',
    accentColor: 0xf59e0b,
    glowColor: 0xfde047,
    dash: {
      cooldown: 2.4,
      callout: 'DEFLECT!',
      radius: 190,
      damageMult: 0.78,
      bossDamageMult: 0.5,
      knockback: 280,
      stunSec: 0.3,
      invulnSec: 0.42,
    },
    kill: {
      callout: '',
      energyGain: 10,
      bossEnergyGain: 22,
    },
  },
  bleach: {
    id: 'bleach',
    badgeLabel: 'Flash Step',
    shortHint: 'Shunpo dash grants i-frames & Reiatsu slash',
    accentHex: '#a78bfa',
    accentColor: 0x8b5cf6,
    glowColor: 0x38bdf8,
    dash: {
      cooldown: 2.0,
      callout: 'SHUNPO!',
      radius: 230,
      damageMult: 0.88,
      bossDamageMult: 0.58,
      stunSec: 0.28,
      energyGain: 14,
      invulnSec: 0.38,
    },
  },
  arcane: {
    id: 'arcane',
    badgeLabel: 'Hextech Surge',
    shortHint: '5-hit combo triggers an unstable arc burst',
    accentHex: '#38bdf8',
    accentColor: 0x0ea5e9,
    glowColor: 0xf59e0b,
    combo: {
      interval: 5,
      callout: 'HEXTECH SURGE!',
      radius: 260,
      damageMult: 1.08,
      knockback: 260,
      stunSec: 0.34,
      energyGain: 16,
    },
  },
};

export function getSignatureMechanic(mode: GameMode): SignatureMechanicDef | null {
  if (mode in SIGNATURE_MECHANICS) {
    return SIGNATURE_MECHANICS[mode as SignatureUniverseId];
  }
  return null;
}

/** Doom Glory Kill restore amounts on enemy kill. */
export function computeDoomGloryHeal(
  maxHp: number,
  isBoss: boolean,
  isCloseRange: boolean,
): { hp: number; shield: number } {
  const safeMax = Math.max(20, maxHp);
  const pct = isBoss ? 0.25 : isCloseRange ? 0.14 : 0.08;
  return {
    hp: Math.max(4, Math.round(safeMax * pct)),
    shield: isBoss ? 40 : isCloseRange ? 22 : 12,
  };
}

/** Hollow Knight Soul Focus heal on dash when holding >= 45 energy while missing HP. */
export function computeHollowSoulHeal(
  hp: number,
  maxHp: number,
  energy: number,
): { canHeal: boolean; healAmount: number; energyCost: number } {
  const energyCost = 45;
  if (energy < energyCost || hp >= maxHp * 0.96 || hp <= 0) {
    return { canHeal: false, healAmount: 0, energyCost: 0 };
  }
  return {
    canHeal: true,
    healAmount: Math.max(8, Math.round(maxHp * 0.18)),
    energyCost,
  };
}

/** Cyberpunk Quickhack EMP shock damage on dash near enemies. */
export function computeCyberpunkEmpDamage(baseDamage: number, isBoss: boolean): number {
  const safeBase = Math.max(10, baseDamage);
  return Math.max(8, Math.round(safeBase * (isBoss ? 0.65 : 1.05)));
}

/** JoJo Stand Barrage radial damage on every 5th consecutive combo hit. */
export function computeStandBarrageDamage(baseDamage: number, combo: number): number {
  const safeBase = Math.max(10, baseDamage);
  const scale = Math.min(2.2, 0.9 + Math.floor(combo / 15) * 0.25);
  return Math.max(10, Math.round(safeBase * scale));
}

/** Generic signature shockwave damage helper for all 19 themed universes. */
export function computeSignatureWaveDamage(
  baseDamage: number,
  damageMult: number,
  isBoss = false,
  bossMult?: number,
): number {
  const safeBase = Math.max(10, baseDamage);
  const mult = isBoss && bossMult !== undefined ? bossMult : damageMult;
  return Math.max(6, Math.round(safeBase * Math.max(0.1, mult)));
}

/** Safe heal helper scaled to player maxHP for kill-triggered restores. */
export function computeKillHealAmount(
  maxHp: number,
  healPct: number,
  bossHealPct: number | undefined,
  isBoss: boolean,
): number {
  const safeMax = Math.max(20, maxHp);
  const pct = isBoss ? (bossHealPct ?? healPct * 2) : healPct;
  return Math.max(3, Math.round(safeMax * Math.max(0, pct)));
}

/** Computes Overshield / Rage Shield cap safely so shields stack without exploding. */
export function computeSignatureShieldGain(
  currentShield: number,
  maxShield: number,
  gain: number,
): number {
  const safeGain = Math.max(0, Math.round(gain));
  const cap = Math.max(maxShield, 48, safeGain * 2);
  return Math.min(cap, Math.max(0, currentShield) + safeGain);
}
