import {
  ALL_BONGO_COSMETICS,
  BONGO_CLICK_MILESTONES,
  BONGO_DESKS,
  BONGO_DESK_MAP,
  BONGO_EFFECTS,
  BONGO_EFFECT_MAP,
  BONGO_HATS,
  BONGO_HAT_MAP,
  BONGO_PROPS,
  BONGO_PROP_MAP,
  type BongoCosmeticCategory,
  type BongoCosmeticDef,
  type BongoCosmeticVisual,
  type BongoDeskPattern,
  type BongoEffectShape,
  type BongoHatShape,
  type BongoPropShape,
  type BongoRarity,
  type BongoUnlockRule,
} from './bongoCosmeticsCatalog';
import {
  BOSS_CATALOG,
  getBossCatalogEntry,
  loadBossCompendium,
  type BossCatalogEntry,
  type BossCompendiumState,
} from './bossCatalog';
import {
  PROTOTYPE_PLAYABLE_BOSS,
  type PlayableBossSpec,
} from './bossPlayLogic';
import type { FighterAction } from './types';

export {
  ALL_BONGO_COSMETICS,
  BONGO_CLICK_MILESTONES,
  BONGO_DESKS,
  BONGO_DESK_MAP,
  BONGO_EFFECTS,
  BONGO_EFFECT_MAP,
  BONGO_HATS,
  BONGO_HAT_MAP,
  BONGO_PROPS,
  BONGO_PROP_MAP,
  type BongoCosmeticCategory,
  type BongoCosmeticDef,
  type BongoCosmeticVisual,
  type BongoDeskPattern,
  type BongoEffectShape,
  type BongoHatShape,
  type BongoPropShape,
  type BongoRarity,
  type BongoUnlockRule,
};

export const BONGO_BOSS_STORAGE_KEY = 'strikevector_bongo_boss_v1';

export type BongoDeskId = string;
export type BongoPropId = string;
export type BongoHatId = string;
export type BongoEffectId = string;

export type BongoSoundPackId = 'bongo' | 'mechanical' | 'arcade_pop' | 'retro_blip';
export type BongoShoutFrequency = 'off' | 'sometimes' | 'often' | 'always';
export type BongoBackdropId =
  | 'clean_dark'
  | 'obsidian_grid'
  | 'aurora_dusk'
  | 'synthwave'
  | 'daylight_desk'
  | 'transparent';

export const BONGO_BACKDROPS: Array<{
  id: BongoBackdropId;
  label: string;
  cssClass: string;
}> = [
  { id: 'clean_dark', label: 'Clean Dark', cssClass: 'bg-[#080c15]' },
  {
    id: 'obsidian_grid',
    label: 'Grid Desk',
    cssClass:
      'bg-[#060912] bg-[linear-gradient(rgba(56,189,248,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.06)_1px,transparent_1px)] bg-[size:36px_36px]',
  },
  {
    id: 'aurora_dusk',
    label: 'Aurora Dusk',
    cssClass: 'bg-[radial-gradient(ellipse_at_top,#134e4a_0%,#0f172a_48%,#05070e_100%)]',
  },
  {
    id: 'synthwave',
    label: 'Synth Dusk',
    cssClass: 'bg-[radial-gradient(ellipse_at_bottom,#4c1d95_0%,#111827_52%,#05070e_100%)]',
  },
  {
    id: 'daylight_desk',
    label: 'Light Desk',
    cssClass: 'bg-[linear-gradient(160deg,#e2e8f0_0%,#cbd5e1_50%,#94a3b8_100%)]',
  },
  {
    id: 'transparent',
    label: 'Clear Canvas',
    cssClass:
      'bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[size:20px_20px]',
  },
];

