/**
 * Shared cel-shaded pixel drawing primitives for high-detail 68x66 Vectormon sprites.
 * Extracted from the Emiru & Ironmouse (Batch 10) standard so upgraded creator sprites
 * share identical outlines, shading math, shadows, and aura polish with zero duplication.
 */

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

export function spAdj(hex: string, f: number, add = 0): string {
  const [r, g, b] = parseHex(hex);
  return `#${clampByte(r * f + add).toString(16).padStart(2, '0')}${clampByte(g * f + add).toString(16).padStart(2, '0')}${clampByte(b * f + add).toString(16).padStart(2, '0')}`;
}

export function spMix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return `#${clampByte(ar + (br - ar) * t).toString(16).padStart(2, '0')}${clampByte(ag + (bg - ag) * t).toString(16).padStart(2, '0')}${clampByte(ab + (bb - ab) * t).toString(16).padStart(2, '0')}`;
}

export function spPx(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function spVbox(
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
  if (ih >= 3) {
    ctx.fillStyle = spAdj(base, 1.18, 12);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillStyle = spAdj(base, 0.72);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
  }
  if (iw >= 4) {
    ctx.fillStyle = spAdj(base, 1.1, 6);
    ctx.fillRect(ix, iy, 1, ih - 1);
    ctx.fillStyle = spAdj(base, 0.78);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

export function spPoly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string,
  outline: string | null = '#0d111b',
  lineWidth = 1.2,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i]![0], pts[i]![1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function spEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  outline: string | null = '#0d111b',
  lineWidth = 1,
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function spLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1.4,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function spGroundShadow(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  y: number,
  glow: string,
): void {
  ctx.save();
  ctx.globalAlpha = 0.42;
  spEllipse(ctx, 0, y, rx, ry, '#05070d', null);
  ctx.globalAlpha = 0.16;
  spEllipse(ctx, 0, y, rx * 1.16, ry * 1.25, glow, null);
  ctx.restore();
}

export function spGlowAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha: number,
): void {
  const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function spFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  const i = r * 0.32;
  spPoly(
    ctx,
    [
      [cx, cy - r],
      [cx + i, cy - i],
      [cx + r, cy],
      [cx + i, cy + i],
      [cx, cy + r],
      [cx - i, cy + i],
      [cx - r, cy],
      [cx - i, cy - i],
    ],
    color,
    null,
  );
}
