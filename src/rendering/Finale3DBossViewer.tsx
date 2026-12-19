import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box, Flame, RotateCcw, Upload, Zap } from 'lucide-react';
import {
  FINALE_3D_GLB_LIMITS,
  FINALE_3D_STANDARD_CLIPS,
  getFinale3DBossSpec,
  type Finale3DBossId,
  type Finale3DClipName,
} from './finale3DBossManifest';
import {
  createProceduralFinale3DBoss,
  disposeObject3DTree,
  type ProceduralBossRig,
} from './finale3DBossModels';

interface GlbInspectionStats {
  fileName: string;
  sizeBytes: number;
  triangles: number;
  primitives: number;
  materials: number;
  bones: number;
  clips: string[];
}

interface Finale3DBossViewerProps {
  bossId: Finale3DBossId;
  bossName: string;
  /** Compact 3:4 frameless turntable mode used for Side-by-Side comparison in Boss Gallery */
  compact?: boolean;
  /** Optional externally driven animation clip (syncs 3D pose with 2D rig Pose Picker) */
  externalClip?: Finale3DClipName;
}

type LightingPreset = 'studio' | 'dramatic' | 'wireframe';

function measureObjectStats(
  root: THREE.Object3D,
  clips: THREE.AnimationClip[],
  fileName: string,
  sizeBytes: number,
): GlbInspectionStats {
  let triangles = 0;
  let primitives = 0;
  const matSet = new Set<THREE.Material>();
  let maxBones = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      primitives += 1;
      const geo = mesh.geometry;
      const count = geo.index ? geo.index.count : geo.attributes.position?.count ?? 0;
      triangles += Math.floor(count / 3);
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) matSet.add(m);
      } else if (mesh.material) {
        matSet.add(mesh.material);
      }
      const skinned = mesh as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh && skinned.skeleton) {
        maxBones = Math.max(maxBones, skinned.skeleton.bones.length);
      }
    }
  });

  return {
    fileName,
    sizeBytes,
    triangles,
    primitives,
    materials: matSet.size,
    bones: maxBones,
    clips: clips.map((c) => c.name || 'unnamed'),
  };
}

/**
 * Interactive 3D Boss Turntable & local `.glb` Drop-In Inspector.
 * Lazy-loaded inside BossGalleryModal so zero Three.js code enters initial page load.
 */
