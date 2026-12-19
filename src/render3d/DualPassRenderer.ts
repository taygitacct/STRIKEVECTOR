/**
 * Shared-context dual-pass WebGL2 renderer (`src/render3d/DualPassRenderer.ts`):
 * - **Pass 1:** Three.js 3D diorama world (`ACESFilmicToneMapping`, `SRGBColorSpace`,
 *   procedural `RoomEnvironment` PMREM reflections, warm/cool lighting rig + fog).
 * - **Pass 2:** PixiJS v8 crisp pixel HUD/overlay sharing the exact same WebGL2
 *   context with `clear: false`, `roundPixels: true`, and `scaleMode = 'nearest'`.
 *
 * Enforces Verified Gotcha #3:
 * - Calls `threeRenderer.resetState()` before Pass 1.
 * - Calls `pixiRenderer.resetState()` before Pass 2.
 *
 * Detects software WebGL (SwiftShader/llvmpipe/WARP) to reduce only GPU cost
 * (pixel ratio, antialiasing, shadow maps, and `afterDraw` pacing) while keeping
 * identical scene content.
 */

import { Container, Graphics, Text, TextureStyle, WebGLRenderer as PixiWebGLRenderer } from 'pixi.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CANONICAL_CAMERA_PRESETS, type CameraPreset, type CameraPresetId } from '../sim/contracts';

export function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface DualPassHudInfo {
  mapTitle: string;
  subtitle: string;
  cameraLabel: string;
  fps: number;
  chunks: number;
}

export class DualPassRenderer {
  public readonly host: HTMLElement;
  public readonly canvas: HTMLCanvasElement;
  public readonly threeRenderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly isSoftwareGl: boolean;

