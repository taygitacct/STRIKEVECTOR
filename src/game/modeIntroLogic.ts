import { getModeCatalogEntry, type CatalogModeId } from './modeCatalog.ts';
import type { Finale3DBossId } from '../rendering/finale3DBossManifest.ts';

export type ModeIntroPreference = 'full' | 'quick' | 'off';

export type ModeIntroKind = 'hd3d_mega_sonic' | 'placeholder_card';

export type ModeIntroAudioProfile =
  | 'mega_sonic_hd'
  | 'south_park_paper'
  | 'latent_drift'
  | 'dark_souls'
  | 'cyberpunk'
  | 'retro_chip'
  | 'arcade_pulse'
  | 'clean_chime';

export interface ModeIntroBossSlot {
  bossId: Finale3DBossId;
  catalogId: string;
  displayName: string;
  realName: string;
  isUnlocked: boolean;
  role: 'left_rear' | 'right_front' | 'center_back';
  accentHex: string;
}

export interface ModeIntroPlan {
  modeId: CatalogModeId;
  eligible: boolean;
  shouldPlay: boolean;
  kind: ModeIntroKind;
  durationSec: number;
  title: string;
  kicker: string;
  tagline: string;
  metaItems: string[];
  accentHex: string;
  mattePaper: boolean;
  reducedMotion: boolean;
  audioProfile: ModeIntroAudioProfile;
  bosses: ModeIntroBossSlot[];
}

export const MODE_INTRO_PREF_STORAGE_KEY = 'strikevector_mode_intro_pref_v1';

export const MODE_INTRO_PREF_ORDER: readonly ModeIntroPreference[] = ['full', 'quick', 'off'];

export const MODE_INTRO_PREF_LABELS: Readonly<Record<ModeIntroPreference, string>> = {
  full: 'Full (2–8s)',
  quick: 'Quick (2s)',
  off: 'Off',
};

export const MODE_INTRO_PREF_DESCRIPTIONS: Readonly<Record<ModeIntroPreference, string>> = {
  full: 'Full selection-aware drop-in intros when launching playable modes',
  quick: 'Snappy 2-second launch stings before entering each mode',
  off: 'Skip launch intros and jump straight into mode menus',
};

/** Non-match tools, editors, galleries, and companion modes excluded from drop-in intros. */
export const EXCLUDED_MODE_INTRO_IDS: ReadonlySet<string> = new Set([
  'arena_forge',
  'bongo_boss',
  'training_lab',
  'boss_gallery',
]);

export interface ModeIntroEligibilityContext {
  isDemoMode?: boolean;
  isRetry?: boolean;
  isDeepLink?: boolean;
}

export function sanitizeModeIntroPreference(raw: unknown): ModeIntroPreference {
  if (raw === 'full' || raw === 'quick' || raw === 'off') return raw;
  return 'full';
}

export function loadModeIntroPreference(): ModeIntroPreference {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'full';
    return sanitizeModeIntroPreference(window.localStorage.getItem(MODE_INTRO_PREF_STORAGE_KEY));
  } catch {
    return 'full';
  }
}

export function saveModeIntroPreference(pref: ModeIntroPreference): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(MODE_INTRO_PREF_STORAGE_KEY, sanitizeModeIntroPreference(pref));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function cycleModeIntroPreference(current: ModeIntroPreference): ModeIntroPreference {
  const idx = MODE_INTRO_PREF_ORDER.indexOf(current);
  if (idx < 0) return 'full';
  return MODE_INTRO_PREF_ORDER[(idx + 1) % MODE_INTRO_PREF_ORDER.length] ?? 'full';
}

export function isModeIntroEligible(
  modeId: string | null | undefined,
  ctx: ModeIntroEligibilityContext = {},
): boolean {
  if (!modeId) return false;
  if (ctx.isDemoMode || ctx.isRetry || ctx.isDeepLink) return false;
  if (EXCLUDED_MODE_INTRO_IDS.has(modeId)) return false;
  return Boolean(getModeCatalogEntry(modeId));
}

function hasDefeatedBoss(
  defeated:
    | ReadonlySet<string>
    | ReadonlyArray<string>
    | Readonly<Record<string, unknown>>
    | null
    | undefined,
  catalogId: string,
): boolean {
  if (!defeated) return false;
  if (defeated instanceof Set) return defeated.has(catalogId);
  if (Array.isArray(defeated)) return defeated.includes(catalogId);
  return Boolean((defeated as Readonly<Record<string, unknown>>)[catalogId]);
}

export function resolveMegaSonicIntroBosses(
  defeated:
    | ReadonlySet<string>
    | ReadonlyArray<string>
    | Readonly<Record<string, unknown>>
    | null
    | undefined,
): ModeIntroBossSlot[] {
  const defs: Array<Omit<ModeIntroBossSlot, 'displayName' | 'isUnlocked'>> = [
    {
      bossId: 'sg_boss_eggman',
      catalogId: 'sg_boss_eggman',
      realName: 'Dr. Ivo Eggman',
      role: 'left_rear',
      accentHex: '#f59e0b',
    },
    {
      bossId: 'chaos_zero',
      catalogId: 'sg_boss_chaos_zero',
      realName: 'Chaos Zero',
      role: 'center_back',
      accentHex: '#22d3ee',
    },
    {
      bossId: 'sg_boss_metal_sonic',
      catalogId: 'sg_boss_metal_sonic',
      realName: 'Metal Sonic',
      role: 'right_front',
      accentHex: '#38bdf8',
    },
  ];
  return defs.map((def) => {
    const isUnlocked = hasDefeatedBoss(defeated, def.catalogId);
    return {
      ...def,
      isUnlocked,
      displayName: isUnlocked ? def.realName : '???',
    };
  });
}

