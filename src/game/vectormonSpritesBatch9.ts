/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack VIII (Batch 9: +25 Species)
 * Expands total bespoke 1:1 pixel sprite coverage from 168 -> 193 / 324 across:
 *   - Dragon Ball (6): Piccolo Jr., Moro, Super 17, Cumber, Ultimate Hearts, General Rilldo
 *   - Hellaverse (6): Valentino, Velvette, Lute, Striker, Mammon, Asmodeus
 *   - Sega Genesis (3): Death Adder, Shadow Master, Seven Force
 *   - The Matrix (3): Seraph, The Merovingian, Deus Ex Machina
 *   - PlayStation (2): Space Bully Nebulax, Baron Praxis
 *   - Xbox (3): Prophet of Regret, Gargos, The Gravemind
 *   - Homestar Runner (1): Dangeresque
 *   - Chainsaw Man (1): Angel Devil
 * Each design preserves the 68x66 bounding box, bottom-center (0,26) anchor,
 * distinct back-view and shiny palettes, and crisp 1x silhouette readability.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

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

function adj(hex: string, f: number, add = 0): string {
  const [r, g, b] = parseHex(hex);
  return `#${clampByte(r * f + add).toString(16).padStart(2, '0')}${clampByte(g * f + add).toString(16).padStart(2, '0')}${clampByte(b * f + add).toString(16).padStart(2, '0')}`;
}

function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return `#${clampByte(ar + (br - ar) * t).toString(16).padStart(2, '0')}${clampByte(ag + (bg - ag) * t).toString(16).padStart(2, '0')}${clampByte(ab + (bb - ab) * t).toString(16).padStart(2, '0')}`;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function vbox(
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

function metalBox(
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
  g.addColorStop(0, adj(base, 1.42, 22));
  g.addColorStop(0.45, base);
  g.addColorStop(0.54, adj(base, 0.62));
  g.addColorStop(1, adj(base, 1.1, 8));
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(ix, iy + Math.max(1, Math.round(ih * 0.16)), iw, 1);
}

function glassBox(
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
  ctx.globalAlpha = 0.64;
  const g = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  g.addColorStop(0, mix(tint, '#ffffff', 0.52));
  g.addColorStop(0.5, tint);
  g.addColorStop(1, adj(tint, 0.55));
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ix + 1, iy + 1, Math.max(1, Math.round(iw * 0.3)), 1);
  ctx.fillRect(ix + 1, iy + 2, 1, Math.max(1, Math.round(ih * 0.32)));
  ctx.restore();
}

function organicBox(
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
  g.addColorStop(0, adj(base, 1.28, 12));
  g.addColorStop(1, adj(base, 0.78));
  ctx.fillStyle = g;
  ctx.fillRect(ix, iy, iw, ih);
  if (iw >= 3 && ih >= 3) {
    ctx.fillStyle = adj(base, 1.38, 16);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillStyle = adj(base, 0.62);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
  }
}

function poly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  outline = '#0d111b',
  lineW = 1.4,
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

function energyPoly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  topColor: string,
  bottomColor: string,
  yTop: number,
  yBottom: number,
  outline = '#0d111b',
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
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function stroke(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, w = 1.5): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function groundShadow(ctx: CanvasRenderingContext2D, rx = 20, ry = 5.5, y = 26, tint?: string): void {
  ell(ctx, 0, y, rx, ry, 'rgba(7,10,19,0.36)');
  ell(ctx, 0, y + 1, rx * 0.68, ry * 0.56, 'rgba(7,10,19,0.2)');
  if (tint) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ell(ctx, 0, y - 1, rx * 0.78, ry * 0.52, tint);
    ctx.restore();
  }
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 0.24): void {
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

// ---------------------------------------------------------------------------
// 1. DRAGON BALL (6): Piccolo Jr., Moro, Super 17, Cumber, Ultimate Hearts, Rilldo
// ---------------------------------------------------------------------------

const drawPiccoloJr: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.1) * 1.1);
  const sway = Math.sin(t * 2.4) * 2.2;
  const antBob = Math.sin(t * 4.8) * 1.2;
  const skin = pal.shiny ? '#fbbf24' : '#4ade80';
  const skinMid = pal.shiny ? '#d97706' : '#22c55e';
  const skinDeep = pal.shiny ? '#92400e' : '#15803d';
  const patch = pal.shiny ? '#fef08a' : '#f9a8d4';
  const patchLine = pal.shiny ? '#b45309' : '#be185d';
  const gi = pal.shiny ? '#1e3a8a' : '#6d28d9';
  const giDeep = pal.shiny ? '#172554' : '#4c1d95';
  const giLite = pal.shiny ? '#3b82f6' : '#8b5cf6';
  const cape = pal.shiny ? '#fef3c7' : '#f8fafc';
  const capeShade = pal.shiny ? '#e5d19b' : '#cbd5e1';
  const capeDeep = pal.shiny ? '#b89f65' : '#94a3b8';
  const sash = pal.shiny ? '#06b6d4' : '#dc2626';
  const sashDeep = pal.shiny ? '#0e7490' : '#991b1b';
  const boot = pal.shiny ? '#1e293b' : '#78350f';
  const bootTrim = pal.shiny ? '#38bdf8' : '#b45309';
  const ki = pal.shiny ? '#38bdf8' : '#facc15';
  const kiCore = '#fef9c3';

  // ---- Ground shadow + Demon Clan green aura pool ----
  groundShadow(ctx, 22, 5.5, 26, skinMid);
  glow(ctx, 0, 2 + b, 24, pal.shiny ? '#38bdf8' : '#22c55e', 0.16);

  // ---- Subtle rising ki embers behind silhouette ----
  for (let i = 0; i < 4; i += 1) {
    const phase = (t * 0.9 + i * 0.25) % 1;
    const ex = (i % 2 === 0 ? -1 : 1) * (15 + (i * 3) % 7) + Math.sin(t * 3 + i) * 1.5;
    const ey = 22 - phase * 46;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.55;
    px(ctx, ex, ey, 2, 3, i % 2 === 0 ? skin : ki);
    ctx.restore();
  }

  // ---- Rear billowing weighted white cape (always wraps wide behind shoulders) ----
  poly(
    ctx,
    [
      [-14, -10 + b],
      [14, -10 + b],
      [22 + sway * 0.5, 4 + b],
      [24 + sway, 21 + b],
      [11 + sway * 0.6, 23 + b],
      [0, 22 + b],
      [-12 + sway * 0.5, 23 + b],
      [-23 + sway * 0.8, 21 + b],
      [-21 + sway * 0.4, 5 + b],
    ],
    cape,
  );
  // Cape inner shadow folds along flanks
  poly(
    ctx,
    [
      [-15, -4 + b],
      [-10, -4 + b],
      [-15 + sway * 0.6, 21 + b],
      [-21 + sway * 0.7, 20 + b],
    ],
    capeShade,
    '',
    0,
  );
  poly(
    ctx,
    [
      [10, -4 + b],
      [15, -4 + b],
      [21 + sway * 0.8, 20 + b],
      [15 + sway * 0.6, 21 + b],
    ],
    capeShade,
    '',
    0,
  );
  // Crisp cape bottom hem dark band
  stroke(
    ctx,
    [
      [-22 + sway * 0.8, 20 + b],
      [-11 + sway * 0.5, 22 + b],
      [0, 21 + b],
      [11 + sway * 0.6, 22 + b],
      [23 + sway, 20 + b],
    ],
    capeDeep,
    1.2,
  );

  // ---- Legs: baggy Demon Clan purple hakama trousers + folded cloth pleats ----
  vbox(ctx, -10, 10 + b, 8, 12, gi);
  vbox(ctx, 2, 10 + b, 8, 12, gi);
  px(ctx, -9, 12 + b, 2, 8, giLite); // left thigh highlight
  px(ctx, 3, 12 + b, 2, 8, giLite); // right thigh highlight
  px(ctx, -5, 14 + b, 1, 7, giDeep); // pleat crease L
  px(ctx, 6, 14 + b, 1, 7, giDeep); // pleat crease R
  // Gathered trouser cuffs + pointed Namekian boots
  px(ctx, -10, 20 + b, 8, 2, giDeep);
  px(ctx, 2, 20 + b, 8, 2, giDeep);
  poly(ctx, [[-11, 21 + b], [-3, 21 + b], [-3, 26], [-13, 26], [-12, 23 + b]], boot);
  poly(ctx, [[3, 21 + b], [11, 21 + b], [12, 23 + b], [13, 26], [3, 26]], boot);
  px(ctx, -11, 22 + b, 7, 1, bootTrim); // cuff rim L
  px(ctx, 4, 22 + b, 7, 1, bootTrim); // cuff rim R
  px(ctx, -12, 25, 9, 1, '#0d111b'); // sole L
  px(ctx, 3, 25, 9, 1, '#0d111b'); // sole R

  if (!isBack) {
    // ---- Front Torso: deep-V Demon Clan purple gi + dark inner chest shadow ----
    vbox(ctx, -10, -5 + b, 20, 16, gi);
    // V-neck collar revealing Namekian chest ridges & pink upper sternal band
    poly(ctx, [[-5, -5 + b], [5, -5 + b], [0, 3 + b]], giDeep, '#0d111b', 1.1);
    poly(ctx, [[-3, -5 + b], [3, -5 + b], [0, 1 + b]], skinMid, '', 0);
    px(ctx, -2, -4 + b, 4, 1, patch);
    // Angled gi overlap folds + shoulder highlights
    stroke(ctx, [[-5, -5 + b], [2, 6 + b]], giLite, 1.2);
    stroke(ctx, [[5, -5 + b], [0, 3 + b]], '#0d111b', 1.1);
    px(ctx, -9, -3 + b, 2, 10, giLite);
    px(ctx, 7, -3 + b, 2, 10, giDeep);
    // Crimson obi sash + center knot + hanging tails
    vbox(ctx, -10, 8 + b, 20, 4, sash);
    px(ctx, -9, 9 + b, 18, 1, adj(sash, 1.32, 14));
    px(ctx, -9, 11 + b, 18, 1, sashDeep);
    vbox(ctx, -3, 8 + b, 6, 4, adj(sash, 1.1, 8));
    poly(ctx, [[-2, 12 + b], [0, 12 + b], [-3 + sway * 0.25, 19 + b], [-5 + sway * 0.25, 18 + b]], sash);
    poly(ctx, [[0, 12 + b], [3, 12 + b], [5 + sway * 0.3, 18 + b], [2 + sway * 0.3, 19 + b]], sashDeep);

    // ---- Broad weighted white shoulder carapace & clasp drapes ----
    poly(
      ctx,
      [
        [-19, -9 + b],
        [19, -9 + b],
        [21, -2 + b],
        [14, 0 + b],
        [8, -4 + b],
        [-8, -4 + b],
        [-14, 0 + b],
        [-21, -2 + b],
      ],
      cape,
    );
    px(ctx, -18, -8 + b, 36, 2, '#ffffff');
    px(ctx, -19, -3 + b, 8, 1, capeShade);
    px(ctx, 11, -3 + b, 8, 1, capeShade);
    // Draped scarf collar around neck
    poly(ctx, [[-9, -9 + b], [9, -9 + b], [7, -4 + b], [-7, -4 + b]], capeShade);
    stroke(ctx, [[-6, -7 + b], [6, -7 + b]], capeDeep, 1.1);

    // ---- Muscular ridged Namekian arms with iconic pink muscle patches ----
    // Left arm (grounded guard stance)
    organicBox(ctx, -16, -2 + b, 6, 12, skin);
    px(ctx, -15, 0 + b, 4, 4, patch);
    px(ctx, -15, 1 + b, 4, 1, patchLine);
    px(ctx, -15, 3 + b, 4, 1, patchLine);
    vbox(ctx, -16, 8 + b, 6, 3, giDeep); // wrist band
    organicBox(ctx, -15, 11 + b, 5, 4, skinMid); // clenched fist
    // Right arm (raised toward Makankosappo temple / side charge)
    organicBox(ctx, 10, -3 + b, 6, 11, skin);
    px(ctx, 11, -1 + b, 4, 4, patch);
    px(ctx, 11, 0 + b, 4, 1, patchLine);
    px(ctx, 11, 2 + b, 4, 1, patchLine);
    vbox(ctx, 10, 6 + b, 6, 3, giDeep);
    organicBox(ctx, 12, -7 + b, 5, 4, skin); // raised charging hand
  } else {
    // ---- Distinct Back View: full weighted cape pleats & seam spine ----
    poly(
      ctx,
      [
        [-19, -9 + b],
        [19, -9 + b],
        [21, -2 + b],
        [15, 0 + b],
        [-15, 0 + b],
        [-21, -2 + b],
      ],
      cape,
    );
    poly(
      ctx,
      [
        [-15, -4 + b],
        [15, -4 + b],
        [22 + sway, 20 + b],
        [-21 + sway * 0.8, 20 + b],
      ],
      adj(cape, 0.94),
    );
    // Deep back drape creases + collar fold
    stroke(ctx, [[-8, -2 + b], [-13 + sway * 0.5, 19 + b]], capeShade, 1.8);
    stroke(ctx, [[0, -4 + b], [sway * 0.5, 20 + b]], capeDeep, 1.4);
    stroke(ctx, [[8, -2 + b], [14 + sway * 0.7, 19 + b]], capeShade, 1.8);
    px(ctx, -10, -8 + b, 20, 2, capeDeep);
  }

  // ---- Head: Namekian jaw, pointed ears, brow ridge, antennae & wrapped turban ----
  const hy = -20 + b;
  // Pointed ears flanking head
  poly(ctx, [[-8, hy + 5], [-12, hy + 2], [-11, hy + 6], [-8, hy + 8]], skinMid);
  poly(ctx, [[8, hy + 5], [12, hy + 2], [11, hy + 6], [8, hy + 8]], skinMid);
  organicBox(ctx, -8, hy + 1, 16, 12, skin);
  // Jawline shade
  px(ctx, -7, hy + 11, 14, 2, skinDeep);

  if (!isBack) {
    // Fierce furrowed brow ridge + shadowed eye sockets
    poly(ctx, [[-7, hy + 4], [-1, hy + 6], [-1, hy + 8], [-7, hy + 7]], '#0f172a', '', 0);
    poly(ctx, [[7, hy + 4], [1, hy + 6], [1, hy + 8], [7, hy + 7]], '#0f172a', '', 0);
    px(ctx, -6, hy + 6, 4, 2, '#f8fafc');
    px(ctx, 2, hy + 6, 4, 2, '#f8fafc');
    px(ctx, -4, hy + 6, 2, 2, '#0d111b');
    px(ctx, 2, hy + 6, 2, 2, '#0d111b');
    // Stern brow highlight & nose ridge
    px(ctx, -6, hy + 4, 5, 1, skinDeep);
    px(ctx, 1, hy + 4, 5, 1, skinDeep);
    px(ctx, 0, hy + 7, 1, 2, skinDeep);
    // Gritting scowl
    px(ctx, -3, hy + 10, 6, 1, '#0d111b');
    px(ctx, -2, hy + 10, 4, 1, '#f8fafc');
    // Twin bobbing antennae curving forward from forehead
    stroke(ctx, [[-3, hy + 2], [-6, hy - 3 + antBob], [-9, hy - 4 + antBob]], skin, 1.8);
    stroke(ctx, [[3, hy + 2], [6, hy - 3 + antBob], [9, hy - 4 + antBob]], skin, 1.8);
    px(ctx, -10, hy - 5 + antBob, 2, 2, skinDeep);
    px(ctx, 8, hy - 5 + antBob, 2, 2, skinDeep);
  } else {
    px(ctx, -6, hy + 6, 12, 5, skinMid);
    px(ctx, -5, hy + 9, 10, 2, skinDeep);
  }

  // ---- Layered wrapped weighted white turban + crimson crest jewel ----
  poly(
    ctx,
    [
      [-10, hy + 3],
      [-12, hy - 3],
      [-9, hy - 9],
      [0, hy - 11],
      [9, hy - 9],
      [12, hy - 3],
      [10, hy + 3],
    ],
    cape,
  );
  // Diagonal wrap seams
  stroke(ctx, [[-11, hy - 1], [10, hy - 5]], capeShade, 1.3);
  stroke(ctx, [[-10, hy - 5], [11, hy - 1]], capeShade, 1.3);
  px(ctx, -7, hy - 9, 14, 2, '#ffffff'); // crown highlight
  px(ctx, -9, hy + 2, 18, 1, capeDeep); // lower turban shadow
  if (!isBack) {
    // Iconic circular crimson turban clasp/jewel
    ell(ctx, 0, hy - 3, 3.0, 2.6, sash);
    ell(ctx, -0.6, hy - 3.6, 1.0, 0.9, '#fecaca');
    // Small turban cloth tail fluttering behind left ear
    poly(ctx, [[-10, hy], [-15, hy + 4 + sway * 0.4], [-13, hy + 7 + sway * 0.4], [-9, hy + 2]], capeShade);
  } else {
    // Wrapped tail hanging cleanly down center-back
    poly(ctx, [[-4, hy + 2], [4, hy + 2], [6 + sway * 0.3, hy + 10], [-3 + sway * 0.2, hy + 11]], capeShade);
    stroke(ctx, [[-8, hy - 3], [8, hy - 3]], capeDeep, 1.2);
  }

  // ---- Animated Makankosappo golden-lime spiral charge VFX (front view) ----
  if (!isBack) {
    const pulse = 0.8 + 0.25 * Math.sin(t * 10);
    glow(ctx, 16, -8 + b, 11 * pulse, ki, 0.42);
    glow(ctx, 16, -8 + b, 5.5, kiCore, 0.72);
    ell(ctx, 16, -8 + b, 2.8, 2.8, kiCore);
    // Twin spiral arcs hugging the charging orb
    const a1 = t * 6.5;
    stroke(
      ctx,
      [
        [16 + Math.cos(a1) * 5.5, -8 + b + Math.sin(a1) * 3.5],
        [16 + Math.cos(a1 + 1.4) * 6.5, -8 + b + Math.sin(a1 + 1.4) * 4.5],
        [16 + Math.cos(a1 + 2.8) * 5.0, -8 + b + Math.sin(a1 + 2.8) * 3.2],
      ],
      ki,
      1.3,
    );
    if (Math.sin(t * 9) > -0.3) {
      stroke(ctx, [[16, -8 + b], [23, -12 + b], [21, -15 + b]], kiCore, 1.1);
      px(ctx, 25, -4 + b, 2, 2, ki);
    }
  }
};

const drawMoro: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.5) * 1.4);
  const robeSway = Math.sin(t * 2.2) * 2.0;
  const fur = pal.shiny ? '#7c3aed' : '#60a5fa';
  const furMid = pal.shiny ? '#5b21b6' : '#2563eb';
  const furDeep = pal.shiny ? '#3b0764' : '#1e3a8a';
  const robe = pal.shiny ? '#1e1b4b' : '#1d4ed8';
  const robeDeep = pal.shiny ? '#0f172a' : '#1e293b';
  const gold = pal.shiny ? '#fde047' : '#f59e0b';
  const goldLite = '#fef3c7';
  const beard = pal.shiny ? '#e2e8f0' : '#f1f5f9';
  const horn = pal.shiny ? '#e9d5ff' : '#e2e8f0';
  const hornRidge = pal.shiny ? '#6b21a8' : '#64748b';
  const ki = pal.shiny ? '#facc15' : '#22d3ee';
  const kiCore = '#ecfeff';

  // ---- Ground shadow + drained-planet energy pool ----
  groundShadow(ctx, 24, 6, 26, ki);
  glow(ctx, 0, -2 + b, 27, ki, 0.16);

  // ---- Depth-sorted orbiting Planet Life-Force ki orbs (rear pass) ----
  const orbs: Array<{ x: number; y: number; z: number; r: number }> = [];
  for (let i = 0; i < 4; i += 1) {
    const ang = t * 2.1 + (i * Math.PI) / 2;
    orbs.push({
      x: Math.cos(ang) * 23,
      y: Math.sin(ang) * 7 - 5 + b + Math.sin(t * 3.8 + i) * 2.2,
      z: Math.sin(ang),
      r: i % 2 === 0 ? 3.2 : 2.5,
    });
  }
  for (const o of orbs) {
    if (o.z >= 0) continue;
    glow(ctx, o.x, o.y, o.r * 2.6, ki, 0.3);
    ell(ctx, o.x, o.y, o.r, o.r, ki);
    ell(ctx, o.x - 0.6, o.y - 0.6, o.r * 0.45, o.r * 0.45, kiCore);
  }

  // ---- Heavy tattered sorcerer cape / back robe billowing behind ----
  poly(
    ctx,
    [
      [-15, -10 + b],
      [15, -10 + b],
      [21 + robeSway * 0.5, 9 + b],
      [23 + robeSway, 23 + b],
      [12, 21 + b],
      [6, 24 + b],
      [-5, 22 + b],
      [-13, 24 + b],
      [-22 + robeSway * 0.7, 22 + b],
      [-20 + robeSway * 0.3, 8 + b],
    ],
    robeDeep,
  );
  // Subtle pleated shadow bands along outer robe
  stroke(ctx, [[-12, -4 + b], [-17 + robeSway * 0.5, 21 + b]], '#0d111b', 1.4);
  stroke(ctx, [[12, -4 + b], [18 + robeSway * 0.6, 21 + b]], '#0d111b', 1.4);

  // ---- Muscular blue legs / cloven hooves emerging beneath hem ----
  vbox(ctx, -10, 14 + b, 7, 10, furMid);
  vbox(ctx, 3, 14 + b, 7, 10, furMid);
  px(ctx, -11, 22 + b, 8, 4, '#0f172a');
  px(ctx, 3, 22 + b, 8, 4, '#0f172a');
  px(ctx, -9, 25, 4, 1, '#334155');
  px(ctx, 5, 25, 4, 1, '#334155');

  // ---- Ornate Galactic Patrol / Sorcerer high collar & layered torso ----
  poly(
    ctx,
    [
      [-17, -12 + b],
      [-8, -14 + b],
      [8, -14 + b],
      [17, -12 + b],
      [15, -4 + b],
      [-15, -4 + b],
    ],
    robe,
  );
  stroke(ctx, [[-16, -12 + b], [-8, -14 + b], [8, -14 + b], [16, -12 + b]], gold, 1.8);

  if (!isBack) {
    // Broad weathered muscular chest + dark sternum rune groove
    organicBox(ctx, -9, -5 + b, 18, 15, fur);
    px(ctx, -8, -3 + b, 6, 4, adj(fur, 1.22, 10)); // pec L
    px(ctx, 2, -3 + b, 6, 4, adj(fur, 1.22, 10)); // pec R
    px(ctx, -1, -4 + b, 2, 12, furDeep); // chest center line
    px(ctx, -6, 3 + b, 12, 1, furDeep); // ab ridge
    // Hanging ornate royal-blue & gold rune sash tabard
    poly(ctx, [[-6, 9 + b], [6, 9 + b], [8, 22 + b], [0, 24 + b], [-8, 22 + b]], robe);
    stroke(ctx, [[-5, 10 + b], [5, 10 + b], [7, 21 + b], [0, 23 + b], [-7, 21 + b]], gold, 1.2);
    // Glowing drain rune diamonds down tabard
    px(ctx, -1, 12 + b, 2, 2, ki);
    px(ctx, -1, 16 + b, 2, 2, ki);
    px(ctx, -1, 20 + b, 2, 2, goldLite);
    // Heavy gold belt clasp
    metalBox(ctx, -9, 7 + b, 18, 4, gold);
    glassBox(ctx, -2, 7 + b, 4, 4, ki);

    // ---- Broad clawed blue sorcerer forearms reaching forward ----
    organicBox(ctx, -18, -3 + b, 7, 13, furMid);
    organicBox(ctx, 11, -3 + b, 7, 13, furMid);
    metalBox(ctx, -18, 6 + b, 7, 3, gold); // bracer L
    metalBox(ctx, 11, 6 + b, 7, 3, gold); // bracer R
    // Sharp white-tipped energy-drain claws
    for (let c = 0; c < 3; c += 1) {
      px(ctx, -17 + c * 2, 10 + b, 1, 3, '#f8fafc');
      px(ctx, 12 + c * 2, 10 + b, 1, 3, '#f8fafc');
    }
    // Crackling cyan drain tendrils spiraling up both palms
    stroke(ctx, [[-15, 11 + b], [-20, 4 + b], [-18, -3 + b]], ki, 1.3);
    stroke(ctx, [[15, 11 + b], [20, 4 + b], [18, -3 + b]], ki, 1.3);
  } else {
    // ---- Distinct Back View: ornate robe back pleats + gold spine strip ----
    poly(
      ctx,
      [
        [-13, -6 + b],
        [13, -6 + b],
        [18 + robeSway * 0.5, 21 + b],
        [-18 + robeSway * 0.4, 21 + b],
      ],
      robe,
    );
    px(ctx, -2, -6 + b, 4, 27, gold);
    px(ctx, -1, -5 + b, 2, 24, goldLite);
    stroke(ctx, [[-8, -4 + b], [-12 + robeSway * 0.3, 20 + b]], robeDeep, 1.6);
    stroke(ctx, [[8, -4 + b], [12 + robeSway * 0.4, 20 + b]], robeDeep, 1.6);
    // Gold belt wrapping across back
    metalBox(ctx, -11, 7 + b, 22, 3, gold);
  }

  // ---- Head: Planet-Eater goat-sorcerer skull, snout, white mane & sweeping segmented ram horns ----
  const hy = -21 + b;
  // Bristled silvery-white mane behind skull
  poly(
    ctx,
    [
      [-12, hy + 2],
      [-13, hy + 11],
      [-7, hy + 14],
      [7, hy + 14],
      [13, hy + 11],
      [12, hy + 2],
    ],
    beard,
  );
  // Sweeping segmented ram horns curving high and back
  for (const sx of [-1, 1] as const) {
    poly(
      ctx,
      [
        [sx * 5, hy + 2],
        [sx * 11, hy - 8],
        [sx * 19, hy - 10],
        [sx * 23, hy - 3],
        [sx * 21, hy + 4],
        [sx * 16, hy + 1],
        [sx * 18, hy - 3],
        [sx * 15, hy - 6],
        [sx * 11, hy - 4],
        [sx * 7, hy + 4],
      ],
      horn,
    );
    // Dark concentric ridge bands along horn curve
    stroke(ctx, [[sx * 9, hy - 4], [sx * 11, hy - 1]], hornRidge, 1.2);
    stroke(ctx, [[sx * 14, hy - 8], [sx * 15, hy - 4]], hornRidge, 1.2);
    stroke(ctx, [[sx * 19, hy - 6], [sx * 22, hy - 3]], hornRidge, 1.2);
    stroke(ctx, [[sx * 19, hy - 1], [sx * 21, hy + 2]], hornRidge, 1.2);
  }

  // Face / head block
  organicBox(ctx, -8, hy + 1, 16, 12, fur);
  if (!isBack) {
    // Pointed blue snout & stern cheeks
    poly(ctx, [[-4, hy + 7], [4, hy + 7], [3, hy + 12], [-3, hy + 12]], adj(fur, 1.15, 8));
    px(ctx, -2, hy + 8, 4, 1, '#0d111b'); // nostrils
    // Glowing fierce cyan-gold sorcerer eyes beneath angry brow
    poly(ctx, [[-7, hy + 4], [-1, hy + 6], [-2, hy + 8], [-6, hy + 7]], '#0f172a', '', 0);
    poly(ctx, [[7, hy + 4], [1, hy + 6], [2, hy + 8], [6, hy + 7]], '#0f172a', '', 0);
    px(ctx, -5, hy + 5, 3, 2, gold);
    px(ctx, 2, hy + 5, 3, 2, gold);
    px(ctx, -4, hy + 5, 1, 1, kiCore);
    px(ctx, 3, hy + 5, 1, 1, kiCore);
    // Glowing cyan forehead crystal
    poly(ctx, [[0, hy - 1], [3, hy + 2], [0, hy + 5], [-3, hy + 2]], ki);
    px(ctx, -1, hy + 1, 1, 2, kiCore);
    glow(ctx, 0, hy + 2, 6, ki, 0.4);
    // Flowing layered white goat beard
    poly(
      ctx,
      [
        [-5, hy + 11],
        [5, hy + 11],
        [6, hy + 16],
        [2, hy + 21],
        [0, hy + 24],
        [-2, hy + 21],
        [-6, hy + 16],
      ],
      beard,
    );
    stroke(ctx, [[-2, hy + 13], [-1, hy + 21]], '#94a3b8', 1.0);
    stroke(ctx, [[2, hy + 13], [1, hy + 21]], '#94a3b8', 1.0);
  } else {
    px(ctx, -6, hy + 6, 12, 6, adj(beard, 0.88));
    px(ctx, -3, hy + 1, 6, 3, ki);
  }

  // ---- Orbiting Planet Life-Force ki orbs (front pass) ----
  for (const o of orbs) {
    if (o.z < 0) continue;
    glow(ctx, o.x, o.y, o.r * 3.0, ki, 0.45);
    ell(ctx, o.x, o.y, o.r, o.r, ki);
    ell(ctx, o.x - 0.7, o.y - 0.7, o.r * 0.45, o.r * 0.45, kiCore);
  }
};

