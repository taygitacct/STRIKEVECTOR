import { BOSS_CATALOG, type BossCatalogEntry } from './bossCatalog';
import type { ThemedUniverseId } from './types';

export type VectorChessMode = '3v3' | '5v5';

export type ChessTraitId =
  | 'anime'
  | 'creators'
  | 'dark_souls'
  | 'retro'
  | 'south_park'
  | 'gaming';

export type ChessRole = 'vanguard' | 'striker' | 'ranger' | 'mystic';

export interface ChessTraitDef {
  id: ChessTraitId;
  label: string;
  shortLabel: string;
  color: string;
  thresholds: [number, number];
  bonuses: [string, string];
}

export const CHESS_TRAITS: Record<ChessTraitId, ChessTraitDef> = {
  anime: {
    id: 'anime',
    label: 'Anime',
    shortLabel: 'ANM',
    color: '#f472b6',
    thresholds: [2, 4],
    bonuses: ['+22% Atk Spd & +15% Crit', '+48% Atk Spd & +30% Crit'],
  },
  creators: {
    id: 'creators',
    label: 'YouTube Creators',
    shortLabel: 'CRT',
    color: '#fb923c',
    thresholds: [2, 4],
    bonuses: ['+2 Gold/Round & +14% DMG', '+5 Gold/Round & +30% DMG'],
  },
  dark_souls: {
    id: 'dark_souls',
    label: 'Dark Souls',
    shortLabel: 'DKS',
    color: '#f59e0b',
    thresholds: [2, 4],
    bonuses: ['+22 Armor & 12% Reflect', '+45 Armor & 26% Reflect'],
  },
  retro: {
    id: 'retro',
    label: 'Retro Consoles',
    shortLabel: 'RTR',
    color: '#38bdf8',
    thresholds: [2, 4],
    bonuses: ['+16% Shield & +12% Dodge', '+34% Shield & +24% Dodge'],
  },
  south_park: {
    id: 'south_park',
    label: 'South Park',
    shortLabel: 'SPK',
    color: '#fde047',
    thresholds: [2, 4],
    bonuses: ['+20% Crit DMG & Chaos Splash', '+45% Crit DMG & Big Splash'],
  },
  gaming: {
    id: 'gaming',
    label: 'Gaming Legends',
    shortLabel: 'GMG',
    color: '#4ade80',
    thresholds: [2, 4],
    bonuses: ['+18% Max HP & 10% Lifesteal', '+40% Max HP & 22% Lifesteal'],
  },
};

export const CHESS_TRAIT_LIST: ChessTraitDef[] = Object.values(CHESS_TRAITS);

const ANIME_UNIVERSES = new Set<ThemedUniverseId>([
  'dragon_ball',
  'one_piece',
  'jujutsu_kaisen',
  'demon_slayer',
  'chainsaw_man',
  'jojo',
  'bleach',
  'hazbin_hotel',
  'arcane',
]);

const RETRO_UNIVERSES = new Set<ThemedUniverseId>([
  'sega_genesis',
  'playstation',
  'nintendo',
  'xbox',
  'homestar',
]);

export interface ChessUnitDef {
  bossId: string;
  name: string;
  subtitle: string;
  accentHex: string;
  primaryColor: number;
  glowColor: number;
  cost: 1 | 2 | 3 | 4;
  traits: ChessTraitId[];
  role: ChessRole;
  baseHp: number;
  baseAtk: number;
  baseArmor: number;
  atkSpeed: number; // attacks per second
  range: number; // grid cells (1.35 = melee, 2.8+ = ranged)
  maxMana: number;
  specialName: string;
}

export interface ChessRosterUnit {
  uid: string;
  bossId: string;
  star: 1 | 2 | 3;
  col: number; // 0..2 player zone on board, -1 if benched
  row: number; // 0..3 on board, -1 if benched
  benchSlot: number; // 0..5 if benched, -1 if on board
}

export interface ActiveSynergy {
  trait: ChessTraitDef;
  count: number;
  tier: 0 | 1 | 2;
}

export interface ChessShopOffer {
  offerId: string;
  bossId: string;
  sold: boolean;
}

export interface VectorChessRecords {
  bestRound: number;
  bestStreak: number;
  wins3v3: number;
  wins5v5: number;
  totalClashes: number;
}

