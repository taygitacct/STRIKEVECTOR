import { BOSS_CATALOG, type BossCompendiumState } from '../game/bossCatalog';
import type { LocalRecords } from '../game/types';

export type TrophyRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type TrophyCategory =
  | 'Cross-Mode'
  | 'Boss Mastery'
  | 'Vectormon'
  | 'Mega & Sonic'
  | 'Survivors'
  | 'Rhythm Duel'
  | 'Core Modes';

export interface CrossModeTrophy {
  id: string;
  title: string;
  category: TrophyCategory;
  rarity: TrophyRarity;
  description: string;
  rewardLabel: string;
  current: number;
  target: number;
  unlocked: boolean;
  accentHex: string;
}

export interface RhythmScoreMap {
  [trackId: string]: {
    bestScore: number;
    bestCombo: number;
    bestGrade: string;
    plays: number;
  };
}

export interface VectormonSummarySnapshot {
  badges: number;
  caughtDex: number;
  battlesWon: number;
  partyCount: number;
  hasChampion: boolean;
}

export interface CrossModeProfile {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  rankTitle: string;
  unlockedBossCount: number;
  totalBossCount: number;
  unlockedTrophies: number;
  totalTrophies: number;
  trophies: CrossModeTrophy[];
  perks: {
    shinyCharm: boolean;
    goldenAura: boolean;
    jukeboxMaster: boolean;
    creatorLegend: boolean;
    speedrunnerTrail: boolean;
    championBanner: boolean;
  };
  vectormon: VectormonSummarySnapshot;
  rhythmTracksCleared: number;
  rhythmBestScore: number;
}

export const RHYTHM_SCORES_KEY = 'strikevector_rhythm_scores_v1';
const VECTORMON_SAVE_KEY = 'strikevector_vectormon_save_v1';

export function loadRhythmScores(): RhythmScoreMap {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(RHYTHM_SCORES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as RhythmScoreMap) : {};
  } catch {
    return {};
  }
}

export function saveRhythmScore(
  trackId: string,
  score: number,
  combo: number,
  grade: string,
): RhythmScoreMap {
  const map = loadRhythmScores();
  const prev = map[trackId];
  const gradeRank = (g: string) =>
    g === 'S+' ? 6 : g === 'S' ? 5 : g === 'A' ? 4 : g === 'B' ? 3 : g === 'C' ? 2 : 1;
  map[trackId] = {
    bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
    bestCombo: Math.max(prev?.bestCombo ?? 0, Math.round(combo)),
    bestGrade:
      !prev || gradeRank(grade) >= gradeRank(prev.bestGrade) ? grade : prev.bestGrade,
    plays: (prev?.plays ?? 0) + 1,
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(RHYTHM_SCORES_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore storage quota errors
  }
  return map;
}

export function loadVectormonSummary(): VectormonSummarySnapshot {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { badges: 0, caughtDex: 0, battlesWon: 0, partyCount: 0, hasChampion: false };
    }
    const raw = window.localStorage.getItem(VECTORMON_SAVE_KEY);
    if (!raw) {
      return { badges: 0, caughtDex: 0, battlesWon: 0, partyCount: 0, hasChampion: false };
    }
    const data = JSON.parse(raw) as {
      badges?: string[];
      caughtDex?: string[];
      battlesWon?: number;
      party?: unknown[];
      hallOfFame?: boolean;
    };
    const badges = Array.isArray(data.badges) ? data.badges.length : 0;
    return {
      badges,
      caughtDex: Array.isArray(data.caughtDex) ? data.caughtDex.length : 0,
      battlesWon: typeof data.battlesWon === 'number' ? data.battlesWon : 0,
      partyCount: Array.isArray(data.party) ? data.party.length : 0,
      hasChampion: Boolean(data.hallOfFame) || badges >= 10,
    };
  } catch {
    return { badges: 0, caughtDex: 0, battlesWon: 0, partyCount: 0, hasChampion: false };
  }
}

export function getMasteryRankTitle(level: number): string {
  if (level >= 40) return 'Omni-Vector Legend';
  if (level >= 28) return 'Dimensional Champion';
  if (level >= 18) return 'Vault Archivist';
  if (level >= 10) return 'Arena Veteran';
  if (level >= 5) return 'Rising Striker';
  return 'Rookie Fighter';
}

