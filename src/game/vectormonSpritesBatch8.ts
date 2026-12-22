/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack VII (Batch 8: +11 Species)
 * Promoted from the reviewed .preview/batch8-candidates/ drafts:
 * Buddha (jade mecha bodhisattva), VideoGameDunkey (big-O boss gremlin),
 * Jynxzi (rainbow rage streamer mech), Mr. Checkbook (cyan/blue panther
 * arcade knight with magenta lightning crest), Sheila Broflovski (winged
 * desert matriarch boss), X-Elixir (arcane glass elixir golem), Lirik
 * (cursed lich-king), Shroud (chrome sniper mech), Sodapoppin (purple/cyan
 * beanie variety pioneer with feral-druid claw gauntlets), Valkyrae (crimson
 * valkyrie arcana), and Northernlion (bearded lion king strategist).
 * Each design preserves the 68x66 bounding box, bottom-center (0,26) anchor,
 * and 1x-silhouette readability invariants shared with all bespoke sprites.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';
import {
  spEllipse,
  spFourPointStar,
  spGlowAura,
  spGroundShadow,
  spLine,
  spPoly,
  spPx,
  spVbox,
} from './vectormonSpritePrimitives';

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

/** Integer-snapped beveled voxel block with crisp dark outline + top-left lit rim. */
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

/** Voxel block with a vertical metallic env-map gradient (sky→horizon→ground bands). */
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