const drawSuper17: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.6) * 1.1);
  const scarfSway = Math.sin(t * 5.2) * 2.5;
  const hairSway = Math.sin(t * 3.2) * 1.2;
  const vest = pal.shiny ? '#1e1b4b' : '#18181b';
  const vestEdge = pal.shiny ? '#4338ca' : '#3f3f46';
  const suit = pal.shiny ? '#86198f' : '#15803d';
  const suitLite = pal.shiny ? '#d946ef' : '#22c55e';
  const suitDeep = pal.shiny ? '#4a044e' : '#14532d';
  const scarf = pal.shiny ? '#facc15' : '#dc2626';
  const scarfLite = pal.shiny ? '#fef08a' : '#f87171';
  const hair = pal.shiny ? '#1e1b4b' : '#09090b';
  const hairRim = pal.shiny ? '#818cf8' : '#334155';
  const skin = '#fde68a';
  const steel = '#94a3b8';
  const energy = pal.shiny ? '#c084fc' : '#38bdf8';
  const energyCore = '#e0f2fe';

  // ---- Ground shadow + electric ground reflection ----
  groundShadow(ctx, 19, 5, 26, energy);
  glow(ctx, 12, 2 + b, 18, energy, 0.16);

  // ---- Cascading long parted obsidian hair (rear wall behind shoulders) ----
  poly(
    ctx,
    [
      [-9, -22 + b],
      [9, -22 + b],
      [13 + hairSway * 0.5, -10 + b],
      [15 + hairSway, 1 + b],
      [9 + hairSway * 0.6, -2 + b],
      [6, 3 + b],
      [0, 0 + b],
      [-6, 3 + b],
      [-9 + hairSway * 0.5, -2 + b],
      [-15 + hairSway, 1 + b],
      [-13 + hairSway * 0.4, -10 + b],
    ],
    hair,
  );
  stroke(ctx, [[-11, -14 + b], [-14 + hairSway, 0 + b]], hairRim, 1.1);
  stroke(ctx, [[11, -14 + b], [14 + hairSway, 0 + b]], hairRim, 1.1);

  // ---- Flowing waist scarf / sash trailing behind right hip ----
  poly(
    ctx,
    [
      [5, 5 + b],
      [14, 7 + b + scarfSway * 0.4],
      [21, 14 + b + scarfSway],
      [15, 16 + b + scarfSway * 0.8],
      [9, 10 + b + scarfSway * 0.3],
      [4, 8 + b],
    ],
    scarf,
  );
  stroke(ctx, [[7, 7 + b], [19, 14 + b + scarfSway]], scarfLite, 1.0);

  // ---- Sleek tall legs: matte-black trousers + steel-toed cuffed combat boots ----
  vbox(ctx, -8, 10 + b, 6, 11, vest);
  vbox(ctx, 2, 10 + b, 6, 11, vest);
  px(ctx, -7, 11 + b, 1, 8, vestEdge);
  px(ctx, 3, 11 + b, 1, 8, vestEdge);
  // Boots with top silver buckle bands
  vbox(ctx, -9, 19 + b, 7, 7, '#0f172a');
  vbox(ctx, 2, 19 + b, 7, 7, '#0f172a');
  metalBox(ctx, -9, 19 + b, 7, 2, steel);
  metalBox(ctx, 2, 19 + b, 7, 2, steel);
  px(ctx, -9, 25, 8, 1, '#334155');
  px(ctx, 1, 25, 8, 1, '#334155');

  // ---- Torso: iconic black cropped vest over emerald-green long-sleeve base ----
  vbox(ctx, -9, -7 + b, 18, 17, suit);
  // Green chest highlights + deep center fold
  px(ctx, -7, -5 + b, 5, 5, suitLite);
  px(ctx, 2, -5 + b, 5, 5, suitLite);
  px(ctx, -8, 4 + b, 16, 4, suitDeep);
  // Cropped black leather tactical vest panels
  if (!isBack) {
    vbox(ctx, -10, -7 + b, 6, 14, vest);
    vbox(ctx, 4, -7 + b, 6, 14, vest);
    px(ctx, -9, -6 + b, 1, 11, vestEdge);
    px(ctx, 8, -6 + b, 1, 11, vestEdge);
    // Collar buckles & zipper studs
    px(ctx, -5, -4 + b, 2, 1, steel);
    px(ctx, 3, -4 + b, 2, 1, steel);
    px(ctx, -5, 1 + b, 2, 1, steel);
    px(ctx, 3, 1 + b, 2, 1, steel);
    // Utility belt with crimson clasp & side pouches
    metalBox(ctx, -9, 6 + b, 18, 4, '#27272a');
    vbox(ctx, -3, 6 + b, 6, 4, scarf);
    px(ctx, -1, 7 + b, 2, 2, scarfLite);
    // Neck scarf collar
    poly(ctx, [[-7, -9 + b], [7, -9 + b], [8, -5 + b], [-8, -5 + b]], scarf);
    px(ctx, -6, -8 + b, 12, 1, scarfLite);
  } else {
    // Distinct Back View: full leather vest panel with chrome spine trim
    vbox(ctx, -10, -7 + b, 20, 14, vest);
    px(ctx, -2, -6 + b, 4, 12, suitDeep);
    stroke(ctx, [[-8, -5 + b], [-4, 5 + b]], vestEdge, 1.2);
    stroke(ctx, [[8, -5 + b], [4, 5 + b]], vestEdge, 1.2);
    metalBox(ctx, -9, 6 + b, 18, 4, '#27272a');
    px(ctx, -3, 6 + b, 6, 4, scarf);
  }

  // ---- Long green sleeves + fingerless gauntlets + translucent absorption emitters ----
  vbox(ctx, -15, -5 + b, 6, 12, suit);
  vbox(ctx, 9, -5 + b, 6, 12, suit);
  px(ctx, -14, -4 + b, 2, 9, suitLite);
  px(ctx, 10, -4 + b, 2, 9, suitLite);
  metalBox(ctx, -15, 4 + b, 6, 4, vestEdge);
  metalBox(ctx, 9, 4 + b, 6, 4, vestEdge);
  // Translucent blue ki-absorption node crystals on both wrists
  glassBox(ctx, -14, 5 + b, 4, 2, energy);
  glassBox(ctx, 10, 5 + b, 4, 2, energy);
  // Hands
  organicBox(ctx, -15, 8 + b, 5, 4, skin);
  organicBox(ctx, 10, 8 + b, 5, 4, skin);

  // ---- Head: sharp Android jaw, center-parted obsidian bangs & brooding eyes ----
  const hy = -20 + b;
  organicBox(ctx, -6, hy + 1, 12, 11, skin);
  if (!isBack) {
    // Piercing sharp blue eyes + dark angled brows
    px(ctx, -5, hy + 6, 3, 2, '#0f172a');
    px(ctx, 2, hy + 6, 3, 2, '#0f172a');
    px(ctx, -4, hy + 6, 2, 2, energy);
    px(ctx, 2, hy + 6, 2, 2, energy);
    px(ctx, -4, hy + 6, 1, 1, energyCore);
    px(ctx, 2, hy + 6, 1, 1, energyCore);
    stroke(ctx, [[-5, hy + 5], [-1, hy + 6]], hair, 1.3);
    stroke(ctx, [[5, hy + 5], [1, hy + 6]], hair, 1.3);
    // Confident narrow Android smirk
    px(ctx, -2, hy + 10, 4, 1, '#9a3412');
    px(ctx, 1, hy + 9, 2, 1, '#9a3412');
    // Sharp iconic center-parted obsidian hair dome + framing bangs
    poly(
      ctx,
      [
        [-8, hy + 3],
        [-9, hy - 4],
        [-4, hy - 8],
        [0, hy - 7],
        [4, hy - 8],
        [9, hy - 4],
        [8, hy + 3],
        [6, hy + 1],
        [4, hy + 5],
        [1, hy],
        [0, hy + 4],
        [-1, hy],
        [-4, hy + 5],
        [-6, hy + 1],
      ],
      hair,
    );
    stroke(ctx, [[-6, hy - 5], [-1, hy - 6]], hairRim, 1.1);
    stroke(ctx, [[1, hy - 6], [6, hy - 5]], hairRim, 1.1);
  } else {
    // Full cascading back hair over crown
    poly(
      ctx,
      [
        [-9, hy + 10],
        [-10, hy - 4],
        [-5, hy - 8],
        [5, hy - 8],
        [10, hy - 4],
        [9, hy + 10],
        [0, hy + 13],
      ],
      hair,
    );
    stroke(ctx, [[-4, hy - 5], [-6, hy + 8]], hairRim, 1.0);
    stroke(ctx, [[4, hy - 5], [6, hy + 8]], hairRim, 1.0);
  }

  // ---- Signature Shocking Death Ball + crackling electric arcs ----
  if (!isBack) {
    const ballPulse = 1 + Math.sin(t * 9) * 0.14;
    const bx = 21;
    const by = 1 + b + Math.sin(t * 4.5) * 1.4;
    glow(ctx, bx, by, 12 * ballPulse, energy, 0.5);
    ell(ctx, bx, by, 4.6 * ballPulse, 4.6 * ballPulse, energy);
    ell(ctx, bx, by, 2.5 * ballPulse, 2.5 * ballPulse, energyCore);
    // Jagged electric arcs linking gauntlet emitter to Shocking Death Ball
    const zig = Math.sin(t * 16) > 0 ? 1 : -1;
    stroke(ctx, [[13, 6 + b], [16, 4 + b + zig * 2], [bx - 3, by + zig]], energyCore, 1.2);
    stroke(ctx, [[bx, by - 5], [bx + zig * 3, by - 8], [bx - zig * 2, by - 10]], energy, 1.1);
    // Ambient absorption spark off left wrist
    glow(ctx, -12, 6 + b, 6, energy, 0.36);
    px(ctx, -13, 5 + b, 2, 2, energyCore);
  }
};

const drawCumber: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.9) * 1.2);
  const auraFlick = Math.sin(t * 13) * 1.8;
  const chainSwing = Math.sin(t * 3.5) * 2.4;
  const aura = pal.shiny ? '#a855f7' : '#ef4444';
  const auraDeep = pal.shiny ? '#4c1d95' : '#7f1d1d';
  const auraLite = pal.shiny ? '#e9d5ff' : '#fca5a5';
  const suit = pal.shiny ? '#312e81' : '#991b1b';
  const suitDeep = pal.shiny ? '#1e1b4b' : '#450a0a';
  const suitBlk = '#18181b';
  const iron = '#52525b';
  const chrome = '#94a3b8';
  const hair = pal.shiny ? '#1e1b4b' : '#09090b';
  const hairRim = pal.shiny ? '#c084fc' : '#991b1b';
  const skin = '#fde68a';
  const skinShade = '#d97706';

  // ---- Massive ground shadow + cracked crimson aura pool ----
  groundShadow(ctx, 27, 6.5, 26, aura);
  glow(ctx, 0, -2 + b, 30, aura, 0.24);

  // ---- Multi-layer erupting jagged Dark Ki aura pillars ----
  energyPoly(
    ctx,
    [
      [-28, 24],
      [-31 + auraFlick * 0.5, 4],
      [-25 - auraFlick * 0.4, -12],
      [-20, -24 + auraFlick],
      [-10, -29 - auraFlick * 0.5],
      [0, -34 + auraFlick * 0.8],
      [10, -29 - auraFlick * 0.5],
      [20, -24 + auraFlick],
      [25 + auraFlick * 0.4, -12],
      [31 - auraFlick * 0.5, 4],
      [28, 24],
    ],
    aura,
    '#09090b',
    -34,
    24,
  );
  // Inner molten flare tongues
  poly(
    ctx,
    [
      [-21, 22],
      [-23, -2],
      [-13, -18 - auraFlick * 0.6],
      [0, -26 + auraFlick * 0.5],
      [13, -18 - auraFlick * 0.6],
      [23, -2],
      [21, 22],
    ],
    auraDeep,
    '',
    0,
  );
  // Levitating shattered rock pebbles pulled upward by Evil Ki
  for (let i = 0; i < 4; i += 1) {
    const phase = (t * 0.75 + i * 0.25) % 1;
    const rx = (i % 2 === 0 ? -1 : 1) * (22 + (i * 2) % 6);
    const ry = 23 - phase * 42;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.85;
    vbox(ctx, rx - 1.5, ry - 1.5, 3, 3, '#334155');
    ctx.restore();
  }

  // ---- Massive wild cascading spiked Saiyan mane (rear wall) ----
  poly(
    ctx,
    [
      [-15, -20 + b],
      [-24, -22 + b],
      [-19, -11 + b],
      [-25, -4 + b],
      [-17, 2 + b],
      [-20, 12 + b],
      [-10, 9 + b],
      [0, 14 + b],
      [10, 9 + b],
      [20, 12 + b],
      [17, 2 + b],
      [25, -4 + b],
      [19, -11 + b],
      [24, -22 + b],
      [15, -20 + b],
    ],
    hair,
  );
  stroke(ctx, [[-21, -20 + b], [-17, -11 + b], [-22, -4 + b]], hairRim, 1.2);
  stroke(ctx, [[21, -20 + b], [17, -11 + b], [22, -4 + b]], hairRim, 1.2);

  // ---- Heavy muscular legs, torn crimson suit, armored ankle shackles ----
  vbox(ctx, -12, 10 + b, 9, 13, suit);
  vbox(ctx, 3, 10 + b, 9, 13, suit);
  px(ctx, -11, 12 + b, 3, 8, adj(suit, 1.25, 10));
  px(ctx, 4, 12 + b, 3, 8, adj(suit, 1.25, 10));
  // Heavy iron ankle restraints & boots
  metalBox(ctx, -13, 19 + b, 10, 4, iron);
  metalBox(ctx, 3, 19 + b, 10, 4, iron);
  vbox(ctx, -13, 22 + b, 10, 4, suitBlk);
  vbox(ctx, 3, 22 + b, 10, 4, suitBlk);

  // ---- Hulking ripped crimson-and-obsidian Prison Planet torso ----
  organicBox(ctx, -14, -8 + b, 28, 19, suit);
  // Torn obsidian shoulder/chest armor straps & spikes
  poly(ctx, [[-14, -8 + b], [-5, -8 + b], [-7, 9 + b], [-14, 7 + b]], suitBlk);
  poly(ctx, [[14, -8 + b], [5, -8 + b], [7, 9 + b], [14, 7 + b]], suitBlk);
  metalBox(ctx, -14, 6 + b, 28, 4, suitBlk); // heavy belt band
  metalBox(ctx, -4, 6 + b, 8, 4, iron); // center iron buckle

  if (!isBack) {
    // Ripped chest shadow cracks & pulsing scarlet Evil Ki veins
    px(ctx, -5, -5 + b, 10, 2, suitDeep);
    stroke(ctx, [[-3, -4 + b], [-1, 1 + b], [2, 3 + b]], auraLite, 1.0);
    // Spiked restraint iron harness crossing chest
    stroke(ctx, [[-13, -7 + b], [13, 5 + b]], iron, 2.6);
    stroke(ctx, [[13, -7 + b], [-13, 5 + b]], iron, 2.6);
    metalBox(ctx, -2, -2 + b, 4, 4, chrome);
  } else {
    // Distinct Back View: massive hair wall + iron spine clamp harness
    poly(ctx, [[-14, -8 + b], [14, -8 + b], [11, 10 + b], [-11, 10 + b]], suitDeep);
    metalBox(ctx, -3, -7 + b, 6, 15, iron);
    px(ctx, -1, -5 + b, 2, 11, aura);
  }

  // ---- Massive armored biceps, iron bracers & swaying broken prison chains ----
  organicBox(ctx, -21, -6 + b, 8, 12, suit);
  organicBox(ctx, 13, -6 + b, 8, 12, suit);
  metalBox(ctx, -21, 3 + b, 8, 6, iron); // heavy manacle L
  metalBox(ctx, 13, 3 + b, 8, 6, iron); // heavy manacle R
  organicBox(ctx, -20, 9 + b, 7, 5, skin); // huge clenched fist L
  organicBox(ctx, 13, 9 + b, 7, 5, skin); // huge clenched fist R
  px(ctx, -19, 12 + b, 5, 1, skinShade);
  px(ctx, 14, 12 + b, 5, 1, skinShade);
  // Broken chrome chain links swinging outward from both wrists
  stroke(ctx, [[-21, 6 + b], [-26 + chainSwing * 0.4, 13 + b], [-23 + chainSwing, 21 + b]], chrome, 2.1);
  stroke(ctx, [[21, 6 + b], [26 - chainSwing * 0.4, 13 + b], [23 - chainSwing, 21 + b]], chrome, 2.1);
  px(ctx, -25 + chainSwing * 0.4, 12 + b, 2, 2, '#f8fafc');
  px(ctx, 24 - chainSwing * 0.4, 12 + b, 2, 2, '#f8fafc');

  // ---- Head: wild spiky crown, iron muzzle restraint mask & glowing crimson eyes ----
  const hy = -20 + b;
  // Wild spiky top crown hair
  poly(
    ctx,
    [
      [-10, hy + 4],
      [-16, hy - 7],
      [-8, hy - 5],
      [-5, hy - 12],
      [0, hy - 8],
      [5, hy - 12],
      [8, hy - 5],
      [16, hy - 7],
      [10, hy + 4],
    ],
    hair,
  );
  organicBox(ctx, -8, hy + 1, 16, 12, skin);

  if (!isBack) {
    // Deep furious furrowed brow + glowing crimson Evil Saiyan eyes
    poly(ctx, [[-7, hy + 3], [-1, hy + 5], [-1, hy + 7], [-7, hy + 6]], '#09090b', '', 0);
    poly(ctx, [[7, hy + 3], [1, hy + 5], [1, hy + 7], [7, hy + 6]], '#09090b', '', 0);
    px(ctx, -6, hy + 5, 4, 2, aura);
    px(ctx, 2, hy + 5, 4, 2, aura);
    px(ctx, -5, hy + 5, 2, 1, auraLite);
    px(ctx, 3, hy + 5, 2, 1, auraLite);
    glow(ctx, -4, hy + 6, 4.5, aura, 0.42);
    glow(ctx, 4, hy + 6, 4.5, aura, 0.42);
    // Iconic heavy riveted iron muzzle restraint mask
    metalBox(ctx, -8, hy + 7, 16, 7, iron);
    px(ctx, -6, hy + 9, 2, 3, '#09090b'); // vent L
    px(ctx, -2, hy + 9, 4, 3, '#09090b'); // center grille
    px(ctx, 4, hy + 9, 2, 3, '#09090b'); // vent R
    px(ctx, -1, hy + 9, 2, 3, auraDeep); // ominous inner glow
    px(ctx, -7, hy + 8, 1, 1, chrome); // corner rivet L
    px(ctx, 6, hy + 8, 1, 1, chrome); // corner rivet R
  } else {
    // Straps securing muzzle around back of skull + crimson hair rim
    metalBox(ctx, -9, hy + 7, 18, 3, iron);
    poly(ctx, [[-9, hy - 2], [9, hy - 2], [11, hy + 12], [-11, hy + 12]], hair);
    stroke(ctx, [[-5, hy], [-7, hy + 10]], hairRim, 1.1);
    stroke(ctx, [[5, hy], [7, hy + 10]], hairRim, 1.1);
  }

  // ---- Disaster Eraser claw energy arcs ----
  if (!isBack && Math.sin(t * 11) > -0.25) {
    stroke(ctx, [[-21, 11 + b], [-27, 4 + b], [-25, -4 + b]], auraLite, 1.2);
    stroke(ctx, [[21, 11 + b], [27, 4 + b], [25, -4 + b]], auraLite, 1.2);
  }
};

const drawHearts: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.1) * 1.6); // smooth hovering Godslayer poise
  const gold = pal.shiny ? '#38bdf8' : '#facc15';
  const goldLite = pal.shiny ? '#e0f2fe' : '#fef9c3';
  const goldDeep = pal.shiny ? '#0284c7' : '#ca8a04';
  const cobalt = pal.shiny ? '#9f1239' : '#3b82f6';
  const cobaltDeep = pal.shiny ? '#4c0519' : '#1e3a8a';
  const coat = pal.shiny ? '#1e293b' : '#f8fafc';
  const coatShade = pal.shiny ? '#0f172a' : '#cbd5e1';
  const skin = '#fde68a';
  const core = pal.shiny ? '#f472b6' : '#fef08a';

  // ---- Hovering golden gravity halo shadow ----
  groundShadow(ctx, 20, 5, 26, gold);
  glow(ctx, 0, -4 + b, 26, gold, 0.22);

  // ---- Prepare 5 depth-sorted translucent Gravity Cubes ----
  const cubes: Array<{ x: number; y: number; z: number; size: number }> = [];
  for (let i = 0; i < 5; i += 1) {
    const ang = t * 2.0 + (i * Math.PI * 2) / 5;
    cubes.push({
      x: Math.cos(ang) * 24,
      y: Math.sin(ang) * 9 - 8 + b + Math.sin(t * 3.2 + i * 1.3) * 1.8,
      z: Math.sin(ang),
      size: i % 2 === 0 ? 6.5 : 5.2,
    });
  }

  // Rear Gravity Cubes pass
  for (const c of cubes) {
    if (c.z >= 0) continue;
    glow(ctx, c.x, c.y, c.size * 1.6, gold, 0.26);
    glassBox(ctx, c.x - c.size / 2, c.y - c.size / 2, c.size, c.size, gold);
    px(ctx, c.x - 1, c.y - 1, 2, 2, goldLite);
  }

  // ---- Gravity flare aura ring behind shoulders ----
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 6);
  ctx.strokeStyle = goldLite;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -10 + b, 19, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // ---- Floating coat tails behind legs ----
  const flare = Math.sin(t * 4.2) * 1.8;
  poly(
    ctx,
    [
      [-10, 6 + b],
      [10, 6 + b],
      [15 + flare, 19 + b],
      [8, 17 + b],
      [0, 21 + b],
      [-8, 17 + b],
      [-15 - flare, 19 + b],
    ],
    coatShade,
  );

  // ---- Sleek dark combat trousers + gold-trimmed boots ----
  vbox(ctx, -7, 10 + b, 6, 12, cobaltDeep);
  vbox(ctx, 1, 10 + b, 6, 12, cobaltDeep);
  px(ctx, -6, 12 + b, 1, 7, cobalt);
  px(ctx, 2, 12 + b, 1, 7, cobalt);
  vbox(ctx, -8, 20 + b, 7, 5, '#0f172a');
  vbox(ctx, 1, 20 + b, 7, 5, '#0f172a');
  px(ctx, -8, 20 + b, 7, 1, gold);
  px(ctx, 1, 20 + b, 7, 1, gold);

  // ---- Tailored white & cobalt armored Godslayer jacket ----
  vbox(ctx, -10, -7 + b, 20, 17, coat);
  // Crisp cobalt angled shoulder epaulettes & high collar
  poly(ctx, [[-14, -8 + b], [-5, -10 + b], [-5, -4 + b], [-14, -3 + b]], cobalt);
  poly(ctx, [[14, -8 + b], [5, -10 + b], [5, -4 + b], [14, -3 + b]], cobalt);
  px(ctx, -13, -8 + b, 8, 1, gold);
  px(ctx, 5, -8 + b, 8, 1, gold);

  if (!isBack) {
    // High collar framing chin
    poly(ctx, [[-8, -10 + b], [-4, -10 + b], [-3, -5 + b], [-9, -5 + b]], cobaltDeep);
    poly(ctx, [[8, -10 + b], [4, -10 + b], [3, -5 + b], [9, -5 + b]], cobaltDeep);
    // Cobalt side tech piping + golden chevron chest core
    stroke(ctx, [[-8, -3 + b], [-4, 4 + b], [-6, 9 + b]], cobalt, 1.5);
    stroke(ctx, [[8, -3 + b], [4, 4 + b], [6, 9 + b]], cobalt, 1.5);
    poly(ctx, [[0, -4 + b], [5, -1 + b], [0, 3 + b], [-5, -1 + b]], cobaltDeep);
    poly(ctx, [[0, -3 + b], [3, -1 + b], [0, 2 + b], [-3, -1 + b]], gold);
    px(ctx, -1, -1 + b, 2, 2, core);
    glow(ctx, 0, -1 + b, 7, gold, 0.4);
    // Center zip strip + segmented gold belt plates
    px(ctx, -1, 3 + b, 2, 7, gold);
    metalBox(ctx, -10, 8 + b, 20, 3, cobaltDeep);
    metalBox(ctx, -4, 8 + b, 8, 3, gold);
  } else {
    // Distinct Back View: cobalt harness X-plate + flared jacket seam
    poly(ctx, [[-9, -6 + b], [9, -6 + b], [6, 8 + b], [-6, 8 + b]], cobalt);
    stroke(ctx, [[-8, -5 + b], [8, 7 + b]], gold, 1.4);
    stroke(ctx, [[8, -5 + b], [-8, 7 + b]], gold, 1.4);
    metalBox(ctx, -10, 8 + b, 20, 3, cobaltDeep);
    px(ctx, -3, 8 + b, 6, 3, gold);
  }

  // ---- Arms + cobalt trimmed gauntlets ----
  vbox(ctx, -15, -4 + b, 5, 11, coat);
  vbox(ctx, 10, -4 + b, 5, 11, coat);
  metalBox(ctx, -15, 3 + b, 5, 4, cobalt);
  metalBox(ctx, 10, 3 + b, 5, 4, cobalt);
  px(ctx, -15, 3 + b, 5, 1, gold);
  px(ctx, 10, 3 + b, 5, 1, gold);
  organicBox(ctx, -15, 7 + b, 5, 4, skin);
  organicBox(ctx, 10, 7 + b, 5, 4, skin);

  // ---- Head: fierce blazing Super-Hearts golden crown spikes (goku_spikes feel) ----
  const hy = -20 + b;
  organicBox(ctx, -6, hy + 1, 12, 11, skin);
  // Multi-shard blazing golden spiked hair crown
  poly(
    ctx,
    [
      [-9, hy + 3],
      [-15, hy - 3],
      [-10, hy - 5],
      [-13, hy - 12],
      [-6, hy - 8],
      [-3, hy - 15],
      [1, hy - 9],
      [5, hy - 14],
      [7, hy - 8],
      [14, hy - 11],
      [10, hy - 4],
      [15, hy - 2],
      [9, hy + 3],
    ],
    gold,
  );
  // Inner amber hair depth planes & cream specular tips
  stroke(ctx, [[-11, hy - 10], [-6, hy - 6]], goldDeep, 1.3);
  stroke(ctx, [[-2, hy - 13], [0, hy - 7]], goldDeep, 1.3);
  stroke(ctx, [[11, hy - 9], [7, hy - 5]], goldDeep, 1.3);
  px(ctx, -4, hy - 14, 2, 2, goldLite);
  px(ctx, 4, hy - 13, 2, 2, goldLite);
  px(ctx, -13, hy - 11, 2, 1, goldLite);

  if (!isBack) {
    // Fierce cyan-gold Godslayer eyes + sharp smirk
    px(ctx, -5, hy + 6, 3, 2, '#0f172a');
    px(ctx, 2, hy + 6, 3, 2, '#0f172a');
    px(ctx, -4, hy + 6, 2, 2, pal.shiny ? '#f472b6' : '#0284c7');
    px(ctx, 2, hy + 6, 2, 2, pal.shiny ? '#f472b6' : '#0284c7');
    px(ctx, -4, hy + 6, 1, 1, goldLite);
    px(ctx, 2, hy + 6, 1, 1, goldLite);
    stroke(ctx, [[-5, hy + 5], [-1, hy + 6]], goldDeep, 1.2);
    stroke(ctx, [[5, hy + 5], [1, hy + 6]], goldDeep, 1.2);
    px(ctx, -2, hy + 10, 4, 1, '#92400e');
    glow(ctx, 0, hy + 5, 9, gold, 0.25);
  } else {
    // Back of spiky golden crown
    poly(ctx, [[-7, hy + 1], [7, hy + 1], [8, hy + 10], [0, hy + 12], [-8, hy + 10]], goldDeep);
    px(ctx, -4, hy + 3, 8, 2, gold);
  }

  // ---- Front Gravity Cubes pass (with specular corner glint & rising debris flecks) ----
  for (const c of cubes) {
    if (c.z < 0) continue;
    glow(ctx, c.x, c.y, c.size * 2.0, gold, 0.42);
    glassBox(ctx, c.x - c.size / 2, c.y - c.size / 2, c.size, c.size, gold);
    px(ctx, c.x - 1, c.y - 1, 2, 2, '#ffffff');
  }
  for (let i = 0; i < 3; i += 1) {
    const phase = (t * 0.95 + i * 0.33) % 1;
    const fx = -16 + i * 16 + Math.sin(t * 4 + i) * 3;
    const fy = 22 - phase * 44;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.65;
    px(ctx, fx, fy, 1.5, 2.5, goldLite);
    ctx.restore();
  }
};

