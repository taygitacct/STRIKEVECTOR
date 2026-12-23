import {
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Layers,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOSS_CATALOG, type BossCatalogEntry } from '../game/bossCatalog';
import {
  GALLERY_POSES,
  computePoseFrameState,
  mapGalleryPoseTo3DClip,
  type GalleryPoseId,
} from '../game/bossGalleryHelpers';
import { getBossPortraitPainting } from '../game/bossPortraits';
import {
  OVA_CREATOR_GIRLS,
  OVA_EDITIONS,
  OVA_EDITION_BY_ID,
  OVA_VHS_LABELS,
  OVA_VHS_ORDER,
  OVA_VIEW_MODE_LABELS,
  OVA_VIEW_MODE_ORDER,
  getOvaCatalogSlot,
  loadOvaSave,
  makeOvaSlotKey,
  resolveOvaViewMode,
  saveOvaSave,
  toggleOvaFavorite,
  type OvaCategoryFilter,
  type OvaCreatorProfile,
  type OvaEditionDef,
  type OvaEditionId,
  type OvaSaveState,
  type OvaVhsIntensity,
  type OvaViewMode,
} from '../game/ovaShowcaseData';
import {
  drawBespokeBossSprite,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';
import {
  drawBespokeHeroSprite,
  hasBespokeHeroSprite,
} from '../game/vectormonHeroSprites';
import { THEMED_UNIVERSES } from '../game/themedUniverses';
import {
  buildBossRigAppearance,
  createSettledRig,
  drawRigToCanvas,
} from '../rendering/canvas2dRigAdapter';
import { matchFinale3DBossId } from '../rendering/finale3DBossManifest';
import { ModeShellHeader } from './ModeShellHeader';
import { OvaPlaceholderPlate } from './OvaPlaceholderPlate';
import type { AudioVolumesPatch } from './VolumeControlButton';

const LazyFinale3DBossViewer = lazy(() =>
  import('../rendering/Finale3DBossViewer').then((m) => ({ default: m.Finale3DBossViewer })),
);

export interface OvaShowcaseShellProps {
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onExitToMenu: () => void;
}

interface LiveModelCanvasProps {
  entry: BossCatalogEntry;
  edition: OvaEditionDef;
  mode: 'sprite' | 'rig';
  pose: GalleryPoseId;
  shiny: boolean;
  backView: boolean;
  showBackdrop: boolean;
  reducedMotion: boolean;
}

function LiveModelCanvas({
  entry,
  edition,
  mode,
  pose,
  shiny,
  backView,
  showBackdrop,
  reducedMotion,
}: LiveModelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseRef = useRef<GalleryPoseId>(pose);
  const poseElapsedRef = useRef(0);
  const hasBossSprite = hasBespokeBossSprite(entry.id);
  const hasHeroSprite = hasBespokeHeroSprite(entry.id);
  const hasSprite = hasBossSprite || hasHeroSprite;

  useEffect(() => {
    if (poseRef.current !== pose) {
      poseRef.current = pose;
      poseElapsedRef.current = 0;
    }
  }, [pose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 360;
    const H = 480;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const rigScale = 2.8;
    const appearance = buildBossRigAppearance(entry, rigScale, false);
    const feetX = W * 0.5;
    const feetY = 394;
    const rig = createSettledRig(feetX, feetY, 1, appearance, 'idle', 0);

    const draw = (timeSec: number, poseTimeSec: number, dt: number) => {
      const frame = computePoseFrameState(poseRef.current, poseTimeSec);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (showBackdrop) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, edition.backdropTopHex);
        bg.addColorStop(1, edition.backdropBottomHex);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle anime cel diagonal glow strip
        ctx.save();
        ctx.fillStyle = `${edition.accentHex}20`;
        ctx.beginPath();
        ctx.moveTo(0, 120);
        ctx.lineTo(W, 44);
        ctx.lineTo(W, 190);
        ctx.lineTo(0, 268);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#0d111a';
        ctx.fillRect(0, 0, W, H);
      }

      // Clean ground oval shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(feetX, mode === 'sprite' ? 378 : feetY + 8, 66, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (mode === 'sprite' && hasSprite) {
        if (hasBossSprite) {
          drawBespokeBossSprite(ctx, {
            bossId: entry.id,
            x: feetX,
            y: 372,
            facing: 1,
            scale: 1,
            rawSpriteScale: 4.35,
            time: timeSec,
            isBack: backView,
            shiny,
            isPaperCutout: false,
            staticPose: reducedMotion,
          });
        } else {
          drawBespokeHeroSprite(ctx, {
            heroId: entry.id,
            x: feetX,
            y: 372,
            scale: 4.35,
            time: timeSec,
            isBack: backView,
            shiny,
            accentHex: entry.accentHex,
            staticPose: reducedMotion,
          });
        }
      } else {
        drawRigToCanvas(ctx, {
          rig,
          x: feetX,
          y: feetY,
          facing: 1,
          action: frame.action,
          actionProgress: frame.actionProgress,
          runPhase: frame.runPhase,
          vy: 0,
          time: timeSec,
          dt,
          appearance,
          isWindup: frame.isWindup,
          glowAlpha: reducedMotion ? 0.16 : Math.max(0.12, Math.min(0.75, 0.34 + frame.glowBoost)),
          preferRig: true,
        });
      }

      // Crisp inner cel keyline
      ctx.strokeStyle = `${edition.accentHex}55`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10.5, 10.5, W - 21, H - 21);
      ctx.restore();
    };

    draw(0, poseElapsedRef.current, 0.016);
    if (reducedMotion) return;

    let raf = 0;
    let elapsed = 0;
    let lastMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;
      poseElapsedRef.current += dt;
      draw(elapsed, poseElapsedRef.current, dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [entry, edition, mode, shiny, backView, showBackdrop, hasSprite, hasBossSprite, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full rounded-lg border border-slate-700/70"
      aria-label={`${entry.name} live ${mode} preview`}
    />
  );
}

