import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createProceduralFinale3DBoss, type ProceduralBossRig } from './finale3DBossModels';
import type { ModeIntroBossSlot } from '../game/modeIntroLogic';
import type { Finale3DClipName } from './finale3DBossManifest';

// Pre-allocated math helpers so the per-frame render loop allocates zero GC objects.
const _camTarget = new THREE.Vector3(0, 1.32, -0.35);
const _lookAtTmp = new THREE.Vector3();
const _ringDummy = new THREE.Object3D();

interface BossActorEntry {
  slot: ModeIntroBossSlot;
  rig: ProceduralBossRig;
  anchor: THREE.Group;
  shadowMesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseScale: number;
  startY: number;
  startZ: number;
  facing: 1 | -1;
}

export interface MegaSonicIntroDioramaOptions {
  bosses: readonly ModeIntroBossSlot[];
  durationSec: number;
  reducedMotion: boolean;
  onFallbackTo2D?: () => void;
}

function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createDeckTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Brushed dark slate base
  cCtx.fillStyle = '#111a2e';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#6e6e6e';
  rCtx.fillRect(0, 0, size, size);

  // Subtle horizontal brushed streaks
  for (let i = 0; i < 420; i++) {
    const y = (i * 37) % size;
    const bright = (i * 17) % 3 === 0;
    cCtx.fillStyle = bright ? 'rgba(148, 163, 184, 0.045)' : 'rgba(2, 6, 23, 0.09)';
    cCtx.fillRect(0, y, size, 1.5);
    rCtx.fillStyle = bright ? 'rgba(210, 210, 210, 0.09)' : 'rgba(60, 60, 60, 0.1)';
    rCtx.fillRect(0, y, size, 1.5);
  }

  // Hexagonal panel seams for orbital deck feel
  const hexR = 46;
  const hexW = hexR * 1.5;
  const hexH = hexR * Math.sqrt(3);
  cCtx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  cCtx.lineWidth = 2;
  rCtx.strokeStyle = 'rgba(35, 35, 35, 0.85)';
  rCtx.lineWidth = 3;

  const drawHex = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  };

  for (let col = -1; col <= Math.ceil(size / hexW) + 1; col++) {
    for (let row = -1; row <= Math.ceil(size / hexH) + 1; row++) {
      const cx = col * hexW;
      const cy = row * hexH + (col % 2 === 0 ? 0 : hexH * 0.5);
      drawHex(cCtx, cx, cy, hexR);
      drawHex(rCtx, cx, cy, hexR);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 6, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 18, 0.32)');
  grad.addColorStop(1, 'rgba(2, 6, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Applies a tense obsidian silhouette treatment with rim tint when a boss has not
 * yet been defeated in the Boss Vault (zero-spoiler visual contract).
 */
function applyLockedSilhouetteTint(rig: ProceduralBossRig, rimHex: string): void {
  const rimColor = new THREE.Color(rimHex);
  const obsidianBase = new THREE.Color(0x09101d);
  rig.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial & {
        clearcoat?: number;
        clearcoatRoughness?: number;
      };
      if (!std.isMeshStandardMaterial) continue;
      const isGlassLike = std.transparent && std.opacity < 0.6;
      const isLiquidGel = std.transparent && std.opacity >= 0.6;
      std.map = null;
      std.emissiveMap = null;
      std.color.copy(obsidianBase);
      std.roughness = isGlassLike ? 0.6 : 0.84;
      std.metalness = isGlassLike ? 0.1 : 0.14;
      if (typeof std.clearcoat === 'number') {
        std.clearcoat = 0;
      }
      if (isGlassLike) {
        // Keep canopies faint so Eggman's silhouette reads clearly instead of a glowing dome
        std.opacity = 0.1;
        std.depthWrite = false;
        std.emissive.setHex(0x000000);
        std.emissiveIntensity = 0;
      } else if (isLiquidGel) {
        // Keep Chaos Zero's torso solid-readable rather than a faint hollow teal ghost
        std.opacity = 0.92;
        std.depthWrite = true;
        std.emissive.copy(rimColor);
        std.emissiveIntensity = 0.025;
      } else {
        std.emissive.copy(rimColor);
        std.emissiveIntensity = 0.02;
      }
      std.needsUpdate = true;
    }
  });
  for (let i = 0; i < rig.baseEmissive.length; i++) {
    rig.baseEmissive[i] = { color: rimColor.getHex(), intensity: 0.02 };
  }
}