const drawRilldo: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.8) * 1.1);
  const drillSpin = (t * 14) % 4;
  const chrome = pal.shiny ? '#fbbf24' : '#94a3b8';
  const chromeDark = pal.shiny ? '#b45309' : '#475569';
  const chromeLite = pal.shiny ? '#fef08a' : '#e2e8f0';
  const crimson = pal.shiny ? '#0284c7' : '#dc2626';
  const crimsonDeep = pal.shiny ? '#0c4a6e' : '#7f1d1d';
  const trim = pal.shiny ? '#38bdf8' : '#f97316';
  const core = pal.shiny ? '#e0f2fe' : '#38bdf8';
  const steel = '#1e293b';

  // ---- Ground shadow + molten industrial reflection ----
  groundShadow(ctx, 24, 6.2, 26, trim);
  glow(ctx, 0, 2 + b, 24, trim, 0.14);

  // ---- Rear thruster exhaust pipes & subtle heat plumes ----
  for (const sx of [-1, 1] as const) {
    metalBox(ctx, sx > 0 ? 11 : -17, -14 + b, 6, 10, chromeDark);
    const plume = 3 + Math.sin(t * 16 + sx) * 2;
    glow(ctx, sx * 14, -16 + b - plume * 0.5, 6, trim, 0.35);
    poly(
      ctx,
      [
        [sx * 12, -14 + b],
        [sx * 16, -14 + b],
        [sx * 14, -15 - plume + b],
      ],
      trim,
      '',
      0,
    );
  }

  // ---- Heavy hydraulic piston legs & armored Planet M-2 sabatons ----
  metalBox(ctx, -12, 9 + b, 9, 13, chrome);
  metalBox(ctx, 3, 9 + b, 9, 13, chrome);
  // Crimson knee guard plates & recessed joint vents
  metalBox(ctx, -13, 12 + b, 10, 4, crimson);
  metalBox(ctx, 3, 12 + b, 10, 4, crimson);
  px(ctx, -11, 13 + b, 6, 1, trim);
  px(ctx, 5, 13 + b, 6, 1, trim);
  px(ctx, -10, 17 + b, 5, 3, steel);
  px(ctx, 5, 17 + b, 5, 3, steel);
  // Wide heavy steel boots
  poly(ctx, [[-13, 21 + b], [-3, 21 + b], [-2, 26], [-15, 26], [-14, 22 + b]], chromeDark);
  poly(ctx, [[3, 21 + b], [13, 21 + b], [14, 22 + b], [15, 26], [2, 26]], chromeDark);
  px(ctx, -13, 25, 11, 1, '#0d111b');
  px(ctx, 2, 25, 11, 1, '#0d111b');

  // ---- Broad liquid-metal Hyper Meta torso chassis ----
  metalBox(ctx, -14, -8 + b, 28, 18, chrome);
  // Crimson armor pectoral cowl + waist piston harness
  poly(ctx, [[-15, -8 + b], [15, -8 + b], [12, 0 + b], [-12, 0 + b]], crimson);
  px(ctx, -13, -7 + b, 26, 2, adj(crimson, 1.35, 14));
  metalBox(ctx, -11, 6 + b, 22, 4, steel);
  px(ctx, -8, 7 + b, 4, 2, trim);
  px(ctx, 4, 7 + b, 4, 2, trim);

  if (!isBack) {
    // Glowing chest fusion reactor core (glassBox refraction + inner flare)
    metalBox(ctx, -6, -4 + b, 12, 9, steel);
    glassBox(ctx, -4, -2 + b, 8, 5, core);
    px(ctx, -2, -1 + b, 4, 2, '#f8fafc');
    glow(ctx, 0, 1 + b, 9, core, 0.34);
    // Flanking armor vent ribs
    for (let i = 0; i < 3; i += 1) {
      px(ctx, -12, 0 + i * 2 + b, 4, 1, chromeDark);
      px(ctx, 8, 0 + i * 2 + b, 4, 1, chromeDark);
    }
    // Center waist belt buckle emblem
    metalBox(ctx, -3, 6 + b, 6, 4, trim);
  } else {
    // Distinct Back View: massive spine reactor pack + twin turbine cooling fans
    metalBox(ctx, -10, -6 + b, 20, 14, chromeDark);
    metalBox(ctx, -8, -4 + b, 6, 8, steel);
    metalBox(ctx, 2, -4 + b, 6, 8, steel);
    glassBox(ctx, -7, -3 + b, 4, 6, trim);
    glassBox(ctx, 3, -3 + b, 4, 6, trim);
    px(ctx, -2, -5 + b, 4, 12, crimsonDeep);
  }

  // ---- Massive armored turbine pauldrons ----
  for (const sx of [-1, 1] as const) {
    const px0 = sx > 0 ? 13 : -24;
    poly(
      ctx,
      [
        [sx * 13, -11 + b],
        [sx * 24, -9 + b],
        [sx * 26, -1 + b],
        [sx * 13, 1 + b],
      ],
      crimson,
    );
    metalBox(ctx, px0 + (sx > 0 ? 1 : 0), -8 + b, 10, 4, chrome);
    px(ctx, sx > 0 ? 15 : -22, -4 + b, 7, 2, trim);
  }

  // ---- Left armored gauntlet fist ----
  metalBox(ctx, -23, 0 + b, 8, 9, chrome);
  metalBox(ctx, -23, 8 + b, 8, 6, chromeDark);
  px(ctx, -22, 10 + b, 6, 1, chromeLite); // knuckle ridge
  px(ctx, -21, 12 + b, 2, 2, steel);
  px(ctx, -18, 12 + b, 2, 2, steel);

  // ---- Right arm: iconic spinning SIGMA FORCE DRILL ----
  metalBox(ctx, 15, -1 + b, 8, 6, chromeDark);
  poly(
    ctx,
    [
      [15, 5 + b],
      [25, 5 + b],
      [22, 18 + b],
      [20, 23 + b],
      [18, 18 + b],
    ],
    chrome,
  );
  // Animated rotating helical drill flutes
  for (let i = 0; i < 4; i += 1) {
    const dy = 7 + ((i * 3.5 + drillSpin) % 12);
    const w = Math.max(1.5, 4.5 - (dy - 7) * 0.25);
    stroke(
      ctx,
      [
        [20 - w, dy + b],
        [20 + w, dy + 1.5 + b],
      ],
      i % 2 === 0 ? trim : steel,
      1.5,
    );
  }
  if (!isBack && Math.sin(t * 15) > 0) {
    glow(ctx, 20, 22 + b, 5, trim, 0.55);
    px(ctx, 23, 19 + b, 2, 2, '#fef08a');
  }

  // ---- Head unit: armored steel dome, halo visor & sweeping drill crest ----
  const hy = -21 + b;
  metalBox(ctx, -8, hy + 2, 16, 12, chrome);
  // Swept metallic cheek plates
  poly(ctx, [[-9, hy + 5], [-6, hy + 5], [-6, hy + 12], [-10, hy + 10]], crimsonDeep);
  poly(ctx, [[9, hy + 5], [6, hy + 5], [6, hy + 12], [10, hy + 10]], crimsonDeep);
  // Iconic towering forehead drill crest / fin
  poly(ctx, [[-4, hy + 2], [0, hy - 10], [4, hy + 2]], crimson);
  poly(ctx, [[-1, hy + 1], [0, hy - 9], [1.5, hy + 1]], chromeLite, '', 0);

  if (!isBack) {
    // Sleek dark visor recess + glowing fierce orange-red twin optic slits
    vbox(ctx, -7, hy + 5, 14, 4, '#0f172a');
    px(ctx, -6, hy + 6, 4, 2, trim);
    px(ctx, 2, hy + 6, 4, 2, trim);
    px(ctx, -5, hy + 6, 2, 1, '#fef08a');
    px(ctx, 3, hy + 6, 2, 1, '#fef08a');
    glow(ctx, 0, hy + 7, 7, trim, 0.35);
    // Rigid metallic jawline grille
    px(ctx, -4, hy + 11, 8, 2, steel);
    px(ctx, -2, hy + 11, 1, 2, chromeDark);
    px(ctx, 1, hy + 11, 1, 2, chromeDark);
  } else {
    px(ctx, -6, hy + 6, 12, 4, chromeDark);
    px(ctx, -4, hy + 7, 8, 2, crimson);
  }
};

// ---------------------------------------------------------------------------
// 2. HELLAVERSE (6): Valentino, Velvette, Lute, Striker, Mammon, Asmodeus
// ---------------------------------------------------------------------------

const drawValentino: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.5) * 1.1);
  const antSway = Math.sin(t * 3.1) * 1.8;
  const wingFlap = Math.sin(t * 2.2) * 1.5;
  const coat = pal.shiny ? '#1e3a8a' : '#701a75';
  const coatDeep = pal.shiny ? '#172554' : '#4a044e';
  const coatLite = pal.shiny ? '#3b82f6' : '#a21caf';
  const fluff = pal.shiny ? '#fef3c7' : '#f43f5e';
  const fluffLite = pal.shiny ? '#ffffff' : '#fda4af';
  const fluffDeep = pal.shiny ? '#d4b46b' : '#9f1239';
  const skin = pal.shiny ? '#e2e8f0' : '#cbd5e1';
  const skinShade = '#94a3b8';
  const smoke = pal.shiny ? '#38bdf8' : '#f472b6';
  const gold = '#facc15';

  // ---- Ground shadow + neon pink Vee Studio rim reflection ----
  groundShadow(ctx, 25, 6.2, 26, fluff);
  glow(ctx, 0, -2 + b, 27, fluff, 0.16);

  // ---- Towering scalloped moth-wing fur coat silhouette ----
  poly(
    ctx,
    [
      [-17, -11 + b],
      [17, -11 + b],
      [28 + wingFlap, -1 + b],
      [26 + wingFlap * 0.7, 15 + b],
      [20, 23 + b],
      [9, 20 + b],
      [0, 23 + b],
      [-9, 20 + b],
      [-20, 23 + b],
      [-26 - wingFlap * 0.7, 15 + b],
      [-28 - wingFlap, -1 + b],
    ],
    coat,
  );
  // Inner dark velvet wing pleats
  poly(
    ctx,
    [
      [-14, -6 + b],
      [-23 - wingFlap * 0.4, 2 + b],
      [-19, 21 + b],
      [-10, 18 + b],
    ],
    coatDeep,
    '',
    0,
  );
  poly(
    ctx,
    [
      [14, -6 + b],
      [23 + wingFlap * 0.4, 2 + b],
      [19, 21 + b],
      [10, 18 + b],
    ],
    coatDeep,
    '',
    0,
  );
  // Scalloped moth-wing hem trim band
  stroke(
    ctx,
    [
      [-24 - wingFlap * 0.6, 15 + b],
      [-19, 21 + b],
      [-9, 19 + b],
      [0, 21 + b],
      [9, 19 + b],
      [19, 21 + b],
      [24 + wingFlap * 0.6, 15 + b],
    ],
    fluff,
    1.8,
  );

  // ---- Tall slender boots peeking beneath coat hem ----
  vbox(ctx, -6, 18 + b, 4, 8, '#0f172a');
  vbox(ctx, 2, 18 + b, 4, 8, '#0f172a');
  px(ctx, -6, 25, 5, 1, fluff);
  px(ctx, 1, 25, 5, 1, fluff);

  // ---- Iconic thick plush rose-pink fur ruff collar framing shoulders ----
  poly(
    ctx,
    [
      [-20, -10 + b],
      [-14, -14 + b],
      [0, -12 + b],
      [14, -14 + b],
      [20, -10 + b],
      [22, -4 + b],
      [14, -2 + b],
      [6, -5 + b],
      [0, -2 + b],
      [-6, -5 + b],
      [-14, -2 + b],
      [-22, -4 + b],
    ],
    fluff,
  );
  px(ctx, -16, -11 + b, 10, 2, fluffLite);
  px(ctx, 6, -11 + b, 10, 2, fluffLite);
  stroke(ctx, [[-14, -5 + b], [0, -3 + b], [14, -5 + b]], fluffDeep, 1.3);

  if (!isBack) {
    // ---- Sleek dark pinstripe suit torso + plunging pink lapel shirt ----
    vbox(ctx, -8, -4 + b, 16, 22, '#0f172a');
    poly(ctx, [[-4, -4 + b], [4, -4 + b], [0, 8 + b]], coatDeep, '', 0);
    stroke(ctx, [[-5, -4 + b], [0, 9 + b]], fluff, 1.3);
    stroke(ctx, [[5, -4 + b], [0, 9 + b]], fluff, 1.3);
    px(ctx, -1, 0 + b, 2, 7, coatLite); // silk tie
    // Gold belt chain & buckle
    px(ctx, -8, 12 + b, 16, 2, gold);
    px(ctx, -2, 11 + b, 4, 4, fluff);

    // ---- Four iconic gloved moth arms! ----
    // Lower pair (hands on hips / resting)
    stroke(ctx, [[-9, 3 + b], [-14, 9 + b], [-8, 13 + b]], '#18181b', 3.0);
    stroke(ctx, [[9, 3 + b], [14, 9 + b], [8, 13 + b]], '#18181b', 3.0);
    // Upper left arm wielding bedazzled crimson revolver
    stroke(ctx, [[-10, -2 + b], [-19, 1 + b]], '#18181b', 3.0);
    metalBox(ctx, -27, -2 + b, 10, 4, fluff);
    px(ctx, -26, -1 + b, 4, 1, gold);
    px(ctx, -21, 2 + b, 2, 3, '#0f172a');
    // Upper right arm lifting long cigarette holder emitting curling red smoke
    stroke(ctx, [[10, -2 + b], [18, -4 + b]], '#18181b', 3.0);
    stroke(ctx, [[17, -4 + b], [24, -10 + b]], '#f8fafc', 1.5);
    px(ctx, 23, -11 + b, 2, 2, '#f97316'); // lit ember tip
    // Drifting heart-tinted red smoke curls
    for (let i = 0; i < 3; i += 1) {
      const phase = (t * 0.7 + i * 0.33) % 1;
      const sx = 24 + Math.sin(t * 2.5 + i * 2) * 3.5;
      const sy = -11 - phase * 18;
      ctx.save();
      ctx.globalAlpha = (1 - phase) * 0.65;
      ell(ctx, sx, sy, 2.2 + phase * 2.6, 1.8 + phase * 1.8, smoke);
      ctx.restore();
    }
    glow(ctx, 24, -11 + b, 6, smoke, 0.36);
  } else {
    // ---- Distinct Back View: bold moth-wing eyespots & fur trim stripe ----
    for (const sx of [-1, 1] as const) {
      ell(ctx, sx * 13, 6 + b, 6, 7, coatDeep);
      ell(ctx, sx * 13, 6 + b, 3.8, 4.6, fluff);
      ell(ctx, sx * 13, 6 + b, 1.8, 2.2, '#0f172a');
      px(ctx, sx * 12, 4 + b, 1.5, 1.5, fluffLite);
    }
    px(ctx, -18, 15 + b, 36, 2, fluffDeep);
  }

  // ---- Head: pale moth skull, towering curling feathered antennae, tilted pimp hat & heart shades ----
  const hy = -22 + b;
  // Towering curling moth antennae plumes
  for (const sx of [-1, 1] as const) {
    stroke(
      ctx,
      [
        [sx * 4, hy + 2],
        [sx * 10, hy - 8],
        [sx * 17 + antSway * 0.5 * sx, hy - 10],
        [sx * 20 + antSway * sx, hy - 4],
      ],
      fluff,
      2.4,
    );
    // Feathered tip notches
    px(ctx, sx * 15 + antSway * 0.4 * sx, hy - 11, 2, 2, fluffLite);
    px(ctx, sx * 19 + antSway * sx, hy - 6, 2, 2, coatLite);
  }

  organicBox(ctx, -7, hy + 2, 14, 11, skin);
  px(ctx, -6, hy + 11, 12, 2, skinShade);

  // Stylish tilted wide-brim plum hat with heart band
  poly(
    ctx,
    [
      [-14, hy + 3],
      [14, hy + 1],
      [9, hy - 3],
      [5, hy - 8],
      [-7, hy - 6],
      [-10, hy],
    ],
    coat,
  );
  stroke(ctx, [[-13, hy + 3], [13, hy + 1]], fluff, 1.4); // hat brim rim
  px(ctx, -6, hy - 2, 12, 2, fluff); // velvet hatband

  if (!isBack) {
    // Iconic oversized heart-shaped translucent rose shades
    for (const sx of [-1, 1] as const) {
      const cx = sx * 3.4;
      ell(ctx, cx - 1.2, hy + 6.5, 2.0, 2.0, '#f43f5e');
      ell(ctx, cx + 1.2, hy + 6.5, 2.0, 2.0, '#f43f5e');
      poly(
        ctx,
        [
          [cx - 3.1, hy + 7.2],
          [cx + 3.1, hy + 7.2],
          [cx, hy + 10.2],
        ],
        '#f43f5e',
        '',
        0,
      );
      px(ctx, cx - 1.8, hy + 5.8, 1.5, 1, '#fff1f2');
    }
    px(ctx, -1, hy + 6.5, 2, 1, gold); // gold nose bridge
    // Wide wicked grin + signature gold tooth glint
    px(ctx, -4, hy + 11, 8, 2, '#0f172a');
    px(ctx, -3, hy + 11, 2, 1, '#f8fafc');
    px(ctx, 0, hy + 11, 2, 1, gold);
    px(ctx, 2, hy + 11, 1, 1, '#f8fafc');
  } else {
    px(ctx, -6, hy + 6, 12, 5, skinShade);
    px(ctx, -8, hy + 2, 16, 1, fluffDeep);
  }
};

const drawVelvette: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 4.2) * 1.1);
  const hairBounce = Math.sin(t * 5.2) * 1.8;
  const pink = pal.shiny ? '#0ea5e9' : '#db2777';
  const pinkDeep = pal.shiny ? '#0369a1' : '#831843';
  const hi = pal.shiny ? '#fde047' : '#f472b6';
  const hiLite = pal.shiny ? '#fef9c3' : '#fbcfe8';
  const indigo = pal.shiny ? '#1e293b' : '#1e1b4b';
  const indigoLite = pal.shiny ? '#475569' : '#4338ca';
  // Canon warm brown skin from themedUniversesBatchA.ts (`skinColor: 0xa16207`)
  const skin = pal.shiny ? '#b45309' : '#a16207';
  const skinShade = pal.shiny ? '#78350f' : '#713f12';
  const phone = pal.shiny ? '#38bdf8' : '#f472b6';

  // ---- Ground shadow + viral magenta studio glow ----
  groundShadow(ctx, 18, 5, 26, hi);
  glow(ctx, 14, 0 + b, 14, phone, 0.16);

  // ---- Giant sculpted twin fashion pigtails (rear mass + glossy sheen bands) ----
  for (const sx of [-1, 1] as const) {
    poly(
      ctx,
      [
        [sx * 8, -22 + b],
        [sx * 21, -17 + b],
        [sx * 26, -6 + b + hairBounce * 0.5],
        [sx * 24, 6 + b + hairBounce],
        [sx * 16, 4 + b + hairBounce * 0.8],
        [sx * 18, -5 + b],
        [sx * 10, -13 + b],
      ],
      pink,
    );
    // Deep undercut ribbon shade + glossy highlight strip
    poly(
      ctx,
      [
        [sx * 11, -14 + b],
        [sx * 18, -5 + b],
        [sx * 16, 4 + b + hairBounce * 0.8],
        [sx * 11, -3 + b],
      ],
      pinkDeep,
      '',
      0,
    );
    stroke(
      ctx,
      [
        [sx * 13, -17 + b],
        [sx * 22, -10 + b],
        [sx * 22, 1 + b + hairBounce * 0.6],
      ],
      hiLite,
      1.3,
    );
    // Oversized gothic-fashion bow tying each pigtail
    poly(ctx, [[sx * 7, -21 + b], [sx * 14, -26 + b], [sx * 15, -18 + b]], indigo);
    poly(ctx, [[sx * 7, -21 + b], [sx * 12, -16 + b], [sx * 15, -20 + b]], hi);
    px(ctx, sx > 0 ? 8 : -11, -22 + b, 3, 3, hiLite);
  }

  // ---- High platform boots & stockings ----
  vbox(ctx, -6, 14 + b, 5, 8, skin);
  vbox(ctx, 1, 14 + b, 5, 8, skin);
  vbox(ctx, -7, 19 + b, 6, 7, indigo);
  vbox(ctx, 1, 19 + b, 6, 7, indigo);
  px(ctx, -7, 24 + b, 6, 2, '#0d111b'); // thick platform sole L
  px(ctx, 1, 24 + b, 6, 2, '#0d111b'); // thick platform sole R
  px(ctx, -6, 20 + b, 4, 1, hi); // ankle strap L
  px(ctx, 2, 20 + b, 4, 1, hi); // ankle strap R

  // ---- Flared split-tone plaid fashion mini-skirt ----
  poly(
    ctx,
    [
      [-9, 7 + b],
      [9, 7 + b],
      [13, 15 + b],
      [-13, 15 + b],
    ],
    indigo,
  );
  // Crisp plaid crisscross accent lines
  stroke(ctx, [[-5, 8 + b], [-8, 14 + b]], pink, 1.1);
  stroke(ctx, [[0, 8 + b], [0, 14 + b]], hi, 1.0);
  stroke(ctx, [[5, 8 + b], [8, 14 + b]], pink, 1.1);
  px(ctx, -12, 13 + b, 24, 1, hiLite);

  // ---- Asymmetric split-palette blazer torso (pink / deep indigo) ----
  vbox(ctx, -8, -6 + b, 16, 14, indigo);
  px(ctx, -8, -6 + b, 8, 14, pink);
  if (!isBack) {
    // Cropped white ruffle collar + diamond choker + studded belt
    poly(ctx, [[-5, -6 + b], [0, -2 + b], [5, -6 + b]], '#f8fafc', '#0d111b', 1.0);
    px(ctx, -7, -2 + b, 5, 1, hiLite); // lapel highlight L
    px(ctx, 2, -2 + b, 5, 1, indigoLite); // lapel highlight R
    metalBox(ctx, -9, 5 + b, 18, 3, '#0f172a');
    px(ctx, -2, 5 + b, 4, 3, hi); // heart belt buckle
    // Left arm with sassy hip pose + doll-joint wrist band
    vbox(ctx, -13, -4 + b, 5, 10, pink);
    px(ctx, -13, 3 + b, 5, 2, indigo);
    organicBox(ctx, -12, 6 + b, 4, 4, skin);
    // Right arm lifted snapping a viral selfie
    vbox(ctx, 8, -4 + b, 5, 9, indigo);
    px(ctx, 8, 2 + b, 5, 2, hi);
    organicBox(ctx, 10, -2 + b, 4, 4, skin);
  } else {
    // Distinct Back View: split seam + oversized pink satin back sash bow
    px(ctx, -1, -6 + b, 2, 14, hi);
    poly(ctx, [[-6, 4 + b], [0, 7 + b], [6, 4 + b], [5, 10 + b], [0, 8 + b], [-5, 10 + b]], hi);
    px(ctx, -1, 6 + b, 2, 2, hiLite);
  }

  // ---- Head: expressive doll face, sharp winged eyeliner, sculpted fringe & crown ----
  const hy = -20 + b;
  organicBox(ctx, -7, hy + 1, 14, 13, skin);
  px(ctx, -6, hy + 12, 12, 2, skinShade);
  // Crown hair + swooped side bangs
  poly(
    ctx,
    [
      [-9, hy + 4],
      [-9, hy - 4],
      [-4, hy - 7],
      [4, hy - 7],
      [9, hy - 4],
      [9, hy + 4],
      [5, hy],
      [0, hy + 5],
      [-5, hy],
    ],
    pink,
  );
  px(ctx, -5, hy - 6, 10, 2, hiLite);

  if (!isBack) {
    // Fierce hot-pink glowing eyes + crisp winged lashes
    px(ctx, -6, hy + 6, 5, 1, '#0d111b'); // liner L
    px(ctx, 1, hy + 6, 5, 1, '#0d111b'); // liner R
    px(ctx, -5, hy + 7, 3, 3, '#f8fafc');
    px(ctx, 2, hy + 7, 3, 3, '#f8fafc');
    px(ctx, -4, hy + 7, 2, 3, hi);
    px(ctx, 2, hy + 7, 2, 3, hi);
    px(ctx, -4, hy + 7, 1, 1, '#ffffff');
    px(ctx, 2, hy + 7, 1, 1, '#ffffff');
    // Cheek blush flecks & smug matte-pink smirk
    px(ctx, -6, hy + 10, 2, 1, pink);
    px(ctx, 4, hy + 10, 2, 1, pink);
    px(ctx, -2, hy + 11, 5, 1, '#0d111b');
    px(ctx, 0, hy + 11, 3, 1, hi);

    // ---- Floating glowing Viral Smartphone + rising heart/like sparks ----
    const phoneY = -5 + b + Math.sin(t * 4.5) * 1.4;
    glassBox(ctx, 13, phoneY, 8, 12, phone);
    px(ctx, 14, phoneY + 2, 6, 5, '#fdf2f8'); // selfie screen flash
    px(ctx, 15, phoneY + 8, 4, 1, indigo); // UI bar
    px(ctx, 14, phoneY + 10, 2, 1, '#f43f5e'); // heart icon
    glow(ctx, 17, phoneY + 6, 8, phone, 0.36);
    // Floating viral spark hearts rising above screen
    for (let i = 0; i < 3; i += 1) {
      const phase = (t * 0.9 + i * 0.33) % 1;
      const hx = 17 + Math.sin(t * 4 + i * 2) * 3.5;
      const hy2 = phoneY - 2 - phase * 16;
      ctx.save();
      ctx.globalAlpha = (1 - phase) * 0.85;
      px(ctx, hx, hy2, 2, 2, i % 2 === 0 ? '#f43f5e' : hiLite);
      ctx.restore();
    }
  } else {
    // Full twin-parted hair back crown
    poly(ctx, [[-8, hy + 2], [8, hy + 2], [7, hy + 12], [-7, hy + 12]], pinkDeep);
    px(ctx, -1, hy + 2, 2, 10, '#0d111b');
  }
};

