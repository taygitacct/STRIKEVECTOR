import { CREATOR_BOSSES, DARK_SOULS_BOSSES, type BossProfileDef } from './bosses';
import { SOUTH_PARK_BOSSES, type SouthParkCharacterSpec } from './southPark';
import type { GameMode } from './types';

export type BossGameModeCategory =
  | 'story'
  | 'survival'
  | 'roguelike'
  | 'dark_souls'
  | 'south_park';

export interface BossCatalogEntry {
  id: string;
  name: string;
  subtitle: string;
  sourceLabel: string;
  kind: 'creator' | 'dark_souls' | 'south_park';
  accentHex: string;
  primaryColor: number;
  glowColor: number;
  modes: BossGameModeCategory[];
  creatorProfile?: BossProfileDef;
  southParkSpec?: SouthParkCharacterSpec;
}

export interface BossKillRecord {
  kills: number;
  modes: Partial<Record<BossGameModeCategory, number>>;
  firstDefeatedAt: string;
  lastDefeatedAt: string;
}

export interface BossCompendiumState {
  selectedAvatarBossId: string | null;
  defeated: Record<string, BossKillRecord>;
}

const STORAGE_KEY = 'strikevector_boss_compendium_v1';

function toHexColor(num: number): string {
  return '#' + (num & 0xffffff).toString(16).padStart(6, '0');
}

export const BOSS_CATALOG: BossCatalogEntry[] = [
  ...CREATOR_BOSSES.map((b): BossCatalogEntry => ({
    id: b.id,
    name: b.name,
    subtitle: b.title,
    sourceLabel: `Creator Boss · ${b.platformTag}`,
    kind: 'creator',
    accentHex: b.accentHex,
    primaryColor: b.primaryColor,
    glowColor: b.glowColor,
    modes: ['story', 'survival', 'roguelike'],
    creatorProfile: b,
  })),
  ...([10, 20, 30] as const).map((floor): BossCatalogEntry => {
    const b = DARK_SOULS_BOSSES[floor];
    return {
      id: b.id,
      name: b.name,
      subtitle: b.title,
      sourceLabel: b.platformTag,
      kind: 'dark_souls',
      accentHex: b.accentHex,
      primaryColor: b.primaryColor,
      glowColor: b.glowColor,
      modes: ['dark_souls'],
      creatorProfile: b,
    };
  }),
  ...SOUTH_PARK_BOSSES.map((sp): BossCatalogEntry => ({
    id: sp.id,
    name: sp.name,
    subtitle: sp.seasonTag,
    sourceLabel: 'South Park Boss',
    kind: 'south_park',
    accentHex: toHexColor(sp.accentColor),
    primaryColor: sp.coatColor,
    glowColor: sp.accentColor,
    modes: ['south_park', 'survival'],
    southParkSpec: sp,
  })),
];

const CATALOG_MAP = new Map<string, BossCatalogEntry>(BOSS_CATALOG.map((e) => [e.id, e]));

export const MODE_STATS_META: {
  id: BossGameModeCategory;
  label: string;
  description: string;
}[] = [
  {
    id: 'story',
    label: 'Story & Co-Op Story',
    description: 'Twitch, Kick & YouTube Creator Bosses (Stage 3, 6, 9...)',
  },
  {
    id: 'survival',
    label: 'Survival & Co-Op Survival',
    description: 'Creator Bosses & South Park Crossover Bosses (Wave 5, 10, 15...)',
  },
  {
    id: 'roguelike',
    label: 'Roguelike & Co-Op Roguelike',
    description: 'Twitch, Kick & YouTube Creator Bosses',
  },
  {
    id: 'dark_souls',
    label: 'Dark Souls Gauntlet',
    description: 'Abyssal Guardians on Floors 10, 20 & 30',
  },
  {
    id: 'south_park',
    label: 'South Park Mode',
    description: 'Townsfolk, Kaiju & Celebrity Bosses',
  },
];

export function normalizeBossModeCategory(mode: GameMode): BossGameModeCategory {
  if (mode === 'coop_story') return 'story';
  if (mode === 'coop_survival') return 'survival';
  if (mode === 'coop_roguelike') return 'roguelike';
  if (mode === 'dark_souls') return 'dark_souls';
  if (mode === 'south_park') return 'south_park';
  if (mode === 'survival') return 'survival';
  if (mode === 'roguelike') return 'roguelike';
  return 'story';
}

export function getBossCatalogEntry(id: string | null | undefined): BossCatalogEntry | undefined {
  if (!id) return undefined;
  return CATALOG_MAP.get(id);
}

export function getModeBossPool(mode: BossGameModeCategory): BossCatalogEntry[] {
  return BOSS_CATALOG.filter((e) => e.modes.includes(mode));
}

