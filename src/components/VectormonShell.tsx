import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Copy,
  Dices,
  Save,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import { clampVolume01 } from '../game/audioDynamic';
import {
  VECTORMON_BOSS_THEME_INDEX,
  VECTORMON_MAIN_THEME_INDEX,
  getVectormonTownTrackIndex,
} from '../game/musicVectormon';
import { VECTORMON_TOWNS } from '../game/vectormonData';
import {
  VectormonEngine,
  type HandheldButton,
} from '../game/vectormonEngine';
import { formatDirArrow } from '../game/vectormonLogic';
import type { FacingDir, VectormonHudSnapshot } from '../game/vectormonTypes';
import { loadGraphicsQuality, type GraphicsQualityId } from '../rendering/graphicsQuality';
import { mapGraphicsQualityToPostFxTier, type RenderEditionId } from '../rendering/renderEdition';
import { CpuAutoPlayToggle, useCpuAutoPlay } from './CpuAutoPlayToggle';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';

const LazyVectormonHd2dViewport = lazy(() => import('../render3d/VectormonHd2dViewport'));

type HandheldStyle = 'gamegear' | 'gameboy';
type ShellColorId = 'carbon' | 'berry' | 'teal' | 'amber';

const SHELL_COLORS: Record<
  ShellColorId,
  { label: string; body: string; border: string; accent: string; dpad: string }
> = {
  carbon: {
    label: 'Carbon',
    body: '#1e2430',
    border: '#334155',
    accent: '#38bdf8',
    dpad: '#0b0f18',
  },
  berry: {
    label: 'Berry',
    body: '#6e1938',
    border: '#9d2852',
    accent: '#fb7185',
    dpad: '#180c12',
  },
  teal: {
    label: 'Teal',
    body: '#0f4c5c',
    border: '#1d7488',
    accent: '#2dd4bf',
    dpad: '#081b21',
  },
  amber: {
    label: 'Amber',
    body: '#78350f',
    border: '#b45309',
    accent: '#facc15',
    dpad: '#1c0f06',
  },
};

interface VectormonShellProps {
  audio: AudioEngine | null;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  graphicsQuality?: GraphicsQualityId;
  reducedFlashing?: boolean;
  renderEdition?: RenderEditionId;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onNextTrack: () => void;
  onExitToMenu: () => void;
  demoMode?: boolean;
}

