import { Texture } from 'pixi.js';
import { VECTORMON_SPECIES_MAP } from '../game/vectormonData';
import {
  BESPOKE_SPRITE_COUNT,
  drawVectormonSpriteV2,
  hasBespokeSprite,
} from '../game/vectormonSprites';
import type { FighterAction } from '../game/types';

export { BESPOKE_SPRITE_COUNT, BESPOKE_SPRITE_COUNT as BESPOKE_BOSS_SPRITE_COUNT };

export function hasBespokeBossSprite(bossId: string | null | undefined): boolean {
  if (!bossId) return false;
  return hasBespokeSprite(bossId) && Boolean(VECTORMON_SPECIES_MAP[bossId]);
}

export interface DrawBespokeBossSpriteOptions {
  bossId: string;
  /** World/canvas X center at the character's feet. */
  x: number;
  /** World/canvas Y position of the character's feet (ground contact). */
  y: number;
  facing: 1 | -1;
  /** Effective stick-rig scale (1.0 = ~86px tall). */
  scale: number;
  time: number;
  action?: FighterAction;
  actionProgress?: number;
  runPhase?: number;
  vy?: number;
  isWindup?: boolean;
  flashWhite?: boolean;
  shiny?: boolean;
  isBack?: boolean;
  isPaperCutout?: boolean;
  reducedFlashing?: boolean;
  glowColorHex?: string;
  /** Optional raw sprite scale override (e.g. Boss Gallery frame). */
  rawSpriteScale?: number;
  /** Disable dynamic action tilt/lunge/squash (e.g. clean static gallery framing). */
  staticPose?: boolean;
}

/**
 * Matches the ~66px tall bespoke sprite coordinate space (feet at y=+26, top ~-40)
 * to Stickfighter's procedural rig scale (~86px tall at scale=1.0).
 */
export function effectiveScaleToSpriteScale(effectiveScale: number): number {
  return Math.max(0.45, effectiveScale * 1.38);
}

interface SpriteActionTransform {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotateRad: number;
}

function computeSpriteActionTransform(
  action: FighterAction | undefined,
  actionProgress: number,
  time: number,
  runPhase: number,
  isWindup: boolean,
  reducedFlashing: boolean,
): SpriteActionTransform {
  const p = Math.max(0, Math.min(1, actionProgress));
  if (action === 'light1' || action === 'light2' || action === 'light3' || action === 'heavy' || action === 'special' || action === 'riposte' || action === 'airSlam') {
    const swing = Math.sin(p * Math.PI);
    const heavyMult = action === 'heavy' || action === 'special' || action === 'airSlam' ? 1.45 : 1.0;
    return {
      offsetX: swing * 10 * heavyMult,
      offsetY: -swing * 4 * heavyMult,
      scaleX: 1 + swing * 0.14 * heavyMult,
      scaleY: 1 - swing * 0.08 * heavyMult,
      rotateRad: swing * 0.12 * heavyMult,
    };
  }
  if (action === 'windup' || isWindup) {
    const shake = reducedFlashing ? 0 : Math.sin(time * 42) * 1.8;
    return {
      offsetX: -4 + shake,
      offsetY: 3,
      scaleX: 1.1,
      scaleY: 0.9,
      rotateRad: -0.09,
    };
  }
  if (action === 'powerup') {
    const pulse = reducedFlashing ? 0.5 : 0.5 + Math.sin(time * 14) * 0.5;
    return {
      offsetX: 0,
      offsetY: -4 - pulse * 5,
      scaleX: 1.04 + pulse * 0.05,
      scaleY: 1.06 + pulse * 0.06,
      rotateRad: 0,
    };
  }
  if (action === 'staggered' || action === 'hitstun') {
    const wobble = Math.sin(time * 18) * 0.08;
    return {
      offsetX: -6,
      offsetY: 2,
      scaleX: 0.92,
      scaleY: 1.04,
      rotateRad: -0.18 + wobble,
    };
  }
  if (action === 'dash') {
    return {
      offsetX: 6,
      offsetY: -2,
      scaleX: 1.14,
      scaleY: 0.9,
      rotateRad: 0.16,
    };
  }
  if (action === 'run') {
    const hop = Math.abs(Math.sin(runPhase || time * 9));
    return {
      offsetX: 0,
      offsetY: -hop * 5,
      scaleX: 1 + (1 - hop) * 0.05,
      scaleY: 1 - (1 - hop) * 0.05,
      rotateRad: 0.07,
    };
  }
  if (action === 'jump' || action === 'fall') {
    const stretch = action === 'jump' ? 0.09 : -0.05;
    return {
      offsetX: 0,
      offsetY: 0,
      scaleX: 1 - stretch * 0.6,
      scaleY: 1 + stretch,
      rotateRad: action === 'jump' ? 0.05 : -0.04,
    };
  }
  // Subtle alive idle breathing
  const breath = Math.sin(time * 2.8) * 0.015;
  return {
    offsetX: 0,
    offsetY: 0,
    scaleX: 1 + breath,
    scaleY: 1 - breath,
    rotateRad: 0,
  };
}

