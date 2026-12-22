import type { BossCatalogEntry, BossCompendiumState } from './bossCatalog.ts';

export type OvaEditionId =
  | 'beach'
  | 'nightclub'
  | 'gym'
  | 'vampire'
  | 'royalty'
  | 'magical_girl'
  | 'cyber_mage';

export type OvaViewMode = 'card' | 'sprite' | 'rig' | '3d';

export type OvaVhsIntensity = 'off' | 'subtle' | 'strong';

export type OvaCategoryFilter = 'all' | 'vtuber' | 'streamer' | 'anime' | 'favorites';

export type OvaCreatorCategory = 'vtuber' | 'streamer' | 'anime';

export type OvaMotifKind =
  | 'waves'
  | 'spotlights'
  | 'court'
  | 'crescent'
  | 'heraldry'
  | 'prism'
  | 'sigil';

export interface OvaEditionDef {
  id: OvaEditionId;
  plateNumber: string;
  label: string;
  shortLabel: string;
  group: 'modern' | 'fantasy';
  accentHex: string;
  secondaryHex: string;
  backdropTopHex: string;
  backdropBottomHex: string;
  motif: OvaMotifKind;
  wardrobeSummary: string;
  moodNote: string;
}

export interface OvaCreatorProfile {
  id: string;
  indexLabel: string;
  displayName: string;
  category: OvaCreatorCategory;
  platformTag: string;
  accentHex: string;
  secondaryHex: string;
  ovaTagline: string;
  linerNote: string;
  /** Optional motif badge label rendered cleanly on placeholder plates. */
  emblemLabel: string;
  /** Whether a classic oil-painting bonus plate exists in Boss Gallery. */
  hasClassicOil?: boolean;
}

export interface OvaCharacterCapabilities {
  hasCardPlaceholder: true;
  hasBespokeSprite: boolean;
  hasRig: true;
  has3DModel: boolean;
  hasClassicOil: boolean;
}

export interface OvaCatalogSlot {
  key: string;
  characterId: string;
  editionId: OvaEditionId;
  dropInPath: string;
  caption: string;
}

export interface OvaSaveState {
  version: 1;
  favorites: string[];
  lastCharacterId: string;
  lastEditionId: OvaEditionId;
  preferredViewMode: OvaViewMode;
  vhsIntensity: OvaVhsIntensity;
  showEditionBackdropBehindModels: boolean;
  unlockBannerSeen: boolean;
}

export interface OvaUnlockProgress {
  unlocked: boolean;
  defeatedCount: number;
  totalCount: number;
}

export const OVA_STORAGE_KEY = 'strikevector_ova_showcase_v1';

export const OVA_VIEW_MODE_ORDER: readonly OvaViewMode[] = ['card', 'sprite', 'rig', '3d'];

export const OVA_VIEW_MODE_LABELS: Readonly<Record<OvaViewMode, string>> = {
  card: 'Card',
  sprite: 'Sprite',
  rig: 'Rig',
  '3d': '3D',
};

export const OVA_VHS_ORDER: readonly OvaVhsIntensity[] = ['off', 'subtle', 'strong'];

export const OVA_VHS_LABELS: Readonly<Record<OvaVhsIntensity, string>> = {
  off: 'Off',
  subtle: 'Subtle',
  strong: 'Strong',
};

