import type { Finale3DBossId } from '../rendering/finale3DBossManifest';
import {
  BOSS_CATALOG,
  type BossCatalogEntry,
  type BossCompendiumState,
} from './bossCatalog';
import { PROTOTYPE_PLAYABLE_BOSS } from './bossPlayLogic';

export type SplashTaglineCategory =
  | 'Mildly Sarcastic / Dev Humor'
  | 'Playfully Rude / Toilet Humor'
  | 'Blue / Slightly Vulgar (Surprisingly Accurate)'
  | 'Sneaky Backronyms for the Current Name';

export interface SplashTitleEntry {
  acronym: string;
  expansion: string;
}

export interface SplashTaglineEntry extends SplashTitleEntry {
  category: SplashTaglineCategory;
}

export type SplashSceneId =
  | 'matrix_rooftop'
  | 'dbz_beam_clash'
  | 'star_wars_lava'
  | 'jojo_crosswalk'
  | 'sitcom_couch'
  | 'souls_bonfire'
  | 'throne_blades'
  | 'office_printer'
  // Extra Batch A: Movies & TV Classics (13)
  | 'pulp_briefcase'
  | 'jurassic_cup'
  | 'shining_hallway'
  | 'back_future_delorean'
  | 'ghostbusters_crossing'
  | 'rocky_steps'
  | 'fight_club_windows'
  | 'breaking_rv'
  | 'stranger_lights'
  | 'seinfeld_diner'
  | 'office_pretzel'
  | 'mandalorian_pod'
  | 'squid_red_light'
  // Extra Batch B: Anime, Sci-Fi & Gaming Cinema (12)
  | 'akira_slide'
  | 'evangelion_sync'
  | 'naruto_valley'
  | 'one_piece_going'
  | 'aot_wall'
  | 'demon_slayer_train'
  | 'jjk_domain'
  | 'chainsaw_alley'
  | 'kill_bill_hall'
  | 'totoro_bus_stop'
  | 'blade_runner_rain'
  | 'skyrim_cart'
  // HD 3D PBR Showcase Scenes (5)
  | 'hd_master_gloves'
  | 'hd_cinder_eclipse'
  | 'hd_cyber_overdrive'
  | 'hd_shrine_domain'
  | 'hd_mecha_skyline';

export interface SplashSceneDef {
  id: SplashSceneId;
  title: string;
  homageLabel: string;
  durationSec: number;
  actorCount: 2 | 3;
  accentHex: string;
  bgTopHex: string;
  bgBottomHex: string;
  /** When set, lazily mounts the real Three.js `Finale3DBossLayer` HD 3D PBR rig. */
  hd3dBossId?: Finale3DBossId;
}

export interface SplashSelection {
  mainTitle: SplashTitleEntry;
  bottomTagline: SplashTaglineEntry;
  scene: SplashSceneDef;
}

/**
 * The 12 favorite acronyms shortlisted in `/docs/TITLES.md` for the splash
 * screen's front-and-center main title.
 */
export const SPLASH_MAIN_TITLES: readonly SplashTitleEntry[] = [
  { acronym: 'W.T.F.', expansion: 'We Tried Focusing' },
  { acronym: 'O.M.G.', expansion: 'One More Genre' },
  { acronym: 'F.M.L.', expansion: 'Fifty Modes Later' },
  { acronym: 'S.L.O.P.', expansion: 'Seriously Lavish Overkill Project' },
  { acronym: 'J.A.N.K.', expansion: 'Jukebox, Arena, Nonsense, Keys' },
  { acronym: 'S.T.F.U.', expansion: 'Stickfigures? That’s Fundamentally Unrelated' },
  { acronym: 'G.T.F.O.', expansion: 'Genres Totally Fused Outright' },
  { acronym: 'T.M.G.', expansion: 'Too Many Genres' },
  { acronym: 'B.O.S.S.', expansion: 'Bloated Overkill Scope Syndrome' },
  { acronym: 'N.S.F.W.', expansion: 'Not Stick-Fighting Whatsoever' },
  { acronym: 'R.P.G.', expansion: 'Relentlessly Pivoting Genres' },
  { acronym: 'C.A.O.S.', expansion: 'Chess, Arena, Opera, Slaps' },
];

