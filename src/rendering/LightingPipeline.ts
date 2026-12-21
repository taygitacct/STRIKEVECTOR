import {
  Application,
  Filter,
  FilterSystem,
  Geometry,
  GlProgram,
  Matrix,
  Mesh,
  RenderSurface,
  RenderTexture,
  Shader,
  Sprite,
  Texture,
  TexturePool,
} from 'pixi.js';
import { AdvancedBloomFilter } from 'pixi-filters';

import type { RenderLayers } from './RenderLayers';
import fullscreenQuadVert from './shaders/fullscreenQuad.vert?raw';
import jfaSeedFrag from './shaders/jfaSeed.frag?raw';
import jfaStepFrag from './shaders/jfaStep.frag?raw';
import sdfGenerateFrag from './shaders/sdfGenerate.frag?raw';
import sdfDebugFrag from './shaders/sdfDebug.frag?raw';
import radianceCascadeFrag from './shaders/radianceCascade.frag?raw';
import irradianceResolveFrag from './shaders/irradianceResolve.frag?raw';
import lightCompositeFrag from './shaders/lightComposite.frag?raw';
import giDebugFrag from './shaders/giDebug.frag?raw';
import vectorBevelFrag from './shaders/vectorBevel.frag?raw';

const DEFAULT_FILTER_VERT = `#version 300 es
in vec2 aPosition;
out vec2 vTextureCoord;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition(void) {
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
    return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord(void) {
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void) {
    gl_Position = filterVertexPosition();
    vTextureCoord = filterTextureCoord();
}
`;

const COMPOSITE_FILTER_VERT = `#version 300 es
in vec2 aPosition;
out vec2 vTextureCoord;
out vec2 vScreenUV;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition(void) {
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
    return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord(void) {
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void) {
    vec2 screenPos = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    gl_Position = filterVertexPosition();
    vTextureCoord = filterTextureCoord();
    vScreenUV = screenPos / max(uOutputTexture.xy, vec2(1.0));
}
`;

export interface LightingConfig {
  resolutionScale: number; // e.g., 0.5 for half-res JFA / SDF / GI
  cascadeCount: number;    // 4 (High) or 5 (Ultra)
  ambientStrength: number; // Readable combat base ambient (e.g., 0.72 - 0.80)
  giStrength: number;      // Bounce GI strength
  emissiveBoost: number;   // HDR emission gain before cascade tracing
  normalStrength: number;  // Subtle tangent-space normal relief
  useNormals: boolean;
}

export interface LightingUpdateOptions {
  /** Execute Radiance Cascades + irradiance resolve (for composite GI or F5 debug). */
  enableGi?: boolean;
  /** Render the colored iso-contour F4 SDF debug texture only when F4 is visible. */
  renderSdfDebug?: boolean;
  /** Render the tone-mapped F5 GI irradiance debug texture only when F5 is visible. */
  renderGiDebug?: boolean;
  /** Capture full-resolution normalRT (used by GI composite). */
  captureNormals?: boolean;
  /** Override per-frame GI tuning (used for Graphics Quality & Reduced Flashing). */
  cascadeCount?: number;
  ambientStrength?: number;
  giStrength?: number;
  emissiveBoost?: number;
  normalStrength?: number;
  useNormals?: boolean;
}

/** Procedural 2.5D bevel filter helper retained for vector sprites & Phase 5 integration. */
export function createVectorBevelFilter(width: number, height: number): Filter {
  return new Filter({
    glProgram: GlProgram.from({
      vertex: DEFAULT_FILTER_VERT,
      fragment: vectorBevelFrag,
    }),
    resources: {
      bevelUniforms: {
        uTexelSize: { value: [1 / width, 1 / height], type: 'vec2<f32>' },
        uBevelRadius: { value: 6.0, type: 'f32' },
        uBevelHeight: { value: 2.0, type: 'f32' },
      },
    },
  });
}

