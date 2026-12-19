import type { FighterAction } from './types.ts';
import type { MeleeWeaponId, RangedWeaponId } from './weapons.ts';

export type LabPracticeMode = 'sandbox' | 'parry' | 'dodge';

export interface LabBossAttackDef {
  id: string;
  label: string;
  action: FighterAction;
  /** Frames of clear windup telegraph before strike */
  windupF: number;
  /** Active strike frames where impact occurs */
  activeF: number;
  /** Recovery frames after strike */
  recoveryF: number;
  /** Frame window immediately before impact that counts as PERFECT */
  perfectWindowF: number;
  damage: number;
  color: string;
}

export interface LabTimingResult {
  grade: 'perfect' | 'good' | 'miss';
  label: string;
  color: string;
  bossStaggerF: number;
  playerInvulnF: number;
}

const DEFAULT_BOSS_ATTACKS: LabBossAttackDef[] = [
  {
    id: 'cleave',
    label: 'Overhead Cleave',
    action: 'heavy',
    windupF: 34,
    activeF: 8,
    recoveryF: 28,
    perfectWindowF: 12,
    damage: 24,
    color: '#fb923c',
  },
  {
    id: 'thrust',
    label: 'Blitz Strike',
    action: 'light2',
    windupF: 24,
    activeF: 7,
    recoveryF: 22,
    perfectWindowF: 11,
    damage: 18,
    color: '#38bdf8',
  },
  {
    id: 'burst',
    label: 'Signature Burst',
    action: 'special',
    windupF: 44,
    activeF: 12,
    recoveryF: 34,
    perfectWindowF: 14,
    damage: 34,
    color: '#f43f5e',
  },
];

/** Derives a distinct 3-move practice pattern cadence keyed to boss traits. */
export function buildLabBossMoveset(params: {
  kind: 'creator' | 'dark_souls' | 'south_park' | 'themed' | 'easter_egg';
  specialStyle?: string;
}): LabBossAttackDef[] {
  const isSouls = params.kind === 'dark_souls';
  const isPaper = params.kind === 'south_park';
  const windupScale = isSouls ? 1.18 : isPaper ? 0.96 : 1.0;

  return DEFAULT_BOSS_ATTACKS.map((m, idx) => ({
    ...m,
    label:
      isSouls && idx === 0
        ? 'Greatshield Slam'
        : isPaper && idx === 2
          ? 'Cutout Wallop'
          : params.specialStyle && idx === 2
            ? `${params.specialStyle.replace(/_/g, ' ')} Burst`
            : m.label,
    windupF: Math.round(m.windupF * windupScale),
    perfectWindowF: isSouls ? m.perfectWindowF + 1 : m.perfectWindowF,
    color: isPaper ? (idx === 2 ? '#e11d48' : '#cbd5e1') : m.color,
  }));
}

/**
 * Evaluates a player's Parry (`F`) or Dodge (`Shift`) timing against the boss's
 * current telegraph frame (`moveFrame` advancing from `1..windupF+activeF+recoveryF`).
 */
export function evaluateLabDefenseTiming(params: {
  mode: LabPracticeMode;
  inputKind: 'parry' | 'dodge';
  attack: LabBossAttackDef;
  moveFrame: number;
}): LabTimingResult {
  const { attack, moveFrame, inputKind } = params;
  const impactStart = attack.windupF + 1;
  const impactEnd = attack.windupF + attack.activeF;
  const perfectStart = Math.max(1, impactStart - attack.perfectWindowF);

  if (moveFrame >= perfectStart && moveFrame <= impactStart + 2) {
    if (inputKind === 'parry') {
      return {
        grade: 'perfect',
        label: 'PERFECT PARRY!',
        color: '#facc15',
        bossStaggerF: 48,
        playerInvulnF: 20,
      };
    }
    return {
      grade: 'perfect',
      label: 'PERFECT DODGE!',
      color: '#38bdf8',
      bossStaggerF: 0,
      playerInvulnF: 28,
    };
  }

  if (moveFrame >= Math.max(1, perfectStart - 10) && moveFrame <= impactEnd + 2) {
    return {
      grade: 'good',
      label: inputKind === 'parry' ? 'GUARDED (EARLY)' : 'GRAZED (EARLY)',
      color: '#94a3b8',
      bossStaggerF: 0,
      playerInvulnF: 12,
    };
  }

  return {
    grade: 'miss',
    label: inputKind === 'parry' ? 'WHIFFED PARRY' : 'WHIFFED DODGE',
    color: '#fb7185',
    bossStaggerF: 0,
    playerInvulnF: 0,
  };
}