export const OVA_EDITIONS: readonly OvaEditionDef[] = [
  {
    id: 'beach',
    plateNumber: '01',
    label: 'Beach Special',
    shortLabel: 'Beach',
    group: 'modern',
    accentHex: '#fb7185',
    secondaryHex: '#22d3ee',
    backdropTopHex: '#1f2340',
    backdropBottomHex: '#0d1f2d',
    motif: 'waves',
    wardrobeSummary: 'Resort bikini & sunset boardwalk summer attire',
    moodNote: 'Classic midsummer OVA beach episode bathed in golden surf spray and pastel horizon arcs.',
  },
  {
    id: 'nightclub',
    plateNumber: '02',
    label: 'Nightclub VIP',
    shortLabel: 'Nightclub',
    group: 'modern',
    accentHex: '#e879f9',
    secondaryHex: '#fbbf24',
    backdropTopHex: '#1c1028',
    backdropBottomHex: '#0c0d18',
    motif: 'spotlights',
    wardrobeSummary: 'Fitted flashy evening wear & metallic club accents',
    moodNote: 'After-hours Shibuya lounge framing with sweeping cel spotlights and champagne rim highlights.',
  },
  {
    id: 'gym',
    plateNumber: '03',
    label: 'Athletic Session',
    shortLabel: 'Gym',
    group: 'modern',
    accentHex: '#a3e635',
    secondaryHex: '#38bdf8',
    backdropTopHex: '#14201f',
    backdropBottomHex: '#0d121a',
    motif: 'court',
    wardrobeSummary: 'Modern workout bralette & spandex athletic shorts',
    moodNote: 'Crisp studio fitness lookbook framing with bold geometric court lines and high-key keylines.',
  },
  {
    id: 'vampire',
    plateNumber: '04',
    label: 'Vampire Court',
    shortLabel: 'Vampire',
    group: 'fantasy',
    accentHex: '#f43f5e',
    secondaryHex: '#e2e8f0',
    backdropTopHex: '#24101c',
    backdropBottomHex: '#0d0b14',
    motif: 'crescent',
    wardrobeSummary: 'Crimson velvet & silver nocturnal court attire',
    moodNote: 'Silken moonlight balcony study inspired by late-90s supernatural OVA night-court illustrations.',
  },
  {
    id: 'royalty',
    plateNumber: '05',
    label: 'Sovereign Royalty',
    shortLabel: 'Royalty',
    group: 'fantasy',
    accentHex: '#facc15',
    secondaryHex: '#60a5fa',
    backdropTopHex: '#1b1b32',
    backdropBottomHex: '#100e17',
    motif: 'heraldry',
    wardrobeSummary: 'Gilded crown, silk mantle & sovereign evening gown',
    moodNote: 'Grand palace portrait spread framed with arched gold filigree and rich velvet chiaroscuro.',
  },
  {
    id: 'magical_girl',
    plateNumber: '06',
    label: 'Magical Girl',
    shortLabel: 'Magical',
    group: 'fantasy',
    accentHex: '#f472b6',
    secondaryHex: '#7dd3fc',
    backdropTopHex: '#251738',
    backdropBottomHex: '#121327',
    motif: 'prism',
    wardrobeSummary: 'Ribboned prism outfit, star emblem & transformation wand',
    moodNote: 'Bright cel-painted transformation plate with swirling pastel ribbons and star-prism halo geometry.',
  },
  {
    id: 'cyber_mage',
    plateNumber: '07',
    label: 'Cyber-Mage OVA',
    shortLabel: 'Cyber-Mage',
    group: 'fantasy',
    accentHex: '#2dd4bf',
    secondaryHex: '#a78bfa',
    backdropTopHex: '#0e222a',
    backdropBottomHex: '#0b0e19',
    motif: 'sigil',
    wardrobeSummary: 'Sleek spell-circuit coat, visor & arcane holo-gloves',
    moodNote: 'Early-2000s sci-fantasy sorceress study pairing crisp ink linework with floating geometric runes.',
  },
];

export const OVA_EDITION_BY_ID: Readonly<Record<OvaEditionId, OvaEditionDef>> = {
  beach: OVA_EDITIONS[0]!,
  nightclub: OVA_EDITIONS[1]!,
  gym: OVA_EDITIONS[2]!,
  vampire: OVA_EDITIONS[3]!,
  royalty: OVA_EDITIONS[4]!,
  magical_girl: OVA_EDITIONS[5]!,
  cyber_mage: OVA_EDITIONS[6]!,
};

