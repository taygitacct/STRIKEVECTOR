/**
 * Shared-context dual-pass WebGL2 renderer (`src/render3d/DualPassRenderer.ts`):
 * - **Pass 1:** Three.js 3D diorama world (`ACESFilmicToneMapping`, `SRGBColorSpace`,
 *   procedural `RoomEnvironment` PMREM reflections, data-driven linear-space TOD +
 *   biome/storm lighting rig, pooled practical lantern `PointLight`s, and tiered
 *   `Hd2dPostProcessing` with selective HDR bloom, tilt-shift DoF, LUTs & vignette).
 * - **Pass 2:** PixiJS v8 crisp pixel HUD/overlay sharing the exact same WebGL2
 *   context with `clear: false`, `roundPixels: true`, and `scaleMode = 'nearest'`.
 *
 * Enforces Verified Gotchas #3 & #5:
 * - Calls `threeRenderer.resetState()` before Pass 1.
 * - Calls `pixiRenderer.resetState()` before Pass 2.
 * - Interpolates ALL Time-of-Day / biome / storm RGB colors in **linear space**.
 * - Updates sun shadow camera angle only when delta `>= 0.5°` (Guide 08 §3).
 */

import { Container, Graphics, Text, TextureStyle, WebGLRenderer as PixiWebGLRenderer } from 'pixi.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import lightingPresetsRaw from '../data/lighting-presets.json';
import cameraPresetsRaw from '../data/camera-presets.json';
import {
  type AccessibilityLutId,
  type CameraPreset,
  type CameraPresetId,
} from '../sim/contracts';
import {
  CameraChoreographyRig,
  type CameraArenaBounds,
  type CameraRigOutput,
  type HitstopWeight,
} from '../sim/cameraRig';
import {
  TOD_BAND_CENTERS_HOURS,
  getHd2dPostFxTierBudget,
  resolveLightingForClock,
  shouldUpdateShadowDirection,
  type Hd2dPostFxTierId,
  type LightingPresetLibrary,
  type ResolvedLightingState,
} from '../sim/lightingMath';
import type { TodOverrideId } from '../rendering/renderEdition';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  getFinale3DBossSpec,
  type Finale3DBossId,
  type Finale3DClipName,
} from '../rendering/finale3DBossManifest';
import {
  createProceduralFinale3DBoss,
  type ProceduralBossRig,
} from '../rendering/finale3DBossModels';
import { renderLetterboxBars } from '../hud2d/pixelHudPrimitives';
import { Hd2dPostProcessing } from './Hd2dPostProcessing';

const LIGHTING_LIBRARY = lightingPresetsRaw as unknown as LightingPresetLibrary;
const CAMERA_PRESETS = (cameraPresetsRaw as unknown as { presets: Record<CameraPresetId, CameraPreset> }).presets;

const MAX_LANTERN_POOL = 8;
const _tmpSky = new THREE.Color();
const _tmpGround = new THREE.Color();
const _tmpSun = new THREE.Color();
const _tmpFog = new THREE.Color();
const _tmpLantern = new THREE.Color();
const _tmpBg = new THREE.Color();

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
  statusTag?: string;
  fps: number;
  chunks: number;
}

export interface DualPassLightingStatus {
  band: string;
  windMultiplier: number;
  practicalMultiplier: number;
  lanternColorHex: string;
  minSpriteAmbient: number;
  tierLabel: string;
}

export class DualPassRenderer {
  public readonly host: HTMLElement;
  public readonly canvas: HTMLCanvasElement;
  public readonly threeRenderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly playerRimLight: THREE.PointLight;
  public readonly isSoftwareGl: boolean;

  private readonly postFx: Hd2dPostProcessing;
  private readonly lanternPool: THREE.PointLight[] = [];
  private lanternCoords: Array<[number, number, number]> = [];
  private pixiRenderer: PixiWebGLRenderer | null = null;
  private readonly hudStage = new Container();
  private readonly letterboxGraphics = new Graphics();
  private readonly hudBg = new Graphics();
  private readonly hudTitleText: Text;
  private readonly hudSubText: Text;
  private readonly hudStatsText: Text;
  private readonly envTexture: THREE.Texture | null;

