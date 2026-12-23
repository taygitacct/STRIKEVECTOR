import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Lock,
  Music,
  Play,
  Search,
  Shuffle,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_MUSIC_CATALOG,
  MUSIC_BANK_META,
  getFavoriteTrackEntries,
  type MusicCatalogEntry,
} from '../game/musicCatalog';
import type { MusicThemeId } from '../game/musicTracks';
import { SPLASH_SCENES, type SplashSceneId } from '../game/splashScreenData';
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import type { MusicPreference } from '../game/types';
import type { UiSoundId } from '../game/audio';

type JukeboxFilter = MusicPreference | 'favorites';

interface MusicJukeboxModalProps {
  open: boolean;
  muted: boolean;
  selectedBank: MusicPreference;
  isBankLocked: boolean;
  isFavoritesLocked: boolean;
  favoriteIds: string[];
  shuffle: boolean;
  activeTheme: MusicThemeId;
  activeTrackIndex: number;
  nowPlayingTitle: string;
  onSelectTrack: (entry: MusicCatalogEntry, lockScope: JukeboxFilter) => void;
  onLockScope: (scope: JukeboxFilter) => void;
  onShuffleScope: (scope: JukeboxFilter) => void;
  onToggleShuffle: () => void;
  onToggleFavorite: (trackId: string) => void;
  onStepTrack: (delta: 1 | -1) => void;
  onToggleMute: () => void;
  onResetAutoMode: () => void;
  onReplaySplashScene?: (sceneId: SplashSceneId | 'random') => void;
  onUiSound?: (kind: UiSoundId) => void;
  initialTab?: 'soundtracks' | 'splash';
  onClose: () => void;
}

const CATEGORIES = ['Core', 'Special Modes', 'Themed Universes', 'Fandoms'] as const;

