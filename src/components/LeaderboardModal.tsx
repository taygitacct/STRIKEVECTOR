import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CloudOff,
  HardDrive,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import type { LocalRecords, LocalRunEntry } from '../game/types';
import {
  fetchLeaderboardWithStatus,
  saveNickname,
  type LeaderboardCategory,
  type PlayerProfile,
  type PublicLeaderboardEntry,
} from '../lib/api';

const CATEGORIES: { id: LeaderboardCategory; label: string }[] = [
  { id: 'survival_time', label: 'Survival Time' },
  { id: 'survival_kills', label: 'Survival Kills' },
  { id: 'story_stage', label: 'Story Stage' },
  { id: 'roguelike_stage', label: 'Roguelike Stage' },
  { id: 'lifetime_kills', label: 'Lifetime Kills' },
  { id: 'highest_combo', label: 'Highest Combo' },
];

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatModeLabel(mode: string, playerCount?: number): string {
  if (mode === 'dark_souls') return 'Dark Souls';
  if (mode === 'south_park') return 'South Park';
  if (mode === 'coop_survival' || mode === 'coop_story' || mode === 'coop_roguelike') {
    return playerCount && playerCount > 2 ? `${playerCount}P Co-Op` : 'Co-Op';
  }
  if (mode === 'career') return 'Career';
  return '1P';
}

interface LeaderboardModalProps {
  open: boolean;
  initialCategory?: LeaderboardCategory;
  isSignedIn: boolean;
  profile: PlayerProfile | null;
  authBusy: boolean;
  dbAvailable: boolean;
  localRuns: LocalRunEntry[];
  localRecords: LocalRecords;
  submittingRunId: string | null;
  submittingAll: boolean;
  syncError: string | null;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onProfileUpdated: (profile: PlayerProfile) => void;
  onSubmitLocalRun: (runId: string) => void;
  onSubmitAllPending: () => void;
  onDeleteLocalRun: (runId: string) => void;
  onClearSyncedRuns: () => void;
  onDbStatusDetected?: (available: boolean) => void;
}

