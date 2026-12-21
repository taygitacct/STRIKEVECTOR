import { useEffect, useRef } from 'react';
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
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';
import { ModeArtSlot } from './ModeArtSlot';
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
  accentClass?: string;
}

function DockIconButton({
  label,
  fullTitle,
  onClick,
  icon,
  badgeCount = 0,
  slashed = false,
  accentClass = 'group-hover:border-sky-400/75 group-hover:bg-slate-800/95',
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
        className={`relative flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center rounded-full border-2 border-slate-700/90 bg-slate-900/92 text-slate-100 transition-transform transition-colors duration-150 group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-sky-400/80 ${accentClass}`}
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
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-500 px-1 font-mono-num text-[11px] font-bold leading-none text-slate-950">
            {badgeCount}
          </span>
        )}
      </span>
      <span
        className={`whitespace-nowrap text-[11px] sm:text-xs font-semibold leading-none transition-colors group-hover:text-white ${
          slashed ? 'text-slate-400/80' : 'text-slate-300'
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

  const focusedModeIdRef = useRef(focusedMode.id);
  focusedModeIdRef.current = focusedMode.id;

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
        onLaunchMode(focusedMode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutsDisabled, shelfModes, focusedMode, onFocusMode, onLaunchMode, isReducedFlashing]);

  return (
    <div
      data-sv-menu-overlay="true"
      className={`fixed inset-0 z-20 flex flex-col overflow-hidden ${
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
              className="flex h-10 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-semibold text-slate-100 transition-colors hover:border-emerald-400/70 hover:text-emerald-200 cursor-pointer whitespace-nowrap"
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
                  className="flex h-10 items-center rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-semibold text-sky-300 transition-colors hover:border-sky-400/70 cursor-pointer whitespace-nowrap"
                >
                  <span className="max-w-[140px] truncate">{authNickname}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignIn}
                  className="flex h-10 items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-medium text-slate-100 transition-colors hover:border-slate-500 cursor-pointer whitespace-nowrap disabled:opacity-60"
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
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900/88 text-slate-100 transition-colors hover:border-rose-400/80 hover:text-rose-300 cursor-pointer shrink-0"
              >
                <Power className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Fullscreen Hero Stage (Fixed Vertical Rhythm so Quick Launch cards never resize) */}
        <section className="max-w-3xl w-full shrink-0 pt-1 pb-1 sm:pt-2 sm:pb-2">
          <div className="flex h-6 flex-nowrap items-center gap-2.5 overflow-hidden whitespace-nowrap text-sm sm:text-base font-semibold text-slate-300 leading-none">
            <span className="shrink-0" style={{ color: accent }}>
              {focusedMode.groupLabel}
            </span>
            <span aria-hidden="true" className="shrink-0 text-slate-600">·</span>
            <span className="min-w-0 truncate">{focusedMode.meta}</span>
            {activeMutatorCount > 0 && focusedMode.hasCustomizeOptions && (
              <>
                <span aria-hidden="true" className="shrink-0 text-slate-600">·</span>
                <span className="shrink-0 text-amber-300 font-mono-num">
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

          <div className="mt-4 sm:mt-5 flex h-14 flex-nowrap items-center gap-3 sm:gap-3.5 shrink-0">
            <button
              type="button"
              data-start="true"
              onClick={() => onLaunchMode(focusedMode)}
              className="flex h-14 items-center gap-3 rounded-xl px-9 text-base font-bold text-slate-950 transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-xl"
              style={{
                backgroundColor: isSouthParkActive ? '#e2e8f0' : accent,
              }}
            >
              <Play className="h-5 w-5 fill-current shrink-0" />
              <span>Play Now</span>
            </button>

            {focusedMode.hasCustomizeOptions && (
              <button
                type="button"
                onClick={onOpenCustomize}
                className="flex h-14 items-center gap-2.5 rounded-xl border-2 border-slate-600/85 bg-slate-900/85 px-7 text-base font-semibold text-slate-100 transition-colors hover:border-slate-400 hover:bg-slate-800/90 cursor-pointer whitespace-nowrap"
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
                          onLaunchMode(mode);
                        } else {
                          onFocusMode(mode);
                        }
                      }}
                      className={`group relative flex h-full w-[210px] sm:w-[238px] lg:w-[260px] xl:w-[280px] 2xl:w-[312px] shrink-0 flex-col overflow-hidden rounded-2xl border-2 text-left transition-transform duration-150 focus-visible:outline-none cursor-pointer ${
                        isFocused
                          ? '-translate-y-1 bg-slate-900/95 shadow-2xl'
                          : 'border-slate-800/90 bg-slate-950/88 hover:-translate-y-0.5 hover:border-slate-600'
                      }`}
                      style={
                        isFocused
                          ? { borderColor: isSouthParkActive ? '#cbd5e1' : mode.accentHex }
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
                  className="flex h-full w-[172px] sm:w-[196px] lg:w-[216px] xl:w-[236px] 2xl:w-[260px] flex-col items-center justify-center gap-3.5 rounded-2xl border-2 border-dashed border-slate-600/90 bg-slate-950/80 px-4 py-5 text-center text-slate-100 transition-transform transition-colors duration-150 hover:-translate-y-0.5 hover:border-sky-400/80 hover:bg-slate-900/90 cursor-pointer"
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
            <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5 lg:gap-6 rounded-2xl border border-slate-800/90 bg-slate-950/82 px-5 sm:px-7 py-3 backdrop-blur-md shadow-2xl">
              <DockIconButton
                label="Modes"
                fullTitle="All Modes Gallery"
                onClick={onOpenModeGallery}
                icon={<LayoutGrid className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-sky-300" />}
              />
              <DockIconButton
                label="Gallery"
                fullTitle="Boss Gallery Museum"
                onClick={onOpenBossGallery}
                icon={<Frame className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-amber-200" />}
                accentClass="group-hover:border-amber-300/75 group-hover:bg-slate-800/95"
              />
              <DockIconButton
                label="Music"
                fullTitle="Music Jukebox & Splash Scenes"
                onClick={onOpenJukebox}
                icon={<Music className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-sky-300" />}
              />
              <DockIconButton
                label="Daily"
                fullTitle="Daily Challenges"
                onClick={onOpenDaily}
                badgeCount={unclaimedDailyCount}
                icon={<Calendar className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-emerald-300" />}
                accentClass="group-hover:border-emerald-400/75 group-hover:bg-slate-800/95"
              />
              <DockIconButton
                label="Records"
                fullTitle={isStaticItch ? 'Records & Trophies' : 'Leaderboards & Trophies'}
                onClick={onOpenLeaderboards}
                icon={<Trophy className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-amber-300" />}
                accentClass="group-hover:border-amber-400/75 group-hover:bg-slate-800/95"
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
                icon={<Smile className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-pink-300" />}
                accentClass={
                  !isDesktopApp || isStaticItch
                    ? 'group-hover:border-rose-400/65 group-hover:bg-slate-800/95'
                    : 'group-hover:border-pink-400/75 group-hover:bg-slate-800/95'
                }
              />
              <DockIconButton
                label={customKeybindCount > 0 ? `Keys (${customKeybindCount})` : 'Controls'}
                fullTitle={customKeybindCount > 0 ? `Controls (${customKeybindCount} Custom)` : 'Controls & Keybinds'}
                onClick={onOpenControls}
                icon={<Keyboard className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-cyan-300" />}
                accentClass="group-hover:border-cyan-400/75 group-hover:bg-slate-800/95"
              />
              <DockIconButton
                label="Settings"
                fullTitle="Settings & Visuals"
                onClick={onOpenSettings}
                icon={<SlidersHorizontal className="h-6 w-6 sm:h-[26px] sm:w-[26px] text-slate-100" />}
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
    </div>
  );
}