  private pixiRenderer: PixiWebGLRenderer | null = null;
  private readonly hudStage = new Container();
  private readonly hudBg = new Graphics();
  private readonly hudTitleText: Text;
  private readonly hudSubText: Text;
  private readonly hudStatsText: Text;
  private readonly envTexture: THREE.Texture | null;
  private activePreset: CameraPreset = CANONICAL_CAMERA_PRESETS.explore_town;
  private width = 1;
  private height = 1;
  private disposed = false;
  private camPivotX = 0;
  private camPivotY = 0;
  private camPivotZ = 0;
  private lastHudKey = '';
  private contextLost = false;
  private readonly onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };
  private readonly onContextRestored = () => {
    this.contextLost = false;
  };

  constructor(host: HTMLElement) {
    this.host = host;
    this.isSoftwareGl = detectSoftwareWebGL();
    TextureStyle.defaultOptions.scaleMode = 'nearest';

    this.width = Math.max(1, host.clientWidth || 960);
    this.height = Math.max(1, host.clientHeight || 540);

    // Create ONE shared WebGL2 canvas owned by Three.js Pass 1
    this.threeRenderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: true,
    });
    this.threeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    this.threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.threeRenderer.toneMappingExposure = 1.08;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.threeRenderer.setPixelRatio(dpr);
    this.threeRenderer.setSize(this.width, this.height, false);
    this.threeRenderer.shadowMap.enabled = !this.isSoftwareGl;
    this.threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.canvas = this.threeRenderer.domElement;
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);
    host.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bc1e6);
    this.scene.fog = new THREE.FogExp2(0xb7d0e8, 0.018);

    // Procedural RoomEnvironment reflections for metallic lamp posts & roofs
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(this.threeRenderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = envTex;
      pmrem.dispose();
    } catch {
      envTex = null;
    }
    this.envTexture = envTex;

    this.camera = new THREE.PerspectiveCamera(
      this.activePreset.fovDeg,
      this.width / this.height,
      0.2,
      160,
    );

    // Balanced warm/cool 3-point outdoor diorama lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9fd0ff, 0x4b5c46, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(16, 26, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    const sBound = 18;
    this.sunLight.shadow.camera.left = -sBound;
    this.sunLight.shadow.camera.right = sBound;
    this.sunLight.shadow.camera.top = sBound;
    this.sunLight.shadow.camera.bottom = -sBound;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Crisp PixiJS v8 Pass 2 HUD objects (integer-snapped typography)
    this.hudTitleText = new Text({
      text: 'HD-2D Diorama',
      style: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', fill: 0xfef08a },
    });
    this.hudTitleText.position.set(22, 18);

    this.hudSubText = new Text({
      text: 'Dual-Pass WebGL2 (Three.js + PixiJS v8)',
      style: { fontFamily: 'monospace', fontSize: 11, fill: 0xcbd5e1 },
    });
    this.hudSubText.position.set(22, 36);

    this.hudStatsText = new Text({
      text: '',
      style: { fontFamily: 'monospace', fontSize: 11, fill: 0x7dd3fc },
    });

    this.hudStage.addChild(this.hudBg, this.hudTitleText, this.hudSubText, this.hudStatsText);
    this.layoutHud();
  }

  /**
   * Async initializer binding PixiJS v8 onto the exact same WebGL2 context
   * owned by Three.js so both passes share one `<canvas>` with zero extra contexts.
   */
  public async initPixiPass(): Promise<void> {
    if (this.disposed || this.pixiRenderer) return;
    const gl = this.threeRenderer.getContext() as WebGL2RenderingContext;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const pixi = new PixiWebGLRenderer();
    await pixi.init({
      canvas: this.canvas,
      context: gl,
      width: this.width,
      height: this.height,
      resolution: dpr,
      autoDensity: false,
      roundPixels: true,
      backgroundAlpha: 0,
      antialias: false,
      clearBeforeRender: false,
    } as Parameters<PixiWebGLRenderer['init']>[0]);

    if (this.disposed) {
      pixi.destroy();
      return;
    }
    this.pixiRenderer = pixi;
    this.layoutHud();
  }

  public setCameraPreset(presetId: CameraPresetId): void {
    this.activePreset = CANONICAL_CAMERA_PRESETS[presetId];
    this.camera.fov = this.activePreset.fovDeg;
    this.camera.updateProjectionMatrix();
  }

  public snapCameraTarget(x: number, y: number, z: number): void {
    this.camPivotX = x;
    this.camPivotY = y;
    this.camPivotZ = z;
    this.applyCameraTransform();
  }

  public updateCamera(targetX: number, targetY: number, targetZ: number, dt: number): void {
    const k = this.activePreset.springStiffness;
    this.camPivotX = THREE.MathUtils.damp(this.camPivotX, targetX, k, dt);
    this.camPivotY = THREE.MathUtils.damp(this.camPivotY, targetY, k, dt);
    this.camPivotZ = THREE.MathUtils.damp(this.camPivotZ, targetZ, k, dt);
    this.applyCameraTransform();
  }

  private applyCameraTransform(): void {
    const p = this.activePreset;
    const pitch = THREE.MathUtils.degToRad(p.pitchDeg);
    const yaw = THREE.MathUtils.degToRad(p.yawDeg);
    const horiz = Math.cos(pitch) * p.distance;
    const lx = this.camPivotX + p.lookOffset[0];
    const ly = this.camPivotY + p.lookOffset[1];
    const lz = this.camPivotZ + p.lookOffset[2];
    this.camera.position.set(
      lx + Math.sin(yaw) * horiz,
      ly + Math.sin(pitch) * p.distance,
      lz + Math.cos(yaw) * horiz,
    );
    this.camera.lookAt(lx, ly, lz);

    // Anchor shadow frustum near player snapped to 0.5-unit texel grid to reduce shimmer
    const sx = Math.round(lx * 2) * 0.5;
    const sz = Math.round(lz * 2) * 0.5;
    this.sunLight.target.position.set(sx, 0, sz);
    this.sunLight.position.set(sx + 14, 24, sz + 16);
  }

  public updateHud(info: DualPassHudInfo): void {
    const key = `${info.mapTitle}|${info.subtitle}|${info.cameraLabel}|${Math.round(info.fps)}|${info.chunks}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.hudTitleText.text = info.mapTitle;
    this.hudSubText.text = info.subtitle;
    this.hudStatsText.text = `${info.cameraLabel} · ${info.chunks} chunks · ${Math.round(info.fps)} FPS`;
    this.layoutHud();
  }

  private layoutHud(): void {
    this.hudBg.clear();
    // Top-left minimal spec card (solid rgba, zero backdrop-filter per Three.js skill)
    const leftW = Math.max(210, Math.round(Math.max(this.hudTitleText.width, this.hudSubText.width)) + 26);
    this.hudBg.roundRect(12, 10, leftW, 48, 8).fill({ color: 0x090f1d, alpha: 0.78 });
    this.hudBg.roundRect(12, 10, leftW, 48, 8).stroke({ color: 0x38bdf8, alpha: 0.45, width: 1 });

    // Top-right static stats badge (no pulsating dots!)
    if (this.hudStatsText.text) {
      const rightW = Math.round(this.hudStatsText.width) + 22;
      const rx = Math.max(12, this.width - rightW - 12);
      this.hudBg.roundRect(rx, 10, rightW, 28, 8).fill({ color: 0x090f1d, alpha: 0.78 });
      this.hudBg.roundRect(rx, 10, rightW, 28, 8).stroke({ color: 0x334155, alpha: 0.8, width: 1 });
      this.hudStatsText.position.set(rx + 11, 17);
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.threeRenderer.setPixelRatio(dpr);
    this.threeRenderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.pixiRenderer) {
      this.pixiRenderer.resize(w, h, dpr);
    }
    this.layoutHud();
  }

  public renderFrame(): void {
    if (this.disposed || this.contextLost) return;

    // Pass 1: Three.js 3D diorama world
    this.threeRenderer.resetState();
    this.threeRenderer.render(this.scene, this.camera);

    // Pass 2: PixiJS v8 crisp pixel HUD overlay (clear: false preserves Pass 1)
    if (this.pixiRenderer) {
      this.pixiRenderer.resetState();
      this.pixiRenderer.render({ container: this.hudStage, clear: false });
    }
  }

  /**
   * Software-WebGL-friendly frame scheduler (`afterDraw` waits for GPU fence
   * completion before pausing 80 ms so CPU software rendering never starves UI).
   */
  public scheduleNextFrame(
    cb: () => void,
    setTimeoutRef: (id: number) => void,
    setRafRef: (id: number) => void,
  ): void {
    if (this.disposed) return;
    if (!this.isSoftwareGl) {
      setRafRef(window.requestAnimationFrame(cb));
      return;
    }
    const gl = this.threeRenderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        setTimeoutRef(window.setTimeout(poll, 5));
      } else {
        if (sync) gl.deleteSync(sync);
        setTimeoutRef(window.setTimeout(cb, 80));
      }
    };
    setTimeoutRef(window.setTimeout(poll, 5));
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    if (this.pixiRenderer) {
      this.pixiRenderer.destroy();
      this.pixiRenderer = null;
    }
    this.hudStage.destroy({ children: true });
    if (this.envTexture) {
      this.envTexture.dispose();
    }
    this.threeRenderer.dispose();
    if (this.canvas.parentElement === this.host) {
      this.host.removeChild(this.canvas);
    }
  }
}