function poly(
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
function energyPoly(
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

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function stroke(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, w = 1.6): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineJoin = 'miter';
  ctx.stroke();
}

function groundShadow(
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

function glow(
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

// ---- drawBuddha ----
function drawBuddha(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const float = Math.sin(t * 2.6) * 1.4;
  const jade = pal.shiny ? '#fde047' : '#34d399';
  const jadeDeep = pal.shiny ? '#fbbf24' : '#10b981';
  const gold = pal.shiny ? '#fef08a' : '#facc15';
  const robe = pal.shiny ? '#fde68a' : '#fb923c';
  const haloPhase = t * 1.4;

  groundShadow(ctx, 24, 6.5, 26, jade);
  glow(ctx, 0, -10 + float, 36, jade, 0.2);

  // ---- Chrome env-mapped halo ring behind head (mandorla) ----
  ctx.save();
  const hg = ctx.createLinearGradient(0, -36 + float, 0, -8 + float);
  hg.addColorStop(0, adj(gold, 1.4, 30));
  hg.addColorStop(0.5, gold);
  hg.addColorStop(0.55, adj(gold, 0.55));
  hg.addColorStop(1, adj(gold, 1.05, 10));
  ctx.strokeStyle = '#0d111b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -20 + float, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = hg;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Specular arc sweep on halo
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -20 + float, 15, -2.4, -1.2);
  ctx.stroke();
  ctx.restore();

  // ---- Orbiting prayer beads (phase-animated, frozen at t=0.13) ----
  for (let i = 0; i < 3; i += 1) {
    const a = haloPhase + (i * Math.PI * 2) / 3;
    const bx = Math.cos(a) * 19;
    const by = -20 + float + Math.sin(a) * 6;
    px(ctx, bx - 1, by - 1, 3, 3, i === 0 ? jade : gold);
    if (i === 0) glow(ctx, bx, by, 4, jade, 0.5);
  }

  // ---- Lotus pedestal (organic gradient petals) ----
  const petals: [number, number][][] = [
    [[-20, 24], [-16, 15], [-10, 24]],
    [[-9, 24], [-4, 14], [0, 24]],
    [[0, 24], [4, 14], [9, 24]],
    [[10, 24], [16, 15], [20, 24]],
  ];
  for (const pts of petals) poly(ctx, pts, jadeDeep);
  px(ctx, -20, 23, 40, 3, adj(jadeDeep, 0.7));

  // ---- Crossed meditative legs (robe-wrapped) ----
  poly(
    ctx,
    [
      [-19, 8],
      [19, 8],
      [16, 22],
      [-16, 22],
    ],
    robe,
  );
  px(ctx, -14, 14, 28, 2, adj(robe, 0.72)); // lap fold shadow
  ell(ctx, -8, 18, 5, 3, jade); // visible crossed foot
  ell(ctx, 8, 18, 5, 3, jade);

  // ---- Torso: jade organic skin + draped robe sash ----
  vbox(ctx, -13, -9 + float, 26, 18, jade);
  poly(
    ctx,
    [
      [-13, -9 + float],
      [-4, -9 + float],
      [-13, 4 + float],
    ],
    robe,
  );
  px(ctx, -12, 2 + float, 24, 3, adj(robe, 0.85)); // sash belt
  px(ctx, -2, 2 + float, 4, 3, gold); // sash clasp

  // Emissive lotus heart core
  glow(ctx, 0, -3 + float, 7, '#fef08a', 0.4);
  px(ctx, -2, -5 + float, 5, 5, '#fef9c3');
  px(ctx, -1, -4 + float, 3, 3, '#ffffff');

  // ---- Arms resting in dhyana mudra ----
  vbox(ctx, -19, -7 + float, 6, 12, jade);
  vbox(ctx, 13, -7 + float, 6, 12, jade);
  ell(ctx, -13, 8 + float, 5, 3.5, jade); // hands stacked in lap
  ell(ctx, 13, 8 + float, 5, 3.5, jade);
  px(ctx, -16, 6 + float, 6, 2, adj(jade, 1.25, 12));
  px(ctx, 10, 6 + float, 6, 2, adj(jade, 1.25, 12));

  // ---- Head: serene jade face + gold chignon crown ----
  vbox(ctx, -10, -26 + float, 20, 16, jade);
  px(ctx, -8, -25 + float, 16, 2, adj(jade, 1.3, 16)); // forehead light
  // Chignon topknot
  vbox(ctx, -4, -31 + float, 8, 5, gold);
  px(ctx, -3, -30 + float, 6, 1, '#fef9c3');
  // Long earlobes
  px(ctx, -12, -20 + float, 2, 7, jade);
  px(ctx, 10, -20 + float, 2, 7, jade);
  px(ctx, -12, -14 + float, 2, 2, adj(jade, 0.75));
  px(ctx, 10, -14 + float, 2, 2, adj(jade, 0.75));

  if (!isBack) {
    // Closed serene eyes (calm lines)
    px(ctx, -6, -18 + float, 4, 1, '#0d111b');
    px(ctx, 2, -18 + float, 4, 1, '#0d111b');
    // Emissive third eye (emissive layer)
    glow(ctx, 0, -22 + float, 4, jadeDeep, 0.55);
    px(ctx, -1, -23 + float, 3, 3, '#f0fdf4');
    px(ctx, 0, -22 + float, 1, 1, jadeDeep);
    // Gentle smile
    px(ctx, -2, -13 + float, 5, 1, adj(jade, 0.6));
  } else {
    // Back view: ushnisha crest on chignon
    poly(ctx, [[-2, -31 + float], [0, -37 + float], [2, -31 + float]], gold);
  }
};

// ---- drawDunkey ----
function drawDunkey(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const wobble = Math.sin(t * 3.0) * 1.6;
  const hide = pal.shiny ? '#fde047' : '#ec4899';
  const hideDeep = pal.shiny ? '#fbbf24' : '#be185d';
  const gold = pal.shiny ? '#fef08a' : '#facc15';
  const chrome = '#94a3b8';
  const belly = mix(hide, '#fdf2f8', 0.45);

  groundShadow(ctx, 26, 7, 26, hide);
  glow(ctx, 0, -2, 30, hide, 0.14);

  // ---- Stubby chrome-toed boots ----
  vbox(ctx, -14, 17, 11, 8, '#111827');
  vbox(ctx, 3, 17, 11, 8, '#111827');
  metalBox(ctx, -15, 19, 5, 6, chrome); // toe caps
  metalBox(ctx, 10, 19, 5, 6, chrome);
  px(ctx, -14, 20, 3, 1, '#f8fafc');
  px(ctx, 11, 20, 3, 1, '#f8fafc');

  // ---- Enormous organic belly (wet specular sheen band) ----
  organicBox(ctx, -19, -4 + wobble * 0.4, 38, 23, hide);
  organicBox(ctx, -13, 1 + wobble * 0.4, 26, 16, belly);
  // ---- Dark inner vest framing the belly (breaks up the flat pink block) ----
  poly(
    ctx,
    [
      [-19, -4 + wobble * 0.4],
      [-12, -4 + wobble * 0.4],
      [-8, 5 + wobble * 0.4],
      [-11, 19],
      [-19, 19],
    ],
    hideDeep,
  );
  poly(
    ctx,
    [
      [19, -4 + wobble * 0.4],
      [12, -4 + wobble * 0.4],
      [8, 5 + wobble * 0.4],
      [11, 19],
      [19, 19],
    ],
    hideDeep,
  );
  px(ctx, -9, 4 + wobble * 0.4, 1, 12, adj(hideDeep, 0.65)); // vest inner bevel shade
  px(ctx, 8, 4 + wobble * 0.4, 1, 12, adj(hideDeep, 0.65));
  px(ctx, -12, -4 + wobble * 0.4, 3, 1, adj(hideDeep, 1.4, 10)); // vest collar edge light
  px(ctx, 9, -4 + wobble * 0.4, 3, 1, adj(hideDeep, 1.4, 10));
  // Wet sheen highlight arc across belly
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-4, 4 + wobble * 0.4, 9, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Belly button
  px(ctx, -1, 11, 3, 2, hideDeep);
  // Navel stretch marks
  px(ctx, -11, 8, 3, 1, hideDeep);
  px(ctx, 8, 8, 3, 1, hideDeep);

  // ---- Soda-jar chest tank with fizz (left flank, set into the vest) ----
  ctx.save();
  ctx.globalAlpha = 0.8;
  poly(
    ctx,
    [
      [-18, 0 + wobble * 0.4],
      [-11, -2 + wobble * 0.4],
      [-10, 8 + wobble * 0.4],
      [-17, 9],
    ],
    '#164e63',
    '#0d111b',
    1.2,
  );
  ctx.restore();
  px(ctx, -17, 1 + wobble * 0.4, 6, 1, '#7dd3fc'); // tank glass rim light
  const fizz = (t * 6) % 1;
  px(ctx, -16, 6 - fizz * 6, 2, 2, '#e0f2fe');
  px(ctx, -14, 8 - ((fizz + 0.5) % 1) * 7, 1, 1, '#bae6fd');
  glow(ctx, -14, 4, 5, '#7dd3fc', 0.18);

  // ---- ANGLED gold-chrome env-mapped shoulder pauldrons ----
  poly(
    ctx,
    [
      [-27, -2 + wobble * 0.4],
      [-25, -11 + wobble * 0.4],
      [-14, -8 + wobble * 0.4],
      [-16, 0 + wobble * 0.4],
    ],
    gold,
  );
  poly(
    ctx,
    [
      [27, -2 + wobble * 0.4],
      [25, -11 + wobble * 0.4],
      [14, -8 + wobble * 0.4],
      [16, 0 + wobble * 0.4],
    ],
    gold,
  );
  // Angled top-edge specular + dark bevel seam under the plate
  poly(
    ctx,
    [
      [-25, -11 + wobble * 0.4],
      [-14, -8 + wobble * 0.4],
      [-14.5, -7 + wobble * 0.4],
      [-24.5, -10 + wobble * 0.4],
    ],
    '#fef9c3',
    '',
    0,
  );
  poly(
    ctx,
    [
      [25, -11 + wobble * 0.4],
      [14, -8 + wobble * 0.4],
      [14.5, -7 + wobble * 0.4],
      [24.5, -10 + wobble * 0.4],
    ],
    '#fef9c3',
    '',
    0,
  );
  px(ctx, -24, -2 + wobble * 0.4, 8, 1, adj(gold, 0.55)); // shadow seam
  px(ctx, 16, -2 + wobble * 0.4, 8, 1, adj(gold, 0.55));
  // Rivets
  px(ctx, -23, -5 + wobble * 0.4, 2, 2, '#0d111b');
  px(ctx, 21, -5 + wobble * 0.4, 2, 2, '#0d111b');

  // ---- Stubby arms hanging past belly ----
  vbox(ctx, -23, 2 + wobble * 0.4, 7, 12, hide);
  vbox(ctx, 16, 2 + wobble * 0.4, 7, 12, hide);
  px(ctx, -22, 12 + wobble * 0.4, 5, 3, hideDeep); // claws
  px(ctx, 17, 12 + wobble * 0.4, 5, 3, hideDeep);

  // ---- Head: wide goblin with cigar ----
  vbox(ctx, -13, -24 + wobble, 26, 17, hide);
  px(ctx, -11, -23 + wobble, 22, 2, adj(hide, 1.25, 12)); // forehead sheen
  // Ivory horn nubs (horned silhouette)
  poly(ctx, [[-13, -22 + wobble], [-18, -29 + wobble], [-9, -24 + wobble]], '#f1f5f9');
  poly(ctx, [[13, -22 + wobble], [18, -29 + wobble], [9, -24 + wobble]], '#f1f5f9');
  // Big crooked grin
  if (!isBack) {
    // Wide dark scowl cavity so the grin reads clearly at 1x-2x
    vbox(ctx, -10, -14 + wobble, 20, 7, '#450a0a', '#0d111b');
    px(ctx, -10, -14 + wobble, 20, 1, '#27060a'); // cavity top shadow
    px(ctx, -8, -14 + wobble, 5, 3, '#fef9c3'); // big buck tooth
    px(ctx, 1, -14 + wobble, 4, 3, '#fef9c3'); // big buck tooth
    px(ctx, -8, -14 + wobble, 5, 1, '#ffffff'); // tooth glint
    px(ctx, 1, -14 + wobble, 4, 1, '#ffffff');
    px(ctx, -4, -9 + wobble, 9, 2, '#dc2626'); // tongue
    // Heavy-angled green eyes: thick dark brow wedges for 1x readability
    poly(ctx, [[-10, -21 + wobble], [-2, -19 + wobble], [-2, -17 + wobble], [-10, -18 + wobble]], hideDeep);
    poly(ctx, [[10, -21 + wobble], [2, -19 + wobble], [2, -17 + wobble], [10, -18 + wobble]], hideDeep);
    px(ctx, -9, -18 + wobble, 6, 3, '#d9f99d');
    px(ctx, 3, -18 + wobble, 6, 3, '#d9f99d');
    px(ctx, -7, -17 + wobble, 3, 2, '#16a34a');
    px(ctx, 5, -17 + wobble, 3, 2, '#16a34a');
    px(ctx, -5, -17 + wobble, 1, 1, '#052e16'); // pupil slits
    px(ctx, 7, -17 + wobble, 1, 1, '#052e16');
    // Lit cigar with gold chrome band + ember glow (phase-flamed)
    poly(
      ctx,
      [
        [6, -11 + wobble],
        [19, -8 + wobble],
        [19, -5 + wobble],
        [6, -8 + wobble],
      ],
      '#7c2d12',
    );
    poly(
      ctx,
      [
        [6, -11 + wobble],
        [19, -8 + wobble],
        [19, -7 + wobble],
        [6, -10 + wobble],
      ],
      '#a16207',
      '',
      0,
    ); // cigar top light
    metalBox(ctx, 6, -11 + wobble, 4, 5, gold); // gold chrome band
    px(ctx, 7, -10 + wobble, 2, 1, '#fef9c3');
    const ember = Math.sin(t * 9) > 0;
    px(ctx, 18, -8 + wobble, 4, 4, ember ? '#f97316' : '#dc2626'); // ember tip
    px(ctx, 19, -7 + wobble, 2, 2, ember ? '#fde047' : '#f97316'); // hot core
    if (ember) {
      glow(ctx, 21, -6 + wobble, 6, '#fb923c', 0.55);
      px(ctx, 21, -11 + wobble, 2, 2, 'rgba(251,146,60,0.55)'); // smoke pixel
      px(ctx, 23, -14 + wobble, 2, 2, 'rgba(251,146,60,0.3)');
      px(ctx, 22, -17 + wobble, 1, 1, 'rgba(251,146,60,0.2)');
    }
  } else {
    // Back: wrinkled neck folds
    px(ctx, -9, -12 + wobble, 18, 1, hideDeep);
    px(ctx, -7, -16 + wobble, 14, 1, hideDeep);
  }
};

// ---- drawJynxzi ----
function drawJynxzi(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const shout = Math.sin(t * 5.4); // rage-shout pose
  const lean = shout > 0 ? 1 : 0;
  const cyber = pal.shiny ? '#fde047' : '#38bdf8';
  const rage = pal.shiny ? '#38bdf8' : '#ef4444';
  const chrome = '#94a3b8';
  const skin = '#f0c8a4';
  const hoodie = pal.shiny ? '#fef08a' : '#1e293b';

  groundShadow(ctx, 21, 6, 26, rage);
  glow(ctx, 0, -10, 32, rage, 0.2);

  // ---- Storm RGB chase LEDs flanking feet (phase-animated) ----
  const chase = Math.floor(t * 10) % 3;
  const led = [cyber, rage, '#facc15'];
  for (let i = 0; i < 3; i += 1) {
    px(ctx, -16, 20 + i * 2, 3, 2, led[(i + chase) % 3]);
    px(ctx, 13, 20 + i * 2, 3, 2, led[(i + 2 + chase) % 3]);
  }

  // ---- Legs: jogger pants + chrome-soled sneakers ----
  vbox(ctx, -9, 10, 7, 11, '#111827');
  vbox(ctx, 2, 10, 7, 11, '#111827');
  metalBox(ctx, -10, 21, 9, 4, chrome);
  metalBox(ctx, 1, 21, 9, 4, chrome);
  px(ctx, -9, 22, 7, 1, cyber);
  px(ctx, 2, 22, 7, 1, cyber);

  // ---- Torso: dark hoodie + emissive RGB chest stripe ----
  vbox(ctx, -12, -9, 24, 19, hoodie);
  // Rim lighting: cool blue edge lights so the torso never merges into
  // a single dark block on dark backgrounds
  px(ctx, -12, -9, 1, 19, mix(cyber, hoodie, 0.35)); // left cyan rim
  px(ctx, 11, -9, 1, 19, mix(cyber, hoodie, 0.5)); // right brighter rim
  px(ctx, -11, -9, 22, 1, adj(hoodie, 1.45, 14)); // shoulder top rim light
  px(ctx, -11, -8, 4, 1, mix(cyber, '#ffffff', 0.25)); // left shoulder glint
  px(ctx, 7, -8, 4, 1, mix(cyber, '#ffffff', 0.15)); // right shoulder glint
  px(ctx, -12, 9, 24, 1, adj(hoodie, 0.6)); // hem shadow bevel
  px(ctx, -12, -2, 24, 2, led[chase]); // chest LED stripe
  px(ctx, -12, 2, 24, 1, led[(chase + 1) % 3]);
  if (!isBack) {
    px(ctx, -3, -9, 6, 14, adj(hoodie, 0.75)); // zipper line
    px(ctx, -4, -9, 1, 14, adj(hoodie, 1.3, 8)); // zipper lit bevel seam
    px(ctx, 3, -9, 1, 14, adj(hoodie, 0.6)); // zipper shadow bevel seam
    // Beveled fabric fold seams (lit top edge + shadow bottom edge)
    px(ctx, -9, -5, 2, 10, adj(hoodie, 1.25));
    px(ctx, -8, -5, 1, 10, adj(hoodie, 0.65));
    px(ctx, 7, -5, 2, 10, adj(hoodie, 1.25));
    px(ctx, 8, -5, 1, 10, adj(hoodie, 0.65));
    px(ctx, -5, 6, 10, 4, adj(hoodie, 0.85)); // kangaroo pocket
    px(ctx, -5, 5, 10, 1, adj(hoodie, 1.3, 8)); // pocket top bevel
    px(ctx, -5, 10, 10, 1, adj(hoodie, 0.6)); // pocket bottom shadow
  } else {
    // Drawstring hood back panel with rim-lit seam edges
    poly(ctx, [[-8, -9], [8, -9], [5, -2], [-5, -2]], adj(hoodie, 1.2));
    px(ctx, -8, -9, 16, 1, mix(cyber, '#ffffff', 0.2));
    px(ctx, -5, -3, 10, 1, adj(hoodie, 0.6));
    px(ctx, -3, -8, 2, 5, adj(hoodie, 0.7)); // drawstring shadow
    px(ctx, 1, -8, 2, 5, adj(hoodie, 0.7));
  }

  // ---- Arms: raised rage fists (rim-lit sleeves match torso) ----
  vbox(ctx, -19, -12, 6, 10, hoodie);
  vbox(ctx, 13, -12, 6, 10, hoodie);
  px(ctx, -19, -12, 1, 10, mix(cyber, hoodie, 0.4));
  px(ctx, 18, -12, 1, 10, mix(cyber, hoodie, 0.55));
  px(ctx, -18, -12, 4, 1, adj(hoodie, 1.4, 12));
  px(ctx, 14, -12, 4, 1, adj(hoodie, 1.4, 12));
  vbox(ctx, -20, -19 - lean, 7, 7, skin); // clenched fists up
  vbox(ctx, 13, -19 - lean, 7, 7, skin);
  px(ctx, -19, -18 - lean, 5, 1, adj(skin, 0.8));
  px(ctx, 14, -18 - lean, 5, 1, adj(skin, 0.8));
  // Rage impact sparks above fists (phase-flipped)
  if (shout > 0) {
    poly(ctx, [[-22, -26], [-19, -22], [-23, -20]], rage, '', 1.6);
    poly(ctx, [[22, -28], [19, -23], [23, -21]], rage, '', 1.6);
  } else {
    poly(ctx, [[-21, -28], [-18, -24], [-22, -22]], '#facc15', '', 1.6);
    poly(ctx, [[21, -25], [18, -21], [22, -19]], '#facc15', '', 1.6);
  }

  // ---- Head: angry shout face ----
  vbox(ctx, -10, -26, 20, 16, skin);
  px(ctx, -8, -25, 16, 2, adj(skin, 1.15, 8));

  // ---- Chrome gaming headset (env-mapped band + cups) ----
  metalBox(ctx, -12, -30, 24, 4, chrome); // headband over skull
  metalBox(ctx, -13, -24, 4, 8, chrome); // left cup
  metalBox(ctx, 9, -24, 4, 8, chrome); // right cup
  px(ctx, -12, -29, 24, 1, '#f8fafc'); // band specular
  // Cup RGB rings
  px(ctx, -13, -22, 4, 1, led[(chase + 1) % 3]);
  px(ctx, 9, -22, 4, 1, led[(chase + 2) % 3]);
  // Chrome mic boom arm angled to mouth
  poly(ctx, [[-11, -17], [-4, -12], [-4, -13]], chrome, '#0d111b', 2);
  px(ctx, -5, -14, 3, 3, '#0f172a'); // mic tip

  if (!isBack) {
    // Furrowed rage brows + wide-open shouting mouth
    px(ctx, -8, -21, 5, 2, '#0d111b');
    px(ctx, 3, -21, 5, 2, '#0d111b');
    px(ctx, -7, -19, 3, 3, '#fff');
    px(ctx, 4, -19, 3, 3, '#fff');
    px(ctx, -6, -18, 2, 2, rage);
    px(ctx, 5, -18, 2, 2, rage);
    vbox(ctx, -4, -14, 8, 4, '#450a0a', '#0d111b'); // open mouth
    px(ctx, -3, -13, 6, 1, '#f8fafc'); // teeth
    px(ctx, -2, -11, 4, 1, '#dc2626'); // tongue
  } else {
    // Back of headset band plate
    px(ctx, -6, -29, 12, 2, rage);
  }

  // ---- Glass mini-monitor beside head (stream HUD glow) ----
  ctx.save();
  ctx.globalAlpha = 0.7;
  vbox(ctx, 16, -34, 12, 8, mix(cyber, '#0f172a', 0.6), '#0d111b');
  px(ctx, 17, -33, 10, 1, cyber);
  px(ctx, 17, -31, 7, 1, rage);
  px(ctx, 17, -29, 9, 1, '#facc15');
  ctx.restore();
  glow(ctx, 22, -30, 6, cyber, 0.25);
};

// ---- drawLirik ----
function drawLirik(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 2.7) * 1.2;
  const plate = pal.shiny ? '#fde047' : '#6366f1';
  const plateDeep = pal.shiny ? '#fbbf24' : '#3730a3';
  const chrome = '#a5b4fc';
  const gold = pal.shiny ? '#fef08a' : '#fbbf24';
  const shadow = '#1e1b4b';
  const flame = pal.shiny ? '#38bdf8' : '#60a5fa';
  const bone = '#e7e5e4';

  groundShadow(ctx, 22, 6, 26, flame);
  glow(ctx, 0, -10 + breathe, 32, flame, 0.2);

  // ---- Shadow-ember cloak (gradient falloff, torn hem) ----
  const cloakG = ctx.createLinearGradient(0, -12 + breathe, 0, 22);
  cloakG.addColorStop(0, plateDeep);
  cloakG.addColorStop(1, '#0c0a2e');
  ctx.beginPath();
  ctx.moveTo(-14, -10 + breathe);
  ctx.lineTo(14, -10 + breathe);
  ctx.lineTo(21, 20);
  ctx.lineTo(13, 16);
  ctx.lineTo(7, 22);
  ctx.lineTo(0, 17);
  ctx.lineTo(-7, 22);
  ctx.lineTo(-13, 16);
  ctx.lineTo(-21, 20);
  ctx.closePath();
  ctx.fillStyle = cloakG;
  ctx.fill();
  ctx.strokeStyle = '#0d111b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Ember specks drifting up the cloak (phase-animated)
  const em = (t * 4) % 1;
  px(ctx, -16, 14 - em * 20, 2, 2, flame);
  px(ctx, 14, 10 - ((em + 0.4) % 1) * 16, 2, 2, gold);
  px(ctx, -8, 6 - ((em + 0.7) % 1) * 12, 1, 1, mix(flame, '#ffffff', 0.4));

  // ---- Legs: indigo chrome greaves ----
  metalBox(ctx, -9, 10, 7, 12, plate);
  metalBox(ctx, 2, 10, 7, 12, plate);
  px(ctx, -9, 12, 7, 1, '#f8fafc');
  px(ctx, 2, 12, 7, 1, '#f8fafc');
  vbox(ctx, -11, 21, 9, 4, shadow);
  vbox(ctx, 2, 21, 9, 4, shadow);

  // ---- Torso: indigo-chrome cursed cuirass ----
  metalBox(ctx, -12, -9 + breathe, 24, 19, plate);
  px(ctx, -12, -4 + breathe, 24, 1, '#f8fafc'); // horizon reflection line
  if (!isBack) {
    // Chest sigil: emissive gold rune diamond
    poly(ctx, [[0, -6 + breathe], [4, -1 + breathe], [0, 4 + breathe], [-4, -1 + breathe]], gold);
    glow(ctx, 0, -1 + breathe, 8, gold, 0.35);
    px(ctx, -1, -2 + breathe, 2, 2, '#fef9c3');
    // Layered pauldron rims
    poly(ctx, [[-12, -9 + breathe], [-19, -6 + breathe], [-13, -2 + breathe]], plateDeep);
    poly(ctx, [[12, -9 + breathe], [19, -6 + breathe], [13, -2 + breathe]], plateDeep);
    // Belt
    vbox(ctx, -12, 7 + breathe, 24, 3, shadow);
    px(ctx, -2, 7 + breathe, 4, 3, gold);
  } else {
    metalBox(ctx, -9, -6 + breathe, 18, 11, chrome); // back plate
    px(ctx, -6, -2 + breathe, 12, 2, plateDeep);
  }

  // ---- Arms: gauntlets + soul-lantern (left hand) ----
  vbox(ctx, -18, -8 + breathe, 6, 11, plateDeep);
  vbox(ctx, 12, -8 + breathe, 6, 11, plateDeep);
  metalBox(ctx, -19, 3 + breathe, 7, 5, plate); // left gauntlet
  metalBox(ctx, 12, 3 + breathe, 7, 5, plate);
  // Glass soul-lantern dangling from left gauntlet
  vbox(ctx, -22, 8 + breathe, 1, 4, chrome); // chain
  glassBox(ctx, -24, 12 + breathe, 6, 7, flame);
  const lanternFlick = Math.sin(t * 10) > 0;
  glow(ctx, -21, 15 + breathe, 7, flame, lanternFlick ? 0.5 : 0.3);
  px(ctx, -22, 14 + breathe, 4, 4, lanternFlick ? '#dbeafe' : flame);
  // Right hand raised casting
  px(ctx, 13, 8 + breathe, 5, 4, shadow);
  if (lanternFlick) glow(ctx, 16, 10 + breathe, 5, flame, 0.4);

  // ---- Head: horned bone-crown lich ----
  vbox(ctx, -10, -26 + breathe, 20, 16, shadow);
  // Bone crown horns (ivory gradient tips)
  poly(ctx, [[-10, -24 + breathe], [-16, -34 + breathe], [-8, -26 + breathe]], bone);
  poly(ctx, [[10, -24 + breathe], [16, -34 + breathe], [8, -26 + breathe]], bone);
  poly(ctx, [[-4, -26 + breathe], [0, -33 + breathe], [4, -26 + breathe]], bone);
  px(ctx, -15, -32 + breathe, 2, 2, '#f8fafc');
  px(ctx, 13, -32 + breathe, 2, 2, '#f8fafc');

  if (!isBack) {
    // Hollow glowing eyes (emissive layer)
    glow(ctx, 0, -18 + breathe, 10, flame, 0.3);
    px(ctx, -7, -20 + breathe, 5, 3, '#0d111b');
    px(ctx, 2, -20 + breathe, 5, 3, '#0d111b');
    px(ctx, -6, -19 + breathe, 3, 2, flame);
    px(ctx, 3, -19 + breathe, 3, 2, flame);
    px(ctx, -6, -19 + breathe, 1, 1, '#dbeafe');
    px(ctx, 3, -19 + breathe, 1, 1, '#dbeafe');
    // Grim mouth slit
    px(ctx, -4, -13 + breathe, 8, 1, '#0d111b');
    px(ctx, -2, -14 + breathe, 1, 1, flame);
    px(ctx, 1, -14 + breathe, 1, 1, flame);
    // Jaw guard plates
    poly(ctx, [[-10, -16 + breathe], [-10, -10 + breathe], [-5, -10 + breathe]], plateDeep);
    poly(ctx, [[10, -16 + breathe], [10, -10 + breathe], [5, -10 + breathe]], plateDeep);
  } else {
    px(ctx, -7, -21 + breathe, 14, 2, plateDeep);
    px(ctx, -5, -17 + breathe, 10, 2, flame);
  }
};

// ---- drawMrCheckbook ----
function drawMrCheckbook(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.6) * 1.0;

  // Committed palette: MAGENTA #E3447C accent + CYAN #08B0D5 panther head,
  // with white filling the smaller accent details.
  const base = pal.shiny ? '#701a3c' : '#1e293b'; // dominant armor base
  const baseLit = adj(base, 1.35, 10);
  const accent = pal.shiny ? '#fb7185' : '#e3447c'; // lightning-bolt pink accent
  const accentSoft = mix(accent, base, 0.55);
  const white = pal.shiny ? '#fff7ed' : '#ffffff'; // white small-accent fill
  const fur = pal.shiny ? '#0e7490' : '#08b0d5'; // panther head: cyan #08B0D5
  const furDeep = pal.shiny ? '#155e75' : '#067e9c'; // shaded cyan for cavities
  const furLit = pal.shiny ? '#67e8f9' : '#5cd6f2'; // lit cyan sheen
  const eye = pal.shiny ? '#fef08a' : accent; // magenta glowing eyes
  const eyeCore = white;

  groundShadow(ctx, 21, 6, 26, accent);
  glow(ctx, 0, -8 + bob, 26, accent, 0.12);

  // ---- Legs: slate greaves + accent knee bevels ----
  vbox(ctx, -10, 11, 8, 11, base);
  vbox(ctx, 2, 11, 8, 11, base);
  px(ctx, -10, 13, 8, 1, baseLit);
  px(ctx, 2, 13, 8, 1, baseLit);
  px(ctx, -9, 15, 6, 1, accentSoft); // knee accent line
  px(ctx, 3, 15, 6, 1, accentSoft);
  vbox(ctx, -12, 21, 10, 4, adj(base, 0.7)); // slate boots
  vbox(ctx, 2, 21, 10, 4, adj(base, 0.7));
  px(ctx, -11, 22, 8, 1, accentSoft);
  px(ctx, 3, 22, 8, 1, accentSoft);

  // ---- Torso: ONE dominant slate base plate + ONE cyan accent core ----
  metalBox(ctx, -13, -9 + bob, 26, 18, base);
  px(ctx, -13, -4 + bob, 26, 1, adj(base, 0.6)); // horizon reflection (env map)
  px(ctx, -12, -8 + bob, 24, 1, baseLit); // top bevel
  // Chest: cyan accent hex core (the only accent field)
  poly(
    ctx,
    [
      [0, -7 + bob],
      [5, -4 + bob],
      [5, 2 + bob],
      [0, 5 + bob],
      [-5, 2 + bob],
      [-5, -4 + bob],
    ],
    accentSoft,
  );
  poly(
    ctx,
    [
      [0, -5 + bob],
      [3, -3 + bob],
      [3, 1 + bob],
      [0, 3 + bob],
      [-3, 1 + bob],
      [-3, -3 + bob],
    ],
    accent,
  );
  const corePhase = Math.sin(t * 7) > 0;
  glow(ctx, 0, -1 + bob, 7, accent, corePhase ? 0.4 : 0.25);
  px(ctx, -1, -2 + bob, 2, 2, corePhase ? white : accentSoft);
  // Belt: simple dark break, no stripes
  vbox(ctx, -13, 7 + bob, 26, 3, adj(base, 0.65));
  px(ctx, -2, 7 + bob, 4, 3, white); // single white buckle accent
  px(ctx, -1, 8 + bob, 2, 1, accent); // buckle core tick

  // ---- Clean beveled shoulder plates (slate, cyan edge only) ----
  poly(ctx, [[-13, -9 + bob], [-21, -6 + bob], [-20, 2 + bob], [-13, 0 + bob]], base);
  poly(ctx, [[13, -9 + bob], [21, -6 + bob], [20, 2 + bob], [13, 0 + bob]], base);
  px(ctx, -20, -6 + bob, 7, 1, baseLit); // left plate top bevel
  px(ctx, 13, -6 + bob, 7, 1, baseLit);
  px(ctx, -20, 1 + bob, 7, 1, accentSoft); // left plate accent edge
  px(ctx, 13, 1 + bob, 7, 1, accentSoft);

  // ---- Arms: slate vambraces + slate fists ----
  vbox(ctx, -20, 2 + bob, 7, 7, base);
  vbox(ctx, 13, 2 + bob, 7, 7, base);
  px(ctx, -19, 3 + bob, 5, 1, baseLit);
  px(ctx, 14, 3 + bob, 5, 1, baseLit);
  vbox(ctx, -19, 9 + bob, 6, 5, adj(base, 0.8));
  vbox(ctx, 13, 9 + bob, 6, 5, adj(base, 0.8));

  // ---- Stylized BLUE PANTHER HEAD (Mr_Checkbook logo geometry) ----
  const hy = -26 + bob; // head top

  // Sleek angled ears (sharp triangles, wide-set like the logo)
  poly(ctx, [[-13, hy + 6], [-16, hy - 6], [-5, hy + 1]], fur);
  poly(ctx, [[13, hy + 6], [16, hy - 6], [5, hy + 1]], fur);
  // Inner-ear accent notches (deep cyan shade)
  poly(ctx, [[-12, hy + 4], [-14, hy - 3], [-8, hy + 1]], furDeep);
  poly(ctx, [[12, hy + 4], [14, hy - 3], [8, hy + 1]], furDeep);
  // Ear rim highlights
  px(ctx, -15, hy - 4, 2, 3, furLit);
  px(ctx, 13, hy - 4, 2, 3, furLit);

  // Skull: wide angular dome tapering to the snout
  poly(
    ctx,
    [
      [-13, hy + 4], // left temple
      [-10, hy], // left brow rise
      [10, hy], // right brow rise
      [13, hy + 4], // right temple
      [11, hy + 12], // right cheek
      [6, hy + 16], // jaw corner
      [-6, hy + 16],
      [-11, hy + 12],
    ],
    fur,
  );
  // Env-mapped metallic blue sheen across the brow (top light band)
  poly(
    ctx,
    [
      [-10, hy],
      [10, hy],
      [11, hy + 3],
      [-11, hy + 3],
    ],
    furLit,
    '',
    0,
  );
  px(ctx, -8, hy + 1, 6, 1, mix(furLit, white, 0.4)); // left brow glint
  px(ctx, 2, hy + 1, 6, 1, mix(furLit, white, 0.25)); // right brow glint
  // Sharp angled brow ridge shadow over the eyes (deep cyan)
  poly(ctx, [[-9, hy + 4], [-2, hy + 6], [-2, hy + 8], [-9, hy + 7]], furDeep, '', 0);
  poly(ctx, [[9, hy + 4], [2, hy + 6], [2, hy + 8], [9, hy + 7]], furDeep, '', 0);

  // ---- MAGENTA LIGHTNING-BOLT FLAIR on the brow/forehead (logo crest) ----
  glow(ctx, 0, hy + 3, 6, accent, 0.35);
  poly(
    ctx,
    [
      [2, hy - 4], // bolt tip above the skull (between the ears)
      [-3, hy + 3], // upper left shoulder of the Z-step
      [0, hy + 3], // inner notch
      [-2, hy + 8], // lower point driving toward the snout
      [3, hy + 1], // right re-entry of the Z-step
      [0, hy + 1],
    ],
    accent,
  );
  px(ctx, 1, hy - 3, 1, 2, mix(accent, white, 0.5)); // bolt hot edge glint
  px(ctx, -2, hy + 5, 1, 2, white); // white spark pixel on the bolt

  // Glowing panther eyes: sharp angled slits (readable 1x-3x)
  glow(ctx, -5, hy + 9, 5, eye, 0.35);
  glow(ctx, 5, hy + 9, 5, eye, 0.35);
  poly(ctx, [[-9, hy + 7], [-2, hy + 9], [-3, hy + 11], [-8, hy + 10]], eye);
  poly(ctx, [[9, hy + 7], [2, hy + 9], [3, hy + 11], [8, hy + 10]], eye);
  px(ctx, -6, hy + 9, 2, 1, eyeCore);
  px(ctx, 4, hy + 9, 2, 1, eyeCore);

  // Sharp snout wedge + nose + muzzle line
  poly(ctx, [[-5, hy + 12], [5, hy + 12], [3, hy + 16], [-3, hy + 16]], furDeep);
  px(ctx, -2, hy + 12, 4, 2, '#0d111b'); // nose
  px(ctx, -1, hy + 12, 2, 1, white); // nose glint
  px(ctx, -3, hy + 15, 6, 1, '#0d111b'); // mouth seam
  // Cheek whisker accents (white small-accent fill)
  px(ctx, -10, hy + 12, 3, 1, white);
  px(ctx, 7, hy + 12, 3, 1, white);

  if (isBack) {
    // Back view: cyan helm nape + magenta spine accent, panther ears still read
    poly(ctx, [[-8, hy + 8], [8, hy + 8], [6, hy + 14], [-6, hy + 14]], furDeep);
    px(ctx, -1, hy + 4, 2, 10, accent); // spine accent line
    px(ctx, -6, hy + 1, 12, 1, mix(furLit, white, 0.2));
  }
};

