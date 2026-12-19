import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  getFinale3DBossSpec,
  mapActionToFinaleClip,
  type Finale3DBossId,
  type Finale3DClipName,
} from './finale3DBossManifest';
import {
  createProceduralFinale3DBoss,
  disposeObject3DTree,
  type ProceduralBossRig,
} from './finale3DBossModels';

export interface Finale3DBossFrameState {
  bossId: Finale3DBossId;
  screenX: number;
  screenY: number;
  worldScale: number;
  facing: 1 | -1;
  action: string;
  isWindingUp: boolean;
  isHitstun: boolean;
  isStaggered: boolean;
  hitFlash: boolean;
  hpRatio: number;
  viewportWidth: number;
  viewportHeight: number;
}

interface ActiveGlbRig {
  id: Finale3DBossId;
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  actions: Partial<Record<Finale3DClipName, THREE.AnimationAction>>;
  currentClip: Finale3DClipName | null;
  naturalHeight: number;
}

const CAMERA_FOV_DEG = 26;
const CAMERA_HALF_FOV_TAN = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG * 0.5));

function detectSoftwareWebGL(): boolean {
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

/**
 * Lazy-loaded, transparent Three.js WebGL overlay dedicated exclusively to the
 * 3 colossal finale encounters. Mounted on demand over the PixiJS arena and
 * disposed immediately on exit so WebGL contexts and bundle weight stay lean.
 */
export class Finale3DBossLayer {
  private readonly host: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly envTexture: THREE.Texture | null;
  private readonly gltfLoader = new GLTFLoader();
  private readonly isSoftwareGl: boolean;

  private activeBossId: Finale3DBossId | null = null;
  private proceduralRig: ProceduralBossRig | null = null;
  private glbRig: ActiveGlbRig | null = null;
  private glbProbeDone = new Set<Finale3DBossId>();
  private width = 1;
  private height = 1;
  private elapsed = 0;
  private lastDrawMs = 0;
  private contextLost = false;
  private disposed = false;
  private readonly onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };
  private readonly onContextRestored = (): void => {
    this.contextLost = false;
  };

  constructor(host: HTMLElement) {
    this.host = host;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = false;

    const canvas = this.renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '2';
    canvas.dataset.finale3d = 'true';
    canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);
    this.host.appendChild(canvas);

    this.scene = new THREE.Scene();

    // Procedural RoomEnvironment gives metallic/clearcoat materials crisp reflections
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = envTex;
      pmrem.dispose();
    } catch {
      envTex = null;
    }
    this.envTexture = envTex;

    const w = Math.max(1, host.clientWidth || window.innerWidth || 1280);
    const h = Math.max(1, host.clientHeight || window.innerHeight || 720);
    this.width = w;
    this.height = h;
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, w / h, 20, 12000);
    this.syncCameraToViewport(w, h);

    // 3-point warm/cool studio lighting rig tuned for translucent compositing
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff7ed, 1.9);
    this.keyLight.position.set(280, 420, 520);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xc084fc, 1.45);
    this.rimLight.position.set(-340, 260, -280);
    this.scene.add(this.rimLight);
  }

  private syncCameraToViewport(w: number, h: number): void {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    if (safeW !== this.width || safeH !== this.height) {
      this.width = safeW;
      this.height = safeH;
      this.renderer.setSize(safeW, safeH, false);
    }
    // Distance places the z=0 plane at exact 1:1 CSS pixel alignment while keeping 3D parallax
    const dist = (safeH * 0.5) / CAMERA_HALF_FOV_TAN;
    this.camera.aspect = safeW / safeH;
    this.camera.position.set(0, 0, dist);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
  }

  public getActiveBossId(): Finale3DBossId | null {
    return this.activeBossId;
  }

  public ensureBoss(id: Finale3DBossId): void {
    if (this.disposed) return;
    if (this.activeBossId === id && (this.proceduralRig || this.glbRig)) return;

    this.clearCurrentBoss();
    this.activeBossId = id;

    const spec = getFinale3DBossSpec(id);
    this.keyLight.color.setHex(spec.keyColorHex);
    this.rimLight.color.setHex(spec.rimColorHex);

    // Mount rich procedural 3D rig immediately so there is zero load gap or 404 console spam
    const proc = createProceduralFinale3DBoss(id);
    this.proceduralRig = proc;
    this.scene.add(proc.root);

    // Silently check if an artist-authored `.glb` upgrade is dropped under public/assets/models/
    if (!this.glbProbeDone.has(id)) {
      this.glbProbeDone.add(id);
      void this.tryUpgradeToGlb(id, spec.modelPath);
    }
  }

  private async tryUpgradeToGlb(id: Finale3DBossId, modelPath: string): Promise<void> {
    try {
      const probe = await fetch(modelPath, { method: 'HEAD' });
      if (!probe.ok || this.disposed || this.activeBossId !== id) return;

      const gltf = await this.gltfLoader.loadAsync(modelPath);
      if (this.disposed || this.activeBossId !== id) {
        disposeObject3DTree(gltf.scene);
        return;
      }

      const wrapper = new THREE.Group();
      wrapper.name = `GLB_${id}`;
      const model = gltf.scene;

      // Normalize bottom-center pivot to (0, 0, 0) per docs/GLB-3D-MODEL-SPEC.md
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      model.position.set(-center.x, -box.min.y, -center.z);
      wrapper.add(model);

      let mixer: THREE.AnimationMixer | null = null;
      const actions: Partial<Record<Finale3DClipName, THREE.AnimationAction>> = {};
      if (gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        for (const clip of gltf.animations) {
          const key = clip.name.trim().toLowerCase() as Finale3DClipName;
          actions[key] = mixer.clipAction(clip);
        }
      }

      // Swap procedural fallback out cleanly once the `.glb` is ready
      if (this.proceduralRig) {
        this.scene.remove(this.proceduralRig.root);
        this.proceduralRig.dispose();
        this.proceduralRig = null;
      }

      this.glbRig = {
        id,
        root: wrapper,
        mixer,
        actions,
        currentClip: null,
        naturalHeight: Math.max(0.01, size.y),
      };
      this.scene.add(wrapper);
    } catch {
      // Quietly remain on procedural 3D boss rig if `.glb` is absent or invalid
    }
  }

  public clearCurrentBoss(): void {
    if (this.proceduralRig) {
      this.scene.remove(this.proceduralRig.root);
      this.proceduralRig.dispose();
      this.proceduralRig = null;
    }
    if (this.glbRig) {
      this.glbRig.mixer?.stopAllAction();
      this.scene.remove(this.glbRig.root);
      disposeObject3DTree(this.glbRig.root);
      this.glbRig = null;
    }
    this.activeBossId = null;
  }

  public syncAndRender(dt: number, state: Finale3DBossFrameState): void {
    if (this.disposed || this.contextLost) return;

    // Pace CPU-software WebGL so headless/VDI machines never starve the main loop
    const nowMs = performance.now();
    if (this.isSoftwareGl && nowMs - this.lastDrawMs < 64) {
      return;
    }
    this.lastDrawMs = nowMs;

    this.ensureBoss(state.bossId);
    this.syncCameraToViewport(state.viewportWidth, state.viewportHeight);

    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.elapsed += safeDt;

    const spec = getFinale3DBossSpec(state.bossId);
    const clip = mapActionToFinaleClip(state.action, {
      isWindingUp: state.isWindingUp,
      isHitstun: state.isHitstun,
      isStaggered: state.isStaggered,
    });

    const targetHeightPx = spec.baseWorldHeight * Math.max(0.4, state.worldScale);
    // Convert top-left screen pixels into z=0 Three.js centered coordinates (+Y up)
    const worldX = state.screenX - this.width * 0.5;
    const worldY = this.height * 0.5 - state.screenY + spec.yOffsetUnits * state.worldScale;

    if (this.glbRig) {
      const rig = this.glbRig;
      const s = targetHeightPx / rig.naturalHeight;
      rig.root.position.set(worldX, worldY, 0);
      rig.root.scale.setScalar(s);
      rig.root.rotation.y = THREE.MathUtils.damp(
        rig.root.rotation.y,
        state.facing === 1 ? 0.3 : -0.3,
        8,
        safeDt,
      );
      if (rig.mixer) {
        if (rig.currentClip !== clip) {
          const nextAction = rig.actions[clip] ?? rig.actions.idle;
          if (nextAction) {
            if (rig.currentClip && rig.actions[rig.currentClip]) {
              rig.actions[rig.currentClip]!.fadeOut(0.14);
            }
            nextAction.reset().fadeIn(0.14).play();
            rig.currentClip = clip;
          }
        }
        rig.mixer.update(safeDt);
      }
    } else if (this.proceduralRig) {
      const rig = this.proceduralRig;
      const s = targetHeightPx / rig.naturalHeight;
      rig.root.position.set(worldX, worldY, 0);
      rig.root.scale.setScalar(s);
      rig.updatePose(
        safeDt,
        this.elapsed,
        clip,
        state.facing,
        state.hitFlash,
        state.hpRatio,
      );
    }

    // Dynamic Phase II enrage lighting intensification
    const rage = state.hpRatio < 0.5 ? (0.5 - state.hpRatio) * 2 : 0;
    const pulse = rage > 0 ? Math.sin(this.elapsed * 5.2) * 0.16 * rage : 0;
    this.keyLight.intensity = 1.9 + rage * 0.42 + pulse;
    this.rimLight.intensity = 1.45 + rage * 0.95 + pulse * 1.4;

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearCurrentBoss();
    if (this.envTexture) {
      this.envTexture.dispose();
    }
    this.scene.environment = null;
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored, false);
    this.renderer.dispose();
    try {
      const gl = this.renderer.getContext();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore context-loss cleanup failures on torn-down windows
    }
    this.renderer.domElement.remove();
  }
}