function resolveAudioProfile(modeId: CatalogModeId): ModeIntroAudioProfile {
  switch (modeId) {
    case 'mega_sonic':
      return 'mega_sonic_hd';
    case 'south_park':
      return 'south_park_paper';
    case 'latent_drift':
      return 'latent_drift';
    case 'dark_souls':
      return 'dark_souls';
    case 'cyberpunk':
      return 'cyberpunk';
    case 'vectormon':
    case 'vectormon_pvp':
    case 'sega_genesis':
    case 'nintendo':
    case 'ova_showcase':
      return 'retro_chip';
    case 'survival':
    case 'story':
    case 'roguelike':
    case 'coop':
    case 'pvp':
    case 'online':
    case 'vector_brawl':
    case 'vector_chess':
    case 'core_siege':
    case 'draft_arena':
    case 'rhythm':
    case 'boss_play':
    case 'vampire_survivors':
      return 'arcade_pulse';
    default:
      return 'clean_chime';
  }
}

function resolveFullDurationSec(modeId: CatalogModeId, group: string): number {
  if (modeId === 'mega_sonic') return 5.8;
  if (
    modeId === 'dark_souls' ||
    modeId === 'south_park' ||
    modeId === 'vectormon' ||
    modeId === 'vampire_survivors'
  ) {
    return 3.4;
  }
  if (group === 'themed' || modeId === 'story' || modeId === 'roguelike' || modeId === 'latent_drift') {
    return 3.0;
  }
  return 2.6;
}

export interface ResolveModeIntroPlanInput extends ModeIntroEligibilityContext {
  modeId: string | null | undefined;
  preference: ModeIntroPreference;
  isReducedFlashing?: boolean;
  prefersReducedMotion?: boolean;
  defeatedBossIds?:
    | ReadonlySet<string>
    | ReadonlyArray<string>
    | Readonly<Record<string, unknown>>
    | null;
  selectionMeta?: ReadonlyArray<string>;
}

export function resolveModeIntroPlan(input: ResolveModeIntroPlanInput): ModeIntroPlan {
  const entry = input.modeId ? getModeCatalogEntry(input.modeId) : null;
  const reducedMotion = Boolean(input.isReducedFlashing || input.prefersReducedMotion);

  if (!entry || !isModeIntroEligible(entry.id, input)) {
    return {
      modeId: (entry?.id ?? 'survival') as CatalogModeId,
      eligible: false,
      shouldPlay: false,
      kind: 'placeholder_card',
      durationSec: 0,
      title: entry?.title ?? '',
      kicker: entry?.groupLabel ?? '',
      tagline: entry?.tagline ?? '',
      metaItems: [],
      accentHex: entry?.accentHex ?? '#38bdf8',
      mattePaper: entry?.id === 'south_park',
      reducedMotion,
      audioProfile: 'clean_chime',
      bosses: [],
    };
  }

  const mattePaper = entry.id === 'south_park';
  const isFlagshipMegaSonic = entry.id === 'mega_sonic';
  const rawMeta = [
    ...entry.meta.split('·').map((s) => s.trim()),
    ...(input.selectionMeta ?? []).map((s) => s.trim()),
  ].filter(Boolean);
  const metaItems = Array.from(new Set(rawMeta)).slice(0, 4);

  const pref = sanitizeModeIntroPreference(input.preference);
  const durationSec =
    pref === 'off'
      ? 0
      : pref === 'quick'
        ? 2.0
        : resolveFullDurationSec(entry.id, entry.group);

  if (isFlagshipMegaSonic) {
    return {
      modeId: entry.id,
      eligible: true,
      shouldPlay: pref !== 'off',
      kind: 'hd3d_mega_sonic',
      durationSec,
      title: entry.title,
      kicker: 'Special Edition',
      tagline: 'Three-act gauntlet against Eggman, Chaos Zero, and Metal Sonic.',
      metaItems: ['3-Act Rush', 'HD 3D Showcase', ...(input.selectionMeta ?? [])].filter(Boolean).slice(0, 4),
      accentHex: '#38bdf8',
      mattePaper: false,
      reducedMotion,
      audioProfile: 'mega_sonic_hd',
      bosses: resolveMegaSonicIntroBosses(input.defeatedBossIds),
    };
  }

  return {
    modeId: entry.id,
    eligible: true,
    shouldPlay: pref !== 'off',
    kind: 'placeholder_card',
    durationSec,
    title: entry.title,
    kicker: entry.groupLabel,
    tagline: entry.tagline,
    metaItems,
    accentHex: mattePaper ? '#cbd5e1' : entry.accentHex,
    mattePaper,
    reducedMotion,
    audioProfile: resolveAudioProfile(entry.id),
    bosses: [],
  };
}
