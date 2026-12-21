import { Gamepad2, Keyboard, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ModeControlsGuide } from '../game/modeControlsData';

export interface ModeControlsPopoverProps {
  open: boolean;
  guide: ModeControlsGuide;
  onClose: () => void;
}

/**
 * Shared Switch-glass Quick-Help & Controls popover triggered by `?` in
 * `ModeShellHeader` (TODO #10 — Phase 4).
 *
 * Uses capture-phase Escape handling so closing the popover peels cleanly
 * without pausing or exiting the active mode underneath.
 */
export function ModeControlsPopover({ open, guide, onClose }: ModeControlsPopoverProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-sv-menu-overlay="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[115] flex items-start justify-end bg-[#03050a]/55 p-3 pt-14 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${guide.title} controls and help`}
        className="sv-surface-glass sv-panel-enter w-full max-w-sm rounded-2xl border border-slate-700/85 bg-[#0b101b]/95 p-4 text-slate-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 pb-3">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold leading-tight text-white">
              {guide.title}
            </h3>
            <p className="mt-1 text-xs leading-snug text-slate-300">
              {guide.goal}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/90 bg-slate-900/90 text-slate-300 cursor-pointer transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Keyboard className="h-3.5 w-3.5" />
            <span>Controls</span>
          </div>
          <dl className="divide-y divide-slate-800/75 text-xs">
            {guide.keyboard.map((row) => (
              <div
                key={row.action}
                className="flex items-baseline justify-between gap-3 py-1.5"
              >
                <dt className="shrink-0 font-medium text-slate-300">{row.action}</dt>
                <dd className="text-right font-mono-num text-[11px] font-semibold text-sky-200/95">
                  {row.binding}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {guide.gamepad && (
          <div className="mt-3 flex items-start gap-2 border-t border-slate-800/80 pt-3 text-[11px] leading-snug text-slate-300">
            <Gamepad2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{guide.gamepad}</span>
          </div>
        )}

        {guide.tip && (
          <p className="mt-2.5 border-t border-slate-800/80 pt-2.5 text-[11px] leading-snug text-amber-200/85">
            {guide.tip}
          </p>
        )}
      </div>
    </div>
  );
}
