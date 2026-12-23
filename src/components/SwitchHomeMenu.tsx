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
import { NowPlayingBar } from './NowPlayingBar';
import type { AudioTelemetry, UiSoundId } from '../game/audio';

interface SwitchHomeMenuProps {
  focusedMode: ModeCatalogEntry;
  shelfModes: ModeCatalogEntry[];
  multiplayerModes: ModeCatalogEntry[];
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
  onOpenModeConfig: (mode: ModeCatalogEntry, options?: { recordRecent?: boolean }) => void;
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
  onUiSound?: (kind: UiSoundId) => void;
  nowPlayingTitle?: string;
  musicShuffle?: boolean;
  isBankLocked?: boolean;
  lockedMusicLabel?: string;
  getAudioTelemetry?: () => AudioTelemetry | null;
  onStepTrack?: (delta: -1 | 1) => void;
  onToggleShuffle?: () => void;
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

/** Caches missing drop-in banner/hero PNG URLs for Multiplayer cards so placeholders never flicker. */
const failedMultiplayerArtUrls = new Set<string>();

function getMultiplayerCardCopy(mode: ModeCatalogEntry): { title: string; subtitle: string } {
  switch (mode.id) {
    case 'online':
      return { title: 'Online Arena', subtitle: '2P · Room Code' };
    case 'coop':
      return { title: 'Local Co-Op', subtitle: '2–4P · Local' };
    case 'pvp':
      return { title: 'Local PvP', subtitle: '2–4P · Local' };
    default:
      return { title: mode.title, subtitle: mode.meta };
  }
}

function MultiplayerBannerCard({
  mode,
  isFocused,
  isSouthParkActive,
  isReducedFlashing,
  onSelect,
}: {
  mode: ModeCatalogEntry;
  isFocused: boolean;
  isSouthParkActive: boolean;
  isReducedFlashing: boolean;
  onSelect: () => void;
}) {
  const bannerPath = `./assets/modes/${mode.id}-banner.png`;
  const [bannerFailed, setBannerFailed] = useState(() => failedMultiplayerArtUrls.has(bannerPath));
  const [heroFailed, setHeroFailed] = useState(() => failedMultiplayerArtUrls.has(mode.heroPath));

  useEffect(() => {
    setBannerFailed(failedMultiplayerArtUrls.has(bannerPath));
    setHeroFailed(failedMultiplayerArtUrls.has(mode.heroPath));
  }, [bannerPath, mode.heroPath]);

  const activeSrc = !bannerFailed ? bannerPath : !heroFailed ? mode.heroPath : null;
  const isBannerArt = activeSrc === bannerPath;
  const { title, subtitle } = getMultiplayerCardCopy(mode);
  const accent = isSouthParkActive ? '#cbd5e1' : mode.accentHex;

  return (
    <button
      type="button"
      data-mp-id={mode.id}
      onClick={onSelect}
      className={`group relative flex h-[108px] sm:h-[122px] lg:h-[144px] xl:h-[164px] w-full items-center overflow-hidden rounded-2xl border-2 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer ${
        isFocused
          ? isBannerArt
            ? '-translate-y-0.5 bg-[#060c1c]'
            : '-translate-y-0.5 bg-slate-950/96'
          : isBannerArt
            ? 'border-slate-800/90 bg-[#060c1c] hover:-translate-y-0.5 hover:border-slate-600'
            : 'border-slate-800/90 bg-slate-950/88 hover:-translate-y-0.5 hover:border-slate-600'
      }`}
      style={
        isFocused
          ? {
              borderColor: accent,
              boxShadow:
                isSouthParkActive || isReducedFlashing
                  ? '0 14px 28px -12px rgba(0,0,0,0.82)'
                  : `0 16px 32px -12px ${accent}55, 0 0 0 1px ${accent}3a`,
            }
          : undefined
      }
    >
      {/* Right-aligned banner art matched to card height (never sliced top/bottom), or heroPath/glyph fallback */}
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 overflow-hidden ${
          isBannerArt ? 'w-full flex justify-end' : 'w-[68%]'
        }`}
        aria-hidden="true"
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => {
              failedMultiplayerArtUrls.add(activeSrc);
              if (activeSrc === bannerPath) {
                setBannerFailed(true);
              } else {
                setHeroFailed(true);
              }
            }}
            className={
              isBannerArt
                ? `h-full w-auto max-w-none shrink-0 select-none origin-right transition-transform duration-300 group-hover:scale-[1.03] ${
                    isSouthParkActive ? 'opacity-82' : 'opacity-100'
                  }`
                : `h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105 ${
                    isSouthParkActive ? 'opacity-80' : 'opacity-95'
                  }`
            }
          />
        ) : (
          <div
            className="relative flex h-full w-full items-center justify-end pr-6 sm:pr-8"
            style={
              isSouthParkActive
                ? { backgroundColor: '#192231' }
                : {
                    backgroundImage: `radial-gradient(90% 130% at 80% 50%, ${accent}34 0%, ${accent}10 48%, rgba(7, 10, 18, 0) 100%)`,
                  }
            }
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
              viewBox="0 0 240 100"
              preserveAspectRatio="none"
            >
              <line x1="60" y1="0" x2="170" y2="100" stroke={accent} strokeWidth="0.9" />
              <line x1="120" y1="0" x2="230" y2="100" stroke={accent} strokeWidth="0.9" />
              <line x1="180" y1="0" x2="240" y2="54" stroke={accent} strokeWidth="0.9" />
              <circle cx="195" cy="50" r="38" fill="none" stroke={accent} strokeWidth="0.8" strokeDasharray="4 4" />
            </svg>
            <ModeGlyph
              icon={mode.icon}
              className="relative z-10 h-11 w-11 sm:h-12 sm:w-12 lg:h-14 lg:w-14 opacity-90 transition-transform duration-300 group-hover:scale-110"
              style={{ color: accent }}
            />
          </div>
        )}
        {/* Smooth fade matched to #060C1C banner left edge */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: isBannerArt
              ? 'linear-gradient(90deg, rgba(6, 12, 28, 1) 0%, rgba(6, 12, 28, 0.92) 20%, rgba(6, 12, 28, 0.25) 34%, rgba(6, 12, 28, 0) 46%)'
              : 'linear-gradient(90deg, rgba(2, 6, 23, 1) 0%, rgba(2, 6, 23, 0.92) 20%, rgba(2, 6, 23, 0.22) 55%, rgba(2, 6, 23, 0.04) 100%)',
          }}
        />
      </div>

      {/* Left Title & Meta */}
      <div className="relative z-10 flex min-w-0 flex-col justify-center pl-5 sm:pl-7 pr-4">
        <span className="truncate font-display text-xl sm:text-2xl lg:text-[26px] font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(6,12,28,0.95)]">
          {title}
        </span>
        <span
          className="mt-1 truncate text-xs sm:text-sm font-semibold leading-tight drop-shadow-[0_1px_6px_rgba(6,12,28,0.95)]"
          style={{ color: accent }}
        >
          {subtitle}
        </span>
      </div>
    </button>
  );
}

/**
 * Nintendo Switch-inspired home screen combining a fullscreen active-mode hero
 * stage, horizontal recently-played launcher shelf, dedicated multiplayer row,
 * and labeled circular icon dock.
 */
export function SwitchHomeMenu({
  focusedMode,
  shelfModes,
  multiplayerModes,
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
  onOpenModeConfig,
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
  onUiSound,
  nowPlayingTitle,
  musicShuffle = false,
  isBankLocked = false,
  lockedMusicLabel,
  getAudioTelemetry,
  onStepTrack,
  onToggleShuffle,
}: SwitchHomeMenuProps) {
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const multiplayerRef = useRef<HTMLDivElement | null>(null);
  const [activeRow, setActiveRow] = useState<'shelf' | 'multiplayer'>(() =>
    multiplayerModes.some((m) => m.id === focusedMode.id) ? 'multiplayer' : 'shelf',
  );
  const [activeInputDevice, setActiveInputDevice] = useState<'keyboard' | 'gamepad'>('keyboard');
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

  const triggerLaunch = (
    mode: ModeCatalogEntry,
    onComplete?: () => void,
    isConfigHandoff = false,
  ) => {
    if (launchingRef.current) return;
    onUiSound?.('confirm');
    const complete = onComplete ?? (() => onLaunchMode(mode));
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (isReducedFlashing || prefersReduced || mmtmEnabled) {
      complete();
      return;
    }

    const previewEl = document.querySelector<HTMLElement>('[data-sv-hero-preview="true"]');
    const rect = previewEl?.getBoundingClientRect();
    if (!previewEl || !rect || rect.width < 40 || rect.height < 40) {
      complete();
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

    const mountDelayMs = isConfigHandoff ? 420 : 440;
    const fadeDelayMs = isConfigHandoff ? 680 : 1080;
    const clearDelayMs = isConfigHandoff ? 1040 : 1480;

    // Mount the mode setup or intro/3D scene behind the fullscreen preview image once zoomed in.
    launchTimersRef.current.push(
      window.setTimeout(() => {
        complete();
      }, mountDelayMs),
    );
    // Hold the preview image comfortably so the handoff never feels like a glitch, then dissolve.
    launchTimersRef.current.push(
      window.setTimeout(() => {
        setLaunchAnim((prev) => (prev ? { ...prev, fadingOut: true } : null));
      }, fadeDelayMs),
    );
    launchTimersRef.current.push(
      window.setTimeout(() => {
        clearLaunchTimers();
        launchingRef.current = false;
        setLaunchAnim(null);
      }, clearDelayMs),
    );
  };

  const triggerCardActivate = (mode: ModeCatalogEntry, recordRecent = true) => {
    if (mode.hasCustomizeOptions) {
      triggerLaunch(mode, () => onOpenModeConfig(mode, { recordRecent }), true);
      return;
    }
    triggerLaunch(mode);
  };

  // Sync the hero showcase immediately when gamepad navigation moves across Quick Launch or Multiplayer tiles.
  useEffect(() => {
    const shelfEl = shelfRef.current;
    const mpEl = multiplayerRef.current;
    if (shortcutsDisabled) return;

    const onShelfGamepadFocus = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const shelfId = target?.getAttribute('data-shelf-id');
      if (!shelfId) return;
      const silent = Boolean((e as CustomEvent<{ silent?: boolean }>).detail?.silent);
      setActiveRow('shelf');
      setActiveInputDevice('gamepad');
      if (shelfId === focusedModeIdRef.current) return;
      const nextMode = shelfModes.find((m) => m.id === shelfId);
      if (nextMode) {
        if (!silent) onUiSound?.('focus');
        onFocusMode(nextMode);
      }
    };

    const onMpGamepadFocus = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const mpId = target?.getAttribute('data-mp-id');
      if (!mpId) return;
      const silent = Boolean((e as CustomEvent<{ silent?: boolean }>).detail?.silent);
      setActiveRow('multiplayer');
      setActiveInputDevice('gamepad');
      if (mpId === focusedModeIdRef.current) return;
      const nextMode = multiplayerModes.find((m) => m.id === mpId);
      if (nextMode) {
        if (!silent) onUiSound?.('focus');
        onFocusMode(nextMode);
      }
    };

    const onAnyGamepadFocus = (e: Event) => {
      setActiveInputDevice('gamepad');
      const target = e.target as HTMLElement | null;
      const silent = Boolean((e as CustomEvent<{ silent?: boolean }>).detail?.silent);
      if (silent || !target) return;
      if (target.hasAttribute('data-shelf-id') || target.hasAttribute('data-mp-id')) return;
      onUiSound?.('focus');
    };
    const onPointerInput = () => setActiveInputDevice('keyboard');

    shelfEl?.addEventListener('sv-gamepad-focus', onShelfGamepadFocus);
    mpEl?.addEventListener('sv-gamepad-focus', onMpGamepadFocus);
    document.addEventListener('sv-gamepad-focus', onAnyGamepadFocus);
    window.addEventListener('pointerdown', onPointerInput, { passive: true });
    return () => {
      shelfEl?.removeEventListener('sv-gamepad-focus', onShelfGamepadFocus);
      mpEl?.removeEventListener('sv-gamepad-focus', onMpGamepadFocus);
      document.removeEventListener('sv-gamepad-focus', onAnyGamepadFocus);
      window.removeEventListener('pointerdown', onPointerInput);
    };
  }, [shortcutsDisabled, shelfModes, multiplayerModes, onFocusMode, onUiSound]);

  // ArrowLeft/Right cycles the active row; ArrowUp/Down switches between Quick Launch and Multiplayer; Enter activates.
  useEffect(() => {
    if (shortcutsDisabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      setActiveInputDevice('keyboard');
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
      if (e.key === 'ArrowDown' && activeRow === 'shelf' && multiplayerModes.length > 0) {
        e.preventDefault();
        setActiveRow('multiplayer');
        const nextMode =
          multiplayerModes.find((m) => m.id === focusedMode.id) ?? multiplayerModes[0];
        if (nextMode) {
          onUiSound?.('focus');
          onFocusMode(nextMode);
        }
        return;
      }
      if (e.key === 'ArrowUp' && activeRow === 'multiplayer' && shelfModes.length > 0) {
        e.preventDefault();
        setActiveRow('shelf');
        const nextMode = shelfModes.find((m) => m.id === focusedMode.id) ?? shelfModes[0];
        if (nextMode) {
          onUiSound?.('focus');
          onFocusMode(nextMode);
          const el = shelfRef.current?.querySelector<HTMLElement>(
            `[data-shelf-id="${nextMode.id}"]`,
          );
          el?.scrollIntoView({
            behavior: isReducedFlashing ? 'auto' : 'smooth',
            inline: 'center',
            block: 'nearest',
          });
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const list = activeRow === 'multiplayer' ? multiplayerModes : shelfModes;
        if (list.length === 0) return;
        e.preventDefault();
        const currentIdx = list.findIndex((m) => m.id === focusedMode.id);
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          currentIdx < 0 ? 0 : (currentIdx + delta + list.length) % list.length;
        const nextMode = list[nextIdx];
        if (nextMode) {
          onUiSound?.('focus');
          onFocusMode(nextMode);
          if (activeRow === 'shelf') {
            const el = shelfRef.current?.querySelector<HTMLElement>(
              `[data-shelf-id="${nextMode.id}"]`,
            );
            el?.scrollIntoView({
              behavior: isReducedFlashing ? 'auto' : 'smooth',
              inline: 'center',
              block: 'nearest',
            });
          }
        }
      } else if (e.key === 'Enter' && target === document.body) {
        e.preventDefault();
        triggerCardActivate(focusedMode, activeRow === 'shelf');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsDisabled,
    activeRow,
    shelfModes,
    multiplayerModes,
    focusedMode,
    onFocusMode,
    onOpenModeConfig,
    onLaunchMode,
    onUiSound,
    isReducedFlashing,
    mmtmEnabled,
  ]);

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
      <div className="relative z-10 flex h-full w-full flex-col gap-2.5 sm:gap-3 px-5 py-3 md:px-10 md:py-4 lg:px-12 lg:py-4">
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

          {nowPlayingTitle && onStepTrack && onToggleShuffle && (
            <div className="hidden md:flex flex-1 min-w-0 justify-center px-2">
              <NowPlayingBar
                variant="home"
                trackTitle={nowPlayingTitle}
                muted={muted}
                shuffle={musicShuffle}
                isBankLocked={isBankLocked}
                lockedLabel={lockedMusicLabel}
                accentHex={accent}
                isReducedFlashing={isReducedFlashing}
                isSouthParkActive={isSouthParkActive}
                getAudioTelemetry={getAudioTelemetry}
                onStepTrack={onStepTrack}
                onToggleShuffle={onToggleShuffle}
                onOpenJukebox={onOpenJukebox}
                onUiSound={onUiSound}
              />
            </div>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUiSound?.('confirm');
                onStartDemoMode();
              }}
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
                  onClick={() => {
                    onUiSound?.('confirm');
                    onOpenAccount();
                  }}
                  className="flex h-10 items-center rounded-full border border-slate-700/90 bg-slate-900/88 px-4 text-sm font-semibold text-sky-300 transition-colors hover:border-sky-400/70 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <span className="max-w-[140px] truncate">{authNickname}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    onUiSound?.('confirm');
                    onSignIn();
                  }}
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
                onClick={() => {
                  onUiSound?.('back');
                  onRequestShutdown();
                }}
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
        <section className="max-w-3xl w-full shrink-0 pt-0.5 pb-0.5 sm:pt-1 sm:pb-1">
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

            <div className="mt-1.5 flex h-[52px] sm:h-[68px] lg:h-[82px] xl:h-[96px] items-end overflow-hidden">
              <h2
                className={`w-full pb-0.5 font-display font-extrabold leading-[1.05] tracking-tight text-white whitespace-nowrap truncate ${getHeroTitleSizeClass(focusedMode.title)}`}
              >
                {focusedMode.title}
              </h2>
            </div>

            <div className="mt-2 flex h-[40px] sm:h-[44px] xl:h-[52px] max-w-2xl items-start overflow-hidden">
              <p
                className={`text-slate-200/90 leading-snug line-clamp-2 ${getHeroTaglineSizeClass(focusedMode.tagline)}`}
              >
                {focusedMode.tagline}
              </p>
            </div>
          </div>

          <div className="mt-3 sm:mt-3.5 flex h-12 sm:h-14 flex-nowrap items-center gap-3 sm:gap-3.5 shrink-0">
            <button
              type="button"
              data-start="true"
              onClick={() => triggerLaunch(focusedMode)}
              className="flex h-12 sm:h-14 items-center gap-3 rounded-xl px-8 sm:px-9 text-base font-bold text-slate-950 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{
                backgroundColor: isSouthParkActive ? '#e2e8f0' : accent,
                boxShadow:
                  isSouthParkActive || isReducedFlashing
                    ? '0 10px 24px -10px rgba(0,0,0,0.65)'
                    : `0 12px 32px -10px ${accent}99, 0 0 0 1px rgba(255,255,255,0.2) inset`,
              }}
            >
              <Play className="h-5 w-5 fill-current shrink-0" />
              <span>
                {focusedMode.id === 'online'
                  ? 'Open Lobby'
                  : shelfModes[0]?.id === focusedMode.id
                    ? 'Continue'
                    : 'Play Now'}
              </span>
            </button>

            {focusedMode.hasCustomizeOptions && focusedMode.id !== 'online' && (
              <button
                type="button"
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenCustomize();
                }}
                className="flex h-12 sm:h-14 items-center gap-2.5 rounded-xl border-2 border-slate-600/85 bg-slate-900/85 px-6 sm:px-7 text-base font-semibold text-slate-100 transition-all duration-200 hover:border-slate-300/80 hover:bg-slate-800/90 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <SlidersHorizontal className="h-5 w-5 text-slate-200 shrink-0" />
                <span>Customize</span>
              </button>
            )}
          </div>
        </section>

        {/* Bottom Switch Shelf + Multiplayer Row + Labeled Circular Icon Dock */}
        <div className="flex flex-1 min-h-0 flex-col gap-2.5 sm:gap-3">
          {/* Horizontal Quick-Launch Shelf with Pinned "All Modes" Tile */}
          <div className="flex flex-1 min-h-0 max-h-[400px] flex-col gap-1.5">
            <div className="flex items-center justify-between text-sm sm:text-base text-slate-300 px-0.5 shrink-0">
              <span className="font-bold">Quick Launch</span>
              <span className="hidden sm:inline font-mono-num text-xs sm:text-sm text-slate-400">
                {activeInputDevice === 'gamepad'
                  ? 'D-Pad Rows & Browse · A Open · B Back'
                  : '↑ ↓ Rows · ← → Browse · Enter to open'}
              </span>
            </div>

            <div
              data-gamepad-scroll-row="true"
              className="flex flex-1 min-h-[140px] items-stretch gap-3.5 sm:gap-4"
            >
              <div
                ref={shelfRef}
                onWheel={(e) => {
                  if (shelfRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    shelfRef.current.scrollLeft += e.deltaY;
                  }
                }}
                className="flex flex-1 min-w-0 items-stretch gap-3.5 sm:gap-4 overflow-x-auto pb-1.5 pt-1 px-0.5"
              >
                {shelfModes.map((mode, idx) => {
                  const isFocused = activeRow === 'shelf' && mode.id === focusedMode.id;
                  const isInitialGamepadTarget =
                    isFocused ||
                    (activeRow === 'shelf' &&
                      !shelfModes.some((m) => m.id === focusedMode.id) &&
                      idx === 0);
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      data-shelf-id={mode.id}
                      data-gamepad-initial={isInitialGamepadTarget ? 'true' : undefined}
                      onClick={(e) => {
                        setActiveRow('shelf');
                        const isGamepadFocused =
                          e.currentTarget.getAttribute('data-gamepad-focus') === 'true';
                        if (isFocused || isGamepadFocused) {
                          triggerCardActivate(mode, true);
                        } else {
                          onUiSound?.('focus');
                          onFocusMode(mode);
                        }
                      }}
                      className={`group relative flex h-full w-[196px] sm:w-[222px] lg:w-[244px] xl:w-[266px] 2xl:w-[292px] shrink-0 flex-col overflow-hidden rounded-2xl border-2 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer ${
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
                      <div className="flex h-[56px] sm:h-[62px] shrink-0 flex-col justify-center px-3.5 sm:px-4">
                        <div
                          className={`truncate font-bold text-white leading-tight ${getShelfTitleSizeClass(mode.shortTitle)}`}
                        >
                          {mode.shortTitle}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-400">
                          {mode.groupLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Signature Switch "All Modes" Tile pinned visibly on the right */}
              <div className="pb-1.5 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onUiSound?.('confirm');
                    onOpenModeGallery();
                  }}
                  className="flex h-full w-[156px] sm:w-[178px] lg:w-[196px] xl:w-[216px] 2xl:w-[238px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-600/90 bg-slate-950/80 px-4 py-4 text-center text-slate-100 transition-transform transition-colors duration-150 hover:-translate-y-0.5 hover:border-sky-400/80 hover:bg-slate-900/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
                >
                  <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900/95 text-sky-300">
                    <LayoutGrid className="h-7 w-7 sm:h-8 sm:w-8" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-bold leading-tight">All Modes</div>
                    <div className="mt-0.5 font-mono-num text-xs sm:text-sm text-slate-400">
                      {totalModeCount} playable
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Dedicated Multiplayer Row */}
          {multiplayerModes.length > 0 && (
            <div className="flex shrink-0 flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm sm:text-base text-slate-300 px-0.5 shrink-0">
                <span className="font-bold">Multiplayer</span>
              </div>
              <div
                ref={multiplayerRef}
                data-gamepad-scroll-row="true"
                className={`grid gap-3 sm:gap-3.5 ${
                  multiplayerModes.length >= 3
                    ? 'grid-cols-1 sm:grid-cols-3'
                    : multiplayerModes.length === 2
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1'
                }`}
              >
                {multiplayerModes.map((mode) => (
                  <MultiplayerBannerCard
                    key={mode.id}
                    mode={mode}
                    isFocused={activeRow === 'multiplayer' && mode.id === focusedMode.id}
                    isSouthParkActive={isSouthParkActive}
                    isReducedFlashing={isReducedFlashing}
                    onSelect={() => {
                      setActiveRow('multiplayer');
                      onUiSound?.('confirm');
                      onFocusMode(mode);
                      onOpenModeConfig(mode, { recordRecent: false });
                    }}
                  />
                ))}
              </div>
            </div>
          )}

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
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenModeGallery();
                }}
                icon={<LayoutGrid className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.modes.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.modes.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.modes.dockLabelHoverClass}
              />
              <DockIconButton
                label="Gallery"
                fullTitle="Boss Gallery Museum"
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenBossGallery();
                }}
                icon={<Frame className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.gallery.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.gallery.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.gallery.dockLabelHoverClass}
              />
              <DockIconButton
                label="Music"
                fullTitle="Music Jukebox & Splash Scenes"
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenJukebox();
                }}
                icon={<Music className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.music.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.music.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.music.dockLabelHoverClass}
              />
              <DockIconButton
                label="Daily"
                fullTitle="Daily Challenges"
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenDaily();
                }}
                badgeCount={unclaimedDailyCount}
                icon={<Calendar className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.daily.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.daily.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.daily.dockLabelHoverClass}
              />
              <DockIconButton
                label="Records"
                fullTitle={isStaticItch ? 'Records & Trophies' : 'Leaderboards & Trophies'}
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenLeaderboards();
                }}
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
                onClick={() => {
                  onUiSound?.('confirm');
                  onLaunchBongoBoss();
                }}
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
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenControls();
                }}
                icon={<Keyboard className={`h-6 w-6 sm:h-[26px] sm:w-[26px] ${DOCK_ACCENTS.controls.dockIconClass}`} />}
                ringClass={DOCK_ACCENTS.controls.dockRingClass}
                labelHoverClass={DOCK_ACCENTS.controls.dockLabelHoverClass}
              />
              <DockIconButton
                label="Settings"
                fullTitle="Settings & Visuals"
                onClick={() => {
                  onUiSound?.('confirm');
                  onOpenSettings();
                }}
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
                      onClick={() => {
                        onUiSound?.('confirm');
                        onOpenTheCheat();
                      }}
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