/**
 * Unlockable late-90s / early-00s anime OVA Lookbook & Showcase Gallery.
 * Accessible from Quick Launch only after every non-secret catalog boss is defeated.
 */
export function OvaShowcaseShell({
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  onToggleMute,
  onChangeVolumes,
  onExitToMenu,
}: OvaShowcaseShellProps) {
  const [saveState, setSaveState] = useState<OvaSaveState>(() => loadOvaSave());
  const [filter, setFilter] = useState<OvaCategoryFilter>('all');
  const [pose, setPose] = useState<GalleryPoseId>('idle');
  const [shiny, setShiny] = useState(false);
  const [backView, setBackView] = useState(false);
  const [showOilBonus, setShowOilBonus] = useState(false);
  const [slideshowPlaying, setSlideshowPlaying] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<1 | 1.5 | 2>(1);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);

  const filmstripRef = useRef<HTMLDivElement | null>(null);
  const padLatchRef = useRef<Record<number, boolean>>({});

  const reducedMotion = Boolean(reducedFlashing || osReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setOsReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'title';
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.dataset.state = 'title';
      }
    };
  }, []);

  const persistSave = useCallback((updater: (prev: OvaSaveState) => OvaSaveState) => {
    setSaveState((prev) => {
      const next = updater(prev);
      saveOvaSave(next);
      return next;
    });
  }, []);

  const bossEntryMap = useMemo(() => {
    const map = new Map<string, BossCatalogEntry>();
    for (const entry of BOSS_CATALOG) {
      map.set(entry.id, entry);
    }
    return map;
  }, []);

  const heroEntryMap = useMemo(() => {
    const map = new Map<string, BossCatalogEntry>();
    for (const def of Object.values(THEMED_UNIVERSES)) {
      for (const hero of def.heroes) {
        map.set(hero.id, {
          id: hero.id,
          name: hero.name,
          subtitle: hero.seriesTag,
          sourceLabel: def.name,
          kind: 'themed',
          themedUniverseId: def.id,
          accentHex: hero.accentHex,
          primaryColor: hero.primaryColor,
          glowColor: hero.accentColor,
          modes: [def.id],
          universeSpec: hero,
        });
      }
    }
    return map;
  }, []);

  const filteredGirls = useMemo<readonly OvaCreatorProfile[]>(() => {
    if (filter === 'vtuber') return OVA_CREATOR_GIRLS.filter((g) => g.category === 'vtuber');
    if (filter === 'streamer') return OVA_CREATOR_GIRLS.filter((g) => g.category === 'streamer');
    if (filter === 'anime') return OVA_CREATOR_GIRLS.filter((g) => g.category === 'anime');
    if (filter === 'favorites') {
      const favCharIds = new Set(saveState.favorites.map((k) => k.split(':')[0] ?? ''));
      const matched = OVA_CREATOR_GIRLS.filter((g) => favCharIds.has(g.id));
      return matched;
    }
    return OVA_CREATOR_GIRLS;
  }, [filter, saveState.favorites]);

  const activeCreator = useMemo(() => {
    const inFiltered = filteredGirls.find((g) => g.id === saveState.lastCharacterId);
    return inFiltered ?? filteredGirls[0] ?? OVA_CREATOR_GIRLS[0]!;
  }, [filteredGirls, saveState.lastCharacterId]);

  const activeEdition = OVA_EDITION_BY_ID[saveState.lastEditionId] ?? OVA_EDITIONS[0]!;
  const activeBossEntry =
    activeCreator.source === 'hero'
      ? heroEntryMap.get(activeCreator.id) ?? null
      : bossEntryMap.get(activeCreator.id) ?? null;
  const active3DBossId =
    activeBossEntry && activeCreator.source !== 'hero'
      ? matchFinale3DBossId(activeBossEntry.id, activeBossEntry.name)
      : null;
  const activeHasBespokeSprite =
    hasBespokeBossSprite(activeCreator.id) || hasBespokeHeroSprite(activeCreator.id);
  const activeOilPainting = getBossPortraitPainting(activeCreator.id);
  const activeSlot = getOvaCatalogSlot(activeCreator.id, activeEdition.id);
  const activeSlotKey = makeOvaSlotKey(activeCreator.id, activeEdition.id);
  const isFavorited = saveState.favorites.includes(activeSlotKey);

  const effectiveViewMode: OvaViewMode = resolveOvaViewMode(saveState.preferredViewMode, {
    has3DModel: Boolean(active3DBossId),
  });

  const effectiveVhs: OvaVhsIntensity = reducedMotion ? 'off' : saveState.vhsIntensity;

  const selectCreator = useCallback(
    (charId: string) => {
      setShowOilBonus(false);
      setTransitionKey((k) => k + 1);
      persistSave((prev) => ({ ...prev, lastCharacterId: charId }));
    },
    [persistSave],
  );

  const selectEdition = useCallback(
    (editionId: OvaEditionId) => {
      setShowOilBonus(false);
      setTransitionKey((k) => k + 1);
      persistSave((prev) => ({ ...prev, lastEditionId: editionId }));
    },
    [persistSave],
  );

  const stepCreator = useCallback(
    (delta: -1 | 1) => {
      const list = filteredGirls.length > 0 ? filteredGirls : OVA_CREATOR_GIRLS;
      const idx = Math.max(
        0,
        list.findIndex((g) => g.id === activeCreator.id),
      );
      const next = list[(idx + delta + list.length) % list.length];
      if (next) selectCreator(next.id);
    },
    [filteredGirls, activeCreator.id, selectCreator],
  );

  const stepEdition = useCallback(
    (delta: -1 | 1) => {
      const idx = Math.max(
        0,
        OVA_EDITIONS.findIndex((e) => e.id === activeEdition.id),
      );
      const next = OVA_EDITIONS[(idx + delta + OVA_EDITIONS.length) % OVA_EDITIONS.length];
      if (next) selectEdition(next.id);
    },
    [activeEdition.id, selectEdition],
  );

  const setViewMode = useCallback(
    (mode: OvaViewMode) => {
      if (mode === '3d' && !active3DBossId) return;
      setShowOilBonus(false);
      persistSave((prev) => ({ ...prev, preferredViewMode: mode }));
    },
    [active3DBossId, persistSave],
  );

  const cycleViewMode = useCallback(
    (delta: -1 | 1) => {
      const avail = OVA_VIEW_MODE_ORDER.filter((m) => (m === '3d' ? Boolean(active3DBossId) : true));
      const idx = Math.max(0, avail.indexOf(effectiveViewMode));
      const next = avail[(idx + delta + avail.length) % avail.length];
      if (next) setViewMode(next);
    },
    [active3DBossId, effectiveViewMode, setViewMode],
  );

  const handleToggleFavorite = useCallback(() => {
    persistSave((prev) => toggleOvaFavorite(prev, activeSlotKey));
  }, [activeSlotKey, persistSave]);

  const handleCycleVhs = useCallback(() => {
    persistSave((prev) => {
      const idx = OVA_VHS_ORDER.indexOf(prev.vhsIntensity);
      const next = OVA_VHS_ORDER[(idx + 1) % OVA_VHS_ORDER.length] ?? 'subtle';
      return { ...prev, vhsIntensity: next };
    });
  }, [persistSave]);

  // Keep selected filmstrip thumbnail scrolled into view
  useEffect(() => {
    const strip = filmstripRef.current;
    if (!strip) return;
    const activeBtn = strip.querySelector<HTMLElement>(`[data-ova-char="${activeCreator.id}"]`);
    activeBtn?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [activeCreator.id, reducedMotion]);

  // Calm edition auto-cycle slideshow (pauses automatically on tab blur)
  useEffect(() => {
    if (!slideshowPlaying) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      stepEdition(1);
    }, 5000);
    const onBlur = () => setSlideshowPlaying(false);
    window.addEventListener('blur', onBlur);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('blur', onBlur);
    };
  }, [slideshowPlaying, stepEdition]);

  // Keyboard shortcuts with clean Escape peeling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (inspectOpen) {
          setInspectOpen(false);
          setZoomLevel(1);
        } else {
          onExitToMenu();
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideshowPlaying(false);
        stepCreator(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideshowPlaying(false);
        stepCreator(-1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlideshowPlaying(false);
        stepEdition(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlideshowPlaying(false);
        stepEdition(-1);
      } else if (e.key === '1') {
        setViewMode('card');
      } else if (e.key === '2') {
        setViewMode('sprite');
      } else if (e.key === '3') {
        setViewMode('rig');
      } else if (e.key === '4') {
        setViewMode('3d');
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleFavorite();
      } else if (e.key === 'z' || e.key === 'Z') {
        setInspectOpen((prev) => {
          if (prev) setZoomLevel(1);
          return !prev;
        });
      } else if (e.key === ' ') {
        e.preventDefault();
        setSlideshowPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectOpen, onExitToMenu, stepCreator, stepEdition, setViewMode, handleToggleFavorite]);

  // Gamepad polling (D-pad girls/editions, LB/RB editions, LT/RT view mode, A inspect, B peel/exit)
  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const pads = typeof navigator !== 'undefined' ? navigator.getGamepads?.() : null;
      const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (pad) {
        const check = (idx: number, pressed: boolean, fn: () => void) => {
          const prev = Boolean(padLatchRef.current[idx]);
          padLatchRef.current[idx] = pressed;
          if (pressed && !prev) fn();
        };
        check(14, Boolean(pad.buttons[14]?.pressed), () => stepCreator(-1));
        check(15, Boolean(pad.buttons[15]?.pressed), () => stepCreator(1));
        check(12, Boolean(pad.buttons[12]?.pressed), () => stepEdition(-1));
        check(13, Boolean(pad.buttons[13]?.pressed), () => stepEdition(1));
        check(4, Boolean(pad.buttons[4]?.pressed), () => stepEdition(-1));
        check(5, Boolean(pad.buttons[5]?.pressed), () => stepEdition(1));
        check(6, Boolean(pad.buttons[6]?.pressed), () => cycleViewMode(-1));
        check(7, Boolean(pad.buttons[7]?.pressed), () => cycleViewMode(1));
        check(0, Boolean(pad.buttons[0]?.pressed), () => setInspectOpen(true));
        check(1, Boolean(pad.buttons[1]?.pressed), () => {
          if (inspectOpen) {
            setInspectOpen(false);
            setZoomLevel(1);
          } else {
            onExitToMenu();
          }
        });
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [stepCreator, stepEdition, cycleViewMode, inspectOpen, onExitToMenu]);

  const vhsScanlineOpacity =
    effectiveVhs === 'strong' ? 0.16 : effectiveVhs === 'subtle' ? 0.08 : 0;

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-[95] flex h-screen w-screen flex-col overflow-hidden bg-[#0b0d14] text-stone-100 select-none"
    >
      {/* Shared Switch-glass 48px Header */}
      <ModeShellHeader
        modeTitle="OVA Special Lookbook"
        phaseLabel={`${activeCreator.indexLabel} / ${String(OVA_CREATOR_GIRLS.length).padStart(2, '0')} · Plate ${activeEdition.plateNumber} / 07`}
        exitLabel="Menu"
        paused={false}
        canPause={false}
        onExit={onExitToMenu}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="ova_showcase"
        accentHex={activeEdition.accentHex}
      />

      {/* Main 70 / 30 Asymmetric Lookbook Stage */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_368px] overflow-hidden">
        {/* Ambient backdrop tint tied to active creator & edition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(ellipse 68% 62% at 36% 46%, ${activeEdition.accentHex}18 0%, ${activeCreator.accentHex}0e 42%, transparent 78%)`,
          }}
        />

        {/* Optional subtle late-90s VHS / CRT film overlay */}
        {effectiveVhs !== 'off' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              backgroundImage: `repeating-linear-gradient(0deg, rgba(255,255,255,${vhsScanlineOpacity}) 0px, rgba(255,255,255,${vhsScanlineOpacity}) 1px, transparent 1px, transparent 4px)`,
              boxShadow:
                effectiveVhs === 'strong'
                  ? 'inset 0 0 110px rgba(0,0,0,0.68)'
                  : 'inset 0 0 70px rgba(0,0,0,0.45)',
            }}
          />
        )}

        {/* Left 70%: Primary Framed Showcase Viewer */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-4 py-4 sm:px-8 sm:py-5">
          {/* Quick Prev / Next chevrons flanking the plate */}
          <button
            type="button"
            onClick={() => {
              setSlideshowPlaying(false);
              stepCreator(-1);
            }}
            aria-label="Previous creator"
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full border border-slate-700/70 bg-[#141824]/90 text-slate-200 transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSlideshowPlaying(false);
              stepCreator(1);
            }}
            aria-label="Next creator"
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full border border-slate-700/70 bg-[#141824]/90 text-slate-200 transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Dominant 3:4 Portrait / Live Model Stage */}
          <div
            key={`${transitionKey}-${effectiveViewMode}`}
            className="relative aspect-[3/4] h-full max-h-[min(640px,calc(100vh-248px))] w-auto max-w-full transition-opacity duration-200"
          >
            {effectiveViewMode === 'card' && (
              <OvaPlaceholderPlate
                creator={activeCreator}
                edition={activeEdition}
                oilSrc={showOilBonus && activeOilPainting ? activeOilPainting.src : null}
                className="h-full w-full shadow-2xl shadow-black/50"
              />
            )}

            {(effectiveViewMode === 'sprite' || effectiveViewMode === 'rig') && activeBossEntry && (
              <LiveModelCanvas
                entry={activeBossEntry}
                edition={activeEdition}
                mode={effectiveViewMode}
                pose={pose}
                shiny={shiny}
                backView={backView}
                showBackdrop={saveState.showEditionBackdropBehindModels}
                reducedMotion={reducedMotion}
              />
            )}

            {effectiveViewMode === '3d' && active3DBossId && (
              <div className="h-full w-full overflow-hidden rounded-lg border border-slate-700/70 bg-[#0d111a]">
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-xs text-slate-300">
                      Loading 3D showcase…
                    </div>
                  }
                >
                  <LazyFinale3DBossViewer
                    bossId={active3DBossId}
                    bossName={activeCreator.displayName}
                    compact
                    externalClip={mapGalleryPoseTo3DClip(pose)}
                  />
                </Suspense>
              </div>
            )}
          </div>

          {/* Quiet context controls beneath stage when inspecting live models */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            {effectiveViewMode === 'card' && activeOilPainting && (
              <button
                type="button"
                onClick={() => setShowOilBonus((v) => !v)}
                className={`whitespace-nowrap shrink-0 rounded-md border px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                  showOilBonus
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#141824] text-slate-300 hover:text-white'
                }`}
              >
                {showOilBonus ? 'Viewing Classic Oil' : 'Compare Classic Oil'}
              </button>
            )}

            {effectiveViewMode === 'sprite' && (
              <>
                {activeHasBespokeSprite ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShiny((s) => !s)}
                      className={`whitespace-nowrap shrink-0 rounded-md border px-3 py-1.5 transition-colors ${
                        shiny
                          ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                          : 'border-slate-700/80 bg-[#141824] text-slate-300 hover:text-white'
                      }`}
                    >
                      {shiny ? 'Shiny Palette' : 'Normal Palette'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackView((b) => !b)}
                      className={`whitespace-nowrap shrink-0 rounded-md border px-3 py-1.5 transition-colors ${
                        backView
                          ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
                          : 'border-slate-700/80 bg-[#141824] text-slate-300 hover:text-white'
                      }`}
                    >
                      {backView ? 'Back View' : 'Front View'}
                    </button>
                  </>
                ) : (
                  <span className="text-slate-400">
                    Bespoke sprite pending · showing procedural rig fallback
                  </span>
                )}
              </>
            )}

            {(effectiveViewMode === 'rig' || effectiveViewMode === '3d') && (
              <div className="flex flex-wrap items-center justify-center gap-1 rounded-lg bg-[#141824] p-1 border border-slate-800">
                {GALLERY_POSES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPose(p.id)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs transition-colors ${
                      pose === p.id
                        ? 'bg-slate-100 text-slate-900 font-medium'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 30%: Editorial Accession & Wardrobe Rail */}
        <aside className="relative z-10 flex min-h-0 flex-col gap-5 overflow-y-auto border-t lg:border-t-0 lg:border-l border-slate-800/80 bg-[#111520] px-5 py-5">
          {/* Header Block (Zero-pill unboxed metadata) */}
          <div className="border-b border-slate-800/80 pb-4">
            <div className="text-[11px] font-mono tabular-nums tracking-wide text-slate-400">
              <span>No. {activeCreator.indexLabel}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{activeCreator.platformTag}</span>
            </div>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-stone-100 [text-wrap:balance]">
              {activeCreator.displayName}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {activeCreator.ovaTagline}
            </p>
          </div>

          {/* Interactive View Mode Toggle (Card / Sprite / Rig / 3D) */}
          <div>
            <div className="mb-2 text-xs font-medium text-slate-400">View Representation</div>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#0b0d14] p-1 border border-slate-800/90">
              {OVA_VIEW_MODE_ORDER.map((modeId) => {
                const disabled = modeId === '3d' && !active3DBossId;
                const active = effectiveViewMode === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    disabled={disabled}
                    title={disabled ? 'No 3D model yet' : `View as ${OVA_VIEW_MODE_LABELS[modeId]}`}
                    onClick={() => setViewMode(modeId)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                      active
                        ? 'text-slate-950'
                        : disabled
                          ? 'cursor-not-allowed text-slate-600'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                    style={active ? { backgroundColor: activeEdition.accentHex } : undefined}
                  >
                    {OVA_VIEW_MODE_LABELS[modeId]}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              <span>{activeHasBespokeSprite ? 'Bespoke Sprite' : 'Rig Fallback'}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{active3DBossId ? '3D Model Ready' : '3D Unavailable'}</span>
              {activeOilPainting && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Oil Plate Included</span>
                </>
              )}
            </div>
          </div>

          {/* 7-Edition Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-400">OVA Editions</span>
              <span className="font-mono tabular-nums text-slate-500">
                {activeEdition.plateNumber} / 07
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {OVA_EDITIONS.map((ed) => {
                const isActive = ed.id === activeEdition.id;
                const slotFav = saveState.favorites.includes(makeOvaSlotKey(activeCreator.id, ed.id));
                return (
                  <button
                    key={ed.id}
                    type="button"
                    onClick={() => {
                      setSlideshowPlaying(false);
                      selectEdition(ed.id);
                    }}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                      isActive
                        ? 'bg-slate-800/75 text-white'
                        : 'border-slate-800/90 bg-[#0b0d14]/70 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                    style={isActive ? { borderColor: ed.accentHex } : undefined}
                  >
                    <span className="truncate whitespace-nowrap">
                      <span className="mr-1.5 font-mono tabular-nums text-[10px] text-slate-500">
                        {ed.plateNumber}
                      </span>
                      {ed.shortLabel}
                    </span>
                    {slotFav && <Heart className="h-3 w-3 shrink-0 fill-rose-400 text-rose-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                isFavorited
                  ? 'border-rose-400/70 bg-rose-500/15 text-rose-200'
                  : 'border-slate-700/80 bg-[#0b0d14] text-slate-200 hover:border-slate-500'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-current' : ''}`} />
              <span>{isFavorited ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => setInspectOpen(true)}
              className="flex items-center justify-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0b0d14] px-2.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Inspect</span>
            </button>

            <button
              type="button"
              onClick={() => setSlideshowPlaying((p) => !p)}
              className={`flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                slideshowPlaying
                  ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
                  : 'border-slate-700/80 bg-[#0b0d14] text-slate-200 hover:border-slate-500'
              }`}
            >
              {slideshowPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{slideshowPlaying ? 'Pause' : 'Cycle'}</span>
            </button>
          </div>

          {/* Display Options */}
          <div className="flex flex-col gap-2 border-t border-slate-800/80 pt-4 text-xs">
            <button
              type="button"
              onClick={handleCycleVhs}
              className="flex items-center justify-between rounded-md border border-slate-800 bg-[#0b0d14]/70 px-3 py-2 text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Film className="h-3.5 w-3.5 text-slate-400" />
                <span>VHS Grain Overlay</span>
              </span>
              <span className="font-mono text-slate-200">
                {reducedMotion ? 'Off (Calm)' : OVA_VHS_LABELS[saveState.vhsIntensity]}
              </span>
            </button>

            {(effectiveViewMode === 'sprite' || effectiveViewMode === 'rig') && (
              <button
                type="button"
                onClick={() =>
                  persistSave((prev) => ({
                    ...prev,
                    showEditionBackdropBehindModels: !prev.showEditionBackdropBehindModels,
                  }))
                }
                className="flex items-center justify-between rounded-md border border-slate-800 bg-[#0b0d14]/70 px-3 py-2 text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-slate-400" />
                  <span>Edition Backdrop</span>
                </span>
                <span className="font-mono text-slate-200">
                  {saveState.showEditionBackdropBehindModels ? 'On' : 'Plain'}
                </span>
              </button>
            )}
          </div>

          {/* Liner Note & Drop-in Asset Path */}
          <div className="mt-auto border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-400">
            <div className="mb-1 flex items-center gap-1.5 font-medium text-stone-200">
              <Sparkles className="h-3.5 w-3.5 text-pink-300" />
              <span>{activeEdition.label}</span>
            </div>
            <p className="text-slate-300/90">{activeEdition.moodNote}</p>
            <p className="mt-2">{activeCreator.linerNote}</p>
            <div className="mt-3 font-mono text-[11px] text-slate-500 break-all">
              Slot: {activeSlot.dropInPath}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Contact-Sheet Filmstrip */}
      <footer className="relative z-10 flex shrink-0 flex-col gap-2 border-t border-slate-800/80 bg-[#0d111a] px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-[#0b0d14] p-1 border border-slate-800 shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'vtuber', label: 'VTubers' },
              { id: 'streamer', label: 'Streamers' },
              { id: 'anime', label: 'Anime' },
              { id: 'favorites', label: `Saved ${saveState.favorites.length}` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors tabular-nums ${
                filter === tab.id
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          ref={filmstripRef}
          className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5"
        >
          {filteredGirls.length === 0 ? (
            <div className="px-2 text-xs text-slate-400">
              No saved editions yet. Click Save on any plate to bookmark it here.
            </div>
          ) : (
            filteredGirls.map((girl) => {
              const selected = girl.id === activeCreator.id;
              return (
                <button
                  key={girl.id}
                  type="button"
                  data-ova-char={girl.id}
                  onClick={() => {
                    setSlideshowPlaying(false);
                    selectCreator(girl.id);
                  }}
                  className={`relative h-[68px] w-[51px] shrink-0 overflow-hidden rounded-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                    selected
                      ? 'ring-2 ring-offset-2 ring-offset-[#0d111a] scale-[1.03]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  style={
                    selected
                      ? ({ ['--tw-ring-color' as string]: activeEdition.accentHex } as React.CSSProperties)
                      : undefined
                  }
                >
                  <OvaPlaceholderPlate
                    creator={girl}
                    edition={activeEdition}
                    compact
                    className="h-full w-full border-0"
                  />
                </button>
              );
            })
          )}
        </div>
      </footer>

      {/* Distraction-Free Inspect / Zoom Lightbox */}
      {inspectOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Inspect portrait plate"
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/94 p-4 sm:p-8"
          onClick={() => {
            setInspectOpen(false);
            setZoomLevel(1);
          }}
        >
          <div
            className="absolute right-4 top-4 z-10 flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomLevel((z) => (z === 1 ? 1.5 : z === 1.5 ? 2 : 1))}
              className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#141824] px-3 py-2 text-xs text-slate-200 hover:border-slate-500"
            >
              {zoomLevel === 2 ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              <span className="font-mono tabular-nums">{zoomLevel}×</span>
            </button>
            <button
              type="button"
              aria-label="Close inspection"
              onClick={() => {
                setInspectOpen(false);
                setZoomLevel(1);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700 bg-[#141824] text-slate-200 hover:border-slate-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="max-h-full max-w-full overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="aspect-[3/4] h-[82vh] max-h-[820px] w-auto transition-transform duration-200 origin-center"
              style={{ transform: `scale(${zoomLevel})` }}
            >
              {effectiveViewMode === 'card' && (
                <OvaPlaceholderPlate
                  creator={activeCreator}
                  edition={activeEdition}
                  oilSrc={showOilBonus && activeOilPainting ? activeOilPainting.src : null}
                  className="h-full w-full"
                />
              )}
              {(effectiveViewMode === 'sprite' || effectiveViewMode === 'rig') && activeBossEntry && (
                <LiveModelCanvas
                  entry={activeBossEntry}
                  edition={activeEdition}
                  mode={effectiveViewMode}
                  pose={pose}
                  shiny={shiny}
                  backView={backView}
                  showBackdrop={saveState.showEditionBackdropBehindModels}
                  reducedMotion={reducedMotion}
                />
              )}
              {effectiveViewMode === '3d' && active3DBossId && (
                <div className="h-full w-full overflow-hidden rounded-lg border border-slate-700">
                  <Suspense fallback={null}>
                    <LazyFinale3DBossViewer
                      bossId={active3DBossId}
                      bossName={activeCreator.displayName}
                      compact
                      externalClip={mapGalleryPoseTo3DClip(pose)}
                    />
                  </Suspense>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