export const OVA_CREATOR_GIRLS: readonly OvaCreatorProfile[] = [
  {
    id: 'ironmouse',
    indexLabel: '01',
    displayName: 'Ironmouse',
    category: 'vtuber',
    platformTag: 'Twitch · VTuber',
    accentHex: '#ec4899',
    secondaryHex: '#f9a8d4',
    ovaTagline: 'Operatic chaos in satin pink and stage lights.',
    linerNote: 'Featured opener plate celebrating vocal firepower, impish wings, and unmistakable crimson-pink palette balance.',
    emblemLabel: 'Bell & Wings',
    hasClassicOil: true,
  },
  {
    id: 'zentreya',
    indexLabel: '02',
    displayName: 'Zentreya',
    category: 'vtuber',
    platformTag: 'Twitch · VTuber',
    accentHex: '#ef4444',
    secondaryHex: '#fb923c',
    ovaTagline: 'Chrome angles softened by sunset dragon heat.',
    linerNote: 'Bold crimson silhouette lines built around high-contrast cyber plating and warm ember highlights.',
    emblemLabel: 'Dragon Crest',
  },
  {
    id: 'shylily',
    indexLabel: '03',
    displayName: 'Shylily',
    category: 'vtuber',
    platformTag: 'Twitch · VTuber',
    accentHex: '#38bdf8',
    secondaryHex: '#e2e8f0',
    ovaTagline: 'Sharp orca contrast gliding across cool cel seas.',
    linerNote: 'Clean monochrome ink framing paired with shimmering ice-blue rim tones and coastal summer energy.',
    emblemLabel: 'Orca Fin',
  },
  {
    id: 'mori_calliope',
    indexLabel: '04',
    displayName: 'Mori Calliope',
    category: 'vtuber',
    platformTag: 'YouTube · VTuber',
    accentHex: '#f43f5e',
    secondaryHex: '#fda4af',
    ovaTagline: 'Velvet poise and late-night lyrical cool.',
    linerNote: 'Tall editorial framing leaning into dramatic cape diagonals, warm rose ink, and quiet confidence.',
    emblemLabel: 'Crescent Scythe',
  },
  {
    id: 'gawr_gura',
    indexLabel: '05',
    displayName: 'Gawr Gura',
    category: 'vtuber',
    platformTag: 'YouTube · VTuber',
    accentHex: '#38bdf8',
    secondaryHex: '#bae6fd',
    ovaTagline: 'Playful coastal energy with sparkling cerulean motion.',
    linerNote: 'Compact breezy framing balancing ocean teal gradients with crisp white summer highlights.',
    emblemLabel: 'Trident Wave',
  },
  {
    id: 'dokibird',
    indexLabel: '06',
    displayName: 'Dokibird',
    category: 'vtuber',
    platformTag: 'YouTube / Twitch · VTuber',
    accentHex: '#facc15',
    secondaryHex: '#a855f7',
    ovaTagline: 'Sun-gold bravado with a mischief grin.',
    linerNote: 'Dynamic three-quarter lookbook pose combining warm amber highlights with royal plum contrast.',
    emblemLabel: 'Gold Trophy',
  },
  {
    id: 'filian',
    indexLabel: '07',
    displayName: 'Filian',
    category: 'vtuber',
    platformTag: 'Twitch · VTuber',
    accentHex: '#c084fc',
    secondaryHex: '#f8fafc',
    ovaTagline: 'Weightless kinetic energy ready to leap off-page.',
    linerNote: 'Currently the sole creator girl featuring a full interactive 3D PBR flagship model alongside live 2D sprite and rig views.',
    emblemLabel: 'Star Clips',
  },
  {
    id: 'valkyrae',
    indexLabel: '08',
    displayName: 'Valkyrae',
    category: 'streamer',
    platformTag: 'YouTube / Twitch',
    accentHex: '#fb7185',
    secondaryHex: '#fecdd3',
    ovaTagline: 'Crimson keylights and commanding runway poise.',
    linerNote: 'High-contrast magazine cover framing anchored by ruby accents and clean architectural backdrops.',
    emblemLabel: 'Sunburst Crown',
  },
  {
    id: 'pokimane',
    indexLabel: '09',
    displayName: 'Pokimane',
    category: 'streamer',
    platformTag: 'Twitch / YouTube',
    accentHex: '#c084fc',
    secondaryHex: '#f472b6',
    ovaTagline: 'Effortless lavender calm with glossy studio sheen.',
    linerNote: 'Soft pastel cel grading and rounded star motifs inspired by classic early-2000s broadcast bumpers.',
    emblemLabel: 'Cozy Halo',
  },
  {
    id: 'emiru',
    indexLabel: '10',
    displayName: 'Emiru',
    category: 'streamer',
    platformTag: 'Twitch',
    accentHex: '#f472b6',
    secondaryHex: '#c084fc',
    ovaTagline: 'Ribboned cosplay polish straight from an OVA cover.',
    linerNote: 'Delicate inkwork framing pastel rose and lilac tones tailored to magical-girl and fantasy editions.',
    emblemLabel: 'Silk Ribbon',
  },
  {
    id: 'fuslie',
    indexLabel: '11',
    displayName: 'Fuslie',
    category: 'streamer',
    platformTag: 'YouTube / Twitch',
    accentHex: '#fb7185',
    secondaryHex: '#fde047',
    ovaTagline: 'Showstopper sparkle with acoustic warmth.',
    linerNote: 'Upbeat coral-and-gold color blocking capturing late-night club lights and spotlight charisma.',
    emblemLabel: 'Acoustic Star',
  },
  {
    id: 'shoeonhead',
    indexLabel: '12',
    displayName: 'Shoe0nHead',
    category: 'streamer',
    platformTag: 'YouTube',
    accentHex: '#f43f5e',
    secondaryHex: '#94a3b8',
    ovaTagline: 'Cool monochrome edge sharpened with cherry red.',
    linerNote: 'Minimalist charcoal-and-crimson poster composition echoing retro noir OVA intermission cards.',
    emblemLabel: 'Crimson Frame',
  },
  {
    id: 'cp_boss_rebecca',
    indexLabel: '13',
    displayName: 'Rebecca',
    category: 'anime',
    platformTag: 'Cyberpunk: Edgerunners S1',
    accentHex: '#ff3b9a',
    secondaryHex: '#3ee6c4',
    ovaTagline: 'Pint-sized mayhem, giant chrome hands, full recoil.',
    linerNote: 'High-voltage Night City bonus plate honoring mint twin-tails, red-and-cyan cyberware gauntlets, pink ink, and Guts.',
    emblemLabel: 'Guts & Chrome',
  },
];