export function VectormonShell({
  audio,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  graphicsQuality,
  reducedFlashing = false,
  renderEdition = 'classic',
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  onNextTrack,
  onExitToMenu,
  demoMode = false,
}: VectormonShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const exitConfirmRef = useRef(false);
  exitConfirmRef.current = exitConfirmOpen;

  const clock = useGameClockControl({
    modeId: 'vectormon',
    paused,
    isRunActive: true,
    demoMode,
    onAutoPause: () => {
      engineRef.current?.setPaused(true);
      setPaused(true);
    },
    onSpeedChange: (next) => {
      engineRef.current?.setTimeScale(next);
    },
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VectormonEngine | null>(null);
  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;

  const [hud, setHud] = useState<VectormonHudSnapshot | null>(null);
  const hudRef = useRef<VectormonHudSnapshot | null>(null);
  hudRef.current = hud;
  const [style, setStyle] = useState<HandheldStyle>('gamegear');
  const [shellColor, setShellColor] = useState<ShellColorId>('carbon');
  const [activeNote, setActiveNote] = useState<string>('');
  const [nowPlaying, setNowPlaying] = useState<string>('');
  const [extrasOpen, setExtrasOpen] = useState<boolean>(false);
  const [hd2dMode, setHd2dMode] = useState<boolean>(renderEdition === 'hd2d');
  const [engineInstance, setEngineInstance] = useState<VectormonEngine | null>(null);
  const switchToClassic = useCallback(() => setHd2dMode(false), []);
  const [endgame, setEndgame] = useState({
    nuzlocke: false,
    randomizerSeed: null as number | null,
    battlePortraits: true,
    battleTowerBest: 0,
    partyCount: 0,
  });

  const refreshEndgame = () => {
    const cfg = engineRef.current?.getEndgameConfig();
    if (cfg) setEndgame(cfg);
  };

  const palette = SHELL_COLORS[shellColor];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new VectormonEngine({
      canvas,
      muted,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onMusicHint: (hint, townIndex = 1) => {
        const a = audioRef.current;
        if (!a) return;
        a.setBossThemeOverride(null);
        if (hint === 'title') {
          a.setAudioStemState('calm');
          a.setVectormonTownScope(null);
          a.setMusicTheme('vectormon', 1, VECTORMON_MAIN_THEME_INDEX, true);
        } else if (hint === 'battle' || hint === 'gym_battle') {
          a.setAudioStemState(hint === 'gym_battle' ? 'tension' : 'combat');
          a.setVectormonTownScope(null);
          a.setMusicTheme('vectormon', 1, VECTORMON_BOSS_THEME_INDEX, true);
        } else {
          a.setAudioStemState(hint === 'gym' ? 'combat' : 'calm');
          const slotByHint: Record<'town' | 'lab' | 'route' | 'center' | 'gym', number> = {
            town: 0,
            lab: 0,
            route: 1,
            center: 2,
            gym: 3,
          };
          const safeTown = Math.max(1, Math.min(10, townIndex));
          const trackIdx = getVectormonTownTrackIndex(safeTown, slotByHint[hint] ?? 0);
          a.setVectormonTownScope(safeTown);
          a.setMusicTheme('vectormon', safeTown, trackIdx, false);
        }
        setNowPlaying(a.getCurrentTrackTitle());
      },
    });
    engine.setTimeScale(clock.speedRef.current);
    engineRef.current = engine;
    setEngineInstance(engine);
    document.body.dataset.state = 'playing';

    if (audioRef.current) {
      audioRef.current.setAudioStemState('calm');
      audioRef.current.setBossThemeOverride(null);
      audioRef.current.setVectormonTownScope(null);
      audioRef.current.setMusicTheme('vectormon', 1, VECTORMON_MAIN_THEME_INDEX, true);
      setNowPlaying(audioRef.current.getCurrentTrackTitle());
    }

    return () => {
      audioRef.current?.setVectormonTownScope(null);
      audioRef.current?.setBossThemeOverride(null);
      audioRef.current?.setAudioStemState('calm');
      applyBodyGameState('title');
      engine.destroy();
      engineRef.current = null;
      setEngineInstance(null);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
    applyBodyGameState(
      resolveBodyGameState({
        paused,
        isRunActive: true,
      }),
    );
  }, [paused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (!pausedRef.current && extrasOpen) {
        e.preventDefault();
        e.stopPropagation();
        setExtrasOpen(false);
        return;
      }
      const action = resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: exitConfirmRef.current,
        paused: pausedRef.current,
        isRunActive: true,
        demoMode,
      });
      e.preventDefault();
      e.stopPropagation();
      if (action === 'cancel_exit_confirm') {
        setExitConfirmOpen(false);
      } else if (action === 'pause') {
        setPaused(true);
      } else if (action === 'resume') {
        setPaused(false);
      } else {
        onExitToMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [demoMode, extrasOpen, onExitToMenu]);

  useEffect(() => {
    engineRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const safeMaster = clampVolume01(masterVolume, 0.85);
    const safeSfx = clampVolume01(sfxVolume, 0.85);
    engineRef.current?.setSfxVolume(safeMaster * safeSfx);
  }, [masterVolume, sfxVolume]);

  // CPU Auto-Play autonomous trainer loop
  useEffect(() => {
    if (!cpuEnabled || paused) return;
    let activeDir: FacingDir | null = null;
    let roamSteps = 0;
    const allDirs: FacingDir[] = ['down', 'right', 'up', 'left'];

    const releaseDir = () => {
      if (activeDir) {
        engineRef.current?.holdDir(activeDir, false);
        activeDir = null;
      }
    };

    const tick = window.setInterval(() => {
      const eng = engineRef.current;
      const snap = hudRef.current;
      if (!eng || !snap) return;

      if (snap.screen === 'title' || snap.screen === 'hall_of_fame') {
        releaseDir();
        eng.pressButton('a');
        return;
      }
      if (snap.screen === 'dialog' || snap.screen === 'battle') {
        releaseDir();
        eng.pressButton('a');
        return;
      }
      if (snap.screen !== 'overworld') {
        releaseDir();
        eng.pressButton('b');
        return;
      }

      // Overworld roam: follow waypoint or wander tall grass / town paths
      roamSteps += 1;
      const nextDir: FacingDir =
        roamSteps % 4 === 0
          ? allDirs[Math.floor(Math.random() * allDirs.length)]!
          : snap.waypointDir && Math.random() < 0.65
            ? snap.waypointDir
            : activeDir ?? allDirs[roamSteps % allDirs.length]!;
      if (activeDir && activeDir !== nextDir) {
        eng.holdDir(activeDir, false);
      }
      activeDir = nextDir;
      eng.holdDir(nextDir, true);
      if (roamSteps % 3 === 0) {
        eng.pressButton('a');
      }
    }, 650);

    return () => {
      window.clearInterval(tick);
      releaseDir();
    };
  }, [cpuEnabled, paused]);

  const handleBtn = (btn: HandheldButton) => {
    engineRef.current?.pressButton(btn);
  };

  const handleDirDown = (dir: FacingDir) => {
    engineRef.current?.holdDir(dir, true);
  };

  const handleDirUp = (dir: FacingDir) => {
    engineRef.current?.holdDir(dir, false);
  };

  const handleQuickSave = () => {
    engineRef.current?.quickHealAndSave();
    setActiveNote('Party healed & saved');
    window.setTimeout(() => setActiveNote(''), 2000);
  };

  const isWide = style === 'gamegear';

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#090d16] text-slate-100 select-none overflow-y-auto"
      data-testid="vectormon-shell"
    >
      <ModeShellHeader
        modeTitle="Vectormon"
        phaseLabel={nowPlaying || 'Handheld RPG'}
        demoMode={demoMode}
        paused={paused}
        canPause={true}
        onExit={() => {
          if (!demoMode) {
            setPaused(true);
            setExitConfirmOpen(true);
            return;
          }
          onExitToMenu();
        }}
        onTogglePause={() => setPaused((p) => !p)}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onSpeedClick={clock.cycleSpeed}
        cpuAutoPlay={cpuEnabled}
        onToggleCpuAutoPlay={setCpuEnabled}
        cpuDisabled={demoMode}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="vectormon"
        accentHex="#38bdf8"
        extraRightSlot={
          <>
          <div className="hidden sm:flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setStyle('gamegear')}
              className={`px-2 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                style === 'gamegear'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Wide
            </button>
            <button
              type="button"
              onClick={() => setStyle('gameboy')}
              className={`px-2 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                style === 'gameboy'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Classic
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHd2dMode((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
              hd2dMode
                ? 'bg-sky-500/35 hover:bg-sky-500/45 border-sky-300/85 text-white'
                : renderEdition === 'hd2d'
                  ? 'bg-sky-500/25 hover:bg-sky-500/35 border-sky-300/65 text-sky-50'
                  : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/50 text-sky-100'
            }`}
            title="Toggle live HD-2D 3D diorama view without losing state or save progress"
          >
            <Box className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden md:inline">{hd2dMode ? 'HD-2D ON' : 'HD-2D'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                refreshEndgame();
                setExtrasOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                extrasOpen
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title="Battle Tower, Nuzlocke, Randomizer Seed, Portrait Cards & Team Export"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden md:inline">Extras</span>
            </button>
            {extrasOpen && (
              <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-slate-700 bg-[#0d1424]/98 p-3 shadow-2xl space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 font-bold text-white">
                  <span>Endgame & Rules</span>
                  <span className="text-[10px] font-mono text-amber-300">
                    Tower Best F{endgame.battleTowerBest}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={endgame.partyCount === 0}
                  onClick={() => {
                    const ok = engineRef.current?.startBattleTower();
                    setExtrasOpen(false);
                    setActiveNote(ok ? 'Battle Tower started!' : 'Pick a starter first!');
                    window.setTimeout(() => setActiveNote(''), 2200);
                  }}
                  className="w-full flex items-center justify-between rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-2 font-bold text-amber-100 hover:bg-amber-500/25 disabled:opacity-45 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" />
                    Challenge Battle Tower
                  </span>
                  <span className="font-mono text-[10px]">F{endgame.battleTowerBest + 1}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !endgame.nuzlocke;
                    engineRef.current?.setNuzlocke(next);
                    refreshEndgame();
                    setActiveNote(next ? 'Nuzlocke ON (no faint revives)' : 'Nuzlocke OFF');
                    window.setTimeout(() => setActiveNote(''), 2200);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer ${
                    endgame.nuzlocke
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    Nuzlocke Rules
                  </span>
                  <span className="font-mono text-[10px]">{endgame.nuzlocke ? 'ON' : 'OFF'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next =
                        endgame.randomizerSeed === null
                          ? Math.floor(1000 + Math.random() * 8999)
                          : null;
                      engineRef.current?.setRandomizerSeed(next);
                      refreshEndgame();
                    }}
                    className={`flex-1 flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer ${
                      endgame.randomizerSeed !== null
                        ? 'border-violet-400/60 bg-violet-500/20 text-violet-100'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Dices className="w-3.5 h-3.5" />
                      Randomizer
                    </span>
                    <span className="font-mono text-[10px]">
                      {endgame.randomizerSeed !== null ? `#${endgame.randomizerSeed}` : 'OFF'}
                    </span>
                  </button>
                  {endgame.randomizerSeed !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.setRandomizerSeed(Math.floor(1000 + Math.random() * 8999));
                        refreshEndgame();
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[10px] font-mono text-violet-200 hover:border-violet-400 cursor-pointer"
                    >
                      Roll
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !endgame.battlePortraits;
                    engineRef.current?.setBattlePortraits(next);
                    refreshEndgame();
                  }}
                  className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer ${
                    endgame.battlePortraits
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <span>Battle Portrait Cards</span>
                  <span className="font-mono text-[10px]">{endgame.battlePortraits ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  disabled={endgame.partyCount === 0}
                  onClick={() => {
                    const code = engineRef.current?.exportTeamCode();
                    if (!code) return;
                    navigator.clipboard?.writeText(code).catch(() => {});
                    setActiveNote('Team code copied for PvP!');
                    window.setTimeout(() => setActiveNote(''), 2500);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1.5 font-bold text-emerald-100 hover:bg-emerald-500/25 disabled:opacity-45 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Export Team Code (PvP)
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleQuickSave}
            className="inline-flex h-9 items-center gap-1.5 px-2.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            title="Heal party & save progress"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Save</span>
          </button>
          </>
        }
      />

      {/* Live Inline HD-2D Stage (engine stays mounted & live with zero state drift) */}
      {hd2dMode && engineInstance && (
        <div className="flex-1 flex flex-col min-h-0 w-full relative">
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center bg-[#080d18] text-sm font-semibold text-sky-200">
                Loading HD-2D diorama…
              </div>
            }
          >
            <LazyVectormonHd2dViewport
              engine={engineInstance}
              initialTier={mapGraphicsQualityToPostFxTier(graphicsQuality ?? loadGraphicsQuality())}
              initialReducedFlashing={reducedFlashing}
              onSwitchToClassic={switchToClassic}
            />
          </Suspense>
        </div>
      )}

      {/* Main Handheld Stage (kept mounted when HD-2D is active for zero-frame toggle) */}
      <main
        className={
          hd2dMode
            ? 'hidden'
            : 'flex-1 flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-6 px-3 sm:px-5 py-3 min-h-0'
        }
      >
        {/* Virtual Handheld Console Chassis */}
        <div
          className={`relative border-2 shadow-2xl transition-all duration-200 ${
            isWide
              ? 'w-full lg:w-auto lg:flex-1 max-w-[1260px] rounded-[2.2rem] px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-5'
              : 'w-full max-w-[min(660px,calc((100vh-290px)*1.1111+56px))] min-w-[300px] rounded-[1.8rem] rounded-br-[4rem] px-5 py-4 flex flex-col items-center gap-4'
          }`}
          style={{
            backgroundColor: palette.body,
            borderColor: palette.border,
          }}
        >
          {/* Left Controls (GameGear horizontal) */}
          {isWide && (
            <div className="flex flex-col items-center gap-3.5 shrink-0 order-2 sm:order-1">
              <DPad onDown={handleDirDown} onUp={handleDirUp} color={palette.dpad} />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBtn('select')}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold tracking-wider text-slate-200 cursor-pointer"
                >
                  MAP
                </button>
              </div>
            </div>
          )}

          {/* Recessed Color LCD Screen Bezel */}
          <div
            className={`flex flex-col items-center order-1 sm:order-2 min-w-0 ${
              isWide
                ? 'flex-1 w-full max-w-[min(860px,calc((100vh-132px)*1.1111))]'
                : 'w-full max-w-[min(600px,calc((100vh-290px)*1.1111))]'
            }`}
          >
            <div className="w-full rounded-2xl bg-[#0b0e14] border-2 border-slate-800 p-2 sm:p-2.5 shadow-inner">
              <div className="flex items-center justify-between px-1 pb-1 text-[10px] font-semibold tracking-wider text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span
                    className="inline-block w-2 h-2 rounded-full"
                    style={{ backgroundColor: palette.accent }}
                  />
                  COLOR
                </span>
                <span>VECTORMON</span>
                <span className="tabular-nums">
                  {hud ? `${hud.badgeCount}/10 BADGES` : '0/10'}
                </span>
              </div>
              <div className="relative w-full aspect-[320/288] rounded-md overflow-hidden bg-[#0a0f1c] border border-slate-900">
                <canvas
                  ref={canvasRef}
                  data-testid="vectormon-canvas"
                  className="w-full h-full block [image-rendering:pixelated] touch-none select-none"
                />
              </div>
            </div>
          </div>

          {/* Right Controls (GameGear horizontal) */}
          {isWide && (
            <div className="flex flex-col items-center gap-4 shrink-0 order-3">
              <div className="flex items-center gap-3 -rotate-12">
                <button
                  type="button"
                  onClick={() => handleBtn('b')}
                  className="w-12 h-12 rounded-full bg-rose-700 hover:bg-rose-600 active:translate-y-0.5 border-b-4 border-rose-950 text-sm font-bold text-white shadow-lg cursor-pointer"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => handleBtn('a')}
                  className="w-12 h-12 -mt-6 rounded-full bg-rose-600 hover:bg-rose-500 active:translate-y-0.5 border-b-4 border-rose-950 text-sm font-bold text-white shadow-lg cursor-pointer"
                >
                  A
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleBtn('start')}
                className="px-3.5 py-1.5 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold tracking-wider text-slate-200 cursor-pointer"
              >
                START
              </button>
            </div>
          )}

          {/* Classic GameBoy Vertical Lower Deck */}
          {!isWide && (
            <div className="w-full flex flex-col gap-3.5 px-2">
              <div className="flex items-center justify-between gap-4">
                <DPad onDown={handleDirDown} onUp={handleDirUp} color={palette.dpad} />
                <div className="flex items-center gap-3 -rotate-12">
                  <button
                    type="button"
                    onClick={() => handleBtn('b')}
                    className="w-12 h-12 rounded-full bg-rose-700 hover:bg-rose-600 active:translate-y-0.5 border-b-4 border-rose-950 text-sm font-bold text-white shadow-lg cursor-pointer"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBtn('a')}
                    className="w-12 h-12 -mt-5 rounded-full bg-rose-600 hover:bg-rose-500 active:translate-y-0.5 border-b-4 border-rose-950 text-sm font-bold text-white shadow-lg cursor-pointer"
                  >
                    A
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => handleBtn('select')}
                  className="px-4 py-1.5 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold tracking-wider text-slate-200 cursor-pointer"
                >
                  MAP
                </button>
                <button
                  type="button"
                  onClick={() => handleBtn('start')}
                  className="px-4 py-1.5 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold tracking-wider text-slate-200 cursor-pointer"
                >
                  START
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Companion Info Panel (Compact flat typography to maximize game screen area) */}
        <aside className="w-full lg:w-[236px] xl:w-[264px] shrink-0 space-y-4 text-sm">
          <div className="border-b border-slate-800 pb-4 space-y-1">
            <div className="text-xs text-slate-400">
              {hud?.mapName ?? 'New Vector Town'}
              {hud?.townIndex ? ` · Town ${hud.townIndex} of 10` : ''}
            </div>
            <div className="text-lg font-bold text-white tabular-nums">
              {hud?.hasStarter ? `${hud.leadName} · Lv.${hud.leadLv}` : 'Choose Your Starter'}
            </div>
            <div className="text-xs text-slate-400 tabular-nums">
              Money ${hud?.money ?? 1000} · Team {hud?.partyCount ?? 0}/6 · Box {hud?.boxCount ?? 0} · Wins {hud?.battlesWon ?? 0}
            </div>
            {hud?.nextObjective && (
              <div className="text-xs text-sky-300 pt-1 leading-snug">
                {hud.nextObjective}
              </div>
            )}
            {hud?.waypointName && (
              <div className="text-xs font-medium text-amber-300 pt-0.5 tabular-nums">
                Waypoint: {formatDirArrow(hud.waypointDir)} {hud.waypointName}
                {hud.waypointHops > 0 ? ` (${hud.waypointHops} hops)` : ' (Arrived)'}
              </div>
            )}
            {activeNote && (
              <div className="text-xs font-medium text-emerald-400 pt-1">{activeNote}</div>
            )}
            {nowPlaying && (
              <div className="text-[11px] text-slate-400 pt-1 leading-snug truncate" title={nowPlaying}>
                ♪ {nowPlaying}
              </div>
            )}
          </div>

          {/* VectorDex Progress */}
          <div className="border-b border-slate-800 pb-4 space-y-1">
            <div className="text-xs font-semibold text-slate-300">VectorDex</div>
            <div className="text-sm text-white tabular-nums">
              {hud?.caughtCount ?? 0} caught · {hud?.seenCount ?? 0} seen · {hud?.totalSpecies ?? 324} total bosses
            </div>
          </div>

          {/* 10 Gym Badges */}
          <div className="border-b border-slate-800 pb-4 space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              Gym Badges ({hud?.badgeCount ?? 0} / 10)
            </div>
            <div className="grid grid-cols-5 gap-2">
              {VECTORMON_TOWNS.map((t) => {
                const earned = hud?.badges.includes(t.badgeId) ?? false;
                return (
                  <div
                    key={t.badgeId}
                    title={`${t.index}. ${t.name} — ${t.badgeName} (${t.leaderName})`}
                    className="h-9 rounded-md border flex flex-col items-center justify-center text-[10px] font-bold tabular-nums"
                    style={{
                      borderColor: earned ? t.badgeColor : '#1e293b',
                      backgroundColor: earned ? `${t.badgeColor}22` : '#0f172a',
                      color: earned ? t.badgeColor : '#475569',
                    }}
                  >
                    {t.index}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shell Color Selector */}
          <div className="border-b border-slate-800 pb-4 space-y-2">
            <div className="text-xs font-semibold text-slate-300">Shell Finish</div>
            <div className="flex items-center gap-2">
              {(Object.keys(SHELL_COLORS) as ShellColorId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setShellColor(id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                    shellColor === id
                      ? 'bg-slate-800 text-white border-slate-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {SHELL_COLORS[id].label}
                </button>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="text-xs text-slate-400 space-y-1 leading-relaxed">
            <div className="font-semibold text-slate-300">Controls</div>
            <div>WASD / Arrows — Move &amp; Navigate</div>
            <div>Z / Enter / Space — A (Confirm / Talk)</div>
            <div>X / Backspace — B (Back / Cancel)</div>
            <div>M / MAP — World Map &amp; Waypoints</div>
            <div>Esc / Tab — Start Menu (Dex, Card, Opt)</div>
            <div>Gamepad — D-Pad/Stick, A/B, Select/Y Map, Start</div>
          </div>
        </aside>
      </main>

      <ModePauseOverlay
        open={paused}
        modeTitle="Vectormon"
        accentHex="#38bdf8"
        phaseLabel={nowPlaying || 'Handheld RPG'}
        isRunActive={true}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => setPaused(false)}
        onRestart={() => {
          handleQuickSave();
          setPaused(false);
        }}
        restartLabel="Heal & Save"
        onExit={() => {
          setPaused(false);
          setExitConfirmOpen(false);
          onExitToMenu();
        }}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onChangeSpeed={clock.setSpeed}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        onNextTrack={() => {
          onNextTrack();
          if (audioRef.current) setNowPlaying(audioRef.current.getCurrentTrackTitle());
        }}
        reducedFlashing={reducedFlashing}
        onToggleReducedFlashing={onToggleReducedFlashing}
      />
    </div>
  );
}

function DPad({
  onDown,
  onUp,
  color,
}: {
  onDown: (d: FacingDir) => void;
  onUp: (d: FacingDir) => void;
  color: string;
}) {
  const bind = (dir: FacingDir) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onDown(dir);
    },
    onPointerUp: () => onUp(dir),
    onPointerLeave: () => onUp(dir),
    onPointerCancel: () => onUp(dir),
  });

  return (
    <div className="relative w-28 h-28 shrink-0">
      <button
        type="button"
        aria-label="Move Up"
        {...bind('up')}
        className="absolute left-9 top-0 w-10 h-10 rounded-t-md border border-slate-700/80 active:brightness-125 cursor-pointer"
        style={{ backgroundColor: color }}
      />
      <button
        type="button"
        aria-label="Move Down"
        {...bind('down')}
        className="absolute left-9 bottom-0 w-10 h-10 rounded-b-md border border-slate-700/80 active:brightness-125 cursor-pointer"
        style={{ backgroundColor: color }}
      />
      <button
        type="button"
        aria-label="Move Left"
        {...bind('left')}
        className="absolute left-0 top-9 w-10 h-10 rounded-l-md border border-slate-700/80 active:brightness-125 cursor-pointer"
        style={{ backgroundColor: color }}
      />
      <button
        type="button"
        aria-label="Move Right"
        {...bind('right')}
        className="absolute right-0 top-9 w-10 h-10 rounded-r-md border border-slate-700/80 active:brightness-125 cursor-pointer"
        style={{ backgroundColor: color }}
      />
      <div
        className="absolute left-9 top-9 w-10 h-10 pointer-events-none"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
