export const CPU_AUTO_PLAY_STORAGE_KEY = 'strikevector_cpu_autoplay_v1';

type Listener = (enabled: boolean) => void;

const listeners = new Set<Listener>();
let cachedEnabled: boolean | null = null;

function readStorage(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(CPU_AUTO_PLAY_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isCpuAutoPlayEnabled(): boolean {
  if (cachedEnabled === null) {
    cachedEnabled = readStorage();
  }
  return cachedEnabled;
}

export function setCpuAutoPlayEnabled(enabled: boolean): void {
  const next = Boolean(enabled);
  cachedEnabled = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CPU_AUTO_PLAY_STORAGE_KEY, next ? '1' : '0');
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  for (const fn of listeners) {
    fn(next);
  }
}

export function toggleCpuAutoPlay(): boolean {
  const next = !isCpuAutoPlayEnabled();
  setCpuAutoPlayEnabled(next);
  return next;
}

export function subscribeCpuAutoPlay(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let demoModeActiveFlag = false;

/** Track whether the Arcade Demo Mode attract loop is currently running. */
export function isDemoModeActive(): boolean {
  return demoModeActiveFlag;
}

export function setDemoModeActive(active: boolean): void {
  demoModeActiveFlag = Boolean(active);
}

// --- Arcade Demo Mode Attract Loop ---

export type DemoTargetMode =
  | 'vector_brawl'
  | 'core_survival'
  | 'mega_sonic'
  | 'vampire_survivors'
  | 'core_siege'
  | 'boss_play'
  | 'rhythm_boss'
  | 'vector_chess'
  | 'core_dark_souls'
  | 'core_south_park'
  | 'draft_arena'
  | 'vectormon_pvp'
  | 'vectormon'
  | 'latent_drift';

export interface DemoSegmentDef {
  id: DemoTargetMode;
  label: string;
  subtitle: string;
  durationSec: number;
}

/** 60–120s CPU-controlled showcase segments (default 90s each). */
export const DEMO_SEGMENT_DEFAULT_SEC = 90;

export const DEMO_PLAYLIST: DemoSegmentDef[] = [
  {
    id: 'vector_brawl',
    label: 'Vector Brawl',
    subtitle: '4-CPU Boss Skin Stock Exhibition',
    durationSec: 80,
  },
  {
    id: 'core_survival',
    label: 'Core Survival',
    subtitle: 'Endless Stick Fighter Waves',
    durationSec: 85,
  },
  {
    id: 'mega_sonic',
    label: 'Mega & Sonic Boss Rush',
    subtitle: 'Side-Scroller Act Showcase',
    durationSec: 85,
  },
  {
    id: 'vampire_survivors',
    label: 'Survivors Horde',
    subtitle: 'Auto-Kiting Swarm Showdown',
    durationSec: 90,
  },
  {
    id: 'boss_play',
    label: 'Be the Boss',
    subtitle: 'Boss vs Hero Wave Exhibition',
    durationSec: 75,
  },
  {
    id: 'core_siege',
    label: 'Core Siege',
    subtitle: 'Survivors × Tower Defense',
    durationSec: 85,
  },
  {
    id: 'rhythm_boss',
    label: 'Rhythm Boss Duel',
    subtitle: '4-Lane Beat-Synced Auto-Play',
    durationSec: 75,
  },
  {
    id: 'vector_chess',
    label: 'Vector Chess',
    subtitle: 'Tactical Auto-Battler Round',
    durationSec: 90,
  },
  {
    id: 'core_dark_souls',
    label: 'Dark Souls Spire',
    subtitle: 'CPU Poise & Dodge Showcase',
    durationSec: 85,
  },
  {
    id: 'core_south_park',
    label: 'South Park Clash',
    subtitle: 'CPU Town Street Brawl',
    durationSec: 75,
  },
  {
    id: 'draft_arena',
    label: 'Draft Arena',
    subtitle: 'AI Draft & Best-of-3 Duel',
    durationSec: 80,
  },
  {
    id: 'vectormon_pvp',
    label: 'Vectormon PvP',
    subtitle: 'AI vs AI Tactical Battle',
    durationSec: 80,
  },
  {
    id: 'vectormon',
    label: 'Vectormon RPG',
    subtitle: 'Overworld Roam & Battles',
    durationSec: 85,
  },
  {
    id: 'latent_drift',
    label: 'Latent Drift',
    subtitle: 'Superposition & Harmonic Polygons',
    durationSec: 85,
  },
];

export function getNextDemoIndex(currentIdx: number, length: number = DEMO_PLAYLIST.length): number {
  if (length <= 0) return 0;
  return (Math.max(0, Math.floor(currentIdx)) + 1) % length;
}

/**
 * Build a Fisher-Yates shuffled deck of playlist indices.
 * If `avoidFirstIdx` is provided and length > 1, ensures the deck does not
 * start with that index to avoid back-to-back repeats across cycle boundaries.
 */
export function buildShuffledDemoOrder(
  length: number = DEMO_PLAYLIST.length,
  rng: () => number = Math.random,
  avoidFirstIdx?: number,
): number[] {
  const count = Math.max(0, Math.floor(length));
  if (count === 0) return [];
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = order[i]!;
    order[i] = order[j]!;
    order[j] = tmp;
  }
  if (
    count > 1 &&
    avoidFirstIdx !== undefined &&
    order[0] === avoidFirstIdx
  ) {
    const swapIdx = 1 + Math.floor(rng() * (count - 1));
    const tmp = order[0]!;
    order[0] = order[swapIdx]!;
    order[swapIdx] = tmp;
  }
  return order;
}

/**
 * Advance a shuffled Demo Mode queue, reshuffling a fresh cycle when exhausted
 * without repeating the last played mode immediately.
 */
export function advanceDemoQueue(
  order: number[],
  cursor: number,
  length: number = DEMO_PLAYLIST.length,
  rng: () => number = Math.random,
): { order: number[]; cursor: number; playlistIndex: number } {
  const count = Math.max(0, Math.floor(length));
  if (count === 0) {
    return { order: [], cursor: 0, playlistIndex: 0 };
  }
  const currentIdx = order[cursor];
  if (order.length !== count || cursor + 1 >= order.length) {
    const nextOrder = buildShuffledDemoOrder(count, rng, currentIdx);
    return { order: nextOrder, cursor: 0, playlistIndex: nextOrder[0]! };
  }
  const nextCursor = cursor + 1;
  return { order, cursor: nextCursor, playlistIndex: order[nextCursor]! };
}

export function formatDemoCountdown(secondsLeft: number): string {
  const safe = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