export const OVA_CREATOR_BY_ID: Readonly<Record<string, OvaCreatorProfile>> = Object.fromEntries(
  OVA_CREATOR_GIRLS.map((girl) => [girl.id, girl]),
);

export const OVA_SLOT_COUNT = OVA_CREATOR_GIRLS.length * OVA_EDITIONS.length;

export function makeOvaSlotKey(characterId: string, editionId: OvaEditionId): string {
  return `${characterId}:${editionId}`;
}

export function getOvaPortraitDropInPath(characterId: string, editionId: OvaEditionId): string {
  return `./assets/ova/${characterId}/${editionId}.png`;
}

export function getOvaCatalogSlot(characterId: string, editionId: OvaEditionId): OvaCatalogSlot {
  const creator = OVA_CREATOR_BY_ID[characterId];
  const edition = OVA_EDITION_BY_ID[editionId];
  return {
    key: makeOvaSlotKey(characterId, editionId),
    characterId,
    editionId,
    dropInPath: getOvaPortraitDropInPath(characterId, editionId),
    caption: creator && edition
      ? `${creator.displayName} — ${edition.label} · ${edition.wardrobeSummary}`
      : 'OVA Showcase Portrait Slot',
  };
}

export function getAllOvaCatalogSlots(): OvaCatalogSlot[] {
  const out: OvaCatalogSlot[] = [];
  for (const girl of OVA_CREATOR_GIRLS) {
    for (const edition of OVA_EDITIONS) {
      out.push(getOvaCatalogSlot(girl.id, edition.id));
    }
  }
  return out;
}

/**
 * Pure Boss Vault completion gate: unlocks the secret OVA Showcase only when
 * every standard (non-`easter_egg`) boss in the catalog has at least 1 kill.
 */
export function getOvaUnlockProgress(
  compendium: Pick<BossCompendiumState, 'defeated'> | null | undefined,
  catalog: readonly Pick<BossCatalogEntry, 'id' | 'kind'>[],
): OvaUnlockProgress {
  const standardBosses = catalog.filter((entry) => entry.kind !== 'easter_egg');
  const totalCount = standardBosses.length;
  if (totalCount === 0) {
    return { unlocked: false, defeatedCount: 0, totalCount: 0 };
  }
  const defeatedMap = compendium?.defeated ?? {};
  let defeatedCount = 0;
  for (const entry of standardBosses) {
    if ((defeatedMap[entry.id]?.kills ?? 0) > 0) {
      defeatedCount += 1;
    }
  }
  return {
    unlocked: defeatedCount >= totalCount,
    defeatedCount,
    totalCount,
  };
}