// ---- drawNorthernlion ----
function drawNorthernlion(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.3) * 1.0;
  const fur = pal.shiny ? '#fde047' : '#eab308';
  const furLite = pal.shiny ? '#fef08a' : '#fde047';
  const mane = pal.shiny ? '#fb923c' : '#b45309';
  const maneDeep = pal.shiny ? '#f97316' : '#7c2d12';
  const gold = '#facc15';
  const chrome = '#94a3b8';
  const robe = pal.shiny ? '#38bdf8' : '#1e293b';
  const rune = pal.shiny ? '#fef08a' : '#f97316';

  groundShadow(ctx, 22, 6, 26, fur);
  glow(ctx, 0, -12 + bob, 30, mane, 0.16);

  // ---- Chrome-tipped strategy pike (env-mapped shaft) ----
  metalBox(ctx, -17, -30 + bob, 3, 40, chrome);
  poly(ctx, [[-19, -30 + bob], [-15.5, -38 + bob], [-12, -30 + bob]], gold); // spearhead
  px(ctx, -16, -29 + bob, 1, 38, '#f8fafc'); // shaft specular line

  // ---- Tail with chrome tuft ----
  poly(
    ctx,
    [
      [10, 14],
      [24, 10 + bob],
      [27, 18],
      [15, 21],
    ],
    fur,
  );
  metalBox(ctx, 23, 10 + bob, 5, 6, chrome); // chrome tail tuft tip

  // ---- Legs: robe hem + lion paws ----
  poly(ctx, [[-13, 6], [13, 6], [16, 22], [-16, 22]], robe);
  organicBox(ctx, -12, 18, 9, 7, fur);
  organicBox(ctx, 3, 18, 9, 7, fur);
  px(ctx, -11, 22, 7, 1, maneDeep);
  px(ctx, 4, 22, 7, 1, maneDeep);

  // ---- Torso: lion-fur chest + strategist robe collar ----
  organicBox(ctx, -12, -9 + bob, 24, 17, fur);
  poly(
    ctx,
    [
      [-12, -9 + bob],
      [12, -9 + bob],
      [7, -2 + bob],
      [-7, -2 + bob],
    ],
    robe,
  );
  px(ctx, -1, -2 + bob, 2, 10, maneDeep); // robe clasp line
  px(ctx, -2, 3 + bob, 4, 3, gold); // lion clasp
  // Emissive mane rune strip on chest
  px(ctx, -8, 1 + bob, 2, 5, rune);
  px(ctx, 6, 1 + bob, 2, 5, rune);
  glow(ctx, 0, 3 + bob, 8, rune, 0.18);

  // ---- Arms: left on hip, right gripping pike ----
  organicBox(ctx, -19, -7 + bob, 7, 11, fur);
  organicBox(ctx, 12, -7 + bob, 7, 11, fur);
  px(ctx, -18, 4 + bob, 5, 4, furLite);
  organicBox(ctx, -20, -2 + bob, 6, 6, furLite); // hand on pike grip
  px(ctx, 13, 4 + bob, 5, 4, furLite);

  // ---- Mane: gold-chrome env-mapped plate ring around head ----
  const manePts: [number, number][] = [];
  const spikes = 9;
  for (let i = 0; i < spikes; i += 1) {
    const a = (i / spikes) * Math.PI * 2 - Math.PI / 2;
    const r = 16 + (i % 2 === 0 ? 2 : 0);
    manePts.push([Math.cos(a) * r, -18 + bob + Math.sin(a) * r]);
  }
  // Base mane disc
  ctx.fillStyle = mane;
  ctx.beginPath();
  ctx.arc(0, -18 + bob, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d111b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Mane plate spikes (alternating chrome/gold for env-map variety)
  for (let i = 0; i < spikes; i += 1) {
    const a0 = (i / spikes) * Math.PI * 2 - Math.PI / 2 - 0.28;
    const a1 = (i / spikes) * Math.PI * 2 - Math.PI / 2 + 0.28;
    const rIn = 14;
    const rOut = 21;
    const pts: [number, number][] = [
      [Math.cos(a0) * rIn, -18 + bob + Math.sin(a0) * rIn],
      [Math.cos((a0 + a1) / 2) * rOut, -18 + bob + Math.sin((a0 + a1) / 2) * rOut],
      [Math.cos(a1) * rIn, -18 + bob + Math.sin(a1) * rIn],
    ];
    poly(ctx, pts, i % 2 === 0 ? mane : maneDeep);
    // Chrome rim on every other spike (env-mapped tips)
    if (i % 2 === 0) px(ctx, pts[1][0] - 1, pts[1][1], 3, 2, chrome);
  }

  // ---- Head: lion face with glass visor & crown ----
  organicBox(ctx, -11, -27 + bob, 22, 18, furLite);
  // Lion ears
  poly(ctx, [[-11, -25 + bob], [-13, -32 + bob], [-5, -27 + bob]], fur);
  poly(ctx, [[11, -25 + bob], [13, -32 + bob], [5, -27 + bob]], fur);
  px(ctx, -11, -30 + bob, 2, 2, maneDeep);
  px(ctx, 9, -30 + bob, 2, 2, maneDeep);
  // Small chrome crown perched on ears
  metalBox(ctx, -6, -33 + bob, 12, 3, chrome);
  poly(ctx, [[-6, -33 + bob], [-4, -37 + bob], [-2, -33 + bob]], gold);
  poly(ctx, [[-1, -33 + bob], [1, -38 + bob], [3, -33 + bob]], gold);
  poly(ctx, [[4, -33 + bob], [6, -37 + bob], [7, -33 + bob]], gold);

  if (!isBack) {
    // Glass gaming visor over eyes (refraction glints)
    glassBox(ctx, -9, -22 + bob, 18, 5, '#7dd3fc');
    px(ctx, -7, -20 + bob, 5, 2, '#0f172a'); // eyes behind glass
    px(ctx, 2, -20 + bob, 5, 2, '#0f172a');
    px(ctx, -6, -20 + bob, 2, 1, furLite);
    px(ctx, 3, -20 + bob, 2, 1, furLite);
    // Muzzle + nose
    organicBox(ctx, -5, -15 + bob, 10, 6, mix(furLite, '#ffffff', 0.4));
    px(ctx, -1, -14 + bob, 3, 2, maneDeep); // lion nose
    px(ctx, -3, -11 + bob, 7, 1, '#451a03'); // mouth
    px(ctx, -2, -10 + bob, 2, 2, '#fef9c3'); // fang
    px(ctx, 1, -10 + bob, 2, 2, '#fef9c3'); // fang
    // Whisker dots
    px(ctx, -8, -13 + bob, 1, 1, maneDeep);
    px(ctx, 7, -13 + bob, 1, 1, maneDeep);
  } else {
    // Back: mane swirl + crown strap
    px(ctx, -8, -20 + bob, 16, 2, maneDeep);
    px(ctx, -6, -16 + bob, 12, 2, maneDeep);
    px(ctx, -6, -32 + bob, 12, 1, adj(chrome, 0.7));
  }
};

