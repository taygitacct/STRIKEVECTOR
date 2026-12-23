import type { ThemedUniverseId } from './types.ts';
import { NON_STANDARD_MODE_OPTIONS } from './themedUniverses.ts';

export type ModeGroupId = 'core' | 'special' | 'themed' | 'arcade';

export type StandaloneArcadeModeId =
  | 'rhythm'
  | 'vector_chess'
  | 'boss_play'
  | 'arena_forge'
  | 'vector_brawl'
  | 'core_siege'
  | 'draft_arena'
  | 'vectormon_pvp'
  | 'bongo_boss'
  | 'latent_drift'
  | 'gundam_command'
  | 'ova_showcase';

export type InlineSelectableModeId =
  | 'survival'
  | 'story'
  | 'roguelike'
  | 'coop'
  | 'pvp'
  | 'online'
  | 'dark_souls'
  | 'south_park'
  | 'mega_sonic'
  | 'vectormon'
  | ThemedUniverseId;

export type CatalogModeId = InlineSelectableModeId | 'vampire_survivors' | StandaloneArcadeModeId;

export type ModeIconKey =
  | 'swords'
  | 'play'
  | 'sparkles'
  | 'users'
  | 'gamepad'
  | 'globe'
  | 'flame'
  | 'smile'
  | 'skull'
  | 'zap'
  | 'music'
  | 'crown'
  | 'hammer'
  | 'shield'
  | 'layers'
  | 'compass'
  | 'waves';

export interface ModeCatalogEntry {
  id: CatalogModeId;
  group: ModeGroupId;
  groupLabel: string;
  title: string;
  shortTitle: string;
  monogram: string;
  tagline: string;
  meta: string;
  accentHex: string;
  icon: ModeIconKey;
  /** 'standalone' launches a separate full-screen shell; 'inline' uses Core Arena / App setup. */
  launchKind: 'inline' | 'standalone';
  /** True when the mode has pre-run options inside the Customize slide-over drawer. */
  hasCustomizeOptions: boolean;
  /** Relative drop-in PNG portrait slot (3:4 recommended). */
  portraitPath: string;
  /** Optional relative drop-in PNG hero backdrop slot (16:9 recommended). */
  heroPath: string;
  /** Optional secret unlock gate; hidden from Quick Launch and All Modes until satisfied. */
  secretUnlockGate?: 'all_bosses';
}

export interface CatalogVisibilityOptions {
  includeAllBossesSecret?: boolean;
}

export const SHELF_STORAGE_KEY = 'strikevector_home_shelf_v1';
export const MAX_SHELF_TILES = 9;

export const PERMANENT_SHELF_MODE_ID: CatalogModeId = 'gundam_command';

export const DEFAULT_SHELF_MODE_IDS: readonly CatalogModeId[] = [
  'survival',
  'story',
  'roguelike',
  'dark_souls',
  'south_park',
  'gundam_command',
  'vectormon',
  'mega_sonic',
  'rhythm',
];

const SPECIAL_IDS = new Set<string>([
  'vectormon',
  'mega_sonic',
  'vampire_survivors',
  'dark_souls',
  'south_park',
]);