const drawLute: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.2) * 1.2);
  const wingFlap = Math.sin(t * 4.0) * 2.2;
  const armor = pal.shiny ? '#fef3c7' : '#f8fafc';
  const armorShade = pal.shiny ? '#d4b46b' : '#cbd5e1';
  const dark = pal.shiny ? '#1e3a8a' : '#1e293b';
  const darkLite = pal.shiny ? '#3b82f6' : '#475569';
  const wing = pal.shiny ? '#1e3a8a' : '#64748b';
  const wingTip = pal.shiny ? '#fde047' : '#e2e8f0';
  const gold = pal.shiny ? '#38bdf8' : '#facc15';
  const goldCore = '#fef9c3';

  // ---- Ground shadow + radiant golden Exorcist rim glow ----
  groundShadow(ctx, 21, 5.5, 26, gold);
  glow(ctx, 0, -8 + b, 24, gold, 0.14);

  // ---- Wide multi-feathered Exorcist angelic wings (layered pinions + gold tips) ----
  for (const sx of [-1, 1] as const) {
    // Rear dark wing silhouette
    poly(
      ctx,
      [
        [sx * 5, -7 + b],
        [sx * 19, -20 + wingFlap],
        [sx * 30, -14 + wingFlap * 1.2],
        [sx * 27, -2 + wingFlap * 0.6],
        [sx * 24, 9 + wingFlap * 0.3],
        [sx * 14, 12 + b],
        [sx * 6, 4 + b],
      ],
      wing,
    );
    // Layered outer pinion feathers with crisp pale/gold highlights
    poly(
      ctx,
      [
        [sx * 11, -10 + b],
        [sx * 28, -14 + wingFlap * 1.2],
        [sx * 25, -8 + wingFlap],
        [sx * 11, -4 + b],
      ],
      armorShade,
    );
    poly(
      ctx,
      [
        [sx * 11, -3 + b],
        [sx * 26, -4 + wingFlap * 0.7],
        [sx * 23, 2 + wingFlap * 0.4],
        [sx * 10, 3 + b],
      ],
      armorShade,
    );
    stroke(ctx, [[sx * 16, -18 + wingFlap], [sx * 28, -13 + wingFlap * 1.2]], wingTip, 1.4);
    stroke(ctx, [[sx * 14, -10 + b], [sx * 26, -4 + wingFlap * 0.7]], '#0d111b', 1.0);
    stroke(ctx, [[sx * 12, -2 + b], [sx * 23, 4 + wingFlap * 0.4]], '#0d111b', 1.0);
  }

  // ---- Long angelic steel spear angled diagonally behind/beside shoulder ----
  stroke(ctx, [[15, 25 + b], [20, -25 + b]], dark, 3.0);
  stroke(ctx, [[15, 25 + b], [20, -25 + b]], gold, 1.5);
  // Gleaming cross-guard + radiant double-edged spearhead
  metalBox(ctx, 16, -17 + b, 8, 2, gold);
  poly(
    ctx,
    [
      [16, -18 + b],
      [20, -33 + b],
      [24, -18 + b],
      [20, -15 + b],
    ],
    goldCore,
  );
  stroke(ctx, [[20, -32 + b], [20, -16 + b]], gold, 1.1);
  if (!isBack && Math.sin(t * 7) > -0.1) {
    glow(ctx, 20, -26 + b, 8, gold, 0.42);
  }

  // ---- Sleek obsidian greaves & armored boots ----
  vbox(ctx, -7, 10 + b, 6, 12, dark);
  vbox(ctx, 1, 10 + b, 6, 12, dark);
  px(ctx, -6, 12 + b, 1, 8, darkLite);
  px(ctx, 2, 12 + b, 1, 8, darkLite);
  vbox(ctx, -8, 20 + b, 7, 6, armor);
  vbox(ctx, 1, 20 + b, 7, 6, armor);
  px(ctx, -8, 25, 7, 1, '#0d111b');
  px(ctx, 1, 25, 7, 1, '#0d111b');

  // ---- Crisp high-contrast Exorcist Lieutenant white/obsidian tunic ----
  poly(
    ctx,
    [
      [-9, -7 + b],
      [9, -7 + b],
      [12, 14 + b],
      [0, 12 + b],
      [-12, 14 + b],
    ],
    armor,
  );
  px(ctx, -8, -6 + b, 2, 18, '#ffffff');
  px(ctx, 6, -6 + b, 2, 18, armorShade);
  // Obsidian waist sash & crisp cross-buckle belt
  metalBox(ctx, -9, 4 + b, 18, 4, dark);
  px(ctx, -2, 4 + b, 4, 4, gold);
  // Armored shoulder pauldrons
  poly(ctx, [[-13, -7 + b], [-7, -9 + b], [-7, -2 + b], [-13, -1 + b]], dark);
  poly(ctx, [[13, -7 + b], [7, -9 + b], [7, -2 + b], [13, -1 + b]], dark);
  px(ctx, -12, -7 + b, 5, 1, gold);
  px(ctx, 7, -7 + b, 5, 1, gold);

  if (!isBack) {
    // High-contrast collar X-emblem & side gold lacing
    stroke(ctx, [[-6, -6 + b], [0, 2 + b], [6, -6 + b]], dark, 1.8);
    px(ctx, -1, -2 + b, 2, 6, gold);
    // Arms (left fist ready, right gripping spear shaft)
    vbox(ctx, -14, -2 + b, 5, 11, dark);
    vbox(ctx, 9, -2 + b, 5, 10, dark);
    metalBox(ctx, -14, 6 + b, 5, 3, armor);
    metalBox(ctx, 9, 5 + b, 5, 3, armor);
  } else {
    // Distinct Back View: twin wing-harness straps & spine buckle
    stroke(ctx, [[-8, -5 + b], [8, 6 + b]], dark, 2.0);
    stroke(ctx, [[8, -5 + b], [-8, 6 + b]], dark, 2.0);
    metalBox(ctx, -3, -2 + b, 6, 6, gold);
  }

  // ---- Head: iconic matte-black Exorcist LED helmet, twin bone horns & cracked halo ----
  const hy = -21 + b;
  // Floating tilted cracked golden halo above crown
  ctx.save();
  ctx.translate(0, hy - 9 + Math.sin(t * 4.5) * 0.8);
  ctx.rotate(-0.14);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 2.8, 0, 0.25, Math.PI * 2 - 0.15);
  ctx.stroke();
  ctx.restore();

  // Twin swept white/black Exorcist helm horns
  for (const sx of [-1, 1] as const) {
    poly(
      ctx,
      [
        [sx * 4, hy + 2],
        [sx * 10, hy - 7],
        [sx * 13, hy - 11],
        [sx * 8, hy - 1],
      ],
      armor,
    );
    stroke(ctx, [[sx * 6, hy - 2], [sx * 11, hy - 7]], dark, 1.3);
  }
  // Smooth rounded obsidian helm mask
  organicBox(ctx, -8, hy + 1, 16, 13, dark);
  px(ctx, -6, hy + 2, 12, 1, darkLite);

  if (!isBack) {
    // Glowing fierce LED Exorcist chevron eyes
    poly(ctx, [[-6, hy + 5], [-1, hy + 7], [-2, hy + 9], [-6, hy + 7]], gold, '', 0);
    poly(ctx, [[6, hy + 5], [1, hy + 7], [2, hy + 9], [6, hy + 7]], gold, '', 0);
    px(ctx, -5, hy + 6, 2, 1, goldCore);
    px(ctx, 3, hy + 6, 2, 1, goldCore);
    // Razor-sharp glowing Exorcist LED grin
    stroke(
      ctx,
      [
        [-5, hy + 10],
        [-2.5, hy + 12],
        [0, hy + 10.5],
        [2.5, hy + 12],
        [5, hy + 10],
      ],
      goldCore,
      1.3,
    );
    glow(ctx, 0, hy + 8, 8, gold, 0.24);
  } else {
    // Silver hair bob emerging beneath back of helmet
    poly(ctx, [[-8, hy + 4], [8, hy + 4], [9, hy + 14], [0, hy + 16], [-9, hy + 14]], armor);
    stroke(ctx, [[-4, hy + 5], [-4, hy + 14]], armorShade, 1.2);
    stroke(ctx, [[4, hy + 5], [4, hy + 14]], armorShade, 1.2);
  }
};

const drawStriker: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.6) * 1);
  const tailFlick = Math.sin(t * 14) * 1.4;
  const poncho = pal.shiny ? '#38bdf8' : '#fef3c7';
  const ponchoShade = pal.shiny ? '#0284c7' : '#d6c18e';
  const ponchoStripe = pal.shiny ? '#1e3a8a' : '#991b1b';
  const hat = pal.shiny ? '#312e81' : '#1c1917';
  const hatEdge = pal.shiny ? '#6366f1' : '#44403c';
  const skin = pal.shiny ? '#9f1239' : '#dc2626';
  const skinDeep = pal.shiny ? '#4c0519' : '#7f1d1d';
  const leather = '#451a03';
  const accent = pal.shiny ? '#22d3ee' : '#f59e0b';
  const glowCol = pal.shiny ? '#67e8f9' : '#fde047';

  // ---- Ground shadow + desert high-noon glow ----
  groundShadow(ctx, 21, 5.2, 26, accent);
  glow(ctx, 18, 0 + b, 15, glowCol, 0.14);

  // ---- Segmented coiled rattlesnake imp tail buzzing behind hip ----
  stroke(
    ctx,
    [
      [-7, 11 + b],
      [-17, 17 + b],
      [-24, 15 + b],
      [-26 + tailFlick * 0.4, 8 + b],
    ],
    skinDeep,
    3.4,
  );
  stroke(
    ctx,
    [
      [-7, 11 + b],
      [-17, 17 + b],
      [-24, 15 + b],
      [-26 + tailFlick * 0.4, 8 + b],
    ],
    skin,
    1.8,
  );
  // Buzzing golden rattle tip beads
  ell(ctx, -26 + tailFlick, 6 + b, 2.0, 1.5, '#d6c18e');
  ell(ctx, -26 - tailFlick * 0.5, 3 + b, 1.5, 1.3, accent);

  // ---- Western spurred leather boots & dark outlaw jeans ----
  vbox(ctx, -7, 12 + b, 6, 9, '#1c1917');
  vbox(ctx, 1, 12 + b, 6, 9, '#1c1917');
  vbox(ctx, -8, 19 + b, 7, 7, leather);
  vbox(ctx, 1, 19 + b, 7, 7, leather);
  px(ctx, -10, 23 + b, 2, 1, accent); // spur rowel L
  px(ctx, 8, 23 + b, 2, 1, accent); // spur rowel R
  px(ctx, -8, 25, 7, 1, '#0d111b');
  px(ctx, 1, 25, 7, 1, '#0d111b');

  // ---- Iconic tattered cream-gold outlaw poncho with crimson band stripe & fringe ----
  poly(
    ctx,
    [
      [-12, -6 + b],
      [12, -6 + b],
      [18, 9 + b],
      [13, 12 + b],
      [0, 16 + b],
      [-13, 12 + b],
      [-18, 9 + b],
    ],
    poncho,
  );
  // Inner poncho fold shadow
  poly(ctx, [[-12, -4 + b], [-7, -4 + b], [-13, 11 + b], [-17, 9 + b]], ponchoShade, '', 0);
  poly(ctx, [[12, -4 + b], [7, -4 + b], [13, 11 + b], [17, 9 + b]], ponchoShade, '', 0);
  // Bold woven crimson & gold horizontal outlaw stripe
  stroke(ctx, [[-16, 6 + b], [0, 10 + b], [16, 6 + b]], ponchoStripe, 2.4);
  stroke(ctx, [[-15, 8.5 + b], [0, 12.5 + b], [15, 8.5 + b]], accent, 1.1);
  // Fringe tassels across bottom hem
  for (let i = -3; i <= 3; i += 1) {
    const tx = i * 4.2;
    const ty = 13 + b - Math.abs(i) * 1.1;
    px(ctx, tx, ty, 1.5, 3.2, ponchoShade);
  }

  if (!isBack) {
    // High red neckerchief + heavy outlaw belt & skull buckle peek
    poly(ctx, [[-7, -7 + b], [7, -7 + b], [0, 0 + b]], ponchoStripe);
    px(ctx, -4, -6 + b, 8, 1, '#ef4444');
    // Leather gun hand steadying the Carmine Blessed Rifle
    organicBox(ctx, -14, 2 + b, 5, 5, skin);
    metalBox(ctx, -15, 0 + b, 6, 3, leather);

    // ---- Iconic Carmine Blessed Rifle / sniper carbine gleaming across right hip ----
    poly(ctx, [[1, 3 + b], [9, 2 + b], [10, 6 + b], [2, 6 + b]], leather); // wood stock
    metalBox(ctx, 8, 0 + b, 21, 3.5, '#cbd5e1'); // long blessed steel barrel
    metalBox(ctx, 13, -3 + b, 7, 2.5, '#334155'); // sniper scope
    px(ctx, 10, 1 + b, 17, 1, glowCol); // golden blessed rune strip
    if (Math.sin(t * 7) > -0.1) {
      glow(ctx, 29, 2 + b, 7, glowCol, 0.52);
      px(ctx, 28, 1 + b, 2, 2, '#ffffff');
    }
  } else {
    // ---- Distinct Back View: crossed leather rifle sling & back poncho fold ----
    stroke(ctx, [[-9, -5 + b], [9, 10 + b]], leather, 2.4);
    stroke(ctx, [[12, 16 + b], [21, -8 + b]], '#64748b', 2.0); // slung barrel tip
    px(ctx, 19, -8 + b, 3, 2, glowCol);
  }

  // ---- Head: sharp crimson rattlesnake-imp face, striped horns & wide outlaw cowboy hat ----
  const hy = -20 + b;
  organicBox(ctx, -6, hy + 2, 12, 11, skin);
  // Subtle dark jawline & pointed imp chin
  px(ctx, -5, hy + 11, 10, 2, skinDeep);

  // Curved black-and-white striped imp horns piercing outside the hatband
  for (const sx of [-1, 1] as const) {
    poly(
      ctx,
      [
        [sx * 6, hy],
        [sx * 14, hy - 8],
        [sx * 18, hy - 4],
        [sx * 12, hy],
      ],
      '#f8fafc',
    );
    stroke(ctx, [[sx * 9, hy - 3], [sx * 11, hy - 1]], '#0f172a', 1.6);
    stroke(ctx, [[sx * 12, hy - 6], [sx * 14, hy - 3]], '#0f172a', 1.6);
  }

  // Wide-brimmed dark western cowboy hat with creased crown & gold band
  poly(
    ctx,
    [
      [-16, hy + 3],
      [16, hy + 3],
      [13, hy],
      [-13, hy],
    ],
    hat,
  );
  poly(
    ctx,
    [
      [-8, hy + 1],
      [-7, hy - 7],
      [-2, hy - 6],
      [0, hy - 8],
      [2, hy - 6],
      [7, hy - 7],
      [8, hy + 1],
    ],
    hat,
  );
  px(ctx, -14, hy + 2, 28, 1, hatEdge); // brim top highlight
  px(ctx, -7, hy - 1, 14, 2, accent); // brass hatband
  px(ctx, -2, hy - 1, 4, 2, glowCol); // front hat emblem

  if (!isBack) {
    // Menacing glowing venomous yellow-green eyes + narrow vertical slit pupils
    px(ctx, -5, hy + 6, 4, 3, '#0f172a');
    px(ctx, 1, hy + 6, 4, 3, '#0f172a');
    px(ctx, -4, hy + 7, 3, 2, '#facc15');
    px(ctx, 1, hy + 7, 3, 2, '#facc15');
    px(ctx, -3, hy + 7, 1, 2, '#0f172a');
    px(ctx, 2, hy + 7, 1, 2, '#0f172a');
    // Sharp white toothy rattlesnake smirk
    px(ctx, -4, hy + 11, 8, 2, '#0f172a');
    px(ctx, -3, hy + 11, 2, 1, glowCol);
    px(ctx, 1, hy + 11, 2, 1, glowCol);
  } else {
    px(ctx, -5, hy + 5, 10, 6, skinDeep);
    px(ctx, -2, hy + 6, 4, 4, '#0f172a'); // back neck stripes
  }
};

const drawMammon: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.9) * 1.2);
  const bellSwing = Math.sin(t * 5.0) * 1.8;
  const green = pal.shiny ? '#dc2626' : '#16a34a';
  const greenMid = pal.shiny ? '#991b1b' : '#15803d';
  const dark = pal.shiny ? '#450a0a' : '#14532d';
  const lime = pal.shiny ? '#f87171' : '#4ade80';
  const gold = pal.shiny ? '#34d399' : '#facc15';
  const goldLite = '#fef9c3';
  const skin = '#f1f5f9';
  const skinShade = '#cbd5e1';

  // ---- Ground shadow + greedy emerald reflection ----
  groundShadow(ctx, 25, 6.2, 26, green);
  glow(ctx, 0, 2 + b, 27, gold, 0.14);

  // ---- Floating orbiting gold Greed coins (depth-sorted) ----
  const coins: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i < 4; i += 1) {
    const ang = t * 2.3 + (i * Math.PI) / 2;
    coins.push({
      x: Math.cos(ang) * 24,
      y: Math.sin(ang) * 7 + 1 + b + Math.sin(t * 4.5 + i) * 1.5,
      z: Math.sin(ang),
    });
  }
  for (const c of coins) {
    if (c.z >= 0) continue;
    ell(ctx, c.x, c.y, 2.5, 2.5, gold);
    px(ctx, c.x - 0.5, c.y - 1.5, 1, 3, '#b45309');
  }

  // ---- Four splayed articulated jester-spider arms ----
  // Upper pair waving greedily with white jester gloves & cash wad
  stroke(ctx, [[-12, -2 + b], [-21, -7 + b], [-25, -13 + b + bellSwing * 0.4]], dark, 3.8);
  stroke(ctx, [[-12, -2 + b], [-21, -7 + b], [-25, -13 + b + bellSwing * 0.4]], green, 1.8);
  ell(ctx, -25, -13 + b + bellSwing * 0.4, 3.0, 2.8, skin);
  stroke(ctx, [[12, -2 + b], [21, -7 + b], [25, -13 + b - bellSwing * 0.4]], dark, 3.8);
  stroke(ctx, [[12, -2 + b], [21, -7 + b], [25, -13 + b - bellSwing * 0.4]], green, 1.8);
  ell(ctx, 25, -13 + b - bellSwing * 0.4, 3.0, 2.8, skin);
  // Green cash wad clutched in upper-right hand
  if (!isBack) {
    vbox(ctx, 22, -19 + b - bellSwing * 0.4, 6, 4, '#22c55e');
    px(ctx, 23, -18 + b - bellSwing * 0.4, 4, 2, goldLite);
  }
  // Lower pair splayed spider-style bracing hips
  stroke(ctx, [[-13, 6 + b], [-23, 10 + b], [-24, 17 + b]], dark, 3.6);
  stroke(ctx, [[13, 6 + b], [23, 10 + b], [24, 17 + b]], dark, 3.6);
  ell(ctx, -24, 17 + b, 2.6, 2.4, skinShade);
  ell(ctx, 24, 17 + b, 2.6, 2.4, skinShade);

  // ---- Stubby jester boots beneath massive pear-shaped body ----
  poly(ctx, [[-11, 20 + b], [-4, 20 + b], [-3, 26], [-13, 26]], dark);
  poly(ctx, [[4, 20 + b], [11, 20 + b], [13, 26], [3, 26]], dark);
  ell(ctx, -13, 24, 1.6, 1.6, gold); // curled boot tip bell L
  ell(ctx, 13, 24, 1.6, 1.6, gold); // curled boot tip bell R

  // ---- Huge pear-shaped Christmas-tree / Greed jester torso ----
  poly(
    ctx,
    [
      [-12, -8 + b],
      [12, -8 + b],
      [19, 6 + b],
      [16, 18 + b],
      [9, 22 + b],
      [0, 19 + b],
      [-9, 22 + b],
      [-16, 18 + b],
      [-19, 6 + b],
    ],
    dark,
  );
  poly(
    ctx,
    [
      [-9, -6 + b],
      [9, -6 + b],
      [14, 7 + b],
      [11, 17 + b],
      [0, 15 + b],
      [-11, 17 + b],
      [-14, 7 + b],
    ],
    green,
  );
  // Zigzag bright green jester hem trim
  stroke(
    ctx,
    [
      [-15, 16 + b],
      [-10, 19 + b],
      [-5, 16 + b],
      [0, 19 + b],
      [5, 16 + b],
      [10, 19 + b],
      [15, 16 + b],
    ],
    lime,
    1.5,
  );

  // Thick spiked jester collar ruff wrapping shoulders
  poly(
    ctx,
    [
      [-17, -8 + b],
      [-11, -3 + b],
      [-6, -7 + b],
      [0, -2 + b],
      [6, -7 + b],
      [11, -3 + b],
      [17, -8 + b],
      [14, -12 + b],
      [-14, -12 + b],
    ],
    gold,
  );
  stroke(ctx, [[-15, -9 + b], [15, -9 + b]], goldLite, 1.1);

  if (!isBack) {
    // Center bright emerald belly diamond + gleaming $ Greed emblem
    poly(ctx, [[0, -2 + b], [9, 6 + b], [0, 14 + b], [-9, 6 + b]], greenMid);
    // Crisp pixel '$' coin logo
    px(ctx, -1, 1 + b, 2, 10, gold);
    px(ctx, -3, 2 + b, 6, 2, gold);
    px(ctx, -3, 5 + b, 6, 2, gold);
    px(ctx, -3, 8 + b, 6, 2, gold);
    px(ctx, -2, 2 + b, 2, 1, goldLite);
    glow(ctx, 0, 6 + b, 10, gold, 0.28);
    // Heavy belt buckle dots
    ell(ctx, -9, 12 + b, 1.6, 1.6, gold);
    ell(ctx, 9, 12 + b, 1.6, 1.6, gold);
  } else {
    // Distinct Back View: bold vertical spine seam + glowing green diamond spots
    px(ctx, -1, -6 + b, 2, 22, gold);
    for (let i = 0; i < 3; i += 1) {
      const dy = -1 + i * 6 + b;
      poly(ctx, [[0, dy - 2], [4, dy], [0, dy + 2], [-4, dy]], lime);
    }
  }

  // ---- Head: chalk-white clown skull, giant striped fool's horns + crown + bells ----
  const hy = -20 + b;
  // Twin giant curving striped jester fool's horns with swaying gold bells
  for (const sx of [-1, 1] as const) {
    poly(
      ctx,
      [
        [sx * 5, hy + 2],
        [sx * 14, hy - 8],
        [sx * 24, hy - 6 + bellSwing * sx * 0.4],
        [sx * 19, hy + 2 + bellSwing * sx * 0.3],
        [sx * 12, hy + 4],
      ],
      green,
    );
    stroke(ctx, [[sx * 10, hy - 3], [sx * 12, hy + 2]], dark, 2.0);
    stroke(ctx, [[sx * 16, hy - 6], [sx * 17, hy]], lime, 1.8);
    // Swaying gold jester bell at horn tip
    ell(ctx, sx * 24, hy - 5 + bellSwing * sx * 0.4, 3.0, 3.0, gold);
    ell(ctx, sx * 23, hy - 6 + bellSwing * sx * 0.4, 1.1, 1.1, goldLite);
  }
  // Small golden Sin-of-Greed crown nestled between horns
  poly(
    ctx,
    [
      [-6, hy + 2],
      [-7, hy - 5],
      [-3, hy - 2],
      [0, hy - 8],
      [3, hy - 2],
      [7, hy - 5],
      [6, hy + 2],
    ],
    gold,
  );
  px(ctx, -1, hy - 3, 2, 2, lime);

  organicBox(ctx, -8, hy + 1, 16, 12, skin);
  px(ctx, -7, hy + 11, 14, 2, skinShade);

  if (!isBack) {
    // Classic clown dark cheek triangles & glowing green zigzag eyes
    poly(ctx, [[-5, hy + 3], [-3, hy + 3], [-4, hy + 6]], dark, '', 0);
    poly(ctx, [[3, hy + 3], [5, hy + 3], [4, hy + 6]], dark, '', 0);
    px(ctx, -6, hy + 6, 4, 2, '#0f172a');
    px(ctx, 2, hy + 6, 4, 2, '#0f172a');
    px(ctx, -5, hy + 6, 2, 2, lime);
    px(ctx, 3, hy + 6, 2, 2, lime);
    // Huge sharp greedy clown grin
    stroke(ctx, [[-6, hy + 10], [-3, hy + 12], [0, hy + 10.5], [3, hy + 12], [6, hy + 10]], '#0f172a', 1.8);
    px(ctx, -3, hy + 10, 6, 1, goldLite);
  } else {
    px(ctx, -6, hy + 4, 12, 7, greenMid);
    stroke(ctx, [[-5, hy + 4], [5, hy + 10]], gold, 1.3);
  }

  // Front orbiting gold coins pass
  for (const c of coins) {
    if (c.z < 0) continue;
    glow(ctx, c.x, c.y, 5, gold, 0.32);
    ell(ctx, c.x, c.y, 2.7, 2.7, gold);
    px(ctx, c.x - 1, c.y - 1.5, 1.2, 1.5, goldLite);
  }
};

const drawAsmodeus: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.7) * 1.3);
  const plumeSway = Math.sin(t * 2.1) * 2.0;
  const blue = pal.shiny ? '#9f1239' : '#1e3a8a';
  const blueDeep = pal.shiny ? '#4c0519' : '#172554';
  const blueLite = pal.shiny ? '#f43f5e' : '#3b82f6';
  const flame = pal.shiny ? '#facc15' : '#38bdf8';
  const flameCore = pal.shiny ? '#fef9c3' : '#e0f2fe';
  const magenta = pal.shiny ? '#c084fc' : '#ec4899';
  const magLite = '#fbcfe8';
  const skin = pal.shiny ? '#27272a' : '#1e1b4b';
  const gold = '#facc15';

  // ---- Ground shadow + neon Ozzie's stage glow ----
  groundShadow(ctx, 26, 6.5, 26, flame);
  glow(ctx, 0, -4 + b, 30, flame, 0.2);

  // ---- Dramatic fanned iridescent peacock/rooster tail plumage ----
  energyPoly(
    ctx,
    [
      [-26 - plumeSway * 0.4, 15 + b],
      [-31 - plumeSway, -4 + b],
      [-21, -21 + b],
      [0, -27 + b],
      [21, -21 + b],
      [31 + plumeSway, -4 + b],
      [26 + plumeSway * 0.4, 15 + b],
      [14, 20 + b],
      [-14, 20 + b],
    ],
    flame,
    blueDeep,
    -27,
    20,
  );
  // Glowing peacock eyespots ringing the tail fan
  const eyeAngles = [-2.4, -1.9, -1.25, -0.75];
  for (let i = 0; i < eyeAngles.length; i += 1) {
    const a = eyeAngles[i];
    const ex = Math.cos(a) * 23;
    const ey = Math.sin(a) * 18 + 2 + b;
    ell(ctx, ex, ey, 3.6, 3.6, magenta);
    ell(ctx, ex, ey, 2.0, 2.0, flame);
    ell(ctx, ex, ey, 0.9, 0.9, '#0f172a');
  }

  // ---- Tall royal boots peeking under sequined coattails ----
  vbox(ctx, -8, 17 + b, 6, 9, blueDeep);
  vbox(ctx, 2, 17 + b, 6, 9, blueDeep);
  px(ctx, -8, 22 + b, 6, 2, gold);
  px(ctx, 2, 22 + b, 6, 2, gold);

  // ---- Broad showman royal-blue tuxedo torso + coattails ----
  poly(
    ctx,
    [
      [-13, -6 + b],
      [13, -6 + b],
      [16, 16 + b],
      [7, 19 + b],
      [0, 14 + b],
      [-7, 19 + b],
      [-16, 16 + b],
    ],
    blue,
  );
  // Flaming blue shoulder mane / feather boa ruff
  energyPoly(
    ctx,
    [
      [-18, -5 + b],
      [-15, -13 + b],
      [0, -10 + b],
      [15, -13 + b],
      [18, -5 + b],
      [12, -1 + b],
      [-12, -1 + b],
    ],
    flame,
    blueLite,
    -13,
    -1,
  );

  if (!isBack) {
    // Hot-pink plunging sequined lapels + crisp white jabot + bow-tie
    poly(ctx, [[-11, -5 + b], [-3, -5 + b], [-1, 10 + b], [-9, 7 + b]], magenta);
    poly(ctx, [[11, -5 + b], [3, -5 + b], [1, 10 + b], [9, 7 + b]], magenta);
    poly(ctx, [[-3, -5 + b], [3, -5 + b], [0, 8 + b]], '#f8fafc', '', 0);
    // Glittering pink heart bow-tie & gold stage belt
    poly(ctx, [[-5, -5 + b], [0, -3 + b], [5, -5 + b], [5, -1 + b], [0, -3 + b], [-5, -1 + b]], magenta);
    px(ctx, -1, -4 + b, 2, 2, magLite);
    metalBox(ctx, -11, 10 + b, 22, 3, gold);
    px(ctx, -2, 10 + b, 4, 3, magenta);

    // Flamboyant showman arms with blazing blue-fire cuffs
    vbox(ctx, -19, -3 + b, 7, 13, blueDeep);
    vbox(ctx, 12, -3 + b, 7, 13, blueDeep);
    px(ctx, -19, 6 + b, 7, 2, magenta);
    px(ctx, 12, 6 + b, 7, 2, magenta);
    // Floating blue-fire ember orb over left palm + magenta heart over right palm
    const orbY = Math.sin(t * 5) * 1.6;
    glow(ctx, -17, -1 + b + orbY, 7, flame, 0.52);
    ell(ctx, -17, -1 + b + orbY, 2.8, 3.2, flame);
    ell(ctx, -17, -1 + b + orbY, 1.3, 1.6, flameCore);
    glow(ctx, 17, -1 + b - orbY, 6, magenta, 0.45);
    ell(ctx, 16, -2 + b - orbY, 1.6, 1.6, magenta);
    ell(ctx, 18, -2 + b - orbY, 1.6, 1.6, magenta);
    poly(ctx, [[14.5, -1 + b - orbY], [19.5, -1 + b - orbY], [17, 2 + b - orbY]], magenta, '', 0);
  } else {
    // Distinct Back View: bold sequined coattail spine + big magenta eyespot badge
    px(ctx, -1, -5 + b, 2, 18, gold);
    ell(ctx, 0, 5 + b, 5.5, 5.5, magenta);
    ell(ctx, 0, 5 + b, 2.8, 2.8, flame);
  }

  // ---- Iconic Triple-Head Rooster/Demon Crown & Blazing Mane ----
  const hy = -22 + b;
  const flicker = Math.sin(t * 11) * 1.6;
  // Roaring blue flame rooster crest & twin side horns
  energyPoly(
    ctx,
    [
      [-14, hy + 12],
      [-17, hy + 2],
      [-11, hy - 7 - flicker * 0.5],
      [-4, hy - 4],
      [0, hy - 13 + flicker],
      [4, hy - 4],
      [11, hy - 7 - flicker * 0.5],
      [17, hy + 2],
      [14, hy + 12],
    ],
    flameCore,
    blueLite,
    hy - 13,
    hy + 12,
  );
  // Central dark indigo rooster-showman head
  organicBox(ctx, -7, hy + 2, 14, 12, skin);
  // Flanking side demon mask heads (bull/goat Oz motifs!)
  organicBox(ctx, -14, hy + 4, 7, 8, skin);
  organicBox(ctx, 7, hy + 4, 7, 8, skin);

  if (!isBack) {
    // Glowing cyan central eyes + curved golden beak smirk
    px(ctx, -5, hy + 6, 3, 2, flame);
    px(ctx, 2, hy + 6, 3, 2, flame);
    px(ctx, -4, hy + 6, 1, 1, flameCore);
    px(ctx, 3, hy + 6, 1, 1, flameCore);
    poly(ctx, [[-2, hy + 9], [2, hy + 9], [0, hy + 13]], gold);
    // Side head glowing magenta eyes
    px(ctx, -12, hy + 7, 2, 2, magenta);
    px(ctx, 10, hy + 7, 2, 2, magenta);
    glow(ctx, 0, hy + 5, 11, flame, 0.25);
  } else {
    px(ctx, -6, hy + 5, 12, 7, blueDeep);
    px(ctx, -3, hy + 2, 6, 3, magenta);
  }
};