/**
 * All 42 entries across the 4 categories documented in `/docs/TITLES.md`,
 * displayed in smaller text at the bottom center of the splash screen.
 */
export const SPLASH_TAGLINES: readonly SplashTaglineEntry[] = [
  // Mildly Sarcastic / Dev Humor (17)
  { acronym: 'W.T.F.', expansion: 'We Tried Focusing', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'O.M.G.', expansion: 'One More Genre', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'B.O.S.S.', expansion: 'Bloated Overkill Scope Syndrome', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'F.M.L.', expansion: 'Fifty Modes Later', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'N.S.F.W.', expansion: 'Not Stick-Fighting Whatsoever', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'L.M.A.O.', expansion: 'Literally Making All Options', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'C.R.E.E.P.', expansion: 'Constantly Releasing Endless Extra Projects', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'S.C.O.P.E.', expansion: 'Stickfighters? Cute. Oh, Plus Everything.', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'S.L.O.P.', expansion: 'Seriously Lavish Overkill Project', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'J.A.N.K.', expansion: 'Jukebox, Arena, Nonsense, Keys', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'B.A.D.', expansion: 'Barely A Demo', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'T.M.G.', expansion: 'Too Many Genres', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'R.P.G.', expansion: 'Relentlessly Pivoting Genres', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'C.A.O.S.', expansion: 'Chess, Arena, Opera, Slaps', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'H.D.2.D.', expansion: 'Hand-Drawn? Nah, Three Hundred Sprites', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'D.E.M.O.', expansion: 'Desktop Entertainment? Mostly Overbuilt', category: 'Mildly Sarcastic / Dev Humor' },
  { acronym: 'S.I.E.G.E.', expansion: 'Somehow Included Every Genre Ever', category: 'Mildly Sarcastic / Dev Humor' },

  // Playfully Rude / Toilet Humor (9)
  { acronym: 'B.S.', expansion: 'Barely Stickfighters', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'P.O.S.', expansion: 'Pile Of Subgenres', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'D.U.M.B.', expansion: 'Drafts, Universes, Minigames, Bosses', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'C.R.A.P.', expansion: 'Combos, Rhythm, Auto-battlers, Pets', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'F.A.R.T.', expansion: 'Fighters, Auto-battlers, Rhythm, Tapping', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'A.S.S.', expansion: 'Arcade Scope Spiral', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'B.O.N.G.O.', expansion: 'Bosses On Nobody’s Grocery Order', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'G.A.S.', expansion: 'Genres Accidentally Stacked', category: 'Playfully Rude / Toilet Humor' },
  { acronym: 'N.O.O.B.', expansion: 'Needlessly Over-Engineered Omnibus Build', category: 'Playfully Rude / Toilet Humor' },

  // Blue / Slightly Vulgar (Surprisingly Accurate) (11)
  { acronym: 'S.H.I.T.', expansion: 'Stickfighters, Hordes, Idle, Tactics', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'T.I.T.S.', expansion: 'Tower-defense, Idle, Tactics, Stickfighters', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'D.I.C.K.', expansion: 'Dungeons, Idlers, Chess, Kicks', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'B.I.T.C.H.', expansion: 'Bosses, Idle, Tower-defense, Chess, Hordes', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'S.T.F.U.', expansion: 'Stickfigures? That’s Fundamentally Unrelated', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'A.F.', expansion: 'Arcade Fuckery', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'G.T.F.O.', expansion: 'Genres Totally Fused Outright', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'M.F.E.R.', expansion: 'Multi-Format Entertainment Rig', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'W.H.A.T.', expansion: 'Wait, How’s All This Running?', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'S.H.I.F.T.', expansion: 'Stickfighters? Hell, It’s Full Tactics', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },
  { acronym: 'D.A.M.N.', expansion: 'Drafts, Arenas, Mons, Nonsense', category: 'Blue / Slightly Vulgar (Surprisingly Accurate)' },

  // Sneaky Backronyms for the Current Name (5)
  { acronym: 'S.T.R.I.K.E.', expansion: 'Seriously Too Ridiculously Indulgent, Keep Expanding', category: 'Sneaky Backronyms for the Current Name' },
  { acronym: 'S.V.', expansion: 'Stupidly Versatile', category: 'Sneaky Backronyms for the Current Name' },
  { acronym: 'V.E.C.T.O.R.', expansion: 'Various Extras Constantly Tacked On Rapidly', category: 'Sneaky Backronyms for the Current Name' },
  { acronym: 'S.V.O.S.', expansion: 'Stickfighter Vault & Overkill Suite', category: 'Sneaky Backronyms for the Current Name' },
  { acronym: 'STRIKE', expansion: 'Start Testing Random Ideas, Keep Everything', category: 'Sneaky Backronyms for the Current Name' },
];