export const BONGO_SOUND_PACKS: Array<{
  id: BongoSoundPackId;
  label: string;
  description: string;
}> = [
  { id: 'bongo', label: 'Bongo Thump', description: 'Warm hollow drum alternating high/low skins.' },
  { id: 'mechanical', label: 'Mech Switch', description: 'Crisp tactile keyboard click-clack.' },
  { id: 'arcade_pop', label: 'Arcade Pop', description: 'Snappy microswitch & springy synth pop.' },
  { id: 'retro_blip', label: 'Chiptune Blip', description: 'Punchy 8-bit square wave tap.' },
];

export interface BongoBossSettings {
  selectedBossId: string;
  deskId: BongoDeskId;
  propId: BongoPropId;
  hatId: BongoHatId;
  effectId: BongoEffectId;
  opacity: number; // 0.3..1.0
  scale: number; // 0.65..1.6
  volume: number; // 0..1.0
  muted: boolean;
  soundPack: BongoSoundPackId;
  shoutFrequency: BongoShoutFrequency;
  showCounter: boolean;
  showCps: boolean;
  showVocalizations: boolean;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  backdropId: BongoBackdropId;
  posX: number | null;
  posY: number | null;
}

export interface BongoBossStats {
  totalClicks: number;
  bestCps: number;
  bestCombo: number;
  shoutsHeard: number;
  milestonesReached: number[];
}

export interface BongoBossSaveState {
  settings: BongoBossSettings;
  stats: BongoBossStats;
}

export const DEFAULT_BONGO_SETTINGS: BongoBossSettings = {
  selectedBossId: PROTOTYPE_PLAYABLE_BOSS.id,
  deskId: 'arcade_glass',
  propId: 'twin_bongos',
  hatId: 'none',
  effectId: 'gold_sparks',
  opacity: 0.98,
  scale: 1.0,
  volume: 0.65,
  muted: false,
  soundPack: 'bongo',
  shoutFrequency: 'often',
  showCounter: true,
  showCps: true,
  showVocalizations: true,
  alwaysOnTop: true,
  clickThrough: false,
  backdropId: 'aurora_dusk',
  posX: null,
  posY: null,
};

export const DEFAULT_BONGO_STATS: BongoBossStats = {
  totalClicks: 0,
  bestCps: 0,
  bestCombo: 0,
  shoutsHeard: 0,
  milestonesReached: [],
};

export const DEFAULT_BONGO_SAVE: BongoBossSaveState = {
  settings: { ...DEFAULT_BONGO_SETTINGS },
  stats: { ...DEFAULT_BONGO_STATS, milestonesReached: [] },
};

const VALID_DESKS = new Set<string>(BONGO_DESKS.map((d) => d.id));
const VALID_PROPS = new Set<string>(BONGO_PROPS.map((p) => p.id));
const VALID_HATS = new Set<string>(BONGO_HATS.map((h) => h.id));
const VALID_EFFECTS = new Set<string>(BONGO_EFFECTS.map((e) => e.id));
const VALID_SOUNDS = new Set<string>(BONGO_SOUND_PACKS.map((s) => s.id));
const VALID_SHOUTS = new Set<string>(['off', 'sometimes', 'often', 'always']);
const VALID_BACKDROPS = new Set<string>(BONGO_BACKDROPS.map((b) => b.id));

