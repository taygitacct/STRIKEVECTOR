import { EyeOff, Monitor, Palette, Shuffle, SkipForward, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { GRAPHICS_QUALITY_PROFILES, type GraphicsQualityId } from '../rendering/graphicsQuality';
import type { RenderEditionId } from '../rendering/renderEdition';
import type { DisplaySettings } from '../game/displaySettings';
import { getResolutionOption } from '../game/displaySettings';
import type { MmtmSettings } from '../game/mmtm';
import { VolumeControlButton, type AudioVolumesPatch } from './VolumeControlButton';

interface MenuSettingsModalProps {
  open: boolean;
  isReducedFlashing: boolean;
  graphicsQuality: GraphicsQualityId;
  renderEdition: RenderEditionId;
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
  onOpenDisplayModal: () => void;
  onOpenThemeModal: () => void;
  onToggleMmtm: () => void;
  onToggleMmtmDynamic: () => void;
  onNextMusicTrack: () => void;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onClose: () => void;
  children?: React.ReactNode;
}

/**
 * Unified console Settings modal consolidating Display, Graphics, Accessibility,
 * Theme, Audio volumes, Track Skip, and MMTM backdrops without duplicate Jukebox links.
 */
export function MenuSettingsModal({
  open,
  isReducedFlashing,
  graphicsQuality,
  renderEdition,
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
  onOpenDisplayModal,
  onOpenThemeModal,
  onToggleMmtm,
  onToggleMmtmDynamic,
  onNextMusicTrack,
  onToggleMute,
  onChangeVolumes,
  onClose,
  children,
}: MenuSettingsModalProps) {
  if (!open) return null;

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0e1118] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-950/70 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-300">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold leading-tight text-white truncate">
                Settings
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Display, graphics, audio mix, themes, and MMTM backdrops
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Display & Visuals */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-400">
                Display & Accessibility
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onCycleGraphicsQuality}
                  title={GRAPHICS_QUALITY_PROFILES[graphicsQuality].description}
                  className="flex h-11 items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 text-xs font-semibold text-slate-100 hover:border-sky-400/60 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
                  <span className="truncate">
                    GFX: {GRAPHICS_QUALITY_PROFILES[graphicsQuality].shortLabel}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDisplayModal}
                  className={`flex h-11 items-center gap-2 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                    displayModalOpen
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                      : 'border-slate-800 bg-slate-900/90 text-slate-100 hover:border-sky-400/60'
                  }`}
                >
                  <Monitor className="h-4 w-4 shrink-0 text-slate-300" />
                  <span className="truncate">
                    {getResolutionOption(displaySettings.resolution).shortLabel} ·{' '}
                    {displaySettings.borderless ? 'Borderless' : 'Framed'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onToggleReducedFlashing}
                  className={`flex h-11 items-center gap-2 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                    isReducedFlashing
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                      : 'border-slate-800 bg-slate-900/90 text-slate-100 hover:border-slate-600'
                  }`}
                >
                  <EyeOff className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    Flash: {isReducedFlashing ? 'Reduced' : 'Full'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenThemeModal}
                  className={`flex h-11 items-center gap-2 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                    themeModalOpen
                      ? 'sv-tab-active'
                      : 'border-slate-800 bg-slate-900/90 text-slate-100 hover:border-slate-600'
                  }`}
                >
                  <Palette className="h-4 w-4 shrink-0" />
                  <span className="truncate">Menu Theme</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleRenderEdition}
                  title={
                    isSouthParkActive
                      ? 'South Park mode is locked to Classic matte construction paper.'
                      : 'Switch global rendering edition between Classic and HD-2D.'
                  }
                  className={`col-span-2 flex h-11 items-center justify-between gap-2 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                    !isSouthParkActive && renderEdition === 'hd2d'
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                      : 'border-slate-800 bg-slate-900/90 text-slate-100 hover:border-sky-400/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
                    <span className="truncate">
                      Edition:{' '}
                      {isSouthParkActive
                        ? 'Classic (Paper Lock)'
                        : renderEdition === 'hd2d'
                          ? 'HD-2D'
                          : 'Classic'}
                    </span>
                  </span>
                  <span className="font-mono-num text-[10px] opacity-75 shrink-0">
                    {isSouthParkActive ? 'Locked' : renderEdition === 'hd2d' ? 'On' : 'Off'}
                  </span>
                </button>
              </div>
            </section>

            {/* Audio */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-400">
                Audio Mix
              </h3>
              <div className="space-y-2">
                <VolumeControlButton
                  muted={muted}
                  masterVolume={masterVolume}
                  musicVolume={musicVolume}
                  sfxVolume={sfxVolume}
                  onToggleMute={onToggleMute}
                  onChangeVolumes={onChangeVolumes}
                  compact={false}
                  label={muted ? 'Audio Muted' : 'Audio On'}
                  className="h-11 w-full"
                  buttonClassName="w-full bg-slate-900/90 border-slate-800 hover:border-slate-600 justify-between"
                />
                <button
                  type="button"
                  onClick={onNextMusicTrack}
                  title={musicTrackTitle ? `Now Playing: ${musicTrackTitle}` : 'Skip track'}
                  className="flex h-11 w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 text-xs font-semibold text-sky-200 hover:border-sky-400/60 cursor-pointer"
                >
                  <SkipForward className="h-4 w-4 shrink-0" />
                  <span className="truncate">{musicTrackTitle ?? 'Skip Track'}</span>
                </button>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Browse all soundtracks and splash scenes from the Music icon in the bottom dock.
                </p>
              </div>
            </section>
          </div>

          {/* MMTM Visuals */}
          <div className="space-y-3 border-t border-slate-800/90 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-100">MMTM Visuals</h3>
                <p className="text-xs text-slate-400">
                  Audio-reactive diffused backdrop overlays
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isReducedFlashing}
                  onClick={onToggleMmtm}
                  className={`h-9 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap ${
                    isReducedFlashing
                      ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                      : mmtmSettings.enabled
                        ? 'cursor-pointer border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                        : 'cursor-pointer border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  MMTM: {mmtmSettings.enabled && !isReducedFlashing ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  disabled={isReducedFlashing}
                  onClick={onToggleMmtmDynamic}
                  className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap ${
                    isReducedFlashing
                      ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                      : mmtmSettings.enabled && mmtmSettings.dynamicMode
                        ? 'cursor-pointer border-sky-400/70 bg-sky-500/20 text-sky-200'
                        : 'cursor-pointer border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>
                    Dynamic: {mmtmSettings.enabled && mmtmSettings.dynamicMode && !isReducedFlashing ? 'On' : 'Off'}
                  </span>
                </button>
              </div>
            </div>
            {children}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-800 bg-slate-950/70 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg bg-slate-800 px-5 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-700 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
