import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Frame,
  Keyboard,
  LayoutGrid,
  LogIn,
  MonitorPlay,
  Music,
  Play,
  Power,
  SlidersHorizontal,
  Smile,
  Trophy,
} from 'lucide-react';
import type { ModeCatalogEntry } from '../game/modeCatalog';
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';
import { ModeArtSlot, ModeGlyph } from './ModeArtSlot';
import { TheCheatButton } from './TheCheatMenu';

interface SwitchHomeMenuProps {
  focusedMode: ModeCatalogEntry;
  shelfModes: ModeCatalogEntry[];
  totalModeCount: number;
  isSouthParkActive: boolean;
  isReducedFlashing: boolean;
  mmtmEnabled: boolean;
  isStaticItch: boolean;
  isDesktopApp?: boolean;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  authNickname: string | null;
  authBusy: boolean;
  unclaimedDailyCount: number;
  activeMutatorCount: number;
  customKeybindCount: number;
  cheatUnlocked: boolean;
  activeCheatCount: number;
  /** Disables arrow/Enter shortcuts while a modal or drawer is open above home. */
  shortcutsDisabled: boolean;
  onTitleSecretClick: () => void;
  onStartDemoMode: () => void;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onSignIn: () => void;
  onOpenAccount: () => void;
  onRequestShutdown: () => void;
  onFocusMode: (mode: ModeCatalogEntry) => void;
  onLaunchMode: (mode: ModeCatalogEntry) => void;
  onOpenCustomize: () => void;
  onOpenModeGallery: () => void;
  onOpenBossGallery: () => void;
  onOpenJukebox: () => void;
  onOpenDaily: () => void;
  onOpenLeaderboards: () => void;
  onLaunchBongoBoss: () => void;
  onOpenControls: () => void;
  onOpenSettings: () => void;
  onOpenTheCheat: () => void;
}

interface DockButtonProps {
  label: string;
  fullTitle?: string;
  onClick: () => void;
  icon: React.ReactNode;
  badgeCount?: number;
  slashed?: boolean;
  ringClass?: string;
  labelHoverClass?: string;
}

function DockIconButton({
  label,
  fullTitle,
  onClick,
  icon,
  badgeCount = 0,
  slashed = false,
  ringClass = 'border-slate-700/90 bg-slate-900/92 group-hover:border-sky-400/75 group-hover:bg-slate-800/95',
  labelHoverClass = 'group-hover:text-white',
}: DockButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={fullTitle ?? label}
      title={fullTitle ?? label}
      className="group flex flex-col items-center gap-1.5 shrink-0 focus-visible:outline-none cursor-pointer"
    >
      <span
        className={`relative flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center rounded-full border-2 text-slate-100 transition-all duration-200 group-hover:-translate-y-1 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-sky-400/80 ${ringClass}`}
      >
        <span className={slashed ? 'opacity-45 flex items-center justify-center' : 'flex items-center justify-center'}>
          {icon}
        </span>
        {slashed && (
          <svg
            viewBox="0 0 60 60"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <line
              x1="12"
              y1="48"
              x2="48"
              y2="12"
              stroke="#0f172a"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <line
              x1="12"
              y1="48"
              x2="48"
              y2="12"
              stroke="#fb7185"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        )}
        {badgeCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-400 px-1 font-mono-num text-[11px] font-bold leading-none text-slate-950 shadow-md">
            {badgeCount}
          </span>
        )}
      </span>
      <span
        className={`whitespace-nowrap text-[11px] sm:text-xs font-semibold leading-none transition-colors duration-150 ${
          slashed ? 'text-slate-400/80 group-hover:text-rose-200' : `text-slate-300 ${labelHoverClass}`
        }`}
      >
        {label}
      </span>
    </button>
  );
}

