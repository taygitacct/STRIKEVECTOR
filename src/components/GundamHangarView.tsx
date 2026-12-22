/**
 * Project G-COMMAND (Mobile Suit Command) — M4c 3D Gunpla Hangar View
 * (`src/components/GundamHangarView.tsx`)
 *
 * Mounts the full-viewport Anaheim Orbital Drydock turntable (`gundamHangarStage.ts`)
 * strictly inside its own mutually exclusive WebGL2 view tab:
 * - Zero `backdrop-filter` blur over WebGL, zero static pill enclosures, zero pulsing dots
 * - Quiet inline unboxed top-left ledger (`tabular-nums`)
 * - Compact top-right camera preset buttons (`Full`, `Upper`, `Back`, `Weapon`, `Low`) + `Spin`
 * - Collapsible 7-tab bottom dock (`H` toggle) keeping the 3D Mobile Suit wide open
 * - Instant zero-rebuild live paint scrubbing + immediate `localStorage` persistence
 */

import { RotateCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GUNDAM_UNITS } from '../gundam/gundamCatalog';
import {
  compileActiveLoadoutModifiers,
  computeBridgeCrewBonuses,
  getActiveLoadout,
} from '../gundam/gundamMeta';
import {
  loadGundamSave,
  saveGundamSave,
  type GundamSaveDataV1,
} from '../gundam/gundamSave';
import type { GundamFactionPalette } from '../gundam/gundamTypes';
import type { GundamHangarCameraPreset } from '../render3d/gundam/gundamCompositeMath';
import {
  createGundamHangarStage,
  type GundamHangarStageController,
} from '../render3d/gundam/gundamHangarStage';
import { GundamHangarDock, type HangarDockTab } from './GundamHangarDock';

export interface GundamHangarViewProps {
  reducedFlashing: boolean;
  onExitToMenu: () => void;
  onLaunchSortie?: () => void;
}

const CAMERA_PRESETS: ReadonlyArray<{ id: GundamHangarCameraPreset; label: string }> = [
  { id: 'full', label: 'Full' },
  { id: 'upper', label: 'Upper' },
  { id: 'back', label: 'Back' },
  { id: 'weapon', label: 'Weapon' },
  { id: 'low_hero', label: 'Low' },
];

