import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Lock, Shuffle } from 'lucide-react';
import type { AudioTelemetry, UiSoundId } from '../game/audio';

interface NowPlayingBarProps {
  trackTitle: string;
  muted: boolean;
  shuffle: boolean;
  isBankLocked?: boolean;
  lockedLabel?: string;
  accentHex?: string;
  isReducedFlashing?: boolean;
  isSouthParkActive?: boolean;
  variant?: 'home' | 'modal';
  getAudioTelemetry?: () => AudioTelemetry | null;
  onStepTrack: (delta: -1 | 1) => void;
  onToggleShuffle: () => void;
  onOpenJukebox: () => void;
  onUiSound?: (kind: UiSoundId) => void;
}

const STATIC_BAR_HEIGHTS = [0.34, 0.56, 0.42, 0.62, 0.36];
const BAR_COUNT = 5;

/**
 * Compact Switch-glass "Now Playing" pill for Home and Customize screens.
 * Drives a subtle 5-bar equalizer from `AudioEngine.getAudioTelemetry()`,
 * settling calmly to static bars when muted, Reduced Flashing, or South Park matte.
 */
export function NowPlayingBar({
  trackTitle,
  muted,
  shuffle,
  isBankLocked = false,
  lockedLabel,
  accentHex = '#38bdf8',
  isReducedFlashing = false,
  isSouthParkActive = false,
  variant = 'home',
  getAudioTelemetry,
  onStepTrack,
  onToggleShuffle,
  onOpenJukebox,
  onUiSound,
}: NowPlayingBarProps) {
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const barLevelsRef = useRef<number[]>([0.28, 0.4, 0.34, 0.46, 0.3]);

  const calmStatic = muted || isReducedFlashing || isSouthParkActive || !getAudioTelemetry;
  const barColor = isSouthParkActive ? '#cbd5e1' : muted ? '#64748b' : accentHex;

  useEffect(() => {
    const applyStatic = () => {
      for (let i = 0; i < BAR_COUNT; i++) {
        const el = barRefs.current[i];
        if (!el) continue;
        const h = muted ? 0.2 : STATIC_BAR_HEIGHTS[i];
        el.style.transform = `scaleY(${h.toFixed(3)})`;
        el.style.opacity = muted ? '0.45' : '0.78';
      }
    };

    if (calmStatic) {
      applyStatic();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const tel = getAudioTelemetry?.();
      const t = now * 0.001;
      const targets = tel
        ? [
            0.18 + Math.min(0.82, tel.bass * 0.92 + tel.pulse * 0.14),
            0.2 + Math.min(0.8, tel.bass * 0.45 + tel.mid * 0.56 + 0.08 * Math.sin(t * 5.1)),
            0.22 + Math.min(0.78, tel.mid * 0.85 + tel.pulse * 0.12),
            0.18 + Math.min(0.82, tel.mid * 0.42 + tel.treble * 0.62 + 0.08 * Math.cos(t * 6.3)),
            0.16 + Math.min(0.84, tel.treble * 0.95 + 0.06 * Math.sin(t * 7.4)),
          ]
        : STATIC_BAR_HEIGHTS;

      const levels = barLevelsRef.current;
      const lerp = Math.min(1, dt * 16);

      for (let i = 0; i < BAR_COUNT; i++) {
        const next = levels[i] + (targets[i] - levels[i]) * lerp;
        levels[i] = next;
        const el = barRefs.current[i];
        if (!el) continue;
        el.style.transform = `scaleY(${Math.max(0.16, Math.min(1, next)).toFixed(3)})`;
        el.style.opacity = tel?.isLiveAudio ? '0.96' : '0.72';
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [calmStatic, muted, getAudioTelemetry]);

  const widthClass =
    variant === 'home'
      ? 'h-10 max-w-[340px] lg:max-w-[400px] xl:max-w-[440px]'
      : 'h-9 max-w-[300px] lg:max-w-[360px]';

  return (
    <div
      className={`inline-flex ${widthClass} min-w-0 items-center gap-1 rounded-full border border-slate-700/85 bg-slate-900/84 pl-3 pr-1.5 backdrop-blur-md transition-colors ${
        variant === 'home' ? 'hover:border-slate-500/90' : 'hover:border-slate-600'
      }`}
    >
      {/* Click-to-open Jukebox: Equalizer + Track Title */}
      <button
        type="button"
        onClick={() => {
          onUiSound?.('confirm');
          onOpenJukebox();
        }}
        title={
          isBankLocked
            ? `Now Playing (Locked: ${lockedLabel ?? 'Bank'}): ${trackTitle} — Open Music Jukebox`
            : `Now Playing: ${trackTitle} — Open Music Jukebox`
        }
        aria-label={`Now Playing ${trackTitle}${isBankLocked ? ` (locked to ${lockedLabel ?? 'bank'})` : ''}. Open Music Jukebox`}
        className="group flex min-w-0 flex-1 items-center gap-2.5 py-1 pr-1.5 text-left cursor-pointer focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className="flex h-3.5 w-4 shrink-0 items-end justify-between gap-[2px]"
        >
          {Array.from({ length: BAR_COUNT }).map((_, i) => (
            <span
              key={i}
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              className="block h-full w-[2px] origin-bottom rounded-full"
              style={{
                backgroundColor: barColor,
                transform: `scaleY(${STATIC_BAR_HEIGHTS[i]})`,
              }}
            />
          ))}
        </span>

        {isBankLocked && (
          <Lock
            aria-hidden="true"
            className={`h-3 w-3 shrink-0 ${
              isSouthParkActive ? 'text-slate-300' : 'text-purple-300'
            }`}
          />
        )}

        <span
          className={`min-w-0 truncate text-xs font-semibold leading-none transition-colors group-hover:text-white ${
            muted ? 'text-slate-400' : 'text-slate-100'
          }`}
        >
          {trackTitle}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 border-l border-slate-700/75 pl-1">
        <button
          type="button"
          onClick={() => {
            onUiSound?.('page');
            onStepTrack(-1);
          }}
          aria-label="Previous track"
          title="Previous track"
          className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-400"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            onUiSound?.('page');
            onStepTrack(1);
          }}
          aria-label="Next track"
          title={shuffle ? 'Next shuffled track' : 'Next track'}
          className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-400"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            onUiSound?.(shuffle ? 'toggle_off' : 'toggle_on');
            onToggleShuffle();
          }}
          aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
          aria-pressed={shuffle}
          title={shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-400 ${
            shuffle
              ? isSouthParkActive
                ? 'bg-slate-700 text-white'
                : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <Shuffle className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