// ---- drawSheila ----
function drawSheila(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const sway = Math.sin(t * 2.9) * 1.1;
  const camo = pal.shiny ? '#38bdf8' : '#15803d';
  const camoLite = pal.shiny ? '#bae6fd' : '#4ade80';
  const gold = pal.shiny ? '#fef08a' : '#facc15';
  const chrome = '#94a3b8';
  const skin = '#e9bd96';
  const hair = '#d6d3d1';

  groundShadow(ctx, 22, 6, 26, camoLite);

  // ---- Layered feather/blade wing-cape: 4 stacked blade segments per side
  // with bright metallic edge highlights (boss silhouette) ----
  const featherEdge = mix(camoLite, '#ffffff', 0.35);
  const layers: Array<[number, number, number]> = [
    [-20, -6, 0.55], // topmost long blade
    [-22, 0, 0.75],
    [-18, 5, 0.9],
    [-12, 9, 1.0], // shortest bottom blade
  ];
  ctx.save();
  ctx.globalAlpha = 0.88;
  for (const [tipX, rootY, alpha] of layers) {
    ctx.globalAlpha = alpha;
    // Left blade (tapered knife-feather)
    poly(
      ctx,
      [
        [-11, -8 + rootY * 0.5 + sway],
        [tipX - 2, -18 + sway + rootY], // sharp upper tip
        [tipX, -12 + sway + rootY], // tip notch
        [tipX + 3, -6 + sway + rootY * 0.5], // trailing point
        [-11, 0 + rootY + sway],
      ],
      camo,
    );
    // Right blade (mirrored)
    poly(
      ctx,
      [
        [11, -8 + rootY * 0.5 + sway],
        [-tipX + 2, -18 + sway + rootY],
        [-tipX, -12 + sway + rootY],
        [-tipX - 3, -6 + sway + rootY * 0.5],
        [11, 0 + rootY + sway],
      ],
      camo,
    );
  }
  ctx.restore();
  // Metallic edge highlights along each blade's upper ridge (left + right)
  for (let i = 0; i < 4; i += 1) {
    const [tipX, rootY] = layers[i];
    const ry = -18 + sway + rootY;
    px(ctx, tipX - 1, ry, 4, 1, featherEdge); // left blade leading edge glint
    px(ctx, tipX - 3, ry, 4, 1, featherEdge); // right blade leading edge glint
    px(ctx, tipX + 1, ry + 3, 2, 1, camoLite); // secondary edge tick
    px(ctx, tipX - 3, ry + 3, 2, 1, camoLite);
    // Feather spine shade separating segments
    px(ctx, -14, rootY + sway - 2, 5, 1, adj(camo, 0.6));
    px(ctx, 9, rootY + sway - 2, 5, 1, adj(camo, 0.6));
  }
  // Strong top rim light across the wing tips
  px(ctx, -24, -21 + sway, 8, 1, featherEdge);
  px(ctx, 16, -21 + sway, 8, 1, featherEdge);

  // ---- Boots ----
  organicBox(ctx, -11, 16, 9, 9, '#57351e');
  organicBox(ctx, 2, 16, 9, 9, '#57351e');
  px(ctx, -12, 23, 11, 2, '#2d1a0e');
  px(ctx, 1, 23, 11, 2, '#2d1a0e');

  // ---- Camo fatigues torso with distinct collar break ----
  organicBox(ctx, -13, -9 + sway, 26, 20, camo);
  // Collar break: dark stand-collar band + gold trim line across the chest
  vbox(ctx, -10, -10 + sway, 20, 3, '#14532d'); // dark collar band
  px(ctx, -10, -8 + sway, 20, 1, gold); // gold collar trim
  poly(
    ctx,
    [
      [-10, -10 + sway],
      [-4, -10 + sway],
      [-7, -6 + sway],
    ],
    '#14532d',
  ); // left collar lapel notch
  poly(
    ctx,
    [
      [10, -10 + sway],
      [4, -10 + sway],
      [7, -6 + sway],
    ],
    '#14532d',
  ); // right collar lapel notch
  px(ctx, -9, -6 + sway, 2, 2, camoLite); // collar pin studs
  px(ctx, 7, -6 + sway, 2, 2, camoLite);
  // Camo blotch pattern
  px(ctx, -9, -3 + sway, 4, 3, adj(camo, 0.7));
  px(ctx, 4, -5 + sway, 5, 3, adj(camo, 1.2));
  px(ctx, -4, 2 + sway, 5, 3, adj(camo, 0.7));
  px(ctx, 7, 3 + sway, 4, 3, adj(camo, 1.2));
  // Ammo bandolier
  poly(
    ctx,
    [
      [-12, -8 + sway],
      [-6, -8 + sway],
      [10, 8 + sway],
      [10, 11 + sway],
    ],
    '#57351e',
  );
  for (let i = 0; i < 4; i += 1) px(ctx, -9 + i * 5, -6 + i * 4 + sway, 2, 3, gold);

  // ---- Belt: wide leather load-bearing belt with strap breaks ----
  vbox(ctx, -14, 7, 28, 4, '#2d1a0e'); // main belt strap
  px(ctx, -14, 7, 28, 1, '#44403c'); // top edge highlight
  px(ctx, -14, 10, 28, 1, '#1c0f07'); // underside shadow
  vbox(ctx, -8, 7, 4, 4, '#44403c'); // secondary keeper loop
  vbox(ctx, 4, 7, 4, 4, '#44403c');
  // Hanging strap tail (breaks the horizontal line)
  poly(
    ctx,
    [
      [9, 11],
      [12, 11],
      [11, 15],
      [9, 14],
    ],
    '#57351e',
  );
  px(ctx, 10, 12, 1, 2, '#1c0f07');
  glassBox(ctx, 8, 12, 5, 6, '#7dd3fc'); // glass canteen hanging off the tail
  px(ctx, 9, 13, 2, 2, '#e0f2fe');
  metalBox(ctx, -3, 7, 6, 4, chrome); // chrome buckle
  px(ctx, -2, 8, 4, 1, '#f8fafc');

  // ---- Shotgun (right side, env-mapped receiver, muzzle up-right) ----
  metalBox(ctx, 14, -22 + sway, 5, 14, chrome); // receiver
  px(ctx, 15, -30 + sway, 3, 9, '#475569'); // barrel
  px(ctx, 15, -30 + sway, 1, 9, '#94a3b8'); // barrel specular
  vbox(ctx, 13, -8 + sway, 6, 8, '#7c2d12'); // wood stock grip
  // Chrome scope + glint
  metalBox(ctx, 13, -20 + sway, 7, 3, chrome);
  px(ctx, 18, -20 + sway, 2, 2, '#f8fafc'); // scope glint
  // Phase-flickering muzzle flash (frozen mid-flash)
  const flash = Math.sin(t * 12) > -0.2;
  if (flash) {
    glow(ctx, 16, -33 + sway, 7, gold, 0.45);
    poly(
      ctx,
      [
        [16, -31 + sway],
        [13, -35 + sway],
        [16, -38 + sway],
        [19, -35 + sway],
      ],
      gold,
      '',
      1.2,
    );
    px(ctx, 15, -34 + sway, 2, 2, '#fef9c3');
  }

  // ---- Arms ----
  vbox(ctx, -19, -7 + sway, 6, 11, camo);
  vbox(ctx, 13, -7 + sway, 6, 8, camo);
  px(ctx, -18, 4 + sway, 4, 4, skin); // left hand on hip
  px(ctx, 14, 0 + sway, 4, 4, skin); // right hand on grip

  // ---- Head: wider jutting jawline + flared bandana framing (boss read) ----
  // Jaw base widens downward for an imposing silhouette
  poly(
    ctx,
    [
      [-9, -25 + sway],
      [9, -25 + sway],
      [11, -16 + sway],
      [9, -10 + sway], // right jaw flare
      [-9, -10 + sway],
      [-11, -16 + sway], // left jaw flare
    ],
    skin,
  );
  // Bandana wrap (gold accent) with side flaps framing the face
  vbox(ctx, -11, -28 + sway, 22, 5, gold);
  px(ctx, -9, -27 + sway, 18, 1, mix(gold, '#ffffff', 0.4));
  // Flared bandana side flaps (frame the face, widen the silhouette)
  poly(
    ctx,
    [
      [-11, -26 + sway],
      [-14, -25 + sway],
      [-12, -17 + sway],
      [-9, -20 + sway],
    ],
    gold,
  );
  poly(
    ctx,
    [
      [11, -26 + sway],
      [14, -25 + sway],
      [12, -17 + sway],
      [9, -20 + sway],
    ],
    gold,
  );
  px(ctx, -13, -24 + sway, 2, 5, mix(gold, '#ffffff', 0.3)); // left flap edge light
  px(ctx, 11, -24 + sway, 2, 5, mix(gold, '#ffffff', 0.2));
  // Bandana knot tail behind the right flap
  px(ctx, 12, -20 + sway, 3, 4, gold);
  px(ctx, 14, -17 + sway, 2, 4, adj(gold, 0.8));
  // Long gray braid down the back, tied with a heavier weight
  if (isBack) {
    vbox(ctx, -3, -23 + sway, 7, 18, hair);
    for (let i = 0; i < 4; i += 1) px(ctx, -3, -20 + i * 4 + sway, 7, 1, adj(hair, 0.75));
    px(ctx, -3, -5 + sway, 7, 3, '#dc2626'); // braid tie
    px(ctx, -2, -2 + sway, 5, 3, adj(hair, 0.9)); // braid end weight
  } else {
    // Weathered stern face with deeper boss-shadow eye sockets
    vbox(ctx, -8, -23 + sway, 6, 2, '#c79b72'); // socket shadow L
    vbox(ctx, 2, -23 + sway, 6, 2, '#c79b72'); // socket shadow R
    px(ctx, -6, -19 + sway, 4, 2, '#fff');
    px(ctx, 2, -19 + sway, 4, 2, '#fff');
    px(ctx, -5, -19 + sway, 2, 2, '#166534');
    px(ctx, 3, -19 + sway, 2, 2, '#166534');
    // Heavy angled gray brows (menacing V)
    poly(ctx, [[-8, -22 + sway], [-2, -20 + sway], [-2, -19 + sway], [-8, -20 + sway]], '#57534e');
    poly(ctx, [[8, -22 + sway], [2, -20 + sway], [2, -19 + sway], [8, -20 + sway]], '#57534e');
    // Jaw scar
    px(ctx, 5, -15 + sway, 1, 4, '#a16207');
    // Chew on something tough
    px(ctx, -4, -13 + sway, 8, 1, '#7c2d12');
    px(ctx, -2, -14 + sway, 4, 1, '#a16207'); // toothpick/stick
  }
};