export const SPLASH_SCENES: readonly SplashSceneDef[] = [
  {
    id: 'matrix_rooftop',
    title: 'Bullet Time Rooftop',
    homageLabel: 'Cyber Action Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#34d399',
    bgTopHex: '#040d0a',
    bgBottomHex: '#091f17',
  },
  {
    id: 'dbz_beam_clash',
    title: 'Beam Struggle Crater',
    homageLabel: 'Anime Arena Parody',
    durationSec: 30.0,
    actorCount: 2,
    accentHex: '#38bdf8',
    bgTopHex: '#131833',
    bgBottomHex: '#3b241d',
  },
  {
    id: 'star_wars_lava',
    title: 'The High Ground',
    homageLabel: 'Space Opera Parody',
    durationSec: 27.0,
    actorCount: 2,
    accentHex: '#fb923c',
    bgTopHex: '#120808',
    bgBottomHex: '#431407',
  },
  {
    id: 'jojo_crosswalk',
    title: 'Crosswalk Showdown',
    homageLabel: 'Bizarre Anime Parody',
    durationSec: 25.0,
    actorCount: 2,
    accentHex: '#c084fc',
    bgTopHex: '#311b47',
    bgBottomHex: '#9a3412',
  },
  {
    id: 'sitcom_couch',
    title: 'Couch Gag Living Room',
    homageLabel: 'Animated Sitcom Parody',
    durationSec: 24.0,
    actorCount: 3,
    accentHex: '#fbbf24',
    bgTopHex: '#c77c69',
    bgBottomHex: '#8f4d43',
  },
  {
    id: 'souls_bonfire',
    title: 'Bonfire Rest',
    homageLabel: 'Dark Fantasy Parody',
    durationSec: 29.0,
    actorCount: 2,
    accentHex: '#f59e0b',
    bgTopHex: '#080b18',
    bgBottomHex: '#1e1b2e',
  },
  {
    id: 'throne_blades',
    title: 'Throne of Blades',
    homageLabel: 'High Fantasy TV Parody',
    durationSec: 28.0,
    actorCount: 3,
    accentHex: '#e11d48',
    bgTopHex: '#111827',
    bgBottomHex: '#1f2937',
  },
  {
    id: 'office_printer',
    title: 'Office Printer Rage',
    homageLabel: 'Workplace Comedy Parody',
    durationSec: 26.0,
    actorCount: 2,
    accentHex: '#4ade80',
    bgTopHex: '#38bdf8',
    bgBottomHex: '#22c55e',
  },
  // Extra Batch A: Movies & TV Classics (13)
  {
    id: 'pulp_briefcase',
    title: 'Golden Briefcase Glow',
    homageLabel: 'Crime Cinema Parody',
    durationSec: 26.0,
    actorCount: 2,
    accentHex: '#facc15',
    bgTopHex: '#09090b',
    bgBottomHex: '#27272a',
  },
  {
    id: 'jurassic_cup',
    title: 'Rippling Water Cup',
    homageLabel: 'Dino Thriller Parody',
    durationSec: 27.0,
    actorCount: 2,
    accentHex: '#22c55e',
    bgTopHex: '#052e16',
    bgBottomHex: '#0f172a',
  },
  {
    id: 'shining_hallway',
    title: 'Hex Carpet Corridor',
    homageLabel: 'Hotel Horror Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#f97316',
    bgTopHex: '#134e4a',
    bgBottomHex: '#7c2d12',
  },
  {
    id: 'back_future_delorean',
    title: 'Flaming Tire Tracks',
    homageLabel: 'Time Travel Parody',
    durationSec: 26.0,
    actorCount: 2,
    accentHex: '#fb923c',
    bgTopHex: '#0f172a',
    bgBottomHex: '#1e1b4b',
  },
  {
    id: 'ghostbusters_crossing',
    title: 'Proton Stream Chaos',
    homageLabel: 'Paranormal Comedy Parody',
    durationSec: 27.0,
    actorCount: 2,
    accentHex: '#4ade80',
    bgTopHex: '#1e1b4b',
    bgBottomHex: '#312e81',
  },
  {
    id: 'rocky_steps',
    title: 'Museum Steps Sunrise',
    homageLabel: 'Boxing Drama Parody',
    durationSec: 25.0,
    actorCount: 2,
    accentHex: '#fbbf24',
    bgTopHex: '#1e3a8a',
    bgBottomHex: '#f97316',
  },
  {
    id: 'fight_club_windows',
    title: 'Skyline Demolition',
    homageLabel: 'Noir Drama Parody',
    durationSec: 29.0,
    actorCount: 2,
    accentHex: '#f472b6',
    bgTopHex: '#1e1b4b',
    bgBottomHex: '#4c1d95',
  },
  {
    id: 'breaking_rv',
    title: 'Desert RV Cook',
    homageLabel: 'Crime TV Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#eab308',
    bgTopHex: '#713f12',
    bgBottomHex: '#ca8a04',
  },
  {
    id: 'stranger_lights',
    title: 'Alphabet Fairy Lights',
    homageLabel: '80s Mystery TV Parody',
    durationSec: 29.0,
    actorCount: 2,
    accentHex: '#ef4444',
    bgTopHex: '#0f172a',
    bgBottomHex: '#3f2c22',
  },
  {
    id: 'seinfeld_diner',
    title: 'Corner Diner Booth',
    homageLabel: 'Classic Sitcom Parody',
    durationSec: 25.0,
    actorCount: 3,
    accentHex: '#38bdf8',
    bgTopHex: '#0f766e',
    bgBottomHex: '#1e293b',
  },
  {
    id: 'office_pretzel',
    title: 'Conference Room Panic',
    homageLabel: 'Mockumentary TV Parody',
    durationSec: 24.0,
    actorCount: 3,
    accentHex: '#94a3b8',
    bgTopHex: '#cbd5e1',
    bgBottomHex: '#64748b',
  },
  {
    id: 'mandalorian_pod',
    title: 'Twin Suns Dune Walk',
    homageLabel: 'Sci-Fi Western Parody',
    durationSec: 27.0,
    actorCount: 2,
    accentHex: '#f59e0b',
    bgTopHex: '#451a03',
    bgBottomHex: '#b45309',
  },
  {
    id: 'squid_red_light',
    title: 'Red Light Courtyard',
    homageLabel: 'Survival Drama Parody',
    durationSec: 30.0,
    actorCount: 3,
    accentHex: '#ec4899',
    bgTopHex: '#38bdf8',
    bgBottomHex: '#d97706',
  },
  // Extra Batch B: Anime, Sci-Fi & Gaming Cinema (12)
  {
    id: 'akira_slide',
    title: 'Midnight Bike Slide',
    homageLabel: 'Cyberpunk Anime Parody',
    durationSec: 26.0,
    actorCount: 2,
    accentHex: '#ef4444',
    bgTopHex: '#09090b',
    bgBottomHex: '#1f2937',
  },
  {
    id: 'evangelion_sync',
    title: 'Hex Warning Sync',
    homageLabel: 'Mecha Anime Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#f97316',
    bgTopHex: '#09090b',
    bgBottomHex: '#431407',
  },
  {
    id: 'naruto_valley',
    title: 'Twin Statue Waterfall',
    homageLabel: 'Shonen Anime Parody',
    durationSec: 29.0,
    actorCount: 2,
    accentHex: '#38bdf8',
    bgTopHex: '#0c4a6e',
    bgBottomHex: '#1e3a8a',
  },
  {
    id: 'one_piece_going',
    title: 'Grand Horizon Bow',
    homageLabel: 'Pirate Anime Parody',
    durationSec: 26.0,
    actorCount: 3,
    accentHex: '#fbbf24',
    bgTopHex: '#0284c7',
    bgBottomHex: '#ea580c',
  },
  {
    id: 'aot_wall',
    title: 'Bastion Wall Swing',
    homageLabel: 'Dark Action Anime Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#a3e635',
    bgTopHex: '#475569',
    bgBottomHex: '#1e293b',
  },
  {
    id: 'demon_slayer_train',
    title: 'Night Locomotive Clash',
    homageLabel: 'Sword Anime Parody',
    durationSec: 27.0,
    actorCount: 2,
    accentHex: '#fb923c',
    bgTopHex: '#020617',
    bgBottomHex: '#1e1b4b',
  },
  {
    id: 'jjk_domain',
    title: 'Crimson Moon Shrine',
    homageLabel: 'Cursed Anime Parody',
    durationSec: 30.0,
    actorCount: 2,
    accentHex: '#e11d48',
    bgTopHex: '#0a0508',
    bgBottomHex: '#4c0519',
  },
  {
    id: 'chainsaw_alley',
    title: 'Rainy Neon Back-Alley',
    homageLabel: 'Urban Horror Anime Parody',
    durationSec: 26.0,
    actorCount: 2,
    accentHex: '#f59e0b',
    bgTopHex: '#1e1b4b',
    bgBottomHex: '#3b0764',
  },
  {
    id: 'kill_bill_hall',
    title: 'Cobalt Shoji Duel',
    homageLabel: 'Martial Arts Film Parody',
    durationSec: 27.0,
    actorCount: 2,
    accentHex: '#facc15',
    bgTopHex: '#1d4ed8',
    bgBottomHex: '#172554',
  },
  {
    id: 'totoro_bus_stop',
    title: 'Rainy Forest Bus Stop',
    homageLabel: 'Cozy Anime Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#fde047',
    bgTopHex: '#064e3b',
    bgBottomHex: '#0f172a',
  },
  {
    id: 'blade_runner_rain',
    title: 'Hologram Rain Balcony',
    homageLabel: 'Neo-Noir Sci-Fi Parody',
    durationSec: 29.0,
    actorCount: 2,
    accentHex: '#22d3ee',
    bgTopHex: '#0c0a24',
    bgBottomHex: '#164e63',
  },
  {
    id: 'skyrim_cart',
    title: 'Misty Alpine Wagon',
    homageLabel: 'Fantasy RPG Parody',
    durationSec: 27.0,
    actorCount: 3,
    accentHex: '#e2e8f0',
    bgTopHex: '#334155',
    bgBottomHex: '#64748b',
  },
  // HD 3D PBR Showcase Scenes (5)
  {
    id: 'hd_master_gloves',
    title: 'Giant Glove Arena',
    homageLabel: 'HD 3D · Platform Fighter Parody',
    durationSec: 29.0,
    actorCount: 2,
    accentHex: '#c084fc',
    bgTopHex: '#09071a',
    bgBottomHex: '#1e1b4b',
    hd3dBossId: 'master_hand',
  },
  {
    id: 'hd_cinder_eclipse',
    title: 'Kiln Eclipse Vigil',
    homageLabel: 'HD 3D · Dark Fantasy Parody',
    durationSec: 30.0,
    actorCount: 2,
    accentHex: '#fb923c',
    bgTopHex: '#090404',
    bgBottomHex: '#431407',
    hd3dBossId: 'malakor_soul_of_cinder',
  },
  {
    id: 'hd_cyber_overdrive',
    title: 'Neon Megastructure',
    homageLabel: 'HD 3D · Cyberpunk Anime Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#ef4444',
    bgTopHex: '#070a14',
    bgBottomHex: '#2a0f18',
    hd3dBossId: 'adam_smasher',
  },
  {
    id: 'hd_shrine_domain',
    title: 'Crimson Moon Domain',
    homageLabel: 'HD 3D · Cursed Anime Parody',
    durationSec: 30.0,
    actorCount: 2,
    accentHex: '#f43f5e',
    bgTopHex: '#0a0206',
    bgBottomHex: '#4c0519',
    hd3dBossId: 'jjk_boss_sukuna',
  },
  {
    id: 'hd_mecha_skyline',
    title: 'Orbital Speedway',
    homageLabel: 'HD 3D · Retro Sci-Fi Parody',
    durationSec: 28.0,
    actorCount: 2,
    accentHex: '#38bdf8',
    bgTopHex: '#060c26',
    bgBottomHex: '#1e3a8a',
    hd3dBossId: 'sg_boss_metal_sonic',
  },
];

