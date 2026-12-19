import { useEffect, useMemo, useState } from 'react';
import { Gamepad2, Keyboard, RotateCcw, SlidersHorizontal, Users, X } from 'lucide-react';
import {
  DEFAULT_KEY_BINDINGS,
  KEY_ACTION_META,
  SYSTEM_SHORTCUT_REFERENCE,
  countCustomBindings,
  formatKeyCode,
  isReservedBindCode,
  reassignKeyBinding,
  type KeyActionId,
  type KeyBindGroup,
  type KeyBindings,
} from '../game/keyBindings';
import {
  GAMEPAD_ACTION_LABELS,
  GAMEPAD_BUTTON_LABELS,
  getActiveGamepadProfile,
  loadGamepadProfiles,
  saveGamepadProfiles,
  type GamepadRemapAction,
  type SavedGamepadProfileState,
} from '../lib/gamepadProfiles';

interface ControlsModalProps {
  open: boolean;
  initialTab?: KeyBindGroup;
  bindings: KeyBindings;
  onChange: (next: KeyBindings) => void;
  onResetAll: () => void;
  onCapturingChange?: (capturing: boolean) => void;
  onClose: () => void;
}

const TAB_ITEMS: readonly {
  id: KeyBindGroup;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'p1', label: 'P1 / Solo', shortLabel: 'P1' },
  { id: 'p2', label: 'P2 Local', shortLabel: 'P2' },
  { id: 'function', label: 'Function Keys', shortLabel: 'F-Keys' },
  { id: 'vectormon', label: 'Vectormon', shortLabel: 'VM' },
];