let cachedFlashCanvas: HTMLCanvasElement | null = null;
function getFlashScratchCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedFlashCanvas) cachedFlashCanvas = document.createElement('canvas');
  if (cachedFlashCanvas.width !== w) cachedFlashCanvas.width = w;
  if (cachedFlashCanvas.height !== h) cachedFlashCanvas.height = h;
  const ctx = cachedFlashCanvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }
  return cachedFlashCanvas;
}

/**
 * Renders one of the 193 bespoke pixel sprites directly onto any Canvas 2D context,
 * anchored at the character's feet `(x, y)` to match `drawRigToCanvas`.
 * Returns `false` if no bespoke sprite exists for `bossId`.
 */
export function drawBespokeBossSprite(
  ctx: CanvasRenderingContext2D,
  opts: DrawBespokeBossSpriteOptions,
): boolean {
  const sp = VECTORMON_SPECIES_MAP[opts.bossId];
  if (!sp || !hasBespokeSprite(opts.bossId)) return false;

  const spriteScale = opts.rawSpriteScale ?? effectiveScaleToSpriteScale(opts.scale);
  const tr = opts.staticPose
    ? { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, rotateRad: 0 }
    : computeSpriteActionTransform(
        opts.action,
        opts.actionProgress ?? 0,
        opts.time,
        opts.runPhase ?? 0,
        Boolean(opts.isWindup),
        Boolean(opts.reducedFlashing),
      );

  const feetOffset = 26 * spriteScale;

  const drawCore = (targetCtx: CanvasRenderingContext2D, tx: number, ty: number) => {
    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.translate(tx + tr.offsetX * opts.facing, ty + tr.offsetY);
    targetCtx.scale(opts.facing * tr.scaleX, tr.scaleY);
    if (Math.abs(tr.rotateRad) > 0.001) {
      targetCtx.rotate(tr.rotateRad);
    }

    // Subtle non-paper powerup/windup aura ring behind sprite
    if (!opts.isPaperCutout && !opts.reducedFlashing && (opts.action === 'powerup' || opts.isWindup)) {
      const auraHex = opts.isWindup ? '#fb7185' : (opts.glowColorHex || sp.accentHex || '#facc15');
      targetCtx.save();
      targetCtx.globalAlpha = opts.action === 'powerup' ? 0.3 : 0.22;
      targetCtx.fillStyle = auraHex;
      targetCtx.beginPath();
      targetCtx.ellipse(0, -feetOffset * 0.9, 34 * spriteScale * 0.9, 38 * spriteScale * 0.9, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.restore();
    }

    drawVectormonSpriteV2(
      targetCtx,
      sp,
      0,
      -feetOffset,
      spriteScale,
      Boolean(opts.isBack),
      Boolean(opts.shiny),
      opts.time,
    );
    targetCtx.restore();
  };

  if (opts.flashWhite && !opts.reducedFlashing && typeof document !== 'undefined') {
    const pad = Math.ceil(96 * spriteScale);
    const scratch = getFlashScratchCanvas(pad * 2, pad * 2);
    const sCtx = scratch?.getContext('2d');
    if (scratch && sCtx) {
      drawCore(sCtx, pad, pad * 1.45);
      sCtx.save();
      sCtx.globalCompositeOperation = 'source-atop';
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      sCtx.fillRect(0, 0, scratch.width, scratch.height);
      sCtx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(scratch, opts.x - pad, opts.y - pad * 1.45);
      ctx.restore();
      return true;
    }
  }

  drawCore(ctx, opts.x, opts.y);
  return true;
}

// ---------------------------------------------------------------------------
// PixiJS v8 Texture Cache (for Core Stickfighter WebGL2 gameplay in engine.ts)
// ---------------------------------------------------------------------------

export interface BespokeBossPixiFrames {
  frames: [Texture, Texture];
  occluderFrames: [Texture, Texture];
  /** Anchor matching sprite feet inside the square raster canvas. */
  anchorX: number;
  anchorY: number;
  /** World height (px) per canvas unit when boss.scale === 1. */
  baseScale: number;
}

const pixiFrameCache = new Map<string, BespokeBossPixiFrames | null>();
const RASTER_SIZE = 256;
const RASTER_DRAW_SCALE = 2.75;
const RASTER_CENTER_X = RASTER_SIZE / 2;
const RASTER_FEET_Y = Math.round(RASTER_SIZE * 0.84);

function renderFrameCanvas(bossId: string, time: number, solidBlack: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const sp = VECTORMON_SPECIES_MAP[bossId];
  if (!sp || !hasBespokeSprite(bossId)) return null;

  const canvas = document.createElement('canvas');
  canvas.width = RASTER_SIZE;
  canvas.height = RASTER_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = false;
  const feetOffset = 26 * RASTER_DRAW_SCALE;
  drawVectormonSpriteV2(ctx, sp, RASTER_CENTER_X, RASTER_FEET_Y - feetOffset, RASTER_DRAW_SCALE, false, false, time);

  if (solidBlack) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, RASTER_SIZE, RASTER_SIZE);
    ctx.restore();
  }
  return canvas;
}

