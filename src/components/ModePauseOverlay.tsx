import {
  ArrowLeft,
  EyeOff,
  Gauge,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  MODE_GAME_SPEEDS,
  formatModeSpeed,
  loadPreferredModeSpeed,
  resolveModeExitLabel,
  savePreferredModeSpeed,
  shouldConfirmModeExit,
  type ModeGameSpeed,
  type ModePauseReason,
  type ModeSpeedSupport,
} from '../game/modeShellChrome';
import type { AudioVolumesPatch } from './VolumeControlButton';
import { buildModeGlassPanelStyle } from '../game/menuColorSystem';

/** Lightweight persisted game-speed preference hook shared across mode shells. */
export function useModeSpeedPreference(): [ModeGameSpeed, (next: ModeGameSpeed) => void] {
  const [speed, setSpeed] = useState<ModeGameSpeed>(() => loadPreferredModeSpeed());
  const updateSpeed = (next: ModeGameSpeed) => {
    const saved = savePreferredModeSpeed(next);
    setSpeed(saved);
  };
  return [speed, updateSpeed];
}

export interface ModePauseOverlayProps {
  open: boolean;
  modeTitle: string;
  phaseLabel?: string;
  /** True when an active match/run is underway (gates inline abandon confirmation). */
  isRunActive: boolean;
  /** Optional reason gameplay paused (surfaces a calm note on auto-pause). */
  pauseReason?: ModePauseReason;
  demoMode?: boolean;
  exitLabel?: string;
  /** Controlled inline exit confirmation state (optional so Escape handler in parent can cancel it). */
  exitConfirmOpen?: boolean;
  onExitConfirmChange?: (open: boolean) => void;
  /** Primary actions */
  onResume: () => void;
  onRestart?: () => void;
  restartLabel?: string;
  onExit: () => void;
  /** Game speed selector */
  speedValue: ModeGameSpeed;
  speedSupport: ModeSpeedSupport;
  availableSpeeds?: readonly ModeGameSpeed[];
  onChangeSpeed: (next: ModeGameSpeed) => void;
  /** Audio mixer */
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onNextTrack?: () => void;
  /** Accessibility */
  reducedFlashing: boolean;
  onToggleReducedFlashing?: () => void;
  /** Optional mode color accent matching ModeShellHeader */
  accentHex?: string;
  /** Strictly flat matte construction-paper surface for South Park mode */
  isMatte?: boolean;
}

const DEFAULT_MASTER = 0.85;
const DEFAULT_MUSIC = 0.8;
const DEFAULT_SFX = 0.85;