/**
 * Workaround for pixi-filters 6.1.5 AdvancedBloomFilter leaving a pooled `bloomTarget.source`
 * bound on `uMapTexture` after `TexturePool.returnTexture(bloomTarget)`. On PixiJS v8.21+,
 * subsequent pool eviction/destroy emits BindGroup warnings for every destroyed source.
 */
class SafeAdvancedBloomFilter extends AdvancedBloomFilter {
  public override apply(
    filterManager: FilterSystem,
    input: Texture,
    output: RenderSurface,
    clearMode: boolean,
  ): void {
    const internals = this as unknown as {
      _extractFilter: Filter;
      _blurFilter: Filter;
    };
    const brightTarget = TexturePool.getSameSizeTexture(input);
    let bloomTarget: Texture | null = null;
    try {
      internals._extractFilter.apply(filterManager, input, brightTarget, true);
      bloomTarget = TexturePool.getSameSizeTexture(input);
      internals._blurFilter.apply(filterManager, brightTarget, bloomTarget, true);
      this.uniforms.uBloomScale = this.bloomScale;
      this.uniforms.uBrightness = this.brightness;
      this.resources.uMapTexture = bloomTarget.source;
      filterManager.applyFilter(this, input, output, clearMode);
    } finally {
      this.resources.uMapTexture = Texture.WHITE.source;
      if (bloomTarget) {
        TexturePool.returnTexture(bloomTarget);
      }
      TexturePool.returnTexture(brightTarget);
    }
  }
}

/**
 * Hardened Phase 3/4 Half-Resolution JFA, Euclidean SDF, 2D Radiance Cascades GI,
 * Bilinear-Fix Upper Merge, Normal Relief Composite, and AdvancedBloomFilter Pipeline.
 */
export class LightingPipeline {
  private readonly app: Application;
  private readonly config: LightingConfig;
  private readonly quadGeometry: Geometry;
  private readonly passMesh: Mesh<Geometry, Shader>;
  private readonly captureMatrix = new Matrix();

  /** Screen-space F4 debug visualization sprite (mounted above debug layers, below badge). */
  public readonly sdfDebugSprite = new Sprite(Texture.WHITE);
  /** Screen-space F5 GI irradiance debug visualization sprite. */
  public readonly giDebugSprite = new Sprite(Texture.WHITE);
  /** World albedo GI + normal composite filter (attached to worldContainer only in High/Ultra). */
  public readonly compositeFilter: Filter;
  /** Selective post-effects bloom filter (applied only to emissive FX, never damage text). */
  public readonly bloomFilter: AdvancedBloomFilter;

  private emissiveOccluderRT!: RenderTexture;
  private normalRT!: RenderTexture;
  private jfaRT_A!: RenderTexture;
  private jfaRT_B!: RenderTexture;
  private sdfRT!: RenderTexture;
  private sdfDebugRT!: RenderTexture;
  private cascadeRT_A!: RenderTexture;
  private cascadeRT_B!: RenderTexture;
  private irradianceRT!: RenderTexture;
  private giDebugRT!: RenderTexture;

  private jfaSeedShader!: Shader;
  private jfaStepShader!: Shader;
  private sdfShader!: Shader;
  private sdfDebugShader!: Shader;
  private cascadeShader!: Shader;
  private resolveShader!: Shader;
  private giDebugShader!: Shader;

  private fullWidth = 0;
  private fullHeight = 0;
  private giWidth = 0;
  private giHeight = 0;
  private readonly useFloatRT: boolean;
  private destroyed = false;

