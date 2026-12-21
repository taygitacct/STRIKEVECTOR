export type CheatId =
  | 'unlockAllBosses'
  | 'godMode'
  | 'infiniteEnergy'
  | 'oneHitKo'
  | 'moonGravity'
  | 'turboSpeed';

export interface CheatFlags {
  unlockAllBosses: boolean;
  godMode: boolean;
  infiniteEnergy: boolean;
  oneHitKo: boolean;
  moonGravity: boolean;
  turboSpeed: boolean;
}

export interface CheatOptionMeta {
  id: CheatId;
  label: string;
  description: string;
  badge: string;
  scope: 'vault' | 'combat';
}

export const DEFAULT_CHEAT_FLAGS: CheatFlags = {
  unlockAllBosses: false,
  godMode: false,
  infiniteEnergy: false,
  oneHitKo: false,
  moonGravity: false,
  turboSpeed: false,
};

export const CHEAT_OPTIONS: readonly CheatOptionMeta[] = [
  {
    id: 'unlockAllBosses',
    label: 'Unlock All Bosses',
    description: 'Reveals every boss in the Vault, Gallery, Avatar Picker, and Be the Boss. Turn off to restore your original save.',
    badge: 'VAULT',
    scope: 'vault',
  },
  {
    id: 'godMode',
    label: 'Invincibility (God Mode)',
    description: 'Take zero damage from enemies, bosses, projectiles, and stage hazards.',
    badge: 'DEF',
    scope: 'combat',
  },
  {
    id: 'infiniteEnergy',
    label: 'Infinite Energy & Stamina',
    description: 'Keeps Surge/Ki energy and Dark Souls stamina completely full.',
    badge: 'NRG',
    scope: 'combat',
  },
  {
    id: 'oneHitKo',
    label: 'One-Hit KO',
    description: 'Melee strikes and projectiles deal massive damage to instantly flatten foes and bosses.',
    badge: 'DMG',
    scope: 'combat',
  },
  {
    id: 'moonGravity',
    label: 'Moon Gravity',
    description: 'Low-gravity jumps and hangtime for ridiculous air combos.',
    badge: 'AIR',
    scope: 'combat',
  },
  {
    id: 'turboSpeed',
    label: 'Turbo Speed (1.5×)',
    description: 'Boosts movement speed by 50% across solo and local arenas.',
    badge: 'SPD',
    scope: 'combat',
  },
];

export interface PersistedCheatState {
  unlocked: boolean;
  flags: CheatFlags;
}

const CHEAT_STORAGE_KEY = 'strikevector_the_cheat_v1';
const BOSS_BACKUP_STORAGE_KEY = 'strikevector_the_cheat_boss_backup_v1';

function sanitizeCheatFlags(raw: unknown): CheatFlags {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CHEAT_FLAGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    unlockAllBosses: Boolean(obj.unlockAllBosses),
    godMode: Boolean(obj.godMode),
    infiniteEnergy: Boolean(obj.infiniteEnergy),
    oneHitKo: Boolean(obj.oneHitKo),
    moonGravity: Boolean(obj.moonGravity),
    turboSpeed: Boolean(obj.turboSpeed),
  };
}

export function loadCheatState(): PersistedCheatState {
  try {
    const raw = window.localStorage.getItem(CHEAT_STORAGE_KEY);
    if (!raw) {
      return { unlocked: false, flags: { ...DEFAULT_CHEAT_FLAGS } };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedCheatState>;
    return {
      unlocked: Boolean(parsed?.unlocked),
      flags: sanitizeCheatFlags(parsed?.flags),
    };
  } catch {
    return { unlocked: false, flags: { ...DEFAULT_CHEAT_FLAGS } };
  }
}

export function saveCheatState(state: PersistedCheatState): void {
  try {
    window.localStorage.setItem(CHEAT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveCheatCount(flags: CheatFlags): number {
  let count = 0;
  for (const opt of CHEAT_OPTIONS) {
    if (flags[opt.id]) count += 1;
  }
  return count;
}

export function saveBossBackupJson(rawJson: string | null): void {
  try {
    if (rawJson === null) {
      window.localStorage.removeItem(BOSS_BACKUP_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BOSS_BACKUP_STORAGE_KEY, rawJson);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBossBackupJson(): string | null {
  try {
    return window.localStorage.getItem(BOSS_BACKUP_STORAGE_KEY);
  } catch {
    return null;
  }
}
