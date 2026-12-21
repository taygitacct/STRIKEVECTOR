import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BONGO_BOSS_STORAGE_KEY,
  BONGO_CLICK_MILESTONES,
  buildBongoBossRoster,
  getNewlyUnlockedCosmetics,
  loadBongoBossSave,
  saveBongoBossSave,
  type BongoBossSaveState,
  type BongoBossSettings,
} from '../game/bongoBossLogic';
import { loadBossCompendium, type BossCompendiumState } from '../game/bossCatalog';
import { BongoBossPet } from './BongoBossPet';
import { BongoBossWardrobeModal } from './BongoBossWardrobeModal';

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
    (triggeredShout: boolean, count = 1): boolean => {
      const inc = Math.max(1, Math.floor(count));
      const now = performance.now();
      const times = clickTimesRef.current;
      const sampleCount = Math.min(inc, 40);
      for (let i = 0; i < sampleCount; i += 1) times.push(now);
      const cutoff = now - 1000;
      let pruneIdx = 0;
      while (pruneIdx < times.length && times[pruneIdx]! < cutoff) pruneIdx += 1;
      if (pruneIdx > 0) times.splice(0, pruneIdx);
      const liveCps = times.length;
      setCps(liveCps);

      comboRef.current += inc;
      const liveCombo = comboRef.current;
      setCombo(liveCombo);
      if (comboResetTimerRef.current !== null) window.clearTimeout(comboResetTimerRef.current);
      comboResetTimerRef.current = window.setTimeout(() => {
        comboRef.current = 0;
        setCombo(0);
      }, 1800);

      const cur = saveRef.current;
      const prevStats = cur.stats;
      const nextTotal = prevStats.totalClicks + inc;
      const crossedMilestones = (BONGO_CLICK_MILESTONES as readonly number[]).filter(
        (m) => m > prevStats.totalClicks && m <= nextTotal,
      );
      const isMilestone = crossedMilestones.length > 0;
      const highestCrossed = isMilestone
        ? crossedMilestones[crossedMilestones.length - 1]!
        : null;
      const mergedMilestones = isMilestone
        ? Array.from(new Set([...prevStats.milestonesReached, ...crossedMilestones])).sort(
            (a, b) => a - b,
          )
        : prevStats.milestonesReached;

      const nextStats = {
        totalClicks: nextTotal,
        bestCps: Math.max(prevStats.bestCps, Number(liveCps.toFixed(1))),
        bestCombo: Math.max(prevStats.bestCombo, liveCombo),
        shoutsHeard: prevStats.shoutsHeard + (triggeredShout ? 1 : 0),
        milestonesReached: mergedMilestones,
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
      } else if (highestCrossed !== null) {
        showToast(`${highestCrossed.toLocaleString()} Clicks Milestone!`);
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
  globalMasterVolume?: number;
  globalSfxVolume?: number;
  globalMuted?: boolean;
  onExit: () => void;
}

export function BongoBossShell({
  reducedFlashing = false,
  initialWardrobeOpen = false,
  globalMasterVolume = 1,
  globalSfxVolume = 1,
  globalMuted = false,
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

  // Global keyboard taps & outside-pet pointer clicks bounce the boss like Bongo Cat when Wardrobe is closed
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
    const onPointerDown = (e: PointerEvent) => {
      if (wardrobeOpen) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-bongo-pet-root="true"]')) return;
      if (target?.closest('[data-sv-menu-overlay="true"]')) return;
      setTriggerClickSeq((n) => n + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [onExit, wardrobeOpen]);

  const handleMinimizeToTray = useCallback(() => {
    const bridge = window.strikevectorDesktop;
    if (bridge?.isElectron && bridge.openBongoPet) {
      void bridge.openBongoPet({
        opacity: save.settings.opacity,
        alwaysOnTop: save.settings.alwaysOnTop,
        scale: save.settings.scale,
        posX: save.settings.posX,
        posY: save.settings.posY,
      });
    }
  }, [
    save.settings.alwaysOnTop,
    save.settings.opacity,
    save.settings.posX,
    save.settings.posY,
    save.settings.scale,
  ]);

  return (
    <div
      data-sv-menu-overlay={wardrobeOpen ? 'true' : undefined}
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none"
    >
      {/* Pure floating Bongo Boss companion — zero window frame, zero top bar, zero bottom pill */}
      <div className="pointer-events-auto">
        <BongoBossPet
          settings={save.settings}
          stats={save.stats}
          cps={cps}
          combo={combo}
          reducedFlashing={reducedFlashing}
          electronOverlay={false}
          milestoneToast={milestoneToast}
          globalMasterVolume={globalMasterVolume}
          globalSfxVolume={globalSfxVolume}
          globalMuted={globalMuted}
          onRegisterClick={registerClick}
          onUpdateSettings={updateSettings}
          onOpenWardrobe={() => setWardrobeOpen(true)}
          onRestoreMainWindow={onExit}
          onResetPosition={() => updateSettings({ posX: null, posY: null })}
          triggerClickSeq={triggerClickSeq}
        />
      </div>

      {wardrobeOpen && (
        <div className="pointer-events-auto">
          <BongoBossWardrobeModal
            open={wardrobeOpen}
            compendium={compendium}
            settings={save.settings}
            stats={save.stats}
            reducedFlashing={reducedFlashing}
            onClose={() => {
              setWardrobeOpen(false);
              if (initialWardrobeOpen && isElectron) {
                handleMinimizeToTray();
              }
            }}
            onUpdateSettings={updateSettings}
            onResetStats={resetStats}
            onMinimizeToTray={isElectron ? handleMinimizeToTray : undefined}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Standalone transparent Electron desktop pet window rendered when loaded with `?bongoPet=1`.
 * Keeps root/html/body backgrounds fully transparent so the boss floats directly on the OS desktop.
 */
export function BongoBossDesktopOverlay() {
  const [compendium] = useState<BossCompendiumState>(() => loadBossCompendium());
  const [triggerClickSeq, setTriggerClickSeq] = useState(0);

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

  // Tap any key while focused on the pet to slap bongos
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key === 'Escape') return;
      setTriggerClickSeq((n) => n + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // OS-wide global mouse click & keystroke watcher pushed from Electron main process
  useEffect(() => {
    const unsub = window.strikevectorDesktop?.onBongoGlobalInput?.(() => {
      setTriggerClickSeq((n) => n + 1);
    });
    return () => {
      unsub?.();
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
    void window.strikevectorDesktop?.restoreMainFromBongo?.('menu');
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
        triggerClickSeq={triggerClickSeq}
      />
    </div>
  );
}
