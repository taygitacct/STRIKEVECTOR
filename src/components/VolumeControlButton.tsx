import { ChevronDown, RotateCcw, Volume1, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface AudioVolumesPatch {
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  muted?: boolean;
}

export interface VolumeControlButtonProps {
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  /** Compact icon-only trigger (e.g. header bars & HUD rails). */
  compact?: boolean;
  /** Optional text label shown when not compact. */
  label?: string;
  /** Popover placement relative to trigger button. */
  placement?: 'bottom-end' | 'bottom-start' | 'left';
  /** Extra classes for the outer wrapper. */
  className?: string;
  /** Extra classes for the main mute toggle button. */
  buttonClassName?: string;
}

const DEFAULT_MASTER = 0.85;
const DEFAULT_MUSIC = 0.8;
const DEFAULT_SFX = 0.85;

function clamp01(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function toPct(value: number): number {
  return Math.round(clamp01(value, 0) * 100);
}

export function VolumeControlButton({
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  onToggleMute,
  onChangeVolumes,
  compact = true,
  label,
  placement = 'bottom-end',
  className = '',
  buttonClassName = '',
}: VolumeControlButtonProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const safeMaster = clamp01(masterVolume, DEFAULT_MASTER);
  const safeMusic = clamp01(musicVolume, DEFAULT_MUSIC);
  const safeSfx = clamp01(sfxVolume, DEFAULT_SFX);
  const hasMixer = typeof onChangeVolumes === 'function';

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown, { capture: true });
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [open]);

  const effectiveLevel = muted ? 0 : safeMaster;
  const Icon =
    muted || effectiveLevel <= 0.001
      ? VolumeX
      : effectiveLevel < 0.45
        ? Volume1
        : Volume2;

  const iconTone = muted || effectiveLevel <= 0.001 ? 'text-rose-300' : 'text-emerald-300';

  const popoverPos =
    placement === 'left'
      ? 'right-full top-0 mr-2'
      : placement === 'bottom-start'
        ? 'left-0 top-full mt-2'
        : 'right-0 top-full mt-2';

  const handleSlider = (key: 'masterVolume' | 'musicVolume' | 'sfxVolume', rawPct: string) => {
    if (!onChangeVolumes) return;
    const next = Math.max(0, Math.min(1, Number(rawPct) / 100));
    if (key === 'masterVolume' && next > 0 && muted) {
      onChangeVolumes({ masterVolume: next, muted: false });
      return;
    }
    onChangeVolumes({ [key]: next });
  };

  const handleReset = () => {
    if (!onChangeVolumes) return;
    onChangeVolumes({
      masterVolume: DEFAULT_MASTER,
      musicVolume: DEFAULT_MUSIC,
      sfxVolume: DEFAULT_SFX,
      muted: false,
    });
  };

  const mainLabel = label ?? (muted ? 'Muted' : 'Audio');

  const isPill = buttonClassName.includes('rounded-full');
  const leftRadius = hasMixer
    ? isPill
      ? 'rounded-l-full'
      : 'rounded-l-lg'
    : isPill
      ? 'rounded-full'
      : 'rounded-lg';
  const rightRadius = isPill ? 'rounded-r-full' : 'rounded-r-lg';

  return (
    <div ref={rootRef} className={`relative inline-flex items-stretch shrink-0 ${className}`}>
      <div
        className={`inline-flex items-stretch rounded-lg border border-slate-700 bg-slate-900/95 text-slate-200 overflow-visible transition-colors hover:border-slate-500 ${buttonClassName}`}
      >
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          title={muted ? 'Unmute Audio' : 'Mute Audio'}
          className={`inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-800/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 focus-visible:z-10 ${leftRadius} ${
            compact ? 'h-full w-10 px-0' : 'h-full px-3 text-xs font-semibold whitespace-nowrap'
          }`}
        >
          <Icon className={`w-4 h-4 shrink-0 ${iconTone}`} />
          {!compact && <span>{mainLabel}</span>}
        </button>

        {hasMixer && (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Open Volume Controls"
            aria-expanded={open}
            title="Volume Mixer"
            className={`inline-flex items-center justify-center border-l border-slate-700/80 cursor-pointer hover:bg-slate-800/90 text-slate-300 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 focus-visible:z-10 ${rightRadius} ${
              compact ? 'h-full w-9' : 'h-full w-8'
            } ${open ? 'bg-slate-800 text-sky-300' : ''}`}
          >
            <ChevronDown
              className={`${compact ? 'w-4 h-4' : 'w-3.5 h-3.5'} transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {hasMixer && open && (
        <div
          role="dialog"
          aria-label="Volume Controls"
          data-sv-menu-overlay="true"
          className={`sv-surface-glass absolute z-[120] w-64 rounded-xl border border-slate-600/80 bg-[#0b101b]/95 p-3.5 shadow-2xl backdrop-blur-md text-slate-100 ${popoverPos}`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-700/70">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              <Icon className={`w-3.5 h-3.5 ${iconTone}`} />
              <span>Audio Mix</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide cursor-pointer transition-colors ${
                  muted
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                    : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                }`}
              >
                {muted ? 'Unmute' : 'Mute'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Reset volume levels"
                aria-label="Reset volume levels"
                className="p-1 rounded-md border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white hover:border-slate-500 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-200">Master</span>
                <span className="font-mono text-slate-400">
                  {muted ? 'MUTED' : `${toPct(safeMaster)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={muted ? 0 : toPct(safeMaster)}
                onChange={(e) => handleSlider('masterVolume', e.target.value)}
                aria-label="Master Volume"
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-700 accent-sky-400 cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-300">Music</span>
                <span className="font-mono text-slate-400">{toPct(safeMusic)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={toPct(safeMusic)}
                onChange={(e) => handleSlider('musicVolume', e.target.value)}
                aria-label="Music Volume"
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-700 accent-emerald-400 cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-300">SFX</span>
                <span className="font-mono text-slate-400">{toPct(safeSfx)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={toPct(safeSfx)}
                onChange={(e) => handleSlider('sfxVolume', e.target.value)}
                aria-label="SFX Volume"
                className="w-full h-1.5 rounded-lg appearance-none bg-slate-700 accent-amber-400 cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