const PROTOTYPE_SPLASH_ACTOR: BossCatalogEntry = {
  id: PROTOTYPE_PLAYABLE_BOSS.id,
  name: PROTOTYPE_PLAYABLE_BOSS.name,
  subtitle: PROTOTYPE_PLAYABLE_BOSS.subtitle,
  sourceLabel: 'House Prototype',
  kind: 'creator',
  accentHex: PROTOTYPE_PLAYABLE_BOSS.accentHex,
  primaryColor: PROTOTYPE_PLAYABLE_BOSS.primaryColor,
  glowColor: PROTOTYPE_PLAYABLE_BOSS.glowColor,
  modes: ['story'],
  creatorProfile: {
    id: PROTOTYPE_PLAYABLE_BOSS.id,
    name: PROTOTYPE_PLAYABLE_BOSS.name,
    title: PROTOTYPE_PLAYABLE_BOSS.subtitle,
    platformTag: 'Prototype',
    primaryColor: PROTOTYPE_PLAYABLE_BOSS.primaryColor,
    glowColor: PROTOTYPE_PLAYABLE_BOSS.glowColor,
    accentHex: PROTOTYPE_PLAYABLE_BOSS.accentHex,
    scale: PROTOTYPE_PLAYABLE_BOSS.scale,
    accessory: 'tim_crown',
    specialCallout: PROTOTYPE_PLAYABLE_BOSS.specialCallout,
    spawnQuote: PROTOTYPE_PLAYABLE_BOSS.spawnQuote,
    specialStyle: PROTOTYPE_PLAYABLE_BOSS.specialStyle,
  },
};