export function ControlsModal({
  open,
  initialTab = 'p1',
  bindings,
  onChange,
  onResetAll,
  onCapturingChange,
  onClose,
}: ControlsModalProps) {
  const [activeTab, setActiveTab] = useState<KeyBindGroup>(initialTab);
  const [capturingId, setCapturingId] = useState<KeyActionId | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'info' | 'warn';
    text: string;
  } | null>(null);
  const [padState, setPadState] = useState<SavedGamepadProfileState>(() => loadGamepadProfiles());
  const activePadProfile = useMemo(() => getActiveGamepadProfile(padState), [padState]);

  const updatePadState = (next: SavedGamepadProfileState) => {
    setPadState(next);
    saveGamepadProfiles(next);
  };

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setCapturingId(null);
      setStatusMessage(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    onCapturingChange?.(open && capturingId !== null);
    return () => {
      onCapturingChange?.(false);
    };
  }, [open, capturingId, onCapturingChange]);

  useEffect(() => {
    if (!open || !capturingId) return;

    const handleCaptureKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      const code = e.code;
      if (code === 'Escape') {
        setCapturingId(null);
        setStatusMessage({ tone: 'info', text: 'Rebind cancelled.' });
        return;
      }

      if (isReservedBindCode(code)) {
        setStatusMessage({
          tone: 'warn',
          text: `${formatKeyCode(code)} is reserved for system/window controls.`,
        });
        return;
      }

      const targetMeta = KEY_ACTION_META.find((m) => m.id === capturingId);
      const { next, swappedWith } = reassignKeyBinding(bindings, capturingId, code);
      onChange(next);
      setCapturingId(null);

      if (swappedWith && targetMeta) {
        setStatusMessage({
          tone: 'info',
          text: `Bound ${targetMeta.label} to ${formatKeyCode(code)} (swapped with ${swappedWith.label}).`,
        });
      } else if (targetMeta) {
        setStatusMessage({
          tone: 'info',
          text: `Bound ${targetMeta.label} to ${formatKeyCode(code)}.`,
        });
      }
    };

    window.addEventListener('keydown', handleCaptureKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleCaptureKeyDown, { capture: true });
    };
  }, [open, capturingId, bindings, onChange]);

  const tabActions = useMemo(
    () => KEY_ACTION_META.filter((meta) => meta.group === activeTab),
    [activeTab],
  );

  const customCount = useMemo(() => countCustomBindings(bindings), [bindings]);

  if (!open) return null;

  const handleResetSingle = (id: KeyActionId) => {
    const meta = KEY_ACTION_META.find((m) => m.id === id);
    if (!meta) return;
    if (bindings[id] === meta.defaultCode) return;
    const { next, swappedWith } = reassignKeyBinding(bindings, id, meta.defaultCode);
    onChange(next);
    setCapturingId(null);
    setStatusMessage({
      tone: 'info',
      text: swappedWith
        ? `Restored ${meta.label} to ${formatKeyCode(meta.defaultCode)} (swapped with ${swappedWith.label}).`
        : `Restored ${meta.label} to ${formatKeyCode(meta.defaultCode)}.`,
    });
  };

  const handleResetAll = () => {
    onResetAll();
    setCapturingId(null);
    setStatusMessage({ tone: 'info', text: 'All keybinds restored to defaults.' });
  };

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !capturingId) onClose();
      }}
    >
      <div className="sv-surface-glass sv-panel-enter w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0e1118]/95 border border-slate-700/85 p-5 sm:p-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center text-cyan-300 shrink-0">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                Controls &amp; Keybinds
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {customCount === 0
                  ? 'Default layout · Click any keycap below to remap'
                  : `${customCount} custom ${customCount === 1 ? 'key' : 'keys'} saved · Click any keycap to remap`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCapturingId(null);
              onClose();
            }}
            aria-label="Close Controls Menu"
            className="sv-btn-bevel w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1.5 shrink-0">
          {TAB_ITEMS.map((tab) => {
            const isSelected = activeTab === tab.id;
            const tabCustomCount = KEY_ACTION_META.filter(
              (m) => m.group === tab.id && bindings[m.id] !== DEFAULT_KEY_BINDINGS[m.id],
            ).length;
            const TabIcon =
              tab.id === 'p1'
                ? Gamepad2
                : tab.id === 'p2'
                  ? Users
                  : tab.id === 'function'
                    ? SlidersHorizontal
                    : Keyboard;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setCapturingId(null);
                }}
                className={`sv-btn-bevel h-10 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500/20 border-cyan-400/80 text-cyan-200'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-300'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">{tab.label}</span>
                <span className="sm:hidden truncate">{tab.shortLabel}</span>
                {tabCustomCount > 0 && (
                  <span className="font-mono-num text-[10px] px-1 rounded bg-amber-500/25 border border-amber-400/50 text-amber-200">
                    {tabCustomCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Keybind List */}
        <div className="mt-4 flex-1 min-h-0 overflow-y-auto pr-1 space-y-2">
          {tabActions.map((meta) => {
            const currentCode = bindings[meta.id];
            const isCustom = currentCode !== meta.defaultCode;
            const isCapturing = capturingId === meta.id;
            const altLabels = (meta.defaultAlts ?? [])
              .filter((alt) => alt !== currentCode)
              .map(formatKeyCode);

            return (
              <div
                key={meta.id}
                className={`sv-surface-inset rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                  isCapturing
                    ? 'bg-cyan-950/35 border-cyan-400/75'
                    : 'bg-slate-950/75 border-slate-800/90'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{meta.label}</span>
                    {meta.gamepadHint && (
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700/80 text-slate-300">
                        Pad: {meta.gamepadHint}
                      </span>
                    )}
                    {isCustom && (
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-amber-200">
                        default: {formatKeyCode(meta.defaultCode)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-snug">{meta.description}</p>
                  {altLabels.length > 0 && (
                    <p className="text-[10px] text-slate-500 mt-0.5 font-mono-num">
                      Secondary: {altLabels.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isCustom && !isCapturing && (
                    <button
                      type="button"
                      onClick={() => handleResetSingle(meta.id)}
                      title={`Reset ${meta.label} to ${formatKeyCode(meta.defaultCode)}`}
                      className="sv-btn-bevel w-8 h-9 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400/70 text-slate-400 hover:text-amber-200 flex items-center justify-center cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isCapturing) {
                        setCapturingId(null);
                        setStatusMessage(null);
                      } else {
                        setCapturingId(meta.id);
                        setStatusMessage({
                          tone: 'info',
                          text: `Press a new key for ${meta.label} (Esc to cancel).`,
                        });
                      }
                    }}
                    className={`sv-btn-bevel min-w-[96px] h-9 px-3 rounded-lg border font-mono-num text-xs font-bold tracking-wide cursor-pointer ${
                      isCapturing
                        ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100 animate-pulse'
                        : isCustom
                          ? 'bg-amber-500/15 border-amber-400/75 text-amber-100 hover:bg-amber-500/25'
                          : 'bg-slate-900 border-slate-600/90 text-slate-100 hover:border-cyan-400/80 hover:text-cyan-200'
                    }`}
                  >
                    {isCapturing ? 'Press key…' : formatKeyCode(currentCode)}
                  </button>
                </div>
              </div>
            );
          })}

          {activeTab === 'function' && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  System &amp; Fixed Shortcuts
                </span>
              </div>
              {SYSTEM_SHORTCUT_REFERENCE.map((item) => (
                <div
                  key={item.keys}
                  className="sv-surface-inset rounded-xl bg-slate-950/55 border border-slate-800/75 px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-200">{item.label}</div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {item.description}
                    </p>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-300 shrink-0 whitespace-nowrap">
                    {item.keys}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'p1' && (
            <div className="pt-2 space-y-2.5">
              <div className="sv-surface-inset rounded-xl bg-slate-950/55 border border-slate-800/75 px-3.5 py-2.5 text-[11px] text-slate-400 leading-relaxed">
                <strong className="text-slate-200">Tip:</strong> In Solo play, Arrow keys mirror
                movement automatically and Left/Right Mouse trigger Light/Heavy attacks. XInput
                gamepads work plug-and-play alongside keyboard.
              </div>

              <div className="sv-surface-inset rounded-xl bg-slate-950/65 border border-slate-800/80 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5 text-cyan-300" />
                    Saved Controller Profile
                  </div>
                  <select
                    value={padState.activeProfileId}
                    onChange={(e) => {
                      updatePadState({ ...padState, activeProfileId: e.target.value });
                      setStatusMessage({ tone: 'info', text: 'Controller profile switched and saved.' });
                    }}
                    className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-100"
                  >
                    {padState.profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                  <span>Stick Deadzone</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.08}
                      max={0.42}
                      step={0.02}
                      value={activePadProfile.deadzone}
                      onChange={(e) => {
                        const dz = Number(e.target.value);
                        updatePadState({
                          ...padState,
                          profiles: padState.profiles.map((p) =>
                            p.id === activePadProfile.id ? { ...p, deadzone: dz } : p,
                          ),
                        });
                      }}
                      className="w-28 accent-cyan-400"
                    />
                    <span className="font-mono text-slate-200 w-9 text-right">
                      {Math.round(activePadProfile.deadzone * 100)}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(GAMEPAD_ACTION_LABELS) as GamepadRemapAction[]).map((action) => (
                    <label key={action} className="text-[10px] text-slate-400 flex flex-col gap-1">
                      <span>{GAMEPAD_ACTION_LABELS[action]}</span>
                      <select
                        value={activePadProfile.buttons[action]}
                        onChange={(e) => {
                          const btn = Number(e.target.value);
                          updatePadState({
                            ...padState,
                            profiles: padState.profiles.map((p) =>
                              p.id === activePadProfile.id
                                ? { ...p, buttons: { ...p.buttons, [action]: btn } }
                                : p,
                            ),
                          });
                        }}
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-semibold text-cyan-200"
                      >
                        {Object.entries(GAMEPAD_BUTTON_LABELS).map(([idx, lbl]) => (
                          <option key={idx} value={idx}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'p2' && (
            <div className="pt-2">
              <div className="sv-surface-inset rounded-xl bg-slate-950/55 border border-slate-800/75 px-3.5 py-2.5 text-[11px] text-slate-400 leading-relaxed">
                <strong className="text-slate-200">Local 2–4P:</strong> Assign{' '}
                <span className="font-mono-num text-slate-300">KB Arrows</span> to any player slot
                in Co-op or PvP. Controllers can share alongside both keyboard layouts simultaneously.
              </div>
            </div>
          )}
        </div>

        {/* Status Bar + Footer Actions */}
        <div className="mt-4 pt-3.5 border-t border-slate-800/90 shrink-0 space-y-2.5">
          {statusMessage && (
            <div
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                statusMessage.tone === 'warn'
                  ? 'bg-amber-950/45 border-amber-500/45 text-amber-200'
                  : 'bg-cyan-950/40 border-cyan-500/40 text-cyan-200'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleResetAll}
              disabled={customCount === 0}
              className="sv-btn-bevel h-10 px-3.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400/70 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Defaults</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCapturingId(null);
                onClose();
              }}
              className="sv-btn-bevel h-10 px-5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