export interface LabWeaponTuning {
  damageMult: number;
  startupDeltaF: number;
  activeDeltaF: number;
  color: string;
}

export function getLabMeleeTuning(weaponId: MeleeWeaponId): LabWeaponTuning {
  switch (weaponId) {
    case 'dual_daggers':
      return { damageMult: 0.78, startupDeltaF: -2, activeDeltaF: 0, color: '#22d3ee' };
    case 'greatsword':
      return { damageMult: 1.38, startupDeltaF: 4, activeDeltaF: 2, color: '#f97316' };
    case 'hammer':
      return { damageMult: 1.48, startupDeltaF: 6, activeDeltaF: 2, color: '#eab308' };
    case 'scythe':
      return { damageMult: 1.24, startupDeltaF: 2, activeDeltaF: 2, color: '#f43f5e' };
    case 'chain_whip':
      return { damageMult: 1.05, startupDeltaF: 1, activeDeltaF: 3, color: '#fb7185' };
    case 'staff':
      return { damageMult: 0.96, startupDeltaF: -1, activeDeltaF: 1, color: '#a78bfa' };
    case 'umbrella':
      return { damageMult: 0.94, startupDeltaF: 0, activeDeltaF: 2, color: '#60a5fa' };
    case 'gauntlets':
      return { damageMult: 1.15, startupDeltaF: 0, activeDeltaF: 1, color: '#fb923c' };
    case 'unarmed':
      return { damageMult: 0.88, startupDeltaF: -2, activeDeltaF: -1, color: '#cbd5e1' };
    case 'sword':
    default:
      return { damageMult: 1.0, startupDeltaF: 0, activeDeltaF: 0, color: '#38bdf8' };
  }
}

export function getLabRangedTuning(weaponId: RangedWeaponId): LabWeaponTuning {
  switch (weaponId) {
    case 'railgun':
      return { damageMult: 1.42, startupDeltaF: 4, activeDeltaF: 2, color: '#38bdf8' };
    case 'plasma_cannon':
      return { damageMult: 1.5, startupDeltaF: 5, activeDeltaF: 3, color: '#22c55e' };
    case 'beam_laser':
      return { damageMult: 1.22, startupDeltaF: 1, activeDeltaF: 6, color: '#a855f7' };
    case 'flamethrower':
      return { damageMult: 1.12, startupDeltaF: -2, activeDeltaF: 5, color: '#f97316' };
    case 'fast_shotgun':
      return { damageMult: 1.28, startupDeltaF: 0, activeDeltaF: -2, color: '#fbbf24' };
    case 'shuriken_fan':
      return { damageMult: 0.94, startupDeltaF: -3, activeDeltaF: 0, color: '#94a3b8' };
    case 'machine_gun':
      return { damageMult: 0.88, startupDeltaF: -3, activeDeltaF: 4, color: '#facc15' };
    case 'dual_handguns':
    default:
      return { damageMult: 1.0, startupDeltaF: 0, activeDeltaF: 0, color: '#a855f7' };
  }
}

/** Scales player damage cleanly across DBZ transformation tiers I–X inside the lab. */
export function getLabTransformDamageMult(tier: number): number {
  const clamped = Math.max(1, Math.min(10, Math.round(tier)));
  return Number((1 + (clamped - 1) * 0.14).toFixed(2));
}

export function mapLabBossActionTo3DClip(
  action: FighterAction,
): 'idle' | 'windup' | 'attack' | 'slam' | 'hitstun' | 'stagger' {
  if (action === 'windup') return 'windup';
  if (action === 'staggered') return 'stagger';
  if (action === 'hitstun') return 'hitstun';
  if (action === 'heavy' || action === 'light2') return 'attack';
  if (action === 'special') return 'slam';
  return 'idle';
}