// ---- drawShroud ----
function drawShroud(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const hover = Math.sin(t * 4.4) * 1.0;
  const chrome = pal.shiny ? '#a5f3fc' : '#94a3b8';
  const armor = pal.shiny ? '#38bdf8' : '#1e293b';
  const armorLite = pal.shiny ? '#bae6fd' : '#334155';
  const optic = pal.shiny ? '#fef08a' : '#38bdf8';
  const skin = '#e8c9a8';

  groundShadow(ctx, 21, 6, 26, optic);
  glow(ctx, 0, -10 + hover, 30, optic, 0.16);

  // ---- Chrome bolt-action sniper rifle held diagonally (env-mapped barrel) ----
  poly(
    ctx,
    [
      [13, -26 + hover],
      [17, -28 + hover],
      [22, 12],
      [18, 13],
    ],
    chrome,
  );
  // Barrel muzzle brake + scope
  vbox(ctx, 12, -33 + hover, 5, 7, armor);
  px(ctx, 13, -32 + hover, 3, 2, optic); // scope lens glint
  px(ctx, 14, -26 + hover, 3, 34, adj(chrome, 0.7)); // shadowed barrel line
  vbox(ctx, 15, -14 + hover, 6, 3, '#0f172a'); // bolt handle

  // ---- Legs: matte tactical + chrome knee guards ----
  vbox(ctx, -9, 9, 7, 12, '#0f172a');
  vbox(ctx, 2, 9, 7, 12, '#0f172a');
  metalBox(ctx, -9, 12, 7, 4, chrome);
  metalBox(ctx, 2, 12, 7, 4, chrome);
  vbox(ctx, -11, 21, 9, 4, armor);
  vbox(ctx, 2, 21, 9, 4, armor);

  // ---- Torso: layered tactical vest over chrome chest plate ----
  vbox(ctx, -12, -9 + hover, 24, 19, armor);
  if (!isBack) {
    metalBox(ctx, -8, -7 + hover, 16, 10, chrome); // env-mapped chest plate
    px(ctx, -1, -6 + hover, 2, 8, adj(chrome, 0.6)); // sternum seam
    // Ammo pouches
    vbox(ctx, -11, 2 + hover, 5, 5, armorLite);
    vbox(ctx, 6, 2 + hover, 5, 5, armorLite);
    px(ctx, -10, 3 + hover, 3, 1, optic);
    px(ctx, 7, 3 + hover, 3, 1, optic);
    // Belt with chrome buckle
    vbox(ctx, -12, 7 + hover, 24, 3, '#0f172a');
    px(ctx, -2, 7 + hover, 4, 3, chrome);
  } else {
    metalBox(ctx, -9, -7 + hover, 18, 12, chrome); // back plate
    px(ctx, -6, -4 + hover, 12, 2, '#0f172a');
    px(ctx, -6, 0 + hover, 12, 2, '#0f172a');
  }

  // ---- Arms: left steadying barrel, right on bolt ----
  vbox(ctx, -18, -8 + hover, 6, 11, armor);
  vbox(ctx, 12, -8 + hover, 6, 11, armor);
  vbox(ctx, -20, 3 + hover, 6, 6, skin); // gloved-free hand on forestock
  vbox(ctx, 14, 3 + hover, 6, 6, skin);

  // ---- Head: shaved scalp, chrome face mask, holo-visor ----
  vbox(ctx, -9, -25 + hover, 18, 15, skin);
  // Chrome half-mask covering mouth/jaw (env-mapped)
  poly(
    ctx,
    [
      [-9, -16 + hover],
      [9, -16 + hover],
      [7, -9 + hover],
      [-7, -9 + hover],
    ],
    chrome,
  );
  px(ctx, -6, -14 + hover, 12, 1, '#f8fafc'); // mask specular line
  px(ctx, -4, -12 + hover, 2, 2, '#0f172a'); // mask vent slots
  px(ctx, 2, -12 + hover, 2, 2, '#0f172a');
  // Emissive visor band with scan line
  glassBox(ctx, -8, -22 + hover, 16, 5, optic);
  px(ctx, -6, -20 + hover, 12, 1, '#f0f9ff'); // scan-line sweep
  // Headset with antenna
  vbox(ctx, -11, -24 + hover, 3, 6, armor);
  vbox(ctx, 8, -24 + hover, 3, 6, armor);
  px(ctx, -11, -30 + hover, 1, 6, chrome);
  px(ctx, -12, -31 + hover, 3, 2, optic); // antenna tip blink base

  // ---- Phase-animated target-lock reticle (frozen mid-rotation at t=0.13) ----
  const rot = t * 2.2;
  const rc = 0;
  const ry = -33 + hover;
  const rr = 4.5;
  for (let i = 0; i < 4; i += 1) {
    const a0 = rot + (i * Math.PI) / 2;
    const a1 = a0 + 0.9;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 4; k += 1) {
      const a = a0 + ((a1 - a0) * k) / 4;
      pts.push([rc + Math.cos(a) * rr, ry + Math.sin(a) * rr]);
    }
    for (let k = 1; k < pts.length; k += 1) {
      poly(ctx, [pts[k - 1], pts[k], [rc, ry]], 'rgba(0,0,0,0)', optic, 1.2);
    }
  }
  px(ctx, -1, ry - 1, 2, 2, optic); // reticle center dot
};

