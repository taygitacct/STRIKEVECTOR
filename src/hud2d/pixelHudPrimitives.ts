/**
 * HD-2D Overhaul — Phase 5 PixiJS v8 Crisp Pixel HUD Primitives
 * (`src/hud2d/pixelHudPrimitives.ts`)
 *
 * Generates procedural `24×24` 9-slice frame textures directly on Canvas
 * (zero external PNG URLs / zero 404s, `scaleMode = 'nearest'`), builds
 * integer-snapped `NineSliceSprite` panels, lays out the `6+6` weapon/passive
 * slot tray, and renders crisp Pass 2 cinema letterbox bars immune to DoF/bloom.
 */

import { Graphics, NineSliceSprite, Texture } from 'pixi.js';

export type NineSliceStyleId = 'dialogue' | 'system' | 'danger';

const FRAME_PALETTES: Readonly<
  Record<NineSliceStyleId, { outer: string; innerBorder: string; highlight: string; fill: string }>
> = {
  dialogue: {
    outer: '#020617',
    innerBorder: '#38bdf8',
    highlight: '#e0f2fe',
    fill: '#0b1222',
  },
  system: {
    outer: '#020617',
    innerBorder: '#64748b',
    highlight: '#cbd5e1',
    fill: '#0f172a',
  },
  danger: {
    outer: '#1a060b',
    innerBorder: '#f43f5e',
    highlight: '#ffe4e6',
    fill: '#230b14',
  },
};

const textureCache = new Map<NineSliceStyleId, Texture>();

/**
 * Create (and cache) a crisp `24×24` procedural pixel-art 9-slice frame texture
 * with `8px` corner bevels and `scaleMode = 'nearest'`.
 */
export function createNineSliceFrameTexture(style: NineSliceStyleId = 'dialogue'): Texture {
  const cached = textureCache.get(style);
  if (cached) return cached;

  const pal = FRAME_PALETTES[style];
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    // Outer beveled rim
    ctx.fillStyle = pal.outer;
    ctx.fillRect(0, 0, 24, 24);
    // Inner dark fill
    ctx.fillStyle = pal.fill;
    ctx.fillRect(2, 2, 20, 20);
    // Crisp 1px inner border
    ctx.strokeStyle = pal.innerBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(1.5, 1.5, 21, 21);
    // Single-pixel corner rivets for unmistakable retro-modern HD-2D framing
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(2, 2, 2, 2);
    ctx.fillRect(20, 2, 2, 2);
    ctx.fillRect(2, 20, 2, 2);
    ctx.fillRect(20, 20, 2, 2);
  }

  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  textureCache.set(style, tex);
  return tex;
}

/** Instantiate an integer-snapped PixiJS v8 `NineSliceSprite` dialog/panel box. */
export function createPixelDialogBox(
  style: NineSliceStyleId,
  width: number,
  height: number,
  alpha = 0.92,
): NineSliceSprite {
  const sprite = new NineSliceSprite({
    texture: createNineSliceFrameTexture(style),
    leftWidth: 8,
    topHeight: 8,
    rightWidth: 8,
    bottomHeight: 8,
  });
  sprite.width = Math.max(16, Math.round(width));
  sprite.height = Math.max(16, Math.round(height));
  sprite.alpha = alpha;
  return sprite;
}

export interface SlotTrayRect {
  readonly row: 'weapon' | 'passive';
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/**
 * Integer-snapped `2×6` weapon + passive slot tray layout positioned safely inside
 * viewport bounds across `1280×720`, `1920×1080`, `21:9`, and mobile screens.
 */
export function layoutSixPlusSixTray(
  viewportWidth: number,
  viewportHeight: number,
  uiScale: number,
): SlotTrayRect[] {
  const scale = Math.max(1, Math.round(uiScale));
  const slotSize = Math.round(Math.min(34, 14 * scale + 6));
  const gap = Math.max(3, scale + 2);
  const marginX = Math.max(10, Math.round(12 * (scale * 0.6)));
  const topY = Math.min(Math.max(66, Math.round(viewportHeight * 0.1)), 110);
  const rects: SlotTrayRect[] = [];

  for (let i = 0; i < 6; i += 1) {
    const x = Math.round(marginX + i * (slotSize + gap));
    if (x + slotSize > viewportWidth - 8) break;
    rects.push({ row: 'weapon', index: i, x, y: topY, size: slotSize });
    rects.push({ row: 'passive', index: i, x, y: topY + slotSize + gap, size: slotSize });
  }
  return rects;
}

/**
 * Draw slim matte cinema letterbox bars in PixiJS Pass 2 (immune to Pass 1 bloom/DoF).
 */
export function renderLetterboxBars(
  graphics: Graphics,
  viewportWidth: number,
  viewportHeight: number,
  letterboxRatio: number,
): void {
  graphics.clear();
  if (!Number.isFinite(letterboxRatio) || letterboxRatio <= 0.001) return;
  const clamped = Math.min(0.18, Math.max(0, letterboxRatio));
  const barH = Math.round(viewportHeight * clamped);
  if (barH < 1) return;
  graphics.rect(0, 0, viewportWidth, barH).fill({ color: 0x02040a, alpha: 0.96 });
  graphics.rect(0, viewportHeight - barH, viewportWidth, barH).fill({ color: 0x02040a, alpha: 0.96 });
}
