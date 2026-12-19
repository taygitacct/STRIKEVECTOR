/**
 * Ranked 1v1 / 2v2 Draft Arena — Pure Logic & Persistence (Section 1.6)
 * - Alternating Ban & Pick perk phase before combat
 * - Visible Best-of-3 round tracking (first to 2 round wins)
 * - Ranked Elo MMR & win/loss streak tracking in localStorage
 */

export const DRAFT_ARENA_STORAGE_KEY = 'strikevector_draft_arena_v1';

export type DraftArenaFormat = '1v1' | '2v2';
export type DraftTeamSide = 'blue' | 'red';
export type DraftPhase = 'setup' | 'ban' | 'pick' | 'fight' | 'round_over' | 'match_over';

export type DraftPerkId =
  | 'crit_edge'
  | 'iron_ward'
  | 'vampiric'
  | 'blink_step'
  | 'storm_blade'
  | 'titan_poise'
  | 'rapid_fire'
  | 'overclock';

export interface DraftPerkDef {
  id: DraftPerkId;
  name: string;
  tag: string;
  description: string;
  accentHex: string;
  hpBonus?: number;
  damageMult?: number;
  speedMult?: number;
  damageTakenMult?: number;
  lifestealRatio?: number;
  critChanceBonus?: number;
  cooldownMult?: number;
  knockbackResist?: number;
}

export const DRAFT_PERK_POOL: readonly DraftPerkDef[] = [
  {
    id: 'crit_edge',
    name: 'Crit Edge',
    tag: '+25% Crit · +12% DMG',
    description: 'Razor timing boosts critical strikes and finisher power.',
    accentHex: '#f59e0b',
    damageMult: 1.12,
    critChanceBonus: 0.25,
  },
  {
    id: 'iron_ward',
    name: 'Iron Ward',
    tag: '+30 HP · -18% DMG Taken',
    description: 'Tempered vector plating absorbs incoming bursts.',
    accentHex: '#60a5fa',
    hpBonus: 30,
    damageTakenMult: 0.82,
  },
  {
    id: 'vampiric',
    name: 'Vampiric Fang',
    tag: '20% Lifesteal',
    description: 'Each strike siphons vitality directly back into your frame.',
    accentHex: '#fb7185',
    lifestealRatio: 0.2,
  },
  {
    id: 'blink_step',
    name: 'Blink Step',
    tag: '+22% Speed · -25% Dash CD',
    description: 'Ultra-responsive dash recovery and flanking speed.',
    accentHex: '#22d3ee',
    speedMult: 1.22,
    cooldownMult: 0.75,
  },
  {
    id: 'storm_blade',
    name: 'Storm Blade',
    tag: '+20% Strike DMG',
    description: 'Charged arc slashes hit harder and punish guard breaks.',
    accentHex: '#a78bfa',
    damageMult: 1.2,
  },
  {
    id: 'titan_poise',
    name: 'Titan Poise',
    tag: '+45 HP · -40% Knockback',
    description: 'Stand firm through heavy slams with armored footing.',
    accentHex: '#4ade80',
    hpBonus: 45,
    knockbackResist: 0.4,
  },
  {
    id: 'rapid_fire',
    name: 'Rapid Pulse',
    tag: '-30% Cooldowns',
    description: 'Fire energy bolts and chain attacks dramatically faster.',
    accentHex: '#f472b6',
    cooldownMult: 0.7,
  },
  {
    id: 'overclock',
    name: 'Overclock',
    tag: '+15% Speed · +15% DMG',
    description: 'Pushes frame output past safe thresholds for aggressive pressure.',
    accentHex: '#facc15',
    speedMult: 1.15,
    damageMult: 1.15,
  },
];

export function getDraftPerkById(id: DraftPerkId): DraftPerkDef {
  return DRAFT_PERK_POOL.find((p) => p.id === id) ?? DRAFT_PERK_POOL[0]!;
}

