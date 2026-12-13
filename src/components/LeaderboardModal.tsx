import { useEffect, useState, type FormEvent } from 'react';
import { Check, LogIn, LogOut, Pencil, Trophy, X } from 'lucide-react';
import {
  fetchLeaderboard,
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

function formatModeLabel(mode: string): string {
  if (mode === 'coop_survival' || mode === 'coop_story' || mode === 'coop_roguelike') {
    return 'Co-Op';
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
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onProfileUpdated: (profile: PlayerProfile) => void;
}

export function LeaderboardModal({
  open,
  initialCategory = 'survival_time',
  isSignedIn,
  profile,
  authBusy,
  onClose,
  onSignIn,
  onSignOut,
  onProfileUpdated,
}: LeaderboardModalProps) {
  const [category, setCategory] = useState<LeaderboardCategory>(initialCategory);
  const [entries, setEntries] = useState<PublicLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCategory(initialCategory);
    }
  }, [open, initialCategory]);

  useEffect(() => {
    if (profile) {
      setNicknameInput(profile.nickname);
    }
  }, [profile]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchLeaderboard(category, 25)
      .then((rows) => {
        if (!cancelled) {
          setEntries(rows);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load rankings.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, category, profile?.nickname]);

  if (!open) return null;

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
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white leading-none">
                Global Leaderboards
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Verified rankings across Survival, Story, Roguelike, and Career records
              </p>
            </div>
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

        {/* Synced Profile / Auth Bar */}
        <div className="px-6 py-3.5 bg-slate-900/55 border-b border-slate-800/90">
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
                Sign in with Google to sync your callsign, save career bests across devices, and post verified runs.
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
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">
              Loading leaderboard rankings...
            </div>
          ) : error ? (
            <div className="py-16 text-center text-sm text-rose-400">{error}</div>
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
          )}
        </div>
      </div>
    </div>
  );
}
