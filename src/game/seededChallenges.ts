/**
 * Daily & Weekly Seeded Challenges (Section 1.6):
 * - Deterministic daily & weekly seed codes shared across all players
 * - Automatic Monday 00:00 UTC weekly rollover & reset countdown
 * - Featured seeded tracks for Roguelike, Vampire Survivors, and Mega & Sonic Speedrun
 * - Local weekly leaderboard record persistence
 */

export const SEEDED_RECORDS_STORAGE_KEY = 'strikevector_weekly_seeds_v1';

export type SeededModeId = 'roguelike' | 'vampire_survivors' | 'mega_sonic';
export type SeedPeriod = 'daily' | 'weekly';

export interface SeededChallengeSpec {
  id: string;
  period: SeedPeriod;
  mode: SeededModeId;
  title: string;
  modeLabel: string;
  seedCode: string;
  seedNumber: number;
  dateKey: string;
  modifierTag: string;
  description: string;
  scoreLabel: string;
}

export interface SeededRecordEntry {
  challengeId: string;
  seedCode: string;
  mode: SeededModeId;
  bestScore: number;
  attempts: number;
  achievedAt: number;
}

export interface SeededRecordsState {
  weekKey: string;
  dailyKey: string;
  entries: Record<string, SeededRecordEntry>;
  weeklyHistory: Array<{
    weekKey: string;
    totalBestScore: number;
    completedCount: number;
  }>;
}

/** Deterministic FNV-1a string hash -> unsigned 32-bit seed integer. */
export function hashSeedCode(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG matching Vectormon/Core conventions. */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** UTC YYYY-MM-DD key. */
export function getUtcDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO-8601 UTC week key (YYYY-Www) rolling over every Monday 00:00 UTC. */
export function getIsoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Milliseconds remaining until next Monday 00:00 UTC weekly reset. */
export function getMsUntilWeeklyReset(date = new Date()): number {
  const day = date.getUTCDay(); // 0=Sun..6=Sat
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  const nextMonday = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + daysUntilMonday,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, nextMonday - date.getTime());
}

/** Format reset countdown concisely (e.g., "3d 14h 22m"). */
export function formatResetCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

const ROGUELIKE_MODS = [
  'Hyper Draft · Fast Escalation',
  'Crit Surge · High Stakes',
  'Double Boss Seed · Glass Run',
  'Relic Rush · Turbo Arena',
];

const VS_MODS = [
  'Mad Forest · Perimeter Swarm',
  'Gothic Library · Relic Sprint',
  'Night City 2077 · Neon Horde',
  'Boss Pantheon · Reaper Race',
];

const MS_MODS = [
  'Rail Blitz · Zero Margin',
  'Ring Rush · Par Chaser',
  'Boss Gauntlet · Act Sprint',
  'Spin-Dash Circuit · Ghost Trial',
];

