/**
 * Phase 1 Opt-In HD-2D Diorama Preview (`src/render3d/Hd2dDioramaPreview.tsx`).
 *
 * Mounts the shared-context DualPassRenderer (Three.js Pass 1 + PixiJS v8 Pass 2)
 * inside an isolated `<div ref={mountRef} />` outside sibling UI overlays.
 * Uses a single collapsible bottom control dock (per `threejs/SKILL.md` §5):
 * - No floating left/right side cards covering the 3D scene
 * - No `backdrop-filter` / `backdrop-blur` over WebGL
 * - No pulsating indicator dots
 *
 * Controls: WASD / Arrow Keys move the hero billboard with real X-then-Z
 * collision sliding (`resolveAabbMovement`), map selector swaps live Vectormon
 * towns/routes, and camera preset pills switch `explore_town` / `explore_route` /
 * `swarm_arena`.
 */

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { VECTORMON_MAPS } from '../game/vectormonWorld';
import type { CameraPresetId, TileMapData } from '../sim/contracts';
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
];

interface Hd2dDioramaPreviewProps {
  initialMapId?: string;
  onClose: () => void;
}

export function Hd2dDioramaPreview({
  initialMapId = 'town_1',
  onClose,
}: Hd2dDioramaPreviewProps) {
  const safeInitial = VECTORMON_MAPS[initialMapId] ? initialMapId : 'town_1';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mapId, setMapId] = useState<string>(safeInitial);
  const [camPreset, setCamPreset] = useState<CameraPresetId>('explore_town');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mapIdRef = useRef<string>(safeInitial);
  const camPresetRef = useRef<CameraPresetId>('explore_town');
  const rebuildMapRef = useRef<((id: string) => void) | null>(null);
  const setCamRef = useRef<((id: CameraPresetId) => void) | null>(null);

  useEffect(() => {
    mapIdRef.current = mapId;
    rebuildMapRef.current?.(mapId);
  }, [mapId]);

  useEffect(() => {
    camPresetRef.current = camPreset;
    setCamRef.current?.(camPreset);
  }, [camPreset]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: DualPassRenderer;
    try {
      renderer = new DualPassRenderer(mount);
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

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (e.code === 'KeyH') {
        setDockOpen((v) => !v);
        return;
      }
      if (
        e.code === 'KeyW' || e.code === 'ArrowUp' ||
        e.code === 'KeyS' || e.code === 'ArrowDown' ||
        e.code === 'KeyA' || e.code === 'ArrowLeft' ||
        e.code === 'KeyD' || e.code === 'ArrowRight'
      ) {
        e.stopPropagation();
        e.preventDefault();
        keys.add(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });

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

      // Update horizon fog & sky background to match town biome palette
      const sky = def.kind === 'interior' ? 0x111827 : def.palette.waterSpark;
      renderer.scene.background = renderer.scene.background ?? null;
      if (renderer.scene.background && 'set' in renderer.scene.background) {
        renderer.scene.background.set(sky).lerp(renderer.hemiLight.color, 0.45);
      }
      if (renderer.scene.fog && 'color' in renderer.scene.fog && renderer.scene.background && 'isColor' in renderer.scene.background) {
        renderer.scene.fog.color.copy(renderer.scene.background);
      }

      const spawn = findSafeSpawnPoint(data);
      playerPos.x = spawn.x;
      playerPos.z = spawn.z;
      playerMove.x = 0;
      playerMove.z = 1;
      renderer.snapCameraTarget(playerPos.x, 0, playerPos.z);

      // Convert map NPCs into instanced billboard descriptors (all sharing ONE draw call!)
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

    void renderer.initPixiPass().catch((err) => {
      // Fall back gracefully to Pass 1 if a driver rejects shared-context Pixi init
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

      // Movement input & X-then-Z sliding collision against greedy-merged colliders
      let ix = 0;
      let iz = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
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

      builtMap?.updateWater(elapsed);
      builtMap?.updateFoliage(elapsed);
      renderer.updateCamera(playerPos.x, 0, playerPos.z, dt);

      if (billboards) {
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
        renderer.updateHud({
          mapTitle: activeMapData.name,
          subtitle: `HD-2D Phase 1 · WASD Move · ${npcActors.length + 1} Instanced Billboards`,
          cameraLabel: camPresetRef.current.replace('explore_', '').toUpperCase(),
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
      if (builtMap) builtMap.dispose();
      if (billboards) billboards.dispose();
      renderer.dispose();
    };
  }, [onClose]);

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
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0b1222]/94 px-3 py-2 shadow-2xl">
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
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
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
        )}
      </div>
    </div>
  );
}
export default Hd2dDioramaPreview;