export function Finale3DBossViewer({
  bossId,
  bossName,
  compact = false,
  externalClip,
}: Finale3DBossViewerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [clip, setClip] = useState<Finale3DClipName>(externalClip ?? 'idle');
  const [enraged, setEnraged] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lighting, setLighting] = useState<LightingPreset>('studio');
  const [dragActive, setDragActive] = useState(false);
  const [glbError, setGlbError] = useState<string | null>(null);
  const [glbStats, setGlbStats] = useState<GlbInspectionStats | null>(null);
  const [sourceLabel, setSourceLabel] = useState<'procedural' | 'repo-glb' | 'local-glb'>(
    'procedural',
  );
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    clip: 'idle' as Finale3DClipName,
    enraged: false,
    autoRotate: true,
    lighting: 'studio' as LightingPreset,
    hitFlashTimer: 0,
    yawOffset: 0.25,
    pitchOffset: 0.14,
    zoomDist: 5.4,
  });

  const glbLoaderRef = useRef<{
    loadArrayBuffer: (buf: ArrayBuffer, fileName: string) => Promise<void>;
    resetToProcedural: () => void;
  } | null>(null);

  useEffect(() => {
    if (externalClip) {
      setClip(externalClip);
    }
  }, [externalClip]);

  useEffect(() => {
    stateRef.current.clip = clip;
    stateRef.current.enraged = enraged;
    stateRef.current.autoRotate = autoRotate;
    stateRef.current.lighting = lighting;
  }, [clip, enraged, autoRotate, lighting]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const spec = getFinale3DBossSpec(bossId);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0c0c12, 1);

    const canvas = renderer.domElement;
    canvas.className = 'block h-full w-full cursor-grab active:cursor-grabbing';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0c0c12, 0.055);

    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch {
      envTex = null;
    }

    const width = Math.max(1, host.clientWidth || 440);
    const height = Math.max(1, host.clientHeight || 420);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const target = new THREE.Vector3(0, 1.45, 0);

    // Subtle stone pedestal grid ring so grounding reads clearly
    const pedestalGeo = new THREE.CylinderGeometry(1.75, 1.92, 0.12, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x18181f,
      roughness: 0.72,
      metalness: 0.35,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.06;
    scene.add(pedestal);

    const rimRingGeo = new THREE.TorusGeometry(1.76, 0.018, 8, 64);
    const rimRingMat = new THREE.MeshStandardMaterial({
      color: spec.rimColorHex,
      emissive: spec.rimColorHex,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.6,
    });
    const rimRing = new THREE.Mesh(rimRingGeo, rimRingMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.005;
    scene.add(rimRing);

    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(spec.keyColorHex, 2.0);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(spec.rimColorHex, 1.75);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.55);
    fillLight.position.set(-3, 2, 4);
    scene.add(fillLight);

    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    let proceduralRig: ProceduralBossRig | null = null;
    let glbGroup: THREE.Group | null = null;
    let glbMixer: THREE.AnimationMixer | null = null;
    let glbActions: Partial<Record<Finale3DClipName, THREE.AnimationAction>> = {};
    let currentGlbClip: Finale3DClipName | null = null;
    let disposed = false;
    let lost = false;

    const setWireframeRecursive = (obj: THREE.Object3D, wire: boolean) => {
      obj.traverse((child) => {
        const m = child as THREE.Mesh;
        if (!m.isMesh) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if ('wireframe' in mat) {
            (mat as THREE.MeshStandardMaterial).wireframe = wire;
          }
        }
      });
    };

    const clearCurrentModel = () => {
      if (proceduralRig) {
        stageRoot.remove(proceduralRig.root);
        proceduralRig.dispose();
        proceduralRig = null;
      }
      if (glbMixer) {
        glbMixer.stopAllAction();
        glbMixer = null;
      }
      glbActions = {};
      currentGlbClip = null;
      if (glbGroup) {
        stageRoot.remove(glbGroup);
        disposeObject3DTree(glbGroup);
        glbGroup = null;
      }
    };

    const mountProcedural = () => {
      clearCurrentModel();
      proceduralRig = createProceduralFinale3DBoss(bossId);
      const scale = 2.8 / Math.max(0.1, proceduralRig.naturalHeight);
      proceduralRig.root.scale.setScalar(scale);
      stageRoot.add(proceduralRig.root);
      setSourceLabel('procedural');
      setGlbStats(null);
      setGlbError(null);
    };

    const mountGlbScene = (
      gltfScene: THREE.Group,
      animations: THREE.AnimationClip[],
      fileName: string,
      sizeBytes: number,
      kind: 'repo-glb' | 'local-glb',
    ) => {
      clearCurrentModel();
      const wrapper = new THREE.Group();
      const box = new THREE.Box3().setFromObject(gltfScene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      gltfScene.position.set(-center.x, -box.min.y, -center.z);
      const scale = 2.85 / Math.max(0.01, size.y);
      wrapper.scale.setScalar(scale);
      wrapper.add(gltfScene);
      stageRoot.add(wrapper);
      glbGroup = wrapper;

      if (animations.length > 0) {
        glbMixer = new THREE.AnimationMixer(gltfScene);
        for (const c of animations) {
          const key = c.name.trim().toLowerCase() as Finale3DClipName;
          glbActions[key] = glbMixer.clipAction(c);
        }
      }
      setGlbStats(measureObjectStats(gltfScene, animations, fileName, sizeBytes));
      setSourceLabel(kind);
      setGlbError(null);
    };

    mountProcedural();

    const gltfLoader = new GLTFLoader();
    void (async () => {
      try {
        const res = await fetch(spec.modelPath, { method: 'HEAD' });
        if (!res.ok || disposed) return;
        const sizeHeader = Number(res.headers.get('content-length') || 0);
        const gltf = await gltfLoader.loadAsync(spec.modelPath);
        if (disposed) {
          disposeObject3DTree(gltf.scene);
          return;
        }
        mountGlbScene(gltf.scene, gltf.animations, `${bossId}.glb`, sizeHeader, 'repo-glb');
      } catch {
        // Stay gracefully on procedural rig when no .glb exists in public/assets/models/
      }
    })();

    glbLoaderRef.current = {
      loadArrayBuffer: async (buf: ArrayBuffer, fileName: string) => {
        try {
          const gltf = await gltfLoader.parseAsync(buf, '');
          if (disposed) {
            disposeObject3DTree(gltf.scene);
            return;
          }
          mountGlbScene(gltf.scene, gltf.animations, fileName, buf.byteLength, 'local-glb');
        } catch (err) {
          setGlbError(err instanceof Error ? err.message : 'Invalid .glb binary');
        }
      },
      resetToProcedural: () => {
        if (!disposed) mountProcedural();
      },
    };

    // Orbit drag & wheel zoom controls
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      stateRef.current.yawOffset += dx * 0.011;
      stateRef.current.pitchOffset = Math.max(
        -0.2,
        Math.min(0.85, stateRef.current.pitchOffset + dy * 0.008),
      );
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stateRef.current.zoomDist = Math.max(
        2.8,
        Math.min(9.0, stateRef.current.zoomDist + e.deltaY * 0.004),
      );
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      setContextLost(true);
    };
    const onContextRestored = () => {
      lost = false;
      setContextLost(false);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(host);

    let rafId = 0;
    let prevMs = performance.now();
    let elapsed = 0;
    let lastWire = false;

    const tick = (nowMs: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (lost) return;

      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) * 0.001));
      prevMs = nowMs;
      elapsed += dt;

      const s = stateRef.current;
      if (s.autoRotate && !dragging) {
        s.yawOffset += dt * 0.34;
      }
      if (s.hitFlashTimer > 0) {
        s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
      }

      const d = s.zoomDist;
      const cp = Math.cos(s.pitchOffset);
      camera.position.set(
        Math.sin(s.yawOffset) * d * cp,
        target.y + Math.sin(s.pitchOffset) * d,
        Math.cos(s.yawOffset) * d * cp,
      );
      camera.lookAt(target);

      const rage = s.enraged ? 1 : 0;
      const dramatic = s.lighting === 'dramatic';
      keyLight.intensity = (dramatic ? 2.55 : 2.0) + rage * 0.45;
      hemi.intensity = dramatic ? 0.35 : 0.85;
      fillLight.intensity = dramatic ? 0.2 : 0.55;
      rimLight.intensity = (dramatic ? 2.8 : 1.75) + rage * 0.9;
      rimRingMat.emissiveIntensity = 0.7 + rage * 1.1;

      const wantWire = s.lighting === 'wireframe';
      if (wantWire !== lastWire) {
        lastWire = wantWire;
        setWireframeRecursive(stageRoot, wantWire);
      }

      const hpRatio = s.enraged ? 0.25 : 1.0;
      if (glbGroup && glbMixer) {
        if (currentGlbClip !== s.clip) {
          const next = glbActions[s.clip] ?? glbActions.idle;
          if (next) {
            if (currentGlbClip && glbActions[currentGlbClip]) {
              glbActions[currentGlbClip]!.fadeOut(0.14);
            }
            next.reset().fadeIn(0.14).play();
            currentGlbClip = s.clip;
          }
        }
        glbMixer.update(dt);
      } else if (proceduralRig) {
        proceduralRig.updatePose(dt, elapsed, s.clip, 1, s.hitFlashTimer > 0, hpRatio);
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      glbLoaderRef.current = null;
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      clearCurrentModel();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      rimRingGeo.dispose();
      rimRingMat.dispose();
      if (envTex) envTex.dispose();
      scene.environment = null;
      renderer.dispose();
      try {
        renderer.getContext()?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // Ignore teardown errors
      }
      canvas.remove();
    };
  }, [bossId]);

  const handleFile = useCallback(async (file: File | undefined | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb')) {
      setGlbError('Please drop a binary glTF 2.0 (.glb) file.');
      return;
    }
    const buf = await file.arrayBuffer();
    await glbLoaderRef.current?.loadArrayBuffer(buf, file.name);
  }, []);

  const spec = getFinale3DBossSpec(bossId);

  return (
    <div
      className={
        compact
          ? 'overflow-hidden border border-stone-700/80 bg-[#0c0c12]'
          : 'overflow-hidden rounded-lg border border-amber-200/30 bg-[#0c0c12]'
      }
    >
      {/* Viewport (isolated canvas, zero backdrop-blur overlays) */}
      <div
        className={`relative w-full select-none ${compact ? 'aspect-[3/4]' : 'aspect-[4/5]'} ${
          dragActive ? 'ring-2 ring-inset ring-amber-300' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div ref={hostRef} className="h-full w-full" />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0c0c12] px-4 text-center text-xs text-stone-300">
            WebGL context paused. Reopen the gallery tab to restore {bossName}.
          </div>
        )}

        {/* Lightweight corner badge */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded bg-black/75 px-2 py-1 text-[11px] font-medium text-stone-200">
          <Box className="h-3 w-3 text-amber-200" />
          <span>
            {sourceLabel === 'local-glb'
              ? 'Local .GLB Preview'
              : sourceLabel === 'repo-glb'
                ? 'Shipped .GLB Asset'
                : 'Procedural PBR 3D Rig'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            stateRef.current.yawOffset = 0.25;
            stateRef.current.pitchOffset = 0.14;
            stateRef.current.zoomDist = 5.4;
          }}
          title="Reset Camera"
          className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded border border-stone-700 bg-black/75 text-stone-300 transition-colors hover:border-amber-200/60 hover:text-amber-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        {!compact && (
          <div className="pointer-events-none absolute bottom-2 left-2.5 text-[10px] tracking-wide text-stone-400">
            Drag to orbit · Scroll to zoom · Drop a .glb file to preview
          </div>
        )}
      </div>

      {/* Collapsible Matte Control Dock Below Viewport */}
      {!compact && (
      <div className="space-y-2.5 border-t border-stone-800 bg-[#121218] p-3 text-xs">
        {/* Animation Clips */}
        <div className="flex flex-wrap gap-1.5">
          {FINALE_3D_STANDARD_CLIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setClip(c)}
              className={`rounded border px-2 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                clip === c
                  ? 'border-amber-200/70 bg-amber-200/15 text-amber-100'
                  : 'border-stone-700 bg-stone-900 text-stone-400 hover:border-stone-500 hover:text-stone-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Lighting, Rage, Hit Flash & Turntable */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['studio', 'dramatic', 'wireframe'] as LightingPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setLighting(preset)}
              className={`rounded border px-2 py-1 text-[11px] capitalize transition-colors cursor-pointer ${
                lighting === preset
                  ? 'border-sky-300/60 bg-sky-500/15 text-sky-100'
                  : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
              }`}
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setEnraged((v) => !v)}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
              enraged
                ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Flame className="h-3 w-3" />
            Phase II
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current.hitFlashTimer = 0.16;
            }}
            className="flex items-center gap-1 rounded border border-stone-700 bg-stone-900 px-2 py-1 text-[11px] text-stone-300 transition-colors hover:border-amber-200/60 hover:text-amber-100 cursor-pointer"
          >
            <Zap className="h-3 w-3" />
            Flash
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`rounded border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
              autoRotate
                ? 'border-stone-500 bg-stone-800 text-stone-100'
                : 'border-stone-700 bg-stone-900 text-stone-500 hover:text-stone-200'
            }`}
          >
            {autoRotate ? 'Spin On' : 'Spin Off'}
          </button>
        </div>

        {/* Local .glb Loader & Budget Readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-800/80 pt-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb"
            className="hidden"
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded border border-stone-600 bg-stone-900 px-2.5 py-1 text-[11px] font-medium text-stone-200 transition-colors hover:border-amber-200/60 hover:text-amber-100 cursor-pointer"
          >
            <Upload className="h-3 w-3" />
            Load .GLB File
          </button>
          {sourceLabel === 'local-glb' && (
            <button
              type="button"
              onClick={() => glbLoaderRef.current?.resetToProcedural()}
              className="text-[11px] text-amber-200 hover:underline cursor-pointer"
            >
              Revert to built-in rig
            </button>
          )}
          <span className="font-mono-num text-[10px] text-stone-500">
            Budget: ≤{(spec.maxTriangles / 1000).toFixed(0)}k tris · ≤
            {(spec.maxFileSizeBytes / 1_000_000).toFixed(1)} MB
          </span>
        </div>

        {glbError && <p className="text-[11px] text-rose-300">{glbError}</p>}

        {glbStats && (
          <div className="grid grid-cols-3 gap-1.5 rounded border border-stone-800 bg-stone-950/80 p-2 font-mono-num text-[10px] text-stone-300">
            <div className={glbStats.triangles > spec.maxTriangles ? 'text-rose-300' : ''}>
              Tris: {glbStats.triangles.toLocaleString()}
            </div>
            <div
              className={glbStats.primitives > FINALE_3D_GLB_LIMITS.maxDrawCalls ? 'text-amber-300' : ''}
            >
              Draws: {glbStats.primitives}
            </div>
            <div className={glbStats.materials > FINALE_3D_GLB_LIMITS.maxMaterials ? 'text-rose-300' : ''}>
              Mats: {glbStats.materials}
            </div>
            <div>Bones: {glbStats.bones}</div>
            <div>Clips: {glbStats.clips.length}</div>
            <div className={glbStats.sizeBytes > spec.maxFileSizeBytes ? 'text-rose-300' : ''}>
              Size: {(glbStats.sizeBytes / 1024).toFixed(0)} KB
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