export function MusicJukeboxModal({
  open,
  muted,
  selectedBank,
  isBankLocked,
  isFavoritesLocked,
  favoriteIds,
  shuffle,
  activeTheme,
  activeTrackIndex,
  nowPlayingTitle,
  onSelectTrack,
  onLockScope,
  onShuffleScope,
  onToggleShuffle,
  onToggleFavorite,
  onStepTrack,
  onToggleMute,
  onResetAutoMode,
  onReplaySplashScene,
  onUiSound,
  initialTab = 'soundtracks',
  onClose,
}: MusicJukeboxModalProps) {
  const [activeTab, setActiveTab] = useState<'soundtracks' | 'splash'>(initialTab);
  const [filterBank, setFilterBank] = useState<JukeboxFilter>('all');
  const [query, setQuery] = useState('');
  const [sceneFilter, setSceneFilter] = useState<'all' | '2d' | 'hd3d'>('all');
  const [sceneQuery, setSceneQuery] = useState('');
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setFilterBank(isFavoritesLocked ? 'favorites' : isBankLocked ? selectedBank : 'all');
      setActiveTab(initialTab);
    }
    prevOpenRef.current = open;
  }, [open, selectedBank, isBankLocked, isFavoritesLocked, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onUiSound?.('back');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, onUiSound]);

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const favoriteTracks = useMemo(() => getFavoriteTrackEntries(favoriteIds), [favoriteIds]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = filterBank === 'favorites' ? favoriteTracks : ALL_MUSIC_CATALOG;
    return source.filter((entry) => {
      if (filterBank !== 'all' && filterBank !== 'favorites' && entry.theme !== filterBank) {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.bankLabel.toLowerCase().includes(q) ||
        entry.theme.toLowerCase().includes(q)
      );
    });
  }, [filterBank, favoriteTracks, query]);

  const filteredScenes = useMemo(() => {
    const q = sceneQuery.trim().toLowerCase();
    return SPLASH_SCENES.filter((scene) => {
      if (sceneFilter === 'hd3d' && !scene.hd3dBossId) return false;
      if (sceneFilter === '2d' && scene.hd3dBossId) return false;
      if (!q) return true;
      return (
        scene.title.toLowerCase().includes(q) ||
        scene.homageLabel.toLowerCase().includes(q) ||
        scene.id.toLowerCase().includes(q)
      );
    });
  }, [sceneFilter, sceneQuery]);

  const hdSceneCount = useMemo(
    () => SPLASH_SCENES.filter((s) => Boolean(s.hd3dBossId)).length,
    [],
  );

  if (!open) return null;

  const filterBankShortLabel =
    filterBank === 'all'
      ? 'All'
      : filterBank === 'favorites'
        ? 'Favorites'
        : MUSIC_BANK_META.find((b) => b.id === filterBank)?.shortLabel ?? 'Bank';

  const activeLockLabel = isFavoritesLocked
    ? 'Favorites'
    : selectedBank === 'all'
      ? 'All Game Music'
      : MUSIC_BANK_META.find((b) => b.id === selectedBank)?.shortLabel ?? selectedBank;

  const isViewingLockedScope =
    isBankLocked &&
    ((filterBank === 'favorites' && isFavoritesLocked) ||
      (filterBank !== 'favorites' && !isFavoritesLocked && selectedBank === filterBank));

  const canShuffleCurrentScope =
    filterBank === 'favorites' ? favoriteTracks.length > 0 : filteredTracks.length > 0 || filterBank !== 'all';

  const jukeboxAccent = activeTab === 'splash' ? '#fbbf24' : DOCK_ACCENTS.music.hex;
  const jukeboxAtmosphereStyle = {
    '--sv-hero-accent': jukeboxAccent,
    '--sv-hero-accent-2': deriveSecondaryAccent(jukeboxAccent),
    '--sv-hero-base': deriveAmbientBaseColor(jukeboxAccent),
  } as React.CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label="Music Jukebox"
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#0b0d12]"
    >
      <div
        style={jukeboxAtmosphereStyle}
        className="sv-screen-enter sv-home-atmosphere sv-gallery-wash flex h-full w-full flex-col overflow-hidden text-slate-100"
      >
        {/* Switch-style Top Bar */}
        <header
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0 transition-[background-image] duration-500"
          style={
            activeTab === 'splash'
              ? { backgroundImage: 'linear-gradient(96deg, rgba(251,191,36,0.18) 0%, rgba(251,191,36,0.05) 32%, rgba(13,16,23,0) 66%)' }
              : DOCK_ACCENTS.music.modalHeaderStyle
          }
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                activeTab === 'splash'
                  ? 'border-amber-400/45 bg-amber-500/15 text-amber-300'
                  : DOCK_ACCENTS.music.modalBadgeClass
              }`}
            >
              {activeTab === 'splash' ? (
                <Film className="h-5 w-5" />
              ) : (
                <Music className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                Music Jukebox
              </h2>
              <p className="mt-1 text-xs text-slate-400 truncate font-mono-num">
                {activeTab === 'splash'
                  ? `${SPLASH_SCENES.length} splash intro scenes · ${hdSceneCount} HD 3D PBR`
                  : `${ALL_MUSIC_CATALOG.length} tracks · ${MUSIC_BANK_META.length} soundtracks`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onReplaySplashScene && (
              <div className="flex items-center rounded-full border border-slate-800 bg-[#090b10] p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab !== 'soundtracks') onUiSound?.('tab');
                    setActiveTab('soundtracks');
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'soundtracks'
                      ? 'bg-purple-500/20 text-purple-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>Soundtracks</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab !== 'splash') onUiSound?.('tab');
                    setActiveTab('splash');
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'splash'
                      ? 'bg-slate-800 text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>Splash Scenes ({SPLASH_SCENES.length})</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onUiSound?.('back');
                onClose();
              }}
              aria-label="Close Music Jukebox"
              title="Close (Esc / B)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Split Pane */}
        {activeTab === 'splash' && onReplaySplashScene ? (
          <div className="flex flex-1 min-h-0 flex-col md:flex-row">
            {/* Left Splash Scene Filter Rail */}
            <nav
              aria-label="Splash Scene Filters"
              className="flex md:w-64 lg:w-72 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
            >
              {(
                [
                  { id: 'all', label: 'All Scenes', subtitle: 'Every intro sequence', count: SPLASH_SCENES.length },
                  { id: '2d', label: '2D Parodies', subtitle: 'Illustrated motion scenes', count: SPLASH_SCENES.length - hdSceneCount },
                  { id: 'hd3d', label: 'HD 3D PBR', subtitle: 'Real-time 3D boss intros', count: hdSceneCount },
                ] as const
              ).map((tab) => {
                const isSelected = sceneFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-gamepad-initial={isSelected ? 'true' : undefined}
                    onClick={() => {
                      if (sceneFilter !== tab.id) onUiSound?.('tab');
                      setSceneFilter(tab.id);
                    }}
                    className={`relative flex shrink-0 md:w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 md:py-3.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-slate-900/95 text-white'
                        : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="hidden md:block absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full bg-amber-300"
                      />
                    )}
                    <span className="min-w-0 md:pl-1">
                      <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                        {tab.label}
                      </span>
                      <span className="hidden md:block mt-0.5 text-[11px] font-normal text-slate-400 truncate">
                        {tab.subtitle}
                      </span>
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-slate-400 tabular-nums">
                      {tab.count}
                    </span>
                  </button>
                );
              })}

              <div className="hidden md:block pt-4 mt-2 border-t border-slate-800/80 px-1">
                <button
                  type="button"
                  onClick={() => {
                    onUiSound?.('confirm');
                    onReplaySplashScene('random');
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-4 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Random Splash</span>
                </button>
              </div>
            </nav>

            {/* Right Splash Scene Stage */}
            <main className="flex-1 flex flex-col min-w-0 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 px-5 sm:px-7 py-3.5 shrink-0">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={sceneQuery}
                    onChange={(e) => setSceneQuery(e.target.value)}
                    placeholder="Search splash scenes, parodies, or IDs..."
                    className="h-9 w-full rounded-full border border-slate-800 bg-[#0d1017] pl-9 pr-4 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num text-xs text-slate-400 tabular-nums">
                    {filteredScenes.length} shown
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onUiSound?.('confirm');
                      onReplaySplashScene('random');
                    }}
                    className="md:hidden inline-flex h-9 items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3.5 text-xs font-bold text-amber-200 cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Random</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col overflow-y-auto px-5 sm:px-8 py-5">
                <div className="mx-auto my-auto w-full max-w-7xl">
                {filteredScenes.length === 0 ? (
                  <div className="py-16 text-center text-sm text-slate-400">
                    No splash scenes matched &ldquo;{sceneQuery}&rdquo;.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredScenes.map((scene) => {
                      const isHd = Boolean(scene.hd3dBossId);
                      return (
                        <button
                          key={scene.id}
                          type="button"
                          onClick={() => {
                            onUiSound?.('confirm');
                            onReplaySplashScene(scene.id);
                          }}
                          className="group flex flex-col gap-2 rounded-xl border border-slate-800/90 bg-[#0d1017] p-4 text-left transition-colors hover:border-slate-600 hover:bg-slate-900/80 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="h-3 w-3 shrink-0 rounded-sm border border-white/20"
                                style={{ backgroundColor: scene.accentHex }}
                              />
                              <span className="text-sm font-bold text-white truncate">
                                {scene.title}
                              </span>
                            </div>
                            <Play className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-colors group-hover:text-amber-300" />
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {scene.homageLabel}
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px] font-mono-num text-slate-500 tabular-nums">
                            <span>
                              {scene.durationSec.toFixed(0)}s · {scene.actorCount} actors
                              {isHd && (
                                <span className="text-amber-300 font-semibold"> · HD 3D</span>
                              )}
                            </span>
                            <span className="truncate max-w-[110px] group-hover:text-slate-300">
                              {scene.id}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                </div>
              </div>
            </main>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col md:flex-row">
            {/* Left Soundtrack Banks Rail */}
            <nav
              aria-label="Soundtrack Banks"
              className="flex md:w-64 lg:w-72 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
            >
              <button
                type="button"
                data-gamepad-initial={filterBank === 'all' ? 'true' : undefined}
                onClick={() => {
                  if (filterBank !== 'all') onUiSound?.('tab');
                  setFilterBank('all');
                }}
                className={`relative flex shrink-0 md:w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                  filterBank === 'all'
                    ? 'bg-slate-900/95 text-white'
                    : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                }`}
              >
                {filterBank === 'all' && (
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute left-1 top-2 bottom-2 w-1 rounded-full bg-purple-400"
                  />
                )}
                <span className="text-xs sm:text-sm font-bold md:pl-1">All Game Music</span>
                <span className="font-mono-num text-[11px] font-semibold text-slate-400 tabular-nums">
                  {ALL_MUSIC_CATALOG.length}
                </span>
              </button>

              <button
                type="button"
                data-gamepad-initial={filterBank === 'favorites' ? 'true' : undefined}
                onClick={() => {
                  if (filterBank !== 'favorites') onUiSound?.('tab');
                  setFilterBank('favorites');
                }}
                className={`relative flex shrink-0 md:w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                  filterBank === 'favorites'
                    ? 'bg-slate-900/95 text-white'
                    : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                }`}
              >
                {filterBank === 'favorites' && (
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute left-1 top-2 bottom-2 w-1 rounded-full bg-rose-400"
                  />
                )}
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold md:pl-1">
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      favoriteTracks.length > 0 ? 'fill-rose-400 text-rose-400' : 'text-slate-500'
                    }`}
                  />
                  <span>Favorites</span>
                </span>
                <span className="font-mono-num text-[11px] font-semibold text-slate-400 tabular-nums">
                  {favoriteTracks.length}
                </span>
              </button>

              {CATEGORIES.map((cat) => {
                const banks = MUSIC_BANK_META.filter((b) => b.category === cat);
                return (
                  <div key={cat} className="flex md:flex-col gap-1 md:pt-3 shrink-0">
                    <div className="hidden md:block px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {cat}
                    </div>
                    {banks.map((bank) => {
                      const isSelected = filterBank === bank.id;
                      const isPlayingBank = activeTheme === bank.id;
                      const isLockedHere = isBankLocked && !isFavoritesLocked && selectedBank === bank.id;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          data-gamepad-initial={isSelected ? 'true' : undefined}
                          onClick={() => {
                            if (filterBank !== bank.id) onUiSound?.('tab');
                            setFilterBank(bank.id);
                          }}
                          className={`relative flex shrink-0 md:w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? 'bg-slate-900/95 text-white'
                              : isPlayingBank
                                ? 'bg-slate-900/50 text-purple-200 hover:bg-slate-900/80'
                                : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                          }`}
                        >
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="hidden md:block absolute left-1 top-1.5 bottom-1.5 w-1 rounded-full bg-purple-400"
                            />
                          )}
                          <span className="flex items-center gap-1.5 min-w-0 md:pl-1">
                            <span className="truncate">{bank.shortLabel}</span>
                            {isLockedHere && (
                              <Lock className="h-3 w-3 shrink-0 text-amber-300" aria-label="Locked bank" />
                            )}
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-500 shrink-0 tabular-nums">
                            {bank.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </nav>

            {/* Right Content Stage: Now Playing + Search + Track List */}
            <main className="flex-1 flex flex-col min-w-0 min-h-0">
              {/* Hairline Now Playing Transport Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#0d1017]/60 px-5 sm:px-7 py-3.5 shrink-0">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
                    <span className="text-sky-300">Now Playing</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    {isBankLocked ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Lock className="h-3 w-3" />
                        <span>Locked to {activeLockLabel}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                        <span>Auto Mode OST</span>
                      </span>
                    )}
                  </div>
                  <div
                    className="mt-0.5 text-sm sm:text-base font-bold text-white truncate"
                    title={nowPlayingTitle}
                  >
                    {nowPlayingTitle}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onUiSound?.('page');
                      onStepTrack(-1);
                    }}
                    aria-label="Previous track"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-700/90 bg-slate-900 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUiSound?.('page');
                      onStepTrack(1);
                    }}
                    aria-label="Next track"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-sky-400/60 bg-sky-500/15 px-3 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 cursor-pointer whitespace-nowrap"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUiSound?.(shuffle ? 'toggle_off' : 'toggle_on');
                      onToggleShuffle();
                    }}
                    aria-pressed={shuffle}
                    title={shuffle ? 'Auto-shuffle is on for Next' : 'Enable shuffle for Next'}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      shuffle
                        ? 'border-purple-400/60 bg-purple-500/20 text-purple-100'
                        : 'border-slate-700/90 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Shuffle</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    title={muted ? 'Unmute audio' : 'Mute audio'}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-emerald-300" />
                    )}
                  </button>
                </div>
              </div>

              {/* Search & Quick Scope Action Strip */}
              <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-800/80 px-5 sm:px-7 py-3 shrink-0">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tracks, towns, anime, or modes..."
                    className="h-9 w-full rounded-full border border-slate-800 bg-[#0d1017] pl-9 pr-4 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      onUiSound?.('confirm');
                      onShuffleScope('all');
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-700/90 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-purple-400/60 hover:text-purple-100 cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-purple-300" />
                    <span>Shuffle All</span>
                  </button>
                  {filterBank !== 'all' && (
                    <button
                      type="button"
                      disabled={!canShuffleCurrentScope}
                      onClick={() => {
                        onUiSound?.('confirm');
                        onShuffleScope(filterBank);
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-700/90 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/60 hover:text-sky-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="h-3.5 w-3.5 text-sky-300" />
                      <span>Shuffle {filterBankShortLabel}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={filterBank === 'favorites' && favoriteTracks.length === 0}
                    onClick={() => {
                      if (isViewingLockedScope) {
                        onUiSound?.('toggle_off');
                        onResetAutoMode();
                      } else {
                        onUiSound?.('toggle_on');
                        onLockScope(filterBank);
                      }
                    }}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap ${
                      isViewingLockedScope
                        ? 'border-amber-400/60 bg-amber-500/18 text-amber-100 hover:bg-amber-500/25'
                        : 'border-slate-700/90 bg-slate-900 text-slate-300 hover:border-amber-400/50 hover:text-amber-100'
                    }`}
                  >
                    {isViewingLockedScope ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        <span>Unlock Bank</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>Lock to {filterBankShortLabel}</span>
                      </>
                    )}
                  </button>
                  <span className="font-mono-num text-xs text-slate-400 tabular-nums shrink-0 pl-1">
                    {filteredTracks.length} shown
                  </span>
                </div>
              </div>

              {/* Hairline Track List */}
              <div className="flex flex-1 flex-col overflow-y-auto px-4 sm:px-7 py-4">
                <div className="mx-auto w-full max-w-5xl">
                  {filteredTracks.length === 0 ? (
                    <div className="py-16 text-center text-sm text-slate-400">
                      {filterBank === 'favorites' && !query.trim()
                        ? 'No favorite tracks yet. Click the heart on any track to save it here.'
                        : `No tracks matched “${query}”.`}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/75">
                      {filteredTracks.map((entry) => {
                        const isCurrent =
                          entry.theme === activeTheme && entry.trackIndex === activeTrackIndex;
                        const isFav = favoriteIdSet.has(entry.id);
                        return (
                          <div
                            key={entry.id}
                            className={`group flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors ${
                              isCurrent
                                ? 'bg-sky-500/12 text-white'
                                : 'text-slate-200 hover:bg-slate-900/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onUiSound?.('confirm');
                                onSelectTrack(entry, filterBank);
                              }}
                              className="flex flex-1 min-w-0 items-center gap-3 rounded-lg px-1.5 py-1.5 text-left cursor-pointer"
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs transition-colors ${
                                  isCurrent
                                    ? 'border-sky-400/55 bg-sky-500/15 text-sky-200'
                                    : 'border-slate-800 bg-slate-900/80 text-slate-500 group-hover:border-slate-700 group-hover:text-slate-200'
                                }`}
                              >
                                {isCurrent ? (
                                  <Music className="h-3.5 w-3.5" />
                                ) : (
                                  <Play className="h-3 w-3 fill-current" />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-sm font-semibold truncate ${
                                    isCurrent ? 'text-sky-100' : 'text-white'
                                  }`}
                                >
                                  {entry.title}
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400 truncate">
                                  {entry.bankLabel}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-3 pr-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUiSound?.(isFav ? 'toggle_off' : 'toggle_on');
                                  onToggleFavorite(entry.id);
                                }}
                                aria-label={isFav ? `Remove ${entry.title} from favorites` : `Add ${entry.title} to favorites`}
                                aria-pressed={isFav}
                                title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                                  isFav
                                    ? 'text-rose-400 hover:bg-rose-500/15'
                                    : 'text-slate-500 hover:bg-slate-800 hover:text-rose-300'
                                }`}
                              >
                                <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                              </button>
                              <div className="w-16 text-right font-mono-num text-xs text-slate-400 tabular-nums whitespace-nowrap">
                                {entry.bpm ? `${entry.bpm} BPM` : 'MP3'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </main>
          </div>
        )}

        {/* Switch-style Bottom Console Legend Bar */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-3 shrink-0">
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

          <div className="flex items-center gap-2.5">
            {activeTab === 'soundtracks' && (
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('toggle_on');
                  onResetAutoMode();
                }}
                aria-pressed={!isBankLocked}
                title="Resume automatic soundtrack matching for the selected game mode"
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  !isBankLocked
                    ? 'border-emerald-400/60 bg-emerald-500/18 text-emerald-100'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400/60 hover:text-sky-200'
                }`}
              >
                {!isBankLocked && <Check className="h-3.5 w-3.5" />}
                <span>Auto Mode OST</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onUiSound?.('back');
                onClose();
              }}
              className="h-9 rounded-full border border-slate-700 bg-slate-900 px-6 text-xs font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Done
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
