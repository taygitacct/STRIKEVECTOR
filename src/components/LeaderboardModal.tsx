import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CloudOff,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  HardDrive,
  LayoutGrid,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  BOSS_CATALOG,
  getTotalBossKillCount,
  getUnlockedBossCount,
  loadBossCompendium,
} from '../game/bossCatalog';
import { loadDailyChallengesState } from '../game/dailyChallenges';
import {
  DIFFICULTY_CONFIGS,
  getDifficultyConfig,
  type DifficultyId,
} from '../game/difficulty';
import { formatSpeedrunTime } from '../game/sideScrollLogic';
import {
  THEMED_UNIVERSES,
  isThemedUniverseMode,
} from '../game/themedUniverses';
import type {
  GameMode,
  LocalRecords,
  LocalRunEntry,
  ThemedUniverseId,
} from '../game/types';
import { loadVsSave } from '../game/vampireSurvivorsData';
import { loadVectormonSave } from '../game/vectormonEngine';
import {
  fetchLeaderboardWithStatus,
  saveNickname,
  type LeaderboardCategory,
  type PlayerProfile,
  type PublicLeaderboardEntry,
} from '../lib/api';
import { TrophiesPanel } from './TrophiesPanel';

export type LeaderboardTabId =
  | LeaderboardCategory
  | 'overview'
  | 'trophies'
  | 'mega_sonic'
  | 'vampire_survivors'
  | 'dark_souls'
  | 'south_park'
  | 'themed';

const GLOBAL_CATEGORIES: { id: LeaderboardCategory; label: string }[] = [
  { id: 'survival_time', label: 'Survival Time' },
  { id: 'survival_kills', label: 'Survival Kills' },
  { id: 'story_stage', label: 'Story Stage' },
  { id: 'roguelike_stage', label: 'Roguelike Stage' },
  { id: 'lifetime_kills', label: 'Lifetime Kills' },
  { id: 'highest_combo', label: 'Highest Combo' },
];

const LOCAL_CATEGORIES: { id: LeaderboardTabId; label: string }[] = [
  { id: 'overview', label: 'All Records' },
  { id: 'trophies', label: 'Trophies & Unlocks' },
  { id: 'survival_time', label: 'Survival Time' },
  { id: 'survival_kills', label: 'Survival Kills' },
  { id: 'story_stage', label: 'Story' },
  { id: 'roguelike_stage', label: 'Roguelike' },
  { id: 'dark_souls', label: 'Dark Souls' },
  { id: 'south_park', label: 'South Park' },
  { id: 'mega_sonic', label: 'Mega & Sonic' },
  { id: 'vampire_survivors', label: 'Survivors' },
  { id: 'themed', label: 'Themed (19)' },
  { id: 'lifetime_kills', label: 'Top Kills' },
  { id: 'highest_combo', label: 'Top Combo' },
];

function isLocalOnlyRunMode(mode: string): boolean {
  return (
    mode === 'dark_souls' ||
    mode === 'south_park' ||
    mode === 'vampire_survivors' ||
    mode === 'mega_sonic' ||
    isThemedUniverseMode(mode as GameMode)
  );
}

function isGlobalCategory(id: LeaderboardTabId): id is LeaderboardCategory {
  return (
    id === 'survival_time' ||
    id === 'survival_kills' ||
    id === 'story_stage' ||
    id === 'roguelike_stage' ||
    id === 'lifetime_kills' ||
    id === 'highest_combo'
  );
}

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatModeLabel(mode: string, playerCount?: number): string {
  if (mode === 'mega_sonic') return 'Mega & Sonic';
  if (mode === 'vampire_survivors') return 'Survivors';
  if (mode === 'dark_souls') return 'Dark Souls';
  if (mode === 'south_park') return 'South Park';
  if (isThemedUniverseMode(mode as GameMode)) {
    return THEMED_UNIVERSES[mode as ThemedUniverseId]?.shortLabel ?? mode;
  }
  if (mode === 'coop_survival' || mode === 'coop_story' || mode === 'coop_roguelike') {
    return playerCount && playerCount > 2 ? `${playerCount}P Co-Op` : 'Co-Op';
  }
  if (mode === 'career') return 'Career';
  return '1P';
}

interface LeaderboardModalProps {
  open: boolean;
  initialCategory?: LeaderboardTabId;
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
  onCloudSyncComplete?: () => void;
}

interface StatRow {
  label: string;
  value: string;
  accent?: string;
}