/** Scales hero headline size by character count so long titles stay single-line inside the locked hero slot. */
function getHeroTitleSizeClass(title: string): string {
  const len = title.trim().length;
  if (len <= 12) {
    return 'text-5xl sm:text-7xl lg:text-8xl';
  }
  if (len <= 17) {
    return 'text-[2.45rem] sm:text-6xl lg:text-[4.5rem]';
  }
  if (len <= 22) {
    return 'text-[1.95rem] sm:text-5xl lg:text-[3.5rem]';
  }
  if (len <= 27) {
    return 'text-[1.6rem] sm:text-[2.45rem] lg:text-[2.875rem]';
  }
  return 'text-[1.35rem] sm:text-[2.1rem] lg:text-[2.5rem]';
}

/** Scales hero tagline slightly for longer descriptions so text fits cleanly inside the locked 2-line slot. */
function getHeroTaglineSizeClass(tagline: string): string {
  return tagline.trim().length > 56
    ? 'text-sm sm:text-base lg:text-lg'
    : 'text-base sm:text-lg lg:text-xl';
}

/** Scales Quick Launch card title text slightly for longer mode names to reduce awkward truncation. */
function getShelfTitleSizeClass(title: string): string {
  const len = title.trim().length;
  if (len <= 15) {
    return 'text-base sm:text-lg';
  }
  if (len <= 22) {
    return 'text-sm sm:text-base';
  }
  return 'text-[13px] sm:text-[14px]';
}

/**
 * Nintendo Switch-inspired home screen combining a fullscreen active-mode hero
 * stage, horizontal recently-played launcher shelf, and labeled circular icon dock.
 */
