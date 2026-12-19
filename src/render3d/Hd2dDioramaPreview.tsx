/**
 * Phase 1 + Phase 2 Opt-In HD-2D Diorama Preview (`src/render3d/Hd2dDioramaPreview.tsx`).
 *
 * Mounts the shared-context DualPassRenderer (Three.js Pass 1 + tiered
 * EffectComposer post-FX + PixiJS v8 Pass 2) inside an isolated `<div ref={mountRef} />`
 * outside sibling UI overlays. Uses a single collapsible bottom control dock
 * (per `threejs/SKILL.md` §5 — zero side cards, zero `backdrop-blur`, zero pulsing dots).
 */

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, CloudLightning, EyeOff, Sparkles, X } from 'lucide-react';
import { VECTORMON_MAPS } from '../game/vectormonWorld';
import {
  VectormonGamepadTracker,
  readVectormonGamepadSnapshot,
  selectActiveVectormonPad,
} from '../game/vectormonGamepad';
import {
  ACCESSIBILITY_LUT_OPTIONS,
  TOD_OVERRIDE_OPTIONS,
  loadHd2dLut,
  loadHd2dTod,
  saveHd2dLut,
  saveHd2dTod,
  type TodOverrideId,
} from '../rendering/renderEdition';
import type { AccessibilityLutId, CameraPresetId, TileMapData } from '../sim/contracts';
import {
  inferBiomeIdFromMapPalette,
  type Hd2dPostFxTierId,
} from '../sim/lightingMath';
import {
  findSafeSpawnPoint,
  resolveAabbMovement,
  vectormonMapToTileMapData,
} from '../sim/vectormonMapAdapter';
import { DualPassRenderer } from './DualPassRenderer';
import {
  InstancedBillboardLayer,
  type BillboardActorInput,
} from './InstancedBillboardLayer';
import { buildTileMap3D, type BuiltTileMap3D } from './TileChunkBuilder';

const PREVIEW_MAPS = [
  { id: 'town_1', label: 'New Vector' },
  { id: 'route_1', label: 'Route 1' },
  { id: 'town_2', label: 'Neon Harbor' },
  { id: 'town_3', label: 'Timber Ridge' },
  { id: 'town_5', label: 'Frostveil' },
] as const;

const CAMERA_OPTIONS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'explore_town', label: 'Town' },
  { id: 'explore_route', label: 'Route' },
  { id: 'swarm_arena', label: 'Arena' },
  { id: 'battle_idle', label: 'Battle' },
];

const TIER_ORDER: Hd2dPostFxTierId[] = ['cinematic', 'balanced', 'performance'];
const TIER_LABELS: Record<Hd2dPostFxTierId, string> = {
  cinematic: 'Cinematic',
  balanced: 'Balanced',
  performance: 'Performance',
};

interface Hd2dDioramaPreviewProps {
  initialMapId?: string;
  initialTier?: Hd2dPostFxTierId;
  initialReducedFlashing?: boolean;
  onClose: () => void;
}

