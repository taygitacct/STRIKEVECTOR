import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import type { DifficultyId } from '../game/difficulty';
import {
  SideScrollEngine,
  type SideScrollHudSnapshot,
} from '../game/sideScrollEngine';
import { formatSpeedrunTime } from '../game/sideScrollLogic';
import type { MegaSonicHeroId } from '../game/types';
import { CpuAutoPlayToggle, useCpuAutoPlay } from './CpuAutoPlayToggle';
import type { AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { HeroPreviewCanvas } from './HeroPreviewCanvas';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';
import { buildModeGlassPanelStyle } from '../game/menuColorSystem';

const MS_ACCENT_HEX = '#3b82f6';
const MS_SECONDARY_HEX = '#22d3ee';

interface SideScrollShellProps {
  heroId: MegaSonicHeroId;
  difficulty: DifficultyId;
  startStage: number;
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
  onNextTrack: () => void;
  onBossCompendiumUpdated?: () => void;
  onExitToMenu: () => void;
}

export function SideScrollShell({
  heroId,
  difficulty,
  startStage,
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
  onNextTrack,
  onBossCompendiumUpdated,
  onExitToMenu,
}: SideScrollShellProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SideScrollEngine | null>(null);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const exitConfirmRef = useRef(false);
  exitConfirmRef.current = exitConfirmOpen;
  const [runNonce, setRunNonce] = useState(0);
  const [activeHeroId, setActiveHeroId] = useState<MegaSonicHeroId>(heroId);
  const [calmShake, setCalmShake] = useState(false);
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [hud, setHud] = useState<SideScrollHudSnapshot | null>(null);
  const hudStateRef = useRef<string>('PLAYING');
  hudStateRef.current = hud?.state ?? 'PLAYING';
  const [weaponWheelOpen, setWeaponWheelOpen] = useState(false);

  const isSideScrollActive = Boolean(
    !hud ||
      (hud.state !== 'STAGE_CLEAR' &&
        hud.state !== 'GAME_OVER' &&
        hud.state !== 'VICTORY'),
  );
  const clock = useGameClockControl({
    modeId: 'mega_sonic',
    paused: hud?.state === 'PAUSED',
    isRunActive: isSideScrollActive,
    demoMode,
    onAutoPause: () => {
      engineRef.current?.setPaused(true);
    },
    onSpeedChange: (next) => {
      engineRef.current?.setTimeScale(next);
    },
  });

  const audioRef = useRef<AudioEngine | null>(audio);
  const onBossUpdatedRef = useRef(onBossCompendiumUpdated);
  audioRef.current = audio;
  onBossUpdatedRef.current = onBossCompendiumUpdated;

  useEffect(() => {
    setActiveHeroId(heroId);
  }, [heroId]);

  useEffect(() => {
    engineRef.current?.setCalmShake(calmShake);
  }, [calmShake]);

  useEffect(() => {
    engineRef.current?.setReducedFlashing(reducedFlashing);
  }, [reducedFlashing]);

  useEffect(() => {
    engineRef.current?.setCpuControl(cpuEnabled);
  }, [cpuEnabled]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyR' && !e.repeat) {
        setWeaponWheelOpen((prev) => !prev);
      } else if (e.code === 'Escape' && !e.repeat) {
        const isPaused = hudStateRef.current === 'PAUSED';
        const isEnded =
          hudStateRef.current === 'STAGE_CLEAR' ||
          hudStateRef.current === 'GAME_OVER' ||
          hudStateRef.current === 'VICTORY';
        const action = resolveModeEscapeAction({
          hasNestedOverlay: weaponWheelOpen,
          exitConfirmOpen: exitConfirmRef.current,
          paused: isPaused,
          isRunActive: !isEnded,
          demoMode,
        });
        if (action === 'close_nested') {
          e.preventDefault();
          e.stopPropagation();
          setWeaponWheelOpen(false);
        } else if (action === 'cancel_exit_confirm') {
          e.preventDefault();
          e.stopPropagation();
          setExitConfirmOpen(false);
        } else if (action === 'exit') {
          e.preventDefault();
          e.stopPropagation();
          onExitToMenu();
        }
        // Let SideScrollEngine handle pause/resume toggle on Escape natively
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [weaponWheelOpen, demoMode, onExitToMenu]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SideScrollEngine({
      canvas,
      heroId: activeHeroId,
      difficulty,
      startStage,
      audio: audioRef.current,
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
      },
      onBossCompendiumUpdated: () => {
        onBossUpdatedRef.current?.();
      },
    });
    engine.setCalmShake(calmShake);
    engine.setReducedFlashing(reducedFlashing);
    engine.setCpuControl(cpuEnabled);
    engine.setTimeScale(clock.speedRef.current);
    engineRef.current = engine;
    document.body.dataset.state = 'playing';

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runNonce, activeHeroId, difficulty, startStage]);

  // Mirror simulation state onto body dataset for state parity
  useEffect(() => {
    if (!hud) {
      applyBodyGameState('playing');
      return;
    }
    if (hud.state === 'PAUSED') {
      applyBodyGameState('paused');
    } else if (hud.state === 'STAGE_CLEAR' || hud.state === 'GAME_OVER' || hud.state === 'VICTORY') {
      applyBodyGameState('gameover');
    } else {
      applyBodyGameState('playing');
    }
  }, [hud?.state]);

  useEffect(() => {
    return () => applyBodyGameState('title');
  }, []);

  const hpPct = hud ? Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100)) : 100;
  const fuelPct = hud
    ? Math.max(0, Math.min(100, (hud.flightFuel / Math.max(0.1, hud.maxFlightFuel)) * 100))
    : 100;
  const chargePct = hud ? Math.round(hud.chargeRatio * 100) : 0;
  const bossPct = hud?.bossHud
    ? Math.max(0, Math.min(100, (hud.bossHud.hp / Math.max(1, hud.bossHud.maxHp)) * 100))
    : 0;
  const parDiff = hud ? hud.stageElapsedSec - hud.parTimeSec : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#070b14] text-slate-100 select-none overflow-hidden font-sans"
      data-testid="mega-sonic-shell"
    >
      <ModeShellHeader
        modeTitle={activeHeroId === 'mega' ? 'Mega Boss Rush' : 'Sonic Boss Rush'}
        phaseLabel={
          hud
            ? `Stage ${hud.stageNumber} · ${formatSpeedrunTime(hud.stageElapsedSec)}`
            : `Stage ${startStage}`
        }
        demoMode={demoMode}
        paused={hud?.state === 'PAUSED'}
        canPause={Boolean(
          hud &&
            hud.state !== 'STAGE_CLEAR' &&
            hud.state !== 'GAME_OVER' &&
            hud.state !== 'VICTORY',
        )}
        onExit={() => {
          const isEnded =
            hud?.state === 'STAGE_CLEAR' ||
            hud?.state === 'GAME_OVER' ||
            hud?.state === 'VICTORY';
          if (!isEnded && !demoMode) {
            if (hud?.state !== 'PAUSED') engineRef.current?.togglePause();
            setExitConfirmOpen(true);
            return;
          }
          onExitToMenu();
        }}
        onTogglePause={() => engineRef.current?.togglePause()}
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
        helpModeId="mega_sonic"
        accentHex="#3b82f6"
        extraRightSlot={
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveHeroId((prev) => (prev === 'mega' ? 'sonic' : 'mega'));
                setRunNonce((n) => n + 1);
              }}
              className="h-9 rounded-lg border border-slate-700/90 bg-slate-900/90 px-2.5 text-xs font-semibold text-slate-200 cursor-pointer hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap"
              title="Switch playable hero"
            >
              {activeHeroId === 'mega' ? 'Switch: Sonic' : 'Switch: Mega'}
            </button>
            <button
              type="button"
              onClick={() => setWeaponWheelOpen((v) => !v)}
              className={`h-9 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                weaponWheelOpen
                  ? 'border-sky-400/75 bg-sky-500/20 text-sky-100'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-300 hover:border-slate-500'
              }`}
              title="Weapon Wheel (R)"
            >
              Wheel (R)
            </button>
            <button
              type="button"
              onClick={() => setCalmShake((v) => !v)}
              className={`h-9 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                calmShake
                  ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-300 hover:border-slate-500'
              }`}
              title="Toggle calm camera shake"
            >
              {calmShake ? 'Shake Off' : 'Shake On'}
            </button>
          </div>
        }
      />

      <div className="relative flex-1 min-h-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        data-testid="mega-sonic-canvas"
        className="w-full h-full block touch-none"
      />

      {/* Cinematic letterbox framing during Boss Section intro pause */}
      {hud?.bossIntroActive && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-black/85 z-10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-black/85 z-10" />
        </>
      )}

      {/* Perimeter HUD — Keeps >= 85% central gameplay unobstructed */}
      {hud && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 md:p-4">
          <div className="flex items-start justify-between gap-3 w-full">
            {/* Top-Left: Hero Vitals, Upgrade Level, Hold-Jump Flight Gauge & DBZ Ascension Tier */}
            <div
              className="w-72 sm:w-80 rounded-xl bg-[#0b1120]/90 border px-3.5 py-2.5 shadow-xl space-y-1.5"
              style={{ borderColor: `${hud.accentHex}88` }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-10 h-10 rounded-lg bg-slate-950/90 border shrink-0 flex items-center justify-center overflow-hidden"
                    style={{ borderColor: `${hud.accentHex}77` }}
                  >
                    <HeroPreviewCanvas
                      heroId={hud.hero.id}
                      size={40}
                      pose={hud.isFlying ? 'hover' : hud.onGrindRail ? 'grind' : 'idle'}
                      weaponLevel={hud.weaponLevel}
                      transformTier={hud.transformTier}
                      reducedFlashing={reducedFlashing}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-extrabold text-white truncate">
                      {hud.hero.name}
                    </div>
                    <div className="text-[11px] font-semibold text-sky-300 truncate">
                      {hud.weaponTitle}
                    </div>
                  </div>
                </div>
                <span
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold uppercase tracking-wider shrink-0"
                  style={{ color: hud.transformTier > 1 ? '#facc15' : '#cbd5e1' }}
                >
                  {hud.transformName}
                </span>
              </div>

              {/* HP Bar */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-300">
                  <span className="font-semibold text-emerald-300">HP</span>
                  <span>
                    {hud.hp} / {hud.maxHp}
                  </span>
                </div>
                <div className="h-2 w-full rounded bg-slate-950 border border-slate-800 overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-100"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: hpPct > 35 ? '#22c55e' : '#ef4444',
                    }}
                  />
                </div>
              </div>

              {/* Hold-Jump Flight Fuel + Charge Bar */}
              <div className="grid grid-cols-1 gap-1">
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                    <span className="flex items-center gap-1 text-sky-300 font-semibold">
                      <Wind className="w-3 h-3" />
                      Hold Jump Flight
                    </span>
                    <span>{hud.isFlying ? 'HOVERING' : `${Math.round(fuelPct)}%`}</span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-950 border border-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-[width] duration-75"
                      style={{ width: `${fuelPct}%` }}
                    />
                  </div>
                </div>

                {hud.hero.id === 'mega' && chargePct > 0 && (
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-amber-300">
                      <span className="flex items-center gap-1 font-semibold">
                        <Zap className="w-3 h-3" />
                        Buster Charge
                      </span>
                      <span>{chargePct >= 100 ? 'MAX CHARGE!' : `${chargePct}%`}</span>
                    </div>
                    <div className="h-1.5 w-full rounded bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-[width] duration-75"
                        style={{ width: `${chargePct}%` }}
                      />
                    </div>
                  </div>
                )}
                {/* Sonic Chao / Ring Shield Bank */}
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-num">
                    <span
                      className={
                        hud.ringShieldActive
                          ? 'flex items-center gap-1 text-amber-300 font-bold'
                          : 'flex items-center gap-1 text-slate-400 font-semibold'
                      }
                    >
                      <Shield className="w-3 h-3" />
                      Ring Shield {hud.onGrindRail ? '· GRIND!' : ''}
                    </span>
                    <span className={hud.ringShieldActive ? 'text-amber-200 font-bold' : 'text-slate-400'}>
                      {hud.ringBank}/{hud.ringShieldMax}
                      {hud.ringShieldActive ? ' ARMED' : ''}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-950 border border-slate-800 overflow-hidden">
                    <div
                      className={
                        hud.ringShieldActive
                          ? 'h-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-[width] duration-75'
                          : 'h-full bg-amber-600/60 transition-[width] duration-75'
                      }
                      style={{ width: `${Math.min(100, (hud.ringBank / Math.max(1, hud.ringShieldMax)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Top-Center: Active Boss HP Bar OR Stage Banner */}
            <div className="flex-1 max-w-md flex flex-col items-center gap-2 min-w-0">
              {hud.bossHud ? (
                <div
                  className="w-full rounded-xl bg-[#110a12]/92 border-2 px-3.5 py-2 shadow-2xl"
                  style={{ borderColor: hud.bossHud.accentHex }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-display font-extrabold text-white truncate flex items-center gap-1.5">
                      <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      {hud.bossHud.name}
                    </span>
                    <span className="font-mono-num text-[11px] text-rose-200 shrink-0">
                      {hud.bossHud.hp} / {hud.bossHud.maxHp}
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 w-full rounded bg-slate-950 border border-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-[width] duration-75"
                      style={{ width: `${bossPct}%` }}
                    />
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400 truncate">
                    {hud.bossHud.subtitle}
                  </div>
                </div>
              ) : (
                <div className="w-64 sm:w-72 rounded-lg bg-[#0b1120]/85 border border-slate-700/80 px-3 py-1.5 text-center shadow-lg space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 truncate">
                    Act {hud.stageNumber} / {hud.totalStages} · {hud.stageTitle}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">{hud.stageSubtitle}</div>
                  <div className="space-y-0.5 pt-0.5">
                    <div className="h-1.5 w-full rounded bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-100"
                        style={{
                          width: `${Math.round(hud.stageProgress * 100)}%`,
                          backgroundColor: hud.accentHex,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono-num text-slate-400">
                      <span>START</span>
                      <span>{Math.round(hud.stageProgress * 100)}% TO BOSS GATE</span>
                      <span className="text-rose-300">BOSS</span>
                    </div>
                  </div>
                </div>
              )}

              {hud.banner && (
                <div
                  className="rounded-lg bg-slate-950/92 border px-4 py-1.5 text-center shadow-xl"
                  style={{ borderColor: hud.banner.color }}
                >
                  <div className="font-display text-sm font-extrabold text-white">
                    {hud.banner.title}
                  </div>
                  <div className="text-[11px] text-slate-300">{hud.banner.subtitle}</div>
                </div>
              )}
            </div>

            {/* Top-Right: Speedrunner Timers, Score, Kills & Quick Utility Buttons */}
            <div className="flex flex-col items-end gap-1.5">
              <div className="w-64 sm:w-72 rounded-xl bg-[#0b1120]/90 border border-slate-700/90 px-3.5 py-2.5 shadow-xl">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Timer className="w-3 h-3 text-sky-400" />
                    Speedrun Timer
                  </span>
                  <span
                    data-testid="mega-sonic-run-timer"
                    className="font-mono-num text-lg font-extrabold text-white leading-none"
                  >
                    {formatSpeedrunTime(hud.runElapsedSec)}
                  </span>
                </div>

                <div className="mt-1 flex items-center justify-between text-[11px] font-mono-num text-slate-300">
                  <span>Split: {formatSpeedrunTime(hud.stageElapsedSec)}</span>
                  <span className={parDiff <= 0 ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                    Par {hud.parTimeSec}s ({parDiff <= 0 ? '' : '+'}
                    {parDiff.toFixed(1)}s)
                  </span>
                </div>
                {hud.ghostPbSec !== null && hud.ghostDeltaSec !== null && (
                  <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono-num">
                    <span className="text-sky-300">PB Ghost: {formatSpeedrunTime(hud.ghostPbSec)}</span>
                    <span className={hud.ghostDeltaSec <= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                      {hud.ghostDeltaSec <= 0 ? '' : '+'}
                      {hud.ghostDeltaSec.toFixed(2)}s
                    </span>
                  </div>
                )}

                <div className="mt-1.5 pt-1.5 border-t border-slate-800 grid grid-cols-3 gap-1 text-center font-mono-num">
                  <div>
                    <div className="text-[9px] uppercase text-slate-400">Score</div>
                    <div className="text-xs font-bold text-amber-300">
                      {hud.score.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-slate-400">Kills</div>
                    <div className="text-xs font-bold text-white">{hud.kills}</div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-slate-400">Combo</div>
                    <div className="text-xs font-bold text-sky-300">{hud.combo}x</div>
                  </div>
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                {hud.stolenWeaponCount > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setWeaponWheelOpen((prev) => !prev);
                    }}
                    title="Open Master Weapon Wheel (R) · Q / E to cycle"
                    className="h-8 px-2.5 flex items-center gap-1.5 rounded-lg bg-[#0b1120]/90 border text-[11px] font-bold cursor-pointer max-w-[175px]"
                    style={{
                      borderColor: hud.activeStolenWeapon?.color ?? '#38bdf8',
                      color: hud.activeStolenWeapon?.color ?? '#bae6fd',
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {hud.activeStolenWeapon ? hud.activeStolenWeapon.name : 'STD'} ({hud.stolenWeaponCount}) · R
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setCalmShake((prev) => !prev);
                  }}
                  aria-label={calmShake ? 'Enable Screen Shake' : 'Reduce Screen Shake'}
                  title={calmShake ? 'Screen Shake: Off (Calm)' : 'Screen Shake: On'}
                  className={`h-8 px-2 flex items-center gap-1 rounded-lg bg-[#0b1120]/90 border text-[11px] font-semibold cursor-pointer ${
                    calmShake
                      ? 'border-emerald-500/70 text-emerald-300'
                      : 'border-slate-700 hover:border-sky-400 text-slate-200'
                  }`}
                >
                  <span>{calmShake ? 'Calm Shake' : 'Shake On'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Safe Margin Control Hint */}
          <div className="flex items-center justify-between text-[11px] text-slate-300/90 px-1">
            <div className="bg-[#0b1120]/75 border border-slate-800/90 rounded-md px-2.5 py-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span>A/D or Arrows Move</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Hold Space/W Fly &amp; Hover</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                {hud.hero.id === 'mega'
                  ? 'J / F Buster (Hold Charge)'
                  : 'J / F Spin-Homing · Jump Stomp'}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Shift Dash</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Esc / P Pause</span>
            </div>
            <div className="bg-[#0b1120]/75 border border-slate-800/90 rounded-md px-2.5 py-1 font-mono-num text-amber-200 flex items-center gap-2.5">
              <span>Props: {hud.propsBroken}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Coins: {hud.coinsCollected}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Bosses Slain: {hud.bossesSlain} / {hud.totalStages}</span>
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR SPEEDRUN SPLIT MODAL */}
      {hud?.state === 'STAGE_CLEAR' && hud.lastClear && (
        <div
          data-sv-menu-overlay="true"
          data-gamepad-autofocus="true"
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050812]/72 backdrop-blur-sm"
        >
          <div
            style={buildModeGlassPanelStyle(MS_ACCENT_HEX, { secondaryHex: MS_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-lg rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${MS_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Act {hud.lastClear.stageNumber} / {hud.totalStages} Cleared
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                  {hud.lastClear.bossName} Defeated!
                </h2>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/70 text-center">
                <div className="text-[10px] uppercase text-amber-200 font-bold">Rank</div>
                <div className="font-display text-2xl font-black text-amber-300 leading-none">
                  {hud.lastClear.rank}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Stage Split</div>
                <div className="font-mono-num text-lg font-extrabold text-white mt-0.5">
                  {formatSpeedrunTime(hud.lastClear.clearTimeSec)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Par Delta</div>
                <div
                  className={`font-mono-num text-lg font-extrabold mt-0.5 ${
                    hud.lastClear.parDeltaSec <= 0 ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {hud.lastClear.parDeltaSec <= 0 ? '' : '+'}
                  {hud.lastClear.parDeltaSec.toFixed(2)}s
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Stage Bonus</div>
                <div className="font-mono-num text-lg font-extrabold text-sky-300 mt-0.5">
                  +{hud.lastClear.scoreEarned.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-950/85 border border-slate-800 px-3 py-2 text-xs">
              <span className="text-sky-300 font-semibold">{hud.weaponTitle}</span>
              <span className="font-mono-num text-emerald-300 font-semibold">
                HP {hud.hp} / {hud.maxHp}
              </span>
            </div>

            {hud.recentSplits.length > 0 && (
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 space-y-1.5 max-h-36 overflow-y-auto">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Recent Speedrun Splits
                </div>
                {hud.recentSplits.slice(0, 5).map((sp) => (
                  <div
                    key={sp.stageNumber}
                    className="flex items-center justify-between text-xs font-mono-num text-slate-300"
                  >
                    <span className="truncate pr-2">
                      Act {String(sp.stageNumber).padStart(3, '0')} · {sp.bossName}
                    </span>
                    <span className="shrink-0 flex items-center gap-2">
                      <span>{formatSpeedrunTime(sp.clearTimeSec)}</span>
                      <span className="text-amber-300 font-bold">{sp.rank}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              data-start="true"
              data-gamepad-initial="true"
              onClick={() => engineRef.current?.advanceToNextStage()}
              className="sv-btn-bevel w-full py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              <span>Next Boss Stage (Act {hud.stageNumber + 1}) · Space / Enter</span>
            </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Switch-Glass Pause Overlay */}
      <ModePauseOverlay
        open={hud?.state === 'PAUSED'}
        modeTitle="Mega & Sonic Boss Rush"
        accentHex={MS_ACCENT_HEX}
        phaseLabel={
          hud
            ? `Act ${hud.stageNumber}/${hud.totalStages} · ${formatSpeedrunTime(hud.runElapsedSec)} · ${hud.score.toLocaleString()} PTS`
            : undefined
        }
        isRunActive={true}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => engineRef.current?.togglePause()}
        onRestart={() => engineRef.current?.restartRun()}
        restartLabel="Restart Run"
        onExit={() => {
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
        onNextTrack={onNextTrack}
        reducedFlashing={reducedFlashing}
        onToggleReducedFlashing={onToggleReducedFlashing}
      />

      {/* GAME OVER / VICTORY SPEEDRUN SUMMARY MODAL */}
      {(hud?.state === 'GAME_OVER' || hud?.state === 'VICTORY') && (
        <div
          data-sv-menu-overlay="true"
          data-gamepad-autofocus="true"
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050812]/78 backdrop-blur-sm"
        >
          <div
            style={buildModeGlassPanelStyle(hud.victory ? '#facc15' : '#f87171', {
              secondaryHex: MS_ACCENT_HEX,
            }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-lg rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${hud.victory ? '#facc15' : '#f87171'} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                    hud.victory ? 'text-amber-300' : 'text-rose-400'
                  }`}
                >
                  {hud.victory ? <Trophy className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
                  {hud.victory ? `All ${hud.totalStages} Boss Stages Conquered!` : 'Speedrun Terminated'}
                </p>
                <h2 className="font-display text-3xl font-extrabold text-white mt-0.5">
                  {hud.victory ? 'BOSS RUSH VICTORY' : 'RUN OVER'}
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-xs font-semibold text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {hud.transformName}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Act Reached</div>
                <div className="font-mono-num text-lg font-extrabold text-white">
                  {hud.stageNumber} / {hud.totalStages}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Total Time</div>
                <div className="font-mono-num text-lg font-extrabold text-sky-300">
                  {formatSpeedrunTime(hud.runElapsedSec)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Final Score</div>
                <div className="font-mono-num text-lg font-extrabold text-amber-300">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                <div className="text-[10px] uppercase text-slate-400">Slimes / Bosses</div>
                <div className="font-mono-num text-lg font-extrabold text-emerald-300">
                  {hud.kills} / {hud.bossesSlain}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono-num bg-slate-950/75 border border-slate-800 rounded-lg px-3 py-2">
              <span>Best Act: {hud.bestStage} / {hud.totalStages}</span>
              <span>Highest Lv.: {hud.bestLevel}</span>
              <span>Coins: {hud.coinsCollected}</span>
              <span>Best Score: {hud.bestScore.toLocaleString()}</span>
              <span>
                Fastest Stage:{' '}
                {hud.fastestStageSec > 0 ? formatSpeedrunTime(hud.fastestStageSec) : '--'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['mega', 'sonic'] as MegaSonicHeroId[]).map((hid) => (
                <button
                  key={hid}
                  type="button"
                  onClick={() => {
                    setActiveHeroId(hid);
                    setRunNonce((n) => n + 1);
                  }}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                    activeHeroId === hid
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <HeroPreviewCanvas
                    heroId={hid}
                    size={32}
                    pose={activeHeroId === hid ? (hid === 'sonic' ? 'peel_out' : 'victory') : 'idle'}
                    reducedFlashing={reducedFlashing}
                  />
                  <span>{hid === 'mega' ? 'Run as Mega Striker' : 'Run as Sonic Dasher'}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                data-start="true"
                data-gamepad-initial="true"
                onClick={() => setRunNonce((n) => n + 1)}
                className="sv-btn-bevel py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Run Again</span>
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="py-3 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Shield className="w-4 h-4" />
                <span>Return to Menu</span>
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
      {/* MASTER WEAPON WHEEL OVERLAY (R / Click HUD Pill) */}
      {hud && weaponWheelOpen && hud.stolenWeaponCount > 0 && hud.state === 'RUNNING' && (
        <div
          data-sv-menu-overlay="true"
          data-gamepad-autofocus="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#050812]/66 backdrop-blur-sm p-4"
          onClick={() => setWeaponWheelOpen(false)}
        >
          <div
            style={buildModeGlassPanelStyle(MS_ACCENT_HEX, { secondaryHex: MS_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-lg rounded-2xl border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${MS_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                  Master Weapon Wheel
                </div>
                <div className="font-display text-lg font-extrabold text-white">
                  {hud.stolenWeaponCount} Boss Weapon{hud.stolenWeaponCount === 1 ? '' : 's'} Equipped
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWeaponWheelOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Close (R / Esc)
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
              <button
                type="button"
                data-gamepad-initial={hud.activeStolenIdx === -1 ? 'true' : undefined}
                onClick={() => {
                  engineRef.current?.selectStolenWeapon(-1);
                  setWeaponWheelOpen(false);
                }}
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  hud.activeStolenIdx === -1
                    ? 'bg-sky-500/20 border-sky-300 text-white'
                    : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:border-sky-400'
                }`}
              >
                <div className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">
                  Standard
                </div>
                <div className="text-xs font-extrabold truncate mt-0.5">{hud.hero.name}</div>
                <div className="text-[10px] text-slate-400 font-mono-num">Base Lv.{hud.weaponLevel}</div>
              </button>
              {hud.stolenWeapons.map((wep, idx) => (
                <button
                  key={wep.id}
                  type="button"
                  data-gamepad-initial={hud.activeStolenIdx === idx ? 'true' : undefined}
                  onClick={() => {
                    engineRef.current?.selectStolenWeapon(idx);
                    setWeaponWheelOpen(false);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    hud.activeStolenIdx === idx
                      ? 'bg-slate-800 text-white ring-1 ring-white/50'
                      : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:border-slate-400'
                  }`}
                  style={{
                    borderColor: hud.activeStolenIdx === idx ? wep.color : undefined,
                  }}
                >
                  <div
                    className="text-[10px] uppercase tracking-wider font-bold truncate"
                    style={{ color: wep.color }}
                  >
                    {wep.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{wep.bossName}</div>
                  <div className="text-[10px] font-mono-num text-slate-300 mt-1">
                    {Math.round(wep.damageMult * 100)}% DMG
                    {wep.bonusPierce > 0 ? ` · P+${wep.bonusPierce}` : ''}
                    {wep.extraProjectiles > 0 ? ` · +${wep.extraProjectiles}` : ''}
                  </div>
                </button>
              ))}
            </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