/**
 * Spoiler-free stylized stunt actors used when a fresh save has fewer unlocked
 * Boss Vault bosses than a splash scene requires. Never references any Vault boss.
 */
export const SPLASH_FALLBACK_ACTORS: readonly BossCatalogEntry[] = [
  PROTOTYPE_SPLASH_ACTOR,
  {
    id: 'splash_stunt_crimson',
    name: 'CRIMSON STUNT',
    subtitle: 'Splash Ensemble',
    sourceLabel: 'Stunt Rig',
    kind: 'creator',
    accentHex: '#fb7185',
    primaryColor: 0x2f0d16,
    glowColor: 0xf43f5e,
    modes: ['story'],
    creatorProfile: {
      id: 'splash_stunt_crimson',
      name: 'CRIMSON STUNT',
      title: 'Splash Ensemble',
      platformTag: 'Stunt',
      primaryColor: 0x2f0d16,
      glowColor: 0xf43f5e,
      accentHex: '#fb7185',
      scale: 1.24,
      accessory: 'valky_wings',
      specialCallout: 'ACTION!',
      spawnQuote: 'LIGHTS, CAMERA, IMPACT.',
      specialStyle: 'blitz_slash',
    },
  },
  {
    id: 'splash_stunt_gold',
    name: 'GOLD STUNT',
    subtitle: 'Splash Ensemble',
    sourceLabel: 'Stunt Rig',
    kind: 'creator',
    accentHex: '#facc15',
    primaryColor: 0x2e2308,
    glowColor: 0xfacc15,
    modes: ['story'],
    creatorProfile: {
      id: 'splash_stunt_gold',
      name: 'GOLD STUNT',
      title: 'Splash Ensemble',
      platformTag: 'Stunt',
      primaryColor: 0x2e2308,
      glowColor: 0xfacc15,
      accentHex: '#facc15',
      scale: 1.26,
      accessory: 'cyber_dragon',
      specialCallout: 'CUT!',
      spawnQuote: 'THAT IS A WRAP.',
      specialStyle: 'sonic_nova',
    },
  },
  {
    id: 'splash_stunt_emerald',
    name: 'EMERALD STUNT',
    subtitle: 'Splash Ensemble',
    sourceLabel: 'Stunt Rig',
    kind: 'creator',
    accentHex: '#34d399',
    primaryColor: 0x06281c,
    glowColor: 0x10b981,
    modes: ['story'],
    creatorProfile: {
      id: 'splash_stunt_emerald',
      name: 'EMERALD STUNT',
      title: 'Splash Ensemble',
      platformTag: 'Stunt',
      primaryColor: 0x06281c,
      glowColor: 0x10b981,
      accentHex: '#34d399',
      scale: 1.22,
      accessory: 'shroud_visor',
      specialCallout: 'WHOA.',
      spawnQuote: 'DODGE THIS.',
      specialStyle: 'laser_sweep',
    },
  },
];

