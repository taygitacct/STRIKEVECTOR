export type CreatorBossId =
  | 'ironmouse'
  | 'zentreya'
  | 'shylily'
  | 'asmongold'
  | 'lord_kebun'
  | 'buddha'
  | 'burntpeanut'
  | 'mr_checkbook'
  | 'x_elixir'
  | 'caseoh'
  | 'ishowspark'
  | 'moist_blade'
  | 'ds_vaelor'
  | 'ds_executioner'
  | 'ds_malakor'
  | 'south_park_boss';

export type BossAccessoryKind =
  | 'devil_wings'
  | 'cyber_dragon'
  | 'orca_fins'
  | 'bald_crown_greatsword'
  | 'fedora_chain'
  | 'shades_rooster'
  | 'peanut_shell'
  | 'cash_crown'
  | 'spiky_headset'
  | 'giant_hoodie'
  | 'lightning_dreads'
  | 'white_tee_mane'
  | 'abyss_gatekeeper'
  | 'abyss_executioner'
  | 'abyss_demon_lord';

export interface BossProfileDef {
  id: CreatorBossId;
  name: string;
  title: string;
  platformTag: string;
  primaryColor: number;
  glowColor: number;
  accentHex: string;
  scale: number;
  accessory: BossAccessoryKind;
  specialCallout: string;
  spawnQuote: string;
  specialStyle: 'sonic_nova' | 'blitz_slash' | 'tidal_wave' | 'greatsword_quake' | 'heist_burst' | 'laser_sweep' | 'goober_bombs' | 'abyss_hellfire';
}

export const CREATOR_BOSSES: BossProfileDef[] = [
  {
    id: 'ironmouse',
    name: 'IRONMOUSE',
    title: 'Pink Demoness of High Notes',
    platformTag: 'Twitch',
    primaryColor: 0xf472b6,
    glowColor: 0xec4899,
    accentHex: '#ec4899',
    scale: 1.38,
    accessory: 'devil_wings',
    specialCallout: 'OPERA SCREAM NOVA!',
    spawnQuote: 'BOW BEFORE THE PINK GREMLIN!',
    specialStyle: 'sonic_nova',
  },
  {
    id: 'zentreya',
    name: 'ZENTREYA',
    title: 'Cybernetic Toaster Dragon',
    platformTag: 'Twitch',
    primaryColor: 0xef4444,
    glowColor: 0xf97316,
    accentHex: '#ef4444',
    scale: 1.46,
    accessory: 'cyber_dragon',
    specialCallout: 'TTS OVERDRIVE BLITZ!',
    spawnQuote: 'SYSTEM ALERT: DRAGON PROTOCOL ACTIVE.',
    specialStyle: 'blitz_slash',
  },
  {
    id: 'shylily',
    name: 'SHYLILY',
    title: 'Sovereign of the Womp',
    platformTag: 'Twitch',
    primaryColor: 0xe2e8f0,
    glowColor: 0x38bdf8,
    accentHex: '#38bdf8',
    scale: 1.4,
    accessory: 'orca_fins',
    specialCallout: 'WOMP WOMP TIDAL SURGE!',
    spawnQuote: 'WOMP WOMP! TIME TO SWIM!',
    specialStyle: 'tidal_wave',
  },
  {
    id: 'asmongold',
    name: 'ASMONGOLD',
    title: 'Bald King of Transmog',
    platformTag: 'Twitch / Kick',
    primaryColor: 0xfbbf24,
    glowColor: 0xd97706,
    accentHex: '#f59e0b',
    scale: 1.48,
    accessory: 'bald_crown_greatsword',
    specialCallout: 'IT IS WHAT IT IS SLAM!',
    spawnQuote: 'THERE IT IS, DOOD. BIG SWORD TIME.',
    specialStyle: 'greatsword_quake',
  },
  {
    id: 'lord_kebun',
    name: 'LORD KEBUN',
    title: 'Chang Gang Syndicate Don',
    platformTag: 'Kick / Twitch',
    primaryColor: 0xfb7185,
    glowColor: 0xe11d48,
    accentHex: '#f43f5e',
    scale: 1.42,
    accessory: 'fedora_chain',
    specialCallout: 'CG VAULT HEIST BLITZ!',
    spawnQuote: 'YOU STEPPED INTO CHANG GANG TURF!',
    specialStyle: 'heist_burst',
  },
  {
    id: 'buddha',
    name: 'BUDDHA',
    title: 'Rooster Resto Architect',
    platformTag: 'Kick / Twitch',
    primaryColor: 0x34d399,
    glowColor: 0x10b981,
    accentHex: '#10b981',
    scale: 1.44,
    accessory: 'shades_rooster',
    specialCallout: 'CLEANBOIS HYPER SWEEP!',
    spawnQuote: 'SAY HELLO TO THE ROOSTER EMPEROR.',
    specialStyle: 'laser_sweep',
  },
  {
    id: 'burntpeanut',
    name: 'BURNTPEANUT',
    title: 'Crispy Tactical Goober',
    platformTag: 'Twitch / YouTube',
    primaryColor: 0xf59e0b,
    glowColor: 0xea580c,
    accentHex: '#ea580c',
    scale: 1.42,
    accessory: 'peanut_shell',
    specialCallout: 'ROASTED GOOBER BARRAGE!',
    spawnQuote: 'EXTRA CRISPY. EXTRA DANGEROUS.',
    specialStyle: 'goober_bombs',
  },
  {
    id: 'mr_checkbook',
    name: 'MR. CHECKBOOK',
    title: 'Last To Leave Arena Champion',
    platformTag: 'YouTube',
    primaryColor: 0x22d3ee,
    glowColor: 0xec4899,
    accentHex: '#22d3ee',
    scale: 1.44,
    accessory: 'cash_crown',
    specialCallout: '$1,000,000 CHALLENGE DROP!',
    spawnQuote: 'LAST STICK FIGHTER IN THE CIRCLE WINS!',
    specialStyle: 'sonic_nova',
  },
  {
    id: 'x_elixir',
    name: 'X-ELIXIR',
    title: 'Six-Consoles Speed Demon',
    platformTag: 'Kick / Twitch',
    primaryColor: 0xc084fc,
    glowColor: 0xa855f7,
    accentHex: '#a855f7',
    scale: 1.4,
    accessory: 'spiky_headset',
    specialCallout: '6-CONSOLES WARP SLAM!',
    spawnQuote: 'DUD—DUD—WATCH THIS DASH!',
    specialStyle: 'blitz_slash',
  },
  {
    id: 'caseoh',
    name: 'QUESO-LOAD',
    title: '1x1 Gravity Titan',
    platformTag: 'Twitch / YouTube',
    primaryColor: 0xfb923c,
    glowColor: 0x3b82f6,
    accentHex: '#fb923c',
    scale: 1.68,
    accessory: 'giant_hoodie',
    specialCallout: 'BAN HAMMER EARTHQUAKE!',
    spawnQuote: 'WHO SAID IM BUILT LIKE A PLATFORM?!',
    specialStyle: 'greatsword_quake',
  },
  {
    id: 'ishowspark',
    name: 'ISHOWSPARK',
    title: 'High-Voltage Backflip Striker',
    platformTag: 'YouTube',
    primaryColor: 0xf87171,
    glowColor: 0xef4444,
    accentHex: '#ef4444',
    scale: 1.42,
    accessory: 'lightning_dreads',
    specialCallout: 'THUNDER BACKFLIP BURST!',
    spawnQuote: 'RUFF RUFF! SEWEY OVERDRIVE!',
    specialStyle: 'blitz_slash',
  },
  {
    id: 'moist_blade',
    name: 'MOIST-BLADE',
    title: 'White-Tee Sensei',
    platformTag: 'YouTube / Twitch',
    primaryColor: 0xf8fafc,
    glowColor: 0x38bdf8,
    accentHex: '#38bdf8',
    scale: 1.42,
    accessory: 'white_tee_mane',
    specialCallout: 'WOOOOO! SONIC SCREAM!',
    spawnQuote: 'THIS IS THE GREATEST BOSS FIGHT OF ALL TIME.',
    specialStyle: 'tidal_wave',
  },
];

