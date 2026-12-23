import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Clock,
  EyeOff,
  Film,
  HardDrive,
  Monitor,
  Palette,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { IdleLoungeMinutes, IdleLoungeTarget } from '../game/types';
import { GRAPHICS_QUALITY_PROFILES, type GraphicsQualityId } from '../rendering/graphicsQuality';
import type { RenderEditionId } from '../rendering/renderEdition';
import type { DisplaySettings } from '../game/displaySettings';
import { getResolutionOption } from '../game/displaySettings';
import type { MmtmSettings } from '../game/mmtm';
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import {
  MODE_INTRO_PREF_DESCRIPTIONS,
  MODE_INTRO_PREF_LABELS,
  type ModeIntroPreference,
} from '../game/modeIntroLogic';
import { SaveBackupHub } from './SaveBackupHub';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';

type SettingsSectionId = 'display' | 'audio' | 'visuals' | 'data';

interface MenuSettingsModalProps {
  open: boolean;
  isReducedFlashing: boolean;
  graphicsQuality: GraphicsQualityId;
  renderEdition: RenderEditionId;
  modeIntroPreference: ModeIntroPreference;
  isSouthParkActive: boolean;
  displaySettings: DisplaySettings;
  mmtmSettings: MmtmSettings;
  musicTrackTitle: string | null;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  themeModalOpen: boolean;
  displayModalOpen: boolean;
  onToggleReducedFlashing: () => void;
  onCycleGraphicsQuality: () => void;
  onToggleRenderEdition: () => void;
  onCycleModeIntroPreference: () => void;
  onOpenDisplayModal: () => void;
  onOpenThemeModal: () => void;
  onToggleMmtm: () => void;
  onToggleMmtmDynamic: () => void;
  onNextMusicTrack: () => void;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  idleLoungeMinutes?: IdleLoungeMinutes;
  idleLoungeTarget?: IdleLoungeTarget;
  onCycleIdleLoungeMinutes?: () => void;
  onToggleIdleLoungeTarget?: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}

const SIDEBAR_SECTIONS: ReadonlyArray<{
  id: SettingsSectionId;
  label: string;
  subtitle: string;
  icon: typeof Monitor;
}> = [
  { id: 'display', label: 'Display & Themes', subtitle: 'Screen, edition & accessibility', icon: Monitor },
  { id: 'audio', label: 'Audio', subtitle: 'Volume mixer & track skip', icon: Volume2 },
  { id: 'visuals', label: 'MMTM Visuals', subtitle: 'Audio-reactive backdrops', icon: Sparkles },
  { id: 'data', label: 'Data Management', subtitle: 'Save backup, import & reset', icon: HardDrive },
];

interface SettingsRowButtonProps {
  title: string;
  description: string;
  valueLabel: string;
  active?: boolean;
  disabled?: boolean;
  showChevron?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  accentTone?: 'sky' | 'amber' | 'emerald' | 'slate';
}