  constructor(app: Application, config?: Partial<LightingConfig>) {
    this.app = app;
    this.config = {
      resolutionScale: 0.5,
      cascadeCount: 4,
      ambientStrength: 0.8,
      giStrength: 0.62,
      emissiveBoost: 1.45,
      normalStrength: 0.36,
      useNormals: true,
      ...config,
    };

    this.useFloatRT = this.detectFloatRenderTargetSupport();

    this.quadGeometry = new Geometry({
      attributes: {
        aPosition: [-1, -1, 1, -1, 1, 1, -1, 1],
        aUV: [0, 0, 1, 0, 1, 1, 0, 1],
      },
      indexBuffer: [0, 1, 2, 0, 2, 3],
    });

    this.allocateRenderTextures();
    this.createShaders();

    this.compositeFilter = new Filter({
      glProgram: GlProgram.from({
        vertex: COMPOSITE_FILTER_VERT,
        fragment: lightCompositeFrag,
      }),
      resources: {
        uIrradiance: this.irradianceRT.source,
        uNormalMap: this.normalRT.source,
        compositeUniforms: {
          uAmbientStrength: { value: this.config.ambientStrength, type: 'f32' },
          uGiStrength: { value: this.config.giStrength, type: 'f32' },
          uNormalStrength: { value: this.config.normalStrength, type: 'f32' },
          uUseNormals: { value: this.config.useNormals ? 1.0 : 0.0, type: 'f32' },
        },
      },
    });

    this.bloomFilter = new SafeAdvancedBloomFilter({
      threshold: 0.62,
      bloomScale: 0.42,
      brightness: 1.0,
      blur: 4,
      quality: 4,
    });

    this.passMesh = new Mesh<Geometry, Shader>({
      geometry: this.quadGeometry,
      shader: this.jfaSeedShader,
    });

    this.sdfDebugSprite.label = 'sdfDebugSprite';
    this.sdfDebugSprite.visible = false;
    this.sdfDebugSprite.texture = this.sdfDebugRT;
    this.sdfDebugSprite.width = this.fullWidth;
    this.sdfDebugSprite.height = this.fullHeight;

    this.giDebugSprite.label = 'giDebugSprite';
    this.giDebugSprite.visible = false;
    this.giDebugSprite.texture = this.giDebugRT;
    this.giDebugSprite.width = this.fullWidth;
    this.giDebugSprite.height = this.fullHeight;
  }

  private detectFloatRenderTargetSupport(): boolean {
    const renderer = this.app.renderer as unknown as { gl?: WebGL2RenderingContext };
    const gl = renderer?.gl;
    if (!gl || typeof gl.getExtension !== 'function') return false;
    const extFloat = gl.getExtension('EXT_color_buffer_float');
    const extHalf = gl.getExtension('EXT_color_buffer_half_float');
    return Boolean(extFloat || extHalf);
  }

  public isUsingFloatTargets(): boolean {
    return this.useFloatRT;
  }

  public getResolution(): { fullW: number; fullH: number; giW: number; giH: number } {
    return {
      fullW: this.fullWidth,
      fullH: this.fullHeight,
      giW: this.giWidth,
      giH: this.giHeight,
    };
  }

  public configureBloom(enabled: boolean, threshold: number, bloomScale: number, blur: number): void {
    this.bloomFilter.enabled = enabled;
    this.bloomFilter.threshold = threshold;
    this.bloomFilter.bloomScale = bloomScale;
    this.bloomFilter.blur = blur;
  }

