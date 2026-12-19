import type { GameMode } from './types';

export type SignatureUniverseId =
  | 'matrix'
  | 'jojo'
  | 'hollow_knight'
  | 'doom'
  | 'cyberpunk';

export interface SignatureMechanicDef {
  id: SignatureUniverseId;
  badgeLabel: string;
  shortHint: string;
  accentHex: string;
  accentColor: number;
  glowColor: number;
}

export const SIGNATURE_MECHANICS: Record<SignatureUniverseId, SignatureMechanicDef> = {
  matrix: {
    id: 'matrix',
    badgeLabel: 'Bullet Time',
    shortHint: 'Dash triggers slow-mo focus',
    accentHex: '#22c55e',
    accentColor: 0x22c55e,
    glowColor: 0x4ade80,
  },
  jojo: {
    id: 'jojo',
    badgeLabel: 'Stand Barrage',
    shortHint: 'Every 5-hit combo unleashes ORA shockwave',
    accentHex: '#c084fc',
    accentColor: 0xc084fc,
    glowColor: 0xfacc15,
  },
  hollow_knight: {
    id: 'hollow_knight',
    badgeLabel: 'Soul Focus',
    shortHint: 'Dash while hurt with 45+ Soul to heal',
    accentHex: '#e0f2fe',
    accentColor: 0xbae6fd,
    glowColor: 0xffffff,
  },
  doom: {
    id: 'doom',
    badgeLabel: 'Glory Kill',
    shortHint: 'Kills restore HP & Armor (bonus close-range)',
    accentHex: '#ef4444',
    accentColor: 0xef4444,
    glowColor: 0xf97316,
  },
  cyberpunk: {
    id: 'cyberpunk',
    badgeLabel: 'Quickhack EMP',
    shortHint: 'Dash breaches nearby foes & slows them',
    accentHex: '#06b6d4',
    accentColor: 0x22d3ee,
    glowColor: 0xf472b6,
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
