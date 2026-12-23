import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Coins, Copy, History, Play, Sparkles, Timer, X } from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import {
  claimDailyChallenge,
  loadDailyChallengesState,
  spinDailyFullHouseBonus,
  type DailyChallengesState,
  type SlotClaimOutcome,
} from '../game/dailyChallenges';
import {
  formatResetCountdown,
  getActiveSeededChallenges,
  loadSeededRecords,
  type SeededChallengeSpec,
} from '../game/seededChallenges';
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';

interface DailyChallengesModalProps {
  open: boolean;
  audio: AudioEngine | null;
  reducedFlashing?: boolean;
  onClose: () => void;
  onStateUpdated?: (state: DailyChallengesState) => void;
  onLaunchSeededRun?: (spec: SeededChallengeSpec) => void;
}

const REEL_SYMBOLS = ['7', '⚡', '★', '💎', '🔥', '👑'] as const;

type DailyTabId = 'today' | 'seeded' | 'history';

export function DailyChallengesModal({
  open,
  audio,
  reducedFlashing = false,
  onClose,
  onStateUpdated,
  onLaunchSeededRun,
}: DailyChallengesModalProps) {
  const [state, setState] = useState<DailyChallengesState>(() => loadDailyChallengesState());
  const [tab, setTab] = useState<DailyTabId>('today');
  const [copiedSeedId, setCopiedSeedId] = useState<string | null>(null);
  const [seededState, setSeededState] = useState(() => loadSeededRecords());
  const activeSeeds = getActiveSeededChallenges();
  const [displayPoints, setDisplayPoints] = useState<number>(() => loadDailyChallengesState().dailyPoints);
  const [spinning, setSpinning] = useState(false);
  const [lockedReels, setLockedReels] = useState(3);
  const [liveReels, setLiveReels] = useState<[string, string, string]>(['7', '💎', '★']);
  const [lastOutcome, setLastOutcome] = useState<SlotClaimOutcome | null>(null);

  useEffect(() => {
    if (!open) return;
    const latest = loadDailyChallengesState();
    setState(latest);
    setSeededState(loadSeededRecords());
    setDisplayPoints(latest.dailyPoints);
    onStateUpdated?.(latest);
  }, [open, onStateUpdated]);

  useEffect(() => {
    if (!open) return;
    if (displayPoints === state.dailyPoints) return;
    const timer = window.setInterval(() => {
      setDisplayPoints((prev) => {
        if (prev >= state.dailyPoints) return state.dailyPoints;
        const diff = state.dailyPoints - prev;
        const step = Math.max(1, Math.ceil(diff * 0.25));
        return prev + step >= state.dailyPoints ? state.dailyPoints : prev + step;
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [open, state.dailyPoints, displayPoints]);

  if (!open) return null;

  const runSlotAnimation = (outcome: SlotClaimOutcome) => {
    setLastOutcome(outcome);
    setSpinning(true);
    setLockedReels(0);

    const interval = window.setInterval(() => {
      setLiveReels([
        REEL_SYMBOLS[Math.floor(Math.random() * REEL_SYMBOLS.length)],
        REEL_SYMBOLS[Math.floor(Math.random() * REEL_SYMBOLS.length)],
        REEL_SYMBOLS[Math.floor(Math.random() * REEL_SYMBOLS.length)],
      ]);
    }, 65);

    window.setTimeout(() => {
      setLockedReels(1);
      audio?.playSlotTick();
    }, 220);
    window.setTimeout(() => {
      setLockedReels(2);
      audio?.playSlotTick();
    }, 440);
    window.setTimeout(() => {
      window.clearInterval(interval);
      setLockedReels(3);
      setLiveReels(outcome.reels);
      setSpinning(false);
      if (outcome.multiplier >= 3) {
        audio?.playJackpotFanfare('jackpot');
      } else if (outcome.multiplier >= 2) {
        audio?.playJackpotFanfare('mega');
      } else {
        audio?.playJackpotFanfare('bonus');
      }
      setState(outcome.state);
      onStateUpdated?.(outcome.state);
    }, 680);
  };

  const handleClaim = (dateKey: string, challengeId: string) => {
    if (spinning) return;
    audio?.unlock();
    const outcome = claimDailyChallenge(dateKey, challengeId);
    if (!outcome) return;
    runSlotAnimation(outcome);
  };

  const handleFullHouseSpin = () => {
    if (spinning) return;
    audio?.unlock();
    const outcome = spinDailyFullHouseBonus();
    if (!outcome) return;
    runSlotAnimation(outcome);
  };

  const completedTodayCount = state.todayChallenges.filter((c) => c.completed).length;
  const allTodayComplete =
    state.todayChallenges.length > 0 && completedTodayCount === state.todayChallenges.length;
  const fullHouseAvailable = allTodayComplete && !state.todayFullHouseClaimed;
  const unclaimedHistoryCount = state.history.reduce(
    (sum, day) => sum + day.challenges.filter((c) => c.completed && !c.claimed).length,
    0,
  );

  const navItems: ReadonlyArray<{
    id: DailyTabId;
    label: string;
    subtitle: string;
    icon: typeof Calendar;
    accent: string;
    countLabel?: string;
    countTone?: string;
  }> = [
    {
      id: 'today',
      label: "Today's Challenges",
      subtitle: 'Complete goals to roll multipliers',
      icon: Calendar,
      accent: DOCK_ACCENTS.daily.hex,
      countLabel: `${completedTodayCount}/${state.todayChallenges.length}`,
      countTone: allTodayComplete ? 'text-emerald-300' : 'text-slate-400',
    },
    {
      id: 'seeded',
      label: 'Seeded Runs',
      subtitle: `Shared seeds · ${activeSeeds.weekKey}`,
      icon: Timer,
      accent: '#34d399',
      countLabel: String(activeSeeds.daily.length + activeSeeds.weekly.length),
      countTone: 'text-slate-400',
    },
    {
      id: 'history',
      label: 'History Archive',
      subtitle: 'Claim past completed days',
      icon: History,
      accent: '#38bdf8',
      countLabel:
        unclaimedHistoryCount > 0 ? `${unclaimedHistoryCount} new` : String(state.history.length),
      countTone: unclaimedHistoryCount > 0 ? 'text-amber-300' : 'text-slate-400',
    },
  ];

  const activeMeta = navItems.find((n) => n.id === tab) ?? navItems[0];
  const dailyAtmosphereStyle = {
    '--sv-hero-accent': DOCK_ACCENTS.daily.hex,
    '--sv-hero-accent-2': deriveSecondaryAccent(DOCK_ACCENTS.daily.hex),
    '--sv-hero-base': deriveAmbientBaseColor(DOCK_ACCENTS.daily.hex),
  } as React.CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Challenges and Point Bank"
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#0b0d12]"
    >
      <div
        style={dailyAtmosphereStyle}
        className="sv-screen-enter sv-home-atmosphere sv-gallery-wash flex h-full w-full flex-col overflow-hidden text-slate-100"
      >
        {/* Switch-style Top Bar */}
        <header
          className="flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0"
          style={DOCK_ACCENTS.daily.modalHeaderStyle}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${DOCK_ACCENTS.daily.modalBadgeClass}`}>
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                Daily Challenges
              </h2>
              <p className="mt-1 text-xs text-slate-400 truncate font-mono-num">
                Daily Gacha Vault · {state.currentDate} · Lifetime {state.lifetimePointsEarned.toLocaleString()} PTS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Challenges"
            title="Close (Esc / B)"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Main Split Pane */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left Category Rail */}
          <nav
            aria-label="Daily Sections"
            className="flex md:w-64 lg:w-72 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-gamepad-initial={isSelected ? 'true' : undefined}
                  onClick={() => setTab(item.id)}
                  className={`relative flex shrink-0 md:w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 md:py-3.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900/95 text-white'
                      : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0 md:pl-1">
                    <Icon
                      className="h-4 w-4 md:h-5 md:w-5 shrink-0"
                      style={isSelected ? { color: item.accent } : undefined}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                        {item.label}
                      </span>
                      <span className="hidden md:block mt-0.5 text-[11px] font-normal text-slate-400 truncate">
                        {item.subtitle}
                      </span>
                    </span>
                  </span>
                  {item.countLabel && (
                    <span
                      className={`font-mono-num text-[11px] font-semibold tabular-nums shrink-0 ${
                        item.countTone ?? 'text-slate-400'
                      }`}
                    >
                      {item.countLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Content Stage */}
          <main className="flex flex-1 min-w-0 flex-col overflow-y-auto px-5 sm:px-8 py-6">
            <div className="mx-auto my-auto w-full max-w-4xl space-y-5">
              {/* Section Header + Full-House Jackpot trigger */}
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-800/90 pb-3.5">
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold leading-none text-white">
                    {activeMeta.label}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
                    {activeMeta.subtitle}
                  </p>
                </div>
                {fullHouseAvailable && (
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={handleFullHouseSpin}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-400 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Spin Full-House Jackpot!</span>
                  </button>
                )}
              </div>

              {/* Clean Point Bank + 3-Reel Gacha Multiplier Strip */}
              <section
                className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border bg-[#0d1017] p-4 sm:p-5 transition-colors ${
                  lastOutcome && lastOutcome.multiplier >= 2 && !reducedFlashing
                    ? 'border-amber-400/70'
                    : 'border-slate-800/90'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/12 text-amber-300">
                    <Coins className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Daily Point Bank
                    </div>
                    <div className="font-display text-3xl font-black font-mono-num leading-none text-amber-300 mt-1 tabular-nums">
                      {displayPoints.toLocaleString()}{' '}
                      <span className="text-sm font-bold text-amber-200">PTS</span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400 truncate">
                      Saved for the upcoming Unlock Shop
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3.5 shrink-0">
                  <div className="flex items-center gap-2">
                    {[0, 1, 2].map((idx) => {
                      const locked = idx < lockedReels;
                      const symbol =
                        locked && lastOutcome ? lastOutcome.reels[idx] : liveReels[idx];
                      return (
                        <div
                          key={idx}
                          className={`flex h-11 w-12 items-center justify-center rounded-lg border bg-[#090b10] font-display text-2xl font-black ${
                            locked
                              ? 'border-amber-400/75 text-amber-300'
                              : 'border-slate-700 text-sky-300'
                          }`}
                        >
                          {symbol}
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-center sm:text-right min-w-[160px]">
                    {lastOutcome ? (
                      <>
                        <div className="text-xs font-bold text-amber-300">
                          {lastOutcome.tierLabel}
                        </div>
                        <div className="mt-0.5 font-mono-num text-xs font-bold text-emerald-300 tabular-nums">
                          +{lastOutcome.awardedPoints.toLocaleString()} PTS banked
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-xs font-semibold text-slate-200">
                          Gacha Multiplier
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400 font-mono-num">
                          1x · 1.5x · 2x · 3x 777
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </section>

              {/* Active Tab Content */}
              {tab === 'today' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {state.todayChallenges.map((ch) => {
                      const pct = Math.max(
                        0,
                        Math.min(100, (ch.progress / Math.max(1, ch.target)) * 100),
                      );
                      return (
                        <div
                          key={ch.id}
                          className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                            ch.claimed
                              ? 'border-slate-800/80 bg-[#0d1017]/60'
                              : ch.completed
                                ? 'border-amber-400/55 bg-amber-950/20'
                                : 'border-slate-800/90 bg-[#0d1017]'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-display text-xl font-bold leading-tight text-white">
                                {ch.title}
                              </h4>
                              <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0 tabular-nums">
                                {ch.basePoints} PTS
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                              {ch.description}
                            </p>
                          </div>

                          <div className="mt-4 space-y-2.5">
                            <div>
                              <div className="mb-1 flex items-center justify-between text-xs font-mono-num tabular-nums">
                                <span className="text-slate-400">Progress</span>
                                <span
                                  className={
                                    ch.completed ? 'font-bold text-emerald-300' : 'text-slate-200'
                                  }
                                >
                                  {ch.progress.toLocaleString()} / {ch.target.toLocaleString()}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                                <div
                                  className={`h-full transition-[width] duration-200 ${
                                    ch.completed ? 'bg-emerald-400' : 'bg-sky-400'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-end">
                              {ch.claimed ? (
                                <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-semibold text-emerald-300 tabular-nums">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>
                                    Claimed +{(ch.claimedPoints ?? ch.basePoints).toLocaleString()} PTS (
                                    {ch.claimedMultiplier ?? 1}x)
                                  </span>
                                </span>
                              ) : ch.completed ? (
                                <button
                                  type="button"
                                  disabled={spinning}
                                  onClick={() => handleClaim(state.currentDate, ch.id)}
                                  className="h-8 rounded-full bg-amber-400 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                  Spin &amp; Collect
                                </button>
                              ) : (
                                <span className="text-[11px] font-medium text-slate-500">
                                  Complete in any match to spin
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5 text-xs text-slate-400">
                    <span>
                      Complete all 4 challenges today to unlock the{' '}
                      <span className="font-semibold text-amber-300">Full-House Jackpot Spin</span>{' '}
                      (+350 × up to 3x).
                    </span>
                    <span className="font-mono-num font-semibold text-slate-200 tabular-nums">
                      {completedTodayCount} / {state.todayChallenges.length} complete
                      {state.todayFullHouseClaimed ? ' · Jackpot claimed' : ''}
                    </span>
                  </div>
                </div>
              ) : tab === 'seeded' ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3 text-xs">
                    <span className="text-slate-300">
                      Shared daily and weekly seeds — identical layout for every challenger.
                    </span>
                    <span className="font-mono-num font-semibold text-emerald-300 tabular-nums">
                      Weekly reset in {formatResetCountdown(activeSeeds.resetInMs)}
                    </span>
                  </div>

                  {(['daily', 'weekly'] as const).map((period) => {
                    const list = period === 'daily' ? activeSeeds.daily : activeSeeds.weekly;
                    return (
                      <div key={period} className="space-y-2.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          {period === 'daily'
                            ? `Daily Seeds · ${activeSeeds.dailyKey}`
                            : `Weekly Seeds · ${activeSeeds.weekKey}`}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {list.map((spec) => {
                            const rec = seededState.entries[spec.id];
                            return (
                              <div
                                key={spec.id}
                                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0d1017] p-4"
                              >
                                <div className="space-y-1">
                                  <div className="text-sm font-bold text-white">{spec.title}</div>
                                  <div className="font-mono-num text-[11px] font-semibold text-sky-300">
                                    {spec.seedCode} · <span className="text-amber-300">{spec.modifierTag}</span>
                                  </div>
                                  <p className="text-xs text-slate-400 leading-relaxed">
                                    {spec.description}
                                  </p>
                                </div>
                                <div className="space-y-2.5 border-t border-slate-800/80 pt-2.5">
                                  <div className="flex items-center justify-between font-mono-num text-[11px] tabular-nums">
                                    <span className="text-slate-400">Best {spec.scoreLabel}</span>
                                    <span className="font-bold text-emerald-300">
                                      {rec ? rec.bestScore.toLocaleString() : '—'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(spec.seedCode).catch(() => {});
                                        setCopiedSeedId(spec.id);
                                        window.setTimeout(() => setCopiedSeedId(null), 1500);
                                      }}
                                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-3 text-[11px] font-semibold text-slate-200 transition-colors hover:border-slate-500 cursor-pointer whitespace-nowrap"
                                    >
                                      <Copy className="h-3 w-3" />
                                      <span>{copiedSeedId === spec.id ? 'Copied' : 'Copy Seed'}</span>
                                    </button>
                                    {onLaunchSeededRun && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          audio?.unlock();
                                          onLaunchSeededRun(spec);
                                          onClose();
                                        }}
                                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full bg-emerald-400 px-3 text-[11px] font-bold text-slate-950 transition-colors hover:bg-emerald-300 cursor-pointer whitespace-nowrap"
                                      >
                                        <Play className="h-3 w-3 fill-current" />
                                        <span>Play</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {seededState.weeklyHistory.length > 0 && (
                    <div className="border-t border-slate-800/80 pt-3.5 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Archived Weekly Totals
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-num text-xs text-slate-300 tabular-nums">
                        {seededState.weeklyHistory.map((h) => (
                          <span key={h.weekKey}>
                            {h.weekKey}:{' '}
                            <strong className="text-amber-300">
                              {h.totalBestScore.toLocaleString()}
                            </strong>{' '}
                            ({h.completedCount}/3)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : state.history.length === 0 ? (
                <div className="rounded-xl border border-slate-800/90 bg-[#0d1017] p-10 text-center">
                  <p className="text-sm font-semibold text-slate-200">
                    No past challenge days archived yet.
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Previous days automatically roll into History when the calendar advances so you can still collect any completed points later.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {state.history.map((day) => {
                    const completedCount = day.challenges.filter((c) => c.completed).length;
                    return (
                      <div
                        key={day.date}
                        className="rounded-xl border border-slate-800/90 bg-[#0d1017] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                          <div className="font-mono-num text-sm font-bold text-white">
                            {day.date}
                          </div>
                          <div className="flex items-center gap-3 font-mono-num text-xs text-slate-300 tabular-nums">
                            <span>
                              {completedCount} / {day.challenges.length} completed
                            </span>
                            <span className="font-bold text-amber-300">
                              +{day.totalPointsEarned.toLocaleString()} PTS
                            </span>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-800/75">
                          {day.challenges.map((ch) => (
                            <div
                              key={ch.id}
                              className="flex items-center justify-between gap-3 py-2.5 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-200 truncate">
                                  {ch.title}
                                </div>
                                <div className="mt-0.5 font-mono-num text-[11px] text-slate-400 tabular-nums">
                                  {ch.progress.toLocaleString()} / {ch.target.toLocaleString()}
                                </div>
                              </div>
                              {ch.claimed ? (
                                <span className="font-mono-num font-semibold text-emerald-300 shrink-0 tabular-nums">
                                  +{ch.claimedPoints ?? ch.basePoints} PTS
                                </span>
                              ) : ch.completed ? (
                                <button
                                  type="button"
                                  disabled={spinning}
                                  onClick={() => handleClaim(day.date, ch.id)}
                                  className="h-7 rounded-full bg-amber-400 px-3 text-[11px] font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  Collect
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-500 shrink-0">Missed</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        </div>

        {/* Switch-style Bottom Console Legend Bar */}
        <footer className="flex items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-3 shrink-0">
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                A
              </span>
              <span>Select</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                B
              </span>
              <span>Back</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-full border border-slate-700 bg-slate-900 px-6 text-xs font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