// ---------------------------------------------------------------------------
// 3. SEGA GENESIS (3): Death Adder, Shadow Master, Seven Force
// ---------------------------------------------------------------------------

const drawDeathAdder: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.7) * 1.1);
  const capeSway = Math.sin(t * 2.3) * 2.2;
  const armor = pal.shiny ? '#1e3a8a' : '#991b1b';
  const armorDeep = pal.shiny ? '#172554' : '#450a0a';
  const armorLite = pal.shiny ? '#3b82f6' : '#dc2626';
  const gold = pal.shiny ? '#38bdf8' : '#f59e0b';
  const goldLite = pal.shiny ? '#e0f2fe' : '#fde68a';
  // Canon eerie pale-mint giant skin from themedUniverses.ts (`skinColor: 0x6ee7b7`)
  const skin = pal.shiny ? '#cbd5e1' : '#6ee7b7';
  const skinShade = pal.shiny ? '#64748b' : '#10b981';
  const blade = pal.shiny ? '#67e8f9' : '#e2e8f0';
  const bladeEdge = pal.shiny ? '#cffafe' : '#f8fafc';

  // ---- Ground shadow + Golden Axe shockwave reflection ----
  groundShadow(ctx, 25, 6.2, 26, gold);
  glow(ctx, 18, -10 + b, 15, gold, 0.16);

  // ---- Sweeping tattered dark-crimson war cape ----
  poly(
    ctx,
    [
      [-15, -10 + b],
      [15, -10 + b],
      [23 + capeSway * 0.6, 8 + b],
      [21 + capeSway, 23 + b],
      [11, 20 + b],
      [2, 23 + b],
      [-7, 20 + b],
      [-19 + capeSway * 0.8, 23 + b],
      [-22 + capeSway * 0.5, 7 + b],
    ],
    armorDeep,
  );
  stroke(ctx, [[-14, -4 + b], [-18 + capeSway * 0.6, 21 + b]], armor, 1.8);
  stroke(ctx, [[14, -4 + b], [19 + capeSway * 0.7, 21 + b]], armor, 1.8);

  // ---- Massive iconic double-headed GOLDEN AXE held right ----
  stroke(ctx, [[16, 24 + b], [20, -25 + b]], '#78350f', 3.4);
  stroke(ctx, [[16, 24 + b], [20, -25 + b]], gold, 1.2);
  // Axe socket collar
  metalBox(ctx, 16, -18 + b, 8, 5, gold);
  // Twin curved crescent steel axe blades
  poly(
    ctx,
    [
      [16, -18 + b],
      [8, -24 + b],
      [9, -11 + b],
      [16, -13 + b],
    ],
    blade,
  );
  poly(
    ctx,
    [
      [24, -18 + b],
      [32, -25 + b],
      [31, -10 + b],
      [24, -13 + b],
    ],
    blade,
  );
  stroke(ctx, [[9, -23 + b], [9, -12 + b]], bladeEdge, 1.5);
  stroke(ctx, [[31, -24 + b], [31, -11 + b]], bladeEdge, 1.5);
  // Pommel spike
  poly(ctx, [[17, -25 + b], [20, -31 + b], [23, -25 + b]], goldLite);
  if (!isBack && Math.sin(t * 6.5) > 0) {
    glow(ctx, 29, -17 + b, 8, gold, 0.44);
  }

  // ---- Heavy armored greaves & spiked tyrant boots ----
  metalBox(ctx, -11, 10 + b, 9, 13, armorDeep);
  metalBox(ctx, 2, 10 + b, 9, 13, armorDeep);
  metalBox(ctx, -11, 13 + b, 9, 3, gold); // knee plate L
  metalBox(ctx, 2, 13 + b, 9, 3, gold); // knee plate R
  vbox(ctx, -12, 21 + b, 10, 5, armor);
  vbox(ctx, 2, 21 + b, 10, 5, armor);
  px(ctx, -12, 25, 10, 1, '#0d111b');
  px(ctx, 2, 25, 10, 1, '#0d111b');

  // ---- Broad crimson plate cuirass & spiked golden pauldrons ----
  metalBox(ctx, -13, -7 + b, 26, 18, armor);
  px(ctx, -12, -6 + b, 24, 2, armorLite);
  // Broad riveted tyrant belt + skull emblem
  metalBox(ctx, -13, 6 + b, 26, 5, armorDeep);
  metalBox(ctx, -4, 6 + b, 8, 5, gold);

  if (!isBack) {
    // Forged golden chest harness crest
    poly(ctx, [[-8, -5 + b], [8, -5 + b], [0, 3 + b]], gold);
    px(ctx, -2, -3 + b, 4, 3, armorDeep);
    // Pale-mint muscular upper arms peeking beneath gold pauldrons
    organicBox(ctx, -19, 1 + b, 6, 8, skin);
    organicBox(ctx, 13, 1 + b, 6, 8, skin);
    px(ctx, -18, 7 + b, 4, 2, skinShade);
    px(ctx, 14, 7 + b, 4, 2, skinShade);
    metalBox(ctx, -20, 7 + b, 7, 5, gold); // gauntlet L
    metalBox(ctx, 13, 7 + b, 7, 5, gold); // gauntlet R
  } else {
    // Distinct Back View: reinforced spine armor plates & gold cross-straps
    stroke(ctx, [[-10, -5 + b], [10, 6 + b]], gold, 2.2);
    stroke(ctx, [[10, -5 + b], [-10, 6 + b]], gold, 2.2);
    metalBox(ctx, -4, -3 + b, 8, 8, armorDeep);
    px(ctx, -2, -1 + b, 4, 4, gold);
  }

  // Massive spiked golden shoulder pauldrons
  for (const sx of [-1, 1] as const) {
    metalBox(ctx, sx > 0 ? 12 : -22, -10 + b, 10, 10, gold);
    poly(ctx, [[sx * 16, -10 + b], [sx * 20, -16 + b], [sx * 21, -10 + b]], bladeEdge);
  }

  // ---- Head: towering horned barbarian skull-helm + pale-mint jaw ----
  const hy = -20 + b;
  // Sweeping huge ivory barbarian horns
  for (const sx of [-1, 1] as const) {
    poly(
      ctx,
      [
        [sx * 7, hy + 2],
        [sx * 16, hy - 9],
        [sx * 21, hy - 7],
        [sx * 17, hy + 1],
        [sx * 10, hy + 7],
      ],
      '#fef3c7',
    );
    stroke(ctx, [[sx * 12, hy - 2], [sx * 15, hy + 2]], '#92400e', 1.3);
  }
  metalBox(ctx, -8, hy + 1, 16, 12, armor);
  px(ctx, -2, hy - 2, 4, 4, gold); // helm ridge crest

  if (!isBack) {
    // Deep recessed visor slit + blazing amber eyes
    vbox(ctx, -6, hy + 5, 12, 4, '#09090b');
    px(ctx, -5, hy + 6, 3, 2, goldLite);
    px(ctx, 2, hy + 6, 3, 2, goldLite);
    glow(ctx, 0, hy + 7, 7, gold, 0.34);
    // Snarling eerie pale-mint giant jaw exposed under visor
    organicBox(ctx, -5, hy + 9, 10, 4, skin);
    px(ctx, -3, hy + 11, 6, 1, '#09090b');
  } else {
    metalBox(ctx, -7, hy + 6, 14, 6, armorDeep);
    px(ctx, -1, hy + 1, 2, 11, gold);
  }
};

const drawShadowMaster: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 4.0) * 1.2);
  const scarfWhip = Math.sin(t * 6.5) * 3.0;
  const cloak = pal.shiny ? '#0f766e' : '#312e81';
  const cloakDeep = pal.shiny ? '#115e59' : '#1e1b4b';
  const cloakLite = pal.shiny ? '#2dd4bf' : '#6366f1';
  const crimson = pal.shiny ? '#facc15' : '#f43f5e';
  const eye = pal.shiny ? '#fde047' : '#ef4444';
  const steel = '#cbd5e1';

  // ---- Subtle low-alpha Shadow Clone afterimages (SHURIKEN SHADOW CLONE STORM!) ----
  const cloneOff = 7 + Math.sin(t * 3.8) * 2.5;
  ctx.save();
  ctx.globalAlpha = 0.24;
  poly(
    ctx,
    [
      [-10 - cloneOff, -16 + b],
      [6 - cloneOff, -16 + b],
      [12 - cloneOff, 20 + b],
      [-16 - cloneOff, 20 + b],
    ],
    cloakLite,
    '',
    0,
  );
  poly(
    ctx,
    [
      [-6 + cloneOff, -16 + b],
      [10 + cloneOff, -16 + b],
      [16 + cloneOff, 20 + b],
      [-12 + cloneOff, 20 + b],
    ],
    crimson,
    '',
    0,
  );
  ctx.restore();

  // ---- Ground shadow + Neo-Zeed crimson mist ----
  groundShadow(ctx, 21, 5.5, 26, eye);
  glow(ctx, 0, -4 + b, 24, cloakLite, 0.16);

  // ---- 3 depth-sorted orbiting 4-point chrome SHURIKENS ----
  const shurikens: Array<{ x: number; y: number; z: number; rot: number }> = [];
  for (let i = 0; i < 3; i += 1) {
    const ang = t * 4.2 + (i * Math.PI * 2) / 3;
    shurikens.push({
      x: Math.cos(ang) * 24,
      y: Math.sin(ang) * 8 - 3 + b,
      z: Math.sin(ang),
      rot: t * 12 + i,
    });
  }
  const drawShuriken = (sx: number, sy: number, rot: number) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    poly(
      ctx,
      [
        [0, -4.2],
        [1.4, -1.4],
        [4.2, 0],
        [1.4, 1.4],
        [0, 4.2],
        [-1.4, 1.4],
        [-4.2, 0],
        [-1.4, -1.4],
      ],
      steel,
      '#0f172a',
      1.0,
    );
    px(ctx, -1, -1, 2, 2, eye);
    ctx.restore();
  };
  for (const sh of shurikens) {
    if (sh.z < 0) drawShuriken(sh.x, sh.y, sh.rot);
  }

  // ---- Whipping crimson Neo-Zeed shinobi scarf streaming behind ----
  poly(
    ctx,
    [
      [4, -8 + b],
      [17, -11 + b + scarfWhip * 0.4],
      [28, -5 + b + scarfWhip],
      [22, 0 + b + scarfWhip * 0.7],
      [12, -3 + b + scarfWhip * 0.2],
    ],
    crimson,
  );
  stroke(ctx, [[7, -8 + b], [26, -5 + b + scarfWhip]], '#fecdd3', 1.1);

  // ---- Billowing split-tail dark shinobi cloak ----
  poly(
    ctx,
    [
      [-12, -8 + b],
      [12, -8 + b],
      [20, 19 + b],
      [11, 23 + b],
      [0, 17 + b],
      [-11, 23 + b],
      [-20, 19 + b],
    ],
    cloak,
  );
  stroke(ctx, [[-11, -3 + b], [-16, 18 + b]], cloakDeep, 1.6);
  stroke(ctx, [[11, -3 + b], [16, 18 + b]], cloakDeep, 1.6);

  // ---- Ninja tabi boots & shin guards ----
  vbox(ctx, -7, 11 + b, 6, 14, '#0f172a');
  vbox(ctx, 1, 11 + b, 6, 14, '#0f172a');
  px(ctx, -7, 14 + b, 6, 2, crimson);
  px(ctx, 1, 14 + b, 6, 2, crimson);

  // ---- Sleek Neo-Zeed armored shinobi cuirass ----
  vbox(ctx, -9, -6 + b, 18, 17, cloakDeep);
  px(ctx, -8, -5 + b, 2, 13, cloakLite);
  px(ctx, 6, -5 + b, 2, 13, cloakLite);
  // Crisp Neo-Zeed crimson shoulder guards
  poly(ctx, [[-15, -7 + b], [-7, -9 + b], [-7, -1 + b], [-15, 0 + b]], crimson);
  poly(ctx, [[15, -7 + b], [7, -9 + b], [7, -1 + b], [15, 0 + b]], crimson);

  if (!isBack) {
    // Criss-crossed kunai bandolier + glowing crimson waist sash
    stroke(ctx, [[-8, -5 + b], [8, 6 + b]], steel, 1.6);
    px(ctx, -4, -3 + b, 2, 2, eye);
    px(ctx, 2, 2 + b, 2, 2, eye);
    metalBox(ctx, -9, 6 + b, 18, 3, crimson);
    // Arms crossed / readying ninjutsu seal
    vbox(ctx, -14, -2 + b, 5, 10, cloak);
    vbox(ctx, 9, -2 + b, 5, 10, cloak);
    // Glowing crimson energy katana blade emerging beside right fist
    stroke(ctx, [[12, 4 + b], [26, -12 + b]], eye, 2.2);
    stroke(ctx, [[12, 4 + b], [26, -12 + b]], '#fecaca', 0.9);
  } else {
    // Distinct Back View: diagonal katana scabbard strapped across cloak
    stroke(ctx, [[-10, -14 + b], [11, 16 + b]], '#0f172a', 3.4);
    stroke(ctx, [[-10, -14 + b], [11, 16 + b]], crimson, 1.3);
    px(ctx, -11, -15 + b, 4, 3, '#facc15');
  }

  // ---- Head: masked cyber-shinobi kabuto hood, crescent crest & glowing red visor ----
  const hy = -20 + b;
  vbox(ctx, -7, hy + 1, 14, 12, '#0f172a');
  // Armored headband + sweeping golden crescent crest
  px(ctx, -8, hy + 3, 16, 2, crimson);
  poly(
    ctx,
    [
      [-7, hy + 3],
      [-12, hy - 5],
      [-3, hy + 1],
      [0, hy - 3],
      [3, hy + 1],
      [12, hy - 5],
      [7, hy + 3],
    ],
    '#facc15',
  );
  if (!isBack) {
    // Piercing glowing crimson cyber-visor eye slits
    px(ctx, -5, hy + 7, 4, 2, eye);
    px(ctx, 1, hy + 7, 4, 2, eye);
    px(ctx, -4, hy + 7, 2, 1, '#fef08a');
    px(ctx, 2, hy + 7, 2, 1, '#fef08a');
    glow(ctx, 0, hy + 8, 9, eye, 0.36);
    // Mouth ninja mask fold
    px(ctx, -6, hy + 10, 12, 2, cloakDeep);
  } else {
    px(ctx, -6, hy + 5, 12, 7, cloakDeep);
    px(ctx, -7, hy + 3, 14, 2, crimson);
  }

  // Front orbiting shurikens pass
  for (const sh of shurikens) {
    if (sh.z >= 0) drawShuriken(sh.x, sh.y, sh.rot);
  }
};

const drawSevenForce: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.2) * 1.9);
  const fin = Math.sin(t * 4.8) * 2.4;
  const claw = Math.sin(t * 3.6) * 2.0;
  const gold = pal.shiny ? '#ec4899' : '#f59e0b';
  const goldLite = pal.shiny ? '#fbcfe8' : '#fef08a';
  const goldDeep = pal.shiny ? '#9d174d' : '#b45309';
  const red = pal.shiny ? '#7c3aed' : '#dc2626';
  const steel = '#334155';
  const steelLite = '#94a3b8';
  const cyan = pal.shiny ? '#34d399' : '#38bdf8';
  const cyanCore = '#ecfeff';

  // ---- Ground shadow + hovering Gunstar thruster pool ----
  groundShadow(ctx, 24, 5.5, 26, cyan);
  glow(ctx, 0, 2 + b, 28, cyan, 0.2);

  // ---- Twin lower articulated sentinel tentacle claws (Gunstar transforming pods!) ----
  for (const sx of [-1, 1] as const) {
    stroke(
      ctx,
      [
        [sx * 10, 8 + b],
        [sx * 19, 14 + b + claw * 0.6],
        [sx * 24, 20 + b - claw * 0.5],
      ],
      steel,
      4.2,
    );
    stroke(
      ctx,
      [
        [sx * 10, 8 + b],
        [sx * 19, 14 + b + claw * 0.6],
        [sx * 24, 20 + b - claw * 0.5],
      ],
      steelLite,
      1.6,
    );
    // Glowing red/cyan emitter blaster pod at each claw tip
    metalBox(ctx, sx > 0 ? 21 : -27, 17 + b - claw * 0.5, 6, 5, red);
    px(ctx, sx > 0 ? 23 : -25, 19 + b - claw * 0.5, 2, 2, cyanCore);
  }

  // ---- 4 articulated floating Gunstar mechanical wing-fins ----
  for (const sx of [-1, 1] as const) {
    // Upper transforming wing blade
    poly(
      ctx,
      [
        [sx * 12, -10 + b],
        [sx * 28, -22 + fin * sx],
        [sx * 31, -13 + fin * sx],
        [sx * 16, -2 + b],
      ],
      metalHex(gold),
    );
    stroke(ctx, [[sx * 14, -9 + b], [sx * 28, -19 + fin * sx]], goldLite, 1.3);
    // Lower wing stabilizer thruster
    poly(
      ctx,
      [
        [sx * 13, 0 + b],
        [sx * 29, 2 - fin * sx * 0.7],
        [sx * 25, 10 - fin * sx * 0.7],
        [sx * 12, 7 + b],
      ],
      red,
    );
    // Glowing thruster plasma nozzle
    glow(ctx, sx * 29, 5 - fin * sx * 0.7, 5, cyan, 0.45);
    px(ctx, sx > 0 ? 27 : -29, 4 - fin * sx * 0.7, 2, 2, cyanCore);
  }

  // ---- Top transforming Gunstar turret crest ----
  metalBox(ctx, -6, -21 + b, 12, 7, steel);
  poly(ctx, [[-4, -21 + b], [0, -28 + b], [4, -21 + b]], red);
  px(ctx, -1, -24 + b, 2, 3, goldLite);

  // ---- Central beveled octagonal Seven Force chassis ----
  poly(
    ctx,
    [
      [-9, -15 + b],
      [9, -15 + b],
      [15, -9 + b],
      [15, 7 + b],
      [9, 13 + b],
      [-9, 13 + b],
      [-15, 7 + b],
      [-15, -9 + b],
    ],
    gold,
  );
  // Dark inset bevel border & armor rivets
  poly(
    ctx,
    [
      [-7, -12 + b],
      [7, -12 + b],
      [12, -7 + b],
      [12, 5 + b],
      [7, 10 + b],
      [-7, 10 + b],
      [-12, 5 + b],
      [-12, -7 + b],
    ],
    goldDeep,
    '#0d111b',
    1.1,
  );
  px(ctx, -8, -14 + b, 16, 2, goldLite); // top bevel highlight

  if (!isBack) {
    // Crimson flanking shutter armor frames around central plasma eye
    metalBox(ctx, -11, -7 + b, 4, 12, red);
    metalBox(ctx, 7, -7 + b, 4, 12, red);
    // Iconic central translucent cyan plasma lens eye + rotating reticle ring
    metalBox(ctx, -7, -8 + b, 14, 14, steel);
    glassBox(ctx, -5, -6 + b, 10, 10, cyan);
    // Rotating inner targeting ring
    ctx.save();
    ctx.strokeStyle = cyanCore;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -1 + b, 4.2, t * 4, t * 4 + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
    ell(ctx, 0, -1 + b, 2.2, 2.2, cyanCore);
    glow(ctx, 0, -1 + b, 14, cyan, 0.45);
    // Energy arc linking upper fins into central lens when charging
    if (Math.sin(t * 9) > -0.2) {
      stroke(ctx, [[-18, -12 + b], [-11, -6 + b], [-6, -2 + b]], cyanCore, 1.1);
      stroke(ctx, [[18, -12 + b], [11, -6 + b], [6, -2 + b]], cyanCore, 1.1);
    }
  } else {
    // Distinct Back View: octagonal thruster matrix + twin crimson capacitor spines
    metalBox(ctx, -8, -7 + b, 16, 12, steel);
    metalBox(ctx, -10, -5 + b, 4, 8, red);
    metalBox(ctx, 6, -5 + b, 4, 8, red);
    glassBox(ctx, -4, -3 + b, 8, 4, cyan);
    glow(ctx, 0, 2 + b, 9, cyan, 0.38);
  }
  // Corner panel rivets
  px(ctx, -9, -11 + b, 1.5, 1.5, goldLite);
  px(ctx, 7.5, -11 + b, 1.5, 1.5, goldLite);
  px(ctx, -9, 7.5 + b, 1.5, 1.5, goldLite);
  px(ctx, 7.5, 7.5 + b, 1.5, 1.5, goldLite);
};

function metalHex(h: string): string {
  return adj(h, 1.08, 6);
}

// ---------------------------------------------------------------------------
// 4. THE MATRIX (3): Seraph, The Merovingian, Deus Ex Machina
// ---------------------------------------------------------------------------

const drawSeraph: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.1) * 1.0);
  const sashSway = Math.sin(t * 2.6) * 1.8;
  const gold = pal.shiny ? '#4ade80' : '#facc15';
  const goldLite = pal.shiny ? '#dcfce7' : '#fef9c3';
  const goldDeep = pal.shiny ? '#15803d' : '#b45309';
  const tunic = pal.shiny ? '#064e3b' : '#18181b';
  const tunicMid = pal.shiny ? '#065f46' : '#27272a';
  const tunicShade = pal.shiny ? '#022c22' : '#09090b';
  const silk = pal.shiny ? '#a7f3d0' : '#fef3c7';
  const skin = '#fde68a';
  const skinShade = '#d97706';

  // ---- Ground shadow + glowing golden Matrix reflection ----
  groundShadow(ctx, 22, 5.4, 26, gold);
  glow(ctx, 0, -1 + b, 27, gold, 0.18);

  // ---- Falling Golden Matrix digital code rain columns behind ----
  for (let i = 0; i < 6; i += 1) {
    const cx = -23 + i * 9.2;
    const speed = 11 + (i % 3) * 4.5;
    const cy = -28 + ((t * speed + i * 11) % 44);
    ctx.save();
    ctx.globalAlpha = 0.56;
    px(ctx, cx, cy - 3, 1.4, 2.5, goldDeep);
    px(ctx, cx, cy, 1.8, 3, goldDeep);
    px(ctx, cx, cy + 4, 1.8, 3, gold);
    px(ctx, cx, cy + 8, 1.8, 2.5, goldLite);
    px(ctx, cx + 0.3, cy + 11, 1.2, 1.2, '#ffffff');
    ctx.restore();
  }

  // ---- Rotating dual golden code guardian rings + orbital chi beads ----
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -1 + b, 20, t * 1.8, t * 1.8 + Math.PI * 1.32);
  ctx.stroke();
  ctx.strokeStyle = goldLite;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -1 + b, 23.5, -t * 1.3, -t * 1.3 + Math.PI * 0.95);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 4; i += 1) {
    const ang = t * 2.1 + (i * Math.PI) / 2;
    const bx = Math.cos(ang) * 21.5;
    const by = Math.sin(ang) * 16.5 - 2 + b;
    glow(ctx, bx, by, 4.2, gold, 0.38);
    ell(ctx, bx, by, 1.5, 1.5, goldLite);
  }

  // ---- Flowing Wing-Chun martial arts stance: trousers & ankle wraps ----
  poly(
    ctx,
    [[-10, 9 + b], [-2, 9 + b], [-3, 21 + b], [-11, 21 + b]],
    tunic,
  );
  poly(
    ctx,
    [[2, 9 + b], [10, 9 + b], [12, 21 + b], [4, 21 + b]],
    tunic,
  );
  // Draped trouser crease highlights & deep inner pleats
  stroke(ctx, [[-8, 11 + b], [-9, 19 + b]], tunicMid, 1.5);
  stroke(ctx, [[4, 11 + b], [5, 19 + b]], tunicMid, 1.5);
  stroke(ctx, [[-4, 11 + b], [-4, 19 + b]], tunicShade, 1.2);
  stroke(ctx, [[9, 11 + b], [10, 19 + b]], tunicShade, 1.2);
  // White kung-fu ankle wraps + cloth slippers
  px(ctx, -11, 20 + b, 8, 2, silk);
  px(ctx, 4, 20 + b, 8, 2, silk);
  vbox(ctx, -12, 22 + b, 9, 4, tunicShade);
  vbox(ctx, 3, 22 + b, 9, 4, tunicShade);
  px(ctx, -11, 25, 7, 1, silk);
  px(ctx, 4, 25, 7, 1, silk);

  // ---- High-collared Wing-Chun silk mandarin tunic with golden frog clasps ----
  poly(
    ctx,
    [
      [-9, -7 + b],
      [9, -7 + b],
      [12, 12 + b],
      [4, 11 + b],
      [0, 13 + b],
      [-4, 11 + b],
      [-12, 12 + b],
    ],
    tunic,
  );
  // Subtle embroidered vertical silk sheen bands + hem piping
  stroke(ctx, [[-8, -6 + b], [-11, 11 + b]], goldDeep, 1.3);
  stroke(ctx, [[8, -6 + b], [11, 11 + b]], goldDeep, 1.3);
  stroke(ctx, [[-11, 11 + b], [0, 12.5 + b], [11, 11 + b]], goldDeep, 1.1);
  px(ctx, -6, -6 + b, 1.5, 15, tunicMid);
  px(ctx, 4.5, -6 + b, 1.5, 15, tunicMid);
  // Standing mandarin collar with gold trim & jade-gold clasp
  vbox(ctx, -6, -9 + b, 12, 3, tunicMid);
  px(ctx, -5, -9 + b, 10, 1, gold);
  px(ctx, -1, -8 + b, 2, 1, goldLite);

  if (!isBack) {
    // Center golden silk mandarin closure strip + 4 frog-knot buttons
    px(ctx, -1, -6 + b, 2, 16, gold);
    for (let i = 0; i < 4; i += 1) {
      const fy = -4 + i * 3 + b;
      px(ctx, -3.5, fy, 7, 1, goldLite);
      px(ctx, -4, fy, 1, 1, goldDeep);
      px(ctx, 3, fy, 1, 1, goldDeep);
    }
    // Golden silk waist sash with twin swaying tassels
    vbox(ctx, -10.5, 6 + b, 21, 3, gold);
    px(ctx, -9, 6 + b, 18, 1, goldLite);
    poly(
      ctx,
      [[-2.5, 9 + b], [0.5, 9 + b], [-1 + sashSway * 0.6, 17 + b], [-4.5 + sashSway * 0.4, 16 + b]],
      goldDeep,
    );
    poly(
      ctx,
      [[0.5, 9 + b], [3.5, 9 + b], [4 + sashSway * 0.7, 15 + b], [1.5 + sashSway * 0.5, 16 + b]],
      gold,
    );

    // ---- Dynamic poised Wing-Chun twin palm-strike arms + motion smears ----
    const pulse = 0.72 + 0.28 * Math.sin(t * 7.2);
    // Left forward guard arm
    vbox(ctx, -17, -4 + b, 8, 6, tunic);
    px(ctx, -17, -4 + b, 2, 6, gold);
    px(ctx, -15, -3 + b, 1, 4, goldLite);
    organicBox(ctx, -20, 0 + b, 6, 5, skin);
    // Right raised palm-strike arm
    vbox(ctx, 9, -5 + b, 8, 6, tunic);
    px(ctx, 15, -5 + b, 2, 6, gold);
    px(ctx, 14, -4 + b, 1, 4, goldLite);
    organicBox(ctx, 14, -1 + b, 6, 5, skin);
    // Chi energy shockwave arcs & afterimage smears around palms
    ctx.save();
    ctx.globalAlpha = 0.45 * pulse;
    stroke(ctx, [[-21, -2 + b], [-24, 3 + b], [-20, 7 + b]], goldLite, 1.5);
    stroke(ctx, [[21, -3 + b], [24, 2 + b], [20, 6 + b]], goldLite, 1.5);
    ctx.restore();
    glow(ctx, -17, 3 + b, 7 * pulse, gold, 0.42);
    glow(ctx, 17, 1 + b, 7 * pulse, gold, 0.42);
    px(ctx, -18, 2 + b, 1.5, 1.5, goldLite);
    px(ctx, 17, 0 + b, 1.5, 1.5, goldLite);
  } else {
    // Distinct Back View: circular golden Guardian seal crest + shoulder yoke
    px(ctx, -1, -6 + b, 2, 16, goldDeep);
    px(ctx, -9, -6 + b, 18, 2, gold);
    vbox(ctx, -10.5, 6 + b, 21, 3, gold);
    // Woven Matrix Guardian medallion across upper back
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0 + b, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    px(ctx, -1, -3 + b, 2, 6, goldLite);
    px(ctx, -3, -1 + b, 6, 2, goldDeep);
    // Draped back sash knot
    vbox(ctx, -3, 6 + b, 6, 4, goldDeep);
    poly(ctx, [[-2, 10 + b], [0, 10 + b], [-3 + sashSway * 0.5, 17 + b]], gold);
    poly(ctx, [[0, 10 + b], [2, 10 + b], [3 + sashSway * 0.6, 17 + b]], goldLite);
  }

  // ---- Head: calm composed guardian, slick parted dark hair & golden code eyes ----
  const hy = -20 + b;
  organicBox(ctx, -6, hy + 1, 12, 11, skin);
  px(ctx, -5, hy + 10, 10, 2, skinShade);
  px(ctx, -7, hy + 4, 1, 3, skinShade); // left ear
  px(ctx, 6, hy + 4, 1, 3, skinShade); // right ear
  // Slick parted black Matrix hair with sculpted strands
  poly(
    ctx,
    [
      [-7, hy + 4],
      [-7.5, hy - 3],
      [-3, hy - 5.5],
      [3, hy - 5.5],
      [7.5, hy - 3],
      [7, hy + 4],
      [5, hy + 1],
      [0, hy + 3],
      [-5, hy + 1],
    ],
    '#09090b',
  );
  px(ctx, -5, hy - 4, 9, 1.5, '#3f3f46');
  px(ctx, -2, hy - 5, 2, 3, '#52525b');

  if (!isBack) {
    // Calm focused brows + glowing golden-code eyes + subtle nose shadow
    px(ctx, -5, hy + 5, 4, 1, '#09090b');
    px(ctx, 1, hy + 5, 4, 1, '#09090b');
    px(ctx, -4, hy + 6, 3, 2, gold);
    px(ctx, 1, hy + 6, 3, 2, gold);
    px(ctx, -3, hy + 6, 1, 1, goldLite);
    px(ctx, 2, hy + 6, 1, 1, goldLite);
    px(ctx, 0, hy + 8, 1, 1.5, skinShade);
    px(ctx, -2, hy + 10, 4, 1, '#78350f');
    glow(ctx, 0, hy + 6, 7.5, gold, 0.28);
  } else {
    px(ctx, -6, hy + 2, 12, 8, '#09090b');
    px(ctx, -5, hy + 3, 10, 1.5, '#3f3f46');
    px(ctx, -4, hy + 7, 8, 1, '#27272a');
  }

  // ---- Two subtle foreground golden code glyph motes for depth ----
  for (let i = 0; i < 2; i += 1) {
    const mx = (i === 0 ? -19 : 19) + Math.sin(t * 2.4 + i * 2) * 2;
    const my = -16 + ((t * 14 + i * 19) % 34);
    ctx.save();
    ctx.globalAlpha = 0.65;
    px(ctx, mx, my, 1.5, 2.5, goldLite);
    ctx.restore();
  }
};