export interface AggregatedDraftStats {
  maxHp: number;
  damageMult: number;
  speedMult: number;
  damageTakenMult: number;
  lifestealRatio: number;
  critChance: number;
  cooldownMult: number;
  knockbackResist: number;
}

export function computeDraftFighterStats(
  perkIds: readonly DraftPerkId[],
  baseHp = 160,
): AggregatedDraftStats {
  let maxHp = baseHp;
  let damageMult = 1;
  let speedMult = 1;
  let damageTakenMult = 1;
  let lifestealRatio = 0;
  let critChance = 0.08;
  let cooldownMult = 1;
  let knockbackResist = 0;

  for (const id of perkIds) {
    const p = getDraftPerkById(id);
    if (p.hpBonus) maxHp += p.hpBonus;
    if (p.damageMult) damageMult *= p.damageMult;
    if (p.speedMult) speedMult *= p.speedMult;
    if (p.damageTakenMult) damageTakenMult *= p.damageTakenMult;
    if (p.lifestealRatio) lifestealRatio += p.lifestealRatio;
    if (p.critChanceBonus) critChance += p.critChanceBonus;
    if (p.cooldownMult) cooldownMult *= p.cooldownMult;
    if (p.knockbackResist) knockbackResist = Math.min(0.75, knockbackResist + p.knockbackResist);
  }

  return {
    maxHp: Math.round(maxHp),
    damageMult,
    speedMult,
    damageTakenMult: Math.max(0.45, damageTakenMult),
    lifestealRatio: Math.min(0.45, lifestealRatio),
    critChance: Math.min(0.65, critChance),
    cooldownMult: Math.max(0.45, cooldownMult),
    knockbackResist,
  };
}

export interface DraftStepDef {
  phase: 'ban' | 'pick';
  side: DraftTeamSide;
  label: string;
}

/** 6-step alternating Ban/Pick sequence for Bo3 Draft Arena. */
export const DRAFT_SEQUENCE: readonly DraftStepDef[] = [
  { phase: 'ban', side: 'blue', label: 'BLUE TEAM · BAN 1' },
  { phase: 'ban', side: 'red', label: 'RED TEAM · BAN 1' },
  { phase: 'pick', side: 'blue', label: 'BLUE TEAM · PICK 1' },
  { phase: 'pick', side: 'red', label: 'RED TEAM · PICK 1' },
  { phase: 'pick', side: 'red', label: 'RED TEAM · PICK 2' },
  { phase: 'pick', side: 'blue', label: 'BLUE TEAM · PICK 2' },
];

export interface DraftBoardState {
  stepIndex: number;
  banned: DraftPerkId[];
  bluePicks: DraftPerkId[];
  redPicks: DraftPerkId[];
}

export function createInitialDraftBoard(): DraftBoardState {
  return {
    stepIndex: 0,
    banned: [],
    bluePicks: [],
    redPicks: [],
  };
}

export function getCurrentDraftStep(board: DraftBoardState): DraftStepDef | null {
  return DRAFT_SEQUENCE[board.stepIndex] ?? null;
}

export function isPerkUnavailable(board: DraftBoardState, perkId: DraftPerkId): boolean {
  return (
    board.banned.includes(perkId) ||
    board.bluePicks.includes(perkId) ||
    board.redPicks.includes(perkId)
  );
}

export function applyDraftSelection(
  board: DraftBoardState,
  perkId: DraftPerkId,
): DraftBoardState | null {
  const step = getCurrentDraftStep(board);
  if (!step || isPerkUnavailable(board, perkId)) return null;

  if (step.phase === 'ban') {
    return {
      ...board,
      stepIndex: board.stepIndex + 1,
      banned: [...board.banned, perkId],
    };
  }
  return {
    ...board,
    stepIndex: board.stepIndex + 1,
    bluePicks: step.side === 'blue' ? [...board.bluePicks, perkId] : board.bluePicks,
    redPicks: step.side === 'red' ? [...board.redPicks, perkId] : board.redPicks,
  };
}