  private allocateRenderTextures(): RenderTexture[] {
    this.fullWidth = Math.max(1, Math.floor(this.app.screen.width));
    this.fullHeight = Math.max(1, Math.floor(this.app.screen.height));
    this.giWidth = Math.max(1, Math.floor(this.fullWidth * this.config.resolutionScale));
    this.giHeight = Math.max(1, Math.floor(this.fullHeight * this.config.resolutionScale));
    const irrW = Math.max(1, Math.floor(this.giWidth * 0.5));
    const irrH = Math.max(1, Math.floor(this.giHeight * 0.5));

    const dataFormat = this.useFloatRT ? 'rgba16float' : 'rgba8unorm';
    const makeRT = (
      width: number,
      height: number,
      linear: boolean,
      format: 'rgba16float' | 'rgba8unorm',
    ): RenderTexture =>
      RenderTexture.create({
        width,
        height,
        format,
        scaleMode: linear ? 'linear' : 'nearest',
        antialias: false,
      });

    const stale = [
      this.emissiveOccluderRT,
      this.normalRT,
      this.jfaRT_A,
      this.jfaRT_B,
      this.sdfRT,
      this.sdfDebugRT,
      this.cascadeRT_A,
      this.cascadeRT_B,
      this.irradianceRT,
      this.giDebugRT,
    ].filter(Boolean) as RenderTexture[];

    this.emissiveOccluderRT = makeRT(this.giWidth, this.giHeight, true, dataFormat);
    this.normalRT = makeRT(this.fullWidth, this.fullHeight, true, 'rgba8unorm');
    // JFA ping-pong & Cascade probe packing MUST use nearest filtering so sentinels/rays never bleed
    this.jfaRT_A = makeRT(this.giWidth, this.giHeight, false, dataFormat);
    this.jfaRT_B = makeRT(this.giWidth, this.giHeight, false, dataFormat);
    this.sdfRT = makeRT(this.giWidth, this.giHeight, true, dataFormat);
    this.sdfDebugRT = makeRT(this.giWidth, this.giHeight, true, 'rgba8unorm');
    this.cascadeRT_A = makeRT(this.giWidth, this.giHeight, false, dataFormat);
    this.cascadeRT_B = makeRT(this.giWidth, this.giHeight, false, dataFormat);
    this.irradianceRT = makeRT(irrW, irrH, true, dataFormat);
    this.giDebugRT = makeRT(irrW, irrH, true, 'rgba8unorm');

    if (this.sdfDebugSprite) {
      this.sdfDebugSprite.texture = this.sdfDebugRT;
      this.sdfDebugSprite.width = this.fullWidth;
      this.sdfDebugSprite.height = this.fullHeight;
    }
    if (this.giDebugSprite) {
      this.giDebugSprite.texture = this.giDebugRT;
      this.giDebugSprite.width = this.fullWidth;
      this.giDebugSprite.height = this.fullHeight;
    }

    return stale;
  }