function clamp(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function sanitizeBongoSave(raw: unknown): BongoBossSaveState {
  if (!raw || typeof raw !== 'object') {
    return {
      settings: { ...DEFAULT_BONGO_SETTINGS },
      stats: { ...DEFAULT_BONGO_STATS, milestonesReached: [] },
    };
  }
  const obj = raw as { settings?: Record<string, unknown>; stats?: Record<string, unknown> };
  const rs = obj.settings ?? {};
  const st = obj.stats ?? {};

  const settings: BongoBossSettings = {
    selectedBossId:
      typeof rs.selectedBossId === 'string' && rs.selectedBossId.trim()
        ? rs.selectedBossId
        : DEFAULT_BONGO_SETTINGS.selectedBossId,
    deskId:
      typeof rs.deskId === 'string' && VALID_DESKS.has(rs.deskId)
        ? (rs.deskId as BongoDeskId)
        : DEFAULT_BONGO_SETTINGS.deskId,
    propId:
      typeof rs.propId === 'string' && VALID_PROPS.has(rs.propId)
        ? (rs.propId as BongoPropId)
        : DEFAULT_BONGO_SETTINGS.propId,
    hatId:
      typeof rs.hatId === 'string' && VALID_HATS.has(rs.hatId)
        ? (rs.hatId as BongoHatId)
        : DEFAULT_BONGO_SETTINGS.hatId,
    effectId:
      typeof rs.effectId === 'string' && VALID_EFFECTS.has(rs.effectId)
        ? (rs.effectId as BongoEffectId)
        : DEFAULT_BONGO_SETTINGS.effectId,
    opacity: clamp(Number(rs.opacity), 0.3, 1.0, DEFAULT_BONGO_SETTINGS.opacity),
    scale: clamp(Number(rs.scale), 0.65, 1.6, DEFAULT_BONGO_SETTINGS.scale),
    volume: clamp(Number(rs.volume), 0, 1.0, DEFAULT_BONGO_SETTINGS.volume),
    muted: typeof rs.muted === 'boolean' ? rs.muted : DEFAULT_BONGO_SETTINGS.muted,
    soundPack:
      typeof rs.soundPack === 'string' && VALID_SOUNDS.has(rs.soundPack)
        ? (rs.soundPack as BongoSoundPackId)
        : DEFAULT_BONGO_SETTINGS.soundPack,
    shoutFrequency:
      typeof rs.shoutFrequency === 'string' && VALID_SHOUTS.has(rs.shoutFrequency)
        ? (rs.shoutFrequency as BongoShoutFrequency)
        : DEFAULT_BONGO_SETTINGS.shoutFrequency,
    showCounter:
      typeof rs.showCounter === 'boolean' ? rs.showCounter : DEFAULT_BONGO_SETTINGS.showCounter,
    showCps: typeof rs.showCps === 'boolean' ? rs.showCps : DEFAULT_BONGO_SETTINGS.showCps,
    showVocalizations:
      typeof rs.showVocalizations === 'boolean'
        ? rs.showVocalizations
        : DEFAULT_BONGO_SETTINGS.showVocalizations,
    alwaysOnTop:
      typeof rs.alwaysOnTop === 'boolean' ? rs.alwaysOnTop : DEFAULT_BONGO_SETTINGS.alwaysOnTop,
    clickThrough:
      typeof rs.clickThrough === 'boolean' ? rs.clickThrough : DEFAULT_BONGO_SETTINGS.clickThrough,
    backdropId:
      typeof rs.backdropId === 'string' && VALID_BACKDROPS.has(rs.backdropId)
        ? (rs.backdropId as BongoBackdropId)
        : DEFAULT_BONGO_SETTINGS.backdropId,
    posX: typeof rs.posX === 'number' && Number.isFinite(rs.posX) ? rs.posX : null,
    posY: typeof rs.posY === 'number' && Number.isFinite(rs.posY) ? rs.posY : null,
  };

  const milestonesReached = Array.isArray(st.milestonesReached)
    ? Array.from(
        new Set(
          st.milestonesReached
            .map((m) => Math.floor(Number(m)))
            .filter((m) => Number.isFinite(m) && m > 0),
        ),
      ).sort((a, b) => a - b)
    : [];

  const stats: BongoBossStats = {
    totalClicks: Math.max(0, Math.floor(Number(st.totalClicks) || 0)),
    bestCps: Math.max(0, Number((Number(st.bestCps) || 0).toFixed(1))),
    bestCombo: Math.max(0, Math.floor(Number(st.bestCombo) || 0)),
    shoutsHeard: Math.max(0, Math.floor(Number(st.shoutsHeard) || 0)),
    milestonesReached,
  };

  return { settings, stats };
}

export function loadBongoBossSave(): BongoBossSaveState {
  try {
    if (typeof localStorage === 'undefined') return sanitizeBongoSave(null);
    const raw = localStorage.getItem(BONGO_BOSS_STORAGE_KEY);
    if (!raw) return sanitizeBongoSave(null);
    return sanitizeBongoSave(JSON.parse(raw));
  } catch {
    return sanitizeBongoSave(null);
  }
}

export function saveBongoBossSave(state: BongoBossSaveState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BONGO_BOSS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function isBongoCosmeticUnlocked(
  def: BongoCosmeticDef,
  stats: BongoBossStats,
  unlockedBossCount: number,
): boolean {
  switch (def.unlock.kind) {
    case 'default':
      return true;
    case 'total_clicks':
      return stats.totalClicks >= def.unlock.threshold;
    case 'best_cps':
      return stats.bestCps >= def.unlock.threshold;
    case 'best_combo':
      return stats.bestCombo >= def.unlock.threshold;
    case 'unlocked_bosses':
      return unlockedBossCount >= def.unlock.threshold;
  }
}

export function getBongoCosmeticProgress(
  def: BongoCosmeticDef,
  stats: BongoBossStats,
  unlockedBossCount: number,
): { current: number; target: number; ratio: number } {
  const target = Math.max(1, def.unlock.threshold);
  if (def.unlock.kind === 'default') return { current: 1, target: 1, ratio: 1 };
  const current =
    def.unlock.kind === 'total_clicks'
      ? stats.totalClicks
      : def.unlock.kind === 'best_cps'
        ? stats.bestCps
        : def.unlock.kind === 'best_combo'
          ? stats.bestCombo
          : unlockedBossCount;
  return {
    current: Math.min(current, target),
    target,
    ratio: Math.max(0, Math.min(1, current / target)),
  };
}

export function countUnlockedBongoCosmetics(
  stats: BongoBossStats,
  unlockedBossCount: number,
): { unlocked: number; total: number } {
  const all: BongoCosmeticDef[] = [
    ...BONGO_DESKS,
    ...BONGO_PROPS,
    ...BONGO_HATS,
    ...BONGO_EFFECTS,
  ];
  let unlocked = 0;
  for (const item of all) {
    if (isBongoCosmeticUnlocked(item, stats, unlockedBossCount)) unlocked += 1;
  }
  return { unlocked, total: all.length };
}

export function getNewlyUnlockedCosmetics(
  prevStats: BongoBossStats,
  nextStats: BongoBossStats,
  unlockedBossCount: number,
): BongoCosmeticDef[] {
  const all: BongoCosmeticDef[] = [
    ...BONGO_DESKS,
    ...BONGO_PROPS,
    ...BONGO_HATS,
    ...BONGO_EFFECTS,
  ];
  return all.filter(
    (item) =>
      !isBongoCosmeticUnlocked(item, prevStats, unlockedBossCount) &&
      isBongoCosmeticUnlocked(item, nextStats, unlockedBossCount),
  );
}

export function getNextClickMilestone(totalClicks: number): number {
  for (const m of BONGO_CLICK_MILESTONES) {
    if (totalClicks < m) return m;
  }
  return Math.ceil((totalClicks + 1) / 250000) * 250000;
}

export function shouldTriggerBongoShout(
  freq: BongoShoutFrequency,
  isMilestone: boolean,
  rng: () => number = Math.random,
): boolean {
  if (freq === 'off') return false;
  if (isMilestone) return true;
  if (freq === 'always') return true;
  if (freq === 'often') return rng() < 0.48;
  return rng() < 0.22;
}

const BONGO_CLICK_ACTIONS: FighterAction[] = [
  'light1',
  'light2',
  'light3',
  'heavy',
  'special',
  'windup',
  'airSlam',
];

export function pickRandomBongoAction(
  prevAction?: FighterAction,
  rng: () => number = Math.random,
): FighterAction {
  const pool =
    prevAction && BONGO_CLICK_ACTIONS.length > 1
      ? BONGO_CLICK_ACTIONS.filter((a) => a !== prevAction)
      : BONGO_CLICK_ACTIONS;
  return pool[Math.floor(rng() * pool.length)] ?? 'light1';
}

export interface BongoRosterSlot {
  id: string;
  name: string;
  subtitle: string;
  modeCategory: string;
  accentHex: string;
  unlocked: boolean;
  isPrototype: boolean;
  catalogEntry: BossCatalogEntry | null;
}

/**
 * Zero-spoiler Bongo Boss roster derived directly from Boss Vault compendium.
 * Defeated bosses appear with full details; undefeated entries remain masked as `???`.
 */
export function buildBongoBossRoster(
  compendium: BossCompendiumState = loadBossCompendium(),
): BongoRosterSlot[] {
  const unlockedEntries: BongoRosterSlot[] = [
    {
      id: PROTOTYPE_PLAYABLE_BOSS.id,
      name: PROTOTYPE_PLAYABLE_BOSS.name,
      subtitle: PROTOTYPE_PLAYABLE_BOSS.subtitle,
      modeCategory: PROTOTYPE_PLAYABLE_BOSS.modeCategory,
      accentHex: PROTOTYPE_PLAYABLE_BOSS.accentHex,
      unlocked: true,
      isPrototype: true,
      catalogEntry: null,
    },
  ];
  const lockedEntries: BongoRosterSlot[] = [];

  for (const entry of BOSS_CATALOG) {
    const kills = compendium.defeated[entry.id]?.kills ?? 0;
    const primaryMode = entry.modes?.[0] ?? 'survival';
    if (kills > 0) {
      unlockedEntries.push({
        id: entry.id,
        name: entry.name,
        subtitle: entry.subtitle || entry.sourceLabel || primaryMode.replace(/_/g, ' '),
        modeCategory: primaryMode,
        accentHex: entry.accentHex,
        unlocked: true,
        isPrototype: false,
        catalogEntry: entry,
      });
    } else {
      lockedEntries.push({
        id: `locked_${entry.id}`,
        name: '???',
        subtitle: `Defeat in ${entry.sourceLabel || primaryMode.replace(/_/g, ' ')}`,
        modeCategory: primaryMode,
        accentHex: '#475569',
        unlocked: false,
        isPrototype: false,
        catalogEntry: null,
      });
    }
  }
  return [...unlockedEntries, ...lockedEntries];
}

export function resolveBongoCatalogEntry(bossId: string): BossCatalogEntry {
  const found = getBossCatalogEntry(bossId);
  if (found) return found;
  return {
    id: PROTOTYPE_PLAYABLE_BOSS.id,
    name: PROTOTYPE_PLAYABLE_BOSS.name,
    subtitle: PROTOTYPE_PLAYABLE_BOSS.subtitle,
    sourceLabel: 'Prototype',
    kind: 'creator',
    primaryColor: PROTOTYPE_PLAYABLE_BOSS.primaryColor,
    glowColor: PROTOTYPE_PLAYABLE_BOSS.glowColor,
    accentHex: PROTOTYPE_PLAYABLE_BOSS.accentHex,
    modes: ['survival'],
  };
}

export const BONGO_PROTOTYPE_SHOUTS: readonly string[] = [
  'TAP! TAP! TAP!',
  'MAXIMUM CPS!',
  'BONGO OVERDRIVE!',
  'KEEP CLICKING!',
  'VECTOR RHYTHM!',
  'FEEL THE BEAT!',
  'OVERCLOCKED PAWS!',
  'CLICK COMBO ACTIVE!',
];

export function getBongoPrototypeSpec(): PlayableBossSpec {
  return PROTOTYPE_PLAYABLE_BOSS;
}