// ---- drawSodapoppin ----
function drawSodapoppin(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.1) * 1.1;
  const clawPulse = Math.sin(t * 7.2) > 0;

  // Palette synced with bosses.ts (primaryColor #a855f7, glowColor #22d3ee)
  // and rig.ts `soda_beanie`, with golden/teal shiny variant.
  const purple = pal.shiny ? '#fbbf24' : '#a855f7';
  const purpleDeep = pal.shiny ? '#b45309' : '#6b21a8';
  const purpleLit = pal.shiny ? '#fef08a' : '#d8b4fe';
  const cyan = pal.shiny ? '#2dd4bf' : '#22d3ee';
  const cyanLite = pal.shiny ? '#ccfbf1' : '#a5f3fc';
  const hoodie = pal.shiny ? '#1c1917' : '#1e1b2e';
  const hoodieMid = adj(hoodie, 1.35, 8);
  const chrome = '#94a3b8';
  const skin = '#ecc6a6';
  const hair = pal.shiny ? '#92400e' : '#6b4423';
  const hairDeep = adj(hair, 0.65);

  groundShadow(ctx, 22, 6, 26, purple);
  glow(ctx, 0, -9 + bob, 31, purple, 0.17);
  glow(ctx, -20, 2 + bob, 11, cyan, clawPulse ? 0.24 : 0.15);
  glow(ctx, 20, 2 + bob, 11, cyan, clawPulse ? 0.24 : 0.15);

  // ---- Back feral-druid fur collar tufts (anchors armored silhouette) ----
  poly(
    ctx,
    [
      [-15, -10 + bob],
      [-20, -14 + bob],
      [-13, -15 + bob],
      [-8, -10 + bob],
    ],
    purpleDeep,
  );
  poly(
    ctx,
    [
      [15, -10 + bob],
      [20, -14 + bob],
      [13, -15 + bob],
      [8, -10 + bob],
    ],
    purpleDeep,
  );
  px(ctx, -17, -14 + bob, 3, 1, purpleLit);
  px(ctx, 14, -14 + bob, 3, 1, purpleLit);

  // ---- Legs: dark joggers + cyan seam ticks + chrome-toed sneakers ----
  vbox(ctx, -9, 10, 7, 11, '#0f172a');
  vbox(ctx, 2, 10, 7, 11, '#0f172a');
  px(ctx, -9, 14, 7, 1, adj(purple, 0.85)); // knee band
  px(ctx, 2, 14, 7, 1, adj(purple, 0.85));
  px(ctx, -3, 12, 1, 7, cyan); // inner jogger pip
  px(ctx, 2, 12, 1, 7, cyan);
  // Sneakers with env-mapped chrome toe caps
  vbox(ctx, -11, 21, 10, 4, purpleDeep);
  vbox(ctx, 1, 21, 10, 4, purpleDeep);
  metalBox(ctx, -12, 22, 4, 3, chrome);
  metalBox(ctx, 8, 22, 4, 3, chrome);
  px(ctx, -10, 21, 8, 1, cyan); // sole highlight stripe
  px(ctx, 2, 21, 8, 1, cyan);

  // ---- Torso: cyan rim-lit variety hoodie + feral chest armor ----
  vbox(ctx, -12, -9 + bob, 24, 19, hoodie);
  // Rim lighting so dark hoodie reads crisply against dark backgrounds
  px(ctx, -12, -9 + bob, 1, 19, mix(cyan, hoodie, 0.35));
  px(ctx, 11, -9 + bob, 1, 19, mix(purpleLit, hoodie, 0.35));
  px(ctx, -11, -9 + bob, 22, 1, adj(hoodie, 1.55, 16));
  px(ctx, -12, 9 + bob, 24, 1, adj(hoodie, 0.55));
  // Belt / tactical waist break
  vbox(ctx, -12, 7 + bob, 24, 3, adj(hoodie, 0.72));
  metalBox(ctx, -3, 7 + bob, 6, 3, chrome);
  px(ctx, -1, 8 + bob, 2, 1, cyan);

  if (!isBack) {
    // Zipper seam & beveled fabric folds
    px(ctx, -1, -8 + bob, 2, 15, hoodieMid);
    px(ctx, -2, -8 + bob, 1, 15, adj(hoodie, 1.35, 8));
    px(ctx, 1, -8 + bob, 1, 15, adj(hoodie, 0.6));
    // Purple hoodie drawstrings with chrome aglets
    px(ctx, -4, -8 + bob, 1, 7, purpleLit);
    px(ctx, 3, -8 + bob, 1, 7, purpleLit);
    px(ctx, -4, -1 + bob, 1, 2, '#f8fafc');
    px(ctx, 3, -1 + bob, 1, 2, '#f8fafc');
    // Armored feral chest badge: glowing purple->cyan "PYAH" energy diamond
    energyPoly(
      ctx,
      [
        [0, -6 + bob],
        [6, -1 + bob],
        [0, 4 + bob],
        [-6, -1 + bob],
      ],
      purple,
      cyan,
      -6 + bob,
      4 + bob,
      '#0d111b',
      '#f8fafc',
    );
    glow(ctx, 0, -1 + bob, 7, cyan, clawPulse ? 0.42 : 0.25);
    // Kangaroo pocket shadow seam
    px(ctx, -8, 4 + bob, 5, 2, hoodieMid);
    px(ctx, 3, 4 + bob, 5, 2, hoodieMid);
  } else {
    // Back view: slouchy draped hood panel + feral triple-claw emblem
    poly(
      ctx,
      [
        [-9, -9 + bob],
        [9, -9 + bob],
        [6, -1 + bob],
        [-6, -1 + bob],
      ],
      purpleDeep,
    );
    px(ctx, -8, -9 + bob, 16, 1, purpleLit);
    px(ctx, -5, -2 + bob, 10, 1, adj(purpleDeep, 0.6));
    // Triple diagonal cyan claw marks on backplate
    stroke(
      ctx,
      [
        [-4, 0 + bob],
        [-1, 6 + bob],
      ],
      cyan,
      1.3,
    );
    stroke(
      ctx,
      [
        [0, -1 + bob],
        [2, 6 + bob],
      ],
      cyanLite,
      1.3,
    );
    stroke(
      ctx,
      [
        [4, 0 + bob],
        [5, 5 + bob],
      ],
      cyan,
      1.3,
    );
    // Trailing chrome headset wire down back
    stroke(
      ctx,
      [
        [-10, -18 + bob],
        [-9, -10 + bob],
        [-6, -4 + bob],
      ],
      adj(chrome, 0.7),
      1,
    );
  }

  // ---- Angled feral-druid armored pauldrons (env-mapped chrome + fang horns) ----
  poly(
    ctx,
    [
      [-12, -10 + bob],
      [-21, -8 + bob],
      [-19, -1 + bob],
      [-12, -2 + bob],
    ],
    purple,
  );
  poly(
    ctx,
    [
      [12, -10 + bob],
      [21, -8 + bob],
      [19, -1 + bob],
      [12, -2 + bob],
    ],
    purple,
  );
  px(ctx, -20, -8 + bob, 8, 1, purpleLit);
  px(ctx, 12, -8 + bob, 8, 1, purpleLit);
  px(ctx, -19, -2 + bob, 7, 1, cyan); // cyan trim edge
  px(ctx, 12, -2 + bob, 7, 1, cyan);
  // Upward-curving white/cyan feral fang spikes on each pauldron
  poly(
    ctx,
    [
      [-20, -8 + bob],
      [-24, -15 + bob],
      [-16, -9 + bob],
    ],
    cyanLite,
  );
  poly(
    ctx,
    [
      [20, -8 + bob],
      [24, -15 + bob],
      [16, -9 + bob],
    ],
    cyanLite,
  );

  // ---- Arms + Twin Feral-Druid Claw Gauntlets ----
  vbox(ctx, -19, -1 + bob, 7, 9, hoodie);
  vbox(ctx, 12, -1 + bob, 7, 9, hoodie);
  px(ctx, -19, -1 + bob, 1, 9, mix(cyan, hoodie, 0.35));
  px(ctx, 18, -1 + bob, 1, 9, mix(purpleLit, hoodie, 0.35));
  // Env-mapped chrome knuckle gauntlets
  metalBox(ctx, -21, 7 + bob, 8, 5, chrome);
  metalBox(ctx, 13, 7 + bob, 8, 5, chrome);
  px(ctx, -20, 8 + bob, 6, 1, cyan);
  px(ctx, 14, 8 + bob, 6, 1, cyan);

  // Triple curved feral claw blades ("FERAL DRUID FANG BARRAGE!")
  const clawShift = clawPulse ? 1 : 0;
  for (let i = 0; i < 3; i += 1) {
    const oy = i * 2.5;
    // Left claws sweeping down-left
    energyPoly(
      ctx,
      [
        [-21, 8 + oy * 0.6 + bob],
        [-29 - clawShift, 4 + oy * 1.4 + bob],
        [-21, 10 + oy * 0.6 + bob],
      ],
      cyanLite,
      purple,
      4 + bob,
      14 + bob,
      '#0d111b',
    );
    // Right claws sweeping down-right
    energyPoly(
      ctx,
      [
        [21, 8 + oy * 0.6 + bob],
        [29 + clawShift, 4 + oy * 1.4 + bob],
        [21, 10 + oy * 0.6 + bob],
      ],
      cyanLite,
      purple,
      4 + bob,
      14 + bob,
      '#0d111b',
    );
  }
  // Phase-animated "Pyah" energy sparks around claws
  if (clawPulse) {
    px(ctx, -30, 1 + bob, 2, 2, '#f8fafc');
    px(ctx, 28, 12 + bob, 2, 2, purpleLit);
  } else {
    px(ctx, -28, 13 + bob, 2, 2, cyanLite);
    px(ctx, 29, 2 + bob, 2, 2, '#f8fafc');
  }

  // ---- Head: organic skin + messy hair + chrome headset + iconic soda_beanie ----
  const hy = -26 + bob;
  organicBox(ctx, -10, hy + 2, 20, 15, skin);
  // Messy brown hair peeking under beanie on sides
  px(ctx, -11, hy + 4, 2, 6, hair);
  px(ctx, 9, hy + 4, 2, 6, hair);
  px(ctx, -10, hy + 3, 20, 2, hairDeep);

  if (!isBack) {
    // Sleek translucent cyan-tinted gamer glasses (deadpan "actually cooked" look)
    glassBox(ctx, -9, hy + 6, 8, 5, '#0f172a');
    glassBox(ctx, 1, hy + 6, 8, 5, '#0f172a');
    px(ctx, -1, hy + 8, 2, 1, chrome); // bridge
    // Half-lidded tired veteran eyes behind glass
    px(ctx, -7, hy + 8, 4, 2, '#f8fafc');
    px(ctx, 3, hy + 8, 4, 2, '#f8fafc');
    px(ctx, -6, hy + 9, 2, 1, '#0d111b');
    px(ctx, 4, hy + 9, 2, 1, '#0d111b');
    px(ctx, -8, hy + 7, 6, 1, hairDeep); // heavy lid / flat brow L
    px(ctx, 2, hy + 6, 6, 1, hairDeep); // slightly cocked smirk brow R
    // Scruffy beard / goatee + crooked "Pyah!" smirk
    poly(
      ctx,
      [
        [-8, hy + 13],
        [8, hy + 13],
        [6, hy + 17],
        [-6, hy + 17],
      ],
      hairDeep,
      '',
      0,
    );
    px(ctx, -4, hy + 14, 8, 1, '#0d111b'); // mouth line
    px(ctx, 2, hy + 13, 3, 1, '#f8fafc'); // smirk tooth glint
    px(ctx, -1, hy + 16, 2, 1, hair); // chin scruff highlight
  } else {
    // Back of head: messy chestnut hair nape under beanie cuff
    vbox(ctx, -9, hy + 5, 18, 10, hair);
    px(ctx, -7, hy + 11, 14, 2, hairDeep);
    px(ctx, -4, hy + 13, 8, 2, hairDeep);
  }

  // ---- Iconic `soda_beanie` (matching rig.ts: #a855f7 dome + #22d3ee cuff) ----
  poly(
    ctx,
    [
      [-12, hy + 3],
      [-11, hy - 4],
      [-6, hy - 8],
      [6, hy - 8],
      [11, hy - 4],
      [12, hy + 3],
    ],
    purple,
  );
  // Slouch crown tip on top
  poly(
    ctx,
    [
      [-5, hy - 8],
      [2, hy - 11],
      [8, hy - 6],
    ],
    purpleDeep,
  );
  px(ctx, -5, hy - 7, 10, 1, purpleLit); // dome highlight
  // Vertical knit ribs
  px(ctx, -6, hy - 6, 1, 7, purpleDeep);
  px(ctx, 0, hy - 7, 1, 8, purpleDeep);
  px(ctx, 6, hy - 6, 1, 7, purpleDeep);
  // Thick cyan cuffed brim
  vbox(ctx, -12, hy + 1, 24, 4, cyan);
  px(ctx, -11, hy + 2, 22, 1, cyanLite); // brim top sheen
  px(ctx, -12, hy + 4, 24, 1, adj(cyan, 0.7)); // brim under-shade
  // Small white woven brand patch on cuff front-left
  if (!isBack) {
    px(ctx, -9, hy + 2, 4, 2, '#f8fafc');
    px(ctx, -8, hy + 2, 2, 1, purple);
  } else {
    px(ctx, -3, hy + 2, 6, 1, purpleDeep); // cuff back seam
  }

  // ---- Env-mapped chrome streaming headset over beanie ----
  metalBox(ctx, -13, hy + 5, 4, 8, chrome); // left ear cup
  metalBox(ctx, 9, hy + 5, 4, 8, chrome); // right ear cup
  px(ctx, -13, hy + 8, 4, 1, purple); // cup RGB LED L
  px(ctx, 9, hy + 8, 4, 1, cyan); // cup RGB LED R
  if (!isBack) {
    // Thin chrome mic boom arm sweeping toward smirk
    stroke(
      ctx,
      [
        [-11, hy + 11],
        [-5, hy + 15],
      ],
      chrome,
      1.6,
    );
    px(ctx, -6, hy + 14, 3, 2, '#0f172a'); // foam mic pop filter
    px(ctx, -5, hy + 14, 1, 1, purpleLit);
  } else {
    // Back headband arch accent
    px(ctx, -11, hy - 4, 22, 1, chrome);
  }

  // ---- Floating translucent Variety Stream HUD chip (upper-left) ----
  ctx.save();
  ctx.globalAlpha = 0.85;
  glassBox(ctx, -29, -31 + bob, 11, 7, mix(purple, '#0f172a', 0.5));
  px(ctx, -28, -30 + bob, 2, 2, '#ef4444'); // live dot
  px(ctx, -25, -30 + bob, 6, 1, cyanLite); // viewer bar
  px(ctx, -28, -27 + bob, 8, 1, purpleLit); // stream bar
  ctx.restore();
  glow(ctx, -24, -27 + bob, 5, purple, 0.24);
  // Subtle lightning spark opposite side
  ell(ctx, 25, -24 + bob, 1.5, 1.5, cyanLite);
  glow(ctx, 25, -24 + bob, 4, cyan, 0.35);
};