function pickIndex(len: number, rng: () => number): number {
  const raw = Math.floor(rng() * len);
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(len - 1, raw));
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = pickIndex(i + 1, rng);
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

/**
 * Selects a random favorite main title, a random bottom tagline from all 4
 * categories (guaranteed not to repeat the main title acronym), and a random
 * parody scene.
 */
export function pickRandomSplashSelection(rng: () => number = Math.random): SplashSelection {
  const mainTitle = SPLASH_MAIN_TITLES[pickIndex(SPLASH_MAIN_TITLES.length, rng)]!;
  const eligibleTaglines = SPLASH_TAGLINES.filter((t) => t.acronym !== mainTitle.acronym);
  const bottomTagline =
    eligibleTaglines[pickIndex(eligibleTaglines.length, rng)] ?? SPLASH_TAGLINES[0]!;
  const scene = SPLASH_SCENES[pickIndex(SPLASH_SCENES.length, rng)]!;

  return { mainTitle, bottomTagline, scene };
}

/**
 * Casts unique boss rigs for the active splash scene while strictly enforcing
 * zero-spoiler Vault rules: only defeated bosses (`kills > 0`) plus the
 * house prototype and unnamed stylized stunt rigs may appear.
 */
export function castSplashActors(
  compendium: BossCompendiumState,
  count: number,
  rng: () => number = Math.random,
): BossCatalogEntry[] {
  const desired = Math.max(1, Math.min(6, Math.floor(count)));
  const catalogById = new Map<string, BossCatalogEntry>();
  for (const entry of BOSS_CATALOG) {
    catalogById.set(entry.id, entry);
  }

  const unlockedPool: BossCatalogEntry[] = [];
  for (const [bossId, record] of Object.entries(compendium.defeated ?? {})) {
    if (!record || record.kills <= 0) continue;
    const found = catalogById.get(bossId);
    if (found) unlockedPool.push(found);
  }

  // Always include the spoiler-free house prototype in the pool so players see
  // varied silhouettes even on early runs.
  const primaryPool: BossCatalogEntry[] = [...unlockedPool, PROTOTYPE_SPLASH_ACTOR];
  shuffleInPlace(primaryPool, rng);

  const selected: BossCatalogEntry[] = [];
  const usedIds = new Set<string>();

  for (const actor of primaryPool) {
    if (selected.length >= desired) break;
    if (usedIds.has(actor.id)) continue;
    usedIds.add(actor.id);
    selected.push(actor);
  }

  if (selected.length < desired) {
    const fallbacks = shuffleInPlace([...SPLASH_FALLBACK_ACTORS], rng);
    for (const actor of fallbacks) {
      if (selected.length >= desired) break;
      if (usedIds.has(actor.id)) continue;
      usedIds.add(actor.id);
      selected.push(actor);
    }
  }

  return selected;
}