function makeShortTag(seedNumber: number): string {
  return seedNumber.toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

/** Generate identical Daily & Weekly seeded challenges for every player. */
export function getActiveSeededChallenges(date = new Date()): {
  dailyKey: string;
  weekKey: string;
  resetInMs: number;
  daily: SeededChallengeSpec[];
  weekly: SeededChallengeSpec[];
} {
  const dailyKey = getUtcDateKey(date);
  const weekKey = getIsoWeekKey(date);
  const resetInMs = getMsUntilWeeklyReset(date);

  const buildSet = (period: SeedPeriod, dateKey: string): SeededChallengeSpec[] => {
    const prefix = period === 'daily' ? 'SVD' : 'SVW';
    const rlSeed = hashSeedCode(`${prefix}:rl:${dateKey}`);
    const vsSeed = hashSeedCode(`${prefix}:vs:${dateKey}`);
    const msSeed = hashSeedCode(`${prefix}:ms:${dateKey}`);
    const rlRng = createSeededRng(rlSeed);
    const vsRng = createSeededRng(vsSeed);
    const msRng = createSeededRng(msSeed);

    const rlMod = ROGUELIKE_MODS[Math.floor(rlRng() * ROGUELIKE_MODS.length)]!;
    const vsMod = VS_MODS[Math.floor(vsRng() * VS_MODS.length)]!;
    const msMod = MS_MODS[Math.floor(msRng() * MS_MODS.length)]!;

    const labelPrefix = period === 'daily' ? 'Daily' : 'Weekly';

    return [
      {
        id: `${period}_roguelike_${dateKey}`,
        period,
        mode: 'roguelike',
        title: `${labelPrefix} Roguelike Seed`,
        modeLabel: 'Roguelike',
        seedCode: `${prefix}-RL-${makeShortTag(rlSeed)}`,
        seedNumber: rlSeed,
        dateKey,
        modifierTag: rlMod,
        description: 'Identical stage flow and deterministic perk draft seed for all challengers.',
        scoreLabel: 'Score',
      },
      {
        id: `${period}_vs_${dateKey}`,
        period,
        mode: 'vampire_survivors',
        title: `${labelPrefix} Survivors Seed`,
        modeLabel: 'Vampire Survivors',
        seedCode: `${prefix}-VS-${makeShortTag(vsSeed)}`,
        seedNumber: vsSeed,
        dateKey,
        modifierTag: vsMod,
        description: 'Matched horde spawn seed and relic layout across the entire arena.',
        scoreLabel: 'Kills',
      },
      {
        id: `${period}_ms_${dateKey}`,
        period,
        mode: 'mega_sonic',
        title: `${labelPrefix} Speedrun Seed`,
        modeLabel: 'Mega & Sonic',
        seedCode: `${prefix}-MS-${makeShortTag(msSeed)}`,
        seedNumber: msSeed,
        dateKey,
        modifierTag: msMod,
        description: 'Fixed boss act seed for pure platforming speedrun splits.',
        scoreLabel: 'Score',
      },
    ];
  };

  return {
    dailyKey,
    weekKey,
    resetInMs,
    daily: buildSet('daily', dailyKey),
    weekly: buildSet('weekly', weekKey),
  };
}

/** Pick deterministic starting Mega & Sonic stage (1..324) from a seed number. */
export function getSeededMegaSonicStartStage(seedNumber: number): number {
  return (Math.abs(Math.floor(seedNumber)) % 324) + 1;
}

/** Pick deterministic Vampire Survivors stage index (0..7) from a seed number. */
export function getSeededVsStageIndex(seedNumber: number, stageCount = 8): number {
  const safeCount = Math.max(1, stageCount);
  return Math.abs(Math.floor(seedNumber)) % safeCount;
}

export function loadSeededRecords(date = new Date()): SeededRecordsState {
  const weekKey = getIsoWeekKey(date);
  const dailyKey = getUtcDateKey(date);
  const empty: SeededRecordsState = {
    weekKey,
    dailyKey,
    entries: {},
    weeklyHistory: [],
  };

  try {
    if (typeof localStorage === 'undefined') return empty;
    const raw = localStorage.getItem(SEEDED_RECORDS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<SeededRecordsState>;
    const prevEntries = parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {};
    const prevHistory = Array.isArray(parsed.weeklyHistory) ? parsed.weeklyHistory : [];

    // Automatic weekly rollover reset!
    if (parsed.weekKey && parsed.weekKey !== weekKey) {
      const weeklyVals = Object.values(prevEntries).filter((e) => e.challengeId.startsWith('weekly_'));
      const totalBestScore = weeklyVals.reduce((sum, e) => sum + e.bestScore, 0);
      const archived =
        weeklyVals.length > 0
          ? [{ weekKey: parsed.weekKey, totalBestScore, completedCount: weeklyVals.length }, ...prevHistory].slice(0, 12)
          : prevHistory.slice(0, 12);
      const rolled: SeededRecordsState = {
        weekKey,
        dailyKey,
        entries: {},
        weeklyHistory: archived,
      };
      localStorage.setItem(SEEDED_RECORDS_STORAGE_KEY, JSON.stringify(rolled));
      return rolled;
    }

    return {
      weekKey,
      dailyKey,
      entries: prevEntries,
      weeklyHistory: prevHistory.slice(0, 12),
    };
  } catch {
    return empty;
  }
}

export function recordSeededRunScore(
  spec: SeededChallengeSpec,
  rawScore: number,
  date = new Date(),
): SeededRecordsState {
  const score = Math.max(0, Math.round(rawScore));
  const state = loadSeededRecords(date);
  const prev = state.entries[spec.id];
  const nextEntry: SeededRecordEntry = {
    challengeId: spec.id,
    seedCode: spec.seedCode,
    mode: spec.mode,
    bestScore: prev ? Math.max(prev.bestScore, score) : score,
    attempts: (prev?.attempts ?? 0) + 1,
    achievedAt: Date.now(),
  };
  const updated: SeededRecordsState = {
    ...state,
    entries: {
      ...state.entries,
      [spec.id]: nextEntry,
    },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SEEDED_RECORDS_STORAGE_KEY, JSON.stringify(updated));
    }
  } catch {
    // Ignore storage quota issues
  }
  return updated;
}