export const BOARD_COLS = 6;
export const BOARD_ROWS = 4;
export const PLAYER_COLS = 3;
export const BENCH_SLOTS = 6;
export const TARGET_VICTORY_ROUND = 10;
export const VECTOR_CHESS_STORAGE_KEY = 'strikevector_vector_chess_v1';

export function getTeamCap(mode: VectorChessMode): number {
  return mode === '3v3' ? 3 : 5;
}

export function classifyBossTraits(entry: BossCatalogEntry): ChessTraitId[] {
  const traits = new Set<ChessTraitId>();
  if (entry.kind === 'creator') {
    traits.add('creators');
    const tag = `${entry.name} ${entry.subtitle} ${entry.sourceLabel}`.toLowerCase();
    if (tag.includes('anime') || tag.includes('vtuber') || tag.includes('ironmouse') || tag.includes('holo')) {
      traits.add('anime');
    } else if (tag.includes('souls') || tag.includes('elden') || tag.includes('goth') || tag.includes('dark')) {
      traits.add('dark_souls');
    } else if (tag.includes('retro') || tag.includes('nintendo') || tag.includes('sega') || tag.includes('arcade')) {
      traits.add('retro');
    } else if (tag.includes('south') || tag.includes('chaos') || tag.includes('meme') || tag.includes('shoe')) {
      traits.add('south_park');
    } else {
      traits.add('gaming');
    }
  } else if (entry.kind === 'dark_souls') {
    traits.add('dark_souls');
    traits.add('gaming');
  } else if (entry.kind === 'south_park') {
    traits.add('south_park');
    const sub = entry.subtitle.toLowerCase();
    if (sub.includes('canada') || sub.includes('imagination') || sub.includes('boss')) {
      traits.add('retro');
    } else {
      traits.add('creators');
    }
  } else if (entry.kind === 'themed' && entry.themedUniverseId) {
    if (ANIME_UNIVERSES.has(entry.themedUniverseId)) {
      traits.add('anime');
      if (entry.themedUniverseId === 'hazbin_hotel' || entry.themedUniverseId === 'chainsaw_man') {
        traits.add('dark_souls');
      }
    } else if (RETRO_UNIVERSES.has(entry.themedUniverseId)) {
      traits.add('retro');
      traits.add('gaming');
    } else {
      traits.add('gaming');
      if (entry.themedUniverseId === 'doom' || entry.themedUniverseId === 'hades' || entry.themedUniverseId === 'hollow_knight') {
        traits.add('dark_souls');
      } else if (entry.themedUniverseId === 'cyberpunk' || entry.themedUniverseId === 'matrix') {
        traits.add('anime');
      }
    }
  } else {
    traits.add('gaming');
  }
  return Array.from(traits);
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ROLE_ORDER: ChessRole[] = ['vanguard', 'striker', 'ranger', 'mystic'];

function deriveUnitDef(entry: BossCatalogEntry): ChessUnitDef {
  const h = hashString(entry.id);
  const costBucket = h % 100;
  const cost: 1 | 2 | 3 | 4 =
    costBucket < 34 ? 1 : costBucket < 66 ? 2 : costBucket < 88 ? 3 : 4;
  const role = ROLE_ORDER[(h >> 5) % ROLE_ORDER.length];
  const traits = classifyBossTraits(entry);

  const costScale = 1 + (cost - 1) * 0.28;
  const roleHp = role === 'vanguard' ? 1.32 : role === 'striker' ? 1.0 : role === 'ranger' ? 0.84 : 0.9;
  const roleAtk = role === 'vanguard' ? 0.84 : role === 'striker' ? 1.15 : role === 'ranger' ? 1.18 : 1.05;
  const roleArmor = role === 'vanguard' ? 24 : role === 'striker' ? 12 : role === 'ranger' ? 7 : 10;
  const range = role === 'ranger' ? 3.8 : role === 'mystic' ? 2.8 : 1.35;
  const atkSpeed =
    role === 'ranger' ? 1.08 : role === 'striker' ? 1.12 : role === 'mystic' ? 0.92 : 0.82;
  const maxMana = role === 'mystic' ? 65 : role === 'ranger' ? 80 : 90;

  const specialName =
    entry.creatorProfile?.specialCallout ||
    (role === 'vanguard'
      ? 'AEGIS SLAM'
      : role === 'striker'
        ? 'OVERDRIVE RUSH'
        : role === 'ranger'
          ? 'HYPER VOLLEY'
          : 'ARCANE NOVA');

  return {
    bossId: entry.id,
    name: entry.name,
    subtitle: entry.subtitle,
    accentHex: entry.accentHex,
    primaryColor: entry.primaryColor,
    glowColor: entry.glowColor,
    cost,
    traits,
    role,
    baseHp: Math.round(560 * costScale * roleHp),
    baseAtk: Math.round(58 * costScale * roleAtk),
    baseArmor: Math.round(roleArmor + (cost - 1) * 4),
    atkSpeed,
    range,
    maxMana,
    specialName,
  };
}

export const CHESS_UNIT_POOL: ChessUnitDef[] = BOSS_CATALOG.map(deriveUnitDef);
const CHESS_UNIT_MAP = new Map<string, ChessUnitDef>(CHESS_UNIT_POOL.map((u) => [u.bossId, u]));

export function getChessUnitDef(bossId: string): ChessUnitDef | undefined {
  return CHESS_UNIT_MAP.get(bossId);
}

export function getUnitSellValue(bossId: string, star: 1 | 2 | 3): number {
  const def = CHESS_UNIT_MAP.get(bossId);
  const cost = def?.cost ?? 1;
  if (star === 1) return cost;
  if (star === 2) return Math.max(2, cost * 2 + 1);
  return Math.max(6, cost * 5);
}

export function computeActiveSynergies(boardUnits: ChessRosterUnit[]): ActiveSynergy[] {
  const seenBossIds = new Set<string>();
  const counts = new Map<ChessTraitId, number>();

  for (const unit of boardUnits) {
    if (seenBossIds.has(unit.bossId)) continue;
    seenBossIds.add(unit.bossId);
    const def = CHESS_UNIT_MAP.get(unit.bossId);
    if (!def) continue;
    for (const traitId of def.traits) {
      counts.set(traitId, (counts.get(traitId) ?? 0) + 1);
    }
  }

  return CHESS_TRAIT_LIST.map((trait): ActiveSynergy => {
    const count = counts.get(trait.id) ?? 0;
    const tier: 0 | 1 | 2 =
      count >= trait.thresholds[1] ? 2 : count >= trait.thresholds[0] ? 1 : 0;
    return { trait, count, tier };
  }).sort((a, b) => {
    if (b.tier !== a.tier) return b.tier - a.tier;
    if (b.count !== a.count) return b.count - a.count;
    return a.trait.label.localeCompare(b.trait.label);
  });
}

export function getCreatorBonusGold(synergies: ActiveSynergy[]): number {
  const creators = synergies.find((s) => s.trait.id === 'creators');
  if (!creators || creators.tier === 0) return 0;
  return creators.tier === 2 ? 5 : 2;
}

export function mergeTriples(
  roster: ChessRosterUnit[],
): { roster: ChessRosterUnit[]; merges: Array<{ bossId: string; newStar: 2 | 3 }> } {
  let current = [...roster];
  const merges: Array<{ bossId: string; newStar: 2 | 3 }> = [];

  let didMerge = true;
  while (didMerge) {
    didMerge = false;
    const grouped = new Map<string, ChessRosterUnit[]>();
    for (const u of current) {
      if (u.star >= 3) continue;
      const key = `${u.bossId}::${u.star}`;
      const list = grouped.get(key) ?? [];
      list.push(u);
      grouped.set(key, list);
    }

    for (const list of grouped.values()) {
      if (list.length < 3) continue;
      // Prefer keeping a copy already placed on the board
      const sorted = [...list].sort((a, b) => {
        const aOnBoard = a.col >= 0 && a.row >= 0 ? 1 : 0;
        const bOnBoard = b.col >= 0 && b.row >= 0 ? 1 : 0;
        return bOnBoard - aOnBoard;
      });
      const keeper = sorted[0];
      const consumed = new Set([sorted[1].uid, sorted[2].uid]);
      const newStar = (keeper.star + 1) as 2 | 3;

      current = current
        .filter((u) => !consumed.has(u.uid))
        .map((u) => (u.uid === keeper.uid ? { ...u, star: newStar } : u));
      merges.push({ bossId: keeper.bossId, newStar });
      didMerge = true;
      break;
    }
  }

  return { roster: current, merges };
}

export function rollShopOffers(
  round: number,
  rng: () => number = Math.random,
  idPrefix = 'shop',
): ChessShopOffer[] {
  // Higher rounds unlock more 3- and 4-cost bosses
  const maxCost = round <= 1 ? 2 : round <= 3 ? 3 : 4;
  const offers: ChessShopOffer[] = [];
  for (let i = 0; i < 5; i++) {
    const roll = rng();
    let wantedCost: 1 | 2 | 3 | 4 = 1;
    if (round <= 1) {
      wantedCost = roll < 0.72 ? 1 : 2;
    } else if (round <= 3) {
      wantedCost = roll < 0.45 ? 1 : roll < 0.8 ? 2 : 3;
    } else if (round <= 6) {
      wantedCost = roll < 0.25 ? 1 : roll < 0.56 ? 2 : roll < 0.86 ? 3 : 4;
    } else {
      wantedCost = roll < 0.14 ? 1 : roll < 0.36 ? 2 : roll < 0.72 ? 3 : 4;
    }
    const clampedCost = Math.min(wantedCost, maxCost) as 1 | 2 | 3 | 4;
    const pool = CHESS_UNIT_POOL.filter((u) => u.cost === clampedCost);
    const chosen = pool[Math.floor(rng() * pool.length) % pool.length] ?? CHESS_UNIT_POOL[0];
    offers.push({
      offerId: `${idPrefix}_${round}_${i}_${Math.floor(rng() * 1e6)}`,
      bossId: chosen.bossId,
      sold: false,
    });
  }
  return offers;
}

export function computeRoundIncome(
  won: boolean,
  streak: number,
  goldBefore: number,
  creatorBonus: number,
): { base: number; streakBonus: number; interest: number; winBonus: number; creatorBonus: number; total: number } {
  const base = 5;
  const winBonus = won ? 1 : 0;
  const streakBonus = streak >= 5 ? 3 : streak >= 3 ? 2 : streak >= 2 ? 1 : 0;
  const interest = Math.min(4, Math.floor(Math.max(0, goldBefore) / 10));
  return {
    base,
    streakBonus,
    interest,
    winBonus,
    creatorBonus,
    total: base + winBonus + streakBonus + interest + creatorBonus,
  };
}

export function generateEnemyWave(
  round: number,
  mode: VectorChessMode,
  rng: () => number = Math.random,
): ChessRosterUnit[] {
  const cap = getTeamCap(mode);
  const count = Math.min(cap, Math.max(2, mode === '3v3' ? (round <= 1 ? 2 : 3) : Math.min(5, 1 + Math.ceil(round * 0.75))));
  const featuredTrait = CHESS_TRAIT_LIST[Math.floor(rng() * CHESS_TRAIT_LIST.length) % CHESS_TRAIT_LIST.length].id;

  const themedPool = CHESS_UNIT_POOL.filter((u) => u.traits.includes(featuredTrait));
  const pool = themedPool.length >= count ? themedPool : CHESS_UNIT_POOL;
  const used = new Set<string>();
  const units: ChessRosterUnit[] = [];

  const positions: Array<{ col: number; row: number }> = [
    { col: 3, row: 1 },
    { col: 3, row: 2 },
    { col: 4, row: 0 },
    { col: 5, row: 1 },
    { col: 5, row: 3 },
  ];

  for (let i = 0; i < count; i++) {
    let pick = pool[Math.floor(rng() * pool.length) % pool.length];
    let guard = 0;
    while (used.has(pick.bossId) && guard < 16) {
      pick = pool[Math.floor(rng() * pool.length) % pool.length];
      guard++;
    }
    used.add(pick.bossId);

    const star: 1 | 2 | 3 =
      round >= 9 && i === 0
        ? 3
        : round >= 6 && i < 2
          ? 2
          : round >= 4 && i === 0
            ? 2
            : 1;

    // Place melee closer to center, ranged in back
    const isRanged = pick.range > 2;
    const slot = isRanged && i + 2 < positions.length ? positions[i + 2] : positions[i];
    const col = isRanged ? Math.max(4, slot.col) : Math.min(4, slot.col);
    const row = (slot.row + (i % 2)) % BOARD_ROWS;

    // Avoid overlapping coordinates
    let finalCol = col;
    let finalRow = row;
    let attempt = 0;
    while (units.some((u) => u.col === finalCol && u.row === finalRow) && attempt < 16) {
      finalRow = (finalRow + 1) % BOARD_ROWS;
      if (finalRow === row) finalCol = 3 + ((finalCol - 2) % 3);
      attempt++;
    }

    units.push({
      uid: `enemy_r${round}_${i}_${pick.bossId}`,
      bossId: pick.bossId,
      star,
      col: finalCol,
      row: finalRow,
      benchSlot: -1,
    });
  }

  return units;
}

// ============================================================================
// HEADLESS AUTO-BATTLE SIMULATION
// ============================================================================

export type BattleTeam = 'player' | 'enemy';
export type BattleOutcome = 'ongoing' | 'victory' | 'defeat' | 'draw';

export interface BattleUnit {
  uid: string;
  team: BattleTeam;
  bossId: string;
  name: string;
  accentHex: string;
  primaryColor: number;
  glowColor: number;
  role: ChessRole;
  star: 1 | 2 | 3;
  traits: ChessTraitId[];
  specialName: string;
  x: number; // grid space 0..BOARD_COLS
  y: number; // grid space 0..BOARD_ROWS
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  armor: number;
  atkSpeed: number;
  critChance: number;
  critMult: number;
  dodgeChance: number;
  reflectRatio: number;
  lifesteal: number;
  splashRatio: number;
  range: number;
  mana: number;
  maxMana: number;
  atkCooldown: number;
  lungeTimer: number;
  lungeDx: number;
  lungeDy: number;
  hitFlash: number;
  specialFlash: number;
  alive: boolean;
  faintProgress: number; // 0 alive -> 1 faded
  totalDamageDealt: number;
}

export interface BattleProjectile {
  id: number;
  team: BattleTeam;
  x: number;
  y: number;
  targetUid: string;
  speed: number;
  damage: number;
  color: string;
  isCrit: boolean;
  isSpecial: boolean;
  splashRatio: number;
  sourceUid: string;
}

export interface BattlePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  ttl: number;
  big: boolean;
}

