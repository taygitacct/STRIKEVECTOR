import {
  ArrowLeft,
  Minimize2,
  Palette,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BONGO_BACKDROPS,
  BONGO_BOSS_STORAGE_KEY,
  BONGO_CLICK_MILESTONES,
  buildBongoBossRoster,
  getNewlyUnlockedCosmetics,
  getNextClickMilestone,
  loadBongoBossSave,
  saveBongoBossSave,
  type BongoBackdropId,
  type BongoBossSaveState,
  type BongoBossSettings,
} from '../game/bongoBossLogic';
import { loadBossCompendium, type BossCompendiumState } from '../game/bossCatalog';
import { BongoBossPet } from './BongoBossPet';
import { BongoBossWardrobeModal } from './BongoBossWardrobeModal';

function getBackdropStyle(backdropId: BongoBackdropId): string {
  switch (backdropId) {
    case 'obsidian_grid':
      return 'bg-[#070a10] bg-[linear-gradient(rgba(56,189,248,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.08)_1px,transparent_1px)] bg-[size:32px_32px]';
    case 'aurora_dusk':
      return 'bg-[radial-gradient(circle_at_22%_18%,rgba(56,189,248,0.22),transparent_48%),radial-gradient(circle_at_80%_80%,rgba(192,132,252,0.20),transparent_50%),linear-gradient(160deg,#090d1a_0%,#111827_55%,#0b1020_100%)]';
    case 'synthwave':
      return 'bg-[radial-gradient(circle_at_50%_75%,rgba(232,121,249,0.24),transparent_48%),linear-gradient(180deg,#0b0718_0%,#1a0d2e_60%,#120a24_100%)]';
    case 'daylight_desk':
      return 'bg-[linear-gradient(145deg,#e2e8f0_0%,#cbd5e1_50%,#dbeafe_100%)]';
    case 'transparent':
      return 'bg-[#1e293b] bg-[linear-gradient(45deg,#0f172a_25%,transparent_25%),linear-gradient(-45deg,#0f172a_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#0f172a_75%),linear-gradient(-45deg,transparent_75%,#0f172a_75%)] bg-[size:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0]';
    case 'clean_dark':
    default:
      return 'bg-[radial-gradient(circle_at_50%_40%,rgba(30,41,59,0.65),#07090f_72%)]';
  }
}

