import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Crown,
  Flame,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import { loadBossCompendium, type BossCompendiumState } from '../game/bossCatalog';
import {
  VS_META_POWERUPS,
  VS_PASSIVES,
  VS_STAGES,
  VS_WEAPONS,
  buildVsCharacters,
  getMetaPowerupCost,
  loadVsSave,
  purchaseVsCharacter,
  purchaseVsMetaUpgrade,
  refundAllVsMetaUpgrades,
  saveVsSave,
  type VsCharacterDef,
  type VsMetaPowerupDef,
  type VsSaveState,
  type VsStageDef,
} from '../game/vampireSurvivorsData';
import {
  VampireSurvivorsEngine,
  type VsHudSnapshot,
} from '../game/vampireSurvivorsEngine';
import {
  loadVsRenderMode,
  saveVsRenderMode,
  type VsRenderMode,
} from '../game/vsRenderMode';
import { VsTacticalMap } from './VsTacticalMap';
import { useCpuAutoPlay } from './CpuAutoPlayToggle';
import type { AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { SouthParkBoyPortrait } from './SouthParkBoyPortrait';
import { isMainSouthParkBoyId } from '../game/southParkBoysRig';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';
import { buildModeGlassPanelStyle, getModeGlassVars } from '../game/menuColorSystem';

const VS_ACCENT_HEX = '#dc2626';
const VS_GOLD_HEX = '#f59e0b';

type VsMenuScreen = 'home' | 'characters' | 'stages' | 'powerups' | 'grimoire';

interface VampireSurvivorsShellProps {
  audio: AudioEngine | null;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  demoMode?: boolean;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  musicTrackTitle?: string;
  onNextTrack: () => void;
  onBossCompendiumUpdated?: () => void;
  onExitToStickfighter: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VampireSurvivorsShell({
  audio,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  demoMode = false,
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  musicTrackTitle,
  onNextTrack,
  onBossCompendiumUpdated,
  onExitToStickfighter,
}: VampireSurvivorsShellProps) {
  const [saveState, setSaveState] = useState<VsSaveState>(() => loadVsSave());
  const [compendium, setCompendium] = useState<BossCompendiumState>(() => loadBossCompendium());
  const [menuScreen, setMenuScreen] = useState<VsMenuScreen>('home');
  const [inRun, setInRun] = useState(() => demoMode);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const exitConfirmRef = useRef(false);
  exitConfirmRef.current = exitConfirmOpen;
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const statsModalRef = useRef(false);
  statsModalRef.current = statsModalOpen;
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [runNonce, setRunNonce] = useState(0);
  const [charFilter, setCharFilter] = useState<string>('all');
  const [charQuery, setCharQuery] = useState('');

  const [renderMode, setRenderMode] = useState<VsRenderMode>(() => loadVsRenderMode());

  const floorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VampireSurvivorsEngine | null>(null);
  const renderModeRef = useRef<VsRenderMode>(renderMode);
  renderModeRef.current = renderMode;
  const [hud, setHud] = useState<VsHudSnapshot | null>(null);

  const handleToggleRenderMode = () => {
    const next: VsRenderMode = renderModeRef.current === 'webgl_pixi' ? 'canvas2d' : 'webgl_pixi';
    saveVsRenderMode(next);
    setRenderMode(next);
    engineRef.current?.setRenderMode(next);
  };

  const vsIsRunning = Boolean(
    inRun && hud && hud.state !== 'GAME_OVER' && hud.state !== 'VICTORY',
  );
  const clock = useGameClockControl({
    modeId: 'vampire_survivors',
    paused: hud?.state === 'PAUSED',
    isRunActive: vsIsRunning,
    demoMode,
    onAutoPause: () => {
      setStatsModalOpen(false);
      engineRef.current?.setPaused(true);
    },
    onSpeedChange: (next) => {
      engineRef.current?.setTimeScale(next);
    },
  });

  const selectedCharacterRef = useRef<VsCharacterDef>(null as unknown as VsCharacterDef);
  const selectedStageRef = useRef<VsStageDef>(null as unknown as VsStageDef);
  const audioRef = useRef<AudioEngine | null>(audio);
  const onBossCompendiumUpdatedRef = useRef(onBossCompendiumUpdated);
  audioRef.current = audio;
  onBossCompendiumUpdatedRef.current = onBossCompendiumUpdated;

  const characters = useMemo(() => buildVsCharacters(compendium), [compendium]);

  const selectedCharacter = useMemo(
    () =>
      characters.find((c) => c.id === saveState.selectedCharacterId) ??
      characters[0],
    [characters, saveState.selectedCharacterId],
  );
  selectedCharacterRef.current = selectedCharacter;

  const selectedStage = useMemo(
    () => VS_STAGES.find((s) => s.id === saveState.selectedStageId) ?? VS_STAGES[0],
    [saveState.selectedStageId],
  );
  selectedStageRef.current = selectedStage;

  const filteredCharacters = useMemo(() => {
    const q = charQuery.trim().toLowerCase();
    return characters.filter((c) => {
      if (charFilter !== 'all' && c.category !== charFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.sourceLabel.toLowerCase().includes(q)
      );
    });
  }, [characters, charFilter, charQuery]);

  const categoryTabs = useMemo(
    () => [
      { id: 'all', label: `All (${characters.length})` },
      { id: 'core', label: 'Core' },
      { id: 'south_park', label: 'South Park' },
      { id: 'cyberpunk', label: 'Cyberpunk 2077' },
      { id: 'one_piece', label: 'One Piece' },
      { id: 'sega', label: 'Sega' },
      { id: 'dragon_ball', label: 'Dragon Ball' },
      { id: 'matrix', label: 'Matrix' },
      { id: 'playstation', label: 'PlayStation' },
      { id: 'nintendo', label: 'Nintendo' },
      { id: 'xbox', label: 'Xbox' },
      { id: 'homestar', label: 'Homestar' },
      { id: 'jujutsu_kaisen', label: 'JJK' },
      { id: 'demon_slayer', label: 'Demon Slayer' },
      { id: 'chainsaw_man', label: 'Chainsaw Man' },
      { id: 'hazbin_hotel', label: 'Hazbin' },
      { id: 'hades', label: 'Hades' },
      { id: 'hollow_knight', label: 'Hollow Knight' },
      { id: 'jojo', label: 'JoJo' },
      { id: 'bleach', label: 'Bleach' },
      { id: 'arcane', label: 'Arcane' },
      { id: 'doom', label: 'Doom' },
      {
        id: 'unlocked_boss',
        label: `Boss Avatars (${characters.filter((c) => c.category === 'unlocked_boss').length})`,
      },
    ],
    [characters],
  );

  // Sync gothic OST when entering VS menu
  useEffect(() => {
    if (!audioRef.current) return;
    if (!inRun) {
      audioRef.current.setAudioStemState('calm');
      audioRef.current.setBossThemeOverride(null);
      audioRef.current.setMusicTheme('vampire_survivors', 1);
    } else {
      audioRef.current.setAudioStemState('combat');
    }
  }, [inRun]);

  // Restore neutral music stem and clear boss theme override on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.setBossThemeOverride(null);
      audioRef.current?.setAudioStemState('calm');
    };
  }, []);

  // Mount & clean up Survivors 2D Engine during active runs — strictly bound to [inRun, runNonce]
  useEffect(() => {
    if (!inRun || !canvasRef.current) return;

    const engine = new VampireSurvivorsEngine({
      canvas: canvasRef.current,
      floorCanvas: floorCanvasRef.current,
      webglCanvas: webglCanvasRef.current,
      renderMode: renderModeRef.current,
      character: selectedCharacterRef.current,
      stage: selectedStageRef.current,
      audio: audioRef.current,
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        if (nextHud.state === 'GAME_OVER' || nextHud.state === 'VICTORY') {
          setSaveState(loadVsSave());
        }
      },
      onBossCompendiumUnlock: () => {
        setCompendium(loadBossCompendium());
        onBossCompendiumUpdatedRef.current?.();
      },
    });
    engine.setCpuControl(cpuEnabled);
    engine.setTimeScale(clock.speedRef.current);
    engine.setReducedFlashing(reducedFlashing);
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
      setSaveState(loadVsSave());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inRun, runNonce]);

  useEffect(() => {
    engineRef.current?.setCpuControl(cpuEnabled);
  }, [cpuEnabled]);

  useEffect(() => {
    engineRef.current?.setReducedFlashing(reducedFlashing);
  }, [reducedFlashing]);

  useEffect(() => {
    if (demoMode && !inRun) {
      setInRun(true);
    }
  }, [demoMode, inRun]);

  useEffect(() => {
    if (!demoMode || !inRun) return;
    if (hud?.state !== 'GAME_OVER' && hud?.state !== 'VICTORY') return;
    const id = window.setTimeout(() => {
      setRunNonce((n) => n + 1);
    }, 2200);
    return () => window.clearTimeout(id);
  }, [demoMode, inRun, hud?.state]);

  const menuScreenRef = useRef<VsMenuScreen>(menuScreen);
  menuScreenRef.current = menuScreen;

  useEffect(() => {
    const paused = hud?.state === 'PAUSED' || hud?.state === 'LEVEL_UP';
    const isEnded = hud?.state === 'GAME_OVER' || hud?.state === 'VICTORY';
    applyBodyGameState(
      resolveBodyGameState({
        paused: inRun && paused,
        isGameOver: inRun && isEnded,
        isRunActive: inRun,
      }),
    );
  }, [inRun, hud?.state]);

  useEffect(() => {
    return () => applyBodyGameState('title');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code !== 'Escape' && e.key !== 'Escape') || e.repeat) return;
      if (!inRun) {
        if (menuScreenRef.current !== 'home') {
          setMenuScreen('home');
        } else {
          onExitToStickfighter();
        }
        return;
      }
      const action = resolveModeEscapeAction({
        hasNestedOverlay: statsModalRef.current,
        exitConfirmOpen: exitConfirmRef.current,
        paused: hud?.state === 'PAUSED',
        isRunActive: hud?.state !== 'GAME_OVER' && hud?.state !== 'VICTORY',
        demoMode,
      });
      if (action === 'close_nested') {
        e.preventDefault();
        e.stopPropagation();
        setStatsModalOpen(false);
      } else if (action === 'cancel_exit_confirm') {
        e.preventDefault();
        e.stopPropagation();
        setExitConfirmOpen(false);
      } else if (action === 'exit') {
        e.preventDefault();
        e.stopPropagation();
        handleLeaveRunToVsMenu();
        onExitToStickfighter();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [inRun, hud?.state, demoMode, onExitToStickfighter]);

  const handleSelectOrBuyCharacter = (c: VsCharacterDef) => {
    const isUnlocked =
      c.starterUnlocked || saveState.unlockedCharacterIds.includes(c.id);
    if (isUnlocked) {
      const next = { ...saveState, selectedCharacterId: c.id };
      saveVsSave(next);
      setSaveState(next);
      audio?.playPickup('xp');
      return;
    }
    if (saveState.gold >= c.unlockCostGold) {
      const next = purchaseVsCharacter(c);
      setSaveState(next);
      audio?.playJackpotFanfare('bonus');
    }
  };

  const handleSelectStage = (stage: VsStageDef) => {
    const next = { ...saveState, selectedStageId: stage.id };
    saveVsSave(next);
    setSaveState(next);
    audio?.playPickup('xp');
  };

  const handleBuyMeta = (id: VsMetaPowerupDef['id']) => {
    const next = purchaseVsMetaUpgrade(id);
    setSaveState(next);
    audio?.playPickup('maxhp');
  };

  const handleRefundMeta = () => {
    const next = refundAllVsMetaUpgrades();
    setSaveState(next);
    audio?.playPickup('dmg');
  };

  const handleStartRun = () => {
    audio?.unlock();
    setHud(null);
    setRunNonce((n) => n + 1);
    setInRun(true);
  };

  const handleLeaveRunToVsMenu = () => {
    setInRun(false);
    setHud(null);
    setSaveState(loadVsSave());
    setCompendium(loadBossCompendium());
  };

  // ==================== IN-RUN GAMEPLAY UI ====================
  if (inRun) {
    const xpPct = hud
      ? Math.min(100, Math.round((hud.xp / Math.max(1, hud.xpToNext)) * 100))
      : 0;
    const isEnded = hud?.state === 'GAME_OVER' || hud?.state === 'VICTORY';

    return (
      <div className="fixed inset-0 z-40 flex flex-col bg-[#0b070a] text-slate-100 select-none overflow-hidden font-sans">
        <ModeShellHeader
          modeTitle="Vampire Survivors"
          phaseLabel={
            hud
              ? `Lv.${hud.level} · ${formatClock(hud.elapsedSeconds)} · ${hud.kills.toLocaleString()} KO`
              : 'Survivors'
          }
          demoMode={demoMode}
          paused={hud?.state === 'PAUSED'}
          canPause={Boolean(hud && hud.state !== 'GAME_OVER' && hud.state !== 'VICTORY' && hud.state !== 'LEVEL_UP')}
          onExit={() => {
            if (!isEnded && !demoMode) {
              if (hud?.state !== 'PAUSED') engineRef.current?.togglePause();
              setExitConfirmOpen(true);
              return;
            }
            handleLeaveRunToVsMenu();
            onExitToStickfighter();
          }}
          onTogglePause={() => {
            setStatsModalOpen(false);
            engineRef.current?.togglePause();
          }}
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
          helpModeId="vampire_survivors"
          accentHex="#dc2626"
          extraRightSlot={
            hud && (
              <button
                type="button"
                onClick={() => {
                  if (hud.state !== 'PAUSED') engineRef.current?.togglePause();
                  setStatsModalOpen((v) => !v);
                }}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/12 px-2.5 text-xs font-semibold text-amber-100 cursor-pointer hover:bg-amber-500/20 whitespace-nowrap"
              >
                <span>Stats / Map</span>
              </button>
            )
          }
        />
        <div className="relative flex-1 min-h-0 overflow-hidden">
        <canvas
          ref={floorCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-0"
        />
        <canvas
          ref={webglCanvasRef}
          className={
            renderMode === 'webgl_pixi'
              ? 'absolute inset-0 w-full h-full pointer-events-none z-[1]'
              : 'hidden'
          }
        />
        <canvas
          ref={canvasRef}
          className="relative w-full h-full block touch-none cursor-crosshair z-[2]"
        />

        {/* Classic Vampire Survivors Top Full-Width XP Bar */}
        <div className="absolute top-0 inset-x-0 z-20 pointer-events-none">
          <div className="h-3.5 w-full bg-[#121629] border-b border-amber-400/50 relative overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-600 via-cyan-400 to-sky-300 transition-[width] duration-100"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="flex items-start justify-between px-3 pt-2 gap-3">
            {/* Top-Left 6 Weapons + 6 Passives Grid */}
            <div className="pointer-events-auto flex flex-col gap-1 bg-black/75 border border-amber-500/40 rounded-md p-1.5 backdrop-blur-sm">
              <div className="flex items-center gap-1">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const slot = hud?.weapons[idx];
                  return (
                    <div
                      key={`w-${idx}`}
                      title={
                        slot
                          ? `${slot.evolved ? slot.def.evolvedName : slot.def.name} Lv.${slot.level}`
                          : 'Empty Weapon Slot'
                      }
                      className="w-9 h-9 rounded border flex flex-col items-center justify-center relative"
                      style={{
                        backgroundColor: slot ? 'rgba(24, 15, 22, 0.95)' : 'rgba(15, 11, 18, 0.7)',
                        borderColor: slot
                          ? slot.evolved
                            ? '#facc15'
                            : slot.def.color
                          : '#3f2e3a',
                      }}
                    >
                      {slot && (
                        <>
                          <span
                            className="text-[9px] font-black tracking-tighter leading-none"
                            style={{ color: slot.evolved ? '#fde047' : slot.def.color }}
                          >
                            {slot.def.iconText}
                          </span>
                          <span className="text-[9px] font-mono-num text-slate-200 leading-none mt-0.5">
                            {slot.evolved ? 'EVO' : `L${slot.level}`}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const slot = hud?.passives[idx];
                  return (
                    <div
                      key={`p-${idx}`}
                      title={
                        slot ? `${slot.def.name} Lv.${slot.level}` : 'Empty Passive Slot'
                      }
                      className="w-9 h-7 rounded border flex flex-col items-center justify-center"
                      style={{
                        backgroundColor: slot ? 'rgba(18, 20, 32, 0.95)' : 'rgba(15, 11, 18, 0.7)',
                        borderColor: slot ? slot.def.color : '#3f2e3a',
                      }}
                    >
                      {slot && (
                        <>
                          <span
                            className="text-[8px] font-bold leading-none"
                            style={{ color: slot.def.color }}
                          >
                            {slot.def.iconText}
                          </span>
                          <span className="text-[8px] font-mono-num text-slate-300 leading-none mt-0.5">
                            L{slot.level}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
              {hud && hud.transformTier > 1 && (
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/80 border border-amber-400/50 text-[10px] font-bold text-amber-200 tracking-wide">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>{hud.transformName}</span>
                </div>
              )}
            </div>

            {/* Top-Center Timer & Major Boss HP Bar */}
            <div className="flex flex-col items-center">
              <div className="px-4 py-1 rounded bg-black/75 border border-amber-500/40 backdrop-blur-sm text-center">
                <div className="font-mono-num text-2xl font-black tracking-wider text-white leading-none">
                  {formatClock(hud?.elapsedSeconds ?? 0)}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-300/90 mt-0.5">
                  Goal {formatClock(hud?.durationSeconds ?? 900)} · LV {hud?.level ?? 1} · T{hud?.threatLevel ?? 1}
                </div>
              </div>
              {hud?.activeEventBadge && (
                <div className="mt-1 px-2.5 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/70 text-[10px] font-black tracking-widest text-cyan-200 uppercase">
                  {hud.activeEventBadge}
                </div>
              )}

              {hud?.activeBoss && (
                <div className="mt-2 w-72 sm:w-96 bg-black/85 border border-rose-500/70 rounded px-3 py-1.5 backdrop-blur-sm">
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                    <span className="text-rose-300 truncate">
                      {hud.activeBoss.name}
                      {(hud.activeBossCount ?? 0) > 1 ? ` (+${hud.activeBossCount - 1})` : ''}
                    </span>
                    <span className="text-[10px] text-amber-300 uppercase shrink-0 ml-2">
                      {hud.activeBoss.sourceLabel}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
                    <div
                      className="h-full transition-[width] duration-75"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100))}%`,
                        backgroundColor: hud.activeBoss.glowColor,
                      }}
                    />
                  </div>
                </div>
              )}

              {hud?.banner && (
                <div
                  className={`mt-2 px-4 py-1.5 rounded bg-black/90 border text-center shadow-lg ${
                    hud.banner.title === 'SWARM!' ? 'animate-pulse px-7 py-2.5 border-2' : ''
                  }`}
                  style={{ borderColor: hud.banner.color }}
                >
                  <div
                    className={`${
                      hud.banner.title === 'SWARM!'
                        ? 'text-xl font-black tracking-[0.25em]'
                        : 'text-xs font-extrabold tracking-wider'
                    } uppercase`}
                    style={{ color: hud.banner.color }}
                  >
                    {hud.banner.title}
                  </div>
                  <div className="text-[11px] text-slate-200">{hud.banner.subtitle}</div>
                </div>
              )}
            </div>

            {/* Top-Right Stats & Quick Actions */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-3 px-3 py-1.5 rounded bg-black/75 border border-amber-500/40 backdrop-blur-sm text-xs font-mono-num">
                <span className="flex items-center gap-1 text-rose-300 font-bold">
                  <Skull className="w-3.5 h-3.5" />
                  {(hud?.kills ?? 0).toLocaleString()}
                </span>
                <span className="flex items-center gap-1 text-amber-300 font-bold">
                  <Coins className="w-3.5 h-3.5" />
                  {(hud?.goldEarned ?? 0).toLocaleString()}
                </span>
                <span className="text-emerald-300 font-bold">
                  HP {hud?.hp ?? 0}/{hud?.maxHp ?? 100}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={handleLeaveRunToVsMenu}
                  className="h-8 px-2.5 rounded bg-black/80 border border-rose-500/60 hover:bg-rose-500/25 text-xs font-bold text-rose-200 cursor-pointer"
                >
                  VS Menu
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Left Controls Hint */}
        <div className="fixed bottom-3 left-3 z-20 pointer-events-none px-2.5 py-1 rounded bg-black/65 border border-slate-800 text-[11px] text-slate-300">
          Move: WASD / Arrows / Drag · Weapons Fire Automatically · Esc: Pause
        </div>

        {/* LEVEL-UP DRAFT MODAL */}
        {hud?.state === 'LEVEL_UP' && (() => {
          const isSp = hud.character.category === 'south_park' || hud.stage.id === 'south_park_basin';
          return (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            className={`fixed inset-0 z-30 flex items-center justify-center p-4 ${
              isSp ? 'bg-[#0b0f17]/82' : 'bg-[#050812]/72 backdrop-blur-sm'
            }`}
          >
            <div
              style={buildModeGlassPanelStyle(VS_ACCENT_HEX, {
                secondaryHex: VS_GOLD_HEX,
                isMatte: isSp,
                borderAlpha: '66',
              }) as React.CSSProperties}
              className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-2xl overflow-hidden rounded-2xl border ${
                isSp ? 'bg-[#171f2b]' : 'sv-gallery-wash'
              }`}
            >
              {!isSp && (
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${VS_ACCENT_HEX} 32%, ${VS_GOLD_HEX} 55%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3.5 mb-4">
                  <div>
                    <p className="text-[11px] font-mono-num font-bold tracking-[0.2em] text-rose-300 uppercase">
                      Level Up · Level {hud.level}
                    </p>
                    <h2 className="font-display text-3xl font-extrabold tracking-tight text-white leading-tight">
                      Choose an Upgrade
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {hud.weapons.length}/6 Weapons · {hud.passives.length}/6 Passives
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={hud.rerollsLeft <= 0}
                      onClick={() => engineRef.current?.rerollDraft()}
                      className="sv-btn-bevel h-8 px-3 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 text-xs font-bold text-sky-200 cursor-pointer"
                    >
                      Reroll ({hud.rerollsLeft})
                    </button>
                    <button
                      type="button"
                      disabled={hud.skipsLeft <= 0}
                      onClick={() => engineRef.current?.skipDraft()}
                      className="sv-btn-bevel h-8 px-3 rounded-lg border border-slate-700 bg-slate-900/85 hover:bg-slate-800 disabled:opacity-40 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Skip ({hud.skipsLeft})
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {hud.draftOptions.map((opt, idx) => (
                    <button
                      key={`${opt.title}-${idx}`}
                      type="button"
                      data-gamepad-initial={idx === 0 ? 'true' : undefined}
                      onClick={() => engineRef.current?.pickDraftOption(idx)}
                      style={{
                        borderColor: `${opt.color}66`,
                        backgroundColor: 'rgba(11, 14, 22, 0.84)',
                        backgroundImage: `linear-gradient(110deg, ${opt.color}1a 0%, rgba(11, 14, 22, 0.9) 55%)`,
                      }}
                      className="sv-surface-card sv-btn-bevel w-full text-left p-3.5 rounded-xl border hover:-translate-y-0.5 transition-[transform,border-color,box-shadow,background-color] duration-200 flex items-start gap-3.5 cursor-pointer group"
                    >
                      <div
                        className="w-12 h-12 rounded-xl border flex flex-col items-center justify-center shrink-0 font-black text-xs"
                        style={{
                          borderColor: `${opt.color}aa`,
                          backgroundColor: `${opt.color}18`,
                          color: opt.color,
                        }}
                      >
                        <span>{opt.iconText}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-extrabold text-white group-hover:text-amber-200 transition-colors">
                            {opt.title}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider"
                              style={{
                                backgroundColor: `${opt.color}22`,
                                color: opt.badge === 'NEW!' ? '#fde047' : opt.color,
                                border: `1px solid ${opt.color}88`,
                              }}
                            >
                              {opt.badge}
                            </span>
                            <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-300">
                              {idx + 1}
                            </span>
                          </div>
                        </div>
                        <div className="text-[11px] font-semibold mt-0.5" style={{ color: opt.color }}>
                          {opt.subtitle}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{opt.description}</p>
                        {opt.catalystName && (
                          <div className="text-[11px] text-fuchsia-300 mt-1">
                            Evolution Catalyst: {opt.catalystName}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-slate-800/75 pt-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      ↑/↓
                    </span>
                    <span>Browse</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      A
                    </span>
                    <span>Equip</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      1–4
                    </span>
                    <span>Quick Pick</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
          );
        })()}

        {/* TREASURE CHEST OVERLAY */}
        {hud?.state === 'CHEST_OPENING' && (() => {
          const isSp = hud.character.category === 'south_park' || hud.stage.id === 'south_park_basin';
          return (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            className={`fixed inset-0 z-30 flex items-center justify-center p-4 ${
              isSp ? 'bg-[#0b0f17]/82' : 'bg-[#050812]/76 backdrop-blur-sm'
            }`}
          >
            <div
              style={buildModeGlassPanelStyle(VS_GOLD_HEX, {
                secondaryHex: VS_ACCENT_HEX,
                isMatte: isSp,
                borderAlpha: '78',
              }) as React.CSSProperties}
              className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-lg overflow-hidden rounded-2xl border text-center ${
                isSp ? 'bg-[#171f2b]' : 'sv-gallery-wash'
              }`}
            >
              {!isSp && (
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${VS_ACCENT_HEX} 25%, #fbbf24 55%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}
              <div className="p-6">
                <div className="inline-flex items-center gap-2 text-amber-300 text-[11px] font-mono-num font-bold tracking-[0.2em] uppercase mb-1">
                  <Trophy className="w-4 h-4" />
                  <span>
                    {hud.chestTier === 5
                      ? 'Penta Jackpot Chest'
                      : hud.chestTier === 3
                        ? 'Triple Arcana Chest'
                        : 'Treasure Chest Found'}
                  </span>
                </div>
                <h2 className="font-display text-3xl font-extrabold text-white mb-4">
                  Boss Spoils Unlocked
                </h2>

                <div className="space-y-2.5 text-left mb-5">
                  {hud.chestRewards.map((r, i) => (
                    <div
                      key={i}
                      style={{
                        borderColor: r.kind === 'evolution' ? 'rgba(252, 211, 77, 0.7)' : `${r.color}55`,
                        backgroundImage:
                          r.kind === 'evolution'
                            ? 'linear-gradient(120deg, rgba(245, 158, 11, 0.22) 0%, rgba(190, 24, 93, 0.16) 100%)'
                            : `linear-gradient(120deg, ${r.color}18 0%, rgba(10, 13, 20, 0.85) 60%)`,
                      }}
                      className="p-3 rounded-xl border flex items-center gap-3"
                    >
                      <div
                        className="w-11 h-11 rounded-lg border flex items-center justify-center font-black text-xs shrink-0"
                        style={{
                          borderColor: `${r.color}aa`,
                          backgroundColor: `${r.color}18`,
                          color: r.color,
                        }}
                      >
                        {r.iconText}
                      </div>
                      <div>
                        <div className="font-extrabold text-sm text-white">{r.title}</div>
                        <div className="text-xs font-semibold" style={{ color: r.color }}>
                          {r.subtitle}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  data-gamepad-initial="true"
                  onClick={() => engineRef.current?.closeChestModal()}
                  className="sv-btn-bevel w-full h-11 rounded-xl border border-amber-300/80 bg-amber-400/90 hover:bg-amber-300 text-slate-950 font-black text-sm uppercase tracking-wider cursor-pointer"
                >
                  Collect Rewards (A / Enter)
                </button>
              </div>
            </div>
          </div>
          );
        })()}

        {/* Shared Pause Overlay (default) OR Live Tactical Radar & Stats Modal when requested */}
        <ModePauseOverlay
          open={hud?.state === 'PAUSED' && !statsModalOpen}
          modeTitle="Vampire Survivors"
          phaseLabel={
            hud
              ? `${hud.character.name} · Lv.${hud.level} · ${formatClock(hud.elapsedSeconds)}`
              : undefined
          }
          isRunActive={true}
          pauseReason={clock.pauseReason}
          demoMode={demoMode}
          exitConfirmOpen={exitConfirmOpen}
          onExitConfirmChange={setExitConfirmOpen}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => {
            setStatsModalOpen(false);
            engineRef.current?.quitRunToSummary();
          }}
          restartLabel="End & Bank Gold"
          onExit={() => {
            setStatsModalOpen(false);
            setExitConfirmOpen(false);
            setInRun(false);
            onExitToStickfighter();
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
          onNextTrack={onNextTrack}
          reducedFlashing={reducedFlashing}
          onToggleReducedFlashing={onToggleReducedFlashing}
          accentHex={VS_ACCENT_HEX}
          isMatte={Boolean(hud && (hud.character.category === 'south_park' || hud.stage.id === 'south_park_basin'))}
        />

        {hud?.state === 'PAUSED' && statsModalOpen && (() => {
          const isSp = hud.character.category === 'south_park' || hud.stage.id === 'south_park_basin';
          return (
          <div
            data-sv-menu-overlay="true"
            className={`fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto ${
              isSp ? 'bg-[#0b0f17]/84' : 'bg-[#050812]/78 backdrop-blur-sm'
            }`}
          >
            <div
              style={buildModeGlassPanelStyle(VS_ACCENT_HEX, {
                secondaryHex: VS_GOLD_HEX,
                isMatte: isSp,
                borderAlpha: '58',
              }) as React.CSSProperties}
              className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-6xl overflow-hidden rounded-2xl border my-auto ${
                isSp ? 'bg-[#171f2b]' : 'sv-gallery-wash'
              }`}
            >
              {!isSp && (
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${VS_ACCENT_HEX} 35%, ${VS_GOLD_HEX} 60%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}
              <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800/80 pb-4 lg:pb-0 lg:pr-4">
                <h3 className="font-display text-lg font-extrabold text-rose-200 uppercase mb-1">
                  {hud.character.name} · Stats
                </h3>
                {hud.transformTier > 1 && (
                  <div className="text-[11px] font-bold text-fuchsia-300 mb-3 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>{hud.transformName}</span>
                  </div>
                )}
                {hud.transformTier <= 1 && <div className="mb-2" />}
                <div className="grid grid-cols-2 gap-y-1.5 text-xs font-mono-num">
                  <span className="text-slate-400">Might</span>
                  <span className="text-right text-white font-bold">
                    {Math.round(hud.stats.might * 100)}%
                  </span>
                  <span className="text-slate-400">Area</span>
                  <span className="text-right text-white font-bold">
                    {Math.round(hud.stats.area * 100)}%
                  </span>
                  <span className="text-slate-400">Cooldown</span>
                  <span className="text-right text-white font-bold">
                    {Math.round(hud.stats.cooldown * 100)}%
                  </span>
                  <span className="text-slate-400">Move Speed</span>
                  <span className="text-right text-white font-bold">
                    {Math.round((hud.stats.moveSpeed / 178) * 100)}%
                  </span>
                  <span className="text-slate-400">Armor</span>
                  <span className="text-right text-white font-bold">+{hud.stats.armor}</span>
                  <span className="text-slate-400">Recovery</span>
                  <span className="text-right text-white font-bold">
                    {hud.stats.recovery.toFixed(1)}/s
                  </span>
                  <span className="text-slate-400">Amount</span>
                  <span className="text-right text-white font-bold">+{hud.stats.amount}</span>
                  <span className="text-slate-400">Luck</span>
                  <span className="text-right text-white font-bold">
                    {Math.round(hud.stats.luck * 100)}%
                  </span>
                  <span className="text-slate-400">Growth</span>
                  <span className="text-right text-white font-bold">
                    {Math.round(hud.stats.growth * 100)}%
                  </span>
                  <span className="text-slate-400">Greed</span>
                  <span className="text-right text-white font-bold">
                    {Math.round(hud.stats.greed * 100)}%
                  </span>
                  <span className="text-slate-400">Curse</span>
                  <span className="text-right text-rose-300 font-bold">
                    {Math.round(hud.stats.curse * 100)}%
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-amber-500/25 pb-4 lg:pb-0 lg:pr-4">
                <VsTacticalMap minimap={hud.minimap} stage={hud.stage} />
              </div>

              <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-black text-white uppercase mb-2">
                    Weapon Damage Breakdown
                  </h3>
                  <div className="space-y-2">
                    {hud.weapons.map((w) => (
                      <div key={w.def.id} className="text-xs">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-bold" style={{ color: w.evolved ? '#fde047' : w.def.color }}>
                            {w.evolved ? w.def.evolvedName : w.def.name} (Lv.{w.level})
                          </span>
                          <span className="font-mono-num text-slate-300">
                            {w.totalDamage.toLocaleString()} DMG · {w.dps}/s
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setStatsModalOpen(false);
                      engineRef.current?.togglePause();
                    }}
                    className="sv-btn-bevel w-full h-10 rounded-xl border border-rose-400/75 bg-rose-600/85 hover:bg-rose-500 text-white font-bold text-sm uppercase cursor-pointer"
                  >
                    Resume Run
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setStatsModalOpen(false);
                        engineRef.current?.quitRunToSummary();
                      }}
                      className="sv-btn-bevel h-9 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/55 text-xs font-bold text-rose-200 cursor-pointer"
                    >
                      End Run &amp; Bank Gold
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatsModalOpen(false);
                        setExitConfirmOpen(true);
                      }}
                      className="sv-btn-bevel h-9 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Return to Stickfighter
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleRenderMode}
                    className="sv-btn-bevel w-full h-8 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-slate-700/85 hover:border-rose-400/50 text-[11px] font-bold text-slate-200 cursor-pointer"
                  >
                    Renderer: {renderMode === 'webgl_pixi' ? 'WebGL2 GPU Horde' : 'Canvas 2D Classic'} (Switch)
                  </button>
                </div>
              </div>
              </div>
            </div>
          </div>
          );
        })()}

        {/* END OF RUN SUMMARY OVERLAY */}
        {isEnded && hud?.summary && (() => {
          const isSp = hud.character.category === 'south_park' || hud.stage.id === 'south_park_basin';
          const summaryAccent = hud.summary.victory ? '#fbbf24' : VS_ACCENT_HEX;
          return (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            className={`fixed inset-0 z-30 flex items-center justify-center p-4 ${
              isSp ? 'bg-[#0b0f17]/84' : 'bg-[#050812]/80 backdrop-blur-md'
            }`}
          >
            <div
              style={buildModeGlassPanelStyle(summaryAccent, {
                secondaryHex: hud.summary.victory ? VS_ACCENT_HEX : '#f43f5e',
                isMatte: isSp,
                borderAlpha: '60',
              }) as React.CSSProperties}
              className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-2xl overflow-hidden rounded-2xl border ${
                isSp ? 'bg-[#171f2b]' : 'sv-gallery-wash'
              }`}
            >
              {!isSp && (
                <div
                  className="h-0.5 w-full"
                  style={{
                    backgroundImage: `linear-gradient(90deg, transparent 0%, ${summaryAccent} 50%, transparent 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}
              <div className="p-6">
              <div className="text-center border-b border-slate-800/80 pb-4 mb-4">
                <div
                  className={`text-xs font-black tracking-widest uppercase ${
                    hud.summary.victory ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {hud.stage.name}
                </div>
                <h2
                  className={`font-display text-4xl font-black mt-1 ${
                    hud.summary.victory ? 'text-amber-300' : 'text-rose-400'
                  }`}
                >
                  {hud.summary.victory ? 'STAGE COMPLETED' : 'GAME OVER'}
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 font-mono-num">
                <div className="p-3 rounded bg-black/50 border border-slate-800">
                  <div className="text-[11px] text-slate-400 uppercase font-sans">Time</div>
                  <div className="text-xl font-black text-white">
                    {formatClock(hud.summary.elapsedSeconds)}
                  </div>
                  {hud.summary.isNewBestTime && (
                    <div className="text-[10px] text-amber-300 font-bold">NEW RECORD</div>
                  )}
                </div>
                <div className="p-3 rounded bg-black/50 border border-slate-800">
                  <div className="text-[11px] text-slate-400 uppercase font-sans">Kills</div>
                  <div className="text-xl font-black text-rose-300">
                    {hud.summary.kills.toLocaleString()}
                  </div>
                  {hud.summary.isNewBestKills && (
                    <div className="text-[10px] text-amber-300 font-bold">NEW RECORD</div>
                  )}
                </div>
                <div className="p-3 rounded bg-black/50 border border-slate-800">
                  <div className="text-[11px] text-slate-400 uppercase font-sans">Gold Banked</div>
                  <div className="text-xl font-black text-amber-300">
                    +{hud.summary.goldEarned.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded bg-black/50 border border-slate-800">
                  <div className="text-[11px] text-slate-400 uppercase font-sans">Bosses Slain</div>
                  <div className="text-xl font-black text-fuchsia-300">
                    {hud.summary.bossesSlain}
                  </div>
                </div>
              </div>

              {hud.newlyUnlockedBosses.length > 0 && (
                <div className="mb-4 p-3 rounded bg-amber-950/50 border border-amber-400/70 text-xs text-amber-200">
                  <strong>Unlocked New Boss Avatars:</strong> {hud.newlyUnlockedBosses.join(', ')}
                </div>
              )}

              <div className="bg-black/45 border border-slate-800 rounded p-3 mb-5 max-h-44 overflow-y-auto">
                <div className="text-xs font-bold uppercase text-slate-400 mb-2">
                  Weapon Damage Report ({hud.character.name} · Lv.{hud.summary.finalLevel})
                </div>
                <div className="space-y-1.5">
                  {hud.summary.weaponBreakdown.map((w) => (
                    <div key={w.def.id} className="flex items-center justify-between text-xs font-mono-num">
                      <span className="font-sans font-bold" style={{ color: w.evolved ? '#fde047' : w.def.color }}>
                        {w.evolved ? w.def.evolvedName : w.def.name} · Lv.{w.level}
                      </span>
                      <span className="text-slate-200">
                        {w.totalDamage.toLocaleString()} DMG ({w.dps}/s)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  data-gamepad-initial="true"
                  onClick={handleStartRun}
                  className="sv-btn-bevel h-11 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black text-sm uppercase cursor-pointer"
                >
                  Run Again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleLeaveRunToVsMenu();
                    setMenuScreen('powerups');
                  }}
                  className="h-11 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/70 text-amber-200 font-bold text-sm uppercase cursor-pointer"
                >
                  PowerUps Shop
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleLeaveRunToVsMenu();
                    onExitToStickfighter();
                  }}
                  className="h-11 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm cursor-pointer"
                >
                  ← Stickfighter
                </button>
              </div>
              </div>
            </div>
          </div>
          );
        })()}
        </div>
      </div>
    );
  }

  // ==================== FULL VAMPIRE SURVIVORS MENU LAYOUT ====================
  const unlockedCharCount = characters.filter(
    (c) => c.starterUnlocked || saveState.unlockedCharacterIds.includes(c.id),
  ).length;
  const startingWeaponDef = VS_WEAPONS[selectedCharacter.startingWeapon];

  return (
    <div
      data-sv-menu-overlay="true"
      style={getModeGlassVars(VS_ACCENT_HEX, { secondaryHex: VS_GOLD_HEX }) as React.CSSProperties}
      className="sv-home-atmosphere sv-gallery-wash fixed inset-0 z-30 text-slate-100 overflow-y-auto flex flex-col"
    >
      <ModeShellHeader
        modeTitle="Vampire Survivors"
        phaseLabel={`${saveState.gold.toLocaleString()}g · ${musicTrackTitle ?? 'Gothic OST'}`}
        demoMode={demoMode}
        paused={false}
        canPause={false}
        onExit={onExitToStickfighter}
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
        helpModeId="vampire_survivors"
        accentHex="#dc2626"
        extraRightSlot={
          <button
            type="button"
            onClick={handleToggleRenderMode}
            className="h-9 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400 text-[11px] font-bold text-sky-200 cursor-pointer whitespace-nowrap"
            title="Switch Vampire Survivors enemy and XP gem renderer"
          >
            {renderMode === 'webgl_pixi' ? 'WebGL2' : 'Canvas 2D'}
          </button>
        }
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 flex flex-col">
        {/* Sub-Nav Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-6">
          {(
            [
              { id: 'home', label: 'Survivors Hub', icon: Flame },
              { id: 'characters', label: `Heroes (${unlockedCharCount}/${characters.length})`, icon: Users },
              { id: 'stages', label: `Stages (${VS_STAGES.length})`, icon: MapIcon },
              { id: 'powerups', label: 'PowerUps Shop', icon: Sparkles },
              { id: 'grimoire', label: 'Evolutions', icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = menuScreen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMenuScreen(tab.id)}
                className={`sv-btn-bevel h-11 px-3 rounded-xl border text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors backdrop-blur-md ${
                  active
                    ? 'bg-red-600/28 border-red-400/75 text-white shadow-[0_0_24px_-10px_rgba(220,38,38,0.85)]'
                    : 'bg-slate-950/60 hover:bg-slate-900/80 border-slate-800/85 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-rose-300' : 'text-slate-400'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* SCREEN 1: HOME HUB */}
        {menuScreen === 'home' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 sv-surface-glass sv-panel-enter overflow-hidden rounded-2xl border border-red-500/35 bg-[#0f0b12]/72 backdrop-blur-md flex flex-col justify-between shadow-2xl">
              <div
                className="h-0.5 w-full"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent 0%, ${VS_ACCENT_HEX} 45%, ${VS_GOLD_HEX} 65%, transparent 100%)`,
                }}
                aria-hidden="true"
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-rose-400 mb-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>All-Universe Horde Survival</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-white leading-none">
                  BE THE BULLET HELL
                </h1>
                <p className="text-sm text-slate-300 mt-3 max-w-xl leading-relaxed">
                  Control any unlocked STRIKEVECTOR Hero, South Park Boy, Themed Legend, or Boss
                  Avatar. Your weapons fire automatically as minions, celebrity mini-bosses, and
                  all 203 bosses across every game mode close in from every edge.
                </p>

                <div className="grid grid-cols-3 gap-3 mt-5 font-mono-num">
                  <div className="p-3 rounded bg-black/50 border border-amber-500/30">
                    <div className="text-[11px] font-sans text-slate-400 uppercase">Best Time</div>
                    <div className="text-xl font-black text-amber-300">
                      {formatClock(saveState.bestSurvivalSeconds)}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-black/50 border border-amber-500/30">
                    <div className="text-[11px] font-sans text-slate-400 uppercase">Best Kills</div>
                    <div className="text-xl font-black text-rose-300">
                      {saveState.bestKills.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-black/50 border border-amber-500/30">
                    <div className="text-[11px] font-sans text-slate-400 uppercase">Total Kills</div>
                    <div className="text-xl font-black text-slate-100">
                      {saveState.totalKills.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleStartRun}
                  className="sv-btn-bevel flex-1 h-14 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-500 hover:to-amber-400 border border-amber-300/75 text-white font-black text-lg tracking-wider uppercase flex items-center justify-center gap-3 shadow-lg cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start Survivors Run</span>
                </button>
              </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4">
              {/* Selected Hero Summary Card */}
              <div className="sv-surface-glass rounded-2xl border border-slate-700/75 bg-[#0f0b12]/68 backdrop-blur-md p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      Selected Hero
                    </span>
                    <button
                      type="button"
                      onClick={() => setMenuScreen('characters')}
                      className="text-xs font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      Change Hero →
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    {(() => {
                      const rawSpId =
                        selectedCharacter.category === 'south_park'
                          ? selectedCharacter.id.replace(/^sp_/, '')
                          : undefined;
                      if (isMainSouthParkBoyId(rawSpId)) {
                        return (
                          <div
                            className="w-13 h-13 rounded-md border-2 bg-[#171f2b] flex items-center justify-center shrink-0 overflow-hidden"
                            style={{ borderColor: selectedCharacter.primaryColor }}
                          >
                            <SouthParkBoyPortrait
                              boyId={rawSpId}
                              size={50}
                              framing="bust"
                              reducedFlashing={reducedFlashing}
                            />
                          </div>
                        );
                      }
                      return (
                        <div
                          className="w-12 h-12 rounded-md border-2 flex items-center justify-center font-black text-sm shrink-0"
                          style={{
                            borderColor: selectedCharacter.primaryColor,
                            backgroundColor: 'rgba(0,0,0,0.65)',
                            color: selectedCharacter.primaryColor,
                          }}
                        >
                          {selectedCharacter.name.slice(0, 2).toUpperCase()}
                        </div>
                      );
                    })()}
                    <div>
                      <div className="text-lg font-black text-white leading-tight">
                        {selectedCharacter.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {selectedCharacter.sourceLabel} · {selectedCharacter.title}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 p-2.5 rounded bg-black/45 border border-slate-800 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Starting Weapon:</span>
                      <span className="font-bold" style={{ color: startingWeaponDef.color }}>
                        {startingWeaponDef.name}
                      </span>
                    </div>
                    <div className="text-emerald-300 font-semibold mt-1">
                      {selectedCharacter.perkSummary}
                    </div>
                  </div>
                </div>
              </div>

              {/* Selected Stage Summary Card */}
              <div className="sv-surface-glass rounded-2xl border border-slate-700/75 bg-[#0f0b12]/68 backdrop-blur-md p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                      Selected Stage
                    </span>
                    <button
                      type="button"
                      onClick={() => setMenuScreen('stages')}
                      className="text-xs font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      Select Stage →
                    </button>
                  </div>
                  <div className="text-lg font-black text-white">{selectedStage.name}</div>
                  <div className="text-xs font-semibold mt-0.5" style={{ color: selectedStage.accentColor }}>
                    {selectedStage.subtitle}
                  </div>
                  <p className="text-xs text-slate-300 mt-2">{selectedStage.description}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: CHARACTER SELECT */}
        {menuScreen === 'characters' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={charQuery}
                  onChange={(e) => setCharQuery(e.target.value)}
                  placeholder="Search heroes or boss avatars..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950/75 border border-slate-700/85 focus:border-red-400 focus:outline-none text-xs text-white backdrop-blur-md"
                />
              </div>
              <button
                type="button"
                onClick={handleStartRun}
                className="sv-btn-bevel h-10 px-5 rounded-xl bg-red-600 hover:bg-red-500 border border-rose-300/70 text-xs font-black uppercase text-white cursor-pointer shrink-0"
              >
                Launch with {selectedCharacter.name} →
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categoryTabs.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCharFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                    charFilter === cat.id
                      ? 'bg-red-500/20 border-red-400/80 text-rose-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCharacters.map((c) => {
                const isUnlocked =
                  c.starterUnlocked || saveState.unlockedCharacterIds.includes(c.id);
                const isSelected = saveState.selectedCharacterId === c.id;
                const wep = VS_WEAPONS[c.startingWeapon];
                const canAfford = saveState.gold >= c.unlockCostGold;

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectOrBuyCharacter(c)}
                    className={`sv-surface-card sv-btn-bevel text-left p-4 rounded-2xl border transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2 backdrop-blur-md ${
                      isSelected
                        ? 'bg-red-950/42 border-red-400/90 ring-1 ring-red-400/45'
                        : isUnlocked
                          ? 'bg-slate-950/65 hover:bg-slate-900/80 border-slate-800/90 hover:border-red-400/50'
                          : 'bg-slate-950/45 border-slate-800/70 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-black text-sm text-white truncate">{c.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {c.sourceLabel} · {c.title}
                          </div>
                        </div>
                        {(() => {
                          const rawSpId =
                            c.category === 'south_park' ? c.id.replace(/^sp_/, '') : undefined;
                          if (isMainSouthParkBoyId(rawSpId)) {
                            return (
                              <div
                                className="w-11 h-11 rounded-md bg-[#171f2b] border shrink-0 overflow-hidden flex items-center justify-center"
                                style={{
                                  borderColor: isSelected
                                    ? c.accentColor
                                    : 'rgba(51,65,85,0.75)',
                                }}
                              >
                                <SouthParkBoyPortrait
                                  boyId={rawSpId}
                                  size={42}
                                  framing="full"
                                  showWeapon={isSelected}
                                  reducedFlashing={reducedFlashing}
                                />
                              </div>
                            );
                          }
                          return (
                            <span
                              className="w-3 h-3 rounded-full shrink-0 mt-1"
                              style={{ backgroundColor: c.primaryColor }}
                            />
                          );
                        })()}
                      </div>
                      <div className="mt-2 text-xs font-semibold text-emerald-300">
                        {c.perkSummary}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-300">
                        Weapon:{' '}
                        <span className="font-bold" style={{ color: wep.color }}>
                          {wep.name}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold">
                      {isSelected ? (
                        <span className="text-amber-300 uppercase">Selected</span>
                      ) : isUnlocked ? (
                        <span className="text-emerald-400 uppercase">Unlocked · Select</span>
                      ) : (
                        <span className={canAfford ? 'text-amber-300' : 'text-rose-400'}>
                          Unlock: {c.unlockCostGold} Gold
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SCREEN 3: STAGE SELECT */}
        {menuScreen === 'stages' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {VS_STAGES.map((st) => {
              const active = saveState.selectedStageId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleSelectStage(st)}
                  className={`sv-surface-card sv-btn-bevel text-left p-5 rounded-2xl border transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 cursor-pointer backdrop-blur-md ${
                    active
                      ? 'bg-red-950/38 border-red-400/90 ring-1 ring-red-400/45'
                      : 'bg-slate-950/65 hover:bg-slate-900/80 border-slate-800/90 hover:border-red-400/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-xl font-black text-white">{st.name}</div>
                      <div className="text-xs font-bold mt-0.5" style={{ color: st.accentColor }}>
                        {st.subtitle}
                      </div>
                    </div>
                    {active && (
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-3 leading-relaxed">{st.description}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-[11px] font-mono-num text-slate-300">
                    <div className="p-2 rounded bg-black/45 border border-slate-800">
                      Timer: <strong className="text-white">{st.durationMinutes}:00</strong>
                    </div>
                    <div className="p-2 rounded bg-black/45 border border-slate-800">
                      Gold Bonus: <strong className="text-amber-300">+{st.goldBonusPct}%</strong>
                    </div>
                    <div className="p-2 rounded bg-black/45 border border-slate-800">
                      Boss Cadence: <strong className="text-rose-300">{st.bossFrequencySec}s → {st.id === 'boss_pantheon' ? '14s' : '18s'}</strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* SCREEN 4: PERMANENT POWERUPS SHOP */}
        {menuScreen === 'powerups' && (
          <div className="space-y-4">
            <div className="sv-surface-glass flex flex-wrap items-center justify-between gap-3 bg-[#0f0b12]/72 backdrop-blur-md border border-red-500/35 rounded-2xl p-4 sm:p-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-white uppercase">
                  Permanent Meta PowerUps
                </h2>
                <p className="text-xs text-slate-300">
                  All upgrades apply permanently across every Vampire Survivors character and stage.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefundMeta}
                className="sv-btn-bevel h-9 px-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Refund All Gold</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {VS_META_POWERUPS.map((pu) => {
                const rank = saveState.metaRanks[pu.id] ?? 0;
                const maxed = rank >= pu.maxRank;
                const cost = getMetaPowerupCost(pu, rank);
                const canBuy = !maxed && saveState.gold >= cost;

                return (
                  <div
                    key={pu.id}
                    className="sv-surface-card p-4 rounded-2xl bg-slate-950/68 backdrop-blur-md border border-slate-800/90 hover:border-red-400/40 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sm text-white">{pu.name}</span>
                        <span
                          className="text-xs font-mono-num font-bold"
                          style={{ color: pu.color }}
                        >
                          Rank {rank}/{pu.maxRank}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-amber-300 mt-0.5">
                        {pu.perRankLabel}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{pu.description}</p>
                      <div className="flex gap-1 mt-2.5">
                        {Array.from({ length: pu.maxRank }).map((_, idx) => (
                          <span
                            key={idx}
                            className="h-2 flex-1 rounded-full"
                            style={{
                              backgroundColor: idx < rank ? pu.color : 'rgba(51, 65, 85, 0.55)',
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => handleBuyMeta(pu.id)}
                      className={`sv-btn-bevel h-9 rounded-xl text-xs font-black uppercase cursor-pointer transition-colors ${
                        maxed
                          ? 'bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 cursor-default'
                          : canBuy
                            ? 'bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white border border-amber-300/60'
                            : 'bg-slate-900/85 border border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'MAXED OUT' : `Upgrade · ${cost} Gold`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SCREEN 5: WEAPON EVOLUTION GRIMOIRE */}
        {menuScreen === 'grimoire' && (
          <div className="sv-surface-glass bg-[#0f0b12]/72 backdrop-blur-md border border-red-500/35 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-3">
              <Swords className="w-5 h-5 text-rose-300" />
              <h2 className="font-display text-xl font-extrabold text-white uppercase">
                Weapon Evolutions & Passive Synergies
              </h2>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Level any base weapon to Lv.8 and own at least Lv.1 of its matching Catalyst Passive,
              then open any Mini-Boss or Boss Treasure Chest to trigger its Evolved Form.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.values(VS_WEAPONS).map((w) => {
                const cat = VS_PASSIVES[w.catalystPassive];
                return (
                  <div
                    key={w.id}
                    className="p-3 rounded bg-black/45 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold" style={{ color: w.color }}>
                        {w.name} <span className="text-slate-500">+</span>{' '}
                        <span style={{ color: cat.color }}>{cat.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {w.evolvedDescription}
                      </div>
                    </div>
                    <div
                      className="px-2.5 py-1 rounded font-black text-right shrink-0 border"
                      style={{
                        borderColor: w.evolvedColor,
                        color: w.evolvedColor,
                        backgroundColor: 'rgba(0,0,0,0.6)',
                      }}
                    >
                      <Shield className="w-3 h-3 inline mr-1" />
                      {w.evolvedName}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