function saveBossCompendium(state: BossCompendiumState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBossCompendium(): BossCompendiumState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BossCompendiumState>;
      if (parsed && typeof parsed.defeated === 'object' && parsed.defeated !== null) {
        const selectedAvatarBossId =
          typeof parsed.selectedAvatarBossId === 'string' &&
          Boolean(parsed.defeated[parsed.selectedAvatarBossId]) &&
          CATALOG_MAP.has(parsed.selectedAvatarBossId)
            ? parsed.selectedAvatarBossId
            : null;
        return {
          selectedAvatarBossId,
          defeated: parsed.defeated,
        };
      }
    }
  } catch {
    // Ignore corrupt local state
  }
  return {
    selectedAvatarBossId: null,
    defeated: {},
  };
}

export function recordBossDefeat(
  bossId: string,
  mode: GameMode,
): { state: BossCompendiumState; newlyUnlocked: boolean } {
  const entry = CATALOG_MAP.get(bossId);
  const state = loadBossCompendium();
  if (!entry) {
    return { state, newlyUnlocked: false };
  }

  const modeCat = normalizeBossModeCategory(mode);
  const now = new Date().toISOString();
  const prevRec = state.defeated[bossId];
  const newlyUnlocked = !prevRec || prevRec.kills <= 0;

  const nextRec: BossKillRecord = {
    kills: (prevRec?.kills ?? 0) + 1,
    modes: {
      ...(prevRec?.modes ?? {}),
      [modeCat]: (prevRec?.modes?.[modeCat] ?? 0) + 1,
    },
    firstDefeatedAt: prevRec?.firstDefeatedAt ?? now,
    lastDefeatedAt: now,
  };

  const nextState: BossCompendiumState = {
    ...state,
    defeated: {
      ...state.defeated,
      [bossId]: nextRec,
    },
  };
  saveBossCompendium(nextState);
  return { state: nextState, newlyUnlocked };
}

export function setSelectedBossAvatar(bossId: string | null): BossCompendiumState {
  const state = loadBossCompendium();
  const validId =
    bossId && CATALOG_MAP.has(bossId) && (state.defeated[bossId]?.kills ?? 0) > 0
      ? bossId
      : null;
  const nextState: BossCompendiumState = {
    ...state,
    selectedAvatarBossId: validId,
  };
  saveBossCompendium(nextState);
  return nextState;
}

export function getUnlockedBossCount(state = loadBossCompendium()): number {
  return BOSS_CATALOG.filter((e) => (state.defeated[e.id]?.kills ?? 0) > 0).length;
}

export function getUnlockedBossEntries(state = loadBossCompendium()): BossCatalogEntry[] {
  return BOSS_CATALOG.filter((e) => (state.defeated[e.id]?.kills ?? 0) > 0);
}

export function getTotalBossKillCount(state = loadBossCompendium()): number {
  return Object.values(state.defeated).reduce((sum, rec) => sum + (rec?.kills ?? 0), 0);
}

export interface ModeBossSlot {
  slotIndex: number;
  unlockedInMode: boolean;
  modeKills: number;
  entry?: BossCatalogEntry; // Only populated when unlockedInMode is true — never leaks unkilled names
}

export interface ModeBossStatsSummary {
  mode: BossGameModeCategory;
  label: string;
  description: string;
  defeatedCount: number;
  maxCount: number;
  totalKillsInMode: number;
  slots: ModeBossSlot[];
}

export function getModeBossStats(
  state: BossCompendiumState,
  mode: BossGameModeCategory,
): ModeBossStatsSummary {
  const meta = MODE_STATS_META.find((m) => m.id === mode) ?? MODE_STATS_META[0];
  const pool = getModeBossPool(mode);
  let defeatedCount = 0;
  let totalKillsInMode = 0;

  const unlockedSlots: ModeBossSlot[] = [];
  const lockedCountSlots: ModeBossSlot[] = [];

  for (const entry of pool) {
    const modeKills = state.defeated[entry.id]?.modes?.[mode] ?? 0;
    if (modeKills > 0) {
      defeatedCount += 1;
      totalKillsInMode += modeKills;
      unlockedSlots.push({
        slotIndex: 0,
        unlockedInMode: true,
        modeKills,
        entry,
      });
    } else {
      lockedCountSlots.push({
        slotIndex: 0,
        unlockedInMode: false,
        modeKills: 0,
      });
    }
  }

  // Unlocked entries first (sorted by kills desc), followed by masked ??? slots
  unlockedSlots.sort((a, b) => b.modeKills - a.modeKills);
  const combined = [...unlockedSlots, ...lockedCountSlots].map((s, idx) => ({
    ...s,
    slotIndex: idx + 1,
  }));

  return {
    mode,
    label: meta.label,
    description: meta.description,
    defeatedCount,
    maxCount: pool.length,
    totalKillsInMode,
    slots: combined,
  };
}