export function GundamHangarView({
  reducedFlashing,
  onExitToMenu,
  onLaunchSortie,
}: GundamHangarViewProps) {
  const [save, setSave] = useState<GundamSaveDataV1>(() => loadGundamSave());
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<HangarDockTab>('assemble');
  const [cameraPreset, setCameraPreset] = useState<GundamHangarCameraPreset>('full');
  const [autoRotate, setAutoRotate] = useState<boolean>(() => !reducedFlashing);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<GundamHangarStageController | null>(null);
  const toastTimerRef = useRef<number>(0);

  const compiled = useMemo(() => compileActiveLoadoutModifiers(save), [save]);
  const crewBonus = useMemo(() => computeBridgeCrewBonuses(save), [save]);
  const activeLoadout = getActiveLoadout(save);
  const activeUnitDef = GUNDAM_UNITS[activeLoadout.baseUnitId];
  const activePilot = save.pilots[save.activePilotId];

  // Structural rig signature (excludes paint colors so paint scrubbing never rebuilds geometry!)
  const rigSignature = useMemo(() => {
    const s = compiled.visualSpec;
    return JSON.stringify({
      baseUnitId: s.baseUnitId,
      socketSourceUnitIds: s.socketSourceUnitIds,
      builderPartIds: s.builderPartIds,
    });
  }, [compiled.visualSpec]);

  const showToast = useCallback((msg: string, isError = false) => {
    if (!msg) return;
    setToast({ msg, isError });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const commitSave = useCallback(
    (next: GundamSaveDataV1, toastMsg: string, isError = false) => {
      if (!isError) {
        setSave(next);
        saveGundamSave(next);
      }
      if (toastMsg) showToast(toastMsg, isError);
    },
    [showToast],
  );

  // Mount Three.js Anaheim drydock Hangar turntable once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const ctrl = createGundamHangarStage(mount, {
      initialSpec: compiled.visualSpec,
      reducedFlashing,
      autoRotate,
      onContextError: (err) => setWebglError(err),
    });
    stageRef.current = ctrl;
    const err = ctrl.getWebglError();
    if (err) setWebglError(err);

    return () => {
      window.clearTimeout(toastTimerRef.current);
      ctrl.dispose();
      stageRef.current = null;
    };
    // Mount lifecycle intentionally runs once per Hangar tab visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild composite rig only when chassis, grafted sockets, or builder parts change
  useEffect(() => {
    stageRef.current?.setLoadoutSpec(compiled.visualSpec);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rigSignature]);

  useEffect(() => {
    stageRef.current?.setReducedFlashing(reducedFlashing);
  }, [reducedFlashing]);

  useEffect(() => {
    stageRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  // 1-second timer ticking Dispatch countdown bars only when Dispatch tab is visible
  useEffect(() => {
    if (!dockOpen || activeTab !== 'dispatch') return;
    const hasActive = save.dispatches.some((d) => !d.claimed);
    if (!hasActive) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [dockOpen, activeTab, save.dispatches]);

  // Keyboard shortcut `H` toggles bottom dock (ignored inside form controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyH' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLivePaintPreview = useCallback((paint: GundamFactionPalette) => {
    stageRef.current?.updatePaint(paint);
  }, []);

  const handlePersistPaint = useCallback(
    (paint: GundamFactionPalette) => {
      stageRef.current?.updatePaint(paint);
      setSave((prev) => {
        const next = JSON.parse(JSON.stringify(prev)) as GundamSaveDataV1;
        getActiveLoadout(next).paint = { ...paint };
        next.updatedAtMs = Date.now();
        saveGundamSave(next);
        return next;
      });
    },
    [],
  );

  const handlePresetClick = useCallback((preset: GundamHangarCameraPreset) => {
    setCameraPreset(preset);
    stageRef.current?.setCameraPreset(preset, false);
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950 select-none">
      {/* Unobstructed Full-Viewport 3D Drydock Turntable */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* WebGL Error Recovery */}
      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="max-w-md rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-center">
            <h2 className="text-base font-bold text-amber-300">Hangar Renderer Unavailable</h2>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            <button
              type="button"
              onClick={onExitToMenu}
              className="mt-4 rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:border-sky-400 cursor-pointer"
            >
              Return to Menu
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Quiet Unboxed Inline Hangar Ledger */}
      <div className="pointer-events-none absolute left-4 top-14 z-20 flex flex-col gap-0.5 text-slate-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
        <div className="text-sm font-bold tracking-tight text-white">
          {activeLoadout.name}{' '}
          <span className="font-normal text-slate-400">
            · {activeUnitDef?.modelCode ?? activeLoadout.baseUnitId} {activeUnitDef?.name ?? ''}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-300 tabular-nums">
          <span>PWR {compiled.powerScore}</span>
          <span aria-hidden="true">·</span>
          <span>{save.credits} GP</span>
          <span aria-hidden="true">·</span>
          <span>{save.alloyBank} Alloy</span>
          <span aria-hidden="true">·</span>
          <span>
            {activePilot?.name ?? 'Amuro Ray'} Lv.{activePilot?.level ?? 1}
          </span>
          <span aria-hidden="true">·</span>
          <span>Crew {crewBonus.filledSeats}/6</span>
        </div>
        {toast && (
          <div
            className={`mt-1 text-xs font-semibold ${
              toast.isError ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {toast.msg}
          </div>
        )}
      </div>

      {/* Top-Right Compact Camera Preset & Turntable Bar */}
      <div className="absolute right-4 top-14 z-20 flex flex-wrap items-center justify-end gap-1">
        <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950/90 p-0.5">
          {CAMERA_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePresetClick(p.id)}
              className={`h-7 rounded-md px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                cameraPreset === p.id
                  ? 'bg-sky-500/25 text-sky-100'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={autoRotate}
          onClick={() => setAutoRotate((r) => !r)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            autoRotate
              ? 'border-sky-400/70 bg-sky-950/90 text-sky-100'
              : 'border-slate-700 bg-slate-950/90 text-slate-300 hover:border-slate-500'
          }`}
          title="Toggle slow turntable rotation"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>Spin</span>
        </button>
        {onLaunchSortie && (
          <button
            type="button"
            onClick={onLaunchSortie}
            className="h-8 rounded-lg border border-sky-400/80 bg-sky-500/20 px-3 text-[11px] font-bold text-white hover:bg-sky-500/30 cursor-pointer"
          >
            Sortie
          </button>
        )}
      </div>

      {/* Collapsible 7-Tab Breaker & Fleet Meta Bottom Dock */}
      <GundamHangarDock
        save={save}
        dockOpen={dockOpen}
        activeTab={activeTab}
        nowMs={nowMs}
        onToggleOpen={() => setDockOpen((o) => !o)}
        onSelectTab={setActiveTab}
        onCommitSave={commitSave}
        onLivePaintPreview={handleLivePaintPreview}
        onPersistPaint={handlePersistPaint}
      />
    </div>
  );
}
