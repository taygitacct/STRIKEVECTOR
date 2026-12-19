import { BOSS_CATALOG, type BossCatalogEntry } from './bossCatalog';
import { getBossThemeTrack, type ArcadeTrackDef } from './musicTracks';

export type RhythmDifficulty = 'easy' | 'normal' | 'hyper';
export type RhythmLane = 0 | 1 | 2 | 3;
export type RhythmJudgment = 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
export type RhythmGrade = 'S+' | 'S' | 'A' | 'B' | 'C';

export interface RhythmNote {
  id: number;
  lane: RhythmLane;
  timeSec: number;
  midi: number;
  isAccent: boolean;
  hit: boolean;
  missed: boolean;
}

export interface RhythmChart {
  trackId: string;
  title: string;
  bossId: string;
  bossName: string;
  bpm: number;
  durationSec: number;
  difficulty: RhythmDifficulty;
  accentHex: string;
  notes: RhythmNote[];
}

export interface RhythmPresetBoss {
  boss: BossCatalogEntry;
  track: ArcadeTrackDef;
  category: 'Creators' | 'Anime' | 'Dark Souls' | 'Gaming';
}

export const LANE_KEYS_LABEL = ['D / ←', 'F / ↓', 'J / ↑', 'K / →'] as const;
export const LANE_COLORS = ['#38bdf8', '#facc15', '#ec4899', '#4ade80'] as const;

export const TIMING_WINDOWS = {
  PERFECT: 0.068,
  GREAT: 0.125,
  GOOD: 0.185,
} as const;

export function judgeTimingOffset(absDiffSec: number): RhythmJudgment | null {
  if (absDiffSec <= TIMING_WINDOWS.PERFECT) return 'PERFECT';
  if (absDiffSec <= TIMING_WINDOWS.GREAT) return 'GREAT';
  if (absDiffSec <= TIMING_WINDOWS.GOOD) return 'GOOD';
  return null;
}

export function scoreForJudgment(j: RhythmJudgment, combo: number): number {
  const mult = Math.min(4, 1 + Math.floor(combo / 10) * 0.5);
  if (j === 'PERFECT') return Math.round(300 * mult);
  if (j === 'GREAT') return Math.round(200 * mult);
  if (j === 'GOOD') return Math.round(100 * mult);
  return 0;
}

export function computeRhythmGrade(
  perfects: number,
  greats: number,
  goods: number,
  misses: number,
): RhythmGrade {
  const total = Math.max(1, perfects + greats + goods + misses);
  const acc = (perfects + greats * 0.72 + goods * 0.4) / total;
  if (acc >= 0.94 && misses === 0) return 'S+';
  if (acc >= 0.88) return 'S';
  if (acc >= 0.74) return 'A';
  if (acc >= 0.56) return 'B';
  return 'C';
}

export function buildRhythmChartFromTrack(
  boss: BossCatalogEntry,
  track: ArcadeTrackDef,
  difficulty: RhythmDifficulty,
  loops = 2,
): RhythmChart {
  const bpm = Math.max(76, Math.min(196, track.bpm || 120));
  const stepSec = 60 / bpm / 4; // 16th note grid matching musicTracks.ts
  const leadInSec = 1.6;
  const melody = track.melodyNotes ?? [];
  const bass = track.bassNotes ?? [];
  const steps = Math.max(32, melody.length || bass.length || 64);

  const notes: RhythmNote[] = [];
  let id = 1;
  let lastPlacedStep = -10;
  let prevLane = 0;

  const minGap = difficulty === 'easy' ? 4 : difficulty === 'normal' ? 2 : 1;

  for (let loop = 0; loop < loops; loop += 1) {
    for (let s = 0; s < steps; s += 1) {
      const globalStep = loop * steps + s;
      const m = melody[s];
      const b = bass[s];
      const hasNote = typeof m === 'number' && m > 0;
      const hasBass = typeof b === 'number' && b > 0;

      if (difficulty === 'easy' && s % 4 !== 0) continue;
      if (difficulty === 'normal' && !hasNote && !(s % 4 === 0 && hasBass)) continue;
      if (difficulty === 'hyper' && !hasNote && !hasBass) continue;
      if (globalStep - lastPlacedStep < minGap) continue;

      const pitch = hasNote ? (m as number) : (b as number);
      let lane = (((pitch % 4) + 4) % 4) as RhythmLane;
      if (lane === prevLane && s % 2 === 1) {
        lane = ((lane + 1) % 4) as RhythmLane;
      }
      prevLane = lane;
      lastPlacedStep = globalStep;

      notes.push({
        id: id++,
        lane,
        timeSec: leadInSec + globalStep * stepSec,
        midi: pitch,
        isAccent: s % 8 === 0 || (hasNote && hasBass),
        hit: false,
        missed: false,
      });
    }
  }

  // Fallback pulse chart if a track ever has sparse note data
  if (notes.length < 16) {
    const beatSec = 60 / bpm;
    for (let i = 0; i < 48; i += 1) {
      notes.push({
        id: id++,
        lane: (i % 4) as RhythmLane,
        timeSec: leadInSec + i * beatSec,
        midi: 60 + (i % 12),
        isAccent: i % 4 === 0,
        hit: false,
        missed: false,
      });
    }
  }

  const durationSec = (notes[notes.length - 1]?.timeSec ?? 24) + 2.2;

  return {
    trackId: `${boss.id}:${track.id}`,
    title: track.title,
    bossId: boss.id,
    bossName: boss.name,
    bpm,
    durationSec,
    difficulty,
    accentHex: boss.accentHex ?? '#38bdf8',
    notes,
  };
}

export function getFeaturedRhythmBosses(): RhythmPresetBoss[] {
  const featuredIds: Array<{ id: string; category: RhythmPresetBoss['category'] }> = [
    { id: 'shoeonhead', category: 'Creators' },
    { id: 'ironmouse', category: 'Creators' },
    { id: 'technoblade', category: 'Creators' },
    { id: 'vsauce_michael', category: 'Creators' },
    { id: 'ds_artorias', category: 'Dark Souls' },
    { id: 'ds_vaelor', category: 'Dark Souls' },
    { id: 'jjk_boss_sukuna', category: 'Anime' },
    { id: 'op_boss_kaido', category: 'Anime' },
    { id: 'kny_boss_muzan', category: 'Anime' },
    { id: 'bl_boss_aizen', category: 'Anime' },
    { id: 'sg_boss_metal_sonic', category: 'Gaming' },
    { id: 'hk_boss_hollow_knight', category: 'Gaming' },
    { id: 'dm_boss_cyberdemon', category: 'Gaming' },
    { id: 'nin_boss_bowser', category: 'Gaming' },
    { id: 'arc_boss_jinx_boss', category: 'Gaming' },
    { id: 'cp_boss_smasher', category: 'Gaming' },
  ];

  const byId = new Map(BOSS_CATALOG.map((b) => [b.id, b]));
  const out: RhythmPresetBoss[] = [];
  for (const item of featuredIds) {
    const boss = byId.get(item.id);
    if (!boss) continue;
    const track = getBossThemeTrack(boss.id, boss.modes[0] ?? 'story', boss.name);
    if (track) {
      out.push({ boss, track, category: item.category });
    }
  }
  return out;
}