function makeMonogram(label: string): string {
  const words = label
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'SV';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ''}${words[1]![0] ?? ''}`.toUpperCase();
}

function makeShortTitle(label: string): string {
  return label
    .replace(/\s*\([^)]*\)\s*/g, '')
    .replace(/\s+Mode$/i, '')
    .trim();
}

function pickModeIcon(id: string, group: ModeGroupId): ModeIconKey {
  switch (id) {
    case 'survival':
      return 'swords';
    case 'story':
      return 'play';
    case 'roguelike':
      return 'sparkles';
    case 'coop':
      return 'users';
    case 'pvp':
      return 'gamepad';
    case 'online':
      return 'globe';
    case 'dark_souls':
      return 'flame';
    case 'south_park':
      return 'smile';
    case 'vampire_survivors':
      return 'skull';
    case 'mega_sonic':
      return 'zap';
    case 'vectormon':
      return 'compass';
    case 'rhythm':
      return 'music';
    case 'vector_chess':
      return 'crown';
    case 'boss_play':
      return 'skull';
    case 'arena_forge':
      return 'hammer';
    case 'vector_brawl':
      return 'zap';
    case 'core_siege':
      return 'shield';
    case 'draft_arena':
      return 'swords';
    case 'vectormon_pvp':
      return 'users';
    case 'bongo_boss':
      return 'smile';
    case 'latent_drift':
      return 'waves';
    case 'gundam_command':
      return 'shield';
    case 'ova_showcase':
      return 'sparkles';
    default:
      return group === 'themed' ? 'layers' : 'sparkles';
  }
}

function trimTagline(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 74) return clean.endsWith('.') ? clean : `${clean}.`;
  const clipped = clean.slice(0, 71);
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace > 40 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

function buildEntry(
  partial: Omit<ModeCatalogEntry, 'portraitPath' | 'heroPath' | 'monogram' | 'icon'> & {
    icon?: ModeIconKey;
    monogram?: string;
  },
): ModeCatalogEntry {
  return {
    ...partial,
    monogram: partial.monogram ?? makeMonogram(partial.shortTitle),
    icon: partial.icon ?? pickModeIcon(partial.id, partial.group),
    portraitPath: `./assets/modes/${partial.id}.png`,
    heroPath: `./assets/modes/${partial.id}-hero.png`,
  };
}

const CORE_MODE_ENTRIES: ModeCatalogEntry[] = [
  buildEntry({
    id: 'survival',
    group: 'core',
    groupLabel: 'Core Arena',
    title: 'Survival',
    shortTitle: 'Survival',
    tagline: 'Outlast escalating waves and creator bosses.',
    meta: '1P · Endless Waves',
    accentHex: '#38bdf8',
    launchKind: 'inline',
    hasCustomizeOptions: true,
  }),
  buildEntry({
    id: 'story',
    group: 'core',
    groupLabel: 'Core Arena',
    title: 'Story Stages',
    shortTitle: 'Story',
    tagline: 'Fight across themed arenas with stage bosses.',
    meta: '1P · Campaign Stages',
    accentHex: '#2dd4bf',
    launchKind: 'inline',
    hasCustomizeOptions: true,
  }),
  buildEntry({
    id: 'roguelike',
    group: 'core',
    groupLabel: 'Core Arena',
    title: 'Roguelike Ascent',
    shortTitle: 'Roguelike',
    tagline: 'Draft synergies and awaken 10 vector forms.',
    meta: '1P · Draft & Scale',
    accentHex: '#a78bfa',
    launchKind: 'inline',
    hasCustomizeOptions: true,
  }),
  buildEntry({
    id: 'coop',
    group: 'core',
    groupLabel: 'Core Arena',
    title: 'Local Co-Op',
    shortTitle: 'Co-Op',
    tagline: 'Team up locally with shared camera and revives.',
    meta: '2–4P · Shared Screen',
    accentHex: '#34d399',
    launchKind: 'inline',
    hasCustomizeOptions: true,
  }),
  buildEntry({
    id: 'pvp',
    group: 'core',
    groupLabel: 'Core Arena',
    title: 'Local PvP',
    shortTitle: 'PvP',
    tagline: 'Duel or brawl locally with parries and slams.',
    meta: '2–4P · Versus Arena',
    accentHex: '#f87171',
    launchKind: 'inline',
    hasCustomizeOptions: true,
  }),
  buildEntry({
    id: 'online',
    group: 'core',
    groupLabel: 'Core Arena',
    title: 'Online Lobby',
    shortTitle: 'Online',
    tagline: 'Host or join room-code co-op and versus matches.',
    meta: 'Multiplayer · Room Code',
    accentHex: '#22d3ee',
    launchKind: 'inline',
    hasCustomizeOptions: true,
  }),
];

const NON_STANDARD_ENTRIES: ModeCatalogEntry[] = NON_STANDARD_MODE_OPTIONS.map((opt) => {
  const isSpecial = SPECIAL_IDS.has(opt.id);
  const shortTitle = makeShortTitle(opt.label);
  const isStandalone = opt.id === 'vampire_survivors';
  return buildEntry({
    id: opt.id,
    group: isSpecial ? 'special' : 'themed',
    groupLabel: isSpecial ? 'Special Edition' : 'Themed Universe',
    title: shortTitle,
    shortTitle,
    tagline: trimTagline(opt.tagline),
    meta: opt.badge,
    accentHex: opt.accentHex,
    launchKind: isStandalone ? 'standalone' : 'inline',
    hasCustomizeOptions: !isStandalone,
  });
});

const ARCADE_MODE_ENTRIES: ModeCatalogEntry[] = [
  buildEntry({
    id: 'rhythm',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Rhythm Boss Duel',
    shortTitle: 'Rhythm Duel',
    tagline: 'Hit beat-synced 4-lane boss charts for S+ ranks.',
    meta: '4-Lane · 324 Tracks',
    accentHex: '#e879f9',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'vector_chess',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Vector Chess',
    shortTitle: 'Vector Chess',
    tagline: 'Draft 324 bosses, merge 3-star squads, stack traits.',
    meta: '3v3 / 5v5 · Auto-Battler',
    accentHex: '#fbbf24',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'boss_play',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Be the Boss',
    shortTitle: 'Be the Boss',
    tagline: 'Play as defeated Vault bosses against hero waves.',
    meta: 'Raid Arena · Phase II',
    accentHex: '#fb7185',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'arena_forge',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Arena Forge',
    shortTitle: 'Arena Forge',
    tagline: 'Build custom stages and share SVAF1 codes.',
    meta: 'Editor · Custom Maps',
    accentHex: '#f59e0b',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'vector_brawl',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Vector Brawl',
    shortTitle: 'Vector Brawl',
    tagline: 'Knockback stock battles, spikes, and ring-outs.',
    meta: '1–4P · Platform Fighter',
    accentHex: '#38bdf8',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'core_siege',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Core Siege',
    shortTitle: 'Core Siege',
    tagline: 'Defend the central core with hero skills and turrets.',
    meta: 'Action · Tower Defense',
    accentHex: '#22d3ee',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'draft_arena',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Draft Arena',
    shortTitle: 'Draft Arena',
    tagline: 'Ban perks, draft builds, win best-of-3 duels.',
    meta: '1v1 / 2v2 · Ranked Bo3',
    accentHex: '#60a5fa',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'vectormon_pvp',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Vectormon PvP',
    shortTitle: 'Vectormon PvP',
    tagline: 'Battle imported SVTM1 squads locally or vs CPU.',
    meta: 'Turn-Based · Link Battle',
    accentHex: '#34d399',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'bongo_boss',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Bongo Boss',
    shortTitle: 'Bongo Boss',
    tagline: 'Desk-pet boss clicker with 209 earnable cosmetics.',
    meta: 'Companion · Tray Mode',
    accentHex: '#f472b6',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'latent_drift',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'LATENT DRIFT',
    shortTitle: 'Latent Drift',
    monogram: 'LD',
    tagline: 'Glide a fractal cathedral, break habits, and ride branches.',
    meta: 'Cathedral · AI-Native',
    accentHex: '#818cf8',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
  buildEntry({
    id: 'gundam_command',
    group: 'arcade',
    groupLabel: 'Arcade Mode',
    title: 'Mobile Suit Command',
    shortTitle: 'G-Command',
    monogram: 'GC',
    tagline: 'Pilot UC 1979 Mobile Suits across RTS, Cockpit FPS, and Chase views.',
    meta: '3D-HD · Mecha RTS/FPS',
    accentHex: '#38bdf8',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
  }),
];

const SECRET_SPECIAL_ENTRIES: ModeCatalogEntry[] = [
  buildEntry({
    id: 'ova_showcase',
    group: 'special',
    groupLabel: 'Special Edition',
    title: 'OVA Special Lookbook',
    shortTitle: 'OVA Lookbook',
    monogram: 'OV',
    tagline: 'Late-90s anime OVA showcase: 43 characters across 7 editions.',
    meta: 'Secret · 301 Plates',
    accentHex: '#f472b6',
    launchKind: 'standalone',
    hasCustomizeOptions: false,
    secretUnlockGate: 'all_bosses',
  }),
];

/** Canonical unified catalog covering all 42 modes (41 unlocked at start + 1 secret Vault reward; online excluded on static itch builds). */
export const MODE_CATALOG: readonly ModeCatalogEntry[] = [
  ...CORE_MODE_ENTRIES,
  ...NON_STANDARD_ENTRIES.filter((m) => m.group === 'special'),
  ...SECRET_SPECIAL_ENTRIES,
  ...ARCADE_MODE_ENTRIES,
  ...NON_STANDARD_ENTRIES.filter((m) => m.group === 'themed'),
];

const MODE_BY_ID = new Map<CatalogModeId, ModeCatalogEntry>(
  MODE_CATALOG.map((entry) => [entry.id, entry]),
);

export function getCatalogModes(
  isStaticItch = false,
  options: CatalogVisibilityOptions = {},
): ModeCatalogEntry[] {
  const includeOva = options.includeAllBossesSecret === true;
  return MODE_CATALOG.filter((m) => {
    if (isStaticItch && m.id === 'online') return false;
    if (m.secretUnlockGate === 'all_bosses' && !includeOva) return false;
    return true;
  });
}

export function getModeCatalogEntry(id: string | null | undefined): ModeCatalogEntry | null {
  if (!id) return null;
  return MODE_BY_ID.get(id as CatalogModeId) ?? null;
}

export function isStandaloneArcadeMode(id: string): id is StandaloneArcadeModeId {
  const entry = MODE_BY_ID.get(id as CatalogModeId);
  return Boolean(entry && entry.launchKind === 'standalone' && entry.id !== 'vampire_survivors');
}

export const SECRET_OVA_MODE_ID: CatalogModeId = 'ova_showcase';

export function sanitizeShelfModeIds(
  raw: unknown,
  isStaticItch = false,
  maxTiles = MAX_SHELF_TILES,
  options: CatalogVisibilityOptions = {},
): CatalogModeId[] {
  const includeOva = options.includeAllBossesSecret === true;
  // Expand Quick Launch cleanly by +1 tile once the secret OVA reward unlocks so no user tile is evicted.
  const effectiveMax = includeOva && maxTiles === MAX_SHELF_TILES ? maxTiles + 1 : maxTiles;
  const safeMax = Math.max(0, Math.floor(effectiveMax));
  if (safeMax === 0) return [];

  const validSet = new Set(getCatalogModes(isStaticItch, options).map((m) => m.id));
  const pinGundam = validSet.has(PERMANENT_SHELF_MODE_ID);
  const pinOva = includeOva && validSet.has(SECRET_OVA_MODE_ID);
  const pinnedCount = (pinGundam ? 1 : 0) + (pinOva ? 1 : 0);
  const nonPinnedCap = Math.max(0, safeMax - pinnedCount);
  const seen = new Set<CatalogModeId>();
  const result: CatalogModeId[] = [];

  const pushUnique = (id: unknown) => {
    if (typeof id !== 'string') return;
    if (pinGundam && id === PERMANENT_SHELF_MODE_ID) return;
    if (pinOva && id === SECRET_OVA_MODE_ID) return;
    if (!validSet.has(id as CatalogModeId)) return;
    const typed = id as CatalogModeId;
    if (seen.has(typed)) return;
    seen.add(typed);
    result.push(typed);
  };

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (result.length >= nonPinnedCap) break;
      pushUnique(item);
    }
  }
  for (const fallback of DEFAULT_SHELF_MODE_IDS) {
    if (result.length >= nonPinnedCap) break;
    pushUnique(fallback);
  }

  if (pinGundam) {
    const southParkIdx = result.indexOf('south_park');
    const vectormonIdx = result.indexOf('vectormon');
    let insertIdx: number;
    if (southParkIdx >= 0 && vectormonIdx > southParkIdx) {
      insertIdx = southParkIdx + 1;
    } else if (southParkIdx >= 0) {
      insertIdx = southParkIdx + 1;
    } else if (vectormonIdx >= 0) {
      insertIdx = vectormonIdx;
    } else {
      insertIdx = Math.min(result.length, 5);
    }
    result.splice(insertIdx, 0, PERMANENT_SHELF_MODE_ID);
  }

  if (pinOva) {
    result.push(SECRET_OVA_MODE_ID);
  }

  return result;
}

export function recordShelfMode(
  current: readonly CatalogModeId[],
  modeId: CatalogModeId,
  isStaticItch = false,
  maxTiles = MAX_SHELF_TILES,
  options: CatalogVisibilityOptions = {},
): CatalogModeId[] {
  return sanitizeShelfModeIds([modeId, ...current], isStaticItch, maxTiles, options);
}

export function loadShelfModeIds(
  isStaticItch = false,
  options: CatalogVisibilityOptions = {},
): CatalogModeId[] {
  try {
    if (typeof window === 'undefined') {
      return sanitizeShelfModeIds(DEFAULT_SHELF_MODE_IDS, isStaticItch, MAX_SHELF_TILES, options);
    }
    const raw = window.localStorage.getItem(SHELF_STORAGE_KEY);
    if (!raw) {
      return sanitizeShelfModeIds(DEFAULT_SHELF_MODE_IDS, isStaticItch, MAX_SHELF_TILES, options);
    }
    return sanitizeShelfModeIds(JSON.parse(raw), isStaticItch, MAX_SHELF_TILES, options);
  } catch {
    return sanitizeShelfModeIds(DEFAULT_SHELF_MODE_IDS, isStaticItch, MAX_SHELF_TILES, options);
  }
}

export function saveShelfModeIds(ids: readonly CatalogModeId[]): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export type ModeGalleryNavDirection = 'left' | 'right' | 'up' | 'down';

export interface ModeGalleryCursor {
  index: number;
  page: number;
}

/**
 * Pure Switch/Arcade-style navigation helper across a paginated grid.
 * Moving left/right wraps smoothly across row and page boundaries;
 * moving up/down steps by column count and wraps cleanly across pages.
 */
export function stepModeGalleryIndex(
  currentIndex: number,
  totalItems: number,
  dir: ModeGalleryNavDirection,
  columns: number,
  pageSize: number,
): ModeGalleryCursor {
  if (totalItems <= 0) {
    return { index: 0, page: 1 };
  }
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const safeCols = Math.max(1, Math.floor(columns));
  const safeCurrent = Math.min(totalItems - 1, Math.max(0, Math.floor(currentIndex)));

  let next = safeCurrent;
  if (dir === 'right') {
    next = (safeCurrent + 1) % totalItems;
  } else if (dir === 'left') {
    next = (safeCurrent - 1 + totalItems) % totalItems;
  } else if (dir === 'down') {
    const candidate = safeCurrent + safeCols;
    if (candidate < totalItems) {
      next = candidate;
    } else {
      const col = safeCurrent % safeCols;
      next = col < totalItems ? col : 0;
    }
  } else {
    const candidate = safeCurrent - safeCols;
    if (candidate >= 0) {
      next = candidate;
    } else {
      const col = safeCurrent % safeCols;
      const lastRowStart = Math.floor((totalItems - 1) / safeCols) * safeCols;
      const wrapped = lastRowStart + col;
      next = wrapped < totalItems ? wrapped : totalItems - 1;
    }
  }

  return {
    index: next,
    page: Math.floor(next / safePageSize) + 1,
  };
}

/**
 * Jumps forward or backward by one full gallery page, wrapping seamlessly
 * while keeping the same card slot offset (clamped on a partial last page).
 */
export function stepModeGalleryPage(
  currentIndex: number,
  totalItems: number,
  delta: -1 | 1,
  pageSize: number,
): ModeGalleryCursor {
  if (totalItems <= 0) {
    return { index: 0, page: 1 };
  }
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const safeCurrent = Math.min(totalItems - 1, Math.max(0, Math.floor(currentIndex)));
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.floor(safeCurrent / safePageSize) + 1;
  const slotOffset = safeCurrent % safePageSize;

  const nextPage = ((currentPage - 1 + delta + totalPages) % totalPages) + 1;
  const nextPageStart = (nextPage - 1) * safePageSize;
  const nextIndex = Math.min(totalItems - 1, nextPageStart + slotOffset);

  return {
    index: nextIndex,
    page: nextPage,
  };
}
