import { CanvasSource, Container, MeshRope, Point, Texture } from 'pixi.js';

export type RibbonKind = 'slash' | 'projectile';

interface PooledRibbon {
  rope: MeshRope;
  points: Point[];
}

const SLASH_NODE_COUNT = 8;
const PROJ_NODE_COUNT = 4;
const SLASH_WIDTH = 18;
const SLASH_EMISSIVE_WIDTH = 16;
const PROJ_WIDTH = 10;
const PROJ_EMISSIVE_WIDTH = 9;

/**
 * Generates a soft horizontal-tapered gradient texture (bright head -> feathered tail)
 * that can be tinted dynamically for smooth GPU-batched PixiJS v8 MeshRope ribbons.
 * Uses an uncached CanvasSource so destroying the pool never collides with PixiJS Assets cache.
 */
function createRibbonTexture(width = 96, height = 24): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(width, height);
    const data = img.data;
    for (let y = 0; y < height; y++) {
      const ny = (y / (height - 1)) * 2 - 1; // -1..1 across ribbon thickness
      const radial = Math.max(0, 1 - ny * ny);
      for (let x = 0; x < width; x++) {
        // u=0 is newest/tip (bright white core), u=1 is tail (tapers & fades out)
        const u = x / (width - 1);
        const along = Math.pow(1 - u, 1.35);
        const widthProfile = Math.max(0.08, 1 - u * 0.88);
        const cross = Math.abs(ny) <= widthProfile ? 1 - Math.pow(Math.abs(ny) / widthProfile, 1.8) : 0;
        const alpha = Math.max(0, Math.min(1, along * Math.max(radial * 0.35, cross)));
        const idx = (y * width + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const source = new CanvasSource({ resource: canvas });
  return new Texture({ source });
}

/**
 * Zero-allocation pool of PixiJS v8 `MeshRope` ribbons for melee slash arcs,
 * limb motion trails, and glowing projectile ribbons across additive & emissive layers.
 */
export class MeshRopeTrailPool {
  public readonly container = new Container();
  public readonly emissiveContainer = new Container();

  private readonly slashTexture: Texture;
  private readonly emissiveSlashTexture: Texture;
  private readonly projTexture: Texture;
  private readonly emissiveProjTexture: Texture;

  private readonly slashPool: PooledRibbon[] = [];
  private readonly emissiveSlashPool: PooledRibbon[] = [];
  private readonly projPool: PooledRibbon[] = [];
  private readonly emissiveProjPool: PooledRibbon[] = [];

  private slashUsed = 0;
  private emissiveSlashUsed = 0;
  private projUsed = 0;
  private emissiveProjUsed = 0;

  constructor(maxSlashes = 16, maxProjectiles = 24) {
    this.container.label = 'meshRopeTrails';
    this.container.blendMode = 'add';
    this.emissiveContainer.label = 'meshRopeEmissiveTrails';

    // Match each texture's height to its MeshRope width so PixiJS v8 MeshRope._render()
    // never detects a width mismatch and rebuilds rope geometry every frame.
    this.slashTexture = createRibbonTexture(96, SLASH_WIDTH);
    this.emissiveSlashTexture = createRibbonTexture(96, SLASH_EMISSIVE_WIDTH);
    this.projTexture = createRibbonTexture(64, PROJ_WIDTH);
    this.emissiveProjTexture = createRibbonTexture(64, PROJ_EMISSIVE_WIDTH);

    for (let i = 0; i < maxSlashes; i++) {
      this.slashPool.push(this.makeRibbon(this.slashTexture, SLASH_NODE_COUNT, SLASH_WIDTH, this.container));
      this.emissiveSlashPool.push(
        this.makeRibbon(
          this.emissiveSlashTexture,
          SLASH_NODE_COUNT,
          SLASH_EMISSIVE_WIDTH,
          this.emissiveContainer,
        ),
      );
    }

    for (let i = 0; i < maxProjectiles; i++) {
      this.projPool.push(this.makeRibbon(this.projTexture, PROJ_NODE_COUNT, PROJ_WIDTH, this.container));
      this.emissiveProjPool.push(
        this.makeRibbon(
          this.emissiveProjTexture,
          PROJ_NODE_COUNT,
          PROJ_EMISSIVE_WIDTH,
          this.emissiveContainer,
        ),
      );
    }
  }

  private makeRibbon(
    texture: Texture,
    nodeCount: number,
    width: number,
    parent: Container,
  ): PooledRibbon {
    const points: Point[] = [];
    for (let i = 0; i < nodeCount; i++) {
      points.push(new Point(0, 0));
    }
    const rope = new MeshRope({
      texture,
      points,
      textureScale: 0,
      width,
    });
    rope.visible = false;
    rope.autoUpdate = true;
    parent.addChild(rope);
    return { rope, points };
  }

  public beginFrame(): void {
    this.slashUsed = 0;
    this.emissiveSlashUsed = 0;
    this.projUsed = 0;
    this.emissiveProjUsed = 0;
  }

  /**
   * Draw a smooth resampled ribbon along `srcPoints` (index 0 = leading tip).
   * Writes to both the additive trail layer and the emissive GI layer when `mirrorEmissive` is true.
   */
  public drawRibbon(
    srcPoints: readonly { x: number; y: number }[],
    color: number,
    alpha: number,
    kind: RibbonKind = 'slash',
    mirrorEmissive = true,
  ): void {
    if (srcPoints.length < 2 || alpha <= 0.02) return;

    const mainPool = kind === 'slash' ? this.slashPool : this.projPool;
    const usedIdx = kind === 'slash' ? this.slashUsed : this.projUsed;
    if (usedIdx < mainPool.length) {
      this.populateRibbon(mainPool[usedIdx], srcPoints, color, alpha);
      if (kind === 'slash') this.slashUsed++;
      else this.projUsed++;
    }

    if (mirrorEmissive) {
      const emPool = kind === 'slash' ? this.emissiveSlashPool : this.emissiveProjPool;
      const emIdx = kind === 'slash' ? this.emissiveSlashUsed : this.emissiveProjUsed;
      if (emIdx < emPool.length) {
        this.populateRibbon(emPool[emIdx], srcPoints, color, Math.min(1, alpha * 1.1));
        if (kind === 'slash') this.emissiveSlashUsed++;
        else this.emissiveProjUsed++;
      }
    }
  }

  /** Convenience helper to draw a straight velocity-aligned ribbon for bullets/beams/bolts. */
  public drawSegmentRibbon(
    headX: number,
    headY: number,
    tailX: number,
    tailY: number,
    color: number,
    alpha: number,
    mirrorEmissive = true,
  ): void {
    const midX = (headX + tailX) * 0.5;
    const midY = (headY + tailY) * 0.5;
    this.drawRibbon(
      [
        { x: headX, y: headY },
        { x: midX, y: midY },
        { x: tailX, y: tailY },
      ],
      color,
      alpha,
      'projectile',
      mirrorEmissive,
    );
  }

  private populateRibbon(
    entry: PooledRibbon,
    srcPoints: readonly { x: number; y: number }[],
    color: number,
    alpha: number,
  ): void {
    const dst = entry.points;
    const dstCount = dst.length;
    const srcMax = srcPoints.length - 1;

    for (let i = 0; i < dstCount; i++) {
      const t = i / (dstCount - 1);
      const scaled = t * srcMax;
      const i0 = Math.floor(scaled);
      const i1 = Math.min(srcMax, i0 + 1);
      const frac = scaled - i0;
      const p0 = srcPoints[i0];
      const p1 = srcPoints[i1];
      dst[i].set(p0.x + (p1.x - p0.x) * frac, p0.y + (p1.y - p0.y) * frac);
    }

    entry.rope.tint = color;
    entry.rope.alpha = Math.max(0, Math.min(1, alpha));
    entry.rope.visible = true;
  }

  public endFrame(): void {
    for (let i = this.slashUsed; i < this.slashPool.length; i++) {
      this.slashPool[i].rope.visible = false;
    }
    for (let i = this.emissiveSlashUsed; i < this.emissiveSlashPool.length; i++) {
      this.emissiveSlashPool[i].rope.visible = false;
    }
    for (let i = this.projUsed; i < this.projPool.length; i++) {
      this.projPool[i].rope.visible = false;
    }
    for (let i = this.emissiveProjUsed; i < this.emissiveProjPool.length; i++) {
      this.emissiveProjPool[i].rope.visible = false;
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
    this.emissiveContainer.destroy({ children: true });
    this.slashTexture.destroy(true);
    this.emissiveSlashTexture.destroy(true);
    this.projTexture.destroy(true);
    this.emissiveProjTexture.destroy(true);
  }
}
