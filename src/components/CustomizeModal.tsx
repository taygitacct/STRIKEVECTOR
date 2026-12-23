import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, Gamepad2, SlidersHorizontal, Swords, Wifi, X } from 'lucide-react';
import { NowPlayingBar } from './NowPlayingBar';
import { ModeArtSlot } from './ModeArtSlot';
import {
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import type { AudioTelemetry, UiSoundId } from '../game/audio';
import type { ModeCatalogEntry } from '../game/modeCatalog';

const CustomizeUiSoundContext = createContext<((kind: UiSoundId) => void) | undefined>(undefined);

export type CustomizeSectionId = 'loadout' | 'rules' | 'controls' | 'lobby';

export interface CustomizeSectionDef {
  id: CustomizeSectionId;
  label: string;
  subtitle: string;
  icon: 'swords' | 'sliders' | 'gamepad' | 'wifi';
}

const SECTION_ICON_MAP = {
  swords: Swords,
  sliders: SlidersHorizontal,
  gamepad: Gamepad2,
  wifi: Wifi,
} as const;

interface CustomizeToggleRowProps {
  title: string;
  description: string;
  valueLabel: string;
  active?: boolean;
  disabled?: boolean;
  showChevron?: boolean;
  accentTone?: 'sky' | 'amber' | 'emerald' | 'rose' | 'slate';
  icon: ReactNode;
  onClick: () => void;
}

/**
 * Hairline-divided Switch-glass toggle row matching MenuSettingsModal's row rhythm.
 */
export function CustomizeToggleRow({
  title,
  description,
  valueLabel,
  active = false,
  disabled = false,
  showChevron = false,
  accentTone = 'amber',
  icon,
  onClick,
}: CustomizeToggleRowProps) {
  const onUiSound = useContext(CustomizeUiSoundContext);
  const valueClass = active
    ? accentTone === 'amber'
      ? 'text-amber-300'
      : accentTone === 'emerald'
        ? 'text-emerald-300'
        : accentTone === 'rose'
          ? 'text-rose-300'
          : accentTone === 'sky'
            ? 'text-sky-300'
            : 'text-slate-100'
    : 'text-slate-400';

  const iconFrameClass = active
    ? accentTone === 'amber'
      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
      : accentTone === 'emerald'
        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
        : accentTone === 'rose'
          ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
          : 'border-sky-400/50 bg-sky-500/15 text-sky-200'
    : 'border-slate-800 bg-slate-900/90 text-slate-300 group-hover:border-slate-700';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (!disabled) {
          onUiSound?.(showChevron ? 'confirm' : active ? 'toggle_off' : 'toggle_on');
        }
        onClick();
      }}
      className={`group flex w-full items-center justify-between gap-4 border-b border-slate-800/80 px-2 py-4 text-left transition-colors rounded-lg ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-slate-900/70'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${iconFrameClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm sm:text-[15px] font-semibold text-white leading-tight truncate">
            {title}
          </div>
          <div className="mt-1 text-xs text-slate-400 leading-snug">
            {description}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className={`font-mono-num text-xs sm:text-sm font-semibold whitespace-nowrap ${valueClass}`}>
          {valueLabel}
        </span>
        {showChevron && (
          <ChevronRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300" />
        )}
      </div>
    </button>
  );
}

interface CustomizeModalProps {
  open: boolean;
  modeKey: string;
  mode?: ModeCatalogEntry;
  title: string;
  subtitle: string;
  accentHex?: string;
  isSouthParkActive?: boolean;
  sections: ReadonlyArray<CustomizeSectionDef>;
  panelStyle?: CSSProperties;
  primaryCtaLabel?: string;
  primaryCtaSecondaryStyle?: boolean;
  onPrimaryCta?: () => void;
  onUiSound?: (kind: UiSoundId) => void;
  onClose: () => void;
  nowPlayingTitle?: string;
  muted?: boolean;
  musicShuffle?: boolean;
  isBankLocked?: boolean;
  lockedMusicLabel?: string;
  isReducedFlashing?: boolean;
  getAudioTelemetry?: () => AudioTelemetry | null;
  onStepTrack?: (delta: -1 | 1) => void;
  onToggleShuffle?: () => void;
  onOpenJukebox?: () => void;
  renderSection: (sectionId: CustomizeSectionId) => ReactNode;
}

/**
 * Split-pane Nintendo Switch–glass Customize modal mirroring MenuSettingsModal.
 * Uses z-40 so nested z-50 modals (Boss Avatar, Boss Stats, Boss Gallery) stack above it.
 */
export function CustomizeModal({
  open,
  modeKey,
  mode,
  title,
  subtitle,
  accentHex = '#38bdf8',
  isSouthParkActive = false,
  sections,
  panelStyle,
  primaryCtaLabel,
  primaryCtaSecondaryStyle = false,
  onPrimaryCta,
  onUiSound,
  onClose,
  nowPlayingTitle,
  muted = false,
  musicShuffle = false,
  isBankLocked = false,
  lockedMusicLabel,
  isReducedFlashing = false,
  getAudioTelemetry,
  onStepTrack,
  onToggleShuffle,
  onOpenJukebox,
  renderSection,
}: CustomizeModalProps) {
  const defaultSectionId: CustomizeSectionId = sections[0]?.id ?? 'loadout';
  const [activeSection, setActiveSection] = useState<CustomizeSectionId>(defaultSectionId);
  const prevOpenRef = useRef(false);
  const prevModeKeyRef = useRef(modeKey);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const glowLevelRef = useRef(0);
  const canPulseBackdrop = open && !isSouthParkActive && !isReducedFlashing && !muted && Boolean(getAudioTelemetry);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    const modeChanged = modeKey !== prevModeKeyRef.current;
    if (justOpened || modeChanged) {
      setActiveSection(sections[0]?.id ?? 'loadout');
    } else if (sections.length > 0 && !sections.some((s) => s.id === activeSection)) {
      setActiveSection(sections[0].id);
    }
    prevOpenRef.current = open;
    prevModeKeyRef.current = modeKey;
  }, [open, modeKey, sections, activeSection]);

  useEffect(() => {
    const el = glowRef.current;
    if (!el || !open || isSouthParkActive) return;

    if (!canPulseBackdrop) {
      glowLevelRef.current = 0;
      el.style.opacity = '0.24';
      el.style.transform = 'scale(1)';
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const tel = getAudioTelemetry?.();
      const target = tel?.isLiveAudio
        ? Math.min(1, tel.bass * 0.58 + tel.pulse * 0.34 + tel.mid * 0.18)
        : 0;
      const lerp = Math.min(1, dt * (target > glowLevelRef.current ? 10 : 5.5));
      const next = glowLevelRef.current + (target - glowLevelRef.current) * lerp;
      glowLevelRef.current = next;

      el.style.opacity = (0.22 + next * 0.24).toFixed(3);
      el.style.transform = `scale(${(1 + next * 0.045).toFixed(4)})`;

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isSouthParkActive, canPulseBackdrop, getAudioTelemetry]);

  if (!open || sections.length === 0) return null;

  const resolvedSection = sections.some((s) => s.id === activeSection)
    ? activeSection
    : sections[0].id;
  const activeMeta = sections.find((s) => s.id === resolvedSection) ?? sections[0];
  const indicatorHex = isSouthParkActive ? '#e2e8f0' : accentHex;
  const secondaryHex = isSouthParkActive ? '#94a3b8' : deriveSecondaryAccent(indicatorHex);
  const HeaderIcon = SECTION_ICON_MAP[activeMeta.icon];
  const customizeAtmosphereStyle = {
    ...(panelStyle ?? {}),
    '--sv-hero-accent': indicatorHex,
    '--sv-hero-accent-2': secondaryHex,
    '--sv-hero-base': isSouthParkActive ? '#171f2b' : deriveAmbientBaseColor(indicatorHex),
  } as CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 h-screen w-screen overflow-hidden bg-[#0b0d12]"
    >
      <div
        className={`sv-menu-themed sv-screen-enter sv-home-atmosphere relative flex h-full w-full flex-col overflow-hidden text-slate-100 ${
          isSouthParkActive ? 'bg-[#171f2b]' : 'sv-gallery-wash'
        }`}
        style={customizeAtmosphereStyle}
      >
        {/* Focused mode hero backdrop peek, gentle audio-reactive glow & readability scrim (disabled in South Park matte mode) */}
        {!isSouthParkActive && (
          <>
            {mode && (
              <ModeArtSlot
                mode={mode}
                variant="backdrop"
                matte={false}
                className="z-0"
              />
            )}
            <div
              ref={glowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 origin-center transform-gpu"
              style={{
                opacity: 0.24,
                backgroundImage: `radial-gradient(56% 62% at 78% 24%, ${indicatorHex}66 0%, transparent 66%), radial-gradient(48% 54% at 18% 82%, ${secondaryHex}40 0%, transparent 70%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(9,11,16,0.88) 0%, rgba(9,11,16,0.68) 48%, rgba(9,11,16,0.48) 100%), linear-gradient(180deg, rgba(9,11,16,0.44) 0%, rgba(9,11,16,0.16) 46%, rgba(9,11,16,0.74) 100%)',
              }}
            />
          </>
        )}

        {/* Switch-style Top Bar */}
        <header
          className="relative z-10 flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0 transition-[background-image] duration-500"
          style={
            isSouthParkActive
              ? undefined
              : {
                  backgroundImage: `linear-gradient(96deg, ${indicatorHex}22 0%, ${indicatorHex}08 32%, rgba(13,16,23,0) 68%)`,
                }
          }
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900"
              style={{ color: indicatorHex }}
            >
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-xs text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {nowPlayingTitle && onStepTrack && onToggleShuffle && onOpenJukebox && (
              <div className="hidden md:flex shrink-0">
                <NowPlayingBar
                  variant="modal"
                  trackTitle={nowPlayingTitle}
                  muted={muted}
                  shuffle={musicShuffle}
                  isBankLocked={isBankLocked}
                  lockedLabel={lockedMusicLabel}
                  accentHex={indicatorHex}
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

            <button
              type="button"
              onClick={() => {
                onUiSound?.('back');
                onClose();
              }}
              aria-label="Close Customize Panel"
              title="Close (Esc / B)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Split Pane (Left Switch Sidebar + Right Hairline Content) */}
        <div className="relative z-10 flex flex-1 min-h-0 flex-col md:flex-row">
          {sections.length > 1 ? (
            <nav
              aria-label="Customize Categories"
              className="flex md:w-64 lg:w-72 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
            >
              {sections.map((section) => {
                const Icon = SECTION_ICON_MAP[section.icon];
                const isSelected = section.id === resolvedSection;
                return (
                  <button
                    key={section.id}
                    type="button"
                    data-gamepad-initial={isSelected ? 'true' : undefined}
                    onClick={() => {
                      if (section.id !== resolvedSection) {
                        onUiSound?.('tab');
                      }
                      setActiveSection(section.id);
                    }}
                    className={`relative flex shrink-0 md:w-full items-center gap-3 rounded-xl px-3.5 py-2.5 md:py-3.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-slate-900/95 text-white'
                        : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="hidden md:block absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full"
                        style={{ backgroundColor: indicatorHex }}
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 md:h-5 md:w-5 shrink-0 ${
                        isSelected ? '' : 'text-slate-500'
                      }`}
                      style={isSelected ? { color: indicatorHex } : undefined}
                    />
                    <span className="min-w-0 md:pl-1">
                      <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                        {section.label}
                      </span>
                      <span className="hidden md:block mt-0.5 text-[11px] font-normal text-slate-400 truncate">
                        {section.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          ) : null}

          <main className="flex flex-1 min-w-0 flex-col overflow-y-auto px-5 sm:px-8 py-6">
            <div
              className={`mx-auto my-auto w-full space-y-5 ${
                sections.length > 1 ? 'max-w-3xl' : 'max-w-4xl'
              }`}
            >
              <div className="border-b border-slate-800/90 pb-3.5">
                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-none text-white">
                  {activeMeta.label}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
                  {activeMeta.subtitle}
                </p>
              </div>

              <CustomizeUiSoundContext.Provider value={onUiSound}>
                {renderSection(resolvedSection)}
              </CustomizeUiSoundContext.Provider>
            </div>
          </main>
        </div>

        {/* Switch-style Bottom Console Legend Bar */}
        <footer className="relative z-10 flex items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-3 shrink-0">
          <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                A
              </span>
              <span>Select</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                B
              </span>
              <span>Back</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUiSound?.('back');
                onClose();
              }}
              className="h-9 rounded-full border border-slate-700 bg-slate-900 px-5 text-xs font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Done
            </button>
            {primaryCtaLabel && onPrimaryCta && (
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  onUiSound?.('confirm');
                  onPrimaryCta();
                }}
                className={`h-9 rounded-full px-5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  primaryCtaSecondaryStyle ? 'sv-cta-secondary' : 'sv-cta-primary'
                }`}
              >
                {primaryCtaLabel}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