export function pickAiDraftChoice(
  board: DraftBoardState,
  rng?: () => number,
): DraftPerkId | null {
  const available = DRAFT_PERK_POOL.filter((p) => !isPerkUnavailable(board, p.id));
  if (available.length === 0) return null;
  const step = getCurrentDraftStep(board);
  if (!step) return null;
  // Prefer high-threat offensive bans and synergistic picks
  const priority: DraftPerkId[] =
    step.phase === 'ban'
      ? ['vampiric', 'storm_blade', 'crit_edge', 'overclock', 'titan_poise', 'iron_ward', 'rapid_fire', 'blink_step']
      : ['overclock', 'titan_poise', 'vampiric', 'crit_edge', 'storm_blade', 'iron_ward', 'blink_step', 'rapid_fire'];
  const ranked = priority.filter((id) => available.some((a) => a.id === id));
  if (ranked.length === 0) return available[0]!.id;
  if (rng && ranked.length > 1) {
    const topPool = ranked.slice(0, Math.min(3, ranked.length));
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * topPool.length);
    return topPool[idx] ?? ranked[0]!;
  }
  return ranked[0]!;
}

export interface DraftArenaRecords {
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  bestRating: number;
}

export function computeEloDelta(playerRating: number, opponentRating: number, won: boolean): number {
  const k = 32;
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const actual = won ? 1 : 0;
  return Math.round(k * (actual - expected));
}

export function getRankBadgeForRating(rating: number): { label: string; colorHex: string } {
  if (rating >= 1500) return { label: 'GRANDMASTER', colorHex: '#f43f5e' };
  if (rating >= 1350) return { label: 'DIAMOND', colorHex: '#38bdf8' };
  if (rating >= 1200) return { label: 'PLATINUM', colorHex: '#22d3ee' };
  if (rating >= 1080) return { label: 'GOLD', colorHex: '#fbbf24' };
  if (rating >= 960) return { label: 'SILVER', colorHex: '#cbd5e1' };
  return { label: 'BRONZE', colorHex: '#d97706' };
}

export function loadDraftArenaRecords(): DraftArenaRecords {
  const fallback: DraftArenaRecords = {
    rating: 1000,
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    bestRating: 1000,
  };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(DRAFT_ARENA_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DraftArenaRecords>;
    return {
      rating: typeof parsed.rating === 'number' ? Math.max(600, Math.round(parsed.rating)) : 1000,
      wins: typeof parsed.wins === 'number' ? Math.max(0, Math.floor(parsed.wins)) : 0,
      losses: typeof parsed.losses === 'number' ? Math.max(0, Math.floor(parsed.losses)) : 0,
      streak: typeof parsed.streak === 'number' ? Math.max(0, Math.floor(parsed.streak)) : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, Math.floor(parsed.bestStreak)) : 0,
      bestRating: typeof parsed.bestRating === 'number' ? Math.max(600, Math.round(parsed.bestRating)) : 1000,
    };
  } catch {
    return fallback;
  }
}

export function saveDraftArenaResult(won: boolean, format: DraftArenaFormat): {
  records: DraftArenaRecords;
  delta: number;
} {
  const prev = loadDraftArenaRecords();
  const opponentRating = format === '2v2' ? Math.max(920, prev.rating + 20) : Math.max(900, prev.rating);
  const delta = computeEloDelta(prev.rating, opponentRating, won);
  const nextRating = Math.max(600, prev.rating + delta);
  const nextStreak = won ? prev.streak + 1 : 0;
  const records: DraftArenaRecords = {
    rating: nextRating,
    wins: prev.wins + (won ? 1 : 0),
    losses: prev.losses + (won ? 0 : 1),
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    bestRating: Math.max(prev.bestRating, nextRating),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DRAFT_ARENA_STORAGE_KEY, JSON.stringify(records));
    }
  } catch {
    // Ignore storage issues
  }
  return { records, delta };
}