export function computeCrossModeProfile(
  records: LocalRecords,
  compendium: BossCompendiumState,
): CrossModeProfile {
  const totalBossCount = BOSS_CATALOG.length;
  const unlockedBossIds = new Set(Object.keys(compendium.defeated ?? {}));
  const unlockedBossCount = unlockedBossIds.size;
  const creatorCount = BOSS_CATALOG.filter(
    (b) => b.kind === 'creator' && unlockedBossIds.has(b.id),
  ).length;
  const dsCount = BOSS_CATALOG.filter(
    (b) => b.kind === 'dark_souls' && unlockedBossIds.has(b.id),
  ).length;
  const spCount = BOSS_CATALOG.filter(
    (b) => b.kind === 'south_park' && unlockedBossIds.has(b.id),
  ).length;

  const vm = loadVectormonSummary();
  const rhythmMap = loadRhythmScores();
  const rhythmEntries = Object.values(rhythmMap);
  const rhythmTracksCleared = rhythmEntries.filter((r) => r.plays > 0).length;
  const rhythmBestScore = rhythmEntries.reduce((acc, r) => Math.max(acc, r.bestScore), 0);
  const hasRhythmRankA = rhythmEntries.some((r) =>
    ['S+', 'S', 'A'].includes(r.bestGrade),
  );

  const survivalSec = Math.floor(records.survivalBestTime ?? 0);
  const vsSec = Math.floor(records.vampireSurvivorsBestTime ?? 0);
  const megaStage = records.megaSonicBestStage ?? 0;
  const rogueFloor = records.roguelikeBestStage ?? 0;
  const storyWins = records.storyBestStage >= 10 ? 1 : 0;
  const totalKills = records.lifetimeKills ?? 0;

  const trophies: CrossModeTrophy[] = [
    {
      id: 'first_blood',
      title: 'First Blood',
      category: 'Boss Mastery',
      rarity: 'common',
      description: 'Defeat and unlock your first boss in any mode.',
      rewardLabel: 'Vault Keycard',
      current: Math.min(1, unlockedBossCount),
      target: 1,
      unlocked: unlockedBossCount >= 1,
      accentHex: '#38bdf8',
    },
    {
      id: 'boss_collector_25',
      title: 'Vault Curator',
      category: 'Boss Mastery',
      rarity: 'rare',
      description: 'Unlock 25 bosses across the 324-boss catalog.',
      rewardLabel: 'Silver Frame',
      current: Math.min(25, unlockedBossCount),
      target: 25,
      unlocked: unlockedBossCount >= 25,
      accentHex: '#a78bfa',
    },
    {
      id: 'boss_collector_100',
      title: 'Omni-Catalog Master',
      category: 'Boss Mastery',
      rarity: 'legendary',
      description: 'Unlock 100 bosses across modes & universes.',
      rewardLabel: 'Golden Aura',
      current: Math.min(100, unlockedBossCount),
      target: 100,
      unlocked: unlockedBossCount >= 100,
      accentHex: '#facc15',
    },
    {
      id: 'souls_shiny_charm',
      title: 'Ashen Shiny Charm',
      category: 'Cross-Mode',
      rarity: 'epic',
      description: 'Defeat 3 Dark Souls bosses (or earn 500 kills) to boost Vectormon shiny odds 3x!',
      rewardLabel: 'Vectormon Shiny Charm',
      current: Math.min(3, dsCount + (totalKills >= 500 ? 3 : 0)),
      target: 3,
      unlocked: dsCount >= 3 || totalKills >= 500,
      accentHex: '#fde047',
    },
    {
      id: 'creator_fan',
      title: 'Algorithm Breaker',
      category: 'Boss Mastery',
      rarity: 'rare',
      description: 'Encounter & unlock 5 YouTube/Creator bosses.',
      rewardLabel: 'Creator Badge',
      current: Math.min(5, creatorCount),
      target: 5,
      unlocked: creatorCount >= 5,
      accentHex: '#ec4899',
    },
    {
      id: 'south_park_regular',
      title: 'Quiet Mountain Town',
      category: 'Core Modes',
      rarity: 'common',
      description: 'Unlock 3 South Park bosses.',
      rewardLabel: 'Cardboard Banner',
      current: Math.min(3, spCount),
      target: 3,
      unlocked: spCount >= 3,
      accentHex: '#fb923c',
    },
    {
      id: 'survivor_veteran',
      title: 'Neon Endurance',
      category: 'Core Modes',
      rarity: 'rare',
      description: 'Survive 3:00 in Survival or clear Roguelike Floor 3.',
      rewardLabel: 'Cobalt Trail',
      current: Math.min(180, Math.max(survivalSec, rogueFloor * 60)),
      target: 180,
      unlocked: survivalSec >= 180 || rogueFloor >= 3,
      accentHex: '#22d3ee',
    },
    {
      id: 'story_champion',
      title: 'Arc Defender',
      category: 'Core Modes',
      rarity: 'rare',
      description: 'Clear Story Mode at least once.',
      rewardLabel: 'Champion Crest',
      current: Math.min(1, storyWins),
      target: 1,
      unlocked: storyWins >= 1,
      accentHex: '#4ade80',
    },
    {
      id: 'vm_gym_challenger',
      title: 'Badge Collector',
      category: 'Vectormon',
      rarity: 'rare',
      description: 'Earn 3 Gym Badges in Vectormon RPG.',
      rewardLabel: 'Jukebox Pin',
      current: Math.min(3, vm.badges),
      target: 3,
      unlocked: vm.badges >= 3,
      accentHex: '#f59e0b',
    },
    {
      id: 'vm_champion',
      title: 'Vector League Champion',
      category: 'Vectormon',
      rarity: 'legendary',
      description: 'Earn all 10 Gym Badges or catch 50 Vectormon.',
      rewardLabel: 'Crown Banner',
      current: Math.min(10, Math.max(vm.badges, Math.floor(vm.caughtDex / 5))),
      target: 10,
      unlocked: vm.hasChampion || vm.caughtDex >= 50,
      accentHex: '#fde047',
    },
    {
      id: 'mega_speedrunner',
      title: 'Blue Blur Speedrunner',
      category: 'Mega & Sonic',
      rarity: 'epic',
      description: 'Reach Stage 5 in Mega & Sonic Boss Rush.',
      rewardLabel: 'Hyper Speed Trail',
      current: Math.min(5, megaStage),
      target: 5,
      unlocked: megaStage >= 5,
      accentHex: '#38bdf8',
    },
    {
      id: 'vs_night_hunter',
      title: 'Midnight Survivor',
      category: 'Survivors',
      rarity: 'rare',
      description: 'Last 5:00 in Vampire Survivors mode.',
      rewardLabel: 'Crimson Frame',
      current: Math.min(300, vsSec),
      target: 300,
      unlocked: vsSec >= 300,
      accentHex: '#f43f5e',
    },
    {
      id: 'rhythm_virtuoso',
      title: 'Beat Parry Virtuoso',
      category: 'Rhythm Duel',
      rarity: 'epic',
      description: 'Earn Rank A or better on any Rhythm Boss Duel track.',
      rewardLabel: 'Jukebox Master Emblem',
      current: hasRhythmRankA ? 1 : 0,
      target: 1,
      unlocked: hasRhythmRankA,
      accentHex: '#c084fc',
    },
    {
      id: 'rhythm_tour',
      title: 'Soundtrack Tourist',
      category: 'Rhythm Duel',
      rarity: 'rare',
      description: 'Complete 3 different tracks in Rhythm Boss Duel.',
      rewardLabel: 'Synthwave Card',
      current: Math.min(3, rhythmTracksCleared),
      target: 3,
      unlocked: rhythmTracksCleared >= 3,
      accentHex: '#818cf8',
    },
  ];

  const unlockedTrophies = trophies.filter((t) => t.unlocked).length;
  const xp =
    unlockedBossCount * 45 +
    totalKills * 1 +
    vm.badges * 250 +
    vm.caughtDex * 35 +
    megaStage * 120 +
    storyWins * 300 +
    rogueFloor * 90 +
    rhythmTracksCleared * 110 +
    unlockedTrophies * 200;

  const xpPerLevel = 450;
  const level = Math.max(1, Math.floor(xp / xpPerLevel) + 1);
  const xpIntoLevel = xp % xpPerLevel;

  return {
    xp,
    level,
    xpIntoLevel,
    xpForNextLevel: xpPerLevel,
    rankTitle: getMasteryRankTitle(level),
    unlockedBossCount,
    totalBossCount,
    unlockedTrophies,
    totalTrophies: trophies.length,
    trophies,
    perks: {
      shinyCharm: trophies.some((t) => t.id === 'souls_shiny_charm' && t.unlocked),
      goldenAura: trophies.some((t) => t.id === 'boss_collector_100' && t.unlocked),
      jukeboxMaster: trophies.some((t) => t.id === 'rhythm_virtuoso' && t.unlocked),
      creatorLegend: trophies.some((t) => t.id === 'creator_fan' && t.unlocked),
      speedrunnerTrail: trophies.some((t) => t.id === 'mega_speedrunner' && t.unlocked),
      championBanner: trophies.some((t) => t.id === 'vm_champion' && t.unlocked),
    },
    vectormon: vm,
    rhythmTracksCleared,
    rhythmBestScore,
  };
}

/** Check whether the player has unlocked the cross-mode Shiny Charm (3x odds in Vectormon!) */
export function hasUnlockedShinyCharm(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const rawComp = window.localStorage.getItem('strikevector_boss_compendium_v1');
    const rawRec = window.localStorage.getItem('strikevector_records_v1');
    const comp = rawComp
      ? (JSON.parse(rawComp) as { defeated?: Record<string, unknown> })
      : {};
    const rec = rawRec ? (JSON.parse(rawRec) as { lifetimeKills?: number }) : {};
    if ((rec.lifetimeKills ?? 0) >= 500) return true;
    const ids = new Set(Object.keys(comp.defeated ?? {}));
    const dsCount = BOSS_CATALOG.filter((b) => b.kind === 'dark_souls' && ids.has(b.id)).length;
    return dsCount >= 3;
  } catch {
    return false;
  }
}