function ModeRecordCard({
  title,
  subtitle,
  primaryLabel,
  primaryValue,
  accentClass,
  accentBarClass,
  rows,
  progressPct,
  onOpen,
  actionLabel,
}: {
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryValue: string;
  accentClass: string;
  accentBarClass: string;
  rows: StatRow[];
  progressPct?: number;
  onOpen?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="sv-surface-card relative rounded-xl border border-slate-700/70 bg-slate-900/75 overflow-hidden flex flex-col">
      <div className={`h-0.5 w-full ${accentBarClass}`} aria-hidden="true" />
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-display text-lg font-extrabold tracking-tight text-white leading-tight truncate">
              {title}
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">{subtitle}</p>
          </div>
          {onOpen && (
            <button
              type="button"
              onClick={onOpen}
              className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{actionLabel ?? 'Runs'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="sv-surface-inset rounded-lg bg-slate-950/65 border border-slate-800/80 px-3 py-2 flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-400">{primaryLabel}</span>
          <span className={`font-mono-num text-xl font-extrabold leading-none ${accentClass}`}>
            {primaryValue}
          </span>
        </div>

        {typeof progressPct === 'number' && (
          <div className="sv-bar-track h-1.5 w-full rounded-full bg-slate-950 border border-slate-800/90 overflow-hidden">
            <div
              className={`sv-bar-fill h-full transition-[width] duration-200 ${accentBarClass}`}
              style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-0.5 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-2 min-w-0">
              <span className="text-slate-400 truncate">{row.label}</span>
              <span
                className={`font-mono-num font-semibold shrink-0 ${row.accent ?? 'text-slate-100'}`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FocusedStatTile({
  label,
  value,
  sublabel,
  valueClass = 'text-white',
}: {
  label: string;
  value: string;
  sublabel?: string;
  valueClass?: string;
}) {
  return (
    <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/75 px-4 py-3 flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
        {label}
      </span>
      <span className={`font-mono-num text-xl font-extrabold leading-tight ${valueClass}`}>
        {value}
      </span>
      {sublabel && <span className="text-[11px] text-slate-400 truncate">{sublabel}</span>}
    </div>
  );
}

export function LeaderboardModal({
  open,
  initialCategory = 'overview',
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
  onCloudSyncComplete,
}: LeaderboardModalProps) {
  const [category, setCategory] = useState<LeaderboardTabId>(initialCategory);
  const [megaSonicDiffFilter, setMegaSonicDiffFilter] = useState<'all' | DifficultyId>('all');
  const [themedFilter, setThemedFilter] = useState<'all' | 'played'>('all');
  const [sourceTab, setSourceTab] = useState<'global' | 'local'>(() =>
    dbAvailable && isGlobalCategory(initialCategory) ? 'global' : 'local',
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
      setSourceTab(
        dbAvailable && isGlobalCategory(initialCategory) ? 'global' : 'local',
      );
      setGlobalDbOnline(dbAvailable);
    }
  }, [open, initialCategory, dbAvailable]);

  useEffect(() => {
    if (profile) {
      setNicknameInput(profile.nickname);
    }
  }, [profile]);

  const loadGlobalBoard = useCallback(async () => {
    const queryCategory: LeaderboardCategory = isGlobalCategory(category)
      ? category
      : 'survival_time';
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLeaderboardWithStatus(queryCategory, 25);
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

  // Supplementary local-only game mode progress (read safely on modal open)
  const crossModeSnapshots = useMemo(() => {
    if (!open) {
      return {
        unlockedBosses: 0,
        totalBosses: BOSS_CATALOG.length,
        totalBossKills: 0,
        dailyPoints: 0,
        dailyLifetimePoints: 0,
        dailyDoneToday: 0,
        dailyTotalToday: 4,
        vsGold: 0,
        vsTotalRuns: 0,
        vsVictories: 0,
        vsTotalKills: 0,
        vmSave: null as ReturnType<typeof loadVectormonSave>,
      };
    }
    const comp = loadBossCompendium();
    const daily = loadDailyChallengesState();
    const vs = loadVsSave();
    const vmSave = loadVectormonSave();
    return {
      unlockedBosses: getUnlockedBossCount(comp),
      totalBosses: BOSS_CATALOG.length,
      totalBossKills: getTotalBossKillCount(comp),
      dailyPoints: daily.dailyPoints,
      dailyLifetimePoints: daily.lifetimePointsEarned,
      dailyDoneToday: daily.todayChallenges.filter((c) => c.completed || c.claimed).length,
      dailyTotalToday: daily.todayChallenges.length || 4,
      vsGold: vs.gold ?? 0,
      vsTotalRuns: vs.totalRuns ?? 0,
      vsVictories: vs.victories ?? 0,
      vsTotalKills: vs.totalKills ?? 0,
      vmSave,
    };
  }, [open]);

  const megaSonicAllRuns = useMemo(
    () => localRuns.filter((r) => r.mode === 'mega_sonic'),
    [localRuns],
  );

  const megaSonicDifficultyStats = useMemo(() => {
    return DIFFICULTY_CONFIGS.map((diff) => {
      const matching = megaSonicAllRuns.filter((r) => (r.difficulty ?? 'easy') === diff.id);
      let bestAct = 0;
      let bestLevel = 0;
      let fastestSec = 0;
      let bestCoins = 0;
      for (const r of matching) {
        if (r.waveOrStage > bestAct) bestAct = r.waveOrStage;
        if ((r.finalLevel ?? 1) > bestLevel) bestLevel = r.finalLevel ?? 1;
        const runSec = r.runTimeSec ?? r.elapsedSeconds;
        if (runSec > 0 && (fastestSec === 0 || runSec < fastestSec)) {
          fastestSec = runSec;
        }
        if ((r.coinsCollected ?? 0) > bestCoins) bestCoins = r.coinsCollected ?? 0;
      }
      return {
        diff,
        count: matching.length,
        bestAct,
        bestLevel,
        fastestSec,
        bestCoins,
      };
    });
  }, [megaSonicAllRuns]);

  const vsStats = useMemo(() => {
    const runs = localRuns.filter((r) => r.mode === 'vampire_survivors');
    let bestKills = localRecords.vampireSurvivorsBestKills ?? 0;
    let bestTime = localRecords.vampireSurvivorsBestTime ?? 0;
    let bestLevel = localRecords.vampireSurvivorsBestLevel ?? 0;
    let bestScore = 0;
    for (const r of runs) {
      if (r.kills > bestKills) bestKills = r.kills;
      if (r.elapsedSeconds > bestTime) bestTime = r.elapsedSeconds;
      if ((r.finalLevel ?? 1) > bestLevel) bestLevel = r.finalLevel ?? 1;
      if (r.score > bestScore) bestScore = r.score;
    }
    return { count: runs.length, bestKills, bestTime, bestLevel, bestScore };
  }, [localRuns, localRecords]);

  const themedStats = useMemo(() => {
    const defs = Object.values(THEMED_UNIVERSES);
    const items = defs.map((u) => {
      const stage = localRecords.themedBestStages?.[u.id] ?? 0;
      const score = localRecords.themedBestScores?.[u.id] ?? 0;
      const kills = localRecords.themedBestKills?.[u.id] ?? 0;
      const runs = localRuns.filter((r) => r.mode === u.id).length;
      const played = stage > 0 || score > 0 || kills > 0 || runs > 0;
      return { universe: u, stage, score, kills, runs, played };
    });
    items.sort((a, b) => b.score - a.score || b.stage - a.stage || b.kills - a.kills);
    const playedCount = items.filter((i) => i.played).length;
    const peakStage = items.reduce((m, i) => Math.max(m, i.stage), 0);
    const bestScore = items.reduce((m, i) => Math.max(m, i.score), 0);
    const topUniverse = items.find((i) => i.played) ?? null;
    return {
      items,
      totalCount: defs.length,
      playedCount,
      peakStage,
      bestScore,
      topUniverse,
    };
  }, [localRecords, localRuns]);

  const runCountsByTab = useMemo(() => {
    return {
      survival: localRuns.filter((r) => r.mode === 'survival' || r.mode === 'coop_survival').length,
      story: localRuns.filter((r) => r.mode === 'story' || r.mode === 'coop_story').length,
      roguelike: localRuns.filter((r) => r.mode === 'roguelike' || r.mode === 'coop_roguelike').length,
      dark_souls: localRuns.filter((r) => r.mode === 'dark_souls').length,
      south_park: localRuns.filter((r) => r.mode === 'south_park').length,
      mega_sonic: megaSonicAllRuns.length,
      vampire_survivors: vsStats.count,
      themed: localRuns.filter((r) => isThemedUniverseMode(r.mode as GameMode)).length,
    };
  }, [localRuns, megaSonicAllRuns.length, vsStats.count]);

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
    if (category === 'dark_souls') {
      return runs
        .filter((r) => r.mode === 'dark_souls')
        .sort((a, b) => b.waveOrStage - a.waveOrStage || b.score - a.score);
    }
    if (category === 'south_park') {
      return runs
        .filter((r) => r.mode === 'south_park')
        .sort((a, b) => b.waveOrStage - a.waveOrStage || b.score - a.score);
    }
    if (category === 'themed') {
      return runs
        .filter((r) => isThemedUniverseMode(r.mode as GameMode))
        .sort((a, b) => b.score - a.score || b.waveOrStage - a.waveOrStage);
    }
    if (category === 'mega_sonic') {
      return runs
        .filter((r) => {
          if (r.mode !== 'mega_sonic') return false;
          if (megaSonicDiffFilter === 'all') return true;
          return (r.difficulty ?? 'easy') === megaSonicDiffFilter;
        })
        .sort((a, b) => {
          if (b.waveOrStage !== a.waveOrStage) return b.waveOrStage - a.waveOrStage;
          const timeA = a.runTimeSec ?? a.elapsedSeconds;
          const timeB = b.runTimeSec ?? b.elapsedSeconds;
          if (timeA !== timeB) return timeA - timeB;
          if ((b.coinsCollected ?? 0) !== (a.coinsCollected ?? 0)) {
            return (b.coinsCollected ?? 0) - (a.coinsCollected ?? 0);
          }
          return b.score - a.score;
        });
    }
    if (category === 'vampire_survivors') {
      return runs
        .filter((r) => r.mode === 'vampire_survivors')
        .sort(
          (a, b) =>
            b.kills - a.kills ||
            b.elapsedSeconds - a.elapsedSeconds ||
            (b.finalLevel ?? 1) - (a.finalLevel ?? 1),
        );
    }
    if (category === 'lifetime_kills') {
      return runs.sort((a, b) => b.kills - a.kills || b.score - a.score);
    }
    if (category === 'highest_combo') {
      return runs.sort((a, b) => b.maxCombo - a.maxCombo || b.score - a.score);
    }
    return runs;
  }, [localRuns, category, megaSonicDiffFilter]);

  if (!open) return null;

  const pendingRuns = localRuns.filter(
    (r) => !r.synced && !isLocalOnlyRunMode(r.mode),
  );
  const syncedCount = localRuns.filter((r) => r.synced).length;
  const hasSyncedRuns = syncedCount > 0;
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

  const isOverviewTab = category === 'overview';
  const isTrophiesTab = category === 'trophies';
  const isCareerTab = category === 'lifetime_kills' || category === 'highest_combo';
  const isSurvivalTab = category === 'survival_time' || category === 'survival_kills';
  const isRoguelikeTab = category === 'roguelike_stage';
  const isDarkSoulsTab = category === 'dark_souls';
  const isSouthParkTab = category === 'south_park';
  const isThemedTab = category === 'themed';
  const isMegaSonicTab = category === 'mega_sonic';
  const isVampireSurvivorsTab = category === 'vampire_survivors';
  const visibleCategories = sourceTab === 'global' ? GLOBAL_CATEGORIES : LOCAL_CATEGORIES;

  const bossVaultPct = Math.round(
    (crossModeSnapshots.unlockedBosses / Math.max(1, crossModeSnapshots.totalBosses)) * 100,
  );
  const darkSoulsPct = Math.round((Math.min(30, localRecords.darkSoulsBestFloor) / 30) * 100);
  const megaSonicPct = Math.round(
    (Math.min(crossModeSnapshots.totalBosses, localRecords.megaSonicBestStage ?? 0) /
      Math.max(1, crossModeSnapshots.totalBosses)) *
      100,
  );
  const vmSave = crossModeSnapshots.vmSave;
  const vmBadgeCount = vmSave?.badges?.length ?? 0;
  const vmCaught = vmSave?.caughtDex?.length ?? 0;
  const vmSeen = vmSave?.seenDex?.length ?? 0;
  const vmDexPct = Math.round((vmCaught / Math.max(1, crossModeSnapshots.totalBosses)) * 100);
  const vmHallOfFame = Boolean(vmSave?.flags?.hall_of_fame_cleared);

  const visibleThemedItems =
    themedFilter === 'played'
      ? themedStats.items.filter((i) => i.played)
      : themedStats.items;

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/78 backdrop-blur-sm"
    >
      <div className="sv-surface-glass sv-panel-enter w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#0b0f18]/96 border border-slate-700/85 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800/90 bg-slate-950/65">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="sv-surface-card w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-none">
                Leaderboards &amp; Local Records
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Personal bests across every mode · Global rankings &amp; local run archive
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="sv-surface-inset flex items-center p-1 bg-slate-950/85 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setSourceTab('local')}
                className={`sv-btn-bevel px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  sourceTab === 'local'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Local ({localRuns.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isGlobalCategory(category)) {
                    setCategory('survival_time');
                  }
                  setSourceTab('global');
                }}
                className={`sv-btn-bevel px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  sourceTab === 'global'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Global</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboards"
              className="sv-btn-bevel h-10 w-10 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Account & Sync Bar */}
        <div className="px-6 py-3 bg-slate-950/45 border-b border-slate-800/80 space-y-2.5">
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
                      className="sv-surface-inset h-8 px-3 rounded-lg bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs font-medium text-white w-44"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="sv-btn-bevel h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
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
                      className="sv-btn-bevel h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Callsign</span>
                    <span className="text-sm font-bold text-white">{profile.nickname}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNameError(null);
                        setEditingName(true);
                      }}
                      className="sv-btn-bevel h-7 px-2.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-500 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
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
                <span>Story {profile.storyBestStage}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>Rogue {profile.roguelikeBestStage}</span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="sv-btn-bevel ml-1 h-7 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-sans text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                {globalDbOnline
                  ? 'Sign in with Google to sync your callsign and submit pending local runs to global leaderboards.'
                  : 'All runs and mode milestones are saved locally on this device. Sign in whenever online leaderboards are configured to upload eligible scores.'}
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="sv-btn-bevel h-9 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{authBusy ? 'Signing In...' : 'Sign In with Google'}</span>
              </button>
            </div>
          )}

          {(pendingRuns.length > 0 || !globalDbOnline || syncError) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/75 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                {!globalDbOnline ? (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      Global leaderboard offline — browsing local device records.
                      {pendingRuns.length > 0 && (
                        <strong className="ml-1.5 text-amber-300 font-mono-num">
                          {pendingRuns.length} run{pendingRuns.length === 1 ? '' : 's'} queued.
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
                    className="sv-btn-bevel h-7 px-3 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-500 text-slate-200 font-medium flex items-center gap-1.5 cursor-pointer"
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
                    className="sv-btn-bevel h-7 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{submittingAll ? 'Submitting...' : `Submit All (${pendingRuns.length})`}</span>
                  </button>
                )}
                {hasSyncedRuns && (
                  <button
                    type="button"
                    onClick={onClearSyncedRuns}
                    className="sv-btn-bevel h-7 px-3 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white cursor-pointer"
                  >
                    Clear Synced
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Category Segmented Bar (Roomy, Wrapping / Clean) */}
        <div className="px-6 py-3 border-b border-slate-800/80 bg-slate-950/25">
          <div className="sv-surface-inset flex flex-wrap gap-1.5 p-1.5 bg-slate-950/75 border border-slate-800/90 rounded-xl">
            {visibleCategories.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`sv-btn-bevel px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-slate-800 text-white border border-sky-400/65'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent hover:bg-slate-900/70'
                  }`}
                >
                  {tab.id === 'overview' && <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />}
                  {tab.id === 'trophies' && <Trophy className="w-3.5 h-3.5 text-amber-300" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {sourceTab === 'global' ? (
            loading ? (
              <div className="py-16 text-center text-sm text-slate-400">
                Loading global leaderboard rankings...
              </div>
            ) : error ? (
              <div className="sv-surface-card rounded-xl border border-rose-500/30 bg-slate-900/60 py-12 px-6 text-center space-y-3">
                <p className="text-sm text-rose-300">{error}</p>
                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRefreshNonce((n) => n + 1)}
                    className="sv-btn-bevel px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Retry Online
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('overview');
                      setSourceTab('local');
                    }}
                    className="sv-btn-bevel px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-slate-950 cursor-pointer"
                  >
                    View Local Records
                  </button>
                </div>
              </div>
            ) : !globalDbOnline ? (
              <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/60 py-12 px-6 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  Online leaderboard database is not configured on this server yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('overview');
                    setSourceTab('local');
                  }}
                  className="sv-btn-bevel px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Open Local Device Records ({localRuns.length})
                </button>
              </div>
            ) : entries.length === 0 ? (
              <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/50 py-14 text-center text-sm text-slate-400">
                No verified entries yet in this category. Finish a run while signed in to claim Rank #1.
              </div>
            ) : (
              <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/60 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pl-4 pr-3 w-16">Rank</th>
                      <th className="py-3 pr-3">Fighter</th>
                      <th className="py-3 pr-3 w-24">Format</th>
                      {isCareerTab ? (
                        <>
                          <th className="py-3 pr-3 text-right">
                            {category === 'lifetime_kills' ? 'Lifetime Kills' : 'Best Combo'}
                          </th>
                          <th className="py-3 pr-3 text-right">
                            {category === 'lifetime_kills' ? 'Best Combo' : 'Lifetime Kills'}
                          </th>
                          <th className="py-3 pr-4 text-right">Peak Wave/Stage</th>
                        </>
                      ) : isSurvivalTab ? (
                        <>
                          <th className="py-3 pr-3 text-right">Time</th>
                          <th className="py-3 pr-3 text-right">Wave</th>
                          <th className="py-3 pr-3 text-right">Kills</th>
                          <th className="py-3 pr-4 text-right">Score</th>
                        </>
                      ) : (
                        <>
                          <th className="py-3 pr-3 text-right">Stage</th>
                          {isRoguelikeTab && <th className="py-3 pr-3 text-right">Level</th>}
                          <th className="py-3 pr-3 text-right">Kills</th>
                          <th className="py-3 pr-3 text-right">Combo</th>
                          <th className="py-3 pr-4 text-right">Score</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {entries.map((entry) => {
                      const isSelf = profile?.nickname === entry.nickname;
                      const rankColor =
                        entry.rank === 1
                          ? 'text-amber-300'
                          : entry.rank === 2
                            ? 'text-sky-300'
                            : entry.rank === 3
                              ? 'text-emerald-300'
                              : 'text-slate-400';

                      return (
                        <tr
                          key={`${entry.rank}-${entry.nickname}-${entry.createdAt}`}
                          className={isSelf ? 'bg-sky-500/12' : 'hover:bg-slate-800/45 transition-colors'}
                        >
                          <td className={`py-3 pl-4 pr-3 font-mono-num font-bold ${rankColor}`}>
                            #{entry.rank}
                          </td>
                          <td className="py-3 pr-3 font-semibold text-slate-100">
                            {entry.nickname}
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-400">
                            <span className="inline-flex items-center gap-1.5 flex-wrap">
                              <span>{formatModeLabel(entry.mode)}</span>
                              {entry.cheatsEnabled && (
                                <span
                                  title="Cheats were enabled during this run"
                                  className="font-mono-num text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300"
                                >
                                  Cheat
                                </span>
                              )}
                            </span>
                          </td>

                          {isCareerTab ? (
                            <>
                              <td className="py-3 pr-3 text-right font-mono-num font-bold text-white">
                                {category === 'lifetime_kills'
                                  ? entry.kills.toLocaleString()
                                  : `${entry.maxCombo}x`}
                              </td>
                              <td className="py-3 pr-3 text-right font-mono-num text-slate-300">
                                {category === 'lifetime_kills'
                                  ? `${entry.maxCombo}x`
                                  : entry.kills.toLocaleString()}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono-num text-sky-300">
                                {entry.waveOrStage}
                              </td>
                            </>
                          ) : isSurvivalTab ? (
                            <>
                              <td
                                className={`py-3 pr-3 text-right font-mono-num font-bold ${
                                  category === 'survival_time' ? 'text-sky-300' : 'text-slate-200'
                                }`}
                              >
                                {formatTime(entry.elapsedSeconds)}
                              </td>
                              <td className="py-3 pr-3 text-right font-mono-num text-slate-300">
                                {entry.waveOrStage}
                              </td>
                              <td
                                className={`py-3 pr-3 text-right font-mono-num font-bold ${
                                  category === 'survival_kills' ? 'text-amber-300' : 'text-slate-200'
                                }`}
                              >
                                {entry.kills.toLocaleString()}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono-num text-slate-200">
                                {entry.score.toLocaleString()}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-3 pr-3 text-right font-mono-num font-bold text-sky-300">
                                {entry.waveOrStage}
                              </td>
                              {isRoguelikeTab && (
                                <td className="py-3 pr-3 text-right font-mono-num text-emerald-300">
                                  Lv.{entry.level}
                                </td>
                              )}
                              <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                {entry.kills.toLocaleString()}
                              </td>
                              <td className="py-3 pr-3 text-right font-mono-num text-amber-300">
                                {entry.maxCombo}x
                              </td>
                              <td className="py-3 pr-4 text-right font-mono-num text-slate-100 font-semibold">
                                {entry.score.toLocaleString()}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : isTrophiesTab ? (
            <TrophiesPanel
              localRecords={localRecords}
              isSignedIn={isSignedIn}
              authBusy={authBusy}
              onSignIn={onSignIn}
              onCloudSyncComplete={onCloudSyncComplete}
            />
          ) : isOverviewTab ? (
            /* ── LOCAL DEVICE RECORDS BENTO DASHBOARD ── */
            <div className="space-y-6">
              {/* Career Hero KPI Row */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg font-extrabold tracking-wide text-slate-100 uppercase">
                    Career Overview
                  </h3>
                  <span className="text-xs text-slate-400">
                    All local progress stored on this device
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/75 p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                      <span>Lifetime Kills</span>
                      <Swords className="w-4 h-4 text-sky-300" />
                    </div>
                    <div className="font-mono-num text-2xl font-extrabold text-white">
                      {localRecords.lifetimeKills.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-400">
                      Best Combo{' '}
                      <span className="font-mono-num font-semibold text-amber-300">
                        {localRecords.bestCombo}x
                      </span>
                    </div>
                  </div>

                  <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/75 p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                      <span>Boss Vault</span>
                      <Skull className="w-4 h-4 text-rose-300" />
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono-num text-2xl font-extrabold text-white">
                        {crossModeSnapshots.unlockedBosses}
                        <span className="text-sm font-semibold text-slate-400">
                          /{crossModeSnapshots.totalBosses}
                        </span>
                      </span>
                      <span className="font-mono-num text-xs font-bold text-rose-300">
                        {bossVaultPct}%
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="sv-bar-track h-1.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                        <div
                          className="sv-bar-fill h-full bg-rose-400"
                          style={{ width: `${bossVaultPct}%` }}
                        />
                      </div>
                      <div className="text-xs text-slate-400">
                        Total Boss Kills{' '}
                        <span className="font-mono-num font-semibold text-slate-200">
                          {crossModeSnapshots.totalBossKills.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/75 p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                      <span>Daily Point Bank</span>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </div>
                    <div className="font-mono-num text-2xl font-extrabold text-amber-300">
                      {crossModeSnapshots.dailyPoints.toLocaleString()}
                      <span className="text-xs font-sans font-semibold text-slate-400 ml-1">
                        PTS
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Today{' '}
                      <span className="font-mono-num font-semibold text-emerald-300">
                        {crossModeSnapshots.dailyDoneToday}/{crossModeSnapshots.dailyTotalToday}
                      </span>
                      <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
                      Total{' '}
                      <span className="font-mono-num text-slate-200">
                        {crossModeSnapshots.dailyLifetimePoints.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/75 p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                      <span>Saved Local Runs</span>
                      <Crown className="w-4 h-4 text-emerald-300" />
                    </div>
                    <div className="font-mono-num text-2xl font-extrabold text-white">
                      {localRuns.length}
                      <span className="text-xs font-sans font-semibold text-slate-400 ml-1">
                        / 100
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Synced{' '}
                      <span className="font-mono-num font-semibold text-emerald-300">
                        {syncedCount}
                      </span>
                      <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
                      Pending{' '}
                      <span className="font-mono-num font-semibold text-amber-300">
                        {pendingRuns.length}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* All Modes Personal Best Grid */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg font-extrabold tracking-wide text-slate-100 uppercase">
                    Mode Records
                  </h3>
                  <span className="text-xs text-slate-400">
                    Click any mode to inspect its saved run history
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  <ModeRecordCard
                    title="Survival"
                    subtitle="Endless wave endurance"
                    primaryLabel="Best Time"
                    primaryValue={formatTime(localRecords.survivalBestTime)}
                    accentClass="text-sky-300"
                    accentBarClass="bg-sky-400"
                    onOpen={() => setCategory('survival_time')}
                    actionLabel={`Runs (${runCountsByTab.survival})`}
                    rows={[
                      { label: 'Best Wave', value: String(localRecords.survivalBestWave) },
                      { label: 'Best Kills', value: localRecords.survivalBestKills.toLocaleString(), accent: 'text-amber-300' },
                      { label: 'Best Score', value: localRecords.survivalBestScore.toLocaleString() },
                      { label: 'Saved Runs', value: String(runCountsByTab.survival) },
                    ]}
                  />

                  <ModeRecordCard
                    title="Story"
                    subtitle="Core stage & boss progression"
                    primaryLabel="Best Stage"
                    primaryValue={`Stg ${localRecords.storyBestStage}`}
                    accentClass="text-indigo-300"
                    accentBarClass="bg-indigo-400"
                    onOpen={() => setCategory('story_stage')}
                    actionLabel={`Runs (${runCountsByTab.story})`}
                    rows={[
                      { label: 'Best Kills', value: localRecords.storyBestKills.toLocaleString(), accent: 'text-amber-300' },
                      { label: 'Best Score', value: localRecords.storyBestScore.toLocaleString() },
                      { label: 'Saved Runs', value: String(runCountsByTab.story) },
                      { label: 'Best Combo', value: `${localRecords.bestCombo}x` },
                    ]}
                  />

                  <ModeRecordCard
                    title="Roguelike"
                    subtitle="Draft builds & cursed synergies"
                    primaryLabel="Best Stage"
                    primaryValue={`Stg ${localRecords.roguelikeBestStage}`}
                    accentClass="text-emerald-300"
                    accentBarClass="bg-emerald-400"
                    onOpen={() => setCategory('roguelike_stage')}
                    actionLabel={`Runs (${runCountsByTab.roguelike})`}
                    rows={[
                      { label: 'Peak Level', value: `Lv.${localRecords.roguelikeBestLevel}`, accent: 'text-emerald-300' },
                      { label: 'Best Score', value: localRecords.roguelikeBestScore.toLocaleString() },
                      { label: 'Saved Runs', value: String(runCountsByTab.roguelike) },
                      { label: 'Format', value: '1P / Co-Op' },
                    ]}
                  />

                  <ModeRecordCard
                    title="Dark Souls Gauntlet"
                    subtitle="10 Chapters · 30 Abyssal Floors"
                    primaryLabel="Best Floor"
                    primaryValue={`${localRecords.darkSoulsBestFloor} / 30`}
                    accentClass="text-orange-300"
                    accentBarClass="bg-orange-400"
                    progressPct={darkSoulsPct}
                    onOpen={() => setCategory('dark_souls')}
                    actionLabel={`Runs (${runCountsByTab.dark_souls})`}
                    rows={[
                      { label: 'Abyss Clears', value: String(localRecords.darkSoulsClears ?? 0), accent: 'text-amber-300' },
                      { label: 'Best Score', value: localRecords.darkSoulsBestScore.toLocaleString() },
                      { label: 'Chapters', value: `${Math.min(10, Math.ceil(localRecords.darkSoulsBestFloor / 3))}/10` },
                      { label: 'Saved Runs', value: String(runCountsByTab.dark_souls) },
                    ]}
                  />

                  <ModeRecordCard
                    title="South Park"
                    subtitle="Construction-paper chaos"
                    primaryLabel="Best Stage"
                    primaryValue={`Stg ${localRecords.southParkBestStage}`}
                    accentClass="text-yellow-300"
                    accentBarClass="bg-yellow-400"
                    onOpen={() => setCategory('south_park')}
                    actionLabel={`Runs (${runCountsByTab.south_park})`}
                    rows={[
                      { label: 'Best Kills', value: (localRecords.southParkBestKills ?? 0).toLocaleString(), accent: 'text-amber-300' },
                      { label: 'Best Score', value: localRecords.southParkBestScore.toLocaleString() },
                      { label: 'Saved Runs', value: String(runCountsByTab.south_park) },
                      { label: 'Style', value: 'Paper Cut' },
                    ]}
                  />

                  <ModeRecordCard
                    title="Mega & Sonic"
                    subtitle={`Side-scroller · ${crossModeSnapshots.totalBosses} Boss Stages`}
                    primaryLabel="Best Act"
                    primaryValue={`Act ${localRecords.megaSonicBestStage ?? 0}`}
                    accentClass="text-cyan-300"
                    accentBarClass="bg-cyan-400"
                    progressPct={megaSonicPct}
                    onOpen={() => setCategory('mega_sonic')}
                    actionLabel="Difficulty"
                    rows={[
                      { label: 'Peak Level', value: `Lv.${localRecords.megaSonicBestLevel ?? 0}`, accent: 'text-emerald-300' },
                      { label: 'Best Kills', value: (localRecords.megaSonicBestKills ?? 0).toLocaleString() },
                      {
                        label: 'Fastest Split',
                        value:
                          (localRecords.megaSonicFastestClearSec ?? 0) > 0
                            ? formatSpeedrunTime(localRecords.megaSonicFastestClearSec!)
                            : '--',
                        accent: 'text-sky-300',
                      },
                      {
                        label: 'Fastest Run',
                        value:
                          (localRecords.megaSonicFastestRunSec ?? 0) > 0
                            ? formatSpeedrunTime(localRecords.megaSonicFastestRunSec!)
                            : '--',
                        accent: 'text-amber-300',
                      },
                    ]}
                  />

                  <ModeRecordCard
                    title="Vampire Survivors"
                    subtitle="Top-down auto-battler horde"
                    primaryLabel="Best Kills"
                    primaryValue={vsStats.bestKills.toLocaleString()}
                    accentClass="text-rose-300"
                    accentBarClass="bg-rose-400"
                    onOpen={() => setCategory('vampire_survivors')}
                    actionLabel={`Runs (${vsStats.count})`}
                    rows={[
                      { label: 'Longest Time', value: formatTime(vsStats.bestTime), accent: 'text-sky-300' },
                      { label: 'Peak Level', value: `Lv.${vsStats.bestLevel}`, accent: 'text-emerald-300' },
                      { label: 'Gold Bank', value: crossModeSnapshots.vsGold.toLocaleString(), accent: 'text-amber-300' },
                      { label: 'Victories', value: `${crossModeSnapshots.vsVictories} / ${crossModeSnapshots.vsTotalRuns}` },
                    ]}
                  />

                  <ModeRecordCard
                    title="Vectormon RPG"
                    subtitle={
                      vmSave
                        ? `${vmSave.playerName || 'Trainer'} · ${vmHallOfFame ? 'Champion' : 'In Progress'}`
                        : 'No local RPG save yet'
                    }
                    primaryLabel="Gym Badges"
                    primaryValue={`${vmBadgeCount} / 10`}
                    accentClass="text-violet-300"
                    accentBarClass="bg-violet-400"
                    progressPct={vmDexPct}
                    rows={[
                      { label: 'Dex Caught', value: `${vmCaught}/${crossModeSnapshots.totalBosses}`, accent: 'text-emerald-300' },
                      { label: 'Dex Seen', value: `${vmSeen}/${crossModeSnapshots.totalBosses}` },
                      { label: 'Battles Won', value: (vmSave?.battlesWon ?? 0).toLocaleString() },
                      { label: 'Cash', value: vmSave ? `$${vmSave.bag.money.toLocaleString()}` : '$0', accent: 'text-amber-300' },
                    ]}
                  />

                  <ModeRecordCard
                    title="Themed Universes"
                    subtitle={`${themedStats.playedCount} of ${themedStats.totalCount} fandom modes played`}
                    primaryLabel="Best Score"
                    primaryValue={themedStats.bestScore.toLocaleString()}
                    accentClass="text-fuchsia-300"
                    accentBarClass="bg-fuchsia-400"
                    progressPct={Math.round(
                      (themedStats.playedCount / Math.max(1, themedStats.totalCount)) * 100,
                    )}
                    onOpen={() => setCategory('themed')}
                    actionLabel="View All 19"
                    rows={[
                      { label: 'Peak Stage', value: `Stg ${themedStats.peakStage}` },
                      { label: 'Saved Runs', value: String(runCountsByTab.themed) },
                      {
                        label: 'Top Mode',
                        value: themedStats.topUniverse?.universe.shortLabel ?? 'None',
                        accent: 'text-fuchsia-200',
                      },
                      { label: 'Completed', value: `${themedStats.playedCount}/19` },
                    ]}
                  />
                </div>
              </section>
            </div>
          ) : (
            /* ── FOCUSED MODE TAB VIEW ── */
            <div className="space-y-4">
              {/* Mode-Specific Summary Cards (No cramped single-line dump!) */}
              {isMegaSonicTab && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4 text-cyan-300" />
                      <span className="text-xs font-semibold text-slate-200">
                        Difficulty Breakdown · Speedrun Time, Act, Level &amp; Coins
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMegaSonicDiffFilter('all')}
                        className={`sv-btn-bevel px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          megaSonicDiffFilter === 'all'
                            ? 'bg-slate-800 text-white border-sky-400'
                            : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        All ({megaSonicAllRuns.length})
                      </button>
                      {megaSonicDifficultyStats.map((stat) => {
                        const active = megaSonicDiffFilter === stat.diff.id;
                        return (
                          <button
                            key={stat.diff.id}
                            type="button"
                            onClick={() => setMegaSonicDiffFilter(stat.diff.id)}
                            className={`sv-btn-bevel px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                              active
                                ? 'bg-slate-800 text-white'
                                : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                            }`}
                            style={
                              active
                                ? { borderColor: stat.diff.accentHex, color: stat.diff.accentHex }
                                : undefined
                            }
                          >
                            {stat.diff.label} ({stat.count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {megaSonicDifficultyStats.map((stat) => {
                      const active = megaSonicDiffFilter === stat.diff.id;
                      return (
                        <button
                          key={stat.diff.id}
                          type="button"
                          onClick={() => setMegaSonicDiffFilter(active ? 'all' : stat.diff.id)}
                          className={`sv-surface-card text-left rounded-xl border p-3.5 transition-colors cursor-pointer overflow-hidden relative ${
                            active
                              ? 'bg-slate-800/85'
                              : 'bg-slate-900/70 border-slate-700/70 hover:border-slate-500'
                          }`}
                          style={active ? { borderColor: stat.diff.accentHex } : undefined}
                        >
                          <div
                            className="absolute top-0 left-0 right-0 h-0.5"
                            style={{ backgroundColor: stat.diff.accentHex }}
                            aria-hidden="true"
                          />
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span style={{ color: stat.diff.accentHex }}>{stat.diff.label}</span>
                            <span className="font-mono-num text-[11px] text-slate-400">
                              {stat.count} run{stat.count === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 text-xs font-mono-num text-slate-300">
                            <span>Act {stat.bestAct}</span>
                            <span className="text-right text-emerald-300">Lv.{stat.bestLevel}</span>
                            <span className="text-sky-300">
                              {stat.fastestSec > 0 ? formatSpeedrunTime(stat.fastestSec) : '--'}
                            </span>
                            <span className="text-right text-amber-300">
                              {stat.bestCoins.toLocaleString()} Coins
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isVampireSurvivorsTab && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <FocusedStatTile
                    label="Best Kills"
                    value={vsStats.bestKills.toLocaleString()}
                    sublabel={`${crossModeSnapshots.vsTotalKills.toLocaleString()} lifetime kills`}
                    valueClass="text-amber-300"
                  />
                  <FocusedStatTile
                    label="Peak Level"
                    value={`Lv.${vsStats.bestLevel}`}
                    sublabel={`${vsStats.count} saved runs`}
                    valueClass="text-emerald-300"
                  />
                  <FocusedStatTile
                    label="Longest Survival"
                    value={formatTime(vsStats.bestTime)}
                    sublabel={`${crossModeSnapshots.vsVictories} victories / ${crossModeSnapshots.vsTotalRuns} runs`}
                    valueClass="text-sky-300"
                  />
                  <FocusedStatTile
                    label="Gold Bank"
                    value={crossModeSnapshots.vsGold.toLocaleString()}
                    sublabel="Permanent PowerUps"
                    valueClass="text-yellow-300"
                  />
                </div>
              )}

              {isSurvivalTab && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <FocusedStatTile
                    label="Best Time"
                    value={formatTime(localRecords.survivalBestTime)}
                    valueClass="text-sky-300"
                  />
                  <FocusedStatTile
                    label="Best Wave"
                    value={`Wave ${localRecords.survivalBestWave}`}
                    valueClass="text-white"
                  />
                  <FocusedStatTile
                    label="Best Kills"
                    value={localRecords.survivalBestKills.toLocaleString()}
                    valueClass="text-amber-300"
                  />
                  <FocusedStatTile
                    label="Best Score"
                    value={localRecords.survivalBestScore.toLocaleString()}
                    valueClass="text-emerald-300"
                  />
                </div>
              )}

              {category === 'story_stage' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FocusedStatTile
                    label="Best Stage"
                    value={`Stage ${localRecords.storyBestStage}`}
                    valueClass="text-indigo-300"
                  />
                  <FocusedStatTile
                    label="Best Kills"
                    value={localRecords.storyBestKills.toLocaleString()}
                    valueClass="text-amber-300"
                  />
                  <FocusedStatTile
                    label="Best Score"
                    value={localRecords.storyBestScore.toLocaleString()}
                    valueClass="text-white"
                  />
                </div>
              )}

              {isRoguelikeTab && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FocusedStatTile
                    label="Best Stage"
                    value={`Stage ${localRecords.roguelikeBestStage}`}
                    valueClass="text-emerald-300"
                  />
                  <FocusedStatTile
                    label="Peak Level"
                    value={`Lv.${localRecords.roguelikeBestLevel}`}
                    valueClass="text-sky-300"
                  />
                  <FocusedStatTile
                    label="Best Score"
                    value={localRecords.roguelikeBestScore.toLocaleString()}
                    valueClass="text-white"
                  />
                </div>
              )}

              {isDarkSoulsTab && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FocusedStatTile
                    label="Deepest Floor"
                    value={`Floor ${localRecords.darkSoulsBestFloor} / 30`}
                    sublabel={`${Math.min(10, Math.ceil(localRecords.darkSoulsBestFloor / 3))} of 10 Chapters reached`}
                    valueClass="text-orange-300"
                  />
                  <FocusedStatTile
                    label="Abyss Clears"
                    value={String(localRecords.darkSoulsClears ?? 0)}
                    sublabel="Full 30-floor victories"
                    valueClass="text-amber-300"
                  />
                  <FocusedStatTile
                    label="Best Score"
                    value={localRecords.darkSoulsBestScore.toLocaleString()}
                    valueClass="text-white"
                  />
                </div>
              )}

              {isSouthParkTab && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FocusedStatTile
                    label="Best Stage"
                    value={`Stage ${localRecords.southParkBestStage}`}
                    valueClass="text-yellow-300"
                  />
                  <FocusedStatTile
                    label="Best Kills"
                    value={(localRecords.southParkBestKills ?? 0).toLocaleString()}
                    valueClass="text-amber-300"
                  />
                  <FocusedStatTile
                    label="Best Score"
                    value={localRecords.southParkBestScore.toLocaleString()}
                    valueClass="text-white"
                  />
                </div>
              )}

              {isCareerTab && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FocusedStatTile
                    label="Lifetime Kills"
                    value={localRecords.lifetimeKills.toLocaleString()}
                    valueClass="text-white"
                  />
                  <FocusedStatTile
                    label="Best Combo"
                    value={`${localRecords.bestCombo}x`}
                    valueClass="text-amber-300"
                  />
                  <FocusedStatTile
                    label="Saved Runs"
                    value={String(localRuns.length)}
                    sublabel="Ranked across all modes"
                    valueClass="text-sky-300"
                  />
                </div>
              )}

              {isThemedTab && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                      <Compass className="w-4 h-4 text-fuchsia-300" />
                      <span>
                        {themedStats.playedCount} / {themedStats.totalCount} Themed Universes Played
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setThemedFilter('all')}
                        className={`sv-btn-bevel px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                          themedFilter === 'all'
                            ? 'bg-slate-800 text-white border-fuchsia-400/70'
                            : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        All ({themedStats.totalCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setThemedFilter('played')}
                        className={`sv-btn-bevel px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                          themedFilter === 'played'
                            ? 'bg-slate-800 text-white border-fuchsia-400/70'
                            : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        Played ({themedStats.playedCount})
                      </button>
                    </div>
                  </div>

                  {visibleThemedItems.length === 0 ? (
                    <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/50 py-10 text-center text-sm text-slate-400">
                      No themed universe runs recorded yet. Launch any fandom mode to log your first record!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {visibleThemedItems.map((item) => (
                        <div
                          key={item.universe.id}
                          className={`sv-surface-card relative rounded-xl border p-3.5 overflow-hidden ${
                            item.played
                              ? 'bg-slate-900/80 border-slate-600/80'
                              : 'bg-slate-950/55 border-slate-800/80 opacity-75'
                          }`}
                        >
                          <div
                            className="absolute top-0 left-0 right-0 h-0.5"
                            style={{ backgroundColor: item.universe.menuStyle.accentHex }}
                            aria-hidden="true"
                          />
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-base font-bold text-white truncate">
                              {item.universe.shortLabel}
                            </span>
                            <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                              {item.runs} run{item.runs === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-mono-num">
                            <div>
                              <div className="text-[10px] font-sans text-slate-400">Stage</div>
                              <div className="text-sky-300 font-bold">{item.stage}</div>
                            </div>
                            <div>
                              <div className="text-[10px] font-sans text-slate-400">Kills</div>
                              <div className="text-amber-300 font-bold">
                                {item.kills.toLocaleString()}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] font-sans text-slate-400">Score</div>
                              <div className="text-white font-bold">
                                {item.score.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Saved Runs Table */}
              {filteredLocalRuns.length === 0 ? (
                <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/50 py-12 px-4 text-center space-y-1.5">
                  <Flame className="w-5 h-5 text-slate-500 mx-auto" />
                  <p className="text-sm text-slate-300">
                    No local runs recorded yet in this category.
                  </p>
                  <p className="text-xs text-slate-500">
                    Finish a run to add it to your local device leaderboard.
                  </p>
                </div>
              ) : (
                <div className="sv-surface-card rounded-xl border border-slate-700/70 bg-slate-900/60 overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="py-3 pl-4 pr-3 w-14">Rank</th>
                        <th className="py-3 pr-3 w-32">
                          {isMegaSonicTab ? 'Difficulty' : isThemedTab ? 'Universe' : 'Format'}
                        </th>
                        {isMegaSonicTab ? (
                          <>
                            <th className="py-3 pr-3 text-right">Speedrun</th>
                            <th className="py-3 pr-3 text-right">Act</th>
                            <th className="py-3 pr-3 text-right">Level</th>
                            <th className="py-3 pr-3 text-right">Coins</th>
                            <th className="py-3 pr-3 text-right">Kills</th>
                            <th className="py-3 pr-3 text-right">Score</th>
                          </>
                        ) : isVampireSurvivorsTab ? (
                          <>
                            <th className="py-3 pr-3 text-right">Kills</th>
                            <th className="py-3 pr-3 text-right">Level</th>
                            <th className="py-3 pr-3 text-right">Time Survived</th>
                            <th className="py-3 pr-3 text-right">Bosses</th>
                            <th className="py-3 pr-3 text-right">Score</th>
                          </>
                        ) : isCareerTab ? (
                          <>
                            <th className="py-3 pr-3 text-right">Kills</th>
                            <th className="py-3 pr-3 text-right">Combo</th>
                            <th className="py-3 pr-3 text-right">Wave/Stage</th>
                            <th className="py-3 pr-3 text-right">Score</th>
                          </>
                        ) : isSurvivalTab ? (
                          <>
                            <th className="py-3 pr-3 text-right">Time</th>
                            <th className="py-3 pr-3 text-right">Wave</th>
                            <th className="py-3 pr-3 text-right">Kills</th>
                            <th className="py-3 pr-3 text-right">Score</th>
                          </>
                        ) : (
                          <>
                            <th className="py-3 pr-3 text-right">
                              {isDarkSoulsTab ? 'Floor' : 'Stage'}
                            </th>
                            {isRoguelikeTab && <th className="py-3 pr-3 text-right">Level</th>}
                            <th className="py-3 pr-3 text-right">Kills</th>
                            <th className="py-3 pr-3 text-right">Combo</th>
                            <th className="py-3 pr-3 text-right">Score</th>
                          </>
                        )}
                        <th className="py-3 pr-4 text-right w-36">Sync Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-sm">
                      {filteredLocalRuns.map((entry, idx) => {
                        const rank = idx + 1;
                        const rankColor =
                          rank === 1
                            ? 'text-amber-300'
                            : rank === 2
                              ? 'text-sky-300'
                              : rank === 3
                                ? 'text-emerald-300'
                                : 'text-slate-400';
                        const diffCfg = getDifficultyConfig(entry.difficulty);
                        const isSubmittingThis = submittingRunId === entry.id;
                        const canSubmitNow =
                          isSignedIn && isOnlineReady && !submittingAll && !submittingRunId;

                        return (
                          <tr
                            key={entry.id}
                            className="hover:bg-slate-800/45 transition-colors"
                          >
                            <td className={`py-3 pl-4 pr-3 font-mono-num font-bold ${rankColor}`}>
                              #{rank}
                            </td>
                            <td className="py-3 pr-3 text-xs text-slate-300">
                              <span className="inline-flex items-center gap-1.5 flex-wrap">
                                {isMegaSonicTab ? (
                                  <span
                                    className="font-semibold"
                                    style={{ color: diffCfg.accentHex }}
                                  >
                                    {diffCfg.label}
                                  </span>
                                ) : (
                                  <span>{formatModeLabel(entry.mode, entry.playerCount)}</span>
                                )}
                                {entry.cheatsEnabled && (
                                  <span
                                    title="Cheats were enabled during this run"
                                    className="font-mono-num text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300"
                                  >
                                    Cheat
                                  </span>
                                )}
                              </span>
                            </td>

                            {isMegaSonicTab ? (
                              <>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-sky-300">
                                  {formatSpeedrunTime(entry.runTimeSec ?? entry.elapsedSeconds)}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-white">
                                  {entry.waveOrStage}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-emerald-300">
                                  Lv.{entry.finalLevel ?? 1}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num font-semibold text-amber-300">
                                  {(entry.coinsCollected ?? 0).toLocaleString()}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.kills.toLocaleString()}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.score.toLocaleString()}
                                </td>
                              </>
                            ) : isVampireSurvivorsTab ? (
                              <>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-amber-300">
                                  {entry.kills.toLocaleString()}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num font-semibold text-emerald-300">
                                  Lv.{entry.finalLevel ?? 1}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-sky-300">
                                  {formatTime(entry.elapsedSeconds)}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.maxCombo}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.score.toLocaleString()}
                                </td>
                              </>
                            ) : isCareerTab ? (
                              <>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-white">
                                  {entry.kills.toLocaleString()}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-amber-300">
                                  {entry.maxCombo}x
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-sky-300">
                                  {entry.waveOrStage}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.score.toLocaleString()}
                                </td>
                              </>
                            ) : isSurvivalTab ? (
                              <>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-sky-300">
                                  {formatTime(entry.elapsedSeconds)}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-300">
                                  {entry.waveOrStage}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-amber-300">
                                  {entry.kills.toLocaleString()}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.score.toLocaleString()}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-3 pr-3 text-right font-mono-num font-bold text-sky-300">
                                  {entry.waveOrStage}
                                </td>
                                {isRoguelikeTab && (
                                  <td className="py-3 pr-3 text-right font-mono-num text-emerald-300">
                                    Lv.{entry.finalLevel ?? 1}
                                  </td>
                                )}
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-200">
                                  {entry.kills.toLocaleString()}
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-amber-300">
                                  {entry.maxCombo}x
                                </td>
                                <td className="py-3 pr-3 text-right font-mono-num text-slate-100 font-semibold">
                                  {entry.score.toLocaleString()}
                                </td>
                              </>
                            )}

                            <td className="py-3 pr-4 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                {isLocalOnlyRunMode(entry.mode) ? (
                                  <span className="text-xs font-medium text-amber-300">
                                    Local Only
                                  </span>
                                ) : entry.synced ? (
                                  <span className="text-xs font-medium text-emerald-300">
                                    Synced
                                  </span>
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
                                    className="sv-btn-bevel px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-500/50 hover:bg-sky-500 hover:text-slate-950 disabled:opacity-45 disabled:cursor-not-allowed text-sky-300 text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    {isSubmittingThis ? 'Sending...' : 'Submit'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDeleteLocalRun(entry.id)}
                                  aria-label="Delete local run"
                                  title="Remove local run"
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