export interface BootSplashSession {
  selection: SplashSelection;
  actors: BossCatalogEntry[];
  startedAtMs: number | null;
}

let bootSplashSession: BootSplashSession | null = null;
let bootSplashCompleted = false;

/**
 * Returns the single splash screen session locked for the current page load.
 * Subsequent calls (e.g. if a parent component remounts) reuse the exact same
 * title, tagline, parody scene, and actor cast so playback never switches mid-clip.
 */
export function getOrCreateBootSplashSession(
  loadCompendium: () => BossCompendiumState,
  rng: () => number = Math.random,
): BootSplashSession {
  if (!bootSplashSession) {
    const selection = pickRandomSplashSelection(rng);
    const actors = castSplashActors(loadCompendium(), selection.scene.actorCount, rng);
    bootSplashSession = {
      selection,
      actors,
      startedAtMs: null,
    };
  }
  return bootSplashSession;
}

export function hasBootSplashCompleted(): boolean {
  return bootSplashCompleted;
}

export function markBootSplashComplete(): void {
  bootSplashCompleted = true;
}

/**
 * Builds an on-demand replay session for a specific splash scene without
 * touching the once-per-page-load boot latch. Always enforces non-repeating
 * title/tagline pairing and zero-spoiler actor casting.
 */
export function createSplashSessionForScene(
  sceneId: SplashSceneId,
  loadCompendium: () => BossCompendiumState,
  rng: () => number = Math.random,
): BootSplashSession {
  const scene = SPLASH_SCENES.find((s) => s.id === sceneId) ?? SPLASH_SCENES[0]!;
  const mainTitle = SPLASH_MAIN_TITLES[pickIndex(SPLASH_MAIN_TITLES.length, rng)]!;
  const eligibleTaglines = SPLASH_TAGLINES.filter((t) => t.acronym !== mainTitle.acronym);
  const bottomTagline =
    eligibleTaglines[pickIndex(eligibleTaglines.length, rng)] ?? SPLASH_TAGLINES[0]!;
  const actors = castSplashActors(loadCompendium(), scene.actorCount, rng);
  return {
    selection: { mainTitle, bottomTagline, scene },
    actors,
    startedAtMs: null,
  };
}

/**
 * Builds a fresh random on-demand replay session without touching the
 * once-per-page-load boot splash latch.
 */
export function createRandomSplashSession(
  loadCompendium: () => BossCompendiumState,
  rng: () => number = Math.random,
): BootSplashSession {
  const selection = pickRandomSplashSelection(rng);
  const actors = castSplashActors(loadCompendium(), selection.scene.actorCount, rng);
  return {
    selection,
    actors,
    startedAtMs: null,
  };
}

/** Test-only helper to clear the once-per-page-load boot splash latch. */
export function resetBootSplashSessionForTest(): void {
  bootSplashSession = null;
  bootSplashCompleted = false;
}

