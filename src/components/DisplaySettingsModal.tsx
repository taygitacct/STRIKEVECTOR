import { Maximize2, Monitor, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_DISPLAY_SETTINGS,
  DISPLAY_RESOLUTION_OPTIONS,
  getDesktopBridge,
  getResolutionOption,
  toggleBrowserFullscreen,
  type DisplayResolutionId,
  type DisplaySettings,
} from '../game/displaySettings';

interface DisplaySettingsModalProps {
  open: boolean;
  settings: DisplaySettings;
  desktopSize: { width: number; height: number };
  onChange: (next: DisplaySettings) => void;
  onClose: () => void;
}

export function DisplaySettingsModal({
  open,
  settings,
  desktopSize,
  onChange,
  onClose,
}: DisplaySettingsModalProps) {
  if (!open) return null;

  const isElectron = Boolean(getDesktopBridge());
  const activeOption = getResolutionOption(settings.resolution);
  const activeReadout =
    settings.resolution === 'desktop'
      ? `${desktopSize.width} × ${desktopSize.height} (Native)`
      : `${activeOption.width} × ${activeOption.height}`;

  const handleResolution = (resolution: DisplayResolutionId) => {
    if (resolution === settings.resolution) return;
    onChange({ ...settings, resolution });
  };

  const handleToggleBorderless = () => {
    onChange({ ...settings, borderless: !settings.borderless });
  };

  const handleResetDesktop = () => {
    onChange({ ...DEFAULT_DISPLAY_SETTINGS });
  };

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sv-surface-glass sv-panel-enter w-full max-w-lg rounded-2xl bg-[#0e1118]/95 border border-slate-700/85 p-6 text-slate-100">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/45 flex items-center justify-center text-sky-300 shrink-0">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                Display &amp; Window
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 font-mono-num">
                Active: {activeReadout} · {settings.borderless ? 'Borderless' : 'Framed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Display Settings"
            className="sv-btn-bevel w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Resolution Dropdown + Presets */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="sv-display-resolution"
                className="text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Resolution
              </label>
              <span className="text-[11px] text-slate-400 font-mono-num">
                Desktop {desktopSize.width} × {desktopSize.height}
              </span>
            </div>
            <select
              id="sv-display-resolution"
              value={settings.resolution}
              onChange={(e) => handleResolution(e.target.value as DisplayResolutionId)}
              className="w-full h-10 px-3 rounded-lg bg-slate-900 border border-slate-700 text-sm font-medium text-slate-100"
            >
              {DISPLAY_RESOLUTION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.id === 'desktop'
                    ? `Native (Desktop · ${desktopSize.width} × ${desktopSize.height})`
                    : opt.label}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {DISPLAY_RESOLUTION_OPTIONS.map((opt) => {
                const isSelected = settings.resolution === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleResolution(opt.id)}
                    title={opt.description}
                    className={`sv-btn-bevel h-11 px-2.5 rounded-lg border text-center flex flex-col items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'bg-sky-500/20 border-sky-400/80 text-sky-200'
                        : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold leading-none">{opt.shortLabel}</span>
                    <span className="text-[10px] font-mono-num text-slate-400 mt-0.5 leading-none">
                      {opt.id === 'desktop'
                        ? `${desktopSize.width}×${desktopSize.height}`
                        : `${opt.width}×${opt.height}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Borderless Toggle */}
          <div className="sv-surface-inset rounded-xl bg-slate-950/75 border border-slate-800/90 p-3.5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">Borderless Window</div>
              <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                {settings.borderless
                  ? 'Frameless edge-to-edge display with zero OS title bar.'
                  : 'Standard framed window with OS title bar and resize borders.'}
                {isElectron
                  ? ' Switching borderless re-opens the desktop window cleanly.'
                  : ' In browser mode, toggles framed preview borders around preset sizes.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.borderless}
              onClick={handleToggleBorderless}
              className={`sv-btn-bevel h-10 px-4 rounded-lg border text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer ${
                settings.borderless
                  ? 'bg-emerald-500/20 border-emerald-400/80 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              {settings.borderless ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/90">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDesktop}
                className="sv-btn-bevel h-10 px-3.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400/70 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Match Desktop</span>
              </button>
              {!isElectron && (
                <button
                  type="button"
                  onClick={() => void toggleBrowserFullscreen()}
                  className="sv-btn-bevel h-10 px-3.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400/70 text-xs font-semibold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Fullscreen</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="sv-btn-bevel h-10 px-5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Tip: Press <span className="font-mono-num text-slate-400">F11</span> or{' '}
            <span className="font-mono-num text-slate-400">Alt+Enter</span> anytime in the desktop app to toggle borderless desktop fullscreen.
          </p>
        </div>
      </div>
    </div>
  );
}
