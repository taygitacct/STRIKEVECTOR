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
  | 'vectormon';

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
];

export function getNextDemoIndex(currentIdx: number, length: number = DEMO_PLAYLIST.length): number {
  if (length <= 0) return 0;
  return (Math.max(0, Math.floor(currentIdx)) + 1) % length;
}

export function formatDemoCountdown(secondsLeft: number): string {
  const safe = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