function useBongoCompanionState(compendium: BossCompendiumState, isElectronOverlay: boolean) {
  const [save, setSave] = useState<BongoBossSaveState>(() => loadBongoBossSave());
  const saveRef = useRef<BongoBossSaveState>(save);
  saveRef.current = save;

  const [cps, setCps] = useState(0);
  const [combo, setCombo] = useState(0);
  const [milestoneToast, setMilestoneToast] = useState<string | null>(null);

  const clickTimesRef = useRef<number[]>([]);
  const comboRef = useRef(0);
  const comboResetTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const unlockedBossCount = useMemo(() => {
    const roster = buildBongoBossRoster(compendium);
    return roster.filter((r) => r.unlocked && !r.isPrototype).length;
  }, [compendium]);

  // Persist helper
  const commitSave = useCallback((next: BongoBossSaveState) => {
    saveRef.current = next;
    setSave(next);
    saveBongoBossSave(next);
  }, []);

  // Cross-window sync via localStorage 'storage' event (Electron main <-> pet overlay)
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key !== BONGO_BOSS_STORAGE_KEY) return;
      const fresh = loadBongoBossSave();
      saveRef.current = fresh;
      setSave(fresh);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Live CPS decay ticker
  useEffect(() => {
    const id = window.setInterval(() => {
      const cutoff = performance.now() - 1000;
      const arr = clickTimesRef.current;
      let pruneIdx = 0;
      while (pruneIdx < arr.length && arr[pruneIdx]! < cutoff) pruneIdx += 1;
      if (pruneIdx > 0) arr.splice(0, pruneIdx);
      setCps((prev) => (prev === arr.length ? prev : arr.length));
    }, 150);
    return () => window.clearInterval(id);
  }, []);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (comboResetTimerRef.current !== null) window.clearTimeout(comboResetTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setMilestoneToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setMilestoneToast(null), 2800);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<BongoBossSettings>) => {
      const cur = saveRef.current;
      const nextSettings: BongoBossSettings = { ...cur.settings, ...patch };
      commitSave({ ...cur, settings: nextSettings });

      const bridge = window.strikevectorDesktop;
      if (bridge?.isElectron) {
        if (typeof patch.opacity === 'number') {
          void bridge.setBongoPetOpacity?.(nextSettings.opacity);
        }
        if (typeof patch.alwaysOnTop === 'boolean') {
          void bridge.setBongoPetAlwaysOnTop?.(nextSettings.alwaysOnTop);
        }
        if (typeof patch.clickThrough === 'boolean' && isElectronOverlay) {
          void bridge.setBongoPetClickThrough?.(nextSettings.clickThrough);
        }
        if (typeof patch.scale === 'number') {
          void bridge.setBongoPetScale?.(nextSettings.scale);
        }
      }
    },
    [commitSave, isElectronOverlay],
  );

  const registerClick = useCallback(
    (triggeredShout: boolean): boolean => {
      const now = performance.now();
      const times = clickTimesRef.current;
      times.push(now);
      const cutoff = now - 1000;
      let pruneIdx = 0;
      while (pruneIdx < times.length && times[pruneIdx]! < cutoff) pruneIdx += 1;
      if (pruneIdx > 0) times.splice(0, pruneIdx);
      const liveCps = times.length;
      setCps(liveCps);

      comboRef.current += 1;
      const liveCombo = comboRef.current;
      setCombo(liveCombo);
      if (comboResetTimerRef.current !== null) window.clearTimeout(comboResetTimerRef.current);
      comboResetTimerRef.current = window.setTimeout(() => {
        comboRef.current = 0;
        setCombo(0);
      }, 1800);

      const cur = saveRef.current;
      const prevStats = cur.stats;
      const nextTotal = prevStats.totalClicks + 1;
      const isMilestone = (BONGO_CLICK_MILESTONES as readonly number[]).includes(nextTotal);
      const milestonesReached =
        isMilestone && !prevStats.milestonesReached.includes(nextTotal)
          ? [...prevStats.milestonesReached, nextTotal].sort((a, b) => a - b)
          : prevStats.milestonesReached;

      const nextStats = {
        totalClicks: nextTotal,
        bestCps: Math.max(prevStats.bestCps, Number(liveCps.toFixed(1))),
        bestCombo: Math.max(prevStats.bestCombo, liveCombo),
        shoutsHeard: prevStats.shoutsHeard + (triggeredShout ? 1 : 0),
        milestonesReached,
      };

      const newlyUnlocked = getNewlyUnlockedCosmetics(prevStats, nextStats, unlockedBossCount);
      commitSave({ ...cur, stats: nextStats });

      if (newlyUnlocked.length > 0) {
        const first = newlyUnlocked[0]!;
        showToast(
          newlyUnlocked.length === 1
            ? `Unlocked: ${first.name}`
            : `Unlocked ${newlyUnlocked.length} items: ${first.name}+`,
        );
      } else if (isMilestone) {
        showToast(`${nextTotal.toLocaleString()} Clicks Milestone!`);
      }

      return isMilestone;
    },
    [commitSave, showToast, unlockedBossCount],
  );

  const resetStats = useCallback(() => {
    const cur = saveRef.current;
    comboRef.current = 0;
    clickTimesRef.current = [];
    setCps(0);
    setCombo(0);
    commitSave({
      ...cur,
      stats: {
        totalClicks: 0,
        bestCps: 0,
        bestCombo: 0,
        shoutsHeard: 0,
        milestonesReached: [],
      },
    });
    showToast('Click counter reset');
  }, [commitSave, showToast]);

  return {
    save,
    cps,
    combo,
    milestoneToast,
    updateSettings,
    registerClick,
    resetStats,
  };
}

