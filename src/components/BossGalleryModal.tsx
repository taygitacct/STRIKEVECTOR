import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Check,
  Columns2,
  Download,
  Frame,
  Play,
  Search,
  Skull,
  Sparkles,
  Square,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BossTrainingLab } from './BossTrainingLab';
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import { matchFinale3DBossId } from '../rendering/finale3DBossManifest';

const LazyFinale3DBossViewer = lazy(() =>
  import('../rendering/Finale3DBossViewer').then((m) => ({ default: m.Finale3DBossViewer })),
);
import {
  BOSS_CATALOG,
  getBossAvatarShoutLines,
  getUnlockedBossEntries,
  pickRandomBossShoutLine,
  type BossCatalogEntry,
  type BossCompendiumState,
  type BossShoutLine,
} from '../game/bossCatalog';
import {
  COMMISSIONED_PORTRAIT_COUNT,
  getBossAccessionNumber,
  getBossGalleryPrimaryMode,
  getBossPortraitPainting,
} from '../game/bossPortraits';
import { getBossThemeTrack } from '../game/musicTracks';
import {
  BOSS_PAGE_SIZE,
  GALLERY_POSES,
  computePoseFrameState,
  exportBossTradingCardPng,
  getGalleryComparePairs,
  getGalleryRepLabel,
  mapGalleryPoseTo3DClip,
  paginateItems,
  type GalleryPoseId,
  type GalleryRepresentationId,
} from '../game/bossGalleryHelpers';
import {
  buildBossRigAppearance,
  createSettledRig,
  drawRigToCanvas,
} from '../rendering/canvas2dRigAdapter';
import { BossGalleryPortrait } from './BossGalleryPortrait';
import { BossPaginationBar } from './BossPaginationBar';
import {
  BESPOKE_BOSS_SPRITE_COUNT,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';

import type { AudioVolumesPatch } from './VolumeControlButton';

interface BossGalleryModalProps {
  open: boolean;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  compendium: BossCompendiumState;
  playingBossId: string | null;
  nowPlayingTitle: string;
  onPlayBossTheme: (entry: BossCatalogEntry) => void;
  onStopBossTheme: () => void;
  onPlayShoutChime: (entry?: BossCatalogEntry) => void;
  onPlayTransformSfx?: (tier: number) => void;
  onLaunchRhythmDuel?: (bossId: string, bossName: string) => void;
  onLaunchBossPlay?: (bossId: string) => void;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onNextTrack?: () => void;
  onClose: () => void;
}

type GalleryFilterId =
  | 'all'
  | 'sprite'
  | '3d'
  | 'oil'
  | 'creator'
  | 'dark_souls'
  | 'south_park'
  | 'themed'
  | 'easter_egg';

export function BossGalleryModal({
  open,
  muted,
  compendium,
  playingBossId,
  nowPlayingTitle,
  onPlayBossTheme,
  onStopBossTheme,
  onPlayShoutChime,
  onPlayTransformSfx,
  onLaunchRhythmDuel,
  onLaunchBossPlay,
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  onNextTrack,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  onClose,
}: BossGalleryModalProps) {
  const [filter, setFilter] = useState<GalleryFilterId>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [inspectMode, setInspectMode] = useState<'asset' | 'sprite' | 'painting' | '3d' | 'compare'>('asset');
  const [inspectPose, setInspectPose] = useState<GalleryPoseId>('idle');
  const [spriteBack, setSpriteBack] = useState(false);
  const [spriteShiny, setSpriteShiny] = useState(false);
  const [comparePairId, setComparePairId] = useState<string>('');
  const [exportState, setExportState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [labOpen, setLabOpen] = useState(false);
  const [labBossId, setLabBossId] = useState<string | null>(null);
  const [hoveredBossId, setHoveredBossId] = useState<string | null>(null);
  const [activeQuotes, setActiveQuotes] = useState<Record<string, BossShoutLine>>({});
  const lastQuoteRef = useRef<Record<string, string>>({});
  const wallScrollRef = useRef<HTMLDivElement | null>(null);
  const exportMediaRef = useRef<HTMLCanvasElement | HTMLImageElement | null>(null);
  const exportTimerRef = useRef<number | null>(null);

  const handleExportMediaRef = useCallback((el: HTMLCanvasElement | HTMLImageElement | null) => {
    exportMediaRef.current = el;
  }, []);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  const unlockedEntries = useMemo(
    () => getUnlockedBossEntries(compendium),
    [compendium],
  );

  useEffect(() => {
    if (!open || labOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (inspectedId) {
          setInspectedId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, labOpen, inspectedId, onClose]);

  const counts = useMemo(() => {
    return {
      all: unlockedEntries.length,
      sprite: unlockedEntries.filter((e) => hasBespokeBossSprite(e.id)).length,
      threeD: unlockedEntries.filter((e) => matchFinale3DBossId(e.id, e.name) !== null).length,
      oil: unlockedEntries.filter((e) => getBossPortraitPainting(e.id) !== null).length,
      creator: unlockedEntries.filter((e) => e.kind === 'creator').length,
      dark_souls: unlockedEntries.filter((e) => e.kind === 'dark_souls').length,
      south_park: unlockedEntries.filter((e) => e.kind === 'south_park').length,
      themed: unlockedEntries.filter((e) => e.kind === 'themed').length,
      easter_egg: unlockedEntries.filter((e) => e.kind === 'easter_egg').length,
    };
  }, [unlockedEntries]);

  const totalDefeats = useMemo(
    () =>
      Object.values(compendium.defeated).reduce(
        (sum, rec) => sum + (rec?.kills ?? 0),
        0,
      ),
    [compendium],
  );

  const filteredEntries = useMemo(() => {
    const clean = query.trim().toLowerCase();
    const list = unlockedEntries.filter((entry) => {
      if (filter === 'sprite' && !hasBespokeBossSprite(entry.id)) return false;
      if (filter === '3d' && !matchFinale3DBossId(entry.id, entry.name)) return false;
      if (filter === 'oil' && !getBossPortraitPainting(entry.id)) return false;
      if (filter !== 'all' && filter !== 'sprite' && filter !== 'oil' && filter !== '3d' && entry.kind !== filter) {
        return false;
      }
      if (!clean) return true;
      return (
        entry.name.toLowerCase().includes(clean) ||
        entry.subtitle.toLowerCase().includes(clean) ||
        entry.sourceLabel.toLowerCase().includes(clean)
      );
    });
    // Place 3D showcase, bespoke sprites & commissioned oil paintings first so highlights greet the viewer
    return [...list].sort((a, b) => {
      const a3d = matchFinale3DBossId(a.id, a.name) ? 1 : 0;
      const b3d = matchFinale3DBossId(b.id, b.name) ? 1 : 0;
      if (filter === 'all' && a3d !== b3d) return b3d - a3d;
      const aOil = getBossPortraitPainting(a.id) ? 1 : 0;
      const bOil = getBossPortraitPainting(b.id) ? 1 : 0;
      if (aOil !== bOil) return bOil - aOil;
      const aSp = hasBespokeBossSprite(a.id) ? 1 : 0;
      const bSp = hasBespokeBossSprite(b.id) ? 1 : 0;
      if (aSp !== bSp) return bSp - aSp;
      const aKills = compendium.defeated[a.id]?.kills ?? 0;
      const bKills = compendium.defeated[b.id]?.kills ?? 0;
      if (aKills !== bKills) return bKills - aKills;
      return a.name.localeCompare(b.name);
    });
  }, [unlockedEntries, filter, query, compendium.defeated]);

  const paginatedEntries = useMemo(
    () => paginateItems(filteredEntries, page, BOSS_PAGE_SIZE),
    [filteredEntries, page],
  );

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    setHoveredBossId(null);
    wallScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const inspectedEntry = useMemo(
    () => unlockedEntries.find((e) => e.id === inspectedId) ?? null,
    [unlockedEntries, inspectedId],
  );

  const handleTriggerCatchphrase = (entry: BossCatalogEntry) => {
    const lastText = lastQuoteRef.current[entry.id];
    const picked = pickRandomBossShoutLine(entry.id, { lastText });
    if (!picked) return;
    lastQuoteRef.current[entry.id] = picked.text;
    setActiveQuotes((prev) => ({ ...prev, [entry.id]: picked }));
    onPlayShoutChime(entry);
  };

  if (!open) return null;

  const exhibitedBossCount = unlockedEntries.length - counts.easter_egg;
  const totalCatalogCount = BOSS_CATALOG.length;
  const playingEntry = playingBossId
    ? unlockedEntries.find((e) => e.id === playingBossId) ?? null
    : null;

  const inspectedPainting = inspectedEntry ? getBossPortraitPainting(inspectedEntry.id) : null;
  const inspectedHasSprite = inspectedEntry ? hasBespokeBossSprite(inspectedEntry.id) : false;
  const inspected3DBossId = inspectedEntry
    ? matchFinale3DBossId(inspectedEntry.id, inspectedEntry.name)
    : null;
  const comparePairs = getGalleryComparePairs(
    Boolean(inspectedPainting),
    Boolean(inspected3DBossId),
    inspectedHasSprite,
  );
  const activeComparePair =
    comparePairs.find((p) => p.id === comparePairId) ?? comparePairs[0] ?? null;
  const inspectedLines = inspectedEntry ? getBossAvatarShoutLines(inspectedEntry.id) : [];
  const inspectedPrimaryMode = inspectedEntry ? getBossGalleryPrimaryMode(inspectedEntry) : 'story';
  const inspectedTheme = inspectedEntry
    ? getBossThemeTrack(inspectedEntry.id, inspectedPrimaryMode, inspectedEntry.name)
    : null;
  const inspectedRecord = inspectedEntry ? compendium.defeated[inspectedEntry.id] : undefined;

  const renderFallbackBossRigCanvas = (entry: BossCatalogEntry, pose: GalleryPoseId) => {
    const c = document.createElement('canvas');
    c.width = 450;
    c.height = 600;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const isPaperCutout = Boolean(entry.southParkSpec);
    ctx.fillStyle = isPaperCutout ? '#1e293b' : '#0b0b11';
    ctx.fillRect(0, 0, c.width, c.height);
    const appearance = buildBossRigAppearance(entry, 3.6, false);
    const frame = computePoseFrameState(pose, 0.35);
    const rig = createSettledRig(c.width * 0.5, 492, 1, appearance, frame.action, 0.45);
    drawRigToCanvas(ctx, {
      rig,
      x: c.width * 0.5,
      y: 492,
      facing: 1,
      action: frame.action,
      actionProgress: frame.actionProgress,
      runPhase: frame.runPhase,
      vy: 0,
      time: 0.45,
      dt: 0.016,
      appearance,
      isWindup: frame.isWindup,
      glowAlpha: isPaperCutout ? 0 : Math.min(0.8, 0.34 + frame.glowBoost),
    });
    return c;
  };

  const handleExportCard = (entry: BossCatalogEntry) => {
    const activeQuote = activeQuotes[entry.id]?.text ?? inspectedLines[0]?.text ?? null;
    const killsLabel = inspectedRecord
      ? `${inspectedRecord.kills} ${inspectedRecord.kills === 1 ? 'Defeat' : 'Defeats'}`
      : 'Secret Unlock';
    const mediumLabel = entry.southParkSpec
      ? 'Paper Cutout'
      : inspectMode === 'sprite' && inspectedHasSprite
        ? spriteShiny
          ? 'Shiny Sprite'
          : 'Bespoke Sprite'
        : inspectMode === 'painting' && inspectedPainting
          ? 'Oil Painting'
          : inspectMode === '3d'
            ? '3D Showcase'
            : 'In-Game Rig';
    const poseLabel =
      inspectMode === 'painting'
        ? null
        : inspectMode === 'sprite'
          ? `${spriteBack ? 'Back' : 'Front'}${spriteShiny ? ' · Shiny' : ''}`
          : GALLERY_POSES.find((p) => p.id === inspectPose)?.label ?? 'Idle';
    const artworkSource =
      exportMediaRef.current ?? renderFallbackBossRigCanvas(entry, inspectPose);
    const ok = exportBossTradingCardPng({
      name: entry.name,
      subtitle: entry.subtitle,
      accessionNumber: getBossAccessionNumber(entry),
      sourceLabel: entry.sourceLabel,
      mediumLabel,
      accentHex: entry.accentHex || '#f5d08a',
      isPaperCutout: Boolean(entry.southParkSpec),
      killsLabel,
      themeTitle: inspectedTheme?.title ?? null,
      quote: activeQuote,
      poseLabel,
      artworkSource,
    });
    setExportState(ok ? 'saved' : 'error');
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
    }
    exportTimerRef.current = window.setTimeout(() => setExportState('idle'), 2400);
  };

  const renderCompareSlot = (
    rep: GalleryRepresentationId,
    entry: BossCatalogEntry,
    bindExport: boolean,
  ) => {
    if (rep === '3d' && inspected3DBossId) {
      return (
        <div className="space-y-1.5">
          <div className="text-center text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
            {getGalleryRepLabel(rep)}
          </div>
          <Suspense
            fallback={
              <div className="flex aspect-[3/4] items-center justify-center rounded-lg border border-slate-800/90 bg-[#0d1017] text-[11px] text-slate-400">
                Loading 3D...
              </div>
            }
          >
            <LazyFinale3DBossViewer
              bossId={inspected3DBossId}
              bossName={entry.name}
              compact
              externalClip={mapGalleryPoseTo3DClip(inspectPose)}
            />
          </Suspense>
        </div>
      );
    }
    const isOil = rep === 'painting' && Boolean(inspectedPainting);
    const isSprite = rep === 'sprite' && inspectedHasSprite;
    const mode: 'asset' | 'sprite' | 'painting' = isOil ? 'painting' : isSprite ? 'sprite' : 'asset';
    return (
      <div className="space-y-1.5">
        <div
          className={`text-center text-[10px] font-semibold tracking-wider uppercase ${
            isSprite ? 'text-emerald-300' : 'text-amber-200/85'
          }`}
        >
          {getGalleryRepLabel(mode)}
        </div>
        <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-black p-1">
          <BossGalleryPortrait
            entry={entry}
            enlarged
            displayMode={mode}
            pose={inspectPose}
            spriteBack={spriteBack}
            spriteShiny={spriteShiny}
            onMediaRef={bindExport ? handleExportMediaRef : undefined}
          />
        </div>
      </div>
    );
  };

  const activeHighlightBoss =
    inspectedEntry ??
    (hoveredBossId ? unlockedEntries.find((e) => e.id === hoveredBossId) ?? null : null) ??
    (playingBossId ? unlockedEntries.find((e) => e.id === playingBossId) ?? null : null);
  const isGalleryMatte = Boolean(activeHighlightBoss?.southParkSpec);
  const activeGalleryAccent = isGalleryMatte
    ? '#cbd5e1'
    : (activeHighlightBoss?.accentHex ?? DOCK_ACCENTS.gallery.hex);
  const activeGallerySecondary = isGalleryMatte
    ? '#94a3b8'
    : deriveSecondaryAccent(activeGalleryAccent);
  const activeGalleryBase = isGalleryMatte
    ? '#171f2b'
    : deriveAmbientBaseColor(activeGalleryAccent);
  const galleryAtmosphereStyle = {
    '--sv-hero-accent': activeGalleryAccent,
    '--sv-hero-accent-2': activeGallerySecondary,
    '--sv-hero-base': activeGalleryBase,
  } as React.CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label="Boss Gallery"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-0 sm:p-5 md:p-7 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !labOpen) onClose();
      }}
    >
      <div
        style={{
          ...galleryAtmosphereStyle,
          borderColor: isGalleryMatte ? '#334155' : `${activeGalleryAccent}4d`,
          boxShadow: isGalleryMatte
            ? '0 24px 60px -16px rgba(0,0,0,0.88)'
            : `0 26px 64px -18px rgba(0,0,0,0.9), 0 0 42px -18px ${activeGalleryAccent}55`,
        }}
        className={`sv-home-atmosphere flex h-full sm:h-[88vh] max-h-[860px] w-full max-w-[1320px] flex-col overflow-hidden sm:rounded-2xl border text-slate-100 transition-[border-color,box-shadow] duration-500 ${
          isGalleryMatte ? 'bg-[#171f2b]' : 'sv-gallery-wash'
        }`}
      >
        {/* Switch-style Top Bar */}
        {!labOpen && (
        <header
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0 transition-[background-image] duration-500"
          style={
            isGalleryMatte
              ? undefined
              : {
                  backgroundImage: `linear-gradient(96deg, ${activeGalleryAccent}24 0%, ${activeGalleryAccent}0a 32%, rgba(13,16,23,0) 68%)`,
                }
          }
        >
          <div className="flex min-w-0 items-center gap-3.5">
            {inspectedEntry ? (
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                className="flex h-9 items-center gap-1.5 rounded-full border border-slate-700/90 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/60 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Gallery</span>
              </button>
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-300"
                style={
                  isGalleryMatte
                    ? {
                        borderColor: '#475569',
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        color: '#e2e8f0',
                      }
                    : {
                        borderColor: `${activeGalleryAccent}77`,
                        backgroundColor: `${activeGalleryAccent}22`,
                        color: activeGalleryAccent,
                      }
                }
              >
                <Frame className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                {inspectedEntry ? inspectedEntry.name : 'Boss Gallery'}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400 font-mono-num tabular-nums">
                {inspectedEntry ? (
                  <>
                    <span>{getBossAccessionNumber(inspectedEntry)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{inspectedEntry.sourceLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">
                      {inspectedEntry.southParkSpec
                        ? 'Paper Cutout Asset'
                        : inspectMode === 'compare' && activeComparePair
                          ? `Compare · ${activeComparePair.label}`
                          : inspectedHasSprite && inspectMode === 'sprite'
                            ? 'Bespoke Pixel Sprite'
                            : inspectedPainting && inspectMode === 'painting'
                              ? inspectedPainting.editionLabel
                              : inspectMode === '3d'
                                ? 'Interactive 3D / .GLB'
                                : 'Live In-Game Rig'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {exhibitedBossCount} / {totalCatalogCount} Exhibited
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {counts.sprite} / {BESPOKE_BOSS_SPRITE_COUNT} Sprites
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {counts.oil} / {COMMISSIONED_PORTRAIT_COUNT} Oils
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{totalDefeats} Defeats</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setLabOpen((v) => {
                  const next = !v;
                  if (next && !labBossId) {
                    setLabBossId(inspectedEntry?.id ?? unlockedEntries[0]?.id ?? BOSS_CATALOG[0]?.id ?? null);
                  }
                  return next;
                });
              }}
              className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                labOpen
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                  : 'border-slate-700/90 bg-slate-900 text-slate-200 hover:border-sky-400/50 hover:text-sky-200'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              <span>{labOpen ? 'Back to Gallery' : 'Training Lab'}</span>
            </button>
            {playingEntry && (
              <button
                type="button"
                onClick={onStopBossTheme}
                title={`Stop ${nowPlayingTitle}`}
                className="flex h-9 max-w-[240px] items-center gap-2 rounded-full border border-amber-400/45 bg-amber-500/15 px-3.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer"
              >
                <Square className="h-3 w-3 shrink-0 fill-current" />
                <span className="truncate">{playingEntry.name} Theme</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              className="flex h-9 items-center gap-1.5 rounded-full border border-slate-700/90 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
              <span>{muted ? 'Muted' : 'Audio'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Boss Gallery"
              title="Close (Esc / B)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>
        )}

        {/* Training Lab View (Live DPS & Frame Data Sandbox) */}
        {labOpen ? (
          <BossTrainingLab
            boss={
              (labBossId
                ? (unlockedEntries.find((e) => e.id === labBossId) ?? BOSS_CATALOG.find((e) => e.id === labBossId))
                : null) ??
              unlockedEntries[0] ??
              BOSS_CATALOG[0] ??
              null
            }
            availableBosses={unlockedEntries.length > 0 ? unlockedEntries : BOSS_CATALOG}
            onSelectBoss={(id) => setLabBossId(id)}
            onPlayTransformSfx={onPlayTransformSfx}
            muted={muted}
            masterVolume={masterVolume}
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            reducedFlashing={reducedFlashing}
            onToggleMute={onToggleMute}
            onChangeVolumes={onChangeVolumes}
            onToggleReducedFlashing={onToggleReducedFlashing}
            onNextTrack={onNextTrack}
            onExitToGallery={() => setLabOpen(false)}
          />
        ) : inspectedEntry ? (
          <>
          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
              {/* Left: Enlarged In-Game Asset, Commissioned Oil Painting, 3D Turntable, or Side-by-Side Compare */}
              <div className={inspectMode === 'compare' && activeComparePair ? 'md:col-span-6' : 'md:col-span-5'}>
                {(inspectedHasSprite || inspectedPainting || inspected3DBossId) && (
                  <div className="mb-3 flex flex-wrap items-center gap-1 rounded-full border border-slate-800 bg-[#090b10] p-1">
                    {inspectedHasSprite && (
                      <button
                        type="button"
                        onClick={() => setInspectMode('sprite')}
                        className={`flex flex-1 min-w-[72px] items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          inspectMode === 'sprite'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Sprite
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInspectMode('asset')}
                      className={`flex flex-1 min-w-[72px] items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        inspectMode === 'asset'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Frame className="h-3.5 w-3.5" />
                      Rig
                    </button>
                    {inspectedPainting && (
                      <button
                        type="button"
                        onClick={() => setInspectMode('painting')}
                        className={`flex flex-1 min-w-[56px] items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          inspectMode === 'painting'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Frame className="h-3.5 w-3.5" />
                        Oil
                      </button>
                    )}
                    {inspected3DBossId && (
                      <button
                        type="button"
                        onClick={() => setInspectMode('3d')}
                        className={`flex flex-1 min-w-[78px] items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          inspectMode === '3d'
                            ? 'bg-sky-500/20 text-sky-200'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Box className="h-3.5 w-3.5" />
                        3D / .GLB
                      </button>
                    )}
                    {comparePairs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!comparePairId && comparePairs[0]) {
                            setComparePairId(comparePairs[0].id);
                          }
                          setInspectMode('compare');
                        }}
                        className={`flex flex-1 min-w-[82px] items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          inspectMode === 'compare'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Columns2 className="h-3.5 w-3.5" />
                        Compare
                      </button>
                    )}
                  </div>
                )}

                {inspectMode === 'compare' && activeComparePair && comparePairs.length > 1 && (
                  <div className="mb-2.5 flex items-center justify-center gap-1.5">
                    {comparePairs.map((pair) => (
                      <button
                        key={pair.id}
                        type="button"
                        onClick={() => setComparePairId(pair.id)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          activeComparePair.id === pair.id
                            ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                            : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {pair.label}
                      </button>
                    ))}
                  </div>
                )}

                {inspectMode === 'compare' && activeComparePair ? (
                  <div className="rounded-xl border border-slate-800/90 bg-[#0d1017] p-3 shadow-2xl">
                    <div className="grid grid-cols-2 gap-2.5">
                      {renderCompareSlot(activeComparePair.left, inspectedEntry, true)}
                      {renderCompareSlot(activeComparePair.right, inspectedEntry, false)}
                    </div>
                  </div>
                ) : inspected3DBossId && inspectMode === '3d' ? (
                  <Suspense
                    fallback={
                      <div className="flex aspect-[4/5] items-center justify-center rounded-xl border border-slate-800/90 bg-[#0d1017] text-xs text-slate-400">
                        Loading 3D showcase...
                      </div>
                    }
                  >
                    <LazyFinale3DBossViewer
                      bossId={inspected3DBossId}
                      bossName={inspectedEntry.name}
                    />
                  </Suspense>
                ) : (
                  <div className="rounded-xl border border-slate-800/90 bg-[#0d1017] p-3 shadow-2xl">
                    <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-black p-1">
                      <BossGalleryPortrait
                        entry={inspectedEntry}
                        enlarged
                        displayMode={
                          inspectMode === 'painting'
                            ? 'painting'
                            : inspectMode === 'sprite'
                              ? 'sprite'
                              : 'asset'
                        }
                        pose={inspectPose}
                        spriteBack={spriteBack}
                        spriteShiny={spriteShiny}
                        onMediaRef={handleExportMediaRef}
                      />
                    </div>
                  </div>
                )}

                {/* Bespoke Sprite Angle & Shiny Controls */}
                {inspectedHasSprite &&
                  (inspectMode === 'sprite' ||
                    (inspectMode === 'compare' &&
                      activeComparePair &&
                      (activeComparePair.left === 'sprite' ||
                        activeComparePair.right === 'sprite'))) && (
                    <div className="mt-3 rounded-xl border border-slate-800/90 bg-[#0d1017] p-2.5">
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="text-[10px] font-bold tracking-[0.14em] text-emerald-300 uppercase">
                          Sprite View
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {spriteBack ? 'Rear view' : 'Front view'} · {spriteShiny ? 'Shiny palette' : 'Standard palette'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSpriteBack(false)}
                          className={`rounded-full border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            !spriteBack
                              ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          Front
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpriteBack(true)}
                          className={`rounded-full border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            spriteBack
                              ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpriteShiny(false)}
                          className={`rounded-full border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            !spriteShiny
                              ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          Normal
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpriteShiny(true)}
                          className={`rounded-full border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            spriteShiny
                              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          Shiny
                        </button>
                      </div>
                    </div>
                  )}

                {/* Pose / Action Picker for live rig inspection (and synced 3D comparison) */}
                {(inspectMode === 'asset' ||
                  (inspectMode === 'compare' &&
                    activeComparePair &&
                    (activeComparePair.left === 'asset' ||
                      activeComparePair.right === 'asset' ||
                      activeComparePair.left === '3d' ||
                      activeComparePair.right === '3d'))) && (
                  <div className="mt-3 rounded-xl border border-slate-800/90 bg-[#0d1017] p-2.5">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">
                        Pose / Action
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {GALLERY_POSES.find((p) => p.id === inspectPose)?.description}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {GALLERY_POSES.map((pose) => (
                        <button
                          key={pose.id}
                          type="button"
                          onClick={() => setInspectPose(pose.id)}
                          className={`rounded-full border px-1.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            inspectPose === pose.id
                              ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          {pose.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="mt-3 text-center text-xs italic text-slate-400">
                  {inspectMode === 'compare' && activeComparePair
                    ? `Side-by-side comparison: ${getGalleryRepLabel(activeComparePair.left)} vs ${getGalleryRepLabel(activeComparePair.right)}`
                    : inspectedHasSprite && inspectMode === 'sprite'
                      ? `Hand-crafted bespoke pixel sprite rendered live from ${inspectedEntry.sourceLabel}.`
                      : inspected3DBossId && inspectMode === '3d'
                        ? `Interactive PBR turntable · auto-upgrades with ./assets/models/${inspected3DBossId}.glb`
                        : inspectMode === 'painting' && inspectedPainting
                          ? inspectedPainting.artistNote
                          : `Procedural in-game ${inspectedEntry.southParkSpec ? 'construction-paper rig' : 'vector boss rig'} rendered live from ${inspectedEntry.sourceLabel}.`}
                </p>
              </div>

              {/* Right: Accession Plaque, Controls & Quotes Ledger */}
              <div className={inspectMode === 'compare' && activeComparePair ? 'space-y-6 md:col-span-6' : 'space-y-6 md:col-span-7'}>
                <div>
                  <div className="font-mono-num text-xs tracking-[0.14em] text-sky-300 uppercase">
                    {getBossAccessionNumber(inspectedEntry)}
                  </div>
                  <h3 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white">
                    {inspectedEntry.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">{inspectedEntry.subtitle}</p>
                </div>

                {/* Primary Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {onLaunchRhythmDuel && (
                    <button
                      type="button"
                      onClick={() => onLaunchRhythmDuel(inspectedEntry.id, inspectedEntry.name)}
                      className="flex h-10 items-center gap-2 rounded-full border border-purple-400/50 bg-purple-950/45 px-4 text-xs sm:text-sm font-semibold text-purple-100 transition-colors hover:bg-purple-900/60 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Rhythm Duel</span>
                    </button>
                  )}
                  {onLaunchBossPlay && (
                    <button
                      type="button"
                      onClick={() => onLaunchBossPlay(inspectedEntry.id)}
                      className="flex h-10 items-center gap-2 rounded-full border border-rose-400/50 bg-rose-950/45 px-4 text-xs sm:text-sm font-semibold text-rose-100 transition-colors hover:bg-rose-900/60 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Skull className="h-3.5 w-3.5" />
                      <span>Play as Boss</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setLabBossId(inspectedEntry.id);
                      setLabOpen(true);
                    }}
                    className="flex h-10 items-center gap-2 rounded-full border border-sky-400/55 bg-sky-500/15 px-4 text-xs sm:text-sm font-semibold text-sky-100 transition-colors hover:bg-sky-500/25 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Test in Lab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playingBossId === inspectedEntry.id
                        ? onStopBossTheme()
                        : onPlayBossTheme(inspectedEntry)
                    }
                    className={`flex h-10 items-center gap-2 rounded-full border px-4 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      playingBossId === inspectedEntry.id
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                        : 'border-slate-700 bg-slate-900 text-slate-100 hover:border-amber-400/60 hover:text-amber-200'
                    }`}
                  >
                    {playingBossId === inspectedEntry.id ? (
                      <>
                        <Square className="h-3 w-3 fill-current" />
                        <span>Stop Theme</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Play Boss Theme</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerCatchphrase(inspectedEntry)}
                    disabled={inspectedLines.length === 0}
                    className="flex h-10 items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 text-xs sm:text-sm font-semibold text-slate-100 transition-colors hover:border-sky-400/60 hover:text-sky-200 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="font-mono-num text-sm font-bold leading-none text-amber-300">
                      !
                    </span>
                    <span>Catchphrase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportCard(inspectedEntry)}
                    title="Download framed 750×1050 PNG trading card"
                    className={`flex h-10 items-center gap-2 rounded-full border px-4 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      exportState === 'saved'
                        ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-100'
                        : exportState === 'error'
                          ? 'border-rose-400/70 bg-rose-950/60 text-rose-100'
                          : 'border-slate-700 bg-slate-900 text-slate-100 hover:border-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    {exportState === 'saved' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Card Saved</span>
                      </>
                    ) : exportState === 'error' ? (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Failed</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Card</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Active Quote Display */}
                {activeQuotes[inspectedEntry.id] && (
                  <div className="border-y border-slate-800/90 py-4">
                    <p
                      className="text-lg italic leading-relaxed text-slate-100"
                      style={{ color: activeQuotes[inspectedEntry.id].accentHex }}
                    >
                      {activeQuotes[inspectedEntry.id].text}
                    </p>
                  </div>
                )}

                {/* Accession Metadata List */}
                <dl className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-sm">
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-slate-400">Origin</dt>
                    <dd className="text-right font-medium text-slate-100">
                      {inspectedEntry.sourceLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-slate-400">Medium</dt>
                    <dd className="text-right font-medium text-slate-100">
                      {inspectedEntry.southParkSpec
                        ? 'Paper Cutout Rig · Matte'
                        : inspectedHasSprite && inspectMode === 'sprite'
                          ? `Bespoke Pixel Sprite · ${spriteShiny ? 'Shiny' : 'Standard'}`
                          : inspectedPainting && inspectMode === 'painting'
                            ? inspectedPainting.medium
                            : 'In-Game Boss Rig · Live Render'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-slate-400">Defeats Recorded</dt>
                    <dd className="text-right font-mono-num font-semibold text-white tabular-nums">
                      {inspectedRecord ? inspectedRecord.kills : 'Secret Unlock'}
                    </dd>
                  </div>
                  {inspectedTheme && (
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-slate-400">Theme Score</dt>
                      <dd className="max-w-[65%] truncate text-right font-medium text-slate-100">
                        {inspectedTheme.title}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-slate-400">Catchphrases Archived</dt>
                    <dd className="text-right font-mono-num font-semibold text-white tabular-nums">
                      {inspectedLines.length}
                    </dd>
                  </div>
                </dl>

                {/* Complete Catchphrase Archive */}
                {inspectedLines.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold tracking-[0.12em] text-slate-400 uppercase">
                      Collected Catchphrases
                    </h4>
                    <div className="max-h-56 divide-y divide-slate-800/75 overflow-y-auto pr-2">
                      {inspectedLines.map((line, i) => (
                        <button
                          key={`${inspectedEntry.id}_line_${i}`}
                          type="button"
                          onClick={() => {
                            lastQuoteRef.current[inspectedEntry.id] = line.text;
                            setActiveQuotes((prev) => ({ ...prev, [inspectedEntry.id]: line }));
                            onPlayShoutChime();
                          }}
                          className="flex w-full items-baseline gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-xs leading-relaxed text-slate-300 transition-colors hover:bg-slate-900/70 hover:text-white cursor-pointer"
                        >
                          <span className="font-mono-num text-slate-500 tabular-nums shrink-0">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>{line.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017] px-5 sm:px-7 py-3 shrink-0">
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                  B
                </span>
                <span>Back to Gallery</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setInspectedId(null)}
              className="h-9 rounded-full border border-slate-700 bg-slate-900 px-6 text-xs font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
            >
              Done
            </button>
          </footer>
          </>
        ) : (
          <>
            {/* Split-pane Exhibition Wall */}
            <div className="flex flex-1 min-h-0 flex-col md:flex-row">
              {/* Left Category Filter Rail */}
              <nav
                aria-label="Boss Gallery Filters"
                className="flex md:w-56 lg:w-64 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10] px-3 py-2.5 md:px-4 md:py-5"
              >
                {(
                  [
                    { id: 'all', label: 'All Exhibits', count: counts.all },
                    ...(counts.sprite > 0
                      ? [{ id: 'sprite' as GalleryFilterId, label: 'Sprites', count: counts.sprite }]
                      : []),
                    ...(counts.threeD > 0
                      ? [{ id: '3d' as GalleryFilterId, label: '3D Models', count: counts.threeD }]
                      : []),
                    { id: 'oil', label: 'Oil Paintings', count: counts.oil },
                    { id: 'creator', label: 'Creators', count: counts.creator },
                    { id: 'dark_souls', label: 'Dark Souls', count: counts.dark_souls },
                    { id: 'south_park', label: 'South Park', count: counts.south_park },
                    { id: 'themed', label: 'Themed', count: counts.themed },
                    ...(counts.easter_egg > 0
                      ? [{ id: 'easter_egg' as GalleryFilterId, label: 'Secrets', count: counts.easter_egg }]
                      : []),
                  ] as { id: GalleryFilterId; label: string; count: number }[]
                ).map((tab) => {
                  const isSelected = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-gamepad-initial={isSelected ? 'true' : undefined}
                      onClick={() => {
                        setFilter(tab.id);
                        setPage(1);
                      }}
                      className={`relative flex shrink-0 md:w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-slate-900/95 text-white'
                          : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                      }`}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="hidden md:block absolute left-1 top-2 bottom-2 w-1 rounded-full transition-colors duration-300"
                          style={{ backgroundColor: activeGalleryAccent }}
                        />
                      )}
                      <span className="truncate md:pl-1">{tab.label}</span>
                      <span className="font-mono-num text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {/* Right Content Pane: Search + Portrait Grid */}
              <main className="flex-1 flex flex-col min-w-0 min-h-0">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 sm:px-7 py-3.5 shrink-0">
                  <div className="relative flex-1 min-w-[200px] max-w-md">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search exhibited bosses..."
                      className="h-9 w-full rounded-full border border-slate-800 bg-[#0d1017] pl-9 pr-4 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                    />
                  </div>
                  <span className="font-mono-num text-xs text-slate-400 tabular-nums shrink-0">
                    {filteredEntries.length} {filteredEntries.length === 1 ? 'exhibit' : 'exhibits'}
                  </span>
                </div>

                {/* Exhibition Wall */}
                <div ref={wallScrollRef} className="flex-1 overflow-y-auto px-5 sm:px-7 py-5">
                  {unlockedEntries.length === 0 ? (
                    <div className="mx-auto max-w-4xl py-8 text-center">
                      <h3 className="font-display text-3xl font-extrabold text-white">
                        The Hall Awaits Its First Exhibit
                      </h3>
                      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
                        Defeat any boss in Survival, Story, Roguelike, Dark Souls, South Park,
                        Mega &amp; Sonic, Vampire Survivors, or any Themed Universe to unveil its
                        framed portrait, theme soundtrack, and catchphrase plaque.
                      </p>
                      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {[1, 2, 3, 4].map((slot) => (
                          <div
                            key={slot}
                            className="rounded-xl border border-slate-800/90 bg-[#0d1017] p-3"
                          >
                            <div className="flex aspect-[3/4] items-center justify-center rounded-lg border border-slate-800 bg-black/80 text-slate-700">
                              <span className="font-display text-3xl font-bold tracking-widest">
                                ?
                              </span>
                            </div>
                            <div className="mt-2.5 text-center font-mono-num text-xs text-slate-500 tabular-nums">
                              Reserved · {String(slot).padStart(3, '0')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : filteredEntries.length === 0 ? (
                    <div className="py-16 text-center text-sm text-slate-400">
                      No exhibited bosses match the current filter.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {paginatedEntries.items.map((entry) => {
                        const painting = getBossPortraitPainting(entry.id);
                        const hasSprite = hasBespokeBossSprite(entry.id);
                        const has3D = matchFinale3DBossId(entry.id, entry.name) !== null;
                        const rec = compendium.defeated[entry.id];
                        const isPlaying = playingBossId === entry.id;
                        const isHovered = hoveredBossId === entry.id;
                        const isBossMatte = Boolean(entry.southParkSpec);
                        const bossAccent = isBossMatte ? '#cbd5e1' : entry.accentHex;
                        const quote = activeQuotes[entry.id];
                        const linesCount = getBossAvatarShoutLines(entry.id).length;

                        return (
                          <article
                            key={entry.id}
                            onMouseEnter={() => setHoveredBossId(entry.id)}
                            onMouseLeave={() => setHoveredBossId((prev) => (prev === entry.id ? null : prev))}
                            onFocus={() => setHoveredBossId(entry.id)}
                            style={
                              isHovered || isPlaying
                                ? {
                                    borderColor: bossAccent,
                                    boxShadow: isBossMatte
                                      ? '0 14px 28px -14px rgba(0,0,0,0.8)'
                                      : `0 18px 34px -14px ${bossAccent}6b, 0 0 0 1px ${bossAccent}45`,
                                    backgroundColor: isBossMatte ? '#1b2433' : 'rgba(13, 16, 23, 0.9)',
                                  }
                                : undefined
                            }
                            className={`flex flex-col rounded-xl border bg-[#0d1017]/82 backdrop-blur-xs p-3 transition-all duration-200 ${
                              isHovered || isPlaying
                                ? '-translate-y-1'
                                : has3D
                                  ? 'border-sky-400/40'
                                  : hasSprite
                                    ? 'border-emerald-400/35'
                                    : painting
                                      ? 'border-amber-300/30'
                                      : 'border-slate-800/90'
                            }`}
                          >
                            {/* Framed Portrait (click to inspect in full Detail View) */}
                            <div className="group relative w-full">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectedId(entry.id);
                                  setInspectMode(hasSprite ? 'sprite' : 'asset');
                                  setInspectPose('idle');
                                  setSpriteBack(false);
                                  setSpriteShiny(false);
                                  setComparePairId('');
                                  setExportState('idle');
                                }}
                                title={`Inspect ${entry.name} ${hasSprite ? 'bespoke sprite' : 'in-game boss asset'}`}
                                className="relative block w-full overflow-hidden rounded-lg border border-slate-800/90 bg-black p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 cursor-pointer"
                              >
                                <BossGalleryPortrait
                                  entry={entry}
                                  displayMode={hasSprite ? 'sprite' : 'asset'}
                                />
                                {quote && (
                                  <div className="absolute inset-x-1 bottom-1 rounded-b border-t border-slate-700/80 bg-black/88 px-3 py-2.5 backdrop-blur-xs">
                                    <p
                                      className="line-clamp-3 text-xs italic leading-snug"
                                      style={{ color: quote.accentHex }}
                                    >
                                      {quote.text}
                                    </p>
                                  </div>
                                )}
                              </button>
                              {(has3D || hasSprite) && (
                                <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                                  {hasSprite && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setInspectedId(entry.id);
                                        setInspectMode('sprite');
                                        setInspectPose('idle');
                                        setSpriteBack(false);
                                        setSpriteShiny(false);
                                        setComparePairId('');
                                        setExportState('idle');
                                      }}
                                      title={`Inspect ${entry.name} bespoke pixel sprite`}
                                      className="flex items-center gap-1 rounded-full border border-emerald-400/50 bg-black/85 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-200 uppercase hover:bg-emerald-900/80 cursor-pointer"
                                    >
                                      <Sparkles className="h-2.5 w-2.5" />
                                      <span>Sprite</span>
                                    </button>
                                  )}
                                  {has3D && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setInspectedId(entry.id);
                                        setInspectMode('3d');
                                        setInspectPose('idle');
                                        setComparePairId('');
                                        setExportState('idle');
                                      }}
                                      title={`Inspect ${entry.name} 3D / .GLB model`}
                                      className="flex items-center gap-1 rounded-full border border-sky-400/50 bg-black/85 px-2 py-0.5 text-[10px] font-bold tracking-wider text-sky-200 uppercase hover:bg-sky-900/80 cursor-pointer"
                                    >
                                      <Box className="h-2.5 w-2.5" />
                                      <span>3D</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Metadata & Controls */}
                            <div className="mt-3 flex flex-1 flex-col">
                              <div className="flex items-center gap-1.5 text-[11px] tracking-wide text-slate-400 font-mono-num tabular-nums truncate">
                                <span>{getBossAccessionNumber(entry)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-sans">
                                  {hasSprite
                                    ? painting
                                      ? 'Sprite + Oil'
                                      : 'Bespoke Sprite'
                                    : painting
                                      ? 'Rig + Oil'
                                      : 'In-Game Asset'}
                                </span>
                                {rec && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-sans">
                                      {rec.kills} {rec.kills === 1 ? 'Defeat' : 'Defeats'}
                                    </span>
                                  </>
                                )}
                              </div>

                              <h3 className="mt-1 font-display text-lg sm:text-xl font-bold leading-tight text-white truncate">
                                {entry.name}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-400 truncate">
                                {entry.subtitle}
                              </p>

                              <div className="mt-3.5 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isPlaying ? onStopBossTheme() : onPlayBossTheme(entry)
                                  }
                                  aria-label={
                                    isPlaying
                                      ? `Stop theme music for ${entry.name}`
                                      : `Play theme music for ${entry.name}`
                                  }
                                  className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                    isPlaying
                                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                                      : 'border-slate-700/90 bg-slate-900 text-slate-200 hover:border-sky-400/60 hover:text-sky-200'
                                  }`}
                                >
                                  {isPlaying ? (
                                    <>
                                      <Square className="h-3 w-3 shrink-0 fill-current" />
                                      <span>Stop</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                                      <span>Theme</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleTriggerCatchphrase(entry)}
                                  disabled={linesCount === 0}
                                  title={
                                    linesCount > 0
                                      ? `Play catchphrase (${linesCount} available)`
                                      : 'No catchphrases recorded'
                                  }
                                  aria-label={`Trigger catchphrase for ${entry.name}`}
                                  className="flex h-9 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 font-mono-num text-sm font-bold text-amber-300 transition-colors hover:border-amber-400/70 hover:bg-amber-500/15 disabled:opacity-40 cursor-pointer"
                                >
                                  !
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </main>
            </div>

            {unlockedEntries.length > 0 ? (
              <BossPaginationBar
                page={paginatedEntries.page}
                totalPages={paginatedEntries.totalPages}
                totalItems={paginatedEntries.totalItems}
                startIndex={paginatedEntries.startIndex}
                endIndex={paginatedEntries.endIndex}
                onPageChange={handlePageChange}
                tone="switch"
                itemLabel="exhibits"
                footerLeft={
                  <div className="hidden lg:flex items-center gap-3.5 text-xs text-slate-400 shrink-0">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                        A
                      </span>
                      <span>Inspect</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                        B
                      </span>
                      <span>Back</span>
                    </span>
                  </div>
                }
              />
            ) : (
              <footer className="flex items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017] px-5 sm:px-7 py-3 shrink-0">
                <div className="flex items-center gap-4 text-xs text-slate-400">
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
            )}
          </>
        )}
      </div>
    </div>
  );
}
