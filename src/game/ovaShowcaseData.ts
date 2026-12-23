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
  /** Origin roster ('boss' defaults to BOSS_CATALOG; 'hero' lives in THEMED_UNIVERSES). */
  source?: 'boss' | 'hero';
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
    ovaTagline: 'Pint-sized mayhem, human hands, full recoil.',
    linerNote: 'High-voltage Night City bonus plate honoring mint twin-tails, slender tattooed human arms with punk wrist cuffs, pink ink, and Guts.',
    emblemLabel: 'Guts & Ink',
  },
  {
    id: 'cp_boss_songbird',
    indexLabel: '14',
    displayName: 'Songbird',
    category: 'anime',
    platformTag: 'Cyberpunk 2077: Phantom Liberty',
    accentHex: '#f43f5e',
    secondaryHex: '#22d3ee',
    ovaTagline: 'Crimson evening tech with a Blackwall pulse.',
    linerNote: 'High-contrast netrunner showcase highlighting exposed chrome spine hardware, cyan holo hair streaks, and the floating Blackwall breach diamond.',
    emblemLabel: 'Blackwall Prism',
  },
  {
    id: 'cp_boss_rogue',
    indexLabel: '15',
    displayName: 'Rogue',
    category: 'anime',
    platformTag: 'Cyberpunk 2077',
    accentHex: '#facc15',
    secondaryHex: '#b91c1c',
    ovaTagline: 'Queen of the Afterlife, forged in gold and leather.',
    linerNote: 'Noir Night City poster study pairing swept platinum hair, aviator shades, a cropped Afterlife moto jacket, and silenced Liberty chrome.',
    emblemLabel: 'Afterlife Crown',
  },
  {
    id: 'cp_boss_kiwi',
    indexLabel: '16',
    displayName: 'Kiwi',
    category: 'anime',
    platformTag: 'Cyberpunk: Edgerunners S1',
    accentHex: '#22d3ee',
    secondaryHex: '#e11d48',
    ovaTagline: 'Razor bob, cold ICE, and smoke behind the mask.',
    linerNote: 'Cool midnight netrunner plate framing a sharp magenta bob, cyan-vented cyber jaw mask, draped off-shoulder coat, and floating ICE cube.',
    emblemLabel: 'Cold ICE',
  },
  {
    id: 'kny_boss_shinobu',
    indexLabel: '17',
    displayName: 'Shinobu Kocho',
    category: 'anime',
    platformTag: 'Demon Slayer · Hashira',
    accentHex: '#c084fc',
    secondaryHex: '#5eead4',
    ovaTagline: 'A gentle smile concealing a wisteria-tipped stinger.',
    linerNote: 'Soft lilac-and-teal butterfly showcase celebrating her twin butterfly clip, scalloped wing haori, and needle Nichirin blade.',
    emblemLabel: 'Butterfly Fang',
  },
  {
    id: 'csm_boss_quanxi',
    indexLabel: '18',
    displayName: 'Quanxi',
    category: 'anime',
    platformTag: 'Chainsaw Man · Public Safety',
    accentHex: '#38bdf8',
    secondaryHex: '#e2e8f0',
    ovaTagline: 'Platinum ponytail, cold poise, lethal velocity.',
    linerNote: 'Sharp monochrome-and-ice collector plate pairing her black eyepatch, tailored blazer, curved dao katana, and glowing crossbow arcs.',
    emblemLabel: 'Crossbow Edge',
  },
  {
    id: 'bl_boss_unohana',
    indexLabel: '19',
    displayName: 'Yachiru Unohana',
    category: 'anime',
    platformTag: 'Bleach: TYBW',
    accentHex: '#ef4444',
    secondaryHex: '#f8fafc',
    ovaTagline: 'Fourth Division grace forged from the First Kenpachi.',
    linerNote: 'Stark crimson-and-ivory ink plate contrasting her serene braided poise, white Captain haori, and swirling Bankai Minazuki arc.',
    emblemLabel: 'First Kenpachi',
  },
  {
    id: 'arc_boss_ambessa',
    indexLabel: '20',
    displayName: 'Ambessa Medarda',
    category: 'anime',
    platformTag: 'Arcane S2 · Noxus',
    accentHex: '#f97316',
    secondaryHex: '#f59e0b',
    ovaTagline: 'Iron will, crimson wolf mantle, twin Drakehounds.',
    linerNote: 'Commanding Noxian bronze-and-gold plate showcasing silver-streaked war braids, furred wolf armor, and ember-edged chain blades.',
    emblemLabel: 'Wolf of Noxus',
  },
  {
    id: 'arc_boss_leblanc_echo',
    indexLabel: '21',
    displayName: 'Black Rose Deceiver',
    category: 'anime',
    platformTag: 'Arcane S2 · Black Rose',
    accentHex: '#f43f5e',
    secondaryHex: '#facc15',
    ovaTagline: 'Every shadow wears a gilded crown and a scarlet thorn.',
    linerNote: 'Velvet obsidian-and-rose showcase featuring her jagged golden crown, blooming rose mantle emblem, and illusion staff.',
    emblemLabel: 'Black Rose',
  },
  {
    id: 'hd_boss_hecate',
    indexLabel: '22',
    displayName: 'Headmistress Hecate',
    category: 'anime',
    platformTag: 'Hades II · Crossroads',
    accentHex: '#4ade80',
    secondaryHex: '#facc15',
    ovaTagline: 'Moonlit witchery beneath a sweeping emerald brim.',
    linerNote: 'Twilight Crossroads poster framing her giant crescent-banded witch hat, triple-moon halo, and twin blazing Umbral Flame torches.',
    emblemLabel: 'Triple Moon',
  },
  {
    id: 'hh_boss_carmilla',
    indexLabel: '23',
    displayName: 'Carmilla Carmine',
    category: 'anime',
    platformTag: 'Hazbin Hotel · Overlord',
    accentHex: '#f43f5e',
    secondaryHex: '#67e8f9',
    ovaTagline: 'Ballet poise sharpened with angelic steel.',
    linerNote: 'High-contrast crimson-and-silver collector plate featuring twin striped hair horns and gleaming cyan blade heels.',
    emblemLabel: 'Angelic Pointe',
  },
  {
    id: 'hh_boss_rosie',
    indexLabel: '24',
    displayName: 'Rosie',
    category: 'anime',
    platformTag: 'Hazbin Hotel · Cannibal Town',
    accentHex: '#fb7185',
    secondaryHex: '#fff5f5',
    ovaTagline: 'Edwardian charm beneath a crown of crimson roses.',
    linerNote: 'Vintage parlor-rose plate showcasing her wide feathered sun-hat, hollow cartoon eyes, ruffled parasol, and bustle bow.',
    emblemLabel: 'Crimson Parlor',
  },
  {
    id: 'hd_boss_eris',
    indexLabel: '25',
    displayName: 'Eris',
    category: 'anime',
    platformTag: 'Hades II · Strife Incarnate',
    accentHex: '#f43f5e',
    secondaryHex: '#facc15',
    ovaTagline: 'Tattered crow wings, golden apple, heavy fire.',
    linerNote: 'Electric twilight showcase highlighting her spiky magenta-black hair, Discord apple emblem, and blazing Rail of Adamant.',
    emblemLabel: 'Apple of Discord',
  },
  {
    id: 'cp_boss_misty',
    indexLabel: '26',
    displayName: 'Misty Olszewski',
    category: 'anime',
    platformTag: 'Cyberpunk 2077 · Esoterica',
    accentHex: '#c084fc',
    secondaryHex: '#facc15',
    ovaTagline: 'Starlight tarot beneath Night City neon.',
    linerNote: 'Mystic Esoterica plate featuring her spiky platinum mullet, smudged goth eyeliner, violet crescent capelet, and orbiting Major Arcana cards.',
    emblemLabel: 'Major Arcana',
  },
  {
    id: 'csm_boss_falling',
    indexLabel: '27',
    displayName: 'Falling Devil',
    category: 'anime',
    platformTag: 'Chainsaw Man · Primal Fear',
    accentHex: '#f97316',
    secondaryHex: '#7f1d1d',
    ovaTagline: 'Reverse-gravity haute cuisine with a sharp edge.',
    linerNote: 'Surreal bistro-noir collector plate showcasing her hovering porcelain head, crisp double-breasted chef apron, burgundy wings, and gleaming cleaver.',
    emblemLabel: 'Gravity Chef',
  },
  {
    id: 'jjk_boss_uraume',
    indexLabel: '28',
    displayName: 'Uraume',
    category: 'anime',
    platformTag: 'Jujutsu Kaisen · Frost Calm',
    accentHex: '#7dd3fc',
    secondaryHex: '#be123c',
    ovaTagline: 'Quiet winter serenity edged in crimson.',
    linerNote: 'Glacial monochrome showcase highlighting her asymmetrical icy-white bob, signature crimson side streak, draped monk robe, and swirling Frost Calm shards.',
    emblemLabel: 'Frost Calm',
  },
  {
    id: 'cp_boss_panam',
    indexLabel: '29',
    displayName: 'Panam Palmer',
    category: 'anime',
    platformTag: 'Cyberpunk 2077 · Aldecaldos',
    accentHex: '#f59e0b',
    secondaryHex: '#dc2626',
    ovaTagline: 'Badlands grit, red bandana, and Overwatch range.',
    linerNote: 'Sun-scorched nomad plate showcasing her messy dark ponytail, crimson headband, cropped amber Aldecaldos jacket, and silenced Overwatch sniper.',
    emblemLabel: 'Aldecaldo Ace',
  },
  {
    id: 'cp_boss_judy',
    indexLabel: '30',
    displayName: 'Judy Alvarez',
    category: 'anime',
    platformTag: 'Cyberpunk 2077 · The Mox',
    accentHex: '#ec4899',
    secondaryHex: '#38bdf8',
    ovaTagline: 'Neon braindance craft tuned to electric green.',
    linerNote: 'Midnight Lizzy’s showcase framing her asymmetrical green-and-pink bob, glowing cyan BD wreath, sleeve ink, slate overalls, and holographic data shard.',
    emblemLabel: 'BD Virtuoso',
  },
  {
    id: 'cp_boss_dorio',
    indexLabel: '31',
    displayName: 'Dorio',
    category: 'anime',
    platformTag: 'Cyberpunk: Edgerunners S1',
    accentHex: '#a855f7',
    secondaryHex: '#f97316',
    ovaTagline: 'Heavy chrome loyalty at the heart of Maine’s crew.',
    linerNote: 'Bold Night City tribute featuring her canon burgundy ponytail, cropped plum bomber jacket, athletic stance, and massive orange-piston Gorilla Arms.',
    emblemLabel: 'Chrome Anchor',
  },
  {
    id: 'csm_boss_makima',
    indexLabel: '32',
    displayName: 'Makima',
    category: 'anime',
    platformTag: 'Chainsaw Man · Control Devil',
    accentHex: '#dc2626',
    secondaryHex: '#facc15',
    ovaTagline: 'Quiet poise, golden rings, and absolute command.',
    linerNote: 'High-contrast Public Safety dossier highlighting her coral-auburn braid, concentric golden Control Devil eyes, open coat drape, and crimson chains.',
    emblemLabel: 'Control Halo',
  },
  {
    id: 'csm_boss_reze_bomb',
    indexLabel: '33',
    displayName: 'Reze',
    category: 'anime',
    platformTag: 'Chainsaw Man · Bomb Girl',
    accentHex: '#f97316',
    secondaryHex: '#6366f1',
    ovaTagline: 'A pulled pin, sparkling fuse, and summer fireworks.',
    linerNote: 'Dual-mood showcase pairing her angular Bomb Devil torpedo helm and fin skirt with her deep-violet poolside shiny alternate and grenade-pin choker.',
    emblemLabel: 'Detonation Pin',
  },
  {
    id: 'arc_boss_jinx_boss',
    indexLabel: '34',
    displayName: 'Jinx',
    category: 'anime',
    platformTag: 'Arcane · The Loose Cannon',
    accentHex: '#ff2a85',
    secondaryHex: '#00b4d8',
    ovaTagline: 'Electric-cyan braids, pink chaos, and Fishbones.',
    linerNote: 'Neon Zaun cover plate featuring her floor-length braided pigtails, cloud ink, glowing shimmer eyes, X-harness crop top, and shark rocket launcher.',
    emblemLabel: 'Fishbones',
  },
  {
    id: 'arc_boss_sevika_boss',
    indexLabel: '35',
    displayName: 'Sevika',
    category: 'anime',
    platformTag: 'Arcane · Zaun Heavyweight',
    accentHex: '#a855f7',
    secondaryHex: '#facc15',
    ovaTagline: 'Undercut grit, heavy chrome, and lucky jackpot reels.',
    linerNote: 'Hard-edged Zaun portrait highlighting her brow scar, cropped burgundy jacket, taped right forearm, and Jinx-built spinning Slot-Machine left arm.',
    emblemLabel: 'Jackpot Arm',
  },
  {
    id: 'hh_boss_velvette',
    indexLabel: '36',
    displayName: 'Velvette',
    category: 'anime',
    platformTag: 'Hazbin Hotel · The Vees',
    accentHex: '#db2777',
    secondaryHex: '#f472b6',
    ovaTagline: 'Respectless couture, twin pigtails, and viral sparks.',
    linerNote: 'High-fashion Pentagram cover featuring her warm brown skin, sculpted magenta twin pigtails, split pink-indigo blazer, platform boots, and glowing selfie phone.',
    emblemLabel: 'Viral Feed',
  },
  {
    id: 'hh_boss_lute',
    indexLabel: '37',
    displayName: 'Lute',
    category: 'anime',
    platformTag: 'Hazbin Hotel · Exorcist',
    accentHex: '#facc15',
    secondaryHex: '#64748b',
    ovaTagline: 'Cracked gold halo, steel wings, and zero hesitation.',
    linerNote: 'Stark Exorcist dossier pairing her horned matte-black LED helmet and Angelic Steel Spear with her unmasked silver-bob shiny seaside alternate.',
    emblemLabel: 'Cracked Halo',
  },
  {
    id: 'ds_friede',
    indexLabel: '38',
    displayName: 'Sister Friede',
    category: 'anime',
    platformTag: 'Dark Souls · Painted World',
    accentHex: '#e11d48',
    secondaryHex: '#7dd3fc',
    ovaTagline: 'Frost-rimmed silence broken by twin scythes and ash.',
    linerNote: 'Ariandel cathedral plate balancing her hooded nun habit, Great Scythe, and Blackflame blade against her unhooded frost-lily shiny beach alternate.',
    emblemLabel: 'Blackflame',
  },
  {
    id: 'dm_boss_khan_maykr',
    indexLabel: '39',
    displayName: 'Khan Maykr',
    category: 'anime',
    platformTag: 'DOOM · Ruler of Urdak',
    accentHex: '#38bdf8',
    secondaryHex: '#eab308',
    ovaTagline: 'Porcelain judgment framed by golden seraph wings.',
    linerNote: 'Celestial Urdak folio contrasting her cathedral crown helm and halo turbine with her unmasked solar-gold filigree shiny sanctuary alternate.',
    emblemLabel: 'Urdak Halo',
  },
  {
    id: 'hk_boss_mantis_lords',
    indexLabel: '40',
    displayName: 'Sisters of Battle',
    category: 'anime',
    platformTag: 'Hollow Knight · Mantis Lords',
    accentHex: '#4ade80',
    secondaryHex: '#facc15',
    ovaTagline: 'Three drawn lances moving as a single noble vow.',
    linerNote: 'Triple-crown Hallownest honor study starring the lead Mantis Lord flanked by twin sisters, ivory horn-masks, and emerald-gold beach regalia.',
    emblemLabel: 'Triple Lance',
  },
  {
    id: 'op_boss_bigmom',
    indexLabel: '41',
    displayName: 'Big Mom',
    category: 'anime',
    platformTag: 'One Piece · Totto Land',
    accentHex: '#f472b6',
    secondaryHex: '#facc15',
    ovaTagline: 'Cotton-candy wrath flanked by storm clouds and fire.',
    linerNote: 'Yonko showcase featuring her polka-dot gown, bicorne hat Napoleon, Homies Zeus and Prometheus, and sunglasses-clad tropical resort shiny alternate.',
    emblemLabel: 'Napoleon',
  },
  {
    id: 'hk_boss_radiance',
    indexLabel: '42',
    displayName: 'The Radiance',
    category: 'anime',
    platformTag: 'Hollow Knight · Moth Goddess',
    accentHex: '#facc15',
    secondaryHex: '#ea580c',
    ovaTagline: 'Seven light spears fanning across a blinding dawn.',
    linerNote: 'Solar sanctuary plate pairing her 3-pronged ivory crown and soaring moth wings with her amber-gold sunburst lotus shiny resort alternate.',
    emblemLabel: 'Dawn Halo',
  },
  {
    id: 'kny_boss_gyutaro',
    indexLabel: '43',
    displayName: 'Daki & Gyutaro',
    category: 'anime',
    platformTag: 'Demon Slayer · Upper Rank 6',
    accentHex: '#10b981',
    secondaryHex: '#db2777',
    ovaTagline: 'Crimson obi ribbons bound to twin poisoned sickles.',
    linerNote: 'Yoshiwara dual portrait starring Daki foreground with kanzashi hairpins and floating Obi sashes, flanked by Gyutaro and festival matsuri shiny colors.',
    emblemLabel: 'Upper Six',
  },
  {
    id: 'cp_lucy',
    indexLabel: '44',
    displayName: 'Lucy Kushinada',
    category: 'anime',
    source: 'hero',
    platformTag: 'Edgerunners S1 · Deep-Dive Netrunner',
    accentHex: '#f43f5e',
    secondaryHex: '#93c5fd',
    ovaTagline: 'Pastel neon ghost spinning red monowire under the moon.',
    linerNote: 'Night City heroine plate featuring her asymmetric pastel-rainbow bob, cropped white hex jacket, exposed spinal ports, and Moonlit Pastel Holo shiny bikini.',
    emblemLabel: 'Monowire',
  },
  {
    id: 'cp_v_female',
    indexLabel: '45',
    displayName: 'V (Female)',
    category: 'anime',
    source: 'hero',
    platformTag: 'Cyberpunk 2077 · Samurai Merc',
    accentHex: '#22d3ee',
    secondaryHex: '#e11d48',
    ovaTagline: 'Cyan collar lit bright above chrome Mantis Blades.',
    linerNote: 'Promotional Night City legend in her crimson undercut and weathered Samurai bomber jacket (full back oni crest) paired with her Afterlife Sunset shiny bikini.',
    emblemLabel: 'Samurai',
  },
  {
    id: 'cp_talia',
    indexLabel: '46',
    displayName: 'Talia Yang',
    category: 'anime',
    source: 'hero',
    platformTag: 'Edgerunners S2 · Maelstrom Blade',
    accentHex: '#ec4899',
    secondaryHex: '#e11d48',
    ovaTagline: 'Cat-tail braid whipping past chromed Maelstrom steel.',
    linerNote: 'Season 2 silhouette pairing her un-replaced natural human eyes and sweeping pink cat-tail braid with her black utility jacket and Chrome Alley Racer shiny bikini.',
    emblemLabel: 'Ghost Blade',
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
