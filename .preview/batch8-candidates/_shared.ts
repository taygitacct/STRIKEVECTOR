/**
 * Batch 8 shared bespoke-drawer toolkit — mirrors the crisp voxel-bevel +
 * `#0d111b` outline style of Bowser / Metal Sonic / Hollow Knight / Batch 7,
 * and adds the material-shading layers the Batch 8 species showcase:
 * metallic specular strips (env mapping), glass transparency + refraction
 * glints, emissive glow gradients, phase-animated FX, and double-outline rims.
 *
 * Invariants: 68x66 bbox, bottom-center anchor (0,26), symmetric around x=0,
 * frozen preview pose at t=0.13, palette-driven with shiny-aware colors.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from '../../src/game/vectormonSpritesExtra';

export type { BespokeSpriteDrawer, ExtraSpritePalette };

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  if (c.length < 6) return [120, 120, 120];
  return [
    parseInt(c.slice(0, 2), 16) || 0,
    parseInt(c.slice(2, 4), 16) || 0,
    parseInt(c.slice(4, 6), 16) || 0,
  ];
}

export function adj(hex: string, f: number, add = 0): string {
  const [r, g, b] = parseHex(hex);
  return `#${clampByte(r * f + add).toString(16).padStart(2, '0')}${clampByte(g * f + add).toString(16).padStart(2, '0')}${clampByte(b * f + add).toString(16).padStart(2, '0')}`;
}

export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return `#${clampByte(ar + (br - ar) * t).toString(16).padStart(2, '0')}${clampByte(ag + (bg - ag) * t).toString(16).padStart(2, '0')}${clampByte(ab + (bb - ab) * t).toString(16).padStart(2, '0')}`;
}

export function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Integer-snapped beveled voxel block with crisp dark outline + top-left lit rim. */
export function vbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  outline = '#0d111b',
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  if (outline) {
    ctx.fillStyle = outline;
    ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  }
  ctx.fillStyle = base;
  ctx.fillRect(ix, iy, iw, ih);
  if (iw >= 3 && ih >= 3) {
    ctx.fillStyle = adj(base, 1.28, 12);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillRect(ix, iy, 1, ih);
    ctx.fillStyle = adj(base, 0.66);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

/** Voxel block with a vertical metallic env-map gradient (sky→horizon→ground bands). */
export function metalBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  outline = '#0d111b',
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  if (outline) {
    ctx.fillStyle = outline;
    ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  }
  const g = ctx.createLinearGradient(0, iy, 0, iy + ih);
  g.addColorStop(0, adj(base, 1.45, 24)); // sky reflection band
  g.addColorStop(0.42, base);
  g.addColorStop(0.52, adj(base, 0.62)); // horizon dark band
  g.addColorStop(1, adj(base, 1.1, 8)); // ground bounce band
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  // Chrome specular streak
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(ix, iy + Math.max(1, Math.round(ih * 0.16)), iw, 1);
}

/** Translucent glass voxel block with rim light, inner refraction, and glint. */
export function glassBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tint: string,
  outline = '#0d111b',
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  ctx.save();
  ctx.fillStyle = outline;
  ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  ctx.globalAlpha = 0.62;
  const g = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  g.addColorStop(0, mix(tint, '#ffffff', 0.55));
  g.addColorStop(0.5, tint);
  g.addColorStop(1, adj(tint, 0.55));
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.globalAlpha = 0.85;
  // Rim light + inner refraction edge
  ctx.fillStyle = mix(tint, '#ffffff', 0.75);
  ctx.fillRect(ix, iy, iw, 1);
  ctx.fillRect(ix, iy, 1, ih);
  ctx.fillStyle = mix(tint, '#7dd3fc', 0.5);
  ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  // Diagonal glint streaks
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ix + 1, iy + 1, Math.max(1, Math.round(iw * 0.28)), 1);
  ctx.fillRect(ix + 2, iy + 2, 1, Math.max(1, Math.round(ih * 0.3)));
  ctx.restore();
}

/** Organic gradient block (soft top light, saturated bottom). */
export function organicBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  outline = '#0d111b',
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  if (outline) {
    ctx.fillStyle = outline;
    ctx.fillRect(ix - 1, iy - 1, iw + 2, ih + 2);
  }
  const g = ctx.createLinearGradient(0, iy, 0, iy + ih);
  g.addColorStop(0, adj(base, 1.3, 14));
  g.addColorStop(1, adj(base, 0.78));
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  if (iw >= 3 && ih >= 3) {
    ctx.fillStyle = adj(base, 1.4, 20);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillRect(ix, iy, 1, ih);
    ctx.fillStyle = adj(base, 0.62);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

export function poly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  outline = '#0d111b',
  lineW = 1.5,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
}

/** Poly with a vertical energy-gradient fill (used for energy wings/blades/flames). */
export function energyPoly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  topColor: string,
  bottomColor: string,
  yTop: number,
  yBottom: number,
  outline = '#0d111b',
  coreColor?: string,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, topColor);
  g.addColorStop(1, bottomColor);
  ctx.fillStyle = g;
  ctx.fill();
  if (coreColor) {
    // Inner emissive core inset
    ctx.save();
    ctx.clip();
    ctx.fillStyle = coreColor;
    ctx.globalAlpha = 0.8;
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 1) {
      const [x0, y0] = pts[i];
      const x = cx + (x0 - cx) * 0.55;
      const y = cy + (y0 - cy) * 0.55;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
}

export function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function stroke(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, w = 1.6): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineJoin = 'miter';
  ctx.stroke();
}

export function groundShadow(
  ctx: CanvasRenderingContext2D,
  rx = 22,
  ry = 6.5,
  y = 26,
  tint?: string,
): void {
  ell(ctx, 0, y, rx, ry, 'rgba(7,10,19,0.36)');
  ell(ctx, 0, y + 1, rx * 0.7, ry * 0.6, 'rgba(7,10,19,0.22)');
  if (tint) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ell(ctx, 0, y - 1, rx * 0.82, ry * 0.55, tint);
    ctx.restore();
  }
}

export function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 0.22,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Shiny-aware sparkle burst matching the engine's drawShinySparkles. */
export function shinySparkles(ctx: CanvasRenderingContext2D, t: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(t * 9);
  const s = pulse > 0.5 ? 2 : 1;
  px(ctx, 18, -28, s * 2 + 1, 1, '#fef08a');
  px(ctx, 18 + s, -28 - s, 1, s * 2 + 1, '#fef08a');
  px(ctx, -22, -16, s * 2 + 1, 1, '#e0f2fe');
  px(ctx, -22 + s, -16 - s, 1, s * 2 + 1, '#e0f2fe');
  px(ctx, 22, 6, 3, 1, '#fde047');
  px(ctx, 23, 5, 1, 3, '#fde047');
}