  private createShaders(): void {
    const packedMode = this.useFloatRT ? 0.0 : 1.0;
    const aspectX = this.giWidth / this.giHeight;

    this.jfaSeedShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: jfaSeedFrag,
      }),
      resources: {
        uTexture: this.emissiveOccluderRT.source,
        seedUniforms: {
          uPackedMode: { value: packedMode, type: 'f32' },
        },
      },
    });

    this.jfaStepShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: jfaStepFrag,
      }),
      resources: {
        uTexture: this.jfaRT_A.source,
        jfaUniforms: {
          uTexelSize: { value: [1 / this.giWidth, 1 / this.giHeight], type: 'vec2<f32>' },
          uAspect: { value: [aspectX, 1.0], type: 'vec2<f32>' },
          uStepSize: { value: 1.0, type: 'f32' },
          uPackedMode: { value: packedMode, type: 'f32' },
        },
      },
    });

    this.sdfShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: sdfGenerateFrag,
      }),
      resources: {
        uTexture: this.jfaRT_A.source,
        sdfUniforms: {
          uAspect: { value: [aspectX, 1.0], type: 'vec2<f32>' },
          uPackedMode: { value: packedMode, type: 'f32' },
        },
      },
    });

    this.sdfDebugShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: sdfDebugFrag,
      }),
      resources: {
        uTexture: this.sdfRT.source,
      },
    });

    this.cascadeShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: radianceCascadeFrag,
      }),
      resources: {
        uSceneEmitter: this.emissiveOccluderRT.source,
        uDistanceField: this.sdfRT.source,
        uUpperCascade: Texture.EMPTY.source,
        cascadeUniforms: {
          uResolution: { value: [this.giWidth, this.giHeight], type: 'vec2<f32>' },
          uAspect: { value: [aspectX, 1.0], type: 'vec2<f32>' },
          uCascadeIndex: { value: 0.0, type: 'f32' },
          uCascadeCount: { value: this.config.cascadeCount, type: 'f32' },
          uEmissiveBoost: { value: this.config.emissiveBoost, type: 'f32' },
        },
      },
    });

    this.resolveShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: irradianceResolveFrag,
      }),
      resources: {
        uTexture: this.cascadeRT_A.source,
        resolveUniforms: {
          uResolution: { value: [this.giWidth, this.giHeight], type: 'vec2<f32>' },
        },
      },
    });

    this.giDebugShader = new Shader({
      glProgram: GlProgram.from({
        vertex: fullscreenQuadVert,
        fragment: giDebugFrag,
      }),
      resources: {
        uTexture: this.irradianceRT.source,
      },
    });
  }

  private runQuadPass(
    targetRT: RenderTexture,
    shader: Shader,
    uTextureSource?: RenderTexture,
  ): void {
    if (uTextureSource) {
      shader.resources.uTexture = uTextureSource.source;
    }
    this.passMesh.shader = shader;
    this.app.renderer.render({
      container: this.passMesh,
      target: targetRT,
      clear: true,
      clearColor: [0, 0, 0, 0],
    });
  }

  private ensureSize(): void {
    const w = Math.max(1, Math.floor(this.app.screen.width));
    const h = Math.max(1, Math.floor(this.app.screen.height));
    if (w !== this.fullWidth || h !== this.fullHeight) {
      this.resize();
    }
  }

  /** Reallocate render targets & rebind shader texture sources after viewport resize. */
  public resize(): void {
    if (this.destroyed) return;
    const stale = this.allocateRenderTextures();
    const aspectX = this.giWidth / this.giHeight;

    this.jfaSeedShader.resources.uTexture = this.emissiveOccluderRT.source;
    this.jfaStepShader.resources.uTexture = this.jfaRT_A.source;
    this.jfaStepShader.resources.jfaUniforms.uniforms.uTexelSize = [
      1 / this.giWidth,
      1 / this.giHeight,
    ];
    this.jfaStepShader.resources.jfaUniforms.uniforms.uAspect = [aspectX, 1.0];
    this.sdfShader.resources.uTexture = this.jfaRT_A.source;
    this.sdfShader.resources.sdfUniforms.uniforms.uAspect = [aspectX, 1.0];
    this.sdfDebugShader.resources.uTexture = this.sdfRT.source;

    this.cascadeShader.resources.uSceneEmitter = this.emissiveOccluderRT.source;
    this.cascadeShader.resources.uDistanceField = this.sdfRT.source;
    this.cascadeShader.resources.uUpperCascade = Texture.EMPTY.source;
    this.cascadeShader.resources.cascadeUniforms.uniforms.uResolution = [
      this.giWidth,
      this.giHeight,
    ];
    this.cascadeShader.resources.cascadeUniforms.uniforms.uAspect = [aspectX, 1.0];

    this.resolveShader.resources.uTexture = this.cascadeRT_A.source;
    this.resolveShader.resources.resolveUniforms.uniforms.uResolution = [
      this.giWidth,
      this.giHeight,
    ];
    this.giDebugShader.resources.uTexture = this.irradianceRT.source;

    this.compositeFilter.resources.uIrradiance = this.irradianceRT.source;
    this.compositeFilter.resources.uNormalMap = this.normalRT.source;

    for (const rt of stale) {
      rt.destroy(true);
    }
  }

  /**
   * Run half-res Emissive+Occluder capture, 1+JFA, Euclidean SDF, optional Radiance
   * Cascades GI with Yaazarai bilinear-fix, Cascade-0 resolve, and F4/F5 debug views.
   */
  public update(layers: RenderLayers, options?: LightingUpdateOptions): void {
    if (this.destroyed) return;
    this.ensureSize();

    const emContainer = layers.emissiveOccluderContainer;
    const prevEmVis = emContainer.visible;
    const prevDebugBackdropVis = layers.emissiveDebugBackdrop.visible;

    // 1. Capture Emissive + Occluder channel at half resolution with camera transform locked
    try {
      emContainer.visible = true;
      layers.emissiveDebugBackdrop.visible = false;
      emContainer.updateLocalTransform();
      this.captureMatrix.copyFrom(emContainer.localTransform);
      this.captureMatrix.scale(this.config.resolutionScale, this.config.resolutionScale);

      this.app.renderer.render({
        container: emContainer,
        target: this.emissiveOccluderRT,
        transform: this.captureMatrix,
        clear: true,
        clearColor: [0, 0, 0, 0],
      });
    } finally {
      emContainer.visible = prevEmVis;
      layers.emissiveDebugBackdrop.visible = prevDebugBackdropVis;
    }

    const useNormals = options?.useNormals ?? this.config.useNormals;
    if (options?.captureNormals && useNormals) {
      const nContainer = layers.normalContainer;
      const prevNVis = nContainer.visible;
      try {
        nContainer.visible = true;
        nContainer.updateLocalTransform();
        this.app.renderer.render({
          container: nContainer,
          target: this.normalRT,
          transform: nContainer.localTransform,
          clear: true,
          clearColor: [128 / 255, 128 / 255, 1.0, 1.0],
        });
      } finally {
        nContainer.visible = prevNVis;
      }
    }

    // 2A. Seed JFA buffer from occluders + emitters
    this.runQuadPass(this.jfaRT_A, this.jfaSeedShader, this.emissiveOccluderRT);

    // 2B. Jump Flood Algorithm ping-pong passes + 1-pixel polish pass (1+JFA)
    const maxDim = Math.max(this.giWidth, this.giHeight);
    const totalJfaPasses = Math.max(1, Math.ceil(Math.log2(maxDim)));
    let jfaRead = this.jfaRT_A;
    let jfaWrite = this.jfaRT_B;

    const jfaUniforms = this.jfaStepShader.resources.jfaUniforms.uniforms;
    jfaUniforms.uTexelSize = [1 / this.giWidth, 1 / this.giHeight];
    jfaUniforms.uAspect = [this.giWidth / this.giHeight, 1.0];

    for (let i = 0; i < totalJfaPasses; i++) {
      jfaUniforms.uStepSize = Math.pow(2, totalJfaPasses - 1 - i);
      this.runQuadPass(jfaWrite, this.jfaStepShader, jfaRead);
      [jfaRead, jfaWrite] = [jfaWrite, jfaRead];
    }

    // Extra step=1 polish pass eliminates thin-limb diagonal aliasing (1+JFA)
    jfaUniforms.uStepSize = 1.0;
    this.runQuadPass(jfaWrite, this.jfaStepShader, jfaRead);
    [jfaRead, jfaWrite] = [jfaWrite, jfaRead];

    // 3. Convert nearest-seed Voronoi field into exact Euclidean SDF
    this.sdfShader.resources.sdfUniforms.uniforms.uAspect = [
      this.giWidth / this.giHeight,
      1.0,
    ];
    this.runQuadPass(this.sdfRT, this.sdfShader, jfaRead);

    // 4. Optional colorized F4 SDF debug view
    if (options?.renderSdfDebug) {
      this.runQuadPass(this.sdfDebugRT, this.sdfDebugShader, this.sdfRT);
      this.sdfDebugSprite.texture = this.sdfDebugRT;
      this.sdfDebugSprite.width = this.fullWidth;
      this.sdfDebugSprite.height = this.fullHeight;
    }

    // 5. Radiance Cascades GI (top cascade down to Cascade 0) + angular resolve
    if (options?.enableGi || options?.renderGiDebug) {
      const cascadeCount = Math.max(2, Math.min(5, options?.cascadeCount ?? this.config.cascadeCount));
      const emissiveBoost = options?.emissiveBoost ?? this.config.emissiveBoost;

      let cascadeRead = this.cascadeRT_A;
      let cascadeWrite = this.cascadeRT_B;
      const cUniforms = this.cascadeShader.resources.cascadeUniforms.uniforms;
      cUniforms.uResolution = [this.giWidth, this.giHeight];
      cUniforms.uAspect = [this.giWidth / this.giHeight, 1.0];
      cUniforms.uCascadeCount = cascadeCount;
      cUniforms.uEmissiveBoost = emissiveBoost;
      this.cascadeShader.resources.uSceneEmitter = this.emissiveOccluderRT.source;
      this.cascadeShader.resources.uDistanceField = this.sdfRT.source;

      for (let c = cascadeCount - 1; c >= 0; c--) {
        cUniforms.uCascadeIndex = c;
        this.cascadeShader.resources.uUpperCascade =
          c === cascadeCount - 1 ? Texture.EMPTY.source : cascadeRead.source;
        this.runQuadPass(cascadeWrite, this.cascadeShader);
        [cascadeRead, cascadeWrite] = [cascadeWrite, cascadeRead];
      }
      this.cascadeShader.resources.uUpperCascade = Texture.EMPTY.source;

      // Cascade-0 angular resolve -> smooth irradianceRT
      this.resolveShader.resources.resolveUniforms.uniforms.uResolution = [
        this.giWidth,
        this.giHeight,
      ];
      this.runQuadPass(this.irradianceRT, this.resolveShader, cascadeRead);

      // Update world composite uniforms & bound textures
      this.compositeFilter.resources.uIrradiance = this.irradianceRT.source;
      this.compositeFilter.resources.uNormalMap = this.normalRT.source;
      const compU = this.compositeFilter.resources.compositeUniforms.uniforms;
      compU.uAmbientStrength = options?.ambientStrength ?? this.config.ambientStrength;
      compU.uGiStrength = options?.giStrength ?? this.config.giStrength;
      compU.uNormalStrength = options?.normalStrength ?? this.config.normalStrength;
      compU.uUseNormals = useNormals ? 1.0 : 0.0;

      if (options?.renderGiDebug) {
        this.runQuadPass(this.giDebugRT, this.giDebugShader, this.irradianceRT);
        this.giDebugSprite.texture = this.giDebugRT;
        this.giDebugSprite.width = this.fullWidth;
        this.giDebugSprite.height = this.fullHeight;
      }
    }
  }

  public getDebugTexture(
    mode: 'emissive' | 'normal' | 'sdf' | 'sdfDebug' | 'gi' | 'giDebug',
  ): RenderTexture {
    switch (mode) {
      case 'emissive':
        return this.emissiveOccluderRT;
      case 'normal':
        return this.normalRT;
      case 'sdf':
        return this.sdfRT;
      case 'sdfDebug':
        return this.sdfDebugRT;
      case 'gi':
        return this.irradianceRT;
      case 'giDebug':
        return this.giDebugRT;
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    this.sdfDebugSprite.texture = Texture.EMPTY;
    this.giDebugSprite.texture = Texture.EMPTY;
    this.sdfDebugSprite.destroy();
    this.giDebugSprite.destroy();
    this.passMesh.destroy();
    this.quadGeometry.destroy();

    this.jfaSeedShader.destroy();
    this.jfaStepShader.destroy();
    this.sdfShader.destroy();
    this.sdfDebugShader.destroy();
    this.cascadeShader.destroy();
    this.resolveShader.destroy();
    this.giDebugShader.destroy();

    this.compositeFilter.destroy();
    this.bloomFilter.resources.uMapTexture = Texture.WHITE.source;
    this.bloomFilter.destroy();

    this.emissiveOccluderRT.destroy(true);
    this.normalRT.destroy(true);
    this.jfaRT_A.destroy(true);
    this.jfaRT_B.destroy(true);
    this.sdfRT.destroy(true);
    this.sdfDebugRT.destroy(true);
    this.cascadeRT_A.destroy(true);
    this.cascadeRT_B.destroy(true);
    this.irradianceRT.destroy(true);
    this.giDebugRT.destroy(true);
  }
}