/**
 * Dedicated multi-boss Three.js WebGL2 diorama showcasing Dr. Eggman, Chaos Zero,
 * and Metal Sonic in one shared studio PBR scene with RoomEnvironment IBL,
 * software-WebGL pacing, zero-GC animation, and complete resource disposal.
 */
export class MegaSonicIntroDiorama {
  private readonly host: HTMLElement;
  private readonly options: MegaSonicIntroDioramaOptions;
  private readonly isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTex: THREE.Texture | null = null;
  private deckGroup: THREE.Group;
  private ringInstanced: THREE.InstancedMesh;
  private ringStates: Array<{ x: number; y: number; z: number; speed: number; spin: number; scale: number }> = [];
  private actors: BossActorEntry[] = [];
  private disposedTextures: THREE.Texture[] = [];
  private disposedGeometries: THREE.BufferGeometry[] = [];
  private disposedMaterials: THREE.Material[] = [];
  private frameId = 0;
  private elapsed = 0;
  private paused = false;
  private disposed = false;
  private lastTs = 0;
  private readonly resizeObserver: ResizeObserver | null = null;
  private readonly onContextLost: (e: Event) => void;
  private readonly onContextRestored: () => void;

  constructor(host: HTMLElement, options: MegaSonicIntroDioramaOptions) {
    this.host = host;
    this.options = options;

    const width = Math.max(320, host.clientWidth || window.innerWidth);
    const height = Math.max(200, host.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.isSoftwareGl = isSoftwareRenderer(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const bgHex = 0x060f20;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.022);

    // Studio environment map via PMREMGenerator + RoomEnvironment (guarded like Finale3DBossViewer)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      const pmremRt = pmrem.fromScene(roomEnv, 0.04);
      this.envTex = pmremRt.texture;
      this.scene.environment = this.envTex;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      this.envTex = null;
    }

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 80);
    this.camera.position.set(0, 2.05, 10.15);
    this.camera.lookAt(_camTarget);

    this.buildLighting();
    this.deckGroup = this.buildHexDeck();
    this.scene.add(this.deckGroup);

    this.ringInstanced = this.buildInstancedRings();
    this.updateRings(0, 0);
    this.scene.add(this.ringInstanced);

    this.buildBossTrio();
    if (this.actors.length === 0) {
      throw new Error('MegaSonicIntroDiorama failed to construct any boss rigs.');
    }

