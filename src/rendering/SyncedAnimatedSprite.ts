import {
  AnimatedSprite,
  Assets,
  Container,
  Spritesheet,
} from 'pixi.js';
import { createVectorBevelFilter } from './LightingPipeline';

export interface RenderLayerTargets {
  albedoContainer: Container;
  normalContainer: Container;
  emissiveOccluderContainer: Container;
}

export interface SyncedAssetMeta {
  emissiveScale: number;
  directions: number;
  normalSpace: string;
}

export interface SyncedAssetBundle {
  id: string;
  basePath: string;
  diffuse: Spritesheet;
  normal?: Spritesheet;
  emissive?: Spritesheet;
  meta: SyncedAssetMeta;
}

export interface SyncedSpriteOptions {
  /** Use vectorBevel.frag on the diffuse silhouette if no baked normal.json exists. */
  useVectorBevelFallback?: boolean;
  bevelSize?: number;
  anchorX?: number;
  anchorY?: number;
}

/**
 * Normalize asset paths to relative `./assets/...` so static itch.io / Electron builds
 * configured with `base=./` resolve identically to dev server builds.
 */
export function normalizeEntityAssetPath(basePath: string): string {
  const trimmed = basePath.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('./')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `.${trimmed}`;
  }
  return `./${trimmed}`;
}

/**
 * Hardened Phase 5 Multi-Atlas Sprite Controller (PixiJS v8).
 *
 * Keeps Diffuse (Albedo), Normal, and Emissive/Occluder AnimatedSprites frame-locked,
 * supports HDR `meta.emissiveScale`, South Park zero-emissive safety, Reduced Flashing
 * attenuation, visibility/flip sync, and automatic `vectorBevel.frag` normal fallback.
 */
export class SyncedAnimatedSprite {
  public readonly albedoSprite: AnimatedSprite;
  public readonly normalSprite?: AnimatedSprite;
  public readonly emissiveSprite?: AnimatedSprite;
  public readonly occluderSprite?: AnimatedSprite;
  public readonly emissiveScale: number;

  private currentAnim = '';
  private emissiveEnabled = true;
  private emissiveAlphaScale = 1.0;

  constructor(
    bundle: SyncedAssetBundle,
    initialAnimation: string,
    layers: RenderLayerTargets,
    options?: SyncedSpriteOptions,
  ) {
    const diffuseFrames = bundle.diffuse.animations[initialAnimation];
    if (!diffuseFrames || diffuseFrames.length === 0) {
      throw new Error(`Animation "${initialAnimation}" not found in "${bundle.id}" diffuse spritesheet.`);
    }

    this.currentAnim = initialAnimation;
    this.emissiveScale = bundle.meta.emissiveScale;
    const ax = options?.anchorX ?? 0.5;
    const ay = options?.anchorY ?? 0.5;

    // 1. Albedo / Diffuse layer
    this.albedoSprite = new AnimatedSprite(diffuseFrames);
    this.albedoSprite.anchor.set(ax, ay);
    layers.albedoContainer.addChild(this.albedoSprite);

    // 2. Normal layer (baked normal atlas, or optional procedural vectorBevel fallback)
    const normalFrames = bundle.normal?.animations[initialAnimation];
    if (normalFrames && normalFrames.length > 0) {
      this.normalSprite = new AnimatedSprite(normalFrames);
      this.normalSprite.anchor.set(ax, ay);
      layers.normalContainer.addChild(this.normalSprite);
    } else if (options?.useVectorBevelFallback) {
      const size = options.bevelSize ?? 256;
      this.normalSprite = new AnimatedSprite(diffuseFrames);
      this.normalSprite.anchor.set(ax, ay);
      this.normalSprite.filters = [createVectorBevelFilter(size, size)];
      layers.normalContainer.addChild(this.normalSprite);
    }

    // 3. Solid black occluder silhouette (always blocks Radiance Cascades rays)
    this.occluderSprite = new AnimatedSprite(diffuseFrames);
    this.occluderSprite.anchor.set(ax, ay);
    this.occluderSprite.tint = 0x000000;
    layers.emissiveOccluderContainer.addChild(this.occluderSprite);

    // 4. Optional emissive overlay (renders bright glow into GI; hidden in South Park Mode)
    const emissiveFrames = bundle.emissive?.animations[initialAnimation];
    if (emissiveFrames && emissiveFrames.length > 0) {
      this.emissiveSprite = new AnimatedSprite(emissiveFrames);
      this.emissiveSprite.anchor.set(ax, ay);
      this.emissiveSprite.blendMode = 'add';
      layers.emissiveOccluderContainer.addChild(this.emissiveSprite);
    }

    this.albedoSprite.onFrameChange = (currentFrame: number) => {
      if (this.normalSprite && currentFrame < this.normalSprite.totalFrames) {
        this.normalSprite.gotoAndStop(currentFrame);
      }
      if (this.occluderSprite && currentFrame < this.occluderSprite.totalFrames) {
        this.occluderSprite.gotoAndStop(currentFrame);
      }
      if (this.emissiveSprite && currentFrame < this.emissiveSprite.totalFrames) {
        this.emissiveSprite.gotoAndStop(currentFrame);
      }
    };
  }