export const DARK_SOULS_BOSSES: Record<10 | 20 | 30, BossProfileDef> = {
  10: {
    id: 'ds_vaelor',
    name: 'VAELOR, ASHEN WARDEN',
    title: 'Gatekeeper of the Lower Crypt',
    platformTag: 'Abyss Floor 10',
    primaryColor: 0xdc2626,
    glowColor: 0x991b1b,
    accentHex: '#dc2626',
    scale: 1.46,
    accessory: 'abyss_gatekeeper',
    specialCallout: 'ASHEN CLEAVE!',
    spawnQuote: 'NONE DESCEND PAST THE FIRST SEAL.',
    specialStyle: 'greatsword_quake',
  },
  20: {
    id: 'ds_executioner',
    name: 'OBSIDIAN EXECUTIONER',
    title: 'Butcher of the Blood Altar',
    platformTag: 'Abyss Floor 20',
    primaryColor: 0xf97316,
    glowColor: 0xb91c1c,
    accentHex: '#f97316',
    scale: 1.56,
    accessory: 'abyss_executioner',
    specialCallout: 'GUILLOTINE JUDGMENT!',
    spawnQuote: 'YOUR STAMINA BELONGS TO THE FURNACE.',
    specialStyle: 'laser_sweep',
  },
  30: {
    id: 'ds_malakor',
    name: 'MALAKOR, ABYSSAL SOVEREIGN',
    title: 'Final Lord of the Black Abyss',
    platformTag: 'Abyss Floor 30',
    primaryColor: 0xef4444,
    glowColor: 0xf59e0b,
    accentHex: '#ef4444',
    scale: 1.72,
    accessory: 'abyss_demon_lord',
    specialCallout: 'CATACLYSM OF THE ABYSS!',
    spawnQuote: 'THIRTY DEPTHS CROSSED... ONLY TO KNEEL BEFORE ASH.',
    specialStyle: 'abyss_hellfire',
  },
};

export function pickCreatorBoss(bossOccurrenceIndex: number): BossProfileDef {
  const safeIdx = ((bossOccurrenceIndex % CREATOR_BOSSES.length) + CREATOR_BOSSES.length) % CREATOR_BOSSES.length;
  return CREATOR_BOSSES[safeIdx];
}