const drawMerovingian: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.4) * 0.8);
  const coatSway = Math.sin(t * 2.0) * 1.8;
  const suit = pal.shiny ? '#0f766e' : '#4c1d95';
  const suitDeep = pal.shiny ? '#115e59' : '#2e1065';
  const suitLite = pal.shiny ? '#2dd4bf' : '#7c3aed';
  const lining = pal.shiny ? '#fde047' : '#9f1239';
  const trim = pal.shiny ? '#facc15' : '#c084fc';
  const trimLite = pal.shiny ? '#fef9c3' : '#f3e8ff';
  const skin = '#fef3c7';
  const skinShade = '#d6c18e';
  const hair = '#18181b';

  // ---- Ground shadow + aristocratic Chateau violet aura ----
  groundShadow(ctx, 22, 5.4, 26, trim);
  glow(ctx, 13, -1 + b, 17, trim, 0.16);
  glow(ctx, -12, 4 + b, 12, lining, 0.12);

  // ---- Floating Exile digital code wisps drifting behind shoulders ----
  for (let i = 0; i < 5; i += 1) {
    const phase = (t * 0.62 + i * 0.2) % 1;
    const wx = (i % 2 === 0 ? -1 : 1) * (15 + (i % 3) * 3.5) + Math.sin(t * 2.6 + i) * 2.2;
    const wy = 16 - phase * 40;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.56;
    px(ctx, wx, wy, 2.2, 4, i % 2 === 0 ? trim : lining);
    px(ctx, wx + 0.4, wy + 1, 1.4, 2, trimLite);
    ctx.restore();
  }

  // ---- Long tailored plum/obsidian Chateau velvet trenchcoat tails + crimson lining ----
  poly(
    ctx,
    [
      [-11, -7 + b],
      [11, -7 + b],
      [17 + coatSway * 0.5, 16 + b],
      [15 + coatSway, 23 + b],
      [3, 19 + b],
      [0, 14 + b],
      [-3, 19 + b],
      [-15 + coatSway * 0.8, 23 + b],
      [-17 + coatSway * 0.4, 16 + b],
    ],
    suitDeep,
  );
  // Crimson silk inner coat lining peeking along flared lower hem
  poly(
    ctx,
    [[-12 + coatSway * 0.5, 17 + b], [-5, 17 + b], [-11 + coatSway * 0.7, 21.5 + b]],
    lining,
  );
  poly(
    ctx,
    [[12 + coatSway * 0.5, 17 + b], [5, 17 + b], [11 + coatSway * 0.8, 21.5 + b]],
    lining,
  );
  stroke(ctx, [[-14 + coatSway * 0.4, 15 + b], [-15 + coatSway * 0.8, 22 + b]], trim, 1.0);
  stroke(ctx, [[14 + coatSway * 0.4, 15 + b], [15 + coatSway * 0.9, 22 + b]], trim, 1.0);

  // ---- Polished black dress shoes & tailored slacks ----
  vbox(ctx, -7, 12 + b, 6, 11, '#09090b');
  vbox(ctx, 1, 12 + b, 6, 11, '#09090b');
  px(ctx, -6, 14 + b, 1.2, 7, '#27272a');
  px(ctx, 2, 14 + b, 1.2, 7, '#27272a');
  vbox(ctx, -8.5, 22 + b, 7.5, 4, '#020617');
  vbox(ctx, 1, 22 + b, 7.5, 4, '#020617');
  px(ctx, -7, 23 + b, 3.5, 1, '#64748b');
  px(ctx, 2, 23 + b, 3.5, 1, '#64748b');

  // ---- Velvet tailored double-breasted jacket torso ----
  vbox(ctx, -10.5, -7 + b, 21, 18, suit);
  px(ctx, -9.5, -6 + b, 2, 15, suitLite);
  px(ctx, 7.5, -6 + b, 2, 15, suitDeep);
  // Subtle embroidered shoulder seam piping
  stroke(ctx, [[-10, -7 + b], [-6, -7 + b]], trim, 1.2);
  stroke(ctx, [[6, -7 + b], [10, -7 + b]], trim, 1.2);

  if (!isBack) {
    // Crisp popped white collar + plunging lavender silk cravat + diamond pin
    poly(ctx, [[-5.5, -7 + b], [5.5, -7 + b], [0, 5.5 + b]], '#f8fafc', '#0d111b', 1.0);
    poly(ctx, [[-2.2, -6 + b], [2.2, -6 + b], [1.2, 4 + b], [0, 6.2 + b], [-1.2, 4 + b]], trim);
    px(ctx, -0.5, -5 + b, 1.2, 4.5, trimLite);
    px(ctx, -0.8, -1.5 + b, 1.6, 1.6, '#fef08a'); // diamond cravat pin
    // Satin lapel rims + crimson silk pocket square + double-breasted buttons
    stroke(ctx, [[-6.5, -6.5 + b], [-1.2, 6 + b]], trim, 1.4);
    stroke(ctx, [[6.5, -6.5 + b], [1.2, 6 + b]], trim, 1.4);
    poly(ctx, [[-8, -1 + b], [-4.5, -1 + b], [-5.2, -3.2 + b], [-7, -2 + b]], lining);
    px(ctx, -4, 3 + b, 1.5, 1.5, '#facc15');
    px(ctx, 2.5, 3 + b, 1.5, 1.5, '#facc15');
    px(ctx, -4, 6 + b, 1.5, 1.5, '#facc15');
    px(ctx, 2.5, 6 + b, 1.5, 1.5, '#facc15');
    metalBox(ctx, -9.5, 8 + b, 19, 2, '#09090b');
    px(ctx, -2.5, 8 + b, 5, 2, '#facc15');

    // Left arm gripping ornate Chateau brass-topped obsidian cane
    vbox(ctx, -16, -4 + b, 5.5, 11, suit);
    px(ctx, -16, 5.5 + b, 5.5, 1, '#facc15');
    organicBox(ctx, -16, 6.5 + b, 4.5, 4, skin);
    stroke(ctx, [[-15.5, 9 + b], [-19, 24.5]], '#09090b', 2.4);
    stroke(ctx, [[-15.5, 9 + b], [-19, 24.5]], '#475569', 1.0);
    ell(ctx, -15.5, 8.5 + b, 2.2, 1.8, '#facc15');
    px(ctx, -16, 7.5 + b, 1.2, 1, '#fef9c3');

    // Right arm raising translucent crystal Château wine glass
    vbox(ctx, 10.5, -4 + b, 5.5, 9, suit);
    px(ctx, 10.5, 4 + b, 5.5, 1, '#facc15');
    organicBox(ctx, 12.5, 1 + b, 4.5, 4, skin);

    // ---- Iconic translucent crystal Château wine glass w/ swirling vintage ----
    const gy = -5 + b + Math.sin(t * 2.8) * 0.9;
    const swirl = Math.sin(t * 4.2) * 0.8;
    glassBox(ctx, 14.5, gy, 7, 8, trim);
    poly(
      ctx,
      [
        [15.2, gy + 3.5 + swirl],
        [20.8, gy + 3.5 - swirl],
        [20.8, gy + 7],
        [15.2, gy + 7],
      ],
      lining,
      '',
      0,
    );
    px(ctx, 15.5, gy + 1, 1.2, 2.5, '#ffffff'); // vertical glass glint
    px(ctx, 18.5 + swirl * 0.5, gy + 2, 1, 1, trimLite); // tiny bubble
    stroke(ctx, [[18, gy + 8], [18, gy + 13]], '#cbd5e1', 1.3);
    px(ctx, 15, gy + 13, 6, 1.2, '#cbd5e1');
    glow(ctx, 18, gy + 4, 8, trim, 0.34);

    // Faint floating "Cause & Effect" concentric glyph halo behind glass
    ctx.save();
    ctx.strokeStyle = trimLite;
    ctx.globalAlpha = 0.28 + 0.14 * Math.sin(t * 3.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(18, gy + 3.5, 6.2 + Math.sin(t * 3) * 0.8, t * 1.4, t * 1.4 + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  } else {
    // Distinct Back View: sharp trenchcoat vent seam, embroidered Chateau crest & belt
    px(ctx, -1, -5 + b, 2, 20, '#09090b');
    vbox(ctx, -9, 4 + b, 18, 3, suitDeep);
    px(ctx, -2.5, 4 + b, 5, 3, trim);
    px(ctx, -1, 4.5 + b, 2, 2, '#facc15');
    // Subtle violet fleur-de-lis/diamond back emblem
    poly(ctx, [[0, -5 + b], [3.5, -1 + b], [0, 3 + b], [-3.5, -1 + b]], trim);
    px(ctx, -1, -2 + b, 2, 2, lining);
    // Tailored back cape vent tabs
    stroke(ctx, [[-6, 8 + b], [-8 + coatSway * 0.4, 19 + b]], suitLite, 1.1);
    stroke(ctx, [[6, 8 + b], [8 + coatSway * 0.5, 19 + b]], suitLite, 1.1);
  }

  // ---- Head: aristocratic cheekbones, slicked silver-streaked hair & dark shades ----
  const hy = -20 + b;
  organicBox(ctx, -6, hy + 1, 12, 12, skin);
  px(ctx, -5, hy + 11, 10, 2, skinShade);
  px(ctx, -7, hy + 4, 1, 3, skinShade);
  px(ctx, 6, hy + 4, 1, 3, skinShade);
  // Slicked-back European villain hair with distinguished silver temple streaks
  poly(
    ctx,
    [
      [-7, hy + 4],
      [-8.5, hy - 3],
      [-4.5, hy - 6.2],
      [4.5, hy - 6.2],
      [8.5, hy - 3],
      [7, hy + 4],
      [5, hy],
      [-5, hy],
    ],
    hair,
  );
  px(ctx, -5.5, hy - 4.2, 11, 1.5, '#94a3b8');
  px(ctx, -7.2, hy - 1.5, 2, 4.2, '#94a3b8');
  px(ctx, 5.2, hy - 1.5, 2, 4.2, '#94a3b8');
  px(ctx, -2, hy - 6, 4, 1, '#334155');

  if (!isBack) {
    // Sleek designer rimless dark sunglasses + animated diagonal sheen
    glassBox(ctx, -6.2, hy + 4.8, 5.2, 3.2, '#020617');
    glassBox(ctx, 1, hy + 4.8, 5.2, 3.2, '#020617');
    px(ctx, -1, hy + 5.8, 2, 1, '#cbd5e1');
    const sheenShift = Math.floor((t * 3.2) % 3);
    px(ctx, -5.4 + sheenShift * 0.8, hy + 5.2, 1.6, 1.2, '#e2e8f0');
    px(ctx, 1.8 + sheenShift * 0.8, hy + 5.2, 1.6, 1.2, '#e2e8f0');
    // Cheekbone shadow + subtle arrogant crimson smirk + goatee hint
    px(ctx, -5, hy + 9, 2, 1, skinShade);
    px(ctx, 3, hy + 9, 2, 1, skinShade);
    px(ctx, -2, hy + 10.2, 5, 1, lining);
    px(ctx, 1.5, hy + 9.2, 1.8, 1, lining);
  } else {
    px(ctx, -6.5, hy + 2, 13, 8, hair);
    px(ctx, -4.5, hy + 3, 9, 1.5, '#94a3b8');
    px(ctx, -5, hy + 8, 10, 1, '#334155');
  }
};

const drawDeusEx: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.1) * 1.5);
  const metal = pal.shiny ? '#312e81' : '#18181b';
  const metalMid = pal.shiny ? '#4338ca' : '#3f3f46';
  const steel = pal.shiny ? '#6366f1' : '#52525b';
  const amber = pal.shiny ? '#22d3ee' : '#f59e0b';
  const amberLite = pal.shiny ? '#cffafe' : '#fef08a';
  const orange = pal.shiny ? '#0ea5e9' : '#f97316';

  // ---- Ground shadow + Machine City 01 amber glow pool ----
  groundShadow(ctx, 27, 6.2, 26, amber);
  glow(ctx, 0, -2 + b, 30, amber, 0.24);

  // ---- Lower hovering spine thruster spike + animated plasma exhaust ----
  const thrustLen = 4 + Math.sin(t * 14) * 2.2;
  poly(ctx, [[-9, 12 + b], [9, 12 + b], [4, 21 + b], [0, 24 + b], [-4, 21 + b]], steel);
  px(ctx, -5, 15 + b, 10, 2, metalMid);
  energyPoly(
    ctx,
    [[-3.5, 21 + b], [3.5, 21 + b], [0, 23 + b + thrustLen]],
    amberLite,
    orange,
    21 + b,
    23 + b + thrustLen,
    '',
  );
  glow(ctx, 0, 23 + b, 8, orange, 0.48);

  // ---- 8 segmented, articulated Sentinel biomechanical cable tentacles ----
  const tipCoords: Array<[number, number]> = [];
  for (let i = 0; i < 8; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const sway = Math.sin(t * 2.6 + i * 1.1) * 3.0;
    const y0 = -16 + row * 9 + b;
    const x1 = side * (18.5 + (row % 2) * 2.5);
    const y1 = -19 + row * 12 + sway * 0.45;
    const x2 = side * (26.5 + (row === 1 || row === 2 ? 2.8 : 0));
    const y2 = -24 + row * 14 + sway;
    tipCoords.push([x2, y2]);

    // Heavy armored cable body + metallic inner spine
    stroke(ctx, [[side * 10, y0], [x1, y1], [x2, y2]], '#09090b', 4.4);
    stroke(ctx, [[side * 10, y0], [x1, y1], [x2, y2]], metalMid, 2.0);
    // Mid-joint servo collar with traveling energy pulse
    const pulseOn = Math.floor(t * 6 + i) % 3 === 0;
    ell(ctx, x1, y1, 2.3, 2.3, steel);
    px(ctx, x1 - 0.8, y1 - 0.8, 1.6, 1.6, pulseOn ? amberLite : '#09090b');

    // Triple-pronged Sentinel grasping optic claw tip
    stroke(ctx, [[x2, y2], [x2 + side * 2.8, y2 - 2.6]], steel, 1.3);
    stroke(ctx, [[x2, y2], [x2 + side * 2.8, y2 + 2.6]], steel, 1.3);
    ell(ctx, x2, y2, 2.3, 2.3, amber);
    px(ctx, x2 - 0.9, y2 - 0.9, 1.3, 1.3, amberLite);
  }

  // ---- Flickering Machine City electric arcs jumping between side tentacles ----
  for (let s = 0; s < 2; s += 1) {
    if (Math.sin(t * 11 + s * 2.4) > 0.15) {
      const a = tipCoords[s];
      const c = tipCoords[s + 2];
      const mx = (a[0] + c[0]) / 2 + Math.sin(t * 23 + s) * 1.8;
      const my = (a[1] + c[1]) / 2;
      ctx.save();
      ctx.globalAlpha = 0.72;
      stroke(ctx, [a, [mx, my], c], amberLite, 1.0);
      ctx.restore();
    }
  }

  // ---- Towering sculpted Machine Swarm face block ----
  poly(
    ctx,
    [
      [-11, -24 + b],
      [11, -24 + b],
      [16.5, -15 + b],
      [14.5, 5 + b],
      [9.5, 14 + b],
      [-9.5, 14 + b],
      [-14.5, 5 + b],
      [-16.5, -15 + b],
    ],
    metal,
  );
  // Layered beveled steel cheekbone, temple & forehead brow armor plates
  metalBox(ctx, -13.5, -21 + b, 27, 7, steel);
  px(ctx, -12, -20 + b, 2, 1.5, '#09090b'); // brow rivet L
  px(ctx, 10, -20 + b, 2, 1.5, '#09090b'); // brow rivet R
  metalBox(ctx, -15, -8 + b, 5.5, 12, metalMid);
  metalBox(ctx, 9.5, -8 + b, 5.5, 12, metalMid);
  metalBox(ctx, -10.5, 9 + b, 21, 5, steel);

  // Flickering nano-drone swarm micro-pixels drifting across dark silhouette
  for (let i = 0; i < 6; i += 1) {
    const sx = -10 + ((i * 7 + Math.floor(t * 9)) % 20);
    const sy = -22 + ((i * 5 + Math.floor(t * 5)) % 8) + b;
    px(ctx, sx, sy, 1.5, 1.5, i % 2 === 0 ? amber : metalMid);
  }

  if (!isBack) {
    // Glowing Machine City concentric optic eye lenses w/ aperture ticks
    for (const sx of [-1, 1] as const) {
      const ex = sx * 5.8;
      const ey = -10 + b;
      metalBox(ctx, ex - 4.4, ey - 3.8, 8.8, 7.6, '#09090b');
      glow(ctx, ex, ey, 8.5, amber, 0.58);
      ell(ctx, ex, ey, 3.3, 2.8, orange);
      ell(ctx, ex, ey, 1.9, 1.6, amberLite);
      // Tiny rotating aperture ticks inside lens rim
      const tickX = Math.cos(t * 3 + sx) * 2.4;
      const tickY = Math.sin(t * 3 + sx) * 2.0;
      px(ctx, ex + tickX - 0.5, ey + tickY - 0.5, 1.2, 1.2, '#ffffff');
    }
    // Sculpted metallic nasal bridge + twin recessed vent slits
    poly(ctx, [[-2.2, -9 + b], [2.2, -9 + b], [3.4, 0 + b], [-3.4, 0 + b]], steel);
    px(ctx, -1.8, -1.5 + b, 1.2, 1.5, amber);
    px(ctx, 0.6, -1.5 + b, 1.2, 1.5, amber);

    // Pulsing 5-bar horizontal vocal equalizer jaw-grille (speaks to Neo!)
    for (let i = 0; i < 4; i += 1) {
      const wave = 0.5 + 0.5 * Math.sin(t * 8.5 + i * 1.15);
      const w = 15 - i * 2.6 + wave * 1.6;
      ctx.save();
      ctx.globalAlpha = 0.55 + wave * 0.45;
      px(ctx, -w / 2, 2.2 + i * 2.4 + b, w, 1.6, i === 1 ? amberLite : amber);
      ctx.restore();
    }

    // Halo of radiating amber Machine Swarm micro-nodes above brow
    for (let i = 0; i < 7; i += 1) {
      const ang = -Math.PI + 0.35 + (i * (Math.PI - 0.7)) / 6;
      const r = 18.5 + Math.sin(t * 4.2 + i * 0.9) * 1.6;
      const nx = Math.cos(ang) * r;
      const ny = Math.sin(ang) * r * 0.72 - 16 + b;
      px(ctx, nx - 1.1, ny - 1.1, 2.2, 2.2, i % 2 === 0 ? amberLite : amber);
      glow(ctx, nx, ny, 4.2, amber, 0.36);
    }
  } else {
    // Distinct Back View: multi-turbine Machine City reactor core & cooling fins
    metalBox(ctx, -10.5, -16 + b, 21, 24, steel);
    // Horizontal armored cooling louver vents
    for (let i = 0; i < 3; i += 1) {
      px(ctx, -9, -14 + i * 2.5 + b, 18, 1.2, '#09090b');
    }
    glassBox(ctx, -5.5, -7 + b, 11, 11, amber);
    glow(ctx, 0, -1.5 + b, 12, amber, 0.46);
    // Spinning inner turbine cross inside glass core
    const rot = t * 4.5;
    stroke(
      ctx,
      [[Math.cos(rot) * -4, -1.5 + b + Math.sin(rot) * -4], [Math.cos(rot) * 4, -1.5 + b + Math.sin(rot) * 4]],
      amberLite,
      1.6,
    );
    stroke(
      ctx,
      [[Math.cos(rot + Math.PI / 2) * -4, -1.5 + b + Math.sin(rot + Math.PI / 2) * -4], [Math.cos(rot + Math.PI / 2) * 4, -1.5 + b + Math.sin(rot + Math.PI / 2) * 4]],
      amberLite,
      1.6,
    );
    stroke(ctx, [[-13, -15 + b], [-5.5, -7 + b]], orange, 1.8);
    stroke(ctx, [[13, -15 + b], [5.5, -7 + b]], orange, 1.8);
    stroke(ctx, [[-13, 8 + b], [-5.5, 2 + b]], orange, 1.8);
    stroke(ctx, [[13, 8 + b], [5.5, 2 + b]], orange, 1.8);
  }
};

// ---------------------------------------------------------------------------
// 5. PLAYSTATION (2): Space Bully Nebulax, Baron Praxis
// ---------------------------------------------------------------------------

const drawNebulax: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.8) * 1.5);
  const antBob = Math.sin(t * 6.0) * 1.7;
  const green = pal.shiny ? '#a855f7' : '#16a34a';
  const greenLite = pal.shiny ? '#d8b4fe' : '#4ade80';
  const greenDeep = pal.shiny ? '#581c87' : '#14532d';
  const purple = pal.shiny ? '#1e3a8a' : '#7e22ce';
  const purpleDeep = pal.shiny ? '#172554' : '#4c1d95';
  const purpleLite = pal.shiny ? '#60a5fa' : '#c084fc';
  const cyan = pal.shiny ? '#facc15' : '#22d3ee';
  const cyanCore = '#ecfeff';
  const saucer = '#334155';
  const saucerLite = '#94a3b8';

  // ---- Ground shadow + animated multi-band tractor beam shimmer ----
  groundShadow(ctx, 25, 6, 26, cyan);
  ctx.save();
  ctx.globalAlpha = 0.2;
  poly(ctx, [[-11, 14 + b], [11, 14 + b], [20, 26], [-20, 26]], cyan, '', 0);
  // Sweeping descending tractor beam ring bands
  for (let i = 0; i < 3; i += 1) {
    const p = ((t * 1.4 + i / 3) % 1);
    const ry = 14 + b + p * (12 - b);
    const rw = 11 + p * 8;
    ctx.globalAlpha = (1 - p) * 0.55;
    stroke(ctx, [[-rw, ry], [rw, ry]], cyanCore, 1.3);
  }
  ctx.restore();

  // ---- Twinkling background cosmic star sparkles ----
  for (let i = 0; i < 4; i += 1) {
    const sx = (i % 2 === 0 ? -1 : 1) * (25 + (i > 1 ? 2 : 0));
    const sy = -22 + i * 11 + Math.sin(t * 2.5 + i) * 2;
    if (Math.sin(t * 6 + i * 1.7) > -0.2) {
      px(ctx, sx - 2, sy, 4, 1, cyanCore);
      px(ctx, sx, sy - 2, 1, 4, cyanCore);
    }
  }

  // ---- Royal purple Space Bully cape billowing behind UFO hull ----
  poly(
    ctx,
    [
      [-15, 0 + b],
      [15, 0 + b],
      [24, 21 + b],
      [16, 18 + b],
      [11, 22 + b],
      [0, 19 + b],
      [-11, 22 + b],
      [-16, 18 + b],
      [-24, 21 + b],
    ],
    purple,
  );
  // Layered inner cloak folds + golden-violet hem trim
  stroke(ctx, [[-11, 4 + b], [-14, 18 + b]], purpleDeep, 2.0);
  stroke(ctx, [[11, 4 + b], [14, 18 + b]], purpleDeep, 2.0);
  stroke(ctx, [[-19, 17 + b], [-11, 20 + b], [0, 17.5 + b], [11, 20 + b], [19, 17 + b]], purpleLite, 1.4);

  // ---- Gleaming beveled UFO saucer hull collar with 6 cycling beacons ----
  poly(
    ctx,
    [
      [-14, 1 + b],
      [14, 1 + b],
      [25, 8 + b],
      [19, 15.5 + b],
      [-19, 15.5 + b],
      [-25, 8 + b],
    ],
    saucer,
  );
  metalBox(ctx, -23, 5.5 + b, 46, 5.5, saucerLite);
  // Riveted saucer rim seams + gold cape clasp pins
  px(ctx, -18, 5.5 + b, 2.5, 2.5, '#facc15');
  px(ctx, 15.5, 5.5 + b, 2.5, 2.5, '#facc15');
  // 6 cycling marquee beacon lights around saucer rim
  for (let i = 0; i < 6; i += 1) {
    const lx = -17.5 + i * 7;
    const active = Math.floor(t * 8 + i) % 3 === 0;
    ell(ctx, lx, 8.5 + b, 1.7, 1.7, active ? '#fef08a' : cyan);
    if (active) glow(ctx, lx, 8.5 + b, 4.5, cyan, 0.52);
  }
  // Underside concentric anti-grav thruster vent
  glassBox(ctx, -8, 13 + b, 16, 3.2, cyan);
  px(ctx, -5, 14 + b, 10, 1.2, cyanCore);

  // ---- Oversized articulated laser pincer claws w/ hydraulic hoses ----
  for (const sx of [-1, 1] as const) {
    const cx = sx > 0 ? 20 : -26;
    const sway = Math.sin(t * 4.5 + sx) * 0.9;
    // Armored flexible cable hose connecting saucer to claw servo
    stroke(ctx, [[sx * 16, 9 + b], [sx * 21, 5 + b + sway]], '#0f172a', 3.0);
    stroke(ctx, [[sx * 16, 9 + b], [sx * 21, 5 + b + sway]], purpleLite, 1.1);
    metalBox(ctx, sx > 0 ? 15 : -21, 0 + b, 6, 7, saucer);
    px(ctx, sx > 0 ? 17 : -19, 2 + b, 2, 2, '#facc15'); // servo rivet
    metalBox(ctx, cx, -8 + b + sway, 6.2, 11, green);
    // Curved laser pincer blades
    poly(ctx, [[cx, -8 + b + sway], [cx + 2, -13.5 + b + sway], [cx + 4.2, -8 + b + sway]], greenLite);
    poly(ctx, [[cx + 3, -8 + b + sway], [cx + 6.2, -12.5 + b + sway], [cx + 6.2, -7 + b + sway]], greenLite);
  }
  // Crackling plasma arc pulsing inside right laser pincer
  if (!isBack && Math.sin(t * 8.5) > -0.1) {
    glow(ctx, 23, -12 + b, 7.5, cyan, 0.56);
    px(ctx, 22, -13 + b, 2.2, 2.2, cyanCore);
  }
  // Canon stolen PS5-blue CPU Motherboard chip hovering above left claw!
  if (!isBack) {
    const cy = -18 + b + Math.sin(t * 3.4) * 1.6;
    metalBox(ctx, -29, cy, 8, 6, '#1d4ed8');
    px(ctx, -27, cy + 2, 4, 2, '#facc15'); // gold CPU die
    px(ctx, -28, cy + 1, 1, 1, cyanCore);
    px(ctx, -23, cy + 4, 1, 1, cyanCore);
    glow(ctx, -25, cy + 3, 6.5, '#3b82f6', 0.42);
  }

  // ---- Huge translucent crystal glass dome helmet w/ bolted collar ----
  metalBox(ctx, -14.5, 0 + b, 29, 3, saucerLite);
  glassBox(ctx, -13.5, -21 + b, 27, 22, cyan);
  // Double curved specular highlights along top-left glass edge
  stroke(ctx, [[-10.5, -18 + b], [-10.5, -5 + b]], '#ffffff', 1.6);
  px(ctx, -9.5, -19.5 + b, 6.5, 1.5, '#ffffff');
  px(ctx, -8, -16 + b, 2, 1.2, cyanCore);

  // ---- Alien Nebulax head sealed inside glass dome ----
  organicBox(ctx, -10, -15 + b, 20, 16, green);
  px(ctx, -8, -14 + b, 16, 2, greenLite);
  px(ctx, -8, -1 + b, 16, 2, greenDeep);
  // Alien cheek speckle spots
  px(ctx, -9, -7 + b, 1.5, 1.5, greenLite);
  px(ctx, 7.5, -7 + b, 1.5, 1.5, greenLite);

  if (!isBack) {
    // Fierce oversized glowing golden Space Bully eyes & sharp scowling brows
    px(ctx, -7, -10 + b, 5, 4, '#052e16');
    px(ctx, 2, -10 + b, 5, 4, '#052e16');
    px(ctx, -6, -9 + b, 4, 2.5, '#facc15');
    px(ctx, 2, -9 + b, 4, 2.5, '#facc15');
    px(ctx, -5, -9 + b, 1.5, 1.5, '#ffffff');
    px(ctx, 3, -9 + b, 1.5, 1.5, '#ffffff');
    stroke(ctx, [[-7.5, -11.5 + b], [-2, -9.5 + b]], '#052e16', 1.5);
    stroke(ctx, [[7.5, -11.5 + b], [2, -9.5 + b]], '#052e16', 1.5);
    // Mischievous toothy Space Bully grin w/ sharp fang highlights
    px(ctx, -6, -4 + b, 12, 3, '#052e16');
    px(ctx, -4.5, -4 + b, 2, 1.8, '#f8fafc');
    px(ctx, -0.5, -4 + b, 2, 1.5, '#f8fafc');
    px(ctx, 2.8, -4 + b, 2, 1.8, '#f8fafc');
  } else {
    // Distinct Back View: bolted green ridge + glowing PS5 CPU motherboard pack
    vbox(ctx, -8.5, -12.5 + b, 17, 11.5, greenDeep);
    glassBox(ctx, -5, -9.5 + b, 10, 6.5, '#3b82f6');
    px(ctx, -2.5, -7 + b, 5, 2, '#facc15'); // gold chip traces
    px(ctx, -4, -9 + b, 1.2, 5, '#e0f2fe');
    px(ctx, 2.8, -9 + b, 1.2, 5, '#e0f2fe');
  }

  // ---- Top segmented coiled alien antenna stalk & pulsing beacon bulb ----
  stroke(ctx, [[0, -21 + b], [-antBob * 0.4, -24.5 + b], [antBob * 0.7, -28.5 + b]], green, 2.4);
  ell(ctx, -antBob * 0.3, -24.5 + b, 1.8, 1.2, greenLite);
  glow(ctx, antBob * 0.7, -29.5 + b, 6.8, cyan, 0.56);
  ell(ctx, antBob * 0.7, -29.5 + b, 3.2, 3.2, cyan);
  ell(ctx, antBob * 0.7 - 0.9, -30.5 + b, 1.1, 1.1, '#ffffff');
};