export function LeaderboardModal({
  open,
  initialCategory = 'survival_time',
  isSignedIn,
  profile,
  authBusy,
  dbAvailable,
  localRuns,
  localRecords,
  submittingRunId,
  submittingAll,
  syncError,
  onClose,
  onSignIn,
  onSignOut,
  onProfileUpdated,
  onSubmitLocalRun,
  onSubmitAllPending,
  onDeleteLocalRun,
  onClearSyncedRuns,
  onDbStatusDetected,
}: LeaderboardModalProps) {
  const [category, setCategory] = useState<LeaderboardCategory>(initialCategory);
  const [sourceTab, setSourceTab] = useState<'global' | 'local'>(() =>
    dbAvailable ? 'global' : 'local',
  );
  const [entries, setEntries] = useState<PublicLeaderboardEntry[]>([]);
  const [globalDbOnline, setGlobalDbOnline] = useState<boolean>(dbAvailable);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [editingName, setEditingName] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCategory(initialCategory);
      setSourceTab(dbAvailable ? 'global' : 'local');
    }
  }, [open, initialCategory, dbAvailable]);

  useEffect(() => {
    if (profile) {
      setNicknameInput(profile.nickname);
    }
  }, [profile]);

  const loadGlobalBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLeaderboardWithStatus(category, 25);
      setEntries(res.entries);
      setGlobalDbOnline(res.databaseConfigured);
      onDbStatusDetected?.(res.databaseConfigured);
      if (!res.databaseConfigured) {
        setSourceTab('local');
      }
    } catch (err) {
      setGlobalDbOnline(false);
      setError(err instanceof Error ? err.message : 'Unable to reach online leaderboards.');
    } finally {
      setLoading(false);
    }
  }, [category, onDbStatusDetected]);

  useEffect(() => {
    if (!open || sourceTab !== 'global') return;
    void loadGlobalBoard();
  }, [open, sourceTab, category, profile?.nickname, refreshNonce, loadGlobalBoard]);

  const filteredLocalRuns = useMemo(() => {
    const runs = [...localRuns];
    if (category === 'survival_time') {
      return runs
        .filter((r) => r.mode === 'survival' || r.mode === 'coop_survival')
        .sort((a, b) => b.elapsedSeconds - a.elapsedSeconds || b.kills - a.kills);
    }
    if (category === 'survival_kills') {
      return runs
        .filter((r) => r.mode === 'survival' || r.mode === 'coop_survival')
        .sort((a, b) => b.kills - a.kills || b.score - a.score);
    }
    if (category === 'story_stage') {
      return runs
        .filter((r) => r.mode === 'story' || r.mode === 'coop_story')
        .sort((a, b) => b.waveOrStage - a.waveOrStage || b.score - a.score);
    }
    if (category === 'roguelike_stage') {
      return runs
        .filter((r) => r.mode === 'roguelike' || r.mode === 'coop_roguelike')
        .sort(
          (a, b) =>
            b.waveOrStage - a.waveOrStage ||
            (b.finalLevel ?? 1) - (a.finalLevel ?? 1) ||
            b.score - a.score,
        );
    }
    if (category === 'lifetime_kills') {
      return runs.sort((a, b) => b.kills - a.kills || b.score - a.score);
    }
    return runs.sort((a, b) => b.maxCombo - a.maxCombo || b.score - a.score);
  }, [localRuns, category]);

  if (!open) return null;

  const pendingRuns = localRuns.filter(
    (r) => !r.synced && r.mode !== 'dark_souls' && r.mode !== 'south_park',
  );
  const hasSyncedRuns = localRuns.some((r) => r.synced);
  const isOnlineReady = globalDbOnline && !error;

  const handleSaveNickname = async (e: FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setSavingName(true);
    try {
      const updated = await saveNickname(nicknameInput);
      onProfileUpdated(updated);
      setEditingName(false);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Unable to update callsign.');
    } finally {
      setSavingName(false);
    }
  };

  const isCareerTab = category === 'lifetime_kills' || category === 'highest_combo';
  const isSurvivalTab = category === 'survival_time' || category === 'survival_kills';
  const isRoguelikeTab = category === 'roguelike_stage';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/78 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0e1118] border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white leading-none">
                Leaderboards & Local Runs
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Global rankings and local run history with deferred submission
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 bg-slate-900 border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setSourceTab('global')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  sourceTab === 'global'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Global
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('local')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  sourceTab === 'local'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Local ({localRuns.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboards"
              className="h-9 w-9 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Synced Profile / Auth Bar */}
        <div className="px-6 py-3.5 bg-slate-900/55 border-b border-slate-800/90 space-y-2.5">
          {isSignedIn && profile ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {editingName ? (
                  <form onSubmit={handleSaveNickname} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nicknameInput}
                      onChange={(e) => setNicknameInput(e.target.value)}
                      maxLength={20}
                      placeholder="Callsign (2–20 chars)"
                      className="h-8 px-2.5 rounded-md bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs font-medium text-white w-44"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="h-8 px-2.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(false);
                        setNicknameInput(profile.nickname);
                        setNameError(null);
                      }}
                      className="h-8 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Callsign:</span>
                    <span className="text-sm font-bold text-white">{profile.nickname}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNameError(null);
                        setEditingName(true);
                      }}
                      className="h-7 px-2 rounded-md bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                )}

                {nameError && <span className="text-xs text-rose-400">{nameError}</span>}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num text-slate-300">
                <span>Kills {profile.lifetimeKills.toLocaleString()}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>Combo {profile.bestCombo}x</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>Survival {formatTime(profile.survivalBestTime)}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>Story Stg {profile.storyBestStage}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>Rogue Stg {profile.roguelikeBestStage}</span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ml-2 h-7 px-2.5 rounded-md border border-slate-700 hover:border-slate-500 text-xs font-sans text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                {globalDbOnline
                  ? 'Sign in with Google to sync your callsign and submit pending local runs to global leaderboards.'
                  : 'All runs are saved locally on this device. Connect PostgreSQL and sign in whenever you want to upload scores.'}
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="h-9 px-3.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{authBusy ? 'Signing In...' : 'Sign In with Google'}</span>
              </button>
            </div>
          )}

          {/* Pending Uploads / Offline Banner */}
          {(pendingRuns.length > 0 || !globalDbOnline || syncError) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                {!globalDbOnline ? (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      Online leaderboard unavailable — showing local rankings.{' '}
                      {pendingRuns.length > 0 && (
                        <strong className="text-amber-300 font-mono-num">
                          {pendingRuns.length} run{pendingRuns.length === 1 ? '' : 's'} queued for upload.
                        </strong>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="font-mono-num text-amber-300 font-semibold">
                      {pendingRuns.length} local run{pendingRuns.length === 1 ? '' : 's'} pending upload
                    </span>
                  </>
                )}
                {syncError && <span className="text-rose-400 ml-1">· {syncError}</span>}
              </div>

              <div className="flex items-center gap-2">
                {!globalDbOnline && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceTab('global');
                      setRefreshNonce((n) => n + 1);
                    }}
                    className="h-7 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Check Online</span>
                  </button>
                )}
                {pendingRuns.length > 0 && isSignedIn && globalDbOnline && (
                  <button
                    type="button"
                    disabled={submittingAll || Boolean(submittingRunId)}
                    onClick={() => {
                      onSubmitAllPending();
                      setTimeout(() => setRefreshNonce((n) => n + 1), 600);
                    }}
                    className="h-7 px-3 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{submittingAll ? 'Submitting...' : `Submit All (${pendingRuns.length})`}</span>
                  </button>
                )}
                {hasSyncedRuns && (
                  <button
                    type="button"
                    onClick={onClearSyncedRuns}
                    className="h-7 px-2.5 rounded-md border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Clear Synced
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Category Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-800/80">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-lg">
            {CATEGORIES.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rankings Table */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {sourceTab === 'global' ? (
            loading ? (
              <div className="py-16 text-center text-sm text-slate-400">
                Loading global leaderboard rankings...
              </div>
            ) : error ? (
              <div className="py-14 text-center space-y-3">
                <p className="text-sm text-rose-400">{error}</p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRefreshNonce((n) => n + 1)}
                    className="px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Retry Online
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceTab('local')}
                    className="px-3.5 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-slate-950 cursor-pointer"
                  >
                    View Local Rankings
                  </button>
                </div>
              </div>
            ) : !globalDbOnline ? (
              <div className="py-14 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  Online leaderboard database is not configured on this server yet.
                </p>
                <button
                  type="button"
                  onClick={() => setSourceTab('local')}
                  className="px-4 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Open Local Rankings ({localRuns.length})
                </button>
              </div>
            ) : entries.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">
                No verified entries yet in this category. Finish a run while signed in to claim Rank #1.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3 w-14">Rank</th>
                    <th className="py-2 pr-3">Fighter</th>
                    <th className="py-2 pr-3 w-20">Format</th>
                    {isCareerTab ? (
                      <>
                        <th className="py-2 pr-3 text-right">
                          {category === 'lifetime_kills' ? 'Lifetime Kills' : 'Best Combo'}
                        </th>
                        <th className="py-2 pr-3 text-right">
                          {category === 'lifetime_kills' ? 'Best Combo' : 'Lifetime Kills'}
                        </th>
                        <th className="py-2 text-right">Peak Wave/Stage</th>
                      </>
                    ) : isSurvivalTab ? (
                      <>
                        <th className="py-2 pr-3 text-right">Time</th>
                        <th className="py-2 pr-3 text-right">Wave</th>
                        <th className="py-2 pr-3 text-right">Kills</th>
                        <th className="py-2 text-right">Score</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2 pr-3 text-right">Stage</th>
                        {isRoguelikeTab && <th className="py-2 pr-3 text-right">Level</th>}
                        <th className="py-2 pr-3 text-right">Kills</th>
                        <th className="py-2 pr-3 text-right">Combo</th>
                        <th className="py-2 text-right">Score</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {entries.map((entry) => {
                    const isSelf = profile?.nickname === entry.nickname;
                    const rankColor =
                      entry.rank === 1
                        ? 'text-amber-400'
                        : entry.rank === 2
                          ? 'text-sky-400'
                          : entry.rank === 3
                            ? 'text-emerald-400'
                            : 'text-slate-400';

                    return (
                      <tr
                        key={`${entry.rank}-${entry.nickname}-${entry.createdAt}`}
                        className={isSelf ? 'bg-sky-500/10' : 'hover:bg-slate-900/50'}
                      >
                        <td className={`py-2.5 pr-3 font-mono-num font-bold ${rankColor}`}>
                          #{entry.rank}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-slate-100">
                          {entry.nickname}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-400">
                          {formatModeLabel(entry.mode)}
                        </td>

                        {isCareerTab ? (
                          <>
                            <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-white">
                              {category === 'lifetime_kills'
                                ? entry.kills.toLocaleString()
                                : `${entry.maxCombo}x`}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono-num text-slate-300">
                              {category === 'lifetime_kills'
                                ? `${entry.maxCombo}x`
                                : entry.kills.toLocaleString()}
                            </td>
                            <td className="py-2.5 text-right font-mono-num text-sky-400">
                              {entry.waveOrStage}
                            </td>
                          </>
                        ) : isSurvivalTab ? (
                          <>
                            <td
                              className={`py-2.5 pr-3 text-right font-mono-num font-bold ${
                                category === 'survival_time' ? 'text-sky-400' : 'text-slate-200'
                              }`}
                            >
                              {formatTime(entry.elapsedSeconds)}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono-num text-slate-300">
                              {entry.waveOrStage}
                            </td>
                            <td
                              className={`py-2.5 pr-3 text-right font-mono-num font-bold ${
                                category === 'survival_kills' ? 'text-amber-300' : 'text-slate-200'
                              }`}
                            >
                              {entry.kills.toLocaleString()}
                            </td>
                            <td className="py-2.5 text-right font-mono-num text-slate-300">
                              {entry.score.toLocaleString()}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-sky-400">
                              {entry.waveOrStage}
                            </td>
                            {isRoguelikeTab && (
                              <td className="py-2.5 pr-3 text-right font-mono-num text-emerald-300">
                                Lv.{entry.level}
                              </td>
                            )}
                            <td className="py-2.5 pr-3 text-right font-mono-num text-slate-200">
                              {entry.kills.toLocaleString()}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono-num text-amber-300">
                              {entry.maxCombo}x
                            </td>
                            <td className="py-2.5 text-right font-mono-num text-slate-100 font-semibold">
                              {entry.score.toLocaleString()}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          ) : (
            <div className="space-y-4">
              {/* Local Personal Career Summary */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono-num">
                <span className="font-sans font-semibold text-slate-200">
                  Local Device Records
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300">
                  <span>Lifetime Kills {localRecords.lifetimeKills.toLocaleString()}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>Best Combo {localRecords.bestCombo}x</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>Survival {formatTime(localRecords.survivalBestTime)}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>Story Stg {localRecords.storyBestStage}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>Rogue Stg {localRecords.roguelikeBestStage}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span>Dark Souls Fl.{localRecords.darkSoulsBestFloor}</span>
                </div>
              </div>

              {filteredLocalRuns.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  No local runs recorded yet in this category. Play a match to track your score locally!
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-3 w-12">Rank</th>
                      <th className="py-2 pr-3 w-24">Format</th>
                      {isCareerTab ? (
                        <>
                          <th className="py-2 pr-3 text-right">Kills</th>
                          <th className="py-2 pr-3 text-right">Combo</th>
                          <th className="py-2 pr-3 text-right">Wave/Stage</th>
                          <th className="py-2 pr-3 text-right">Score</th>
                        </>
                      ) : isSurvivalTab ? (
                        <>
                          <th className="py-2 pr-3 text-right">Time</th>
                          <th className="py-2 pr-3 text-right">Wave</th>
                          <th className="py-2 pr-3 text-right">Kills</th>
                          <th className="py-2 pr-3 text-right">Score</th>
                        </>
                      ) : (
                        <>
                          <th className="py-2 pr-3 text-right">Stage</th>
                          {isRoguelikeTab && <th className="py-2 pr-3 text-right">Level</th>}
                          <th className="py-2 pr-3 text-right">Kills</th>
                          <th className="py-2 pr-3 text-right">Combo</th>
                          <th className="py-2 pr-3 text-right">Score</th>
                        </>
                      )}
                      <th className="py-2 text-right w-36">Sync Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {filteredLocalRuns.map((entry, idx) => {
                      const rank = idx + 1;
                      const rankColor =
                        rank === 1
                          ? 'text-amber-400'
                          : rank === 2
                            ? 'text-sky-400'
                            : rank === 3
                              ? 'text-emerald-400'
                              : 'text-slate-400';
                      const isSubmittingThis = submittingRunId === entry.id;
                      const canSubmitNow = isSignedIn && isOnlineReady && !submittingAll && !submittingRunId;

                      return (
                        <tr key={entry.id} className="hover:bg-slate-900/50">
                          <td className={`py-2.5 pr-3 font-mono-num font-bold ${rankColor}`}>
                            #{rank}
                          </td>
                          <td className="py-2.5 pr-3 text-xs text-slate-300">
                            {formatModeLabel(entry.mode, entry.playerCount)}
                          </td>

                          {isCareerTab ? (
                            <>
                              <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-white">
                                {entry.kills.toLocaleString()}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-amber-300">
                                {entry.maxCombo}x
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-sky-400">
                                {entry.waveOrStage}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-slate-200">
                                {entry.score.toLocaleString()}
                              </td>
                            </>
                          ) : isSurvivalTab ? (
                            <>
                              <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-sky-400">
                                {formatTime(entry.elapsedSeconds)}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-slate-300">
                                {entry.waveOrStage}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-amber-300">
                                {entry.kills.toLocaleString()}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-slate-200">
                                {entry.score.toLocaleString()}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-2.5 pr-3 text-right font-mono-num font-bold text-sky-400">
                                {entry.waveOrStage}
                              </td>
                              {isRoguelikeTab && (
                                <td className="py-2.5 pr-3 text-right font-mono-num text-emerald-300">
                                  Lv.{entry.finalLevel ?? 1}
                                </td>
                              )}
                              <td className="py-2.5 pr-3 text-right font-mono-num text-slate-200">
                                {entry.kills.toLocaleString()}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-amber-300">
                                {entry.maxCombo}x
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono-num text-slate-100 font-semibold">
                                {entry.score.toLocaleString()}
                              </td>
                            </>
                          )}

                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {entry.mode === 'dark_souls' || entry.mode === 'south_park' ? (
                                <span className="text-xs font-medium text-amber-400">Local Only</span>
                              ) : entry.synced ? (
                                <span className="text-xs font-medium text-emerald-400">Synced</span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!canSubmitNow}
                                  title={
                                    !isOnlineReady
                                      ? 'Online leaderboard unavailable'
                                      : !isSignedIn
                                        ? 'Sign in with Google to submit'
                                        : 'Submit run to global leaderboard'
                                  }
                                  onClick={() => {
                                    onSubmitLocalRun(entry.id);
                                    setTimeout(() => setRefreshNonce((n) => n + 1), 600);
                                  }}
                                  className="px-2.5 py-1 rounded bg-sky-500/20 border border-sky-500/50 hover:bg-sky-500 hover:text-slate-950 disabled:opacity-45 disabled:cursor-not-allowed text-sky-300 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  {isSubmittingThis ? 'Sending...' : 'Submit'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteLocalRun(entry.id)}
                                aria-label="Delete local run"
                                title="Remove local run"
                                className="p-1 rounded text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
