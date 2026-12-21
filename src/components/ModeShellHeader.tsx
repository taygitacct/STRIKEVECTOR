import { ArrowLeft, Gauge, HelpCircle, Pause, Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { getModeControlsGuide } from '../game/modeControlsData';
import {
  formatModeSpeed,
  resolveModeExitLabel,
  type ModeGameSpeed,
  type ModeSpeedId,
  type ModeSpeedSupport,
} from '../game/modeShellChrome';
import { CpuAutoPlayToggle } from './CpuAutoPlayToggle';
import { ModeControlsPopover } from './ModeControlsPopover';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';

export interface ModeShellHeaderProps {
  /** Primary display title shown in the center zone. */
  modeTitle: string;
  /** Quiet unboxed status/phase text shown beside the title (e.g. "Wave 3", "Round 2", "Sandbox"). */
  phaseLabel?: string;
  /** Optional override for the left return button label (default "Menu", "Exit Demo" in demoMode). */
  exitLabel?: string;
  demoMode?: boolean;
  /** Whether the mode is currently paused. */
  paused: boolean;
  /** Whether pausing is currently available (typically true during active runs or sandboxes). */
  canPause?: boolean;
  /** Fires when clicking the left return button. */
  onExit: () => void;
  /** Fires when clicking Pause / Resume. */
  onTogglePause?: () => void;
  /** Optional discrete game speed display/action. */
  speedValue?: ModeGameSpeed;
  speedSupport?: ModeSpeedSupport;
  /** Cycles live speed (when live) or opens Pause Overlay so the user can adjust speed. */
  onSpeedClick?: () => void;
  /** Optional CPU Auto-Play toggle integration. */
  cpuAutoPlay?: boolean;
  onToggleCpuAutoPlay?: (next: boolean) => void;
  cpuCompact?: boolean;
  cpuDisabled?: boolean;
  /** Global audio mix props routed to VolumeControlButton. */
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  /** Optional quick-help / controls trigger (Phase 4). Overrides built-in popover when provided. */
  onOpenHelp?: () => void;
  helpLabel?: string;
  /** Enables built-in Switch-glass Quick-Help popover (`ModeControlsPopover`) for this mode. */
  helpModeId?: ModeSpeedId;
  /** Optional adaptive mode accent hex for subtle hairline identity (ignored in flat matte contexts). */
  accentHex?: string;
  /** Optional compact mode-specific header content (e.g. Training Lab boss selector or floor counter). */
  extraCenterSlot?: ReactNode;
  extraRightSlot?: ReactNode;
  /** Optional override classes for the outer header element. */
  className?: string;
}

/**
 * Shared Nintendo Switch–inspired glass top bar for standalone game modes
 * and Boss Training Lab.
 *
 * Layout contract (single row, 48px desktop height):
 * - Left:   Return button (← Menu / Gallery / Exit Demo) + Pause/Resume
 * - Center: Mode title · quiet unboxed phase label (+ optional compact slot)
 * - Right:  Speed readout | CPU toggle | VolumeControlButton | Help (?)
 */
export function ModeShellHeader({
  modeTitle,
  phaseLabel,
  exitLabel,
  demoMode = false,
  paused,
  canPause = true,
  onExit,
  onTogglePause,
  speedValue = 1,
  speedSupport = 'live',
  onSpeedClick,
  cpuAutoPlay,
  onToggleCpuAutoPlay,
  cpuCompact = true,
  cpuDisabled = false,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  onToggleMute,
  onChangeVolumes,
  onOpenHelp,
  helpLabel = 'Controls & Help',
  helpModeId,
  accentHex,
  extraCenterSlot,
  extraRightSlot,
  className = '',
}: ModeShellHeaderProps) {
  const [helpOpen, setHelpOpen] = useState(false);
  const resolvedExitLabel = resolveModeExitLabel({ demoMode, exitLabel });
  const isLocked = speedSupport === 'locked';
  const isLiveBoosted = speedSupport === 'live' && speedValue !== 1;
  const speedTitle = isLocked
    ? 'Locked at 1× for music sync'
    : speedSupport === 'live'
      ? `Game speed: ${formatModeSpeed(speedValue)} (click to cycle)`
      : `Saved speed preference: ${formatModeSpeed(speedValue)}`;
  const builtInGuide = !onOpenHelp && helpModeId ? getModeControlsGuide(helpModeId) : null;
  const showHelpButton = Boolean(onOpenHelp || builtInGuide);
  const headerStyle = accentHex
    ? ({ borderBottomColor: `${accentHex}44` } as React.CSSProperties)
    : undefined;

  return (
    <>
      <header
        style={headerStyle}
        className={`sv-surface-glass relative z-30 flex h-12 min-h-[48px] w-full shrink-0 items-center justify-between gap-2 sm:gap-4 border-b border-slate-800/90 bg-[#070a12]/92 px-2.5 sm:px-4 text-slate-100 backdrop-blur-md ${className}`}
      >
        {/* Left Zone: Return + Pause */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onExit();
            }}
            aria-label={`Back to ${resolvedExitLabel}`}
            title={demoMode ? 'Exit Demo Mode' : `Return to ${resolvedExitLabel}`}
            className="inline-flex h-9 min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700/90 bg-slate-900/90 px-2.5 sm:px-3 text-xs font-semibold text-slate-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:border-slate-500 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            <span>{resolvedExitLabel}</span>
          </button>

          {canPause && onTogglePause && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label={paused ? 'Resume game' : 'Pause game'}
              aria-pressed={paused}
              title={paused ? 'Resume (Esc)' : 'Pause (Esc)'}
              className={`inline-flex h-9 min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                paused
                  ? 'border-sky-400/80 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
              }`}
            >
              {paused ? (
                <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
              ) : (
                <Pause className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">{paused ? 'Resume' : 'Pause'}</span>
            </button>
          )}
        </div>

        {/* Center Zone: Mode Title + quiet unboxed metadata */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden px-1">
          {accentHex && (
            <span
              aria-hidden="true"
              className="hidden sm:inline-block h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: accentHex }}
            />
          )}
          <span className="font-display text-base sm:text-lg font-bold tracking-wide text-white truncate whitespace-nowrap">
            {modeTitle}
          </span>
          {phaseLabel && (
            <>
              <span aria-hidden="true" className="hidden md:inline text-slate-600 shrink-0">
                ·
              </span>
              <span className="hidden md:inline font-mono-num tabular-nums text-xs font-medium text-slate-300 truncate whitespace-nowrap">
                {phaseLabel}
              </span>
            </>
          )}
          {extraCenterSlot && (
            <div className="hidden lg:flex items-center gap-2 shrink-0 ml-1">
              {extraCenterSlot}
            </div>
          )}
        </div>

        {/* Right Zone: Speed | Extra | CPU | Volume | Help */}
        <div className="flex items-center gap-1.5 shrink-0">
          {extraRightSlot}

          {(onSpeedClick || isLocked) && (
            <button
              type="button"
              tabIndex={-1}
              disabled={isLocked}
              onClick={(e) => {
                e.currentTarget.blur();
                if (!isLocked) onSpeedClick?.();
              }}
              aria-label={speedTitle}
              title={speedTitle}
              className={`inline-flex h-9 min-h-[36px] items-center gap-1 rounded-lg border px-2 font-mono-num tabular-nums text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                isLocked
                  ? 'cursor-default border-slate-800 bg-slate-900/55 text-slate-500'
                  : isLiveBoosted
                    ? 'cursor-pointer border-sky-400/75 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                    : speedSupport === 'saved_phase2'
                      ? 'cursor-pointer border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      : 'cursor-pointer border-slate-700/90 bg-slate-900/90 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
              }`}
            >
              <Gauge className="h-3.5 w-3.5 shrink-0" />
              <span>{formatModeSpeed(isLocked ? 1 : speedValue)}</span>
            </button>
          )}

          {typeof cpuAutoPlay === 'boolean' && onToggleCpuAutoPlay && (
            <CpuAutoPlayToggle
              enabled={cpuAutoPlay}
              onToggle={onToggleCpuAutoPlay}
              compact={cpuCompact}
              disabled={cpuDisabled}
              className="!h-9"
            />
          )}

          <VolumeControlButton
            muted={muted}
            masterVolume={masterVolume}
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            onToggleMute={onToggleMute}
            onChangeVolumes={onChangeVolumes}
            compact
            buttonClassName="h-9"
          />

          {showHelpButton && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                if (onOpenHelp) onOpenHelp();
                else setHelpOpen((prev) => !prev);
              }}
              aria-label={helpLabel}
              aria-expanded={builtInGuide ? helpOpen : undefined}
              title={helpLabel}
              className={`inline-flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                helpOpen
                  ? 'border-sky-400/80 bg-sky-500/20 text-sky-100'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-300 hover:border-slate-500 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {builtInGuide && (
        <ModeControlsPopover
          open={helpOpen}
          guide={builtInGuide}
          onClose={() => setHelpOpen(false)}
        />
      )}
    </>
  );
}