const drawPraxis: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.8) * 1.0);
  const capeSway = Math.sin(t * 2.2) * 2.0;
  const armor = pal.shiny ? '#1e3a8a' : '#991b1b';
  const armorDeep = pal.shiny ? '#172554' : '#450a0a';
  const armorLite = pal.shiny ? '#3b82f6' : '#dc2626';
  const gold = pal.shiny ? '#fde047' : '#facc15';
  const eco = pal.shiny ? '#22d3ee' : '#ef4444';
  const ecoLite = pal.shiny ? '#cffafe' : '#fca5a5';
  // Canon weathered pale steel-grey face from themedUniverses.ts (`skinColor: 0x94a3b8`)
  const skin = pal.shiny ? '#cbd5e1' : '#94a3b8';
  const skinShade = pal.shiny ? '#64748b' : '#475569';
  const slate = '#334155';

  // ---- Ground shadow + Krimzon Guard orbital strike reticle beam ----
  groundShadow(ctx, 24, 5.8, 26, eco);
  glow(ctx, 0, 2 + b, 25, eco, 0.16);
  if (Math.sin(t * 3.5) > -0.2) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    px(ctx, 17, -28, 3, 52, eco);
    ctx.restore();
  }

  // ---- Heavy tattered Krimzon Guard war cape w/ battle-torn hem ----
  poly(
    ctx,
    [
      [-13.5, -8 + b],
      [13.5, -8 + b],
      [22 + capeSway * 0.6, 12 + b],
      [18.5 + capeSway, 24 + b],
      [12, 20 + b],
      [6, 23 + b],
      [0, 19.5 + b],
      [-6, 23 + b],
      [-12, 20 + b],
      [-18.5 + capeSway * 0.8, 24 + b],
      [-22 + capeSway * 0.5, 12 + b],
    ],
    armorDeep,
  );
  // Inner crimson cloth fold ribs + tattered gold border edge
  stroke(ctx, [[-12, -3 + b], [-16.5 + capeSway * 0.6, 21 + b]], armor, 1.8);
  stroke(ctx, [[12, -3 + b], [16.5 + capeSway * 0.7, 21 + b]], armor, 1.8);
  stroke(ctx, [[-15 + capeSway * 0.6, 18 + b], [-6, 21 + b], [6, 21 + b], [15 + capeSway * 0.7, 18 + b]], gold, 1.0);

  // ---- Armored Haven City greaves, knee guards & riveted boots ----
  metalBox(ctx, -10.5, 10 + b, 8.5, 12, slate);
  metalBox(ctx, 2, 10 + b, 8.5, 12, slate);
  // Gold chevron knee guards + rivets
  metalBox(ctx, -10, 12.5 + b, 7.5, 3, gold);
  metalBox(ctx, 2.5, 12.5 + b, 7.5, 3, gold);
  px(ctx, -8.5, 13.5 + b, 1.2, 1.2, armorDeep);
  px(ctx, 6.8, 13.5 + b, 1.2, 1.2, armorDeep);
  vbox(ctx, -11.5, 21 + b, 9.5, 5, '#0f172a');
  vbox(ctx, 2, 21 + b, 9.5, 5, '#0f172a');
  px(ctx, -10.5, 25, 7.5, 1, '#64748b');
  px(ctx, 3, 25, 7.5, 1, '#64748b');

  // ---- Bulky spartan-chest Krimzon Guard armored cuirass ----
  metalBox(ctx, -12.5, -7 + b, 25, 18, armor);
  px(ctx, -11.5, -6 + b, 23, 2, armorLite);
  // Heavy gold waist belt, buckle, ammo pouches & holstered Krimzon blaster
  metalBox(ctx, -12.5, 6 + b, 25, 4, '#1e293b');
  metalBox(ctx, -4.5, 6 + b, 9, 4, gold);
  px(ctx, -1, 7 + b, 2, 2, eco); // belt buckle gem
  vbox(ctx, -11.5, 7 + b, 4, 5, armorDeep); // belt pouch L
  // Holstered Krimzon Guard pistol sidearm on left hip
  metalBox(ctx, -15.5, 8 + b, 3.8, 7, '#0f172a');
  px(ctx, -15, 9 + b, 2.8, 1.4, eco);

  if (!isBack) {
    // Glowing chest Eco furnace slit w/ protective steel louver bars
    metalBox(ctx, -6.5, -4 + b, 13, 7.5, '#1e293b');
    glassBox(ctx, -4.5, -2.5 + b, 9, 4, eco);
    px(ctx, -1.5, -2.5 + b, 1.1, 4, '#0f172a');
    px(ctx, 0.8, -2.5 + b, 1.1, 4, '#0f172a');
    glow(ctx, 0, -0.5 + b, 8, eco, 0.38);
    // High-rank Haven City chest chevron medals
    px(ctx, -10.5, -4 + b, 3, 1, gold);
    px(ctx, -10.5, -2 + b, 3, 1, gold);
    px(ctx, -10.5, 0 + b, 3, 1, armorLite);
    px(ctx, 7.5, -4 + b, 3, 1, gold);
    px(ctx, 7.5, -2 + b, 3, 1, gold);
    px(ctx, 7.5, 0 + b, 3, 1, armorLite);
    // Cape chain clasps anchoring shoulder armor
    stroke(ctx, [[-11, -7 + b], [-5, -5 + b]], gold, 1.2);
    stroke(ctx, [[11, -7 + b], [5, -5 + b]], gold, 1.2);

    // Armored gauntlets w/ knuckle guards + orbital-strike beacon emitter
    metalBox(ctx, -19.5, 1 + b, 7, 10, slate);
    metalBox(ctx, 12.5, 1 + b, 7, 10, slate);
    px(ctx, -19.5, 8 + b, 7, 2, gold);
    px(ctx, 12.5, 8 + b, 7, 2, gold);
    px(ctx, -18.5, 10.5 + b, 5, 1, '#94a3b8'); // knuckle ridge L
    // Pulsing orbital-strike targeting beacon orb + expanding radar ring
    if (Math.sin(t * 6) > -0.3) {
      glow(ctx, 18.5, 9 + b, 7.5, eco, 0.56);
      ell(ctx, 18.5, 9 + b, 2.3, 2.3, ecoLite);
      const rRing = 3.2 + ((t * 5) % 4);
      ctx.save();
      ctx.strokeStyle = eco;
      ctx.globalAlpha = 0.55 - ((rRing - 3.2) / 4) * 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(18.5, 9 + b, rRing, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Distinct Back View: twin Dark Eco canister backpack w/ gauge & pipes
    metalBox(ctx, -9.5, -6.5 + b, 19, 14, slate);
    glassBox(ctx, -7.5, -4.5 + b, 4.5, 9.5, eco);
    glassBox(ctx, 3, -4.5 + b, 4.5, 9.5, eco);
    // Bubbling Eco liquid meniscus shimmer inside canisters
    const bubble = Math.sin(t * 5) * 1.2;
    px(ctx, -6.5, -2 + b + bubble, 2.5, 1.5, ecoLite);
    px(ctx, 4, 1 + b - bubble, 2.5, 1.5, ecoLite);
    // Center spine pressure gauge + gold clasp bar
    px(ctx, -2, -5.5 + b, 4, 12, gold);
    ell(ctx, 0, -1 + b, 2.2, 2.2, '#0f172a');
    px(ctx, -0.8, -1.8 + b, 1.6, 1.6, ecoLite);
    // Braided steel exhaust pipes connecting backpack to shoulders
    stroke(ctx, [[-8, -5 + b], [-13, -9 + b]], '#94a3b8', 1.5);
    stroke(ctx, [[8, -5 + b], [13, -9 + b]], '#94a3b8', 1.5);
  }

  // ---- Tiered massive crimson & gold shoulder pauldrons w/ spikes ----
  for (const sx of [-1, 1] as const) {
    const pxLeft = sx > 0 ? 11.5 : -21.5;
    metalBox(ctx, pxLeft, -10.5 + b, 10, 11.5, armorLite);
    px(ctx, pxLeft + 1, -9.5 + b, 8, 2, gold);
    px(ctx, pxLeft + 1, -2 + b, 8, 1.2, armorDeep);
    px(ctx, sx > 0 ? 15.5 : -17.5, -5 + b, 2, 2, '#f8fafc');
    // Angled dictator shoulder spike
    poly(
      ctx,
      [
        [sx > 0 ? 18 : -18, -10.5 + b],
        [sx > 0 ? 23.5 : -23.5, -14.5 + b],
        [sx > 0 ? 21 : -21, -8 + b],
      ],
      gold,
    );
  }

  // ---- Head: stern Baron Praxis steel-grey face, crown-helm & bionic eye ----
  const hy = -20 + b;
  organicBox(ctx, -7, hy + 1, 14, 12, skin);
  px(ctx, -6, hy + 11, 12, 2, skinShade);
  // Swept dictator steel-and-crimson crown helm w/ side brow wings
  metalBox(ctx, -9.5, hy - 3, 19, 5, armor);
  poly(ctx, [[-4.5, hy - 3], [0, hy - 8.5], [4.5, hy - 3]], gold);
  poly(ctx, [[-9.5, hy - 2], [-12, hy - 5.5], [-7, hy - 3]], gold);
  poly(ctx, [[9.5, hy - 2], [12, hy - 5.5], [7, hy - 3]], gold);
  px(ctx, -8.5, hy + 1, 17, 1.2, gold);

  if (!isBack) {
    // Left stern natural eye + furrowed brow & vertical cheek scar
    px(ctx, -5, hy + 6, 3, 2, '#0f172a');
    px(ctx, -4, hy + 6, 1.5, 1.5, '#f8fafc');
    stroke(ctx, [[-6.5, hy + 4.8], [-1, hy + 6]], '#0f172a', 1.4);
    stroke(ctx, [[-4.5, hy + 8.5], [-3.8, hy + 11]], '#450a0a', 1.0); // battle scar
    // Iconic glowing crimson bionic monocle-visor eyepiece + helm wire
    stroke(ctx, [[7, hy + 5.5], [9, hy + 2]], '#0f172a', 1.2);
    glassBox(ctx, 1, hy + 4, 6, 5, eco);
    px(ctx, 3, hy + 6, 2, 2, ecoLite);
    glow(ctx, 4, hy + 6, 6.8, eco, 0.54);
    // Grim weathered scowl & goatee shadow
    px(ctx, -4.5, hy + 10, 9, 1.5, '#0f172a');
    px(ctx, -2, hy + 11, 4, 2, '#1e293b');
  } else {
    metalBox(ctx, -7.5, hy + 2, 15, 9, slate);
    px(ctx, -5.5, hy + 5, 11, 2, gold);
    px(ctx, -2, hy + 8, 4, 1.5, eco);
  }
};

// ---------------------------------------------------------------------------
// 6. XBOX (3): Prophet of Regret, Gargos, The Gravemind
// ---------------------------------------------------------------------------

const drawRegret: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.5) * 1.8);
  const gold = pal.shiny ? '#38bdf8' : '#facc15';
  const goldLite = pal.shiny ? '#e0f2fe' : '#fef9c3';
  const goldDeep = pal.shiny ? '#0369a1' : '#a16207';
  const purple = pal.shiny ? '#1e3a8a' : '#7e22ce';
  const purpleDeep = pal.shiny ? '#172554' : '#4c1d95';
  const purpleLite = pal.shiny ? '#60a5fa' : '#c084fc';
  const plasma = pal.shiny ? '#67e8f9' : '#a855f7';
  const skin = pal.shiny ? '#cbd5e1' : '#d6d3d1';
  const skinShade = pal.shiny ? '#64748b' : '#78716c';
  const eye = pal.shiny ? '#22d3ee' : '#f59e0b';

  // ---- Ground shadow + descending Covenant gravity-throne beam ----
  groundShadow(ctx, 24, 6.0, 26, plasma);
  glow(ctx, 0, 17 + b, 18, plasma, 0.34);
  for (let i = 0; i < 3; i += 1) {
    const p = (t * 1.3 + i / 3) % 1;
    const ry = 14 + b + p * 11;
    const rw = 10 - p * 3;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.62;
    stroke(ctx, [[-rw, ry], [rw, ry]], purpleLite, 1.4);
    ctx.restore();
  }

  // ---- Floating High Charity holographic glyph panels flanking throne ----
  for (const sx of [-1, 1] as const) {
    const gx = sx * 22;
    const gy = -11 + b + Math.sin(t * 2.9 + sx) * 1.8;
    ctx.save();
    ctx.globalAlpha = 0.72;
    glassBox(ctx, gx - 4, gy - 5, 8, 10, plasma);
    px(ctx, gx - 2, gy - 3, 4, 1.2, goldLite);
    px(ctx, gx - 2, gy - 0.5, 3, 1.2, purpleLite);
    px(ctx, gx - 2, gy + 2, 4, 1.2, goldLite);
    ctx.restore();
  }

  // ---- Sculpted Covenant Gravity Throne high arch backrest ----
  poly(
    ctx,
    [
      [-14, 4 + b],
      [-16, -15 + b],
      [-8, -23 + b],
      [0, -25 + b],
      [8, -23 + b],
      [16, -15 + b],
      [14, 4 + b],
    ],
    goldDeep,
  );
  poly(
    ctx,
    [
      [-11, 3 + b],
      [-12.5, -13 + b],
      [0, -21 + b],
      [12.5, -13 + b],
      [11, 3 + b],
    ],
    purpleDeep,
  );

  // ---- Twin side Covenant plasma shield wings / armrests ----
  for (const sx of [-1, 1] as const) {
    const wx = sx > 0 ? 12 : -18;
    glassBox(ctx, wx, -1 + b, 6, 15, plasma);
    px(ctx, wx + 1.5, 1 + b, 1.5, 10, '#f3e8ff');
    // Curved gold anti-grav fin clamp
    metalBox(ctx, sx > 0 ? 11 : -16, -3 + b, 5, 4, gold);
    px(ctx, sx > 0 ? 13 : -14, -2 + b, 1.5, 1.5, eye);
  }

  // ---- Lower Gravity Throne armored chassis & glowing thruster ring ----
  metalBox(ctx, -14, 3 + b, 28, 11, gold);
  px(ctx, -12, 4 + b, 24, 2, goldLite);
  metalBox(ctx, -10, 12 + b, 20, 4, '#1e1b4b');
  glassBox(ctx, -7, 13 + b, 14, 3, plasma);
  glow(ctx, 0, 15 + b, 11, purpleLite, 0.48);

  if (!isBack) {
    // Control console pip lights along throne front bevel
    for (let i = 0; i < 4; i += 1) {
      const active = Math.floor(t * 5 + i) % 2 === 0;
      px(ctx, -9 + i * 5.2, 7.5 + b, 3, 2, active ? '#fef08a' : plasma);
    }

    // ---- Robed San'Shyuum Hierarch torso & ornate gold stole ----
    poly(ctx, [[-8, -8 + b], [8, -8 + b], [10, 5 + b], [-10, 5 + b]], purple);
    px(ctx, -7, -6 + b, 2, 9, purpleLite);
    px(ctx, 5, -6 + b, 2, 9, purpleDeep);
    // Wide royal gold tabard with crimson diamond inlay
    vbox(ctx, -3.5, -8 + b, 7, 13, gold);
    poly(ctx, [[0, -5 + b], [2.5, -1.5 + b], [0, 2 + b], [-2.5, -1.5 + b]], '#991b1b');
    px(ctx, -1, -2.5 + b, 2, 2, goldLite);
    // High velvet collar shoulder mantle
    poly(ctx, [[-11, -8 + b], [11, -8 + b], [8, -3 + b], [-8, -3 + b]], goldDeep);
    px(ctx, -9, -7 + b, 18, 1.5, goldLite);

    // Frail three-fingered Prophet hands resting on throne controls
    organicBox(ctx, -12, 0 + b, 4.5, 4, skin);
    organicBox(ctx, 7.5, 0 + b, 4.5, 4, skin);
    if (Math.sin(t * 6) > 0.2) {
      glow(ctx, 9.5, 2 + b, 5, plasma, 0.45);
    }

    // ---- Head: aged San'Shyuum Prophet face & stern brow ridges ----
    const hy = -20 + b;
    organicBox(ctx, -6, hy + 2, 12, 11, skin);
    px(ctx, -5, hy + 11, 10, 2, skinShade);
    // Aged cheek wattles & furrowed forehead lines
    px(ctx, -5.5, hy + 8, 2, 3, skinShade);
    px(ctx, 3.5, hy + 8, 2, 3, skinShade);
    px(ctx, -4, hy + 4, 8, 1, skinShade);
    // Glowing amber Hierarch eyes
    px(ctx, -4.5, hy + 6, 3, 2, '#0f172a');
    px(ctx, 1.5, hy + 6, 3, 2, '#0f172a');
    px(ctx, -4, hy + 6, 2, 1.5, eye);
    px(ctx, 2, hy + 6, 2, 1.5, eye);
    px(ctx, -2.5, hy + 10, 5, 1.2, '#44403c');

    // ---- Iconic towering glowing Covenant Hierarch crown miter ----
    poly(
      ctx,
      [
        [-8, hy + 2],
        [-11, hy - 5],
        [-6, hy - 12],
        [0, hy - 16],
        [6, hy - 12],
        [11, hy - 5],
        [8, hy + 2],
      ],
      gold,
    );
    poly(ctx, [[-4.5, hy + 1], [0, hy - 12], [4.5, hy + 1]], purpleDeep);
    // Floating luminous Covenant halo ring + core jewel at crown peak
    glow(ctx, 0, hy - 7, 7, plasma, 0.52);
    ell(ctx, 0, hy - 6, 2.4, 3.0, purpleLite);
    px(ctx, -0.8, hy - 7, 1.6, 1.8, '#ffffff');
    // Subtle hovering golden miter crest arch
    ctx.save();
    ctx.strokeStyle = goldLite;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, hy - 7, 8.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  } else {
    // Distinct Back View: sculpted Gravity Throne rear reactor & exhaust fins
    metalBox(ctx, -10.5, -14 + b, 21, 20, gold);
    glassBox(ctx, -6, -9 + b, 12, 10, plasma);
    glow(ctx, 0, -4 + b, 10, plasma, 0.45);
    // Rotating Covenant rune ring inside rear glass core
    const rot = t * 3.2;
    stroke(
      ctx,
      [[Math.cos(rot) * -4, -4 + b + Math.sin(rot) * -4], [Math.cos(rot) * 4, -4 + b + Math.sin(rot) * 4]],
      goldLite,
      1.6,
    );
    // Twin winged dorsal stabilizers
    poly(ctx, [[-11, -10 + b], [-16, -18 + b], [-10, -18 + b]], purple);
    poly(ctx, [[11, -10 + b], [16, -18 + b], [10, -18 + b]], purple);
    // Back of tall miter crown (no face!)
    poly(ctx, [[-8, -18 + b], [0, -34 + b], [8, -18 + b]], goldDeep);
    px(ctx, -1.5, -30 + b, 3, 12, purpleLite);
  }
};

const drawGargos: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 3.1) * 1.2);
  const wingFlap = Math.sin(t * 2.9) * 2.6;
  const skin = pal.shiny ? '#991b1b' : '#4c1d95';
  const skinLite = pal.shiny ? '#dc2626' : '#6b21a8';
  const skinDeep = pal.shiny ? '#450a0a' : '#2e1065';
  const wingMem = pal.shiny ? '#7f1d1d' : '#3b0764';
  const green = pal.shiny ? '#facc15' : '#4ade80';
  const greenCore = pal.shiny ? '#fef9c3' : '#dcfce7';
  const horn = '#fef3c7';
  const hornShade = '#d6c18e';
  const armor = '#1e1b4b';

  // ---- Ground shadow + swirling green Astral Plane rift behind shoulders ----
  groundShadow(ctx, 25, 6.5, 26, green);
  glow(ctx, 0, -4 + b, 24, green, 0.24);
  ctx.save();
  ctx.strokeStyle = green;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -6 + b, 19 + Math.sin(t * 3.5) * 1.2, t * 1.5, t * 1.5 + Math.PI * 1.35);
  ctx.stroke();
  ctx.restore();

  // ---- Sweeping tattered cyber-demon wings w/ glowing Astral veins ----
  for (const sx of [-1, 1] as const) {
    // Wing outer silhouette
    poly(
      ctx,
      [
        [sx * 9, -7 + b],
        [sx * 27, -21 + b - wingFlap],
        [sx * 31, -8 + b - wingFlap * 0.6],
        [sx * 27, 4 + b],
        [sx * 21, 1 + b],
        [sx * 19, 9 + b],
        [sx * 13, 5 + b],
        [sx * 10, 9 + b],
      ],
      wingMem,
    );
    // Wing top bone ridge + thumb claw spur
    stroke(ctx, [[sx * 9, -7 + b], [sx * 26.5, -20.5 + b - wingFlap]], skinLite, 2.2);
    poly(
      ctx,
      [
        [sx * 25.5, -20 + b - wingFlap],
        [sx * 29, -24 + b - wingFlap],
        [sx * 27.5, -17.5 + b - wingFlap],
      ],
      horn,
    );
    // Glowing emerald Astral energy veins along wing ribs
    stroke(ctx, [[sx * 12, -5 + b], [sx * 26, -7 + b - wingFlap * 0.4]], green, 1.1);
    stroke(ctx, [[sx * 12, -1 + b], [sx * 22, 3 + b]], green, 1.0);
  }

  // ---- Heavy hoofed demon legs & obsidian rune shin bracers ----
  organicBox(ctx, -11, 10 + b, 8.5, 13, skin);
  organicBox(ctx, 2.5, 10 + b, 8.5, 13, skin);
  metalBox(ctx, -11.5, 14 + b, 9.5, 6, armor);
  metalBox(ctx, 2, 14 + b, 9.5, 6, armor);
  px(ctx, -8, 16 + b, 2.5, 2, green);
  px(ctx, 5.5, 16 + b, 2.5, 2, green);
  // Cloven dark hooves / clawed feet
  vbox(ctx, -12, 22 + b, 10, 4, '#09090b');
  vbox(ctx, 2, 22 + b, 10, 4, '#09090b');
  px(ctx, -11, 25, 2, 1, hornShade);
  px(ctx, -5, 25, 2, 1, hornShade);
  px(ctx, 3, 25, 2, 1, hornShade);
  px(ctx, 9, 25, 2, 1, hornShade);

  // ---- Massive muscular Shadow Lord torso & loin sash ----
  organicBox(ctx, -12.5, -8 + b, 25, 20, skin);
  px(ctx, -10.5, -6 + b, 21, 3, skinLite);
  // Heavy spiked waist belt & glowing rune loincloth tabard
  metalBox(ctx, -12, 7 + b, 24, 3.5, armor);
  px(ctx, -2, 7.5 + b, 4, 2.5, green);
  poly(ctx, [[-4.5, 10 + b], [4.5, 10 + b], [3.5, 18 + b], [0, 20 + b], [-3.5, 18 + b]], skinDeep);
  px(ctx, -1, 12 + b, 2, 5, green);

  if (!isBack) {
    // Glowing emerald Astral Rift heart core & branching chest veins
    glow(ctx, 0, -1 + b, 9.5, green, 0.45);
    energyPoly(
      ctx,
      [[0, -6 + b], [3.8, -1 + b], [0, 4.5 + b], [-3.8, -1 + b]],
      greenCore,
      green,
      -6 + b,
      4.5 + b,
      '#09090b',
    );
    stroke(ctx, [[-3.5, -2 + b], [-9, -5 + b]], green, 1.1);
    stroke(ctx, [[3.5, -2 + b], [9, -5 + b]], green, 1.1);
    // Muscular ab plate shading
    px(ctx, -6, 4 + b, 5, 1.4, skinDeep);
    px(ctx, 1, 4 + b, 5, 1.4, skinDeep);

    // Massive spiked shoulder pauldrons
    for (const sx of [-1, 1] as const) {
      const pxL = sx > 0 ? 11 : -20;
      metalBox(ctx, pxL, -9 + b, 9, 8, armor);
      poly(
        ctx,
        [
          [sx > 0 ? 16 : -16, -9 + b],
          [sx > 0 ? 21 : -21, -14 + b],
          [sx > 0 ? 19.5 : -19.5, -6.5 + b],
        ],
        horn,
      );
    }

    // Left heavy clawed fist & right Portal-Punch vortex gauntlet
    organicBox(ctx, -20.5, -2 + b, 8, 12, skin);
    px(ctx, -19.5, 8 + b, 2, 2, horn);
    px(ctx, -15.5, 8 + b, 2, 2, horn);
    organicBox(ctx, 12.5, -3 + b, 8, 12, skin);
    const punchR = 7.5 + Math.sin(t * 7.5) * 1.8;
    glow(ctx, 19, 6 + b, punchR + 2, green, 0.56);
    ctx.save();
    ctx.strokeStyle = greenCore;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(19, 6 + b, punchR * 0.72, t * 5, t * 5 + Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
    ell(ctx, 19, 6 + b, 2.8, 2.8, greenCore);
  } else {
    // Distinct Back View: dorsal bone spine spikes & glowing Astral shoulder tattoos
    for (let i = 0; i < 4; i += 1) {
      poly(
        ctx,
        [[-2.2, -5 + i * 4.5 + b], [0, -9 + i * 4.5 + b], [2.2, -5 + i * 4.5 + b]],
        hornShade,
      );
    }
    stroke(ctx, [[-9, -3 + b], [-5, 3 + b]], green, 1.3);
    stroke(ctx, [[9, -3 + b], [5, 3 + b]], green, 1.3);
    metalBox(ctx, -19, -9 + b, 8, 8, armor);
    metalBox(ctx, 11, -9 + b, 8, 8, armor);
  }

  // ---- Head: fierce horned Shadow Lord w/ glowing eyes & fang maw ----
  const hy = -20 + b;
  organicBox(ctx, -7.5, hy + 1, 15, 12, skin);
  px(ctx, -6, hy + 11, 12, 2, skinDeep);
  // Flowing dark shadow mane ridge behind horns
  poly(ctx, [[-8, hy + 3], [0, hy - 6], [8, hy + 3], [6, hy + 6], [-6, hy + 6]], skinDeep);
  // Massive swept curved ivory demon horns w/ gold growth bands
  poly(ctx, [[-6.5, hy + 1], [-15, hy - 8], [-11, hy - 14], [-9, hy - 6], [-3.5, hy]], horn);
  poly(ctx, [[6.5, hy + 1], [15, hy - 8], [11, hy - 14], [9, hy - 6], [3.5, hy]], horn);
  px(ctx, -11, hy - 4, 3, 1.2, hornShade);
  px(ctx, 8, hy - 4, 3, 1.2, hornShade);

  if (!isBack) {
    // Toxic green slitted demon eyes + fierce brow spikes
    px(ctx, -6, hy + 5, 4.5, 2.5, '#052e16');
    px(ctx, 1.5, hy + 5, 4.5, 2.5, '#052e16');
    px(ctx, -5, hy + 5.5, 3.2, 1.6, green);
    px(ctx, 2, hy + 5.5, 3.2, 1.6, green);
    px(ctx, -4, hy + 5.5, 1.2, 1.2, '#ffffff');
    px(ctx, 3, hy + 5.5, 1.2, 1.2, '#ffffff');
    // Snarling fanged demon maw
    px(ctx, -5, hy + 9.2, 10, 2.6, '#09090b');
    px(ctx, -4, hy + 9.2, 1.6, 1.8, horn);
    px(ctx, 2.4, hy + 9.2, 1.6, 1.8, horn);
    px(ctx, -1, hy + 10.6, 2, 1.2, hornShade);
  } else {
    px(ctx, -7, hy + 2, 14, 9, skinDeep);
    px(ctx, -1.5, hy + 1, 3, 9, hornShade);
  }
};