export function isOvaShowcaseUnlocked(
  compendium: Pick<BossCompendiumState, 'defeated'> | null | undefined,
  catalog: readonly Pick<BossCatalogEntry, 'id' | 'kind'>[],
): boolean {
  return getOvaUnlockProgress(compendium, catalog).unlocked;
}

export function resolveOvaViewMode(
  requested: OvaViewMode,
  caps: Pick<OvaCharacterCapabilities, 'has3DModel'>,
): OvaViewMode {
  if (requested === '3d' && !caps.has3DModel) {
    return 'card';
  }
  return requested;
}

export function getOvaDefaultSave(): OvaSaveState {
  return {
    version: 1,
    favorites: [],
    lastCharacterId: OVA_CREATOR_GIRLS[0]!.id,
    lastEditionId: OVA_EDITIONS[0]!.id,
    preferredViewMode: 'card',
    vhsIntensity: 'subtle',
    showEditionBackdropBehindModels: true,
    unlockBannerSeen: false,
  };
}

export function sanitizeOvaSave(raw: unknown): OvaSaveState {
  const def = getOvaDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;

  const validSlotKeys = new Set<string>();
  for (const girl of OVA_CREATOR_GIRLS) {
    for (const edition of OVA_EDITIONS) {
      validSlotKeys.add(makeOvaSlotKey(girl.id, edition.id));
    }
  }

  const favorites: string[] = [];
  if (Array.isArray(obj.favorites)) {
    const seen = new Set<string>();
    for (const item of obj.favorites) {
      if (typeof item === 'string' && validSlotKeys.has(item) && !seen.has(item)) {
        seen.add(item);
        favorites.push(item);
      }
    }
  }

  const lastCharacterId =
    typeof obj.lastCharacterId === 'string' && OVA_CREATOR_BY_ID[obj.lastCharacterId]
      ? obj.lastCharacterId
      : def.lastCharacterId;

  const lastEditionId =
    typeof obj.lastEditionId === 'string' &&
    OVA_EDITIONS.some((e) => e.id === obj.lastEditionId)
      ? (obj.lastEditionId as OvaEditionId)
      : def.lastEditionId;

  const preferredViewMode: OvaViewMode =
    obj.preferredViewMode === 'card' ||
    obj.preferredViewMode === 'sprite' ||
    obj.preferredViewMode === 'rig' ||
    obj.preferredViewMode === '3d'
      ? obj.preferredViewMode
      : def.preferredViewMode;

  const vhsIntensity: OvaVhsIntensity =
    obj.vhsIntensity === 'off' || obj.vhsIntensity === 'subtle' || obj.vhsIntensity === 'strong'
      ? obj.vhsIntensity
      : def.vhsIntensity;

  const showEditionBackdropBehindModels =
    typeof obj.showEditionBackdropBehindModels === 'boolean'
      ? obj.showEditionBackdropBehindModels
      : def.showEditionBackdropBehindModels;

  const unlockBannerSeen = obj.unlockBannerSeen === true;

  return {
    version: 1,
    favorites,
    lastCharacterId,
    lastEditionId,
    preferredViewMode,
    vhsIntensity,
    showEditionBackdropBehindModels,
    unlockBannerSeen,
  };
}

export function toggleOvaFavorite(save: OvaSaveState, slotKey: string): OvaSaveState {
  const exists = save.favorites.includes(slotKey);
  const favorites = exists
    ? save.favorites.filter((k) => k !== slotKey)
    : [...save.favorites, slotKey];
  return { ...save, favorites };
}

export function mergeOvaSaves(base: OvaSaveState, incoming: OvaSaveState): OvaSaveState {
  const favSet = new Set<string>([...base.favorites, ...incoming.favorites]);
  return sanitizeOvaSave({
    ...incoming,
    favorites: Array.from(favSet),
    unlockBannerSeen: base.unlockBannerSeen || incoming.unlockBannerSeen,
  });
}

export function loadOvaSave(): OvaSaveState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return getOvaDefaultSave();
    }
    const raw = window.localStorage.getItem(OVA_STORAGE_KEY);
    if (!raw) return getOvaDefaultSave();
    return sanitizeOvaSave(JSON.parse(raw));
  } catch {
    return getOvaDefaultSave();
  }
}

export function saveOvaSave(state: OvaSaveState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(OVA_STORAGE_KEY, JSON.stringify(sanitizeOvaSave(state)));
  } catch {
    // Ignore private-mode or quota errors
  }
}