  private activePreset: CameraPreset = CAMERA_PRESETS.explore_town;
  private readonly cameraRig = new CameraChoreographyRig(CAMERA_PRESETS.explore_town);
  private currentRigDofBlurScale = CAMERA_PRESETS.explore_town.dofEnabled ? CAMERA_PRESETS.explore_town.dofBlurScale : 0;
  private lastLetterboxRatio = -1;
  private tier: Hd2dPostFxTierId = 'balanced';
  private reducedFlashing = false;
  private todOverride: TodOverrideId = 'auto';
  private biomeId = 'default';
  private stormActive = false;
  private lutId: AccessibilityLutId = 'standard_hd2d';
  private activeClockHour = 13.5;

  private appliedSunElev = -999;
  private appliedSunAzim = -999;
  private currentWindMultiplier = 1.0;
  private currentPracticalMultiplier = 0.0;
  private currentLanternHex = '#ff9e42';
  private currentMinSpriteAmbient = 0.44;
  private currentExposure = 0.92;
  private currentFogColor = new THREE.Color('#bfd6ea');
  private currentFogDensity = 0.012;
  private currentSunColor = new THREE.Color('#fff6e5');
  private currentSunIntensity = 1.45;
  private currentHemiSky = new THREE.Color('#99c9ff');
  private currentHemiGround = new THREE.Color('#55624a');
  private currentHemiIntensity = 0.62;
  private currentVignetteStrength = 0.24;
  private currentBloomIntensity = 0.16;
  private currentBloomThreshold = 1.3;
  private currentContrast = 1.04;
  private currentSaturation = 1.06;
  private currentShadowTint = '#1d2740';
  private currentHighlightTint = '#fff0d6';
  private currentBand = 'day';
  private currentShadowSize = 1024;
  private activeLampReorderTimer = 0;

  private width = 1;
  private height = 1;
  private disposed = false;
  private camPivotX = 0;
  private camPivotY = 0;
  private camPivotZ = 0;
  private lastHudKey = '';
  private contextLost = false;

