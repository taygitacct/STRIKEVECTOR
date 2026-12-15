import { authFetch } from './firebase';
import type { RunSummary } from '../game/types';

export type LeaderboardCategory =
  | 'survival_time'
  | 'survival_kills'
  | 'story_stage'
  | 'roguelike_stage'
  | 'lifetime_kills'
  | 'highest_combo';

export interface PlayerProfile {
  uid: string;
  nickname: string;
  lifetimeKills: number;
  bestCombo: number;
  survivalBestTime: number;
  survivalBestKills: number;
  survivalBestWave: number;
  storyBestStage: number;
  roguelikeBestStage: number;
  roguelikeBestLevel: number;
}

export interface PublicLeaderboardEntry {
  rank: number;
  nickname: string;
  mode: string;
  score: number;
  kills: number;
  maxCombo: number;
  elapsedSeconds: number;
  waveOrStage: number;
  level: number;
  createdAt: string;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

export interface LeaderboardResponse {
  entries: PublicLeaderboardEntry[];
  databaseConfigured: boolean;
}

export async function fetchLeaderboardWithStatus(
  category: LeaderboardCategory,
  limit = 25,
): Promise<LeaderboardResponse> {
  const params = new URLSearchParams({
    category,
    limit: String(limit),
  });
  const res = await fetch(`/api/leaderboards?${params.toString()}`);
  if (!res.ok) {
    throw new Error(await parseError(res, 'Failed to load leaderboard.'));
  }
  const data = (await res.json()) as {
    entries: PublicLeaderboardEntry[];
    databaseConfigured?: boolean;
  };
  return {
    entries: data.entries ?? [],
    databaseConfigured: data.databaseConfigured !== false,
  };
}

export async function fetchLeaderboard(
  category: LeaderboardCategory,
  limit = 25,
): Promise<PublicLeaderboardEntry[]> {
  const data = await fetchLeaderboardWithStatus(category, limit);
  return data.entries;
}

export async function fetchServerHealth(): Promise<{
  ok: boolean;
  databaseConfigured: boolean;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Server health check failed.');
  }
  const data = (await res.json()) as { ok: boolean; databaseConfigured?: boolean };
  return {
    ok: Boolean(data.ok),
    databaseConfigured: Boolean(data.databaseConfigured),
  };
}

export async function fetchProfile(): Promise<PlayerProfile> {
  const res = await authFetch('/api/profile');
  if (!res.ok) {
    throw new Error(await parseError(res, 'Failed to load profile.'));
  }
  const data = (await res.json()) as { profile: PlayerProfile };
  return data.profile;
}

export async function saveNickname(nickname: string): Promise<PlayerProfile> {
  const res = await authFetch('/api/profile/nickname', {
    method: 'PATCH',
    body: JSON.stringify({ nickname }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Failed to update callsign.'));
  }
  const data = (await res.json()) as { profile: PlayerProfile };
  return data.profile;
}

export async function submitRunToLeaderboard(
  summary: Pick<
    RunSummary,
    | 'mode'
    | 'score'
    | 'kills'
    | 'maxCombo'
    | 'elapsedSeconds'
    | 'waveOrStage'
    | 'finalLevel'
    | 'finalDamage'
    | 'finalMaxHp'
    | 'finalArmorPct'
  >,
): Promise<{ runId: number; profile: PlayerProfile }> {
  const res = await authFetch('/api/runs', {
    method: 'POST',
    body: JSON.stringify({
      mode: summary.mode,
      score: summary.score,
      kills: summary.kills,
      maxCombo: summary.maxCombo,
      elapsedSeconds: Math.max(1, Math.round(summary.elapsedSeconds)),
      waveOrStage: summary.waveOrStage,
      finalLevel: summary.finalLevel ?? 1,
      finalDamage: summary.finalDamage,
      finalMaxHp: summary.finalMaxHp,
      finalArmorPct: summary.finalArmorPct,
    }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Failed to submit run.'));
  }
  return (await res.json()) as { runId: number; profile: PlayerProfile };
}

export interface ShutdownResponse {
  ok: boolean;
  serverStopped: boolean;
  message: string;
}

export async function requestServerShutdown(): Promise<ShutdownResponse> {
  try {
    const res = await fetch('/api/shutdown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'StrikeVector',
      },
      body: JSON.stringify({}),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      serverStopped?: boolean;
      message?: string;
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        serverStopped: false,
        message: data.error || 'Client session shut down cleanly.',
      };
    }
    return {
      ok: Boolean(data.ok),
      serverStopped: Boolean(data.serverStopped),
      message: data.message || 'STRIKEVECTOR server stopped cleanly.',
    };
  } catch {
    return {
      ok: true,
      serverStopped: true,
      message: 'STRIKEVECTOR server connection closed cleanly.',
    };
  }
}