    // Pose frame 0 immediately so all three bosses are positioned properly before the first paint.
    this.stepScene(0.016);

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Non-fatal; individual materials compile lazily on first draw if needed.
      }
    }

    this.onContextLost = (e: Event) => {
      e.preventDefault();
      console.warn('[MegaSonicIntroDiorama] WebGL2 context lost — switching to 2D bespoke sprite fallback.');
      this.stopLoop();
      this.options.onFallbackTo2D?.();
    };
    this.onContextRestored = () => {
      if (!this.disposed) this.startLoop();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored, false);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.host);
    } else {
      window.addEventListener('resize', this.handleResize);
    }

    this.lastTs = performance.now();
    this.startLoop();
  }

  private buildLighting(): void {
    // Cool sky / deep cobalt ground fill
    const hemi = new THREE.HemisphereLight(0x88baff, 0x0b152a, 0.85);
    this.scene.add(hemi);

    // Warm directional key light with tight shadow frustum on GPU path
    const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.15);
    keyLight.position.set(6.5, 9.5, 7.2);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 28;
      const d = 7.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    // Warm front-left studio fill so Dr. Eggman's hull, cockpit, mustache, and face pop cleanly
    const eggFill = new THREE.DirectionalLight(0xfff1d6, 1.55);
    eggFill.position.set(-5.6, 4.4, 6.8);
    this.scene.add(eggFill);

    // Electric cyan rim light framing Metal Sonic & Chaos Zero
    const cyanRim = new THREE.DirectionalLight(0x38bdf8, 1.55);
    cyanRim.position.set(7.5, 4.2, -5.8);
    this.scene.add(cyanRim);

    // Warm amber rim light carving Dr. Eggman's cockpit & hull
    const amberRim = new THREE.DirectionalLight(0xfbbf24, 1.45);
    amberRim.position.set(-7.2, 4.6, -4.8);
    this.scene.add(amberRim);

    // Studio softbox area lights (skipped strictly on software WebGL for perf)
    if (!this.isSoftwareGl) {
      try {
        RectAreaLightUniformsLib.init();
        const topSoftbox = new THREE.RectAreaLight(0xdbeafe, 1.6, 12, 3);
        topSoftbox.position.set(0, 7.8, 2.4);
        topSoftbox.lookAt(0, 1.2, 0);
        this.scene.add(topSoftbox);

        const rearStrip = new THREE.RectAreaLight(0x22d3ee, 1.3, 14, 1.4);
        rearStrip.position.set(0, 1.4, -6.2);
        rearStrip.lookAt(0, 1.6, 0);
        this.scene.add(rearStrip);
      } catch {
        // Ignore if area light uniforms are unavailable
      }
    }
  }

  private buildHexDeck(): THREE.Group {
    const group = new THREE.Group();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy?.() ?? 4);
    const { map, roughnessMap } = createDeckTextures(maxAniso);
    this.disposedTextures.push(map, roughnessMap);

    // Extended dark horizon apron so the arena never looks boxed in a void
    const horizonGeo = new THREE.CircleGeometry(38, 48);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.MeshStandardMaterial({
      color: 0x050c1a,
      roughness: 0.92,
      metalness: 0.25,
    });
    const horizonFloor = new THREE.Mesh(horizonGeo, horizonMat);
    horizonFloor.position.y = -0.34;
    horizonFloor.receiveShadow = !this.isSoftwareGl;
    group.add(horizonFloor);
    this.disposedGeometries.push(horizonGeo);
    this.disposedMaterials.push(horizonMat);

    // Beveled hexagonal orbital steel deck
    const hexShape = new THREE.Shape();
    const radius = 5.65;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) hexShape.moveTo(x, y);
      else hexShape.lineTo(x, y);
    }
    hexShape.closePath();

    const deckGeo = new THREE.ExtrudeGeometry(hexShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    deckGeo.rotateX(Math.PI / 2);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map,
      roughnessMap,
      roughness: 0.42,
      metalness: 0.72,
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.y = -0.04;
    deckMesh.receiveShadow = !this.isSoftwareGl;
    group.add(deckMesh);
    this.disposedGeometries.push(deckGeo);
    this.disposedMaterials.push(deckMat);

    // Recessed cyan luminous accent ring (offset +0.02 Y to avoid Z-fighting)
    const trimGeo = new THREE.TorusGeometry(4.45, 0.032, 10, 64);
    trimGeo.rotateX(Math.PI / 2);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const trimRing = new THREE.Mesh(trimGeo, trimMat);
    trimRing.position.y = 0.02;
    group.add(trimRing);
    this.disposedGeometries.push(trimGeo);
    this.disposedMaterials.push(trimMat);

    // Outer amber hazard collar ring
    const outerCollarGeo = new THREE.TorusGeometry(5.15, 0.022, 8, 6);
    outerCollarGeo.rotateX(Math.PI / 2);
    const outerCollarMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.48,
      roughness: 0.35,
      metalness: 0.82,
    });
    const outerCollar = new THREE.Mesh(outerCollarGeo, outerCollarMat);
    outerCollar.position.y = 0.015;
    group.add(outerCollar);
    this.disposedGeometries.push(outerCollarGeo);
    this.disposedMaterials.push(outerCollarMat);

    // Rear low arc pylon silhouettes framing the stage horizon
    const pylonGeo = new THREE.BoxGeometry(0.32, 2.2, 0.48);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.48,
      metalness: 0.78,
    });
    this.disposedGeometries.push(pylonGeo);
    this.disposedMaterials.push(pylonMat);

    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      const angle = i * 0.42;
      pylon.position.set(Math.sin(angle) * 6.8, 0.75 + Math.abs(i) * 0.16, -Math.cos(angle) * 6.6);
      pylon.rotation.y = -angle;
      pylon.scale.y = 0.85 + (Math.abs(i) % 2) * 0.38;
      group.add(pylon);
    }

    return group;
  }

  private buildInstancedRings(): THREE.InstancedMesh {
    const count = 14;
    const ringGeo = new THREE.TorusGeometry(0.42, 0.075, 10, 24);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.38,
      metalness: 0.96,
      roughness: 0.16,
    });
    const instanced = new THREE.InstancedMesh(ringGeo, ringMat, count);
    instanced.frustumCulled = false;
    this.disposedGeometries.push(ringGeo);
    this.disposedMaterials.push(ringMat);

    for (let i = 0; i < count; i++) {
      const z = -1.6 - (i % 5) * 1.45;
      const y = 0.85 + ((i * 0.73) % 3.2);
      const x = -11 + (i / count) * 22;
      this.ringStates.push({
        x,
        y,
        z,
        speed: 3.1 + (i % 4) * 0.9,
        spin: (i * 0.7) % Math.PI,
        scale: 0.65 + (i % 3) * 0.25,
      });
    }
    return instanced;
  }

  private buildBossTrio(): void {
    const shadowTex = createRadialShadowTexture();
    this.disposedTextures.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(3.2, 3.2);
    shadowGeo.rotateX(-Math.PI / 2);
    this.disposedGeometries.push(shadowGeo);

    for (const slot of this.options.bosses) {
      let rig: ProceduralBossRig;
      try {
        rig = createProceduralFinale3DBoss(slot.bossId);
      } catch (err) {
        console.error(`[MegaSonicIntroDiorama] Failed to build rig "${slot.bossId}":`, err);
        continue;
      }

      if (!slot.isUnlocked) {
        applyLockedSilhouetteTint(rig, slot.accentHex);
      } else if (slot.bossId === 'sg_boss_eggman') {
        // Clarify Eggman's translucent forward canopy slightly so his face, goggles, and mustache read cleanly
        rig.root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const m = mesh.material as THREE.MeshPhysicalMaterial;
          if (m && m.transparent && m.opacity > 0.25 && m.opacity < 0.65) {
            m.opacity = 0.16;
            m.emissiveIntensity = 0.06;
            const matIdx = rig.flashMaterials.indexOf(m);
            if (matIdx >= 0 && rig.baseEmissive[matIdx]) {
              rig.baseEmissive[matIdx] = {
                color: rig.baseEmissive[matIdx].color,
                intensity: 0.06,
              };
            }
          }
        });
      }

      rig.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = !this.isSoftwareGl;
          mesh.receiveShadow = false;
        }
      });

      const anchor = new THREE.Group();
      const targetHeight =
        slot.role === 'center_back' ? 3.45 : slot.role === 'left_rear' ? 3.15 : 3.05;
      const baseScale = targetHeight / Math.max(0.5, rig.naturalHeight);

      const baseX =
        slot.role === 'left_rear' ? -2.45 : slot.role === 'right_front' ? 2.45 : 0.0;
      const baseY =
        slot.role === 'left_rear' ? 0.32 : slot.role === 'right_front' ? 0.25 : 0.05;
      const baseZ =
        slot.role === 'left_rear' ? -0.35 : slot.role === 'right_front' ? 0.2 : -1.25;
      const startY =
        slot.role === 'left_rear' ? baseY + 0.35 : slot.role === 'right_front' ? baseY + 0.25 : baseY - 0.12;
      const startZ =
        slot.role === 'left_rear' ? baseZ - 0.5 : slot.role === 'right_front' ? baseZ - 0.65 : baseZ - 0.5;
      const facing: 1 | -1 = slot.role === 'right_front' ? -1 : 1;

      rig.root.scale.setScalar(baseScale);
      anchor.add(rig.root);
      anchor.position.set(
        baseX,
        this.options.reducedMotion ? baseY : startY,
        this.options.reducedMotion ? baseZ : startZ,
      );
      this.scene.add(anchor);

      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: slot.isUnlocked ? 0.55 : 0.65,
      });
      this.disposedMaterials.push(shadowMat);
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(baseX, 0.025, baseZ);
      this.scene.add(shadowMesh);

      this.actors.push({
        slot,
        rig,
        anchor,
        shadowMesh,
        baseX,
        baseY,
        baseZ,
        baseScale,
        startY,
        startZ,
        facing,
      });
    }
  }

  private updateRings(dt: number, speedMult: number): void {
    if (!this.ringInstanced) return;
    const motion = this.options.reducedMotion ? 0.25 : 1.0;
    for (let i = 0; i < this.ringStates.length; i++) {
      const r = this.ringStates[i]!;
      r.x += r.speed * speedMult * motion * dt;
      if (r.x > 11.5) r.x = -11.5;
      r.spin += dt * 2.1 * motion;
      _ringDummy.position.set(r.x, r.y + Math.sin(this.elapsed * 1.4 + i) * 0.14 * motion, r.z);
      _ringDummy.rotation.set(0.18, r.spin, 0);
      _ringDummy.scale.setScalar(r.scale);
      _ringDummy.updateMatrix();
      this.ringInstanced.setMatrixAt(i, _ringDummy.matrix);
    }
    this.ringInstanced.instanceMatrix.needsUpdate = true;
  }

  public setElapsed(seconds: number): void {
    this.elapsed = Math.max(0, seconds);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.lastTs = performance.now();
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(320, this.host.clientWidth || window.innerWidth);
    const height = Math.max(200, this.host.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private stopLoop(): void {
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;

      if (!this.paused) {
        this.elapsed += rawDt;
        this.stepScene(rawDt);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private stepScene(dt: number): void {
    const t = this.elapsed;
    const dur = Math.max(2.0, this.options.durationSec);
    const norm = Math.min(1, t / dur);
    const reduced = this.options.reducedMotion;

    // 0.0 - 1.2s scaled: Deck slides in smoothly
    const deckTargetZ = norm < 0.16 && !reduced ? THREE.MathUtils.lerp(2.6, 0, norm / 0.16) : 0;
    this.deckGroup.position.z = THREE.MathUtils.damp(this.deckGroup.position.z, deckTargetZ, 6.5, dt);

    // Sweeping golden rings in parallax
    this.updateRings(dt, norm < 0.25 ? 1.5 : 0.85);

    // Trio spring-damped entrance & pose choreography
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]!;
      // Quick staggered entrance so all three bosses settle unmistakably right as the shutter clears.
      const enterStart = i === 0 ? 0.0 : i === 1 ? 0.04 : 0.08;
      const entered = norm >= enterStart || reduced;
      const targetY = entered ? a.baseY + (reduced ? 0 : Math.sin(t * 1.9 + i * 1.7) * 0.1) : a.startY;
      const targetZ = entered ? a.baseZ : a.startZ;
      const dampK = reduced ? 12 : 6.2;

      a.anchor.position.y = THREE.MathUtils.damp(a.anchor.position.y, targetY, dampK, dt);
      a.anchor.position.z = THREE.MathUtils.damp(a.anchor.position.z, targetZ, dampK, dt);

      // Cycle native windup -> idle pose for kinetic showcase feel
      const clip: Finale3DClipName =
        !reduced && norm >= enterStart + 0.05 && norm < enterStart + 0.28
          ? 'windup'
          : norm >= 0.72 && !reduced && a.slot.role === 'right_front'
            ? 'attack'
            : 'idle';

      const hpRatio = a.slot.isUnlocked && !reduced && norm > 0.56 ? 0.4 : 1.0;
      a.rig.updatePose(dt, t + i * 0.4, clip, a.facing, false, hpRatio);

      // Contact shadow tracks boss hover height subtly
      const hoverDelta = Math.max(0, a.anchor.position.y - a.baseY);
      const sScale = Math.max(0.55, 1.0 - hoverDelta * 0.14);
      a.shadowMesh.scale.setScalar(sScale);
      a.shadowMesh.position.z = a.anchor.position.z;
    }

    // Subtle hero camera orbital arc + FOV widen during hero accent beat
    const orbitAmp = reduced ? 0.0 : 1.0;
    const camX = Math.sin(norm * Math.PI * 1.1 - 0.55) * 1.05 * orbitAmp;
    const camY = THREE.MathUtils.lerp(2.15, 1.82, Math.min(1, norm * 1.2)) + Math.sin(t * 0.7) * 0.06 * orbitAmp;
    const camZ = norm > 0.5 ? THREE.MathUtils.lerp(10.05, 9.25, Math.min(1, (norm - 0.5) * 2.0)) : 10.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 3.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 3.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 3.2, dt);

    const targetFov = reduced ? 40 : norm > 0.45 && norm < 0.85 ? 42 : 39.5;
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 2.8, dt);
      this.camera.updateProjectionMatrix();
    }

    _lookAtTmp.set(0, 1.32 + Math.sin(t * 0.5) * 0.04 * orbitAmp, -0.35);
    this.camera.lookAt(_lookAtTmp);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', this.handleResize);
    }

    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    for (const actor of this.actors) {
      actor.rig.dispose();
    }
    this.actors = [];

    for (const geo of this.disposedGeometries) geo.dispose();
    for (const mat of this.disposedMaterials) mat.dispose();
    for (const tex of this.disposedTextures) tex.dispose();
    this.disposedGeometries = [];
    this.disposedMaterials = [];
    this.disposedTextures = [];

    if (this.envTex) {
      this.envTex.dispose();
      this.envTex = null;
    }
    this.scene.environment = null;

    try {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
    } catch {
      // Ignore context teardown warnings
    }

    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }
  }
}
