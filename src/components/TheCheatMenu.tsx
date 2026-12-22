import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Lock, RotateCcw, ShieldAlert, X } from 'lucide-react';
import {
  CHEAT_OPTIONS,
  getActiveCheatCount,
  type CheatFlags,
  type CheatId,
} from '../game/cheats';

/**
 * Custom silhouette SVG modeled after The Cheat (Homestar Runner):
 * golden-yellow wedge body, leopard spots, stubby ears with dark tips,
 * slanted eyes, smirk, tiny paws, and tail bump.
 */
function TheCheatMascotIcon({ className = 'w-12 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Tail bump */}
      <ellipse
        cx="13"
        cy="54"
        rx="8"
        ry="5.5"
        transform="rotate(-18 13 54)"
        fill="#eab308"
        stroke="#1c1406"
        strokeWidth="3.5"
      />
      {/* Left rear foot */}
      <ellipse cx="26" cy="67" rx="8" ry="4.5" fill="#d99a06" stroke="#1c1406" strokeWidth="3.2" />
      {/* Right front foot */}
      <ellipse cx="64" cy="68" rx="9" ry="4.5" fill="#d99a06" stroke="#1c1406" strokeWidth="3.2" />
      {/* Main cheese-wedge rounded body */}
      <path
        d="M19 59C15 52 17 33 27 23C34 16 44 13 53 16L61 5L66 19L78 12L74 28C82 35 85 48 80 57C76 65 65 68 48 68C32 68 22 65 19 59Z"
        fill="#facc15"
        stroke="#1c1406"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Ear dark tips */}
      <path d="M56.5 11.2L61 5L63.8 12.6Z" fill="#78350f" />
      <path d="M71.5 15.8L78 12L75.7 21.4Z" fill="#78350f" />
      {/* Belly shading */}
      <path
        d="M27 62C36 65 58 65 73 59C68 65 57 67 46 67C35 67 28 65 27 62Z"
        fill="#eab308"
        opacity="0.7"
      />
      {/* Signature leopard spots */}
      <ellipse cx="29" cy="40" rx="5.5" ry="4" transform="rotate(-14 29 40)" fill="#92400e" />
      <ellipse cx="42" cy="30" rx="6" ry="3.8" transform="rotate(8 42 30)" fill="#92400e" />
      <ellipse cx="38" cy="49" rx="6.5" ry="4.4" transform="rotate(-8 38 49)" fill="#92400e" />
      {/* Mischievous slanted eyes */}
      <path
        d="M54 33L65 36.5"
        stroke="#1c1406"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="59.5" cy="38.5" r="2.8" fill="#1c1406" />
      <path
        d="M69 36.5L78 33"
        stroke="#1c1406"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="72.5" cy="38" r="2.6" fill="#1c1406" />
      {/* Nose & smirk */}
      <ellipse cx="67.5" cy="44.5" rx="3.2" ry="2.2" fill="#1c1406" />
      <path
        d="M57 50C61.5 53.5 70 53 75 48.5"
        stroke="#1c1406"
        strokeWidth="2.9"
        strokeLinecap="round"
      />
      {/* Stubby arms */}
      <path
        d="M50 53C53 56 54 60 51 62"
        stroke="#1c1406"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M78 46C83 48 85 52 82 55"
        stroke="#1c1406"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface TheCheatButtonProps {
  activeCount: number;
  reducedFlashing?: boolean;
  onClick: () => void;
}

export function TheCheatButton({
  activeCount,
  reducedFlashing = false,
  onClick,
}: TheCheatButtonProps) {
  const hasActive = activeCount > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open The Cheat Menu${hasActive ? ` (${activeCount} active)` : ''}`}
      title="The Cheat — Secret Cheat Menu"
      className={`group relative flex items-center gap-1.5 px-2.5 py-1 rounded-xl border transition-all cursor-pointer shrink-0 ${
        hasActive
          ? 'bg-amber-950/75 border-amber-400/90 shadow-[0_0_14px_rgba(250,204,21,0.32)]'
          : 'bg-amber-950/40 border-amber-500/45 hover:border-amber-300/85 hover:bg-amber-900/50'
      }`}
    >
      <TheCheatMascotIcon
        className={`w-9 h-7 drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] ${
          reducedFlashing ? '' : 'transition-transform duration-150 group-hover:-rotate-6 group-hover:scale-110'
        }`}
      />
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 group-hover:text-amber-200 leading-none">
        The Cheat
      </span>
      {hasActive && (
        <span className="font-mono-num text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 leading-none">
          {activeCount}
        </span>
      )}
    </button>
  );
}

interface TheCheatModalProps {
  open: boolean;
  flags: CheatFlags;
  totalBossCount: number;
  reducedFlashing?: boolean;
  onToggleCheat: (id: CheatId) => void;
  onDisableAll: () => void;
  onDisableMenu: () => void;
  onDismissFx?: (reason: 'close' | 'lock') => void;
  onClose: () => void;
}

const EXIT_DURATION_MS = 280;

function prefersSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function TheCheatModal({
  open,
  flags,
  totalBossCount,
  reducedFlashing = false,
  onToggleCheat,
  onDisableAll,
  onDisableMenu,
  onDismissFx,
  onClose,
}: TheCheatModalProps) {
  const [rendered, setRendered] = useState(open);
  const [closingMode, setClosingMode] = useState<'close' | 'lock' | null>(null);
  const prevOpenRef = useRef(open);
  const pendingReasonRef = useRef<'close' | 'lock'>('close');
  const exitTimerRef = useRef<number | null>(null);
  const onDismissFxRef = useRef(onDismissFx);
  onDismissFxRef.current = onDismissFx;

  const clearExitTimer = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;

    if (open) {
      clearExitTimer();
      pendingReasonRef.current = 'close';
      setClosingMode(null);
      setRendered(true);
      return;
    }

    if (wasOpen && !open) {
      const reason = pendingReasonRef.current;
      pendingReasonRef.current = 'close';
      onDismissFxRef.current?.(reason);
      if (reducedFlashing || prefersSystemReducedMotion()) {
        clearExitTimer();
        setClosingMode(null);
        setRendered(false);
        return;
      }
      setClosingMode(reason);
      clearExitTimer();
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        setClosingMode(null);
        setRendered(false);
      }, EXIT_DURATION_MS);
    }
  }, [open, reducedFlashing, clearExitTimer]);

  useEffect(() => clearExitTimer, [clearExitTimer]);

  const requestClose = useCallback(
    (reason: 'close' | 'lock' = 'close') => {
      if (closingMode !== null) return;
      pendingReasonRef.current = reason;
      if (reason === 'lock') {
        onDisableMenu();
      } else {
        onClose();
      }
    },
    [closingMode, onClose, onDisableMenu],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose('close');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, requestClose]);

  if (!rendered) return null;

  const isClosing = closingMode !== null;
  const isLockClosing = closingMode === 'lock';
  const activeCount = getActiveCheatCount(flags);

  return (
    <div
      data-sv-menu-overlay={isClosing ? undefined : 'true'}
      aria-hidden={isClosing ? 'true' : undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm ${
        isClosing ? 'pointer-events-none sv-cheat-backdrop-exit' : ''
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose('close');
      }}
    >
      {/* Phosphor CRT collapse beam synced with Pixi engine shockwave */}
      {isClosing && !reducedFlashing && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-xl h-1.5 rounded-full sv-cheat-scanline-exit ${
            isLockClosing
              ? 'bg-gradient-to-r from-transparent via-rose-300 to-transparent shadow-[0_0_24px_rgba(244,63,94,0.85)]'
              : 'bg-gradient-to-r from-transparent via-amber-200 to-transparent shadow-[0_0_24px_rgba(250,204,21,0.85)]'
          }`}
        />
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="the-cheat-modal-title"
        className={`w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#14110b] border-2 shadow-2xl text-slate-100 ${
          isLockClosing
            ? 'border-rose-400/85 sv-cheat-panel-lock-exit'
            : isClosing
              ? 'border-amber-300/90 sv-cheat-panel-exit'
              : reducedFlashing
                ? 'border-amber-400/70'
                : 'border-amber-400/70 sv-panel-enter'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-amber-500/25 bg-gradient-to-r from-amber-950/60 via-[#1a150b] to-amber-950/40">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="shrink-0 rounded-xl bg-amber-400/15 border border-amber-400/40 p-1.5">
              <TheCheatMascotIcon className={`w-12 h-10 ${isClosing ? 'sv-cheat-mascot-exit' : ''}`} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                Hidden Menu // Secret Console
              </p>
              <h2
                id="the-cheat-modal-title"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-amber-100 leading-none mt-0.5"
              >
                The Cheat
              </h2>
              <p className="text-[11px] text-amber-200/75 mt-1">
                {activeCount === 0
                  ? 'No cheats active — leaderboard runs stay clean.'
                  : `${activeCount} cheat${activeCount === 1 ? '' : 's'} active — runs are flagged as Cheats Enabled.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => requestClose('close')}
            aria-label="Close The Cheat menu"
            className="w-9 h-9 rounded-lg bg-slate-900 border border-amber-500/35 hover:border-amber-300 text-amber-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Leaderboard warning */}
        <div className="mx-5 mt-4 rounded-xl bg-amber-950/40 border border-amber-400/35 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-100/90">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Any run played with cheats enabled is tagged with a{' '}
            <strong className="text-amber-300">CHEAT</strong> flag on local and online leaderboards. Online &amp; PvP matches ignore combat cheats.
          </span>
        </div>

        {/* Toggle list */}
        <div className="p-5 space-y-2.5">
          {CHEAT_OPTIONS.map((opt) => {
            const enabled = flags[opt.id];
            const subtitle =
              opt.id === 'unlockAllBosses' && enabled
                ? `All ${totalBossCount} catalog bosses are currently unlocked in the Vault & Gallery.`
                : opt.description;
            return (
              <button
                key={opt.id}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => onToggleCheat(opt.id)}
                className={`w-full text-left flex items-center justify-between gap-4 px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                  enabled
                    ? 'bg-amber-500/14 border-amber-400/75 hover:bg-amber-500/18'
                    : 'bg-slate-950/65 border-slate-800 hover:border-amber-500/40 hover:bg-slate-900/75'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono-num font-bold px-1.5 py-0.5 rounded border ${
                        enabled
                          ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {opt.badge}
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        enabled ? 'text-amber-100' : 'text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </span>
                    {opt.id === 'unlockAllBosses' && enabled && (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {subtitle}
                  </p>
                </div>

                {/* Toggle switch */}
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors ${
                    enabled
                      ? 'bg-amber-400 border-amber-300'
                      : 'bg-slate-800 border-slate-600'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4.5 w-4.5 rounded-full bg-slate-950 shadow transform transition-transform mt-[2px] ${
                      enabled ? 'translate-x-5' : 'translate-x-[2px]'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-amber-500/20 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={activeCount === 0}
              onClick={onDisableAll}
              className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400/60 hover:text-amber-200 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Disable All</span>
            </button>
            <button
              type="button"
              onClick={() => requestClose('lock')}
              title="Turns off all cheats, clears the cheat flag, and re-locks this menu until discovered again."
              className="h-9 px-3 rounded-lg bg-rose-950/45 border border-rose-500/45 hover:border-rose-400 hover:bg-rose-900/50 text-xs font-semibold text-rose-200 hover:text-rose-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Disable Cheat Menu</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => requestClose('close')}
            className="h-9 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