function SettingsRowButton({
  title,
  description,
  valueLabel,
  active = false,
  disabled = false,
  showChevron = false,
  onClick,
  icon,
  accentTone = 'slate',
}: SettingsRowButtonProps) {
  const valueClass = active
    ? accentTone === 'amber'
      ? 'text-amber-300'
      : accentTone === 'emerald'
        ? 'text-emerald-300'
        : 'text-indigo-300'
    : 'text-slate-300';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`group flex w-full items-center justify-between gap-4 border-b border-slate-800/80 px-2 py-4 text-left transition-colors rounded-lg ${
        disabled
          ? 'cursor-not-allowed opacity-50'
          : 'cursor-pointer hover:bg-slate-900/70'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            active
              ? accentTone === 'amber'
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : accentTone === 'emerald'
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
              : 'border-slate-800 bg-slate-900/90 text-slate-300 group-hover:border-slate-700'
          }`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm sm:text-[15px] font-semibold text-white leading-tight truncate">
            {title}
          </div>
          <div className="mt-1 text-xs text-slate-400 truncate">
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

/**
 * Nintendo Switch–inspired System Settings menu featuring a calm left navigation
 * rail, hairline-divided setting rows, and integrated Save Data Management.
 */
export function MenuSettingsModal({
  open,
  isReducedFlashing,
  graphicsQuality,
  renderEdition,
  modeIntroPreference,
  isSouthParkActive,
  displaySettings,
  mmtmSettings,
  musicTrackTitle,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  themeModalOpen,
  displayModalOpen,
  onToggleReducedFlashing,
  onCycleGraphicsQuality,
  onToggleRenderEdition,
  onCycleModeIntroPreference,
  onOpenDisplayModal,
  onOpenThemeModal,
  onToggleMmtm,
  onToggleMmtmDynamic,
  onNextMusicTrack,
  onToggleMute,
  onChangeVolumes,
  idleLoungeMinutes = 0,
  idleLoungeTarget = 'splash',
  onCycleIdleLoungeMinutes,
  onToggleIdleLoungeTarget,
  onClose,
  children,
}: MenuSettingsModalProps) {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('display');
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setActiveSection('display');
    }
    prevOpenRef.current = open;
  }, [open]);

  if (!open) return null;

  const activeMeta =
    SIDEBAR_SECTIONS.find((s) => s.id === activeSection) ?? SIDEBAR_SECTIONS[0];
  const accentHex = isSouthParkActive ? '#cbd5e1' : DOCK_ACCENTS.settings.hex;
  const settingsAtmosphereStyle = {
    '--sv-hero-accent': accentHex,
    '--sv-hero-accent-2': isSouthParkActive ? '#94a3b8' : deriveSecondaryAccent(accentHex),
    '--sv-hero-base': isSouthParkActive ? '#171f2b' : deriveAmbientBaseColor(accentHex),
  } as React.CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      className={`fixed inset-0 z-50 h-screen w-screen overflow-hidden transition-opacity duration-200 ${
        themeModalOpen
          ? 'opacity-12 pointer-events-none'
          : 'bg-[#0b0d12] opacity-100'
      }`}
    >
      <div
        style={settingsAtmosphereStyle}
        className={`sv-screen-enter sv-home-atmosphere flex h-full w-full flex-col overflow-hidden text-slate-100 ${
          isSouthParkActive ? 'bg-[#171f2b]' : 'sv-gallery-wash'
        }`}
      >
        {/* Switch-style Top Bar */}
        <header
          className="flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0"
          style={isSouthParkActive ? undefined : DOCK_ACCENTS.settings.modalHeaderStyle}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${DOCK_ACCENTS.settings.modalBadgeClass}`}>
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                System Settings
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            title="Close (Esc / B)"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Main Split Pane (Left Switch Sidebar + Right Hairline Content) */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left Category Rail */}
          <nav
            aria-label="Settings Categories"
            className="flex md:w-64 lg:w-72 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
          >
            {SIDEBAR_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isSelected = section.id === activeSection;
              return (
                <button
                  key={section.id}
                  type="button"
                  data-gamepad-initial={isSelected ? 'true' : undefined}
                  onClick={() => setActiveSection(section.id)}
                  className={`relative flex shrink-0 md:w-full items-center gap-3 rounded-xl px-3.5 py-2.5 md:py-3.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900/95 text-white'
                      : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                  }`}
                >
                  {/* Signature Switch vertical active indicator bar */}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full"
                      style={{ backgroundColor: accentHex }}
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 md:h-5 md:w-5 shrink-0 ${
                      isSelected ? (isSouthParkActive ? 'text-slate-100' : 'text-indigo-300') : 'text-slate-500'
                    }`}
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

          {/* Right Content Stage */}
          <main className="flex flex-1 min-w-0 flex-col overflow-y-auto px-5 sm:px-8 py-6">
            <div className="mx-auto my-auto w-full max-w-3xl space-y-5">
              {/* Active Section Header */}
              <div className="border-b border-slate-800/90 pb-3.5">
                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-none text-white">
                  {activeMeta.label}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
                  {activeMeta.subtitle}
                </p>
              </div>

              {activeSection === 'display' && (
                <div className="space-y-0.5">
                  <SettingsRowButton
                    title="Graphics Quality"
                    description={GRAPHICS_QUALITY_PROFILES[graphicsQuality].description}
                    valueLabel={GRAPHICS_QUALITY_PROFILES[graphicsQuality].shortLabel}
                    active={graphicsQuality !== 'classic'}
                    accentTone="sky"
                    onClick={onCycleGraphicsQuality}
                    icon={<Sparkles className="h-5 w-5" />}
                  />
                  <SettingsRowButton
                    title="Screen Resolution & Window"
                    description="Adjust borderless fullscreen and target display resolution"
                    valueLabel={`${getResolutionOption(displaySettings.resolution).shortLabel} · ${displaySettings.borderless ? 'Borderless' : 'Framed'}`}
                    active={displayModalOpen}
                    showChevron
                    accentTone="sky"
                    onClick={onOpenDisplayModal}
                    icon={<Monitor className="h-5 w-5" />}
                  />
                  <SettingsRowButton
                    title="Render Edition"
                    description={
                      isSouthParkActive
                        ? 'South Park mode is locked to Classic matte construction paper'
                        : 'Switch global rendering between Classic and HD-2D'
                    }
                    valueLabel={
                      isSouthParkActive
                        ? 'Classic (Paper)'
                        : renderEdition === 'hd2d'
                          ? 'HD-2D'
                          : 'Classic'
                    }
                    active={!isSouthParkActive && renderEdition === 'hd2d'}
                    accentTone="sky"
                    onClick={onToggleRenderEdition}
                    icon={<Sparkles className="h-5 w-5" />}
                  />
                  <SettingsRowButton
                    title="Flashing & Motion Effects"
                    description="Reduce bloom, shockwaves, RGB split, and UI pulse animations"
                    valueLabel={isReducedFlashing ? 'Reduced' : 'Full'}
                    active={isReducedFlashing}
                    accentTone="amber"
                    onClick={onToggleReducedFlashing}
                    icon={<EyeOff className="h-5 w-5" />}
                  />
                  <SettingsRowButton
                    title="Mode Intros"
                    description={MODE_INTRO_PREF_DESCRIPTIONS[modeIntroPreference]}
                    valueLabel={MODE_INTRO_PREF_LABELS[modeIntroPreference]}
                    active={modeIntroPreference !== 'off'}
                    accentTone="sky"
                    onClick={onCycleModeIntroPreference}
                    icon={<Monitor className="h-5 w-5" />}
                  />
                  {onCycleIdleLoungeMinutes && (
                    <SettingsRowButton
                      title="Idle Lounge Timer"
                      description="Start Splash Lounge or CPU Demo automatically after Home inactivity"
                      valueLabel={
                        idleLoungeMinutes === 0 ? 'Off' : `After ${idleLoungeMinutes}m`
                      }
                      active={idleLoungeMinutes > 0}
                      accentTone="emerald"
                      onClick={onCycleIdleLoungeMinutes}
                      icon={<Clock className="h-5 w-5" />}
                    />
                  )}
                  {onToggleIdleLoungeTarget && (
                    <SettingsRowButton
                      title="Idle Lounge Content"
                      description="Choose whether idle attract mode cycles the 38 splash scenes or CPU Demo"
                      valueLabel={
                        idleLoungeTarget === 'demo' ? 'CPU Demo' : 'Splash Scenes (38)'
                      }
                      active={idleLoungeMinutes > 0}
                      accentTone="emerald"
                      onClick={onToggleIdleLoungeTarget}
                      icon={<Film className="h-5 w-5" />}
                    />
                  )}
                  <SettingsRowButton
                    title="Menu Color Theme"
                    description="Customize console accent colors and palette styling"
                    valueLabel="Customize"
                    active={themeModalOpen}
                    showChevron
                    accentTone="sky"
                    onClick={onOpenThemeModal}
                    icon={<Palette className="h-5 w-5" />}
                  />
                </div>
              )}

              {activeSection === 'audio' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 px-2 py-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90 text-emerald-300">
                        <Volume2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-[15px] font-semibold text-white leading-tight">
                          Volume Mixer & Mute
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          Fine-tune Master, Music, and SFX levels or mute audio
                        </div>
                      </div>
                    </div>
                    <VolumeControlButton
                      muted={muted}
                      masterVolume={masterVolume}
                      musicVolume={musicVolume}
                      sfxVolume={sfxVolume}
                      onToggleMute={onToggleMute}
                      onChangeVolumes={onChangeVolumes}
                      compact={false}
                      label={muted ? 'Audio Muted' : 'Audio On'}
                      placement="bottom-end"
                      className="h-10 shrink-0"
                      buttonClassName="rounded-full bg-slate-900/95 border-slate-700/90 hover:border-slate-500"
                    />
                  </div>

                  <SettingsRowButton
                    title="Now Playing · Skip Track"
                    description="Cycle to the next track in the current soundtrack bank"
                    valueLabel={musicTrackTitle ?? 'Skip Track'}
                    showChevron
                    accentTone="sky"
                    onClick={onNextMusicTrack}
                    icon={<SkipForward className="h-5 w-5" />}
                  />

                  <p className="px-2 pt-2 text-xs text-slate-400 leading-relaxed">
                    Open the <span className="font-semibold text-slate-200">Music</span> icon in the home screen dock to browse all 245 tracks and replay Splash Scenes.
                  </p>
                </div>
              )}

              {activeSection === 'visuals' && (
                <div className="space-y-4">
                  <div className="space-y-0.5">
                    <SettingsRowButton
                      title="MMTM Diffused Backdrops"
                      description={
                        isReducedFlashing
                          ? 'Disabled while Flashing & Motion Effects is set to Reduced'
                          : 'Audio-reactive diffused light overlays behind menus'
                      }
                      valueLabel={mmtmSettings.enabled && !isReducedFlashing ? 'On' : 'Off'}
                      active={mmtmSettings.enabled && !isReducedFlashing}
                      disabled={isReducedFlashing}
                      accentTone="emerald"
                      onClick={onToggleMmtm}
                      icon={<Sparkles className="h-5 w-5" />}
                    />
                    <SettingsRowButton
                      title="Dynamic Color Cycling"
                      description="Automatically shift backdrop palettes during playback"
                      valueLabel={
                        mmtmSettings.enabled && mmtmSettings.dynamicMode && !isReducedFlashing
                          ? 'On'
                          : 'Off'
                      }
                      active={mmtmSettings.enabled && mmtmSettings.dynamicMode && !isReducedFlashing}
                      disabled={isReducedFlashing}
                      accentTone="sky"
                      onClick={onToggleMmtmDynamic}
                      icon={<Shuffle className="h-5 w-5" />}
                    />
                  </div>
                  {children && (
                    <div className="pt-2">
                      {children}
                    </div>
                  )}
                </div>
              )}

              {activeSection === 'data' && (
                <SaveBackupHub
                  isSouthParkActive={isSouthParkActive}
                  isReducedFlashing={isReducedFlashing}
                />
              )}
            </div>
          </main>
        </div>

        {/* Switch-style Bottom Console Legend Bar */}
        <footer className="flex items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-3 shrink-0">
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                A
              </span>
              <span>Select</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                B
              </span>
              <span>Back</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-full border border-slate-700 bg-slate-900 px-6 text-xs font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
