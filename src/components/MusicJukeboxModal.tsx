import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Music,
  Play,
  Search,
  Shuffle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_MUSIC_CATALOG,
  MUSIC_BANK_META,
  type MusicCatalogEntry,
} from '../game/musicCatalog';
import type { MusicThemeId } from '../game/musicTracks';
import { SPLASH_SCENES, type SplashSceneId } from '../game/splashScreenData';
import type { MusicPreference } from '../game/types';

interface MusicJukeboxModalProps {
  open: boolean;
  muted: boolean;
  selectedBank: MusicPreference;
  activeTheme: MusicThemeId;
  activeTrackIndex: number;
  nowPlayingTitle: string;
  onSelectTrack: (entry: MusicCatalogEntry, lockToBank: MusicPreference) => void;
  onSelectBankPreference: (pref: MusicPreference) => void;
  onStepTrack: (delta: 1 | -1) => void;
  onToggleMute: () => void;
  onResetAutoMode: () => void;
  onReplaySplashScene?: (sceneId: SplashSceneId | 'random') => void;
  initialTab?: 'soundtracks' | 'splash';
  onClose: () => void;
}

const CATEGORIES = ['Core', 'Special Modes', 'Themed Universes', 'Fandoms'] as const;

export function MusicJukeboxModal({
  open,
  muted,
  selectedBank,
  activeTheme,
  activeTrackIndex,
  nowPlayingTitle,
  onSelectTrack,
  onSelectBankPreference,
  onStepTrack,
  onToggleMute,
  onResetAutoMode,
  onReplaySplashScene,
  initialTab = 'soundtracks',
  onClose,
}: MusicJukeboxModalProps) {
  const [activeTab, setActiveTab] = useState<'soundtracks' | 'splash'>(initialTab);
  const [filterBank, setFilterBank] = useState<MusicPreference>('all');
  const [query, setQuery] = useState('');
  const [sceneFilter, setSceneFilter] = useState<'all' | '2d' | 'hd3d'>('all');
  const [sceneQuery, setSceneQuery] = useState('');
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setFilterBank(selectedBank);
      setActiveTab(initialTab);
    }
    prevOpenRef.current = open;
  }, [open, selectedBank, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_MUSIC_CATALOG.filter((entry) => {
      if (filterBank !== 'all' && entry.theme !== filterBank) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.bankLabel.toLowerCase().includes(q) ||
        entry.theme.toLowerCase().includes(q)
      );
    });
  }, [filterBank, query]);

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Music Jukebox"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[min(86vh,760px)] rounded-2xl border border-slate-700/90 bg-slate-950/95 shadow-2xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeTab === 'splash' ? (
              <Film className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <Music className="w-5 h-5 text-sky-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white leading-tight truncate">
                Music Jukebox
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {activeTab === 'splash'
                  ? `${SPLASH_SCENES.length} splash intro scenes (${hdSceneCount} HD 3D PBR)`
                  : `${ALL_MUSIC_CATALOG.length} tracks across ${MUSIC_BANK_META.length} soundtracks`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onReplaySplashScene && (
              <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('soundtracks')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    activeTab === 'soundtracks'
                      ? 'bg-sky-500/25 text-sky-100 border border-sky-400/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  Soundtracks
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('splash')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    activeTab === 'splash'
                      ? 'bg-amber-500/25 text-amber-100 border border-amber-400/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  Splash Scenes ({SPLASH_SCENES.length})
                </button>
              </div>
            )}
            {activeTab === 'soundtracks' && (
              <button
                type="button"
                onClick={onResetAutoMode}
                className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer whitespace-nowrap"
                title="Resume automatic soundtrack matching for the selected game mode"
              >
                Auto Mode OST
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Music Jukebox"
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Now Playing Transport Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 border-b border-slate-800/80 bg-slate-900/70 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
              Now Playing
            </div>
            <div className="text-sm font-semibold text-white truncate" title={nowPlayingTitle}>
              {nowPlayingTitle}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onStepTrack(-1)}
              aria-label="Previous track"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-100 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => onStepTrack(1)}
              aria-label="Next track"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/70 text-xs font-semibold text-sky-200 cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          </div>
        </div>

        {activeTab === 'splash' && onReplaySplashScene ? (
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-900/40 shrink-0 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={sceneQuery}
                  onChange={(e) => setSceneQuery(e.target.value)}
                  placeholder="Search splash scenes, parodies, or IDs..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'all', label: `All (${SPLASH_SCENES.length})` },
                    { id: '2d', label: `2D Parodies (${SPLASH_SCENES.length - hdSceneCount})` },
                    { id: 'hd3d', label: `HD 3D PBR (${hdSceneCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSceneFilter(tab.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      sceneFilter === tab.id
                        ? 'bg-amber-500/20 border-amber-400/80 text-amber-100'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onReplaySplashScene('random')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/80 text-xs font-bold text-amber-100 cursor-pointer shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Random Splash
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {filteredScenes.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No splash scenes matched &ldquo;{sceneQuery}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filteredScenes.map((scene) => {
                    const isHd = Boolean(scene.hd3dBossId);
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => onReplaySplashScene(scene.id)}
                        className="group text-left rounded-xl border border-slate-800 bg-slate-900/70 hover:bg-slate-800/80 hover:border-amber-400/60 p-3 transition-colors cursor-pointer flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-sm border border-white/25 shrink-0"
                              style={{ backgroundColor: scene.accentHex }}
                            />
                            <span className="text-xs font-bold text-white truncate">
                              {scene.title}
                            </span>
                          </div>
                          {isHd ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-[9px] font-bold uppercase tracking-wider text-amber-200 shrink-0">
                              HD 3D
                            </span>
                          ) : (
                            <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-300 shrink-0 transition-colors" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {scene.homageLabel}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-0.5 border-t border-slate-800/80">
                          <span>{scene.durationSec.toFixed(0)}s · {scene.actorCount} actors</span>
                          <span className="text-slate-600 group-hover:text-slate-300 truncate max-w-[130px]">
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
        ) : (
          /* Body: Banks Sidebar + Searchable Track List */
          <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
            {/* Left Banks List */}
            <aside className="sm:w-64 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-800 overflow-y-auto p-3 space-y-3 max-h-48 sm:max-h-none">
              <button
                type="button"
                onClick={() => {
                  setFilterBank('all');
                  onSelectBankPreference('all');
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  filterBank === 'all'
                    ? 'bg-sky-500/20 border-sky-400/80 text-sky-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span>All Game Music</span>
                <span className="font-mono text-[11px] opacity-80">{ALL_MUSIC_CATALOG.length}</span>
              </button>

              {CATEGORIES.map((cat) => {
                const banks = MUSIC_BANK_META.filter((b) => b.category === cat);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {cat}
                    </div>
                    {banks.map((bank) => {
                      const isSelected = filterBank === bank.id;
                      const isPlayingBank = activeTheme === bank.id;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => {
                            setFilterBank(bank.id);
                            onSelectBankPreference(bank.id);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-sky-500/20 border-sky-400/80 text-white'
                              : isPlayingBank
                                ? 'bg-slate-800/80 border-sky-500/40 text-sky-200'
                                : 'bg-slate-900/50 border-slate-800/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="truncate">{bank.shortLabel}</span>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">
                            {bank.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </aside>

            {/* Right Track List */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              <div className="px-4 py-2.5 border-b border-slate-800/80 shrink-0 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tracks, towns, anime, or modes..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
                  />
                </div>
                <span className="text-[11px] text-slate-400 font-mono shrink-0">
                  {filteredTracks.length} shown
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {filteredTracks.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No tracks matched &ldquo;{query}&rdquo;.
                  </div>
                ) : (
                  filteredTracks.map((entry) => {
                    const isCurrent =
                      entry.theme === activeTheme && entry.trackIndex === activeTrackIndex;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onSelectTrack(entry, filterBank)}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left border cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-sky-500/20 border-sky-400/80 text-white'
                            : 'bg-slate-900/50 border-slate-800/80 text-slate-200 hover:bg-slate-800/70 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">
                            {isCurrent ? '♪ ' : ''}
                            {entry.title}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {entry.bankLabel}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono text-slate-400">
                          {entry.bpm ? <span>{entry.bpm} BPM</span> : <span>MP3</span>}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
