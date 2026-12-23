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
import {
  DOCK_ACCENTS,
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';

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
  subtitle: string;
  icon: typeof Gamepad2;
}[] = [
  { id: 'p1', label: 'P1 / Solo', subtitle: 'Primary controls & gamepad profile', icon: Gamepad2 },
  { id: 'p2', label: 'P2 Local', subtitle: 'Shared keyboard & couch co-op', icon: Users },
  { id: 'function', label: 'Function Keys', subtitle: 'Quick toggles & system shortcuts', icon: SlidersHorizontal },
  { id: 'vectormon', label: 'Vectormon', subtitle: 'Overworld & battle actions', icon: Keyboard },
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

  const activeMeta = TAB_ITEMS.find((t) => t.id === activeTab) ?? TAB_ITEMS[0];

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

  const handleClose = () => {
    setCapturingId(null);
    onClose();
  };

  const controlsAtmosphereStyle = {
    '--sv-hero-accent': DOCK_ACCENTS.controls.hex,
    '--sv-hero-accent-2': deriveSecondaryAccent(DOCK_ACCENTS.controls.hex),
    '--sv-hero-base': deriveAmbientBaseColor(DOCK_ACCENTS.controls.hex),
  } as React.CSSProperties;

  return (
    <div
      data-sv-menu-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label="Controls and Keybinds"
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#0b0d12]"
    >
      <div
        style={controlsAtmosphereStyle}
        className="sv-screen-enter sv-home-atmosphere sv-gallery-wash flex h-full w-full flex-col overflow-hidden text-slate-100"
      >
        {/* Switch-style Top Bar */}
        <header
          className="flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-4 shrink-0"
          style={DOCK_ACCENTS.controls.modalHeaderStyle}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${DOCK_ACCENTS.controls.modalBadgeClass}`}>
              <Keyboard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-white truncate">
                Controls &amp; Keybinds
              </h2>
              <p className="mt-1 text-xs text-slate-400 truncate font-mono-num">
                {customCount === 0
                  ? 'Default layout · Click any keycap to remap'
                  : `${customCount} custom ${customCount === 1 ? 'key' : 'keys'} saved · Click any keycap to remap`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Controls Menu"
            title="Close (Esc / B)"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Main Split Pane */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left Category Rail */}
          <nav
            aria-label="Control Categories"
            className="flex md:w-64 lg:w-72 shrink-0 md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090b10]/80 backdrop-blur-md px-3 py-2.5 md:px-4 md:py-5"
          >
            {TAB_ITEMS.map((tab) => {
              const TabIcon = tab.icon;
              const isSelected = activeTab === tab.id;
              const tabCustomCount = KEY_ACTION_META.filter(
                (m) => m.group === tab.id && bindings[m.id] !== DEFAULT_KEY_BINDINGS[m.id],
              ).length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  data-gamepad-initial={isSelected ? 'true' : undefined}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCapturingId(null);
                  }}
                  className={`relative flex shrink-0 md:w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 md:py-3.5 text-left transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900/95 text-white'
                      : 'text-slate-400 hover:bg-slate-900/55 hover:text-slate-100'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full bg-cyan-400"
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0 md:pl-1">
                    <TabIcon
                      className={`h-4 w-4 md:h-5 md:w-5 shrink-0 ${
                        isSelected ? 'text-cyan-300' : 'text-slate-500'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                        {tab.label}
                      </span>
                      <span className="hidden md:block mt-0.5 text-[11px] font-normal text-slate-400 truncate">
                        {tab.subtitle}
                      </span>
                    </span>
                  </span>
                  {tabCustomCount > 0 && (
                    <span className="font-mono-num text-[11px] font-semibold text-amber-300 shrink-0 tabular-nums">
                      {tabCustomCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Content Stage */}
          <main className="flex flex-1 min-w-0 flex-col overflow-y-auto px-5 sm:px-8 py-6">
            <div className="mx-auto my-auto w-full max-w-3xl space-y-5">
              {/* Section Header */}
              <div className="border-b border-slate-800/90 pb-3.5">
                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-none text-white">
                  {activeMeta.label}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
                  {activeMeta.subtitle}
                </p>
              </div>

              {/* Hairline Keybind Rows */}
              <div className="divide-y divide-slate-800/80">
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
                      className={`flex items-center justify-between gap-4 px-2 py-3.5 transition-colors rounded-lg ${
                        isCapturing ? 'bg-sky-950/35' : 'hover:bg-slate-900/55'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="text-sm sm:text-[15px] font-semibold text-white leading-tight">
                            {meta.label}
                          </span>
                          {meta.gamepadHint && (
                            <span className="font-mono-num text-[11px] text-slate-400">
                              · Pad: {meta.gamepadHint}
                            </span>
                          )}
                          {isCustom && (
                            <span className="font-mono-num text-[11px] text-amber-300">
                              · Default: {formatKeyCode(meta.defaultCode)}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-snug">
                          {meta.description}
                          {altLabels.length > 0 && (
                            <span className="font-mono-num text-slate-500">
                              {' '}· Secondary: {altLabels.join(', ')}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isCustom && !isCapturing && (
                          <button
                            type="button"
                            onClick={() => handleResetSingle(meta.id)}
                            aria-label={`Reset ${meta.label} to ${formatKeyCode(meta.defaultCode)}`}
                            title={`Reset ${meta.label} to ${formatKeyCode(meta.defaultCode)}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900 text-slate-400 transition-colors hover:border-amber-400/70 hover:text-amber-200 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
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
                          className={`min-w-[104px] h-9 rounded-full border px-4 font-mono-num text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isCapturing
                              ? 'border-sky-300 bg-sky-500/20 text-sky-100'
                              : isCustom
                                ? 'border-amber-400/70 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                                : 'border-slate-700/90 bg-slate-900 text-slate-100 hover:border-sky-400/70 hover:text-sky-200'
                          }`}
                        >
                          {isCapturing ? 'Press key…' : formatKeyCode(currentCode)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Function Keys: System & Fixed Shortcuts */}
              {activeTab === 'function' && (
                <div className="pt-3 space-y-2">
                  <h4 className="border-b border-slate-800/90 pb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    System &amp; Fixed Shortcuts
                  </h4>
                  <div className="divide-y divide-slate-800/75">
                    {SYSTEM_SHORTCUT_REFERENCE.map((item) => (
                      <div
                        key={item.keys}
                        className="flex items-center justify-between gap-4 px-2 py-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-200">{item.label}</div>
                          <p className="mt-0.5 text-xs text-slate-400 leading-snug">
                            {item.description}
                          </p>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-slate-200 shrink-0 whitespace-nowrap">
                          {item.keys}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* P1: Tip & Saved Controller Profile */}
              {activeTab === 'p1' && (
                <div className="pt-3 space-y-5">
                  <p className="border-t border-slate-800/80 pt-4 text-xs text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-200">Solo tip:</span> Arrow keys mirror
                    movement automatically and Left/Right Mouse trigger Light/Heavy attacks. XInput
                    gamepads work plug-and-play alongside keyboard.
                  </p>

                  <section className="rounded-xl border border-slate-800/90 bg-[#0d1017] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-sky-300">
                          <Gamepad2 className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white leading-tight">
                            Saved Controller Profile
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Analog deadzone and button mapping saved locally
                          </div>
                        </div>
                      </div>
                      <select
                        value={padState.activeProfileId}
                        onChange={(e) => {
                          updatePadState({ ...padState, activeProfileId: e.target.value });
                          setStatusMessage({ tone: 'info', text: 'Controller profile switched and saved.' });
                        }}
                        className="h-9 rounded-full border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none"
                      >
                        {padState.profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-4 text-xs text-slate-300">
                      <span className="font-medium">Stick Deadzone</span>
                      <div className="flex items-center gap-3">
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
                          className="w-36 accent-sky-400 cursor-pointer"
                        />
                        <span className="font-mono-num w-10 text-right font-semibold text-slate-100 tabular-nums">
                          {Math.round(activePadProfile.deadzone * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                      {(Object.keys(GAMEPAD_ACTION_LABELS) as GamepadRemapAction[]).map((action) => (
                        <label key={action} className="flex flex-col gap-1.5 text-[11px] text-slate-400">
                          <span className="truncate">{GAMEPAD_ACTION_LABELS[action]}</span>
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
                            className="h-9 rounded-lg border border-slate-700/90 bg-slate-900 px-2.5 text-xs font-semibold text-sky-200 focus:border-sky-400 focus:outline-none"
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
                  </section>
                </div>
              )}

              {/* P2 Tip */}
              {activeTab === 'p2' && (
                <p className="border-t border-slate-800/80 pt-4 text-xs text-slate-400 leading-relaxed">
                  <span className="font-semibold text-slate-200">Local 2–4P:</span> Assign{' '}
                  <span className="font-mono-num text-slate-200">KB Arrows</span> to any player slot
                  in Co-op or PvP. Controllers can share alongside both keyboard layouts simultaneously.
                </p>
              )}
            </div>
          </main>
        </div>

        {/* Inline Status Notice (when active) */}
        {statusMessage && (
          <div
            className={`border-t px-5 sm:px-7 py-2 text-xs font-medium shrink-0 ${
              statusMessage.tone === 'warn'
                ? 'border-amber-500/35 bg-amber-950/35 text-amber-200'
                : 'border-sky-500/30 bg-sky-950/30 text-sky-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Switch-style Bottom Console Legend Bar */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/90 bg-[#0d1017]/82 backdrop-blur-md px-5 sm:px-7 py-3 shrink-0">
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

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetAll}
              disabled={customCount === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/70 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset All Defaults</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="h-9 rounded-full border border-slate-700 bg-slate-900 px-6 text-xs font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Done
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