// ---------------------------------------------------------------------------
// VALKYRAE — 100T Crimson Valkyrie (Rebecca-Level Hourglass Overhaul)
//   Normal: Jet-black hair w/ fiery crimson peek-a-boo streaks & flowing high
//           ponytail, winged crimson-gold tiara, translucent glowing wing-blades,
//           100T cropped crimson/black moto corset & pleated skirt, curvy thighs,
//           thigh-high heeled boots, valkyrie blade, fierce amber-ruby eyes!
//   Shiny:  Gilded Valkyrie — ivory/gold armor, champagne-blonde streaks,
//           sapphire eyes & radiant golden-cyan wing-blades!
// ---------------------------------------------------------------------------
function drawValkyrae(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const bob = Math.sin(t * 3.1) * 1.0;
  const flap = Math.sin(t * 4.6) * 2.0;
  const sway = Math.sin(t * 2.4) * 1.5;
  const spark = Math.sin(t * 5.0) * 1.0;
  const sh = pal.shiny;

  const skin = '#f5d2b8';
  const skinShade = '#d9a484';
  const skinHi = '#fff2e6';
  const hair = sh ? '#f6e0b5' : '#13141c';
  const hairMid = sh ? '#d4a359' : '#262938';
  const hairHi = sh ? '#fffbeb' : '#4a526e';
  const streak = sh ? '#38bdf8' : '#e11d48';
  const primary = sh ? '#facc15' : '#e11d48';
  const primaryDeep = sh ? '#b45309' : '#9f1239';
  const dark = sh ? '#1e293b' : '#12121a';
  const darkMid = sh ? '#334155' : '#262533';
  const wingGlow = sh ? '#67e8f9' : '#fb7185';
  const gold = '#fde047';
  const eyeCol = sh ? '#0284c7' : '#be123c';
  const eyeHi = sh ? '#bae6fd' : '#fda4af';

  spGroundShadow(ctx, 21, 5.2, 25, wingGlow);
  spGlowAura(ctx, 0, -6 + bob, 30, wingGlow, 0.18);

  // --- TRANSLUCENT GLOWING VALKYRIE WING-BLADES ---
  for (const side of [-1, 1] as const) {
    spPoly(
      ctx,
      [
        [side * 8, -9 + bob],
        [side * 25, -24 + bob + flap],
        [side * 29, -14 + bob + flap * 0.7],
        [side * 22, -4 + bob + flap * 0.4],
        [side * 10, -2 + bob],
      ],
      sh ? 'rgba(103, 232, 249, 0.28)' : 'rgba(251, 113, 133, 0.30)',
      wingGlow,
      1.3,
    );
    spLine(ctx, side * 9, -9 + bob, side * 25, -24 + bob + flap, gold, 1.8);
    spLine(ctx, side * 11, -5 + bob, side * 27, -14 + bob + flap * 0.7, '#f8fafc', 1.1);
    spPx(ctx, side * 21 - (side < 0 ? 1 : 0), -15 + bob + flap * 0.7, 2, 3, '#ffffff');
  }

  // --- GLEAMING CRIMSON-CHROME VALKYRIE BLADE (behind right shoulder) ---
  spLine(ctx, -19, 16, 20, -28 + bob * 0.6, '#1e293b', 3.4);
  spLine(ctx, -18, 15, 20, -28 + bob * 0.6, '#cbd5e1', 1.6);
  spPoly(ctx, [[15, -24 + bob * 0.6], [24, -34 + bob * 0.6], [22, -23 + bob * 0.6]], primary);
  spPx(ctx, 20, -30 + bob * 0.6, 2, 3, '#ffffff');

  // --- FLOWING HIGH JET-BLACK PONYTAIL W/ CRIMSON PEEK-A-BOO STREAKS ---
  spPoly(
    ctx,
    [
      [-5, -25 + bob],
      [6, -25 + bob],
      [14 + sway * 0.6, -15 + bob],
      [17 + sway, 1 + bob],
      [12 + sway * 0.9, 6 + bob],
      [8 + sway * 0.4, -8 + bob],
    ],
    hair,
  );
  spPoly(ctx, [[7, -20 + bob], [13 + sway * 0.6, -12 + bob], [14 + sway * 0.9, 2 + bob], [11 + sway * 0.5, -4 + bob]], streak, null);
  spPx(ctx, 9 + sway * 0.4, -18 + bob, 2, 5, hairHi);

  // --- CURVY SCULPTED THIGHS & THIGH-HIGH HEEL BOOTS (flush y = 25) ---
  spPoly(ctx, [[-10, 8 + bob * 0.4], [-2, 8 + bob * 0.4], [-3, 15], [-11, 15]], skin);
  spPx(ctx, -9, 10 + bob * 0.3, 2, 4, skinHi);
  spPx(ctx, -4, 10 + bob * 0.3, 1, 4, skinShade);
  spPoly(ctx, [[2, 8 + bob * 0.4], [10, 8 + bob * 0.4], [11, 15], [3, 15]], skin);
  spPx(ctx, 7, 10 + bob * 0.3, 2, 4, skinHi);
  spPx(ctx, 3, 10 + bob * 0.3, 1, 4, skinShade);

  // Glossy black thigh-high boots w/ gold knee caps & crimson soles
  spPoly(ctx, [[-11, 14], [-3, 14], [-4, 22], [-11, 22]], dark);
  spPx(ctx, -11, 14, 8, 2, primary);
  spPx(ctx, -8, 16, 2, 2, gold);
  spPx(ctx, -10, 17, 2, 4, darkMid);
  spPoly(ctx, [[3, 14], [11, 14], [11, 22], [4, 22]], dark);
  spPx(ctx, 3, 14, 8, 2, primary);
  spPx(ctx, 6, 16, 2, 2, gold);
  spPx(ctx, 8, 17, 2, 4, darkMid);

  spVbox(ctx, -12, 21, 7, 4, dark);
  spPx(ctx, -12, 24, 7, 1, primary);
  spVbox(ctx, 5, 21, 7, 4, dark);
  spPx(ctx, 5, 24, 7, 1, primary);

  // --- WIDE HIPS & PLEATED 100T CRIMSON-BLACK SKIRT + SASH BELT ---
  spPoly(
    ctx,
    [
      [-7, 1 + bob * 0.7],
      [7, 1 + bob * 0.7],
      [13, 10 + bob * 0.4],
      [6, 11 + bob * 0.4],
      [0, 10 + bob * 0.4],
      [-6, 11 + bob * 0.4],
      [-13, 10 + bob * 0.4],
    ],
    dark,
  );
  spLine(ctx, -12, 9 + bob * 0.4, 12, 9 + bob * 0.4, primary, 1.4);
  spLine(ctx, -5, 2 + bob * 0.7, -8, 10 + bob * 0.4, darkMid, 1.1);
  spLine(ctx, 5, 2 + bob * 0.7, 8, 10 + bob * 0.4, darkMid, 1.1);
  spPx(ctx, -7, 1 + bob * 0.7, 14, 2, primaryDeep);
  spVbox(ctx, -2, 0 + bob * 0.7, 4, 3, gold);
  spPx(ctx, -1, 1 + bob * 0.7, 2, 1, '#fff');

  // --- NARROW WAIST & BOMBASTIC 100T CROPPED VALKYRIE CORSET + MOTO JACKET ---
  spPoly(ctx, [[-5, -2 + bob], [5, -2 + bob], [6, 1 + bob * 0.7], [-6, 1 + bob * 0.7]], skin);
  spPx(ctx, -1, -1 + bob, 2, 1, skinShade);

  spPoly(
    ctx,
    [
      [-8, -10 + bob],
      [8, -10 + bob],
      [10, -5 + bob],
      [6, -1 + bob],
      [-6, -1 + bob],
      [-10, -5 + bob],
    ],
    primary,
  );
  if (!isBack) {
    // Eye-catching sculpted hourglass bust in crimson/black valkyrie bustier
    spEllipse(ctx, -4.2, -5.5 + bob, 4.9, 4.1, primary, '#0d111b', 0.95);
    spEllipse(ctx, 4.2, -5.5 + bob, 4.9, 4.1, primary, '#0d111b', 0.95);
    spPx(ctx, -7, -2 + bob, 6, 1, primaryDeep);
    spPx(ctx, 1, -2 + bob, 6, 1, primaryDeep);
    spPx(ctx, -6, -8 + bob, 4, 1, '#ffffff');
    spPx(ctx, 2, -8 + bob, 4, 1, '#ffffff');
    // Sleek black tactical collar & radiant heart-ruby chest gem
    spPoly(ctx, [[-4, -10 + bob], [4, -10 + bob], [0, -6 + bob]], skin, '#0d111b', 0.7);
    spFourPointStar(ctx, 0, -4.5 + bob, 2.2, gold);
    // Open cropped black 100T moto shoulders & crisp white stripe accent
    spPoly(ctx, [[-12, -11 + bob], [-6, -10 + bob], [-6, -1 + bob], [-11, -2 + bob]], dark);
    spPoly(ctx, [[12, -11 + bob], [6, -10 + bob], [6, -1 + bob], [11, -2 + bob]], dark);
    spPx(ctx, -11, -8 + bob, 4, 1, '#ffffff');
    spPx(ctx, 7, -8 + bob, 4, 1, '#ffffff');
    // Choker w/ gold pendant
    spPx(ctx, -4, -11 + bob, 8, 1.5, dark);
    spPx(ctx, -1, -10 + bob, 2, 1, gold);
  } else {
    spPoly(ctx, [[-12, -11 + bob], [12, -11 + bob], [9, -1 + bob], [-9, -1 + bob]], dark);
    spPx(ctx, -8, -8 + bob, 16, 1, '#ffffff');
    spFourPointStar(ctx, 0, -5 + bob, 3.2, gold);
  }

  // Sculpted dynamic arms & chrome-trimmed gauntlets
  spPoly(ctx, [[-11, -10 + bob], [-16, -5 + bob], [-16, 2 + bob], [-11, 2 + bob], [-10, -4 + bob]], dark);
  spPx(ctx, -15, -1 + bob, 4, 2, primary);
  spPx(ctx, -12, 2 + bob, 3, 2, skin); // confident hand on hip
  spPoly(ctx, [[11, -10 + bob], [17, -6 + bob], [17, 1 + bob], [12, 1 + bob], [10, -4 + bob]], dark);
  spPx(ctx, 13, -3 + bob, 4, 2, primary);
  spPx(ctx, 13, 1 + bob, 3, 2, skin);

  // --- SCULPTED ANIME HEAD ---
  spEllipse(ctx, 0, -18.5 + bob, 8.0, 7.6, skin);

  // Sleek jet-black layered bangs w/ crimson peek-a-boo cheek streaks!
  spPoly(
    ctx,
    [
      [-10, -21 + bob],
      [-8, -26 + bob],
      [0, -28 + bob],
      [8, -26 + bob],
      [10, -21 + bob],
      [11, -11 + bob],
      [8, -11 + bob],
      [7, -20 + bob],
      [3, -19 + bob],
      [0, -22 + bob],
      [-3, -19 + bob],
      [-7, -20 + bob],
      [-8, -11 + bob],
      [-11, -11 + bob],
    ],
    hair,
  );
  spPx(ctx, -6, -25 + bob, 12, 2, hairHi);
  spPx(ctx, -10, -15 + bob, 2, 4, streak); // iconic crimson streak!
  spPx(ctx, 8, -15 + bob, 2, 4, streak);

  // Iconic winged crimson-and-gold Valkyrie tiara/circlet!
  spPoly(ctx, [[-8, -23 + bob], [0, -25 + bob], [8, -23 + bob], [6, -22 + bob], [0, -23 + bob], [-6, -22 + bob]], gold);
  spPoly(ctx, [[-8, -23 + bob], [-13, -29 + bob], [-7, -25 + bob]], primary);
  spPoly(ctx, [[8, -23 + bob], [13, -29 + bob], [7, -25 + bob]], primary);
  spPx(ctx, -1, -26 + bob, 2, 2, wingGlow);

  if (isBack) {
    spPoly(
      ctx,
      [
        [-9, -23 + bob],
        [9, -23 + bob],
        [11, -9 + bob],
        [6, -7 + bob],
        [-6, -7 + bob],
        [-11, -9 + bob],
      ],
      hair,
    );
    spPx(ctx, -6, -20 + bob, 12, 2, hairHi);
    spPx(ctx, -5, -11 + bob, 10, 2, streak);
  } else {
    // Fierce winged dark liner + warm ruby-amber glowing anime eyes!
    spLine(ctx, -7, -19 + bob, -2, -18.3 + bob, '#09090b', 1.9);
    spLine(ctx, 2, -18.3 + bob, 7, -19 + bob, '#09090b', 1.9);
    spPx(ctx, -5.5, -18 + bob, 3.6, 3.2, eyeCol);
    spPx(ctx, 1.9, -18 + bob, 3.6, 3.2, eyeCol);
    spPx(ctx, -4, -17.5 + bob, 1.2, 2, '#09090b');
    spPx(ctx, 3, -17.5 + bob, 1.2, 2, '#09090b');
    spPx(ctx, -5.2, -17.8 + bob, 1.3, 1.2, eyeHi);
    spPx(ctx, 2.2, -17.8 + bob, 1.3, 1.2, eyeHi);
    spPx(ctx, -6.5, -14.2 + bob, 2.4, 1.2, 'rgba(251, 113, 133, 0.5)');
    spPx(ctx, 4.1, -14.2 + bob, 2.4, 1.2, 'rgba(251, 113, 133, 0.5)');
    // Confident commanding smirk
    spLine(ctx, -2.5, -13 + bob, 2.5, -13.6 + bob, '#9f1239', 1.1);
  }

  spFourPointStar(ctx, -21, -21 + spark * 0.5, 2.4, gold);
  spFourPointStar(ctx, 23, -19 - spark * 0.5, 2.5, wingGlow);
}