  // Single-context optional flagship 3D battle boss mount (14 bosses, zero 2nd canvas)
  private readonly battleBossGroup = new THREE.Group();
  private readonly gltfLoader = new GLTFLoader();
  private readonly bossGlbProbed = new Set<Finale3DBossId>();
  private activeBossId: Finale3DBossId | null = null;
  private activeProceduralBoss: ProceduralBossRig | null = null;
  private activeGlbBoss: { root: THREE.Group; mixer: THREE.AnimationMixer | null; naturalHeight: number } | null = null;
  private bossPrevHpRatio = 1;
  private bossEnrageTimer = 0;
  private readonly bossEnrageRing: THREE.Mesh;
  private readonly bossEnrageRingMat: THREE.MeshBasicMaterial;
  private readonly bossEnragePillar: THREE.Mesh;
  private readonly bossEnragePillarMat: THREE.MeshBasicMaterial;
  private readonly onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };
  private readonly onContextRestored = () => {
    this.contextLost = false;
  };

  constructor(
    host: HTMLElement,
    options?: {
      tier?: Hd2dPostFxTierId;
      reducedFlashing?: boolean;
      todOverride?: TodOverrideId;
      lutId?: AccessibilityLutId;
    },
  ) {
    this.host = host;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.tier = options?.tier ?? 'balanced';
    this.reducedFlashing = Boolean(options?.reducedFlashing);
    this.todOverride = options?.todOverride ?? 'auto';
    this.lutId = options?.lutId ?? 'standard_hd2d';
    TextureStyle.defaultOptions.scaleMode = 'nearest';

    this.width = Math.max(1, host.clientWidth || 960);
    this.height = Math.max(1, host.clientHeight || 540);

    const budget = getHd2dPostFxTierBudget(this.tier, this.isSoftwareGl, this.reducedFlashing);

    // Create ONE shared WebGL2 canvas owned by Three.js Pass 1
    this.threeRenderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: true,
    });
    this.threeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    this.threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.threeRenderer.toneMappingExposure = this.currentExposure;
    const dpr = Math.min(window.devicePixelRatio || 1, budget.pixelRatioCap);
    this.threeRenderer.setPixelRatio(dpr);
    this.threeRenderer.setSize(this.width, this.height, false);
    this.threeRenderer.shadowMap.enabled = !this.isSoftwareGl && budget.shadowMapSize > 0;
    this.threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.canvas = this.threeRenderer.domElement;
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);
    host.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#bfd6ea');
    this.scene.fog = new THREE.FogExp2('#bfd6ea', 0.014);

    // Subtle procedural RoomEnvironment reflections for metallic lamp posts & water
    // (kept well below 1.0 so bright studio softboxes never wash out matte walls/paths/sprites)
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(this.threeRenderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = envTex;
      this.scene.environmentIntensity = 0.2;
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

    // Balanced warm/cool outdoor diorama lighting rig driven by lighting-presets.json
    this.hemiLight = new THREE.HemisphereLight('#99c9ff', '#55624a', 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff6e5', 2.0);
    this.sunLight.position.set(16, 26, 18);
    this.sunLight.castShadow = !this.isSoftwareGl && budget.shadowMapSize > 0;
    this.currentShadowSize = budget.shadowMapSize || 1024;
    this.sunLight.shadow.mapSize.set(this.currentShadowSize, this.currentShadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    const sBound = 18;
    this.sunLight.shadow.camera.left = -sBound;
    this.sunLight.shadow.camera.right = sBound;
    this.sunLight.shadow.camera.top = sBound;
    this.sunLight.shadow.camera.bottom = -sBound;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle player readability rim/fill light (never lets night swallow the hero)
    this.playerRimLight = new THREE.PointLight('#dceaff', 0.25, 6.5, 1.8);
    this.playerRimLight.castShadow = false;
    this.scene.add(this.playerRimLight);

    // Pooled practical streetlamp point lights (Guide 08 §5 budget: <= 2 shadow, <= 6-8 total)
    for (let i = 0; i < MAX_LANTERN_POOL; i += 1) {
      const pl = new THREE.PointLight('#ff9e42', 0, 9.5, 1.7);
      pl.visible = false;
      pl.castShadow = false;
      this.scene.add(pl);
      this.lanternPool.push(pl);
    }

    // Pre-allocated single-context flagship 3D battle boss anchor & Phase II enrage VFX
    this.battleBossGroup.name = 'hd2d_battle_boss_mount';
    this.battleBossGroup.visible = false;
    const ringGeo = new THREE.RingGeometry(0.65, 1.05, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.bossEnrageRingMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    this.bossEnrageRing = new THREE.Mesh(ringGeo, this.bossEnrageRingMat);
    this.bossEnrageRing.position.y = 0.08;
    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.72, 6.2, 16, 1, true);
    this.bossEnragePillarMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    this.bossEnragePillar = new THREE.Mesh(pillarGeo, this.bossEnragePillarMat);
    this.bossEnragePillar.position.y = 3.1;
    this.battleBossGroup.add(this.bossEnrageRing, this.bossEnragePillar);
    this.scene.add(this.battleBossGroup);

    // Tiered EffectComposer post-FX stack (strictly before PixiJS Pass 2!)
    this.postFx = new Hd2dPostProcessing(
      this.threeRenderer,
      this.scene,
      this.camera,
      this.width,
      this.height,
      this.tier,
      this.isSoftwareGl,
      this.reducedFlashing,
    );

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

    this.hudStage.addChild(this.letterboxGraphics, this.hudBg, this.hudTitleText, this.hudSubText, this.hudStatsText);
    this.applyResolvedLightingImmediate();
    this.layoutHud();
  }

  public async initPixiPass(): Promise<void> {
    if (this.disposed || this.pixiRenderer) return;
    const gl = this.threeRenderer.getContext() as WebGL2RenderingContext;
    const dpr = Math.min(window.devicePixelRatio || 1, this.postFx.activeBudget.pixelRatioCap);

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
    const preset = CAMERA_PRESETS[presetId] ?? CAMERA_PRESETS.explore_town;
    this.activePreset = preset;
    this.cameraRig.setTargetPreset(preset);
  }

  public setShakeScale(scale: number): void {
    this.cameraRig.setShakeScale(scale);
  }

  public addTrauma(amount: number): void {
    this.cameraRig.addTrauma(amount);
  }

  public triggerHitstop(weight: HitstopWeight): void {
    this.cameraRig.triggerHitstop(weight);
  }

  public setTimeOfDayOverride(tod: TodOverrideId): void {
    this.todOverride = tod;
  }

  public setBiome(biomeId: string): void {
    this.biomeId = biomeId;
  }

  public setStormActive(active: boolean): void {
    this.stormActive = active;
  }

  public setLut(lutId: AccessibilityLutId): void {
    this.lutId = lutId;
  }

  public setReducedFlashing(enabled: boolean): void {
    this.reducedFlashing = enabled;
    this.postFx.setTier(this.tier, this.reducedFlashing);
  }

  public setQualityTier(tier: Hd2dPostFxTierId): void {
    this.tier = tier;
    this.postFx.setTier(tier, this.reducedFlashing);
    const budget = this.postFx.activeBudget;
    const nextPr = Math.min(window.devicePixelRatio || 1, budget.pixelRatioCap);
    this.threeRenderer.setPixelRatio(nextPr);
    this.threeRenderer.setSize(this.width, this.height, false);
    this.postFx.resize(this.width, this.height);
    if (this.pixiRenderer) {
      this.pixiRenderer.resize(this.width, this.height, nextPr);
    }

    const wantShadow = !this.isSoftwareGl && budget.shadowMapSize > 0;
    this.threeRenderer.shadowMap.enabled = wantShadow;
    this.sunLight.castShadow = wantShadow;
    if (wantShadow && budget.shadowMapSize !== this.currentShadowSize) {
      this.currentShadowSize = budget.shadowMapSize;
      this.sunLight.shadow.mapSize.set(budget.shadowMapSize, budget.shadowMapSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
    this.reassignLanternPool();
  }

  public setLanternPositions(coords: Array<[number, number, number]>): void {
    this.lanternCoords = coords;
    this.activeLampReorderTimer = 0;
    this.reassignLanternPool();
  }

  public snapCameraTarget(x: number, y: number, z: number): void {
    this.camPivotX = x;
    this.camPivotY = y;
    this.camPivotZ = z;
    this.cameraRig.snapTo(x, y, z, this.activePreset);
    this.applyCameraRigOutput(this.cameraRig.output);
  }

  private getTargetClockHour(): number {
    if (this.todOverride !== 'auto') {
      return TOD_BAND_CENTERS_HOURS[this.todOverride];
    }
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  }

  private resolveTargetLighting(): ResolvedLightingState {
    const hour = this.getTargetClockHour();
    this.activeClockHour = hour;
    return resolveLightingForClock(
      hour,
      LIGHTING_LIBRARY,
      this.biomeId,
      this.stormActive ? 'storm_default' : null,
    );
  }

  private applyResolvedLightingImmediate(): void {
    const resolved = this.resolveTargetLighting();
    const p = resolved.preset;
    this.currentBand = resolved.band;
    this.currentSunColor.set(p.sun.color);
    this.currentSunIntensity = p.sun.intensity;
    this.currentHemiSky.set(p.hemisphere.skyColor);
    this.currentHemiGround.set(p.hemisphere.groundColor);
    this.currentHemiIntensity = p.hemisphere.intensity;
    this.currentFogColor.set(p.fog.color);
    this.currentFogDensity = p.fog.density;
    this.currentExposure = p.grading.exposure;
    this.currentWindMultiplier = resolved.windSwayMultiplier;
    this.currentVignetteStrength = resolved.vignetteStrength;
    this.currentPracticalMultiplier = p.practicalLights.lanternIntensityMultiplier;
    this.currentLanternHex = p.practicalLights.lanternColor;
    this.currentMinSpriteAmbient = p.readabilityFloor.minSpriteAmbient;
    this.currentBloomIntensity = p.bloom.intensity;
    this.currentBloomThreshold = p.bloom.luminanceThreshold;
    this.currentContrast = p.grading.contrast;
    this.currentSaturation = p.grading.saturation;
    this.currentShadowTint = p.grading.shadowTint;
    this.currentHighlightTint = p.grading.highlightTint;
    this.appliedSunElev = p.sun.elevationDeg;
    this.appliedSunAzim = p.sun.azimuthDeg;
    this.pushLightingToScene(0);
  }

  public updateLighting(
    dt: number,
    elapsedSec: number,
    playerX: number,
    playerZ: number,
  ): DualPassLightingStatus {
    const resolved = this.resolveTargetLighting();
    const p = resolved.preset;
    const blend = 1 - Math.exp(-3.2 * dt);

    // Smoothly blend ALL colors in linear space (Verified Gotcha #5)
    this.currentBand = resolved.band;
    this.currentSunColor.lerp(_tmpSun.set(p.sun.color), blend);
    this.currentSunIntensity = THREE.MathUtils.lerp(this.currentSunIntensity, p.sun.intensity, blend);
    this.currentHemiSky.lerp(_tmpSky.set(p.hemisphere.skyColor), blend);
    this.currentHemiGround.lerp(_tmpGround.set(p.hemisphere.groundColor), blend);
    this.currentHemiIntensity = THREE.MathUtils.lerp(this.currentHemiIntensity, p.hemisphere.intensity, blend);
    this.currentFogColor.lerp(_tmpFog.set(p.fog.color), blend);
    this.currentFogDensity = THREE.MathUtils.lerp(this.currentFogDensity, p.fog.density, blend);
    this.currentExposure = THREE.MathUtils.lerp(this.currentExposure, p.grading.exposure, blend);
    this.currentWindMultiplier = THREE.MathUtils.lerp(this.currentWindMultiplier, resolved.windSwayMultiplier, blend);
    this.currentVignetteStrength = THREE.MathUtils.lerp(this.currentVignetteStrength, resolved.vignetteStrength, blend);
    this.currentPracticalMultiplier = THREE.MathUtils.lerp(
      this.currentPracticalMultiplier,
      p.practicalLights.lanternIntensityMultiplier,
      blend,
    );
    this.currentLanternHex = p.practicalLights.lanternColor;
    this.currentMinSpriteAmbient = THREE.MathUtils.lerp(
      this.currentMinSpriteAmbient,
      p.readabilityFloor.minSpriteAmbient,
      blend,
    );
    this.currentBloomIntensity = THREE.MathUtils.lerp(this.currentBloomIntensity, p.bloom.intensity, blend);
    this.currentBloomThreshold = THREE.MathUtils.lerp(
      this.currentBloomThreshold,
      p.bloom.luminanceThreshold,
      blend,
    );
    this.currentContrast = THREE.MathUtils.lerp(this.currentContrast, p.grading.contrast, blend);
    this.currentSaturation = THREE.MathUtils.lerp(this.currentSaturation, p.grading.saturation, blend);
    this.currentShadowTint = p.grading.shadowTint;
    this.currentHighlightTint = p.grading.highlightTint;

    // Shadow-map shimmer guard: update sun direction only when delta >= 0.5° (Guide 08 §3)
    if (
      shouldUpdateShadowDirection(
        this.appliedSunElev,
        this.appliedSunAzim,
        p.sun.elevationDeg,
        p.sun.azimuthDeg,
        0.5,
      )
    ) {
      this.appliedSunElev = p.sun.elevationDeg;
      this.appliedSunAzim = p.sun.azimuthDeg;
    }

    this.playerRimLight.position.set(playerX, 2.2, playerZ + 1.4);
    this.playerRimLight.intensity = p.readabilityFloor.playerRimLightIntensity * (this.stormActive ? 1.5 : 1.0);

    // Re-sort pooled practical lanterns toward camera pivot twice per second
    this.activeLampReorderTimer -= dt;
    if (this.activeLampReorderTimer <= 0) {
      this.activeLampReorderTimer = 0.5;
      this.reassignLanternPool();
    }

    this.pushLightingToScene(elapsedSec);

    return {
      band: this.currentBand,
      windMultiplier: this.currentWindMultiplier,
      practicalMultiplier: this.currentPracticalMultiplier,
      lanternColorHex: this.currentLanternHex,
      minSpriteAmbient: this.currentMinSpriteAmbient,
      tierLabel: this.postFx.activeBudget.label,
    };
  }

  private reassignLanternPool(): void {
    const budget = this.postFx.activeBudget;
    const maxActive = Math.min(MAX_LANTERN_POOL, budget.maxPointLights);
    const maxShadow = this.isSoftwareGl ? 0 : Math.min(2, budget.maxShadowPointLights);

    if (this.lanternCoords.length === 0 || maxActive <= 0) {
      for (let i = 0; i < this.lanternPool.length; i += 1) {
        this.lanternPool[i]!.visible = false;
      }
      return;
    }

    // Distance-sort nearest lamps to camera pivot without allocating per frame
    const ranked = this.lanternCoords
      .map((pos) => {
        const dx = pos[0] - this.camPivotX;
        const dz = pos[2] - this.camPivotZ;
        return { pos, d2: dx * dx + dz * dz };
      })
      .sort((a, b) => a.d2 - b.d2);

    for (let i = 0; i < this.lanternPool.length; i += 1) {
      const light = this.lanternPool[i]!;
      const item = i < maxActive ? ranked[i] : undefined;
      if (!item) {
        light.visible = false;
        light.castShadow = false;
        continue;
      }
      light.visible = this.currentPracticalMultiplier > 0.04;
      light.position.set(item.pos[0], item.pos[1] + 0.12, item.pos[2]);
      light.castShadow = i < maxShadow && this.currentPracticalMultiplier > 0.45 && this.sunLight.castShadow;
    }
  }

  private pushLightingToScene(elapsedSec: number): void {
    const isIndoor = this.biomeId === 'dungeon';
    this.sunLight.color.copy(this.currentSunColor);
    this.sunLight.intensity = this.currentSunIntensity;
    this.hemiLight.color.copy(this.currentHemiSky);
    this.hemiLight.groundColor.copy(this.currentHemiGround);
    this.hemiLight.intensity = this.currentHemiIntensity;
    this.threeRenderer.toneMappingExposure = this.currentExposure;
    this.scene.environmentIntensity = isIndoor
      ? 0.1
      : Math.min(0.24, Math.max(0.12, this.currentSunIntensity * 0.15));

    _tmpBg.copy(this.currentFogColor);
    if (isIndoor) {
      _tmpBg.multiplyScalar(0.24);
    }
    if (this.scene.background && 'copy' in this.scene.background) {
      (this.scene.background as THREE.Color).copy(_tmpBg);
    }
    if (this.scene.fog && this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_tmpBg);
      this.scene.fog.density = isIndoor ? Math.min(0.006, this.currentFogDensity) : this.currentFogDensity;
    }

    // Warm organic flicker on active pooled streetlamp lights (calm under reducedFlashing)
    _tmpLantern.set(this.currentLanternHex);
    const flickerAmp = this.reducedFlashing ? 0.0 : 0.16;
    for (let i = 0; i < this.lanternPool.length; i += 1) {
      const light = this.lanternPool[i]!;
      if (!light.visible) continue;
      const flicker = 1.0 + Math.sin(elapsedSec * 7.3 + i * 2.1) * flickerAmp;
      light.color.copy(_tmpLantern);
      light.intensity = 4.6 * this.currentPracticalMultiplier * flicker;
    }

    // Push unified post-FX params (bloom clamped above sunlit surfaces, ACES in OutputPass)
    const lutSpec = LIGHTING_LIBRARY.luts[this.lutId] ?? LIGHTING_LIBRARY.luts.standard_hd2d;
    const stormVig = this.stormActive ? (this.reducedFlashing ? 0.36 : 0.56) : this.currentVignetteStrength;
    this.postFx.applyFrameParams({
      bloomBaseIntensity: this.currentBloomIntensity,
      bloomThreshold: this.currentBloomThreshold,
      activeHdrEmitters: Math.min(20, this.lanternCoords.length),
      contrast: this.currentContrast,
      saturation: this.currentSaturation,
      shadowTintHex: this.currentShadowTint,
      highlightTintHex: this.currentHighlightTint,
      lutSpec,
      cameraDofBlurScale: this.currentRigDofBlurScale,
      vignetteStrength: stormVig,
      vignetteColorHex: this.stormActive ? '#231338' : '#090d1a',
      dofFocusY: 0.48,
    });
  }

  public updateCamera(
    targetX: number,
    targetY: number,
    targetZ: number,
    dt: number,
    bounds?: CameraArenaBounds,
  ): CameraRigOutput {
    const out = this.cameraRig.step(targetX, targetY, targetZ, dt, bounds);
    this.camPivotX = out.pivotX;
    this.camPivotY = out.pivotY;
    this.camPivotZ = out.pivotZ;
    this.currentRigDofBlurScale = out.dofBlurScale;
    this.applyCameraRigOutput(out);
    return out;
  }

  private applyCameraRigOutput(out: CameraRigOutput): void {
    if (Math.abs(this.camera.fov - out.fovDeg) > 0.01) {
      this.camera.fov = out.fovDeg;
      this.camera.updateProjectionMatrix();
    }

    // Apply shaken camera position while locking lookAt/DoF focus/sun to unshaken pivot.
    this.camera.position.set(out.camX, out.camY, out.camZ);
    this.camera.lookAt(out.pivotX, out.pivotY, out.pivotZ);

    // Draw crisp Pass 2 cinema letterbox bars only when ratio changes.
    if (Math.abs(out.letterboxRatio - this.lastLetterboxRatio) > 0.001) {
      this.lastLetterboxRatio = out.letterboxRatio;
      renderLetterboxBars(this.letterboxGraphics, this.width, this.height, out.letterboxRatio);
    }

    // Position directional sun along resolved elevation/azimuth arc anchored to 0.5-unit grid
    const sx = Math.round(out.pivotX * 2) * 0.5;
    const sz = Math.round(out.pivotZ * 2) * 0.5;
    const elevRad = THREE.MathUtils.degToRad(Math.max(12, this.appliedSunElev > -100 ? this.appliedSunElev : 42));
    const azimRad = THREE.MathUtils.degToRad(this.appliedSunAzim > -100 ? this.appliedSunAzim : 135);
    const sunDist = 30;
    this.sunLight.target.position.set(sx, 0, sz);
    this.sunLight.position.set(
      sx + Math.cos(elevRad) * Math.sin(azimRad) * sunDist,
      Math.sin(elevRad) * sunDist,
      sz + Math.cos(elevRad) * Math.cos(azimRad) * sunDist,
    );
  }

  public get activeTimeBand(): string {
    return this.currentBand;
  }

  public get activeClockDisplay(): string {
    const h = Math.floor(((this.activeClockHour % 24) + 24) % 24);
    const m = Math.floor((this.activeClockHour % 1) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  public updateHud(info: DualPassHudInfo): void {
    const key = `${info.mapTitle}|${info.subtitle}|${info.cameraLabel}|${info.statusTag ?? ''}|${Math.round(info.fps)}|${info.chunks}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.hudTitleText.text = info.mapTitle;
    this.hudSubText.text = info.subtitle;
    this.hudStatsText.text = info.statusTag
      ? `${info.statusTag} · ${info.chunks}ch · ${Math.round(info.fps)} FPS`
      : `${info.cameraLabel} · ${info.chunks} chunks · ${Math.round(info.fps)} FPS`;
    this.layoutHud();
  }

  private layoutHud(): void {
    this.hudBg.clear();
    const leftW = Math.max(220, Math.round(Math.max(this.hudTitleText.width, this.hudSubText.width)) + 26);
    this.hudBg.roundRect(12, 10, leftW, 48, 8).fill({ color: 0x090f1d, alpha: 0.8 });
    this.hudBg.roundRect(12, 10, leftW, 48, 8).stroke({ color: 0x38bdf8, alpha: 0.45, width: 1 });

    if (this.hudStatsText.text) {
      const rightW = Math.round(this.hudStatsText.width) + 22;
      const rx = Math.max(12, this.width - rightW - 12);
      this.hudBg.roundRect(rx, 10, rightW, 28, 8).fill({ color: 0x090f1d, alpha: 0.8 });
      this.hudBg.roundRect(rx, 10, rightW, 28, 8).stroke({ color: 0x334155, alpha: 0.85, width: 1 });
      this.hudStatsText.position.set(rx + 11, 17);
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    const dpr = Math.min(window.devicePixelRatio || 1, this.postFx.activeBudget.pixelRatioCap);
    this.threeRenderer.setPixelRatio(dpr);
    this.threeRenderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.postFx.resize(w, h);
    if (this.pixiRenderer) {
      this.pixiRenderer.resize(w, h, dpr);
    }
    renderLetterboxBars(this.letterboxGraphics, w, h, this.cameraRig.output.letterboxRatio);
    this.lastLetterboxRatio = this.cameraRig.output.letterboxRatio;
    this.layoutHud();
  }

  public renderFrame(): void {
    if (this.disposed || this.contextLost) return;

    // Pass 1: Three.js 3D diorama world + tiered EffectComposer post-FX
    this.threeRenderer.resetState();
    this.postFx.render();

    // Pass 2: PixiJS v8 crisp pixel HUD overlay (clear: false preserves Pass 1, immune to DoF!)
    if (this.pixiRenderer) {
      this.pixiRenderer.resetState();
      this.pixiRenderer.render({ container: this.hudStage, clear: false });
    }
  }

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

  public mountBattleBoss(
    id: Finale3DBossId,
    worldX: number,
    worldZ: number,
    hpRatio: number,
    clip: Finale3DClipName,
    hitFlash: number,
    dt: number,
    elapsedSec: number,
  ): void {
    if (this.disposed) return;
    if (this.activeBossId !== id) {
      this.clearBattleBoss();
      this.activeBossId = id;
      this.bossPrevHpRatio = 1;
      const spec = getFinale3DBossSpec(id);
      this.bossEnrageRingMat.color.setHex(spec.rimColorHex);
      this.bossEnragePillarMat.color.setHex(spec.emissiveHex);

      const proc = createProceduralFinale3DBoss(id);
      proc.root.scale.setScalar(2.4 / Math.max(0.01, proc.naturalHeight));
      this.activeProceduralBoss = proc;
      this.battleBossGroup.add(proc.root);

      if (!this.bossGlbProbed.has(id)) {
        this.bossGlbProbed.add(id);
        void this.tryUpgradeBattleBossGlb(id, spec.modelPath);
      }
    }

    this.battleBossGroup.visible = true;
    this.battleBossGroup.position.set(worldX, 0.05, worldZ);

    // Phase II enrage VFX below 50% HP (strictly suppressed when reducedFlashing is active)
    if (hpRatio < 0.5 && this.bossPrevHpRatio >= 0.5 && !this.reducedFlashing) {
      this.bossEnrageTimer = 1.15;
      this.addTrauma(0.65);
    }
    this.bossPrevHpRatio = hpRatio;

    if (this.bossEnrageTimer > 0 && !this.reducedFlashing) {
      this.bossEnrageTimer = Math.max(0, this.bossEnrageTimer - dt);
      const t = 1 - this.bossEnrageTimer / 1.15;
      this.bossEnrageRing.scale.setScalar(1 + t * 3.8);
      this.bossEnrageRingMat.opacity = (1 - t) * 0.85;
      this.bossEnragePillar.scale.set(1 + t * 0.6, 1, 1 + t * 0.6);
      this.bossEnragePillarMat.opacity = (1 - t) * 0.45;
    } else {
      this.bossEnrageRingMat.opacity = 0;
      this.bossEnragePillarMat.opacity = 0;
    }

    if (this.activeProceduralBoss) {
      this.activeProceduralBoss.updatePose(dt, elapsedSec, clip, -1, hitFlash > 0.1, hpRatio);
    } else if (this.activeGlbBoss) {
      this.activeGlbBoss.mixer?.update(dt);
    }
  }

  private async tryUpgradeBattleBossGlb(id: Finale3DBossId, modelPath: string): Promise<void> {
    try {
      const probe = await fetch(modelPath, { method: 'HEAD' });
      const contentType = probe.headers.get('content-type') ?? '';
      if (!probe.ok || /text\/html/i.test(contentType) || this.disposed || this.activeBossId !== id) {
        return;
      }
      const gltf = await this.gltfLoader.loadAsync(modelPath);
      if (this.disposed || this.activeBossId !== id) {
        return;
      }
      const wrapper = new THREE.Group();
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      gltf.scene.position.set(-center.x, -box.min.y, -center.z);
      const targetScale = 2.4 / Math.max(0.01, size.y);
      wrapper.scale.setScalar(targetScale);
      wrapper.add(gltf.scene);

      let mixer: THREE.AnimationMixer | null = null;
      if (gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(gltf.scene);
        mixer.clipAction(gltf.animations[0]!).play();
      }
      if (this.activeProceduralBoss) {
        this.battleBossGroup.remove(this.activeProceduralBoss.root);
        this.activeProceduralBoss.dispose();
        this.activeProceduralBoss = null;
      }
      this.activeGlbBoss = { root: wrapper, mixer, naturalHeight: Math.max(0.01, size.y) };
      this.battleBossGroup.add(wrapper);
    } catch {
      // Quietly remain on procedural 3D boss rig
    }
  }

  public clearBattleBoss(): void {
    this.battleBossGroup.visible = false;
    this.bossEnrageTimer = 0;
    this.bossEnrageRingMat.opacity = 0;
    this.bossEnragePillarMat.opacity = 0;
    if (this.activeProceduralBoss) {
      this.battleBossGroup.remove(this.activeProceduralBoss.root);
      this.activeProceduralBoss.dispose();
      this.activeProceduralBoss = null;
    }
    if (this.activeGlbBoss) {
      this.battleBossGroup.remove(this.activeGlbBoss.root);
      this.activeGlbBoss = null;
    }
    this.activeBossId = null;
  }

  public get mountedBattleBossId(): Finale3DBossId | null {
    return this.activeBossId;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearBattleBoss();
    this.bossEnrageRing.geometry.dispose();
    this.bossEnrageRingMat.dispose();
    this.bossEnragePillar.geometry.dispose();
    this.bossEnragePillarMat.dispose();
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.postFx.dispose();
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