/**
 * Lazily rasterizes a 2-frame crisp pixel-art PixiJS texture pair + black GI
 * occluder pair for any of the 193 bespoke bosses. Zero network fetches — works
 * identically in dev, itch.io static builds, and Electron desktop `.exe`.
 */
export function getBespokeBossPixiFrames(bossId: string): BespokeBossPixiFrames | null {
  if (!hasBespokeBossSprite(bossId)) return null;
  if (pixiFrameCache.has(bossId)) {
    return pixiFrameCache.get(bossId) ?? null;
  }

  const c0 = renderFrameCanvas(bossId, 0.05, false);
  const c1 = renderFrameCanvas(bossId, 0.5, false);
  const o0 = renderFrameCanvas(bossId, 0.05, true);
  const o1 = renderFrameCanvas(bossId, 0.5, true);
  if (!c0 || !c1 || !o0 || !o1) {
    pixiFrameCache.set(bossId, null);
    return null;
  }

  const t0 = Texture.from(c0);
  const t1 = Texture.from(c1);
  const ot0 = Texture.from(o0);
  const ot1 = Texture.from(o1);
  t0.source.scaleMode = 'nearest';
  t1.source.scaleMode = 'nearest';
  ot0.source.scaleMode = 'nearest';
  ot1.source.scaleMode = 'nearest';

  const result: BespokeBossPixiFrames = {
    frames: [t0, t1],
    occluderFrames: [ot0, ot1],
    anchorX: 0.5,
    anchorY: RASTER_FEET_Y / RASTER_SIZE,
    baseScale: 0.56,
  };
  pixiFrameCache.set(bossId, result);
  return result;
}