const drawGravemind: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.2) * 1.4);
  const moss = pal.shiny ? '#7c2d12' : '#65a30d';
  const mossDark = pal.shiny ? '#431407' : '#3f6212';
  const mossDeep = pal.shiny ? '#270a03' : '#1a2e05';
  const glowCol = pal.shiny ? '#fb923c' : '#84cc16';
  const core = pal.shiny ? '#ffedd5' : '#fef08a';
  const flesh = pal.shiny ? '#7f1d1d' : '#4a044e';
  const tooth = '#fef3c7';

  // ---- Ground shadow + bubbling Flood biomass ooze pool ----
  groundShadow(ctx, 26, 6.8, 26, glowCol);
  glow(ctx, 0, -10 + b, 24, glowCol, 0.24);
  for (let i = 0; i < 4; i += 1) {
    const ox = -18 + i * 12;
    const br = 2.2 + Math.abs(Math.sin(t * 2.6 + i * 1.4)) * 1.6;
    ell(ctx, ox, 23.5, br, br * 0.6, moss);
    px(ctx, ox - 0.8, 22.5, 1.2, 1.2, core);
  }

  // ---- Rising Flood infection spore motes drifting upward ----
  for (let i = 0; i < 6; i += 1) {
    const p = (t * 0.45 + i * 0.17) % 1;
    const sx = Math.sin(t * 2.2 + i * 1.8) * 26;
    const sy = 18 - p * 50;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.72;
    ell(ctx, sx, sy, 1.5, 1.5, i % 2 === 0 ? glowCol : core);
    ctx.restore();
  }

  // ---- 6 articulated whipping Flood tendrils w/ glowing spore cysts ----
  for (let i = 0; i < 6; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const tier = Math.floor(i / 2);
    const sway = Math.sin(t * 3.1 + i * 1.3) * 3.6;
    const bx = side * (9 + tier * 3.5);
    const mx = side * (20 + tier * 2.5) + sway * 0.5;
    const my = 6 - tier * 10 + b;
    const tx = side * (26 - tier * 2) - sway * 0.7;
    const ty = -10 - tier * 11 + b;
    stroke(ctx, [[bx, 16 + b], [mx, my], [tx, ty]], mossDeep, 5.4);
    stroke(ctx, [[bx, 16 + b], [mx, my], [tx, ty]], moss, 2.8);
    // Glowing pustule sac on tendril knee
    const cyst = 2.0 + 0.5 * Math.sin(t * 4.5 + i);
    ell(ctx, mx, my, cyst, cyst * 0.85, glowCol);
    px(ctx, mx - 0.6, my - 0.6, 1.2, 1.2, core);
    // Jagged barbed tip
    poly(ctx, [[tx, ty], [tx + side * 3.5, ty - 3], [tx + side * 1, ty + 2]], mossDark);
  }

  // ---- Massive coiled biomass monument trunk w/ embedded relic scraps ----
  poly(
    ctx,
    [
      [-15, 25],
      [-13, 3 + b],
      [-9, -5 + b],
      [9, -5 + b],
      [13, 3 + b],
      [15, 25],
    ],
    mossDark,
  );
  // Overlapping organic moss bark folds & root ribs
  stroke(ctx, [[-11, 22], [-9, 4 + b], [-5, -2 + b]], mossDeep, 2.2);
  stroke(ctx, [[11, 22], [9, 4 + b], [5, -2 + b]], mossDeep, 2.2);
  stroke(ctx, [[-6, 20], [-2, 6 + b]], moss, 1.8);
  stroke(ctx, [[6, 20], [2, 6 + b]], moss, 1.8);
  // Embedded cracked armor/bone relic fragment consumed inside biomass
  poly(ctx, [[-10, 12 + b], [-4, 10 + b], [-3, 16 + b], [-9, 17 + b]], '#94a3b8');
  px(ctx, -8, 13 + b, 3, 1.5, '#334155');
  // Glowing pulsing spore blisters across trunk
  ell(ctx, 7, 13 + b, 2.8, 2.2, glowCol);
  px(ctx, 6.2, 12.2 + b, 1.4, 1.2, core);
  ell(ctx, -3, 6 + b, 2.2, 1.8, glowCol);

  // ---- Towering split 3-petal Venus-flytrap Monument head ----
  // Center towering dorsal hood petal
  poly(ctx, [[-12, -10 + b], [0, -32 + b], [12, -10 + b]], moss);
  stroke(ctx, [[0, -29 + b], [0, -11 + b]], mossDeep, 1.8);
  // Left & Right sweeping jaw petals
  poly(ctx, [[0, 0 + b], [-19, -16 + b], [-9, -27 + b], [-3, -10 + b]], moss);
  poly(ctx, [[0, 0 + b], [19, -16 + b], [9, -27 + b], [3, -10 + b]], moss);

  if (!isBack) {
    // Wet fleshy dark crimson-plum inner maw cavity
    poly(ctx, [[-10, -14 + b], [0, -25 + b], [10, -14 + b], [0, -3 + b]], flesh);
    // Curved ivory serrated fangs ringing all three gaping petals
    for (let i = 0; i < 3; i += 1) {
      poly(
        ctx,
        [[-14 + i * 3.5, -17 + i * 2 + b], [-11 + i * 3.5, -15 + i * 2 + b], [-13 + i * 3.5, -11 + i * 2 + b]],
        tooth,
      );
      poly(
        ctx,
        [[14 - i * 3.5, -17 + i * 2 + b], [11 - i * 3.5, -15 + i * 2 + b], [13 - i * 3.5, -11 + i * 2 + b]],
        tooth,
      );
    }
    poly(ctx, [[-3, -24 + b], [0, -20 + b], [3, -24 + b]], tooth);

    // Central luminous Flood intelligence core eye w/ pulsing iris rings
    const eyePulse = 1 + 0.08 * Math.sin(t * 5);
    glow(ctx, 0, -14 + b, 12.5 * eyePulse, glowCol, 0.56);
    ell(ctx, 0, -14 + b, 5.8, 4.6, core);
    ell(ctx, 0, -14 + b, 3.2, 2.8, glowCol);
    ell(ctx, 0, -14 + b, 1.8, 1.8, mossDeep);
    px(ctx, -1.6, -15.6 + b, 1.2, 1.2, '#ffffff');
    // Subtle glistening slime drip strand between lower jaws
    stroke(ctx, [[-2, -6 + b], [-2, -2 + b]], glowCol, 1.0);
    stroke(ctx, [[3, -7 + b], [3, -1 + b]], glowCol, 1.0);
  } else {
    // Distinct Back View: heavy dorsal biomass carapace & spore sac cluster
    poly(ctx, [[-11, -10 + b], [0, -29 + b], [11, -10 + b]], mossDeep);
    for (let i = 0; i < 3; i += 1) {
      const oy = -20 + i * 6 + b;
      ell(ctx, (i === 1 ? 3 : -3), oy, 3.2, 2.6, glowCol);
      px(ctx, (i === 1 ? 2 : -4), oy - 0.8, 1.6, 1.4, core);
    }
    stroke(ctx, [[0, -24 + b], [0, 12 + b]], moss, 2.6);
  }
};

// ---------------------------------------------------------------------------
// 7. HOMESTAR RUNNER (1): Dangeresque
// ---------------------------------------------------------------------------

const drawDangeresque: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 4.0) * 1.1);
  const coatSway = Math.sin(t * 3.1) * 1.8;
  const coat = pal.shiny ? '#312e81' : '#1e293b';
  const coatLite = pal.shiny ? '#4338ca' : '#334155';
  const coatDeep = pal.shiny ? '#1e1b4b' : '#0f172a';
  const red = pal.shiny ? '#38bdf8' : '#ef4444';
  const redDeep = pal.shiny ? '#0284c7' : '#991b1b';
  const green = pal.shiny ? '#facc15' : '#16a34a';
  const mask = '#cbd5e1';
  const maskShade = '#64748b';

  // ---- Ground shadow + dramatic action-movie wind lines ----
  groundShadow(ctx, 20, 5.2, 26, red);
  glow(ctx, 0, -4 + b, 20, red, 0.14);
  for (let i = 0; i < 3; i += 1) {
    const lx = -26 + ((t * 28 + i * 19) % 44);
    const ly = -16 + i * 14;
    ctx.save();
    ctx.globalAlpha = 0.25;
    stroke(ctx, [[lx, ly], [lx + 8, ly]], red, 1.2);
    ctx.restore();
  }

  // ---- Dark slacks & classic Strong Bad chunky red wrestling boots ----
  vbox(ctx, -8, 10 + b, 6.5, 11, coatDeep);
  vbox(ctx, 1.5, 10 + b, 6.5, 11, coatDeep);
  vbox(ctx, -9.5, 20 + b, 8.5, 6, redDeep);
  vbox(ctx, 1, 20 + b, 8.5, 6, redDeep);
  px(ctx, -8.5, 21 + b, 6.5, 1.5, red);
  px(ctx, 2, 21 + b, 6.5, 1.5, red);
  px(ctx, -8.5, 25, 6.5, 1, '#f8fafc');
  px(ctx, 2, 25, 6.5, 1, '#f8fafc');

  // ---- Dramatic popped-collar crooked-cop detective trenchcoat ----
  poly(
    ctx,
    [
      [-10.5, -7 + b],
      [10.5, -7 + b],
      [15.5 + coatSway * 0.6, 15 + b],
      [13 + coatSway, 18 + b],
      [0, 15 + b],
      [-13 + coatSway * 0.8, 18 + b],
      [-15.5 + coatSway * 0.5, 15 + b],
    ],
    coat,
  );
  // Wide dramatic popped collar wings framing the luchador head
  poly(ctx, [[-11, -7 + b], [-14, -14 + b], [-6, -9 + b]], coatLite);
  poly(ctx, [[11, -7 + b], [14, -14 + b], [6, -9 + b]], coatLite);
  stroke(ctx, [[-10, -5 + b], [-13 + coatSway * 0.5, 16 + b]], coatLite, 1.4);
  stroke(ctx, [[10, -5 + b], [13 + coatSway * 0.6, 16 + b]], coatLite, 1.4);

  if (!isBack) {
    // Crisp white shirt V + crooked crimson action-hero necktie + belt
    poly(ctx, [[-4.5, -7 + b], [4.5, -7 + b], [0, 4 + b]], '#f8fafc', '#0d111b', 1.0);
    poly(ctx, [[-1.5, -6 + b], [1.5, -6 + b], [1.2, 3 + b], [0, 5 + b], [-1.2, 3 + b]], red);
    metalBox(ctx, -10.5, 7 + b, 21, 3, coatDeep);
    metalBox(ctx, -3, 7 + b, 6, 3, '#facc15');
    // Crooked Cop gold star badge pinned on left chest
    ell(ctx, -6, -1 + b, 2.0, 2.0, '#facc15');
    px(ctx, -6.6, -1.6 + b, 1.2, 1.2, '#fef9c3');

    // Left red wrestling glove gripping iconic Nunchuck-Gun!
    vbox(ctx, -16, -3 + b, 6, 6, coat);
    organicBox(ctx, -18, 0 + b, 5.5, 5, red);
    // Chrome snub-nosed pistol + chained swinging nunchuck baton
    metalBox(ctx, -26, -1 + b, 8.5, 4, '#cbd5e1');
    px(ctx, -25, 0 + b, 6, 1.2, '#ffffff');
    const ncSwing = Math.sin(t * 7.5) * 3.0;
    stroke(ctx, [[-21, 3 + b], [-23 + ncSwing * 0.5, 7 + b]], '#94a3b8', 1.4);
    metalBox(ctx, -24.5 + ncSwing, 7 + b, 3.2, 7.5, '#cbd5e1');
    px(ctx, -24 + ncSwing, 12.5 + b, 2.2, 1.5, red);
    // Animated muzzle flash star on Nunchuck-Gun
    if (Math.sin(t * 9) > 0.35) {
      glow(ctx, -28, 1 + b, 7, '#facc15', 0.65);
      poly(ctx, [[-27, 1 + b], [-32, -2 + b], [-29, 1 + b], [-32, 4 + b]], '#fef08a', '', 0);
    }

    // Right red wrestling glove holding spare twin stunt nunchuck
    vbox(ctx, 10, -3 + b, 6, 6, coat);
    organicBox(ctx, 12.5, 0 + b, 5.5, 5, red);
    metalBox(ctx, 18, -3 + b, 7.5, 3, '#cbd5e1');
    stroke(ctx, [[21.5, 0 + b], [22.5, 4 + b]], '#94a3b8', 1.3);
    metalBox(ctx, 20.5, 4 + b, 3, 7, '#cbd5e1');
    px(ctx, 21, 9 + b, 2, 1.5, red);
  } else {
    // Distinct Back View: trenchcoat storm flap, waist belt & coat vent
    poly(ctx, [[-10, -7 + b], [10, -7 + b], [11.5, 2 + b], [-11.5, 2 + b]], coatLite);
    metalBox(ctx, -10.5, 5 + b, 21, 3, coatDeep);
    px(ctx, -2.5, 5 + b, 5, 3, '#facc15');
    px(ctx, -1, 8 + b, 2, 9, coatDeep);
    // Bold action-hero stencil "D" crest on back of trenchcoat
    px(ctx, -3, -4 + b, 1.5, 5, red);
    px(ctx, -1.5, -4 + b, 3, 1.2, red);
    px(ctx, 1.5, -3 + b, 1.5, 3, red);
    px(ctx, -1.5, 0 + b, 3, 1.2, red);
  }

  // ---- Iconic Strong Bad Luchador head + razor-sharp slanted Dangeresque shades ----
  const hy = -20 + b;
  organicBox(ctx, -7.5, hy, 15, 13, mask);
  px(ctx, -6, hy + 11, 12, 2, maskShade);
  // Classic Strong Bad red-and-green luchador brow crown stripes
  px(ctx, -7.5, hy - 1, 15, 3.2, redDeep);
  px(ctx, -2.5, hy - 2.5, 5, 5.5, green);
  px(ctx, -1, hy - 1.5, 2, 3.5, '#f8fafc');
  // Subtle luchador cheek fins
  poly(ctx, [[-7.5, hy + 2], [-10.5, hy - 2], [-6, hy]], red);
  poly(ctx, [[7.5, hy + 2], [10.5, hy - 2], [6, hy]], red);

  if (!isBack) {
    // Bold slanted crimson Dangeresque shades w/ dramatic white sheen
    glow(ctx, 0, hy + 5.5, 10, red, 0.34);
    poly(ctx, [[-9.5, hy + 3], [-0.5, hy + 6], [-1.5, hy + 9], [-9, hy + 7.5]], red, '#0d111b', 1.1);
    poly(ctx, [[9.5, hy + 3], [0.5, hy + 6], [1.5, hy + 9], [9, hy + 7.5]], red, '#0d111b', 1.1);
    px(ctx, -7, hy + 4.5, 3, 1.2, '#ffffff');
    px(ctx, 4, hy + 4.5, 3, 1.2, '#ffffff');
    // Confident crooked action-hero smirk
    px(ctx, -3, hy + 10.2, 6, 1.4, '#09090b');
    px(ctx, -2, hy + 10.2, 4, 1, '#f8fafc');
  } else {
    // Back View: classic luchador mask cross-lace stitching!
    px(ctx, -7.5, hy + 1, 15, 10, maskShade);
    px(ctx, -1, hy, 2, 11, '#09090b');
    for (let i = 0; i < 4; i += 1) {
      px(ctx, -3, hy + 2 + i * 2.5, 6, 1, '#f8fafc');
    }
  }
};

// ---------------------------------------------------------------------------
// 8. CHAINSAW MAN (1): Angel Devil
// ---------------------------------------------------------------------------

const drawAngelDevil: BespokeSpriteDrawer = (ctx, pal, isBack, t) => {
  const b = Math.round(Math.sin(t * 2.8) * 1.4);
  const flap = Math.sin(t * 2.3) * 2.0;
  const wing = pal.shiny ? '#bae6fd' : '#fef3c7';
  const wingMid = pal.shiny ? '#e0f2fe' : '#fffbeb';
  const wingShade = pal.shiny ? '#7dd3fc' : '#f5d0a9';
  const hair = pal.shiny ? '#fbbf24' : '#ea580c';
  const hairLite = pal.shiny ? '#fef08a' : '#fb923c';
  const hairDeep = pal.shiny ? '#b45309' : '#9a3412';
  const halo = '#facc15';
  const haloCore = '#fef9c3';
  const steel = '#e2e8f0';
  const blood = '#7f1d1d';
  const skin = '#fce7d6';
  const skinShade = '#e5b8a0';

  // ---- Ground shadow + soft serene golden aura + rising feather motes ----
  groundShadow(ctx, 20, 5.2, 26, halo);
  glow(ctx, 0, -4 + b, 24, halo, 0.2);
  for (let i = 0; i < 4; i += 1) {
    const p = (t * 0.4 + i * 0.25) % 1;
    const fx = (i % 2 === 0 ? -1 : 1) * (14 + i * 3.5) + Math.sin(t * 2.4 + i) * 2;
    const fy = 18 - p * 44;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.72;
    ell(ctx, fx, fy, 1.8, 0.9, wingMid);
    ctx.restore();
  }

  // ---- Lush multi-tiered layered ivory Angel wings w/ scalloped pinions ----
  for (const sx of [-1, 1] as const) {
    // Primary sweeping outer wing contour
    poly(
      ctx,
      [
        [sx * 5, -6 + b],
        [sx * 27, -18 + b - flap],
        [sx * 29, -6 + b - flap * 0.6],
        [sx * 26, 4 + b],
        [sx * 22, 9 + b],
        [sx * 16, 11 + b],
        [sx * 7, 9 + b],
      ],
      wing,
    );
    // Warm shaded lower covert tier
    poly(
      ctx,
      [
        [sx * 6, -3 + b],
        [sx * 21, -9 + b - flap * 0.6],
        [sx * 21, 5 + b],
        [sx * 8, 7 + b],
      ],
      wingShade,
    );
    // Bright top feather highlight ridge
    stroke(ctx, [[sx * 6, -6 + b], [sx * 26, -16.5 + b - flap]], '#ffffff', 1.8);
    // Individual scalloped pinion feather separation notches
    for (let f = 0; f < 4; f += 1) {
      const fy = -8 + f * 4.5 + b;
      stroke(ctx, [[sx * 14, fy], [sx * (25 - f * 1.5), fy + 2]], wingShade, 1.1);
    }
  }

  // ---- Signature Public Safety Thousand-Year Steel Spear behind (when back) ----
  const drawSpear = () => {
    stroke(ctx, [[-17, 22 + b], [20, -24 + b]], '#0d111b', 3.8);
    stroke(ctx, [[-17, 22 + b], [20, -24 + b]], halo, 1.8);
    // Flowing crimson ribbon tassel below spearhead
    const ribSway = Math.sin(t * 5) * 2.4;
    stroke(ctx, [[13, -15 + b], [17 + ribSway, -8 + b], [14 + ribSway * 1.2, -3 + b]], blood, 1.6);
    // Luminous miniature halo-guard ring encircling spear collar
    ell(ctx, 13.5, -16 + b, 3.8, 2.2, halo);
    ell(ctx, 13.5, -16 + b, 2.1, 1.1, '#09090b');
    // Gleaming forged Thousand-Year Steel lance blade
    energyPoly(
      ctx,
      [[15, -18 + b], [25, -31 + b], [22, -21 + b], [17, -16 + b]],
      '#ffffff',
      steel,
      -31 + b,
      -16 + b,
      '#0d111b',
    );
    glow(ctx, 21, -26 + b, 8, halo, 0.52);
  };
  if (isBack) drawSpear();

  // ---- Public Safety Devil Hunter uniform: crisp slacks & dress shoes ----
  vbox(ctx, -6.5, 10 + b, 5.5, 13, '#18181b');
  vbox(ctx, 1, 10 + b, 5.5, 13, '#18181b');
  px(ctx, -5.5, 12 + b, 1.2, 8, '#3f3f46');
  px(ctx, 2, 12 + b, 1.2, 8, '#3f3f46');
  vbox(ctx, -7.5, 22 + b, 6.5, 4, '#09090b');
  vbox(ctx, 1, 22 + b, 6.5, 4, '#09090b');
  px(ctx, -6.5, 23 + b, 3, 1, '#64748b');
  px(ctx, 2, 23 + b, 3, 1, '#64748b');

  // ---- Tailored white dress shirt, black tie & draped cuffs ----
  vbox(ctx, -7.5, -6 + b, 15, 17, '#f8fafc');
  px(ctx, -6.5, -5 + b, 1.5, 14, '#e2e8f0');
  px(ctx, 5, -5 + b, 1.5, 14, '#e2e8f0');
  // Slim dark belt w/ silver buckle
  metalBox(ctx, -7.5, 8.5 + b, 15, 2.2, '#09090b');
  px(ctx, -1.5, 8.5 + b, 3, 2.2, '#cbd5e1');

  if (!isBack) {
    // Crisp pointed shirt collar + sleek black Public Safety necktie
    poly(ctx, [[-4.5, -6 + b], [-1, -3 + b], [-1, -6 + b]], '#e2e8f0');
    poly(ctx, [[4.5, -6 + b], [1, -3 + b], [1, -6 + b]], '#e2e8f0');
    const tieSway = Math.sin(t * 2.5) * 0.6;
    poly(ctx, [[-1.3, -5 + b], [1.3, -5 + b], [1.5 + tieSway, 5.5 + b], [tieSway, 7.5 + b], [-1.5 + tieSway, 5.5 + b]], '#09090b');
    px(ctx, -1, 1 + b, 2, 1, blood); // subtle crimson tie clip
    // Draped arms gently crossing/poised beside the angelic spear
    vbox(ctx, -12.5, -3 + b, 5, 10, '#f8fafc');
    organicBox(ctx, -12, 6 + b, 4, 4, skin);
    vbox(ctx, 7.5, -3 + b, 5, 9, '#f8fafc');
    organicBox(ctx, 8.5, 4 + b, 4, 4, skin);
    // Thousand-Year Steel spear held diagonally across the front!
    drawSpear();
  } else {
    // Subtle back shirt shoulder yoke seam & folded pleats
    stroke(ctx, [[-6.5, -2 + b], [6.5, -2 + b]], '#cbd5e1', 1.1);
    px(ctx, -3, -1 + b, 1, 9, '#e2e8f0');
    px(ctx, 2, -1 + b, 1, 9, '#e2e8f0');
  }

  // ---- Luminous floating golden halo w/ counter-rotating sparkle ticks ----
  const hy = -19 + b;
  glow(ctx, 0, hy - 8, 10, halo, 0.48);
  ctx.save();
  ctx.strokeStyle = halo;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(0, hy - 8, 8.8, 2.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = haloCore;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(0, hy - 8, 8.8, 2.5, 0, t * 2.4, t * 2.4 + Math.PI * 0.9);
  ctx.stroke();
  ctx.restore();

  // ---- Head: soft serene Angel Devil face & cascading copper-orange hair ----
  // Flowing back copper-orange hair draping over shoulders
  poly(
    ctx,
    [
      [-8, hy + 1],
      [-10.5, hy + 14],
      [-6.5, hy + 16],
      [0, hy + 12],
      [6.5, hy + 16],
      [10.5, hy + 14],
      [8, hy + 1],
    ],
    hairDeep,
  );
  organicBox(ctx, -6, hy + 1, 12, 11, skin);
  px(ctx, -5, hy + 10, 10, 1.8, skinShade);
  // Crown + layered sweeping copper bangs framing the face
  poly(
    ctx,
    [
      [-8.5, hy + 5],
      [-8, hy - 3],
      [-3, hy - 5.5],
      [3, hy - 5.5],
      [8, hy - 3],
      [8.5, hy + 5],
      [6, hy + 2],
      [3, hy + 5],
      [0, hy + 1.5],
      [-3, hy + 5],
      [-6, hy + 2],
    ],
    hair,
  );
  px(ctx, -5, hy - 4, 10, 1.6, hairLite);

  if (!isBack) {
    // Sleepy melancholic warm-amber eyes w/ delicate upper lashes
    px(ctx, -5, hy + 5.5, 3.5, 1, '#451a03');
    px(ctx, 1.5, hy + 5.5, 3.5, 1, '#451a03');
    px(ctx, -4.5, hy + 6.5, 2.5, 2.2, '#78350f');
    px(ctx, 2, hy + 6.5, 2.5, 2.2, '#78350f');
    px(ctx, -4, hy + 6.8, 1.2, 1.0, '#fef08a');
    px(ctx, 2.5, hy + 6.8, 1.2, 1.0, '#fef08a');
    // Subtle neutral quiet mouth
    px(ctx, -1.5, hy + 10, 3, 1, '#b45309');
  } else {
    // Distinct Back View: lush cascading copper-orange locks down upper back
    poly(
      ctx,
      [
        [-8.5, hy],
        [8.5, hy],
        [10.5, hy + 16],
        [4, hy + 19],
        [0, hy + 16],
        [-4, hy + 19],
        [-10.5, hy + 16],
      ],
      hair,
    );
    stroke(ctx, [[-4, hy + 2], [-5, hy + 15]], hairLite, 1.2);
    stroke(ctx, [[4, hy + 2], [5, hy + 15]], hairLite, 1.2);
    stroke(ctx, [[0, hy + 1], [0, hy + 14]], hairDeep, 1.2);
  }
};

export const BESPOKE_SPRITES_BATCH9: Record<string, BespokeSpriteDrawer> = {
  db_boss_piccolo_jr: drawPiccoloJr,
  db_boss_moro: drawMoro,
  db_boss_super_17: drawSuper17,
  db_boss_cumber: drawCumber,
  db_boss_hearts: drawHearts,
  db_boss_rilldo: drawRilldo,
  hh_boss_valentino: drawValentino,
  hh_boss_velvette: drawVelvette,
  hh_boss_lute: drawLute,
  hh_boss_striker: drawStriker,
  hh_boss_mammon: drawMammon,
  hh_boss_asmodeus: drawAsmodeus,
  sg_boss_death_adder: drawDeathAdder,
  sg_boss_shadow_master: drawShadowMaster,
  sg_boss_seven_force: drawSevenForce,
  mx_boss_seraph: drawSeraph,
  mx_boss_merovingian: drawMerovingian,
  mx_boss_deus_ex: drawDeusEx,
  ps_boss_nebulax: drawNebulax,
  ps_boss_praxis: drawPraxis,
  xb_boss_regret: drawRegret,
  xb_boss_gargos: drawGargos,
  xb_boss_gravemind: drawGravemind,
  hr_boss_dangeresque: drawDangeresque,
  csm_boss_angel: drawAngelDevil,
};