export function SwitchHomeMenu({
  focusedMode,
  shelfModes,
  totalModeCount,
  isSouthParkActive,
  isReducedFlashing,
  mmtmEnabled,
  isStaticItch,
  isDesktopApp = false,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  authNickname,
  authBusy,
  unclaimedDailyCount,
  activeMutatorCount,
  customKeybindCount,
  cheatUnlocked,
  activeCheatCount,
  shortcutsDisabled,
  onTitleSecretClick,
  onStartDemoMode,
  onToggleMute,
  onChangeVolumes,
  onSignIn,
  onOpenAccount,
  onRequestShutdown,
  onFocusMode,
  onLaunchMode,
  onOpenCustomize,
  onOpenModeGallery,
  onOpenBossGallery,
  onOpenJukebox,
  onOpenDaily,
  onOpenLeaderboards,
  onLaunchBongoBoss,
  onOpenControls,
  onOpenSettings,
  onOpenTheCheat,
}: SwitchHomeMenuProps) {
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const accent = isSouthParkActive ? '#cbd5e1' : focusedMode.accentHex;
  const secondaryAccent = isSouthParkActive ? '#94a3b8' : deriveSecondaryAccent(focusedMode.accentHex);
  const ambientBase = isSouthParkActive ? '#171f2b' : deriveAmbientBaseColor(focusedMode.accentHex);
  const atmosphereStyle = {
    '--sv-hero-accent': accent,
    '--sv-hero-accent-2': secondaryAccent,
    '--sv-hero-base': ambientBase,
  } as React.CSSProperties;

  const focusedModeIdRef = useRef(focusedMode.id);
  focusedModeIdRef.current = focusedMode.id;
  const launchTimersRef = useRef<number[]>([]);
  const launchingRef = useRef(false);
  const [launchAnim, setLaunchAnim] = useState<{
    mode: ModeCatalogEntry;
    rect: { top: number; left: number; width: number; height: number };
    expanded: boolean;
    fadingOut: boolean;
    heroFailed: boolean;
  } | null>(null);

  const clearLaunchTimers = () => {
    for (const id of launchTimersRef.current) {
      window.clearTimeout(id);
    }
    launchTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearLaunchTimers();
      launchingRef.current = false;
    };
  }, []);

  const triggerLaunch = (mode: ModeCatalogEntry) => {
    if (launchingRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (isReducedFlashing || prefersReduced || mmtmEnabled) {
      onLaunchMode(mode);
      return;
    }

    const previewEl = document.querySelector<HTMLElement>('[data-sv-hero-preview="true"]');
    const rect = previewEl?.getBoundingClientRect();
    if (!previewEl || !rect || rect.width < 40 || rect.height < 40) {
      onLaunchMode(mode);
      return;
    }

    const heroImg = previewEl.querySelector<HTMLImageElement>('img');
    const heroFailed = !heroImg || !heroImg.complete || heroImg.naturalWidth === 0;

    launchingRef.current = true;
    clearLaunchTimers();
    setLaunchAnim({
      mode,
      rect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
      expanded: false,
      fadingOut: false,
      heroFailed,
    });

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setLaunchAnim((prev) => (prev ? { ...prev, expanded: true } : null));
      });
    });

    // Mount the mode intro & 3D scene behind the fullscreen preview image once zoomed in.
    launchTimersRef.current.push(
      window.setTimeout(() => {
        onLaunchMode(mode);
      }, 440),
    );
    // Hold the preview image comfortably so the handoff never feels like a glitch, then dissolve.
    launchTimersRef.current.push(
      window.setTimeout(() => {
        setLaunchAnim((prev) => (prev ? { ...prev, fadingOut: true } : null));
      }, 1080),
    );
    launchTimersRef.current.push(
      window.setTimeout(() => {
        clearLaunchTimers();
        launchingRef.current = false;
        setLaunchAnim(null);
      }, 1480),
    );
  };

  // Sync the hero showcase immediately when gamepad navigation moves across Quick Launch tiles.
  useEffect(() => {
    const shelfEl = shelfRef.current;
    if (!shelfEl || shortcutsDisabled) return;
    const onGamepadFocus = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const shelfId = target?.getAttribute('data-shelf-id');
      if (!shelfId || shelfId === focusedModeIdRef.current) return;
      const nextMode = shelfModes.find((m) => m.id === shelfId);
      if (nextMode) {
        onFocusMode(nextMode);
      }
    };
    shelfEl.addEventListener('sv-gamepad-focus', onGamepadFocus);
    return () => shelfEl.removeEventListener('sv-gamepad-focus', onGamepadFocus);
  }, [shortcutsDisabled, shelfModes, onFocusMode]);

  // ArrowLeft/Right cycles the home shelf; Enter launches the focused mode.
  useEffect(() => {
    if (shortcutsDisabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (shelfModes.length === 0) return;
        e.preventDefault();
        const currentIdx = shelfModes.findIndex((m) => m.id === focusedMode.id);
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          currentIdx < 0
            ? 0
            : (currentIdx + delta + shelfModes.length) % shelfModes.length;
        const nextMode = shelfModes[nextIdx];
        if (nextMode) {
          onFocusMode(nextMode);
          const el = shelfRef.current?.querySelector<HTMLElement>(
            `[data-shelf-id="${nextMode.id}"]`,
          );
          el?.scrollIntoView({ behavior: isReducedFlashing ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
        }
      } else if (e.key === 'Enter' && target === document.body) {
        e.preventDefault();
        triggerLaunch(focusedMode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutsDisabled, shelfModes, focusedMode, onFocusMode, onLaunchMode, isReducedFlashing, mmtmEnabled]);

  return (
    <div
      data-sv-menu-overlay="true"
      style={atmosphereStyle}
      className={`sv-home-atmosphere fixed inset-0 z-20 flex flex-col overflow-hidden ${
        mmtmEnabled ? 'bg-[#07090f]/24' : 'bg-[#0b0d12]/88'
      }`}
    >
      {/* Fullscreen Active-Mode Hero Backdrop */}
      {!mmtmEnabled && (
        <ModeArtSlot
          mode={focusedMode}
          variant="hero"
          matte={isSouthParkActive}
        />
      )}

      {/* Content Layer */}
      <div className="relative z-10 flex h-full w-full flex-col gap-3 sm:gap-4 px-5 py-4 md:px-10 md:py-5 lg:px-12 lg:py-6">
        {/* Minimal 3-Zone Top Header */}
        <header className="flex items-center justify-between gap-6 shrink-0">
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-none select-none whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={onTitleSecretClick}
              className="border-0 bg-transparent p-0 text-inherit font-inherit tracking-inherit leading-inherit cursor-default select-none focus:outline-none whitespace-nowrap"
            >
              STRIKEVECTOR
            </button>
          </h1>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onStartDemoMode}
              aria-label="Start Demo Mode"
              title="Watch CPU cycle through modes"
              className="flex h-10 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-emerald-400/70 hover:text-emerald-200 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              <MonitorPlay className="h-4 w-4 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">Demo</span>
            </button>

            <VolumeControlButton
              muted={muted}
              masterVolume={masterVolume}
              musicVolume={musicVolume}
              sfxVolume={sfxVolume}
              onToggleMute={onToggleMute}
              onChangeVolumes={onChangeVolumes}
              compact
              placement="bottom-end"
              className="h-10"
              buttonClassName="h-10 min-w-10 rounded-full bg-slate-900/88 border-slate-700/90 hover:border-slate-500"
            />

            {!isStaticItch && (
              authNickname ? (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="flex h-10 items-center rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-semibold text-sky-300 transition-colors hover:border-sky-400/70 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <span className="max-w-[140px] truncate">{authNickname}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignIn}
                  className="flex h-10 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-medium text-slate-100 transition-colors hover:border-slate-500 cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <LogIn className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{authBusy ? 'Signing In...' : 'Sign In'}</span>
                </button>
              )
            )}

            {!isStaticItch && (
              <button
                type="button"
                onClick={onRequestShutdown}
                aria-label="Exit and Shut Down"
                title="Save preferences and shut down"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900/88 text-slate-100 transition-colors hover:border-rose-400/80 hover:text-rose-300 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <Power className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Fullscreen Hero Stage (Fixed Vertical Rhythm so Quick Launch cards never resize) */}
        <section className="max-w-3xl w-full shrink-0 pt-1 pb-1 sm:pt-2 sm:pb-2">
          <div
            key={focusedMode.id}
            className={isSouthParkActive || isReducedFlashing ? '' : 'sv-hero-copy-enter'}
          >
            <div className="flex h-6 flex-nowrap items-center gap-2.5 overflow-hidden whitespace-nowrap text-sm sm:text-base font-semibold text-slate-300 leading-none">
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0 transition-colors duration-500"
                style={{ backgroundColor: accent }}
                aria-hidden="true"
              />
              <span className="shrink-0 transition-colors duration-500" style={{ color: accent }}>
                {focusedMode.groupLabel}
              </span>
              <span aria-hidden="true" className="shrink-0 text-slate-600">·</span>
              <span className="min-w-0 truncate">{focusedMode.meta}</span>
              {shelfModes[0]?.id === focusedMode.id && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-slate-600">·</span>
                  <span className="shrink-0 text-slate-300 font-medium">Last Played</span>
                </>
              )}
              {activeMutatorCount > 0 && focusedMode.hasCustomizeOptions && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-slate-600">·</span>
                  <span className="shrink-0 text-amber-300 font-mono-num tabular-nums">
                    {activeMutatorCount} mutator{activeMutatorCount === 1 ? '' : 's'}
                  </span>
                </>
              )}
            </div>

            <div className="mt-2 flex h-[56px] sm:h-[76px] lg:h-[104px] items-end overflow-hidden">
              <h2
                className={`w-full pb-0.5 font-display font-extrabold leading-[1.05] tracking-tight text-white whitespace-nowrap truncate ${getHeroTitleSizeClass(focusedMode.title)}`}
              >
                {focusedMode.title}
              </h2>
            </div>

            <div className="mt-3 flex h-[44px] sm:h-[52px] lg:h-[58px] max-w-2xl items-start overflow-hidden">
              <p
                className={`text-slate-200/90 leading-snug line-clamp-2 ${getHeroTaglineSizeClass(focusedMode.tagline)}`}
              >
                {focusedMode.tagline}
              </p>
            </div>
          </div>

          <div className="mt-4 sm:mt-5 flex h-14 flex-nowrap items-center gap-3 sm:gap-3.5 shrink-0">
            <button
              type="button"
              data-start="true"
              onClick={() => triggerLaunch(focusedMode)}
              className="flex h-14 items-center gap-3 rounded-xl px-9 text-base font-bold text-slate-950 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{
                backgroundColor: isSouthParkActive ? '#e2e8f0' : accent,
                boxShadow:
                  isSouthParkActive || isReducedFlashing
                    ? '0 10px 24px -10px rgba(0,0,0,0.65)'
                    : `0 12px 32px -10px ${accent}99, 0 0 0 1px rgba(255,255,255,0.2) inset`,
              }}
            >
              <Play className="h-5 w-5 fill-current shrink-0" />
              <span>{shelfModes[0]?.id === focusedMode.id ? 'Continue' : 'Play Now'}</span>
            </button>

            {focusedMode.hasCustomizeOptions && (
              <button
                type="button"
                onClick={onOpenCustomize}
                className="flex h-14 items-center gap-2.5 rounded-xl border-2 border-slate-600/85 bg-slate-900/85 px-7 text-base font-semibold text-slate-100 transition-all duration-200 hover:border-slate-300/80 hover:bg-slate-800/90 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <SlidersHorizontal className="h-5 w-5 text-slate-200 shrink-0" />
                <span>Customize</span>
              </button>
            )}
          </div>
        </section>

        {/* Bottom Switch Shelf (Fills Remaining Height Up to Play Now) + Labeled Circular Icon Dock */}
        <div className="flex flex-1 min-h-0 flex-col gap-3 sm:gap-4">
          {/* Horizontal Quick-Launch Shelf with Pinned "All Modes" Tile */}
          <div className="flex flex-1 min-h-0 max-h-[520px] flex-col gap-2">
            <div className="flex items-center justify-between text-sm sm:text-base text-slate-300 px-0.5 shrink-0">
              <span className="font-bold">Quick Launch</span>
              <span className="hidden sm:inline font-mono-num text-xs sm:text-sm text-slate-400">
                ← / → Browse · Click focused tile or Enter to play
              </span>
            </div>

            <div
              data-gamepad-scroll-row="true"
              className="flex flex-1 min-h-[168px] items-stretch gap-4"
            >
              <div
                ref={shelfRef}
                onWheel={(e) => {
                  if (shelfRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    shelfRef.current.scrollLeft += e.deltaY;
                  }
                }}
                className="flex flex-1 min-w-0 items-stretch gap-4 overflow-x-auto pb-2 pt-1.5 px-0.5"
              >
                {shelfModes.map((mode, idx) => {
                  const isFocused = mode.id === focusedMode.id;
                  const isInitialGamepadTarget =
                    isFocused || (!shelfModes.some((m) => m.id === focusedMode.id) && idx === 0);
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      data-shelf-id={mode.id}
                      data-gamepad-initial={isInitialGamepadTarget ? 'true' : undefined}
                      onClick={(e) => {
                        const isGamepadFocused =
                          e.currentTarget.getAttribute('data-gamepad-focus') === 'true';
                        if (isFocused || isGamepadFocused) {
                          triggerLaunch(mode);
                        } else {
                          onFocusMode(mode);
                        }
                      }}
                      className={`group relative flex h-full w-[210px] sm:w-[238px] lg:w-[260px] xl:w-[280px] 2xl:w-[312px] shrink-0 flex-col overflow-hidden rounded-2xl border-2 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer ${
                        isFocused
                          ? '-translate-y-1 bg-slate-900/95'
                          : 'border-slate-800/90 bg-slate-950/88 hover:-translate-y-0.5 hover:border-slate-600'
                      }`}
                      style={
                        isFocused
                          ? {
                              borderColor: isSouthParkActive ? '#cbd5e1' : mode.accentHex,
                              boxShadow:
                                isSouthParkActive || isReducedFlashing
                                  ? '0 20px 36px -14px rgba(0,0,0,0.8)'
                                  : `0 20px 38px -12px ${mode.accentHex}55, 0 0 0 1px ${mode.accentHex}40`,
                            }
                          : undefined
                      }
                    >
                      <ModeArtSlot
                        mode={mode}
                        variant="tile"
                        matte={mode.id === 'south_park'}
                        showSlotHint={false}
                      />
                      <div className="flex h-[68px] sm:h-[72px] shrink-0 flex-col justify-center px-4">
                        <div
                          className={`truncate font-bold text-white leading-tight ${getShelfTitleSizeClass(mode.shortTitle)}`}
                        >
                          {mode.shortTitle}
                        </div>
                        <div className="mt-1 truncate text-xs sm:text-sm text-slate-400">
                          {mode.groupLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Signature Switch "All Modes" Tile pinned visibly on the right */}
              <div className="pb-2 pt-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenModeGallery}
                  className="flex h-full w-[172px] sm:w-[196px] lg:w-[216px] xl:w-[236px] 2xl:w-[260px] flex-col items-center justify-center gap-3.5 rounded-2xl border-2 border-dashed border-slate-600/90 bg-slate-950/80 px-4 py-5 text-center text-slate-100 transition-transform transition-colors duration-150 hover:-translate-y-0.5 hover:border-sky-400/80 hover:bg-slate-900/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
                >
                  <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900/95 text-sky-300">
                    <LayoutGrid className="h-8 w-8 sm:h-10 sm:w-10" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-bold leading-tight">All Modes</div>
                    <div className="mt-1 font-mono-num text-xs sm:text-sm text-slate-400">
                      {totalModeCount} playable
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Centered Labeled Circular Icon Dock (One Home Per Destination) */}
          <nav
            aria-label="Console Dock"
            className="mt-auto flex items-center justify-center shrink-0"
          >
            <div
              className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5 lg:gap-6 rounded-2xl border bg-slate-950/84 px-5 sm:px-7 py-3 backdrop-blur-md shadow-2xl transition-colors duration-500"
              style={{
                borderColor: isSouthParkActive ? '#334155' : `${accent}3d`,
                boxShadow:
                  isSouthParkActive || isReducedFlashing
                    ? '0 18px 40px -14px rgba(0,0,0,0.82)'
                    : `0 18px 42px -12px rgba(0,0,0,0.86), 0 0 28px -14px ${accent}55`,
              }}
            >
              <DockIconButton
                label="Modes"
                fullTitle="All Modes Gallery"
                onClick={onOpenModeGallery}
                icon={<LayoutGrid className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.modes.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.modes.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.modes.dockLabelHoverClass}
              />
              <DockIconButton
                label="Gallery"
                fullTitle="Boss Gallery Museum"
                onClick={onOpenBossGallery}
                icon={<Frame className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.gallery.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.gallery.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.gallery.dockLabelHoverClass}
              />
              <DockIconButton
                label="Music"
                fullTitle="Music Jukebox & Splash Scenes"
                onClick={onOpenJukebox}
                icon={<Music className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.music.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.music.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.music.dockLabelHoverClass}
              />
              <DockIconButton
                label="Daily"
                fullTitle="Daily Challenges"
                onClick={onOpenDaily}
                badgeCount={unclaimedDailyCount}
                icon={<Calendar className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.daily.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.daily.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.daily.dockLabelHoverClass}
              />
              <DockIconButton
                label="Records"
                fullTitle={isStaticItch ? 'Records & Trophies' : 'Leaderboards & Trophies'}
                onClick={onOpenLeaderboards}
                icon={<Trophy className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.records.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.records.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.records.dockLabelHoverClass}
              />
              <DockIconButton
                label="Bongo"
                slashed={!isDesktopApp || isStaticItch}
                fullTitle={
                  !isDesktopApp || isStaticItch
                    ? 'Bongo Boss (Desktop app only — not applicable on web/itch)'
                    : 'Bongo Boss Companion'
                }
                onClick={onLaunchBongoBoss}
                icon={<Smile className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.bongo.dockIconClass}`} />}
                ringClass={
                  !isDesktopApp || isStaticItch
                    ? 'border-rose-400/35 bg-rose-950/35 group-hover:border-rose-400/70 group-hover:bg-rose-950/55'
                    : DOCK_ACCENTS.bongo.dockRingClass
                }
                labelHoverClass={DOCK_ACCENTS.bongo.dockLabelHoverClass}
              />
              <DockIconButton
                label={customKeybindCount > 0 ? `Keys (${customKeybindCount})` : 'Controls'}
                fullTitle={customKeybindCount > 0 ? `Controls (${customKeybindCount} Custom)` : 'Controls & Keybinds'}
                onClick={onOpenControls}
                icon={<Keyboard className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.controls.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.controls.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.controls.dockLabelHoverClass}
              />
              <DockIconButton
                label="Settings"
                fullTitle="Settings & Visuals"
                onClick={onOpenSettings}
                icon={<SlidersHorizontal className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.settings.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.settings.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.settings.dockLabelHoverClass}
              />
              {cheatUnlocked && (
                <div className="ml-1 flex flex-col items-center gap-1.5 border-l border-slate-700/80 pl-4 sm:pl-5">
                  <div className="flex h-14 sm:h-[60px] items-center">
                    <TheCheatButton
                      activeCount={activeCheatCount}
                      reducedFlashing={isReducedFlashing}
                      onClick={onOpenTheCheat}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[11px] sm:text-xs font-semibold leading-none text-amber-300/90">
                    Secret
                  </span>
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>
      {/* Preview-Box Launch Zoom Portal */}
      {launchAnim && (
        <div
          aria-hidden="true"
          className="sv-launch-portal pointer-events-none fixed z-[120] overflow-hidden bg-[#070b14]"
          style={
            launchAnim.expanded
              ? {
                  top: 0,
                  left: 0,
                  width: '100vw',
                  height: '100vh',
                  borderRadius: 0,
                  borderWidth: 0,
                  borderStyle: 'solid',
                  borderColor: 'transparent',
                  boxShadow: 'none',
                  opacity: launchAnim.fadingOut ? 0 : 1,
                }
              : {
                  top: `${launchAnim.rect.top}px`,
                  left: `${launchAnim.rect.left}px`,
                  width: `${launchAnim.rect.width}px`,
                  height: `${launchAnim.rect.height}px`,
                  borderRadius: '1rem',
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderColor: `${launchAnim.mode.accentHex}cc`,
                  boxShadow: isSouthParkActive
                    ? '0 20px 36px -14px rgba(0,0,0,0.85)'
                    : `0 24px 52px -12px rgba(0,0,0,0.88), 0 0 36px -4px ${launchAnim.mode.accentHex}66`,
                  opacity: 1,
                }
          }
        >
          {!launchAnim.heroFailed ? (
            <img
              src={launchAnim.mode.heroPath}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="relative flex h-full w-full flex-col items-center justify-center gap-3"
              style={
                isSouthParkActive
                  ? { backgroundColor: '#171f2b' }
                  : {
                      backgroundImage: `radial-gradient(80% 90% at 50% 50%, ${launchAnim.mode.accentHex}28 0%, #090d16 74%)`,
                    }
              }
            >
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
                viewBox="0 0 160 100"
                preserveAspectRatio="none"
              >
                <line x1="0" y1="0" x2="160" y2="100" stroke={launchAnim.mode.accentHex} strokeWidth="0.6" />
                <line x1="160" y1="0" x2="0" y2="100" stroke={launchAnim.mode.accentHex} strokeWidth="0.6" />
              </svg>
              <ModeGlyph
                icon={launchAnim.mode.icon}
                className="h-16 w-16 opacity-90"
                style={{ color: launchAnim.mode.accentHex }}
              />
            </div>
          )}
          <div
            className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
            style={{
              backgroundColor: launchAnim.expanded ? 'rgba(6, 9, 18, 0.22)' : 'rgba(0, 0, 0, 0.34)',
            }}
          >
            <span
              className={`font-display text-center font-extrabold tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.92)] transition-transform duration-300 ${
                launchAnim.expanded ? 'scale-125 text-4xl sm:text-5xl lg:text-6xl' : 'text-lg sm:text-xl lg:text-2xl'
              }`}
            >
              {launchAnim.mode.title}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