interface BongoBossShellProps {
  reducedFlashing?: boolean;
  initialWardrobeOpen?: boolean;
  onExit: () => void;
}

export function BongoBossShell({
  reducedFlashing = false,
  initialWardrobeOpen = false,
  onExit,
}: BongoBossShellProps) {
  const [compendium] = useState<BossCompendiumState>(() => loadBossCompendium());
  const [wardrobeOpen, setWardrobeOpen] = useState(initialWardrobeOpen);
  const [triggerClickSeq, setTriggerClickSeq] = useState(0);

  const {
    save,
    cps,
    combo,
    milestoneToast,
    updateSettings,
    registerClick,
    resetStats,
  } = useBongoCompanionState(compendium, false);

  const isElectron =
    typeof window !== 'undefined' && Boolean(window.strikevectorDesktop?.isElectron);

  // Sync initialWardrobeOpen when main window is restored from tray requesting Wardrobe
  useEffect(() => {
    if (initialWardrobeOpen) setWardrobeOpen(true);
  }, [initialWardrobeOpen]);

  // Keyboard taps bounce the boss like Bongo Cat when Wardrobe is closed; Escape backs out
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (wardrobeOpen) {
          setWardrobeOpen(false);
        } else {
          onExit();
        }
        return;
      }
      if (wardrobeOpen || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return;
      if (target?.isContentEditable) return;
      setTriggerClickSeq((n) => n + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExit, wardrobeOpen]);

  const handleMinimizeToTray = useCallback(() => {
    const bridge = window.strikevectorDesktop;
    if (bridge?.isElectron && bridge.openBongoPet) {
      void bridge.openBongoPet({
        opacity: save.settings.opacity,
        alwaysOnTop: save.settings.alwaysOnTop,
        scale: save.settings.scale,
      });
    }
  }, [save.settings.alwaysOnTop, save.settings.opacity, save.settings.scale]);

  const backdropStyle = getBackdropStyle(save.settings.backdropId);
  const backdropLabel =
    BONGO_BACKDROPS.find((b) => b.id === save.settings.backdropId)?.label ?? 'Clean Dark';
  const nextMilestone = getNextClickMilestone(save.stats.totalClicks);
  const isLightBackdrop = save.settings.backdropId === 'daylight_desk';

  return (
    <div
      data-sv-menu-overlay="true"
      className={`fixed inset-0 z-40 flex flex-col overflow-hidden select-none transition-colors duration-300 ${backdropStyle}`}
    >
      {/* Top companion toolbar */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-700/60 bg-slate-950/75 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-900/85 hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Main Menu</span>
          </button>
          <div className="hidden sm:block min-w-0">
            <h1 className="text-sm font-black tracking-wide text-white uppercase leading-tight">
              Bongo Boss
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Click, tap any key, or right-click boss · {backdropLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-900/80 px-2.5 py-1.5 text-[11px] text-slate-300">
            <span>Next goal</span>
            <span className="font-mono-num font-bold text-amber-300">
              {nextMilestone.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => updateSettings({ muted: !save.settings.muted })}
            className="flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-900/85 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
            title={save.settings.muted ? 'Unmute Click Audio' : 'Mute Click Audio'}
          >
            {save.settings.muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-300" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
            )}
            <span className="hidden sm:inline">{save.settings.muted ? 'Muted' : 'SFX On'}</span>
          </button>

          <button
            type="button"
            onClick={() => setWardrobeOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Wardrobe</span>
          </button>

          {isElectron && (
            <button
              type="button"
              onClick={handleMinimizeToTray}
              className="flex items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-500/20 hover:bg-sky-500/30 px-3 py-1.5 text-xs font-bold text-sky-100 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Minimize to Tray</span>
            </button>
          )}
        </div>
      </header>

      {/* Main interactive desktop companion stage */}
      <main className="relative flex-1 overflow-hidden">
        <BongoBossPet
          settings={save.settings}
          stats={save.stats}
          cps={cps}
          combo={combo}
          reducedFlashing={reducedFlashing}
          electronOverlay={false}
          milestoneToast={milestoneToast}
          onRegisterClick={registerClick}
          onUpdateSettings={updateSettings}
          onOpenWardrobe={() => setWardrobeOpen(true)}
          onRestoreMainWindow={onExit}
          onResetPosition={() => updateSettings({ posX: null, posY: null })}
          triggerClickSeq={triggerClickSeq}
        />

        {/* Subtle bottom helper line */}
        <div
          className={`pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-10 text-center text-[11px] font-medium px-3 py-1 rounded-full ${
            isLightBackdrop
              ? 'bg-white/75 text-slate-700 border border-slate-300'
              : 'bg-slate-950/70 text-slate-300 border border-slate-700/60'
          }`}
        >
          {isElectron
            ? 'Drag to place · Right-click boss for menu · Minimize to Tray for transparent desktop pet'
            : 'Drag to place · Right-click boss for centered menu · Press any key to drum'}
        </div>
      </main>

      <BongoBossWardrobeModal
        open={wardrobeOpen}
        compendium={compendium}
        settings={save.settings}
        stats={save.stats}
        reducedFlashing={reducedFlashing}
        onClose={() => setWardrobeOpen(false)}
        onUpdateSettings={updateSettings}
        onResetStats={resetStats}
        onMinimizeToTray={isElectron ? handleMinimizeToTray : undefined}
      />
    </div>
  );
}

/**
 * Standalone transparent Electron desktop pet window rendered when loaded with `?bongoPet=1`.
 * Keeps root/html/body backgrounds fully transparent so the boss floats directly on the OS desktop.
 */
export function BongoBossDesktopOverlay() {
  const [compendium] = useState<BossCompendiumState>(() => loadBossCompendium());

  const {
    save,
    cps,
    combo,
    milestoneToast,
    updateSettings,
    registerClick,
  } = useBongoCompanionState(compendium, true);

  // Force true transparency on document roots so Electron transparent window shows desktop cleanly
  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const rootEl = document.getElementById('root');
    const prevHtmlBg = htmlEl.style.background;
    const prevBodyBg = bodyEl.style.background;
    const prevRootBg = rootEl?.style.background ?? '';
    const prevBodyOverflow = bodyEl.style.overflow;

    htmlEl.style.background = 'transparent';
    bodyEl.style.background = 'transparent';
    bodyEl.style.overflow = 'hidden';
    if (rootEl) rootEl.style.background = 'transparent';

    return () => {
      htmlEl.style.background = prevHtmlBg;
      bodyEl.style.background = prevBodyBg;
      bodyEl.style.overflow = prevBodyOverflow;
      if (rootEl) rootEl.style.background = prevRootBg;
    };
  }, []);

  // Listen to settings updates pushed from Electron main/tray
  useEffect(() => {
    const unsub = window.strikevectorDesktop?.onBongoSettingsUpdated?.((patch) => {
      updateSettings(patch as Partial<BongoBossSettings>);
    });
    return () => {
      unsub?.();
    };
  }, [updateSettings]);

  const handleRestoreMain = useCallback(() => {
    void window.strikevectorDesktop?.restoreMainFromBongo?.(false);
  }, []);

  const handleOpenWardrobe = useCallback(() => {
    void window.strikevectorDesktop?.restoreMainFromBongo?.(true);
  }, []);

  const handleResetPosition = useCallback(() => {
    void window.strikevectorDesktop?.resetBongoPetPosition?.();
  }, []);

  const handleClosePet = useCallback(() => {
    void window.strikevectorDesktop?.closeBongoPet?.();
  }, []);

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-transparent overflow-hidden select-none">
      <BongoBossPet
        settings={save.settings}
        stats={save.stats}
        cps={cps}
        combo={combo}
        electronOverlay
        milestoneToast={milestoneToast}
        onRegisterClick={registerClick}
        onUpdateSettings={updateSettings}
        onOpenWardrobe={handleOpenWardrobe}
        onRestoreMainWindow={handleRestoreMain}
        onResetPosition={handleResetPosition}
        onClosePet={handleClosePet}
      />
    </div>
  );
}