export function Hd2dDioramaPreview({
  initialMapId = 'town_1',
  initialTier = 'balanced',
  initialReducedFlashing = false,
  onClose,
}: Hd2dDioramaPreviewProps) {
  const safeInitial = VECTORMON_MAPS[initialMapId] ? initialMapId : 'town_1';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mapId, setMapId] = useState<string>(safeInitial);
  const [camPreset, setCamPreset] = useState<CameraPresetId>('explore_town');
  const [tod, setTod] = useState<TodOverrideId>(() => loadHd2dTod());
  const [stormActive, setStormActive] = useState<boolean>(false);
  const [lutId, setLutId] = useState<AccessibilityLutId>(() => loadHd2dLut());
  const [tier, setTier] = useState<Hd2dPostFxTierId>(initialTier);
  const [reducedFlashing, setReducedFlashing] = useState<boolean>(initialReducedFlashing);
  const [calmShake, setCalmShake] = useState<boolean>(false);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mapIdRef = useRef<string>(safeInitial);
  const camPresetRef = useRef<CameraPresetId>('explore_town');
  const todRef = useRef<TodOverrideId>(tod);
  const stormRef = useRef<boolean>(stormActive);
  const lutRef = useRef<AccessibilityLutId>(lutId);
  const tierRef = useRef<Hd2dPostFxTierId>(tier);
  const flashRef = useRef<boolean>(reducedFlashing);
  const calmShakeRef = useRef<boolean>(calmShake);

  const rebuildMapRef = useRef<((id: string) => void) | null>(null);
  const setCamRef = useRef<((id: CameraPresetId) => void) | null>(null);
  const syncLightingRef = useRef<(() => void) | null>(null);
  const triggerImpactRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    mapIdRef.current = mapId;
    rebuildMapRef.current?.(mapId);
  }, [mapId]);

  useEffect(() => {
    camPresetRef.current = camPreset;
    setCamRef.current?.(camPreset);
  }, [camPreset]);

  useEffect(() => {
    todRef.current = tod;
    saveHd2dTod(tod);
    syncLightingRef.current?.();
  }, [tod]);

  useEffect(() => {
    stormRef.current = stormActive;
    syncLightingRef.current?.();
  }, [stormActive]);

  useEffect(() => {
    lutRef.current = lutId;
    saveHd2dLut(lutId);
    syncLightingRef.current?.();
  }, [lutId]);

  useEffect(() => {
    tierRef.current = tier;
    syncLightingRef.current?.();
  }, [tier]);

  useEffect(() => {
    flashRef.current = reducedFlashing;
    syncLightingRef.current?.();
  }, [reducedFlashing]);

  useEffect(() => {
    calmShakeRef.current = calmShake;
    syncLightingRef.current?.();
  }, [calmShake]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: DualPassRenderer;
    try {
      renderer = new DualPassRenderer(mount, {
        tier: tierRef.current,
        reducedFlashing: flashRef.current,
        todOverride: todRef.current,
        lutId: lutRef.current,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initialize WebGL2 preview.');
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let timeoutId = 0;
    let builtMap: BuiltTileMap3D | null = null;
    let billboards: InstancedBillboardLayer | null = null;
    let activeMapData: TileMapData | null = null;
    let npcActors: BillboardActorInput[] = [];
    const actorBuf: BillboardActorInput[] = [];

    const playerPos = { x: 0, z: 0 };
    const playerMove = { x: 0, z: 1 };
    const keys = new Set<string>();
    const gamepadTracker = new VectormonGamepadTracker();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (e.code === 'KeyH') {
        e.stopImmediatePropagation();
        setDockOpen((v) => !v);
        return;
      }
      if (
        e.code === 'KeyW' || e.code === 'ArrowUp' ||
        e.code === 'KeyS' || e.code === 'ArrowDown' ||
        e.code === 'KeyA' || e.code === 'ArrowLeft' ||
        e.code === 'KeyD' || e.code === 'ArrowRight'
      ) {
        // Capture-phase isolate so underlying VectormonEngine never moves simultaneously
        e.stopImmediatePropagation();
        e.preventDefault();
        keys.add(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });

    const syncLighting = () => {
      renderer.setTimeOfDayOverride(todRef.current);
      renderer.setStormActive(stormRef.current);
      renderer.setLut(lutRef.current);
      renderer.setReducedFlashing(flashRef.current);
      renderer.setShakeScale(calmShakeRef.current ? 0 : 1);
      renderer.setQualityTier(tierRef.current);
    };
    syncLightingRef.current = syncLighting;
    triggerImpactRef.current = () => renderer.triggerHitstop('break');

    const loadMap = (nextId: string) => {
      const def = VECTORMON_MAPS[nextId] ?? VECTORMON_MAPS.town_1!;
      if (builtMap) {
        renderer.scene.remove(builtMap.root);
        builtMap.dispose();
        builtMap = null;
      }
      if (billboards) {
        renderer.scene.remove(billboards.group);
        billboards.dispose();
        billboards = null;
      }

      const data = vectormonMapToTileMapData(def);
      activeMapData = data;
      const maxAniso = renderer.threeRenderer.capabilities.getMaxAnisotropy();
      builtMap = buildTileMap3D(data, def.palette, maxAniso, renderer.isSoftwareGl);
      renderer.scene.add(builtMap.root);

      const biome = inferBiomeIdFromMapPalette(def.id, def.name, def.kind);
      renderer.setBiome(biome);
      renderer.setLanternPositions(builtMap.lampPositions);

      const spawn = findSafeSpawnPoint(data);
      playerPos.x = spawn.x;
      playerPos.z = spawn.z;
      playerMove.x = 0;
      playerMove.z = 1;
      renderer.snapCameraTarget(playerPos.x, 0, playerPos.z);

      const npcs = data.layers.find((l) => l.name === 'Objects')?.objects ?? [];
      npcActors = npcs
        .filter((o) => o.category === 'npc')
        .slice(0, 48)
        .map((o) => {
          const colorProp = o.properties?.find((p) => p.name === 'spriteColor')?.value;
          const tint = typeof colorProp === 'string' && colorProp.startsWith('#') ? colorProp : '#38bdf8';
          return {
            x: o.x + o.width * 0.5,
            y: 0,
            z: o.y + o.height * 0.5,
            moveX: 0,
            moveZ: 1,
            isMoving: false,
            tintHex: tint,
            scale: 1,
          };
        });

      billboards = new InstancedBillboardLayer(builtMap.atlas.characterTexture, {
        capacity: Math.max(16, npcActors.length + 8),
        columns: 2,
        rows: 4,
        fps: 7,
        castShadows: !renderer.isSoftwareGl,
      });
      renderer.scene.add(billboards.group);

      if (!renderer.isSoftwareGl) {
        renderer.threeRenderer.compile(renderer.scene, renderer.camera);
      }
    };

    rebuildMapRef.current = loadMap;
    setCamRef.current = (id) => renderer.setCameraPreset(id);

    renderer.setCameraPreset(camPresetRef.current);
    loadMap(mapIdRef.current);
    syncLighting();

    void renderer.initPixiPass().catch((err) => {
      console.warn('[HD-2D Preview] PixiJS Pass 2 fallback:', err);
    });

    const onResize = () => {
      renderer.resize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let lastMs = performance.now();
    let elapsed = 0;
    let fpsSmooth = 60;

    const tick = () => {
      if (cancelled) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;
      fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;

      let ix = 0;
      let iz = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;

      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        const activePad = selectActiveVectormonPad(navigator.getGamepads(), null);
        if (activePad) {
          const snap = readVectormonGamepadSnapshot(activePad);
          const ev = gamepadTracker.stepSnapshot(snap, now, false);
          if (ev.bPressed || ev.startPressed) {
            onClose();
            return;
          }
          if (ix === 0 && iz === 0) {
            ix = snap.moveX;
            iz = snap.moveY;
          }
        } else {
          gamepadTracker.reset();
        }
      }

      const mag = Math.hypot(ix, iz);
      const isMoving = mag > 0;
      if (isMoving && activeMapData) {
        const nx = ix / mag;
        const nz = iz / mag;
        playerMove.x = nx;
        playerMove.z = nz;
        const speed = 4.6;
        resolveAabbMovement(playerPos, nx * speed * dt, nz * speed * dt, 0.34, activeMapData.colliders);
        const halfW = activeMapData.width * 0.5 - 0.5;
        const halfH = activeMapData.height * 0.5 - 0.5;
        playerPos.x = Math.max(-halfW, Math.min(halfW, playerPos.x));
        playerPos.z = Math.max(-halfH, Math.min(halfH, playerPos.z));
      }

      const lightStatus = renderer.updateLighting(dt, elapsed, playerPos.x, playerPos.z);
      builtMap?.updateWater(elapsed);
      builtMap?.updateFoliage(elapsed, lightStatus.windMultiplier);
      builtMap?.setPracticalIntensity(lightStatus.practicalMultiplier, lightStatus.lanternColorHex);
      renderer.updateCamera(playerPos.x, 0, playerPos.z, dt);

      if (billboards) {
        const spriteDarkness = stormRef.current
          ? 0.55
          : lightStatus.band === 'night'
            ? 0.78
            : lightStatus.band === 'dusk'
              ? 0.38
              : Math.min(0.35, lightStatus.practicalMultiplier * 0.35);
        const spriteLiftTint =
          lightStatus.band === 'dusk' || lightStatus.band === 'night' ? '#b8cceb' : '#d8e2f0';
        billboards.setAmbientFloor(lightStatus.minSpriteAmbient, spriteLiftTint, spriteDarkness);
        actorBuf.length = 0;
        actorBuf.push({
          x: playerPos.x,
          y: 0,
          z: playerPos.z,
          moveX: playerMove.x,
          moveZ: playerMove.z,
          isMoving,
          tintHex: '#38bdf8',
          scale: 1.06,
        });
        for (let i = 0; i < npcActors.length; i += 1) {
          actorBuf.push(npcActors[i]!);
        }
        billboards.update(dt, actorBuf, renderer.camera);
      }

      if (activeMapData && builtMap) {
        const bandLabel = lightStatus.band.toUpperCase();
        const stormTag = stormRef.current ? ' · STORM' : '';
        renderer.updateHud({
          mapTitle: activeMapData.name,
          subtitle: `HD-2D · ${renderer.activeClockDisplay} ${bandLabel}${stormTag} · ${npcActors.length + 1} Actors`,
          cameraLabel: camPresetRef.current.replace(/^explore_|^battle_/, '').toUpperCase(),
          statusTag: `${bandLabel} · ${lightStatus.tierLabel.toUpperCase()}`,
          fps: fpsSmooth,
          chunks: builtMap.chunkCount,
        });
      }

      renderer.renderFrame();
      renderer.scheduleNextFrame(
        tick,
        (id) => { timeoutId = id; },
        (id) => { rafId = id; },
      );
    };

    renderer.scheduleNextFrame(
      tick,
      (id) => { timeoutId = id; },
      (id) => { rafId = id; },
    );

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      rebuildMapRef.current = null;
      setCamRef.current = null;
      syncLightingRef.current = null;
      triggerImpactRef.current = null;
      if (builtMap) builtMap.dispose();
      if (billboards) billboards.dispose();
      renderer.dispose();
    };
  }, [onClose]);

  const cycleTier = () => {
    const idx = TIER_ORDER.indexOf(tier);
    setTier(TIER_ORDER[(idx + 1) % TIER_ORDER.length]!);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#080d18] text-slate-100 select-none"
      data-testid="hd2d-diorama-preview"
    >
      {/* Isolated WebGL2 mount container (zero React overlays inside) */}
      <div ref={mountRef} className="relative w-full h-full" />

      {errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#080d18]/95 p-6 text-center">
          <div className="max-w-md rounded-xl border border-rose-500/40 bg-[#101828] p-5 text-sm text-rose-200 space-y-3">
            <div className="font-bold text-white">HD-2D Preview Unavailable</div>
            <p className="text-xs text-slate-300">{errorMsg}</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
            >
              Return to Classic
            </button>
          </div>
        </div>
      )}

      {/* Collapsible bottom control dock (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-slate-700 bg-[#0b1222]/92 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="flex flex-col gap-2 rounded-xl border border-slate-700 bg-[#0b1222]/95 px-3 py-2 shadow-2xl">
            {/* Row 1: Maps, Camera & Close */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <div className="flex items-center gap-1">
                {PREVIEW_MAPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMapId(m.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      mapId === m.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="h-4 w-px bg-slate-700 hidden sm:block" />

              <div className="flex items-center gap-1">
                {CAMERA_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCamPreset(c.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      camPreset === c.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="h-4 w-px bg-slate-700 hidden sm:block" />

              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            {/* Row 2: Phase 2 Lighting, TOD, Storm, LUT, Tier & Reduced Flash */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-800 pt-1.5">
              <div className="flex items-center gap-1">
                {TOD_OVERRIDE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTod(opt.id)}
                    title={`Time of Day: ${opt.label}`}
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                      tod === opt.id
                        ? 'bg-indigo-400 text-slate-950'
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStormActive((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                  stormActive
                    ? 'border-fuchsia-400/80 bg-fuchsia-500/25 text-fuchsia-100'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
                title="Toggle Storm Override (-35% sun, slate-magenta fog, higher wind sway)"
              >
                <CloudLightning className="w-3 h-3" />
                Storm
              </button>

              <select
                aria-label="Color Grading LUT"
                value={lutId}
                onChange={(e) => setLutId(e.target.value as AccessibilityLutId)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-100 cursor-pointer"
              >
                {ACCESSIBILITY_LUT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    LUT: {opt.shortLabel}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={cycleTier}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/90 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                title="Cycle Post-FX Quality Tier (Cinematic / Balanced / Performance)"
              >
                <Sparkles className="w-3 h-3" />
                {TIER_LABELS[tier]}
              </button>

              <button
                type="button"
                onClick={() => setReducedFlashing((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                  reducedFlashing
                    ? 'border-amber-400/80 bg-amber-500/20 text-amber-100'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
                title="Reduce Flashing VFX (caps bloom peaks, calms lantern flicker & storm vignette)"
              >
                <EyeOff className="w-3 h-3" />
                {reducedFlashing ? 'Calm FX' : 'Full FX'}
              </button>

              <button
                type="button"
                onClick={() => setCalmShake((v) => !v)}
                className={`rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                  calmShake
                    ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-100'
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                }`}
                title="Camera Shake Accessibility (0% vs 100%)"
              >
                {calmShake ? 'Shake Off' : 'Shake On'}
              </button>

              <button
                type="button"
                onClick={() => triggerImpactRef.current?.()}
                className="rounded-md border border-slate-700 bg-slate-800/90 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                title="Preview hitstop freeze and trauma² shake"
              >
                Impact Test
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
export default Hd2dDioramaPreview;