// ---- drawXElixir ----
function drawXElixir(ctx: CanvasRenderingContext2D, pal: ExtraSpritePalette, isBack: boolean, t: number): void {
  const breathe = Math.sin(t * 3.2) * 1.1;
  const glass = pal.shiny ? '#fde047' : '#c084fc';
  const liquid = pal.shiny ? '#fb923c' : '#a855f7';
  const liquidHot = pal.shiny ? '#fef08a' : '#f0abfc';
  const cork = '#92400e';

  groundShadow(ctx, 20, 6, 26, liquidHot);
  glow(ctx, 0, -2 + breathe, 32, liquid, 0.26);

  // ---- Stubby glass legs (decanter feet) ----
  glassBox(ctx, -11, 14, 9, 11, glass);
  glassBox(ctx, 2, 14, 9, 11, glass);
  // Liquid pooled inside feet
  px(ctx, -10, 19, 7, 5, liquid);
  px(ctx, 3, 19, 7, 5, liquid);
  px(ctx, -10, 19, 7, 1, liquidHot);
  px(ctx, 3, 19, 7, 1, liquidHot);

  // ---- Round flask torso: glass shell + emissive liquid volume ----
  const bodyPts: [number, number][] = [
    [-15, -6 + breathe],
    [-17, 4 + breathe],
    [-13, 15],
    [13, 15],
    [17, 4 + breathe],
    [15, -6 + breathe],
  ];
  // Liquid fill first (behind glass walls)
  energyPoly(ctx, bodyPts, liquidHot, adj(liquid, 0.7), -8, 16, '', mix(liquidHot, '#ffffff', 0.3));
  // Rising bubble pixels (phase-animated with t, frozen at 0.13)
  const b1 = ((t * 5) % 1) * 18;
  px(ctx, -6, 10 - b1, 2, 2, liquidHot);
  px(ctx, 4, 12 - ((b1 + 7) % 18), 2, 2, mix(liquidHot, '#ffffff', 0.5));
  px(ctx, 9, 6 - ((b1 + 3) % 14), 1, 1, '#f0f9ff');
  px(ctx, -10, 4 - ((b1 + 11) % 12), 1, 1, liquidHot);

  // ---- Tapered armored chest plates framing the X (armor over glass) ----
  const plate = mix(glass, '#0d111b', 0.45);
  const plateLit = mix(glass, '#ffffff', 0.3);
  // Left tapered pauldron plate
  poly(
    ctx,
    [
      [-15, -6 + breathe],
      [-9, -7 + breathe],
      [-7, 12],
      [-13, 13],
      [-16, 2 + breathe],
    ],
    plate,
  );
  px(ctx, -14, -5 + breathe, 5, 1, plateLit); // top bevel L
  px(ctx, -13, 12, 5, 1, adj(plate, 0.6)); // bottom shade L
  // Right tapered pauldron plate
  poly(
    ctx,
    [
      [15, -6 + breathe],
      [9, -7 + breathe],
      [7, 12],
      [13, 13],
      [16, 2 + breathe],
    ],
    plate,
  );
  px(ctx, 9, -5 + breathe, 5, 1, plateLit); // top bevel R
  px(ctx, 8, 12, 5, 1, adj(plate, 0.6)); // bottom shade R
  // Hexagonal beveled frame around the X emblem
  const hexPts: [number, number][] = [
    [0, -5 + breathe],
    [9, 0 + breathe],
    [9, 7],
    [0, 12],
    [-9, 7],
    [-9, 0 + breathe],
  ];
  poly(ctx, hexPts, adj(plate, 0.7));
  poly(ctx, hexPts, 'rgba(0,0,0,0)', plateLit, 1.4); // beveled bright frame edge
  px(ctx, -8, 1 + breathe, 1, 5, plateLit); // inner left bevel tick
  px(ctx, 7, 1 + breathe, 1, 5, adj(plate, 0.55)); // inner right shade tick

  // X emblem (namesake) glowing inside the hex frame
  poly(ctx, [[-5, -2 + breathe], [-2, -2 + breathe], [5, 8 + breathe], [2, 8 + breathe]], '#fdf4ff');
  poly(ctx, [[5, -2 + breathe], [2, -2 + breathe], [-5, 8 + breathe], [-2, 8 + breathe]], '#fdf4ff');
  glow(ctx, 0, 3 + breathe, 8, liquidHot, 0.3);

  // Glass shell over everything
  poly(ctx, bodyPts, 'rgba(0,0,0,0)', glass, 2.2);
  glassBox(ctx, -14, -5 + breathe, 4, 14, glass); // left wall light band
  px(ctx, 11, -3 + breathe, 2, 10, mix(glass, '#ffffff', 0.6)); // right rim light

  // ---- Glass arms with cork-gloved fists ----
  glassBox(ctx, -22, -2 + breathe, 7, 10, glass);
  glassBox(ctx, 15, -2 + breathe, 7, 10, glass);
  vbox(ctx, -23, 7 + breathe, 8, 7, cork);
  vbox(ctx, 15, 7 + breathe, 8, 7, cork);
  px(ctx, -22, 8 + breathe, 6, 1, adj(cork, 1.4));
  px(ctx, 16, 8 + breathe, 6, 1, adj(cork, 1.4));

  // ---- Neck ring + cork stopper head with vertical detail ----
  vbox(ctx, -6, -12 + breathe, 12, 5, adj(glass, 0.8));
  px(ctx, -6, -12 + breathe, 12, 1, mix(glass, '#ffffff', 0.4)); // neck ring top bevel
  px(ctx, -6, -8 + breathe, 12, 1, adj(glass, 0.55)); // neck ring under-shade
  // Stacked collar rings above the cork (vertical crown structure)
  vbox(ctx, -7, -14 + breathe, 14, 2, adj(cork, 0.8));
  vbox(ctx, -6, -16 + breathe, 12, 2, cork);
  px(ctx, -6, -16 + breathe, 12, 1, adj(cork, 1.3)); // collar ring light
  vbox(ctx, -5, -24 + breathe, 10, 8, cork); // cork head (taller now)
  // Vertical engraved band down the cork front
  px(ctx, -1, -23 + breathe, 2, 6, adj(cork, 0.7));
  px(ctx, -1, -23 + breathe, 1, 6, adj(cork, 1.25));
  // Cork top light + wax drip rim
  px(ctx, -4, -24 + breathe, 8, 1, adj(cork, 1.4));
  px(ctx, -5, -24 + breathe, 2, 3, mix(liquid, '#ffffff', 0.25)); // wax drip L
  px(ctx, 3, -24 + breathe, 2, 2, mix(liquid, '#ffffff', 0.25)); // wax drip R
  px(ctx, -3, -17 + breathe, 6, 1, adj(cork, 0.7)); // cork grain
  // Eyes glowing THROUGH the cork stopper
  if (!isBack) {
    px(ctx, -3, -20 + breathe, 2, 3, liquidHot);
    px(ctx, 1, -20 + breathe, 2, 3, liquidHot);
    px(ctx, -3, -20 + breathe, 1, 1, '#ffffff');
    px(ctx, 1, -20 + breathe, 1, 1, '#ffffff');
    px(ctx, -2, -16 + breathe, 4, 1, '#0d111b'); // tiny determined mouth
  } else {
    px(ctx, -3, -20 + breathe, 6, 5, adj(cork, 0.75));
  }

  // ---- Horned side decanters (BLAZE horned silhouette) ----
  poly(
    ctx,
    [
      [-15, -6 + breathe],
      [-24, -14 + breathe],
      [-26, -4 + breathe],
      [-18, 0 + breathe],
    ],
    glass,
  );
  poly(
    ctx,
    [
      [15, -6 + breathe],
      [24, -14 + breathe],
      [26, -4 + breathe],
      [18, 0 + breathe],
    ],
    glass,
  );
  // ---- Horn-tip ENERGY/CRYSTAL HOUSINGS (beveled exhaust vents) ----
  // Left housing: dark metal socket clamping the horn, emissive crystal core
  poly(
    ctx,
    [
      [-22, -10 + breathe],
      [-25, -13 + breathe],
      [-27, -9 + breathe],
      [-24, -6 + breathe],
    ],
    '#312e81',
  );
  px(ctx, -25, -12 + breathe, 3, 1, '#818cf8'); // housing top rim light L
  px(ctx, -24, -7 + breathe, 3, 1, '#1e1b4b'); // housing under-shade L
  px(ctx, -26, -11 + breathe, 2, 2, liquidHot); // crystal core L
  px(ctx, -26, -11 + breathe, 1, 1, '#ffffff');
  // Right housing (mirrored)
  poly(
    ctx,
    [
      [22, -10 + breathe],
      [25, -13 + breathe],
      [27, -9 + breathe],
      [24, -6 + breathe],
    ],
    '#312e81',
  );
  px(ctx, 22, -12 + breathe, 3, 1, '#818cf8'); // housing top rim light R
  px(ctx, 21, -7 + breathe, 3, 1, '#1e1b4b'); // housing under-shade R
  px(ctx, 24, -11 + breathe, 2, 2, liquidHot); // crystal core R
  px(ctx, 25, -11 + breathe, 1, 1, '#ffffff');
  // Vent exhaust glow from the housing cores (phase-animated)
  const ventPulse = Math.sin(t * 9) > -0.3;
  glow(ctx, -25, -10 + breathe, 5, liquidHot, ventPulse ? 0.45 : 0.25);
  glow(ctx, 25, -10 + breathe, 5, liquidHot, ventPulse ? 0.45 : 0.25);
  // Heat shimmer pixels venting outward
  px(ctx, -28, -12 + breathe, 1, 2, mix(liquidHot, '#ffffff', 0.4));
  px(ctx, 27, -12 + breathe, 1, 2, mix(liquidHot, '#ffffff', 0.4));

  // ---- Cork cap plume vapor (phase animated) ----
  const puff = Math.sin(t * 6) > 0;
  if (puff) {
    px(ctx, 0, -27 + breathe, 2, 2, mix(liquidHot, '#ffffff', 0.4));
    px(ctx, 2, -30 + breathe, 2, 2, 'rgba(240,171,252,0.6)');
  } else {
    px(ctx, -2, -29 + breathe, 2, 2, 'rgba(240,171,252,0.6)');
  }
};

export const BESPOKE_SPRITES_BATCH8: Record<string, BespokeSpriteDrawer> = {
  buddha: drawBuddha,
  dunkey: drawDunkey,
  jynxzi: drawJynxzi,
  lirik: drawLirik,
  mr_checkbook: drawMrCheckbook,
  northernlion: drawNorthernlion,
  sheila_broflovski_boss: drawSheila,
  shroud: drawShroud,
  sodapoppin: drawSodapoppin,
  valkyrae: drawValkyrae,
  x_elixir: drawXElixir,
};