export interface BattleShockwave {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  age: number;
  ttl: number;
}

export interface BattleState {
  elapsed: number;
  units: BattleUnit[];
  projectiles: BattleProjectile[];
  popups: BattlePopup[];
  shockwaves: BattleShockwave[];
  nextFxId: number;
  outcome: BattleOutcome;
  playerSynergies: ActiveSynergy[];
  enemySynergies: ActiveSynergy[];
  rngSeed: number;
}

function nextBattleRng(state: BattleState): number {
  let t = (state.rngSeed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function getTier(synergies: ActiveSynergy[], id: ChessTraitId): 0 | 1 | 2 {
  return synergies.find((s) => s.trait.id === id)?.tier ?? 0;
}

function buildBattleUnit(
  rosterUnit: ChessRosterUnit,
  team: BattleTeam,
  synergies: ActiveSynergy[],
  enemyScale = 1,
): BattleUnit | null {
  const def = CHESS_UNIT_MAP.get(rosterUnit.bossId);
  if (!def) return null;

  const starHpMult = rosterUnit.star === 3 ? 3.2 : rosterUnit.star === 2 ? 1.85 : 1;
  const starAtkMult = rosterUnit.star === 3 ? 2.75 : rosterUnit.star === 2 ? 1.65 : 1;

  const animeTier = getTier(synergies, 'anime');
  const creatorTier = getTier(synergies, 'creators');
  const soulsTier = getTier(synergies, 'dark_souls');
  const retroTier = getTier(synergies, 'retro');
  const spTier = getTier(synergies, 'south_park');
  const gamingTier = getTier(synergies, 'gaming');

  const hpMult = 1 + (gamingTier === 2 ? 0.4 : gamingTier === 1 ? 0.18 : 0);
  const atkMult = 1 + (creatorTier === 2 ? 0.3 : creatorTier === 1 ? 0.14 : 0);
  const maxHp = Math.round(def.baseHp * starHpMult * hpMult * enemyScale);
  const atk = Math.round(def.baseAtk * starAtkMult * atkMult * enemyScale);
  const shield = Math.round(maxHp * (retroTier === 2 ? 0.34 : retroTier === 1 ? 0.16 : 0));

  return {
    uid: rosterUnit.uid,
    team,
    bossId: def.bossId,
    name: def.name,
    accentHex: def.accentHex,
    primaryColor: def.primaryColor,
    glowColor: def.glowColor,
    role: def.role,
    star: rosterUnit.star,
    traits: def.traits,
    specialName: def.specialName,
    x: rosterUnit.col + 0.5,
    y: rosterUnit.row + 0.5,
    hp: maxHp,
    maxHp,
    shield,
    atk,
    armor: def.baseArmor + (soulsTier === 2 ? 45 : soulsTier === 1 ? 22 : 0),
    atkSpeed: def.atkSpeed * (1 + (animeTier === 2 ? 0.48 : animeTier === 1 ? 0.22 : 0)),
    critChance: 0.12 + (animeTier === 2 ? 0.3 : animeTier === 1 ? 0.15 : 0),
    critMult: 1.55 + (spTier === 2 ? 0.45 : spTier === 1 ? 0.2 : 0),
    dodgeChance: retroTier === 2 ? 0.24 : retroTier === 1 ? 0.12 : 0,
    reflectRatio: soulsTier === 2 ? 0.26 : soulsTier === 1 ? 0.12 : 0,
    lifesteal: gamingTier === 2 ? 0.22 : gamingTier === 1 ? 0.1 : 0,
    splashRatio: spTier === 2 ? 0.4 : spTier === 1 ? 0.22 : 0,
    range: def.range,
    mana: 15,
    maxMana: def.maxMana,
    atkCooldown: 0.25 + (hashString(rosterUnit.uid) % 30) * 0.01,
    lungeTimer: 0,
    lungeDx: 0,
    lungeDy: 0,
    hitFlash: 0,
    specialFlash: 0,
    alive: true,
    faintProgress: 0,
    totalDamageDealt: 0,
  };
}

export function createBattleState(
  playerBoardUnits: ChessRosterUnit[],
  enemyBoardUnits: ChessRosterUnit[],
  round: number,
  seed = 1337,
): BattleState {
  const playerSynergies = computeActiveSynergies(playerBoardUnits);
  const enemySynergies = computeActiveSynergies(enemyBoardUnits);
  const enemyScale = 0.8 + Math.min(round, 15) * 0.055;

  const units: BattleUnit[] = [];
  for (const u of playerBoardUnits) {
    const built = buildBattleUnit(u, 'player', playerSynergies, 1);
    if (built) units.push(built);
  }
  for (const u of enemyBoardUnits) {
    const built = buildBattleUnit(u, 'enemy', enemySynergies, enemyScale);
    if (built) units.push(built);
  }

  return {
    elapsed: 0,
    units,
    projectiles: [],
    popups: [],
    shockwaves: [],
    nextFxId: 1,
    outcome: 'ongoing',
    playerSynergies,
    enemySynergies,
    rngSeed: seed + round * 7919,
  };
}

export interface BattleStepEvents {
  hits: number;
  crits: number;
  specials: number;
  faints: number;
}

function applyDamage(
  state: BattleState,
  attacker: BattleUnit | undefined,
  target: BattleUnit,
  rawDamage: number,
  isCrit: boolean,
  isSpecial: boolean,
  events: BattleStepEvents,
  allowReflect = true,
): void {
  if (!target.alive) return;

  if (!isSpecial && nextBattleRng(state) < target.dodgeChance) {
    state.popups.push({
      id: state.nextFxId++,
      x: target.x,
      y: target.y - 0.35,
      text: 'DODGE',
      color: '#7dd3fc',
      age: 0,
      ttl: 0.65,
      big: false,
    });
    return;
  }

  const mitigation = 100 / (100 + Math.max(0, target.armor));
  let dmg = Math.max(1, Math.round(rawDamage * mitigation));
  const shieldAbsorb = Math.min(target.shield, dmg);
  target.shield -= shieldAbsorb;
  const hpDmg = dmg - shieldAbsorb;
  target.hp = Math.max(0, target.hp - hpDmg);
  target.mana = Math.min(target.maxMana, target.mana + 10);
  target.hitFlash = 0.14;

  if (attacker) {
    attacker.totalDamageDealt += dmg;
    if (attacker.lifesteal > 0 && attacker.alive) {
      const heal = Math.max(1, Math.round(hpDmg * attacker.lifesteal));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    }
  }

  events.hits++;
  if (isCrit) events.crits++;

  state.popups.push({
    id: state.nextFxId++,
    x: target.x + (nextBattleRng(state) - 0.5) * 0.25,
    y: target.y - 0.28,
    text: `${isCrit ? '★' : ''}${dmg}`,
    color: isSpecial ? '#fde047' : isCrit ? '#fb7185' : shieldAbsorb >= dmg ? '#7dd3fc' : '#f8fafc',
    age: 0,
    ttl: isSpecial || isCrit ? 0.85 : 0.6,
    big: isSpecial || isCrit,
  });

  if (allowReflect && attacker && attacker.alive && target.reflectRatio > 0 && hpDmg > 0) {
    const reflected = Math.max(1, Math.round(hpDmg * target.reflectRatio));
    attacker.hp = Math.max(1, attacker.hp - reflected);
    attacker.hitFlash = Math.max(attacker.hitFlash, 0.08);
  }

  if (target.hp <= 0) {
    target.alive = false;
    events.faints++;
    state.shockwaves.push({
      id: state.nextFxId++,
      x: target.x,
      y: target.y,
      radius: 0.15,
      maxRadius: 1.05,
      color: target.accentHex,
      age: 0,
      ttl: 0.45,
    });
  }
}

export function stepBattle(state: BattleState, dt: number): BattleStepEvents {
  const events: BattleStepEvents = { hits: 0, crits: 0, specials: 0, faints: 0 };
  if (state.outcome !== 'ongoing') return events;

  const clampedDt = Math.min(0.08, Math.max(0.001, dt));
  state.elapsed += clampedDt;

  // Sudden-death overtime acceleration after 25s
  const overtimeMult = state.elapsed > 25 ? 1 + (state.elapsed - 25) * 0.08 : 1;

  for (const u of state.units) {
    u.hitFlash = Math.max(0, u.hitFlash - clampedDt);
    u.specialFlash = Math.max(0, u.specialFlash - clampedDt);
    u.lungeTimer = Math.max(0, u.lungeTimer - clampedDt);
    if (!u.alive) {
      u.faintProgress = Math.min(1, u.faintProgress + clampedDt * 2.5);
      continue;
    }

    // Find nearest living opponent
    let target: BattleUnit | null = null;
    let bestDist = Infinity;
    for (const other of state.units) {
      if (!other.alive || other.team === u.team) continue;
      const dist = Math.hypot(other.x - u.x, other.y - u.y);
      if (dist < bestDist) {
        bestDist = dist;
        target = other;
      }
    }
    if (!target) continue;

    const dx = target.x - u.x;
    const dy = target.y - u.y;
    const dist = Math.max(0.001, bestDist);

    if (dist > u.range) {
      const moveSpeed = (u.role === 'striker' ? 1.55 : u.role === 'vanguard' ? 1.25 : 1.1) * clampedDt;
      u.x += (dx / dist) * moveSpeed;
      u.y += (dy / dist) * moveSpeed;

      // Soft separation from living allies
      for (const ally of state.units) {
        if (!ally.alive || ally.uid === u.uid) continue;
        const sdx = u.x - ally.x;
        const sdy = u.y - ally.y;
        const sd = Math.hypot(sdx, sdy);
        if (sd > 0.001 && sd < 0.72) {
          const push = (0.72 - sd) * 2.1 * clampedDt;
          u.x += (sdx / sd) * push;
          u.y += (sdy / sd) * push;
        }
      }
      u.x = Math.max(0.35, Math.min(BOARD_COLS - 0.35, u.x));
      u.y = Math.max(0.35, Math.min(BOARD_ROWS - 0.35, u.y));
    }

    u.atkCooldown -= clampedDt * u.atkSpeed * Math.min(2, overtimeMult);
    if (dist <= u.range + 0.15 && u.atkCooldown <= 0) {
      u.atkCooldown = 1;
      const useSpecial = u.mana >= u.maxMana;
      if (useSpecial) {
        u.mana = 0;
        u.specialFlash = 0.45;
        events.specials++;
        state.shockwaves.push({
          id: state.nextFxId++,
          x: u.x,
          y: u.y,
          radius: 0.2,
          maxRadius: u.role === 'mystic' ? 1.9 : 1.25,
          color: u.accentHex,
          age: 0,
          ttl: 0.5,
        });
        state.popups.push({
          id: state.nextFxId++,
          x: u.x,
          y: u.y - 0.58,
          text: u.specialName.slice(0, 14),
          color: '#fde047',
          age: 0,
          ttl: 0.85,
          big: true,
        });
        if (u.role === 'vanguard') {
          u.shield += Math.round(u.maxHp * 0.24);
        }
      } else {
        u.mana = Math.min(u.maxMana, u.mana + 18);
      }

      const isCrit = useSpecial || nextBattleRng(state) < u.critChance;
      const dmg = Math.round(
        u.atk * overtimeMult * (useSpecial ? 1.9 : 1) * (isCrit ? u.critMult : 1),
      );

      u.lungeTimer = 0.18;
      u.lungeDx = (dx / dist) * 0.28;
      u.lungeDy = (dy / dist) * 0.28;

      if (u.range > 2) {
        state.projectiles.push({
          id: state.nextFxId++,
          team: u.team,
          x: u.x,
          y: u.y,
          targetUid: target.uid,
          speed: useSpecial ? 6.8 : 5.4,
          damage: dmg,
          color: useSpecial ? '#fde047' : u.accentHex,
          isCrit,
          isSpecial: useSpecial,
          splashRatio: u.splashRatio,
          sourceUid: u.uid,
        });
      } else {
        applyDamage(state, u, target, dmg, isCrit, useSpecial, events);
        if (useSpecial && u.role === 'mystic') {
          for (const other of state.units) {
            if (!other.alive || other.team === u.team || other.uid === target.uid) continue;
            if (Math.hypot(other.x - target.x, other.y - target.y) <= 1.8) {
              applyDamage(state, u, other, Math.round(dmg * 0.55), false, true, events, false);
            }
          }
        } else if (u.splashRatio > 0) {
          for (const other of state.units) {
            if (!other.alive || other.team === u.team || other.uid === target.uid) continue;
            if (Math.hypot(other.x - target.x, other.y - target.y) <= 1.35) {
              applyDamage(state, u, other, Math.round(dmg * u.splashRatio), false, false, events, false);
            }
          }
        }
      }
    }
  }

  // Update projectiles
  const nextProjectiles: BattleProjectile[] = [];
  for (const p of state.projectiles) {
    const target = state.units.find((u) => u.uid === p.targetUid && u.alive);
    if (!target) continue;
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy);
    const step = p.speed * clampedDt;
    if (dist <= step + 0.22) {
      const attacker = state.units.find((u) => u.uid === p.sourceUid);
      applyDamage(state, attacker, target, p.damage, p.isCrit, p.isSpecial, events);
      if (p.splashRatio > 0 || p.isSpecial) {
        const splashMult = p.isSpecial ? Math.max(0.45, p.splashRatio) : p.splashRatio;
        for (const other of state.units) {
          if (!other.alive || other.team === p.team || other.uid === target.uid) continue;
          if (Math.hypot(other.x - target.x, other.y - target.y) <= 1.35) {
            applyDamage(state, attacker, other, Math.round(p.damage * splashMult), false, false, events, false);
          }
        }
      }
    } else {
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      nextProjectiles.push(p);
    }
  }
  state.projectiles = nextProjectiles;

  // Update visual FX
  state.popups = state.popups
    .map((pop) => ({ ...pop, age: pop.age + clampedDt, y: pop.y - clampedDt * 0.55 }))
    .filter((pop) => pop.age < pop.ttl);
  state.shockwaves = state.shockwaves
    .map((sw) => {
      const age = sw.age + clampedDt;
      const t = Math.min(1, age / sw.ttl);
      return { ...sw, age, radius: 0.15 + (sw.maxRadius - 0.15) * (1 - (1 - t) * (1 - t)) };
    })
    .filter((sw) => sw.age < sw.ttl);

  const playerAlive = state.units.some((u) => u.team === 'player' && u.alive);
  const enemyAlive = state.units.some((u) => u.team === 'enemy' && u.alive);
  if (!playerAlive && !enemyAlive) {
    state.outcome = 'draw';
  } else if (!enemyAlive) {
    state.outcome = 'victory';
  } else if (!playerAlive) {
    state.outcome = 'defeat';
  } else if (state.elapsed >= 45) {
    // Tie-breaker at 45s by total remaining HP ratio
    const pRatio = state.units.filter((u) => u.team === 'player' && u.alive).reduce((s, u) => s + u.hp, 0);
    const eRatio = state.units.filter((u) => u.team === 'enemy' && u.alive).reduce((s, u) => s + u.hp, 0);
    state.outcome = pRatio >= eRatio ? 'victory' : 'defeat';
  }

  return events;
}

export function loadVectorChessRecords(): VectorChessRecords {
  const fallback: VectorChessRecords = {
    bestRound: 0,
    bestStreak: 0,
    wins3v3: 0,
    wins5v5: 0,
    totalClashes: 0,
  };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(VECTOR_CHESS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<VectorChessRecords>;
    return {
      bestRound: Number(parsed.bestRound) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      wins3v3: Number(parsed.wins3v3) || 0,
      wins5v5: Number(parsed.wins5v5) || 0,
      totalClashes: Number(parsed.totalClashes) || 0,
    };
  } catch {
    return fallback;
  }
}

export function saveVectorChessRecords(records: VectorChessRecords): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(VECTOR_CHESS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore quota issues
  }
}