function clamp01(val: number | undefined, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function toPct(val: number): number {
  return Math.round(clamp01(val, 0) * 100);
}

/**
 * Shared Nintendo Switch–inspired glass Pause Overlay for standalone modes
 * and Boss Training Lab.
 *
 * Includes:
 * - Dominant Resume button (receives initial focus when opened)
 * - Game Speed selector (0.5× / 0.75× / 1× / 1.5× / 2×) with honest Phase 2 status note
 * - Global Audio mixer (Mute, Master, Music, SFX, optional Next Track)
 * - Global Reduced Flashing toggle
 * - Optional Restart button
 * - Frictionless Exit (inline Cancel / Abandon & Exit confirmation only when abandoning an active run)
 */
export function ModePauseOverlay({
  open,
  modeTitle,
  phaseLabel,
  isRunActive,
  pauseReason = null,
  demoMode = false,
  exitLabel,
  exitConfirmOpen: controlledConfirm,
  onExitConfirmChange,
  onResume,
  onRestart,
  restartLabel = 'Restart',
  onExit,
  speedValue,
  speedSupport,
  availableSpeeds = MODE_GAME_SPEEDS,
  onChangeSpeed,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  onToggleMute,
  onChangeVolumes,
  onNextTrack,
  reducedFlashing,
  onToggleReducedFlashing,
  accentHex = '#38bdf8',
  isMatte = false,
}: ModePauseOverlayProps) {
  const [internalConfirm, setInternalConfirm] = useState(false);
  const confirmOpen = controlledConfirm ?? internalConfirm;
  const setConfirmOpen = (next: boolean) => {
    if (onExitConfirmChange) onExitConfirmChange(next);
    else setInternalConfirm(next);
  };

  const resumeBtnRef = useRef<HTMLButtonElement | null>(null);
  const cancelConfirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmOpen(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      resumeBtnRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    if (open && confirmOpen) {
      cancelConfirmRef.current?.focus();
    }
  }, [open, confirmOpen]);

  if (!open) return null;

  const resolvedExitLabel = resolveModeExitLabel({ demoMode, exitLabel });
  const needsConfirm = shouldConfirmModeExit(isRunActive, demoMode);
  const safeMaster = clamp01(masterVolume, DEFAULT_MASTER);
  const safeMusic = clamp01(musicVolume, DEFAULT_MUSIC);
  const safeSfx = clamp01(sfxVolume, DEFAULT_SFX);
  const hasMixer = typeof onChangeVolumes === 'function';

  const handleSlider = (key: 'masterVolume' | 'musicVolume' | 'sfxVolume', raw: string) => {
    if (!onChangeVolumes) return;
    const next = Math.max(0, Math.min(1, Number(raw) / 100));
    if (key === 'masterVolume' && next > 0 && muted) {
      onChangeVolumes({ masterVolume: next, muted: false });
      return;
    }
    onChangeVolumes({ [key]: next });
  };

  const handleExitClick = () => {
    if (needsConfirm) {
      setConfirmOpen(true);
      return;
    }
    onExit();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${modeTitle} paused`}
      data-sv-menu-overlay="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !confirmOpen) {
          onResume();
        }
      }}
      className={`fixed inset-0 z-[110] flex items-center justify-center p-4 ${
        isMatte ? 'bg-[#0b0f17]/82' : 'bg-[#03050a]/72 backdrop-blur-sm'
      }`}
    >
      <div
        style={buildModeGlassPanelStyle(accentHex, { isMatte, borderAlpha: '52' })}
        className={`sv-home-atmosphere sv-surface-glass sv-panel-enter w-full max-w-md overflow-hidden rounded-2xl border text-slate-100 ${
          isMatte ? 'bg-[#171f2b]' : 'sv-gallery-wash'
        }`}
      >
        {!isMatte && (
          <div
            className="h-0.5 w-full"
            style={{
              backgroundImage: `linear-gradient(90deg, transparent 0%, ${accentHex} 50%, transparent 100%)`,
            }}
            aria-hidden="true"
          />
        )}
        <div className="p-5 sm:p-6">
        {/* Heading */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800/90">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white leading-none">
              Paused
            </h2>
            {pauseReason === 'unfocused' && (
              <p className="mt-1.5 text-xs font-medium text-sky-200/85">
                Paused — tab unfocused
              </p>
            )}
            <p className="mt-1.5 flex items-center gap-2 text-xs sm:text-sm text-slate-400 truncate">
              <span className="truncate">{modeTitle}</span>
              {phaseLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-slate-300 whitespace-nowrap">
                    {phaseLabel}
                  </span>
                </>
              )}
            </p>
          </div>
          <span className="font-mono-num text-[11px] font-medium text-slate-500 whitespace-nowrap pt-1">
            Esc
          </span>
        </div>

        {/* Primary Focal Action */}
        <button
          ref={resumeBtnRef}
          type="button"
          onClick={onResume}
          style={
            isMatte
              ? undefined
              : {
                  borderColor: `${accentHex}cc`,
                  backgroundColor: `${accentHex}2e`,
                }
          }
          className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold text-white cursor-pointer transition-colors duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
            isMatte ? 'border-slate-500 bg-slate-700 hover:bg-slate-600' : ''
          }`}
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Resume</span>
        </button>

        {/* Controls List (hairline dividers, no nested boxed cards) */}
        <div className="mt-4 divide-y divide-slate-800/80">
          {/* Game Speed */}
          <div className="py-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Gauge className="h-4 w-4 text-slate-400" />
                <span>Game Speed</span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap">
                {speedSupport === 'locked'
                  ? 'Locked 1× · Music Sync'
                  : speedSupport === 'live'
                    ? `Live · ${formatModeSpeed(speedValue)}`
                    : `Saved · ${formatModeSpeed(speedValue)}`}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-950/90 p-1">
              {MODE_GAME_SPEEDS.map((step) => {
                const locked = speedSupport === 'locked';
                const supported = locked ? step === 1 : availableSpeeds.includes(step);
                const active = locked ? step === 1 : speedValue === step;
                return (
                  <button
                    key={step}
                    type="button"
                    disabled={!supported || locked}
                    onClick={() => {
                      if (!locked) onChangeSpeed(step);
                    }}
                    aria-pressed={active}
                    className={`h-8 rounded-lg font-mono-num text-xs font-semibold transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-400 ${
                      !supported
                        ? 'cursor-not-allowed text-slate-600'
                        : locked
                          ? 'cursor-default bg-slate-800/80 text-slate-300'
                          : active
                            ? speedSupport === 'live'
                              ? 'cursor-pointer bg-sky-500/25 text-sky-100'
                              : 'cursor-pointer bg-slate-700/85 text-white'
                            : 'cursor-pointer text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                    }`}
                  >
                    {formatModeSpeed(step)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio Mix */}
          <div className="py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-300" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-300" />
                )}
                <span>Audio</span>
              </div>
              <div className="flex items-center gap-1.5">
                {onNextTrack && (
                  <button
                    type="button"
                    onClick={onNextTrack}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    <span>Next Track</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={muted}
                  className={`inline-flex h-8 items-center rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    muted
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30'
                      : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
                  }`}
                >
                  {muted ? 'Unmute' : 'Sound On'}
                </button>
              </div>
            </div>

            {hasMixer && (
              <div className="mt-3 space-y-2.5">
                <label className="grid grid-cols-[54px_1fr_38px] items-center gap-2.5 text-xs">
                  <span className="text-slate-300 font-medium">Master</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={muted ? 0 : toPct(safeMaster)}
                    onChange={(e) => handleSlider('masterVolume', e.target.value)}
                    aria-label="Master Volume"
                    className="w-full"
                  />
                  <span className="font-mono-num text-[11px] text-right text-slate-400">
                    {muted ? '0%' : `${toPct(safeMaster)}%`}
                  </span>
                </label>

                <label className="grid grid-cols-[54px_1fr_38px] items-center gap-2.5 text-xs">
                  <span className="text-slate-300 font-medium">Music</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={toPct(safeMusic)}
                    onChange={(e) => handleSlider('musicVolume', e.target.value)}
                    aria-label="Music Volume"
                    className="w-full"
                  />
                  <span className="font-mono-num text-[11px] text-right text-slate-400">
                    {toPct(safeMusic)}%
                  </span>
                </label>

                <label className="grid grid-cols-[54px_1fr_38px] items-center gap-2.5 text-xs">
                  <span className="text-slate-300 font-medium">SFX</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={toPct(safeSfx)}
                    onChange={(e) => handleSlider('sfxVolume', e.target.value)}
                    aria-label="SFX Volume"
                    className="w-full"
                  />
                  <span className="font-mono-num text-[11px] text-right text-slate-400">
                    {toPct(safeSfx)}%
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Reduced Flashing */}
          {onToggleReducedFlashing && (
            <div className="py-3.5">
              <button
                type="button"
                onClick={onToggleReducedFlashing}
                aria-pressed={reducedFlashing}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-1 py-1 text-left cursor-pointer transition-colors hover:bg-slate-900/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EyeOff
                    className={`h-4 w-4 shrink-0 ${
                      reducedFlashing ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100">Reduced Flashing</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Soften strobes, screen flashes, and shakes
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono-num text-xs font-semibold whitespace-nowrap ${
                    reducedFlashing ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {reducedFlashing ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions: Restart + Frictionless / Confirmed Exit */}
        <div className="mt-4 pt-4 border-t border-slate-800/90">
          {confirmOpen ? (
            <div className="space-y-2.5">
              <p className="text-center text-xs text-slate-300">
                Abandon current run and return to {resolvedExitLabel}?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  ref={cancelConfirmRef}
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-100 cursor-pointer transition-colors hover:border-slate-500 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  Keep Playing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    onExit();
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-rose-400/70 bg-rose-500/20 px-3 text-xs font-bold text-rose-100 cursor-pointer transition-colors hover:bg-rose-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
                >
                  Abandon &amp; Exit
                </button>
              </div>
            </div>
          ) : (
            <div className={`grid gap-2 ${onRestart ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {onRestart && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    onRestart();
                  }}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-semibold text-slate-100 cursor-pointer transition-colors hover:border-slate-500 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{restartLabel}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExitClick}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-semibold text-slate-200 cursor-pointer transition-colors hover:border-rose-400/60 hover:bg-rose-500/12 hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{demoMode ? 'Exit Demo' : `Exit to ${resolvedExitLabel}`}</span>
              </button>
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