  public static async loadBundle(
    basePath: string,
    entityId = basePath,
  ): Promise<SyncedAssetBundle> {
    const normalized = normalizeEntityAssetPath(basePath);
    const diffuse = await Assets.load<Spritesheet>(`${normalized}/diffuse.json`);

    let normal: Spritesheet | undefined;
    let emissive: Spritesheet | undefined;
    let emissiveScale = 1.0;
    let directions = 1;
    let normalSpace = 'camera-y-down';

    const diffuseMeta = diffuse.data?.meta as Record<string, unknown> | undefined;
    if (typeof diffuseMeta?.directions === 'number') {
      directions = diffuseMeta.directions;
    }

    try {
      normal = await Assets.load<Spritesheet>(`${normalized}/normal.json`);
      const nMeta = normal.data?.meta as Record<string, unknown> | undefined;
      if (typeof nMeta?.normalSpace === 'string') {
        normalSpace = nMeta.normalSpace;
      }
    } catch {
      normal = undefined;
    }

    try {
      emissive = await Assets.load<Spritesheet>(`${normalized}/emissive.json`);
      const eMeta = emissive.data?.meta as Record<string, unknown> | undefined;
      if (typeof eMeta?.emissiveScale === 'number' && Number.isFinite(eMeta.emissiveScale)) {
        emissiveScale = Math.max(1.0, Math.min(8.0, eMeta.emissiveScale));
      }
    } catch {
      emissive = undefined;
    }

    return {
      id: entityId,
      basePath: normalized,
      diffuse,
      normal,
      emissive,
      meta: { emissiveScale, directions, normalSpace },
    };
  }

  /** Strict South Park / mode toggle for emissive output without affecting occlusion. */
  public setEmissiveEnabled(enabled: boolean): void {
    this.emissiveEnabled = enabled;
    if (this.emissiveSprite) {
      this.emissiveSprite.visible = enabled && this.albedoSprite.visible;
    }
  }

  /** Reduced Flashing attenuation scalar (0..1) applied cleanly to emissive pass. */
  public setEmissiveAlpha(scale: number): void {
    this.emissiveAlphaScale = Math.max(0, Math.min(1, scale));
    if (this.emissiveSprite) {
      this.emissiveSprite.alpha = this.albedoSprite.alpha * this.emissiveAlphaScale;
    }
  }

  public syncTransform(
    x: number,
    y: number,
    rotation = 0,
    scaleX = 1,
    scaleY = 1,
    alpha = 1,
    visible = true,
  ): void {
    this.albedoSprite.position.set(x, y);
    this.albedoSprite.rotation = rotation;
    this.albedoSprite.scale.set(scaleX, scaleY);
    this.albedoSprite.alpha = alpha;
    this.albedoSprite.visible = visible;

    if (this.normalSprite) {
      this.normalSprite.position.set(x, y);
      this.normalSprite.rotation = rotation;
      this.normalSprite.scale.set(scaleX, scaleY);
      this.normalSprite.alpha = alpha;
      this.normalSprite.visible = visible;
    }

    if (this.occluderSprite) {
      this.occluderSprite.position.set(x, y);
      this.occluderSprite.rotation = rotation;
      this.occluderSprite.scale.set(scaleX, scaleY);
      this.occluderSprite.alpha = alpha;
      this.occluderSprite.visible = visible;
    }

    if (this.emissiveSprite) {
      this.emissiveSprite.position.set(x, y);
      this.emissiveSprite.rotation = rotation;
      this.emissiveSprite.scale.set(scaleX, scaleY);
      this.emissiveSprite.alpha = alpha * this.emissiveAlphaScale;
      this.emissiveSprite.visible = visible && this.emissiveEnabled;
    }
  }

  public playAnimation(
    bundle: SyncedAssetBundle,
    animationName: string,
    animationSpeed = 0.25,
    loop = true,
  ): void {
    if (this.currentAnim === animationName && this.albedoSprite.playing) {
      return;
    }

    const frames = bundle.diffuse.animations[animationName];
    if (!frames || frames.length === 0) return;

    this.currentAnim = animationName;
    this.albedoSprite.textures = frames;
    this.albedoSprite.animationSpeed = animationSpeed;
    this.albedoSprite.loop = loop;

    if (this.normalSprite) {
      const nFrames = bundle.normal?.animations[animationName];
      if (nFrames && nFrames.length > 0) {
        this.normalSprite.textures = nFrames;
      } else if (!bundle.normal) {
        this.normalSprite.textures = frames;
      }
    }

    if (this.occluderSprite) {
      this.occluderSprite.textures = frames;
    }

    if (this.emissiveSprite) {
      const eFrames = bundle.emissive?.animations[animationName];
      if (eFrames && eFrames.length > 0) {
        this.emissiveSprite.textures = eFrames;
        this.emissiveSprite.visible = this.emissiveEnabled && this.albedoSprite.visible;
      } else {
        this.emissiveSprite.visible = false;
      }
    }

    this.albedoSprite.gotoAndPlay(0);
    this.normalSprite?.gotoAndStop(0);
    this.occluderSprite?.gotoAndStop(0);
    this.emissiveSprite?.gotoAndStop(0);
  }

  public destroy(): void {
    this.albedoSprite.destroy();
    this.normalSprite?.destroy();
    this.occluderSprite?.destroy();
    this.emissiveSprite?.destroy();
  }
}
