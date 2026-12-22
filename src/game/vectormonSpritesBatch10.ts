/**
 * Bespoke 1:1 Vectormon Pixel Sprites — Expansion Pack IX (Batch 10: +4 OVA Creator Girls + Ironmouse Upgrade)
 * Completes bespoke 12 / 12 coverage across all OVA Special Lookbook creators (194 -> 198 / 324 total):
 *   - Pokimane (Cozy Crown Sovereign — wavy chestnut hair, lilac halo, star hairpin, cozy knit & skirt)
 *   - Emiru (Starforged Cosplay Empress — hime bangs, giant pink bow, curvy corset cosplay, star-puff buddy)
 *   - Fuslie (Guitar Riff Showstopper — layered dark hair, coral stage jacket, slung electric guitar, music notes)
 *   - Dokibird (Golden Trophy Dragoon — gold-to-violet hair, shades, purple vest, trophy cup & dragoon bird)
 *   - Ironmouse (Upgraded Pink Demoness of High Notes — scalloped bat wings, curved horns, curvy plum/pink corset,
 *     bell choker, drill twin-tails, floating mic/notes, spade tail)
 *
 * Every sprite honors the 68x66 bounding box, bottom-center (0, 26) anchor, distinct back view,
 * shiny palette variant, crisp #0d111b ink outline, and 1x silhouette readability.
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
  if (ih >= 3) {
    ctx.fillStyle = adj(base, 1.18, 12);
    ctx.fillRect(ix, iy, iw, 1);
    ctx.fillStyle = adj(base, 0.72);
    ctx.fillRect(ix, iy + ih - 1, iw, 1);
  }
  if (iw >= 4) {
    ctx.fillStyle = adj(base, 1.1, 6);
    ctx.fillRect(ix, iy, 1, ih - 1);
    ctx.fillStyle = adj(base, 0.78);
    ctx.fillRect(ix + iw - 1, iy + 1, 1, ih - 1);
  }
}

function poly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string,
  outline: string | null = '#0d111b',
  lineWidth = 1.2,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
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

function ellipse(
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

function line(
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

function groundShadow(ctx: CanvasRenderingContext2D, rx: number, ry: number, y: number, glow: string): void {
  ctx.save();
  ctx.globalAlpha = 0.42;
  ellipse(ctx, 0, y, rx, ry, '#05070d', null);
  ctx.globalAlpha = 0.16;
  ellipse(ctx, 0, y, rx * 1.16, ry * 1.25, glow, null);
  ctx.restore();
}

function glowAura(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, alpha: number): void {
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

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  const i = r * 0.32;
  poly(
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

// ---------------------------------------------------------------------------
// 1. POKIMANE — Cozy Crown Sovereign (Normal: Sweater & Leggings / Shiny: Lilac Bikini)
// ---------------------------------------------------------------------------
function drawPokimane(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 2.8) * 0.9;
  const sway = Math.sin(t * 2.0) * 1.3;
  const hairTip = Math.sin(t * 2.6 + 0.8) * 1.4;
  const sh = pal.shiny;

  // Palette — Normal: warm chestnut + cream/lilac sweater + charcoal-plum leggings
  //           Shiny: sun-kissed espresso-caramel + pastel lilac/pearl halter bikini
  const skin = sh ? '#f5cfb2' : '#f8d8c2';
  const skinMid = sh ? '#e5b391' : '#eab99d';
  const skinShade = sh ? '#cb906c' : '#d29778';
  const skinHi = sh ? '#ffead8' : '#fff0e4';

  const hair = sh ? '#5f3a26' : '#4a2b1d';
  const hairDark = sh ? '#341d12' : '#26140d';
  const hairMid = sh ? '#855336' : '#6c422c';
  const hairHi = sh ? '#c9976f' : '#a87454';

  const lilac = sh ? '#d8b4fe' : '#c084fc';
  const lilacDeep = sh ? '#6b21a8' : '#6d28d9';
  const lilacHi = sh ? '#f5ecff' : '#ede0ff';

  const cream = '#fbf5ee';
  const creamShade = '#e2d3c5';
  const legging = '#2c243a';
  const leggingDark = '#1a1426';
  const leggingHi = '#554670';

  const gold = '#fde047';
  const goldDeep = '#a16207';
  const pearl = '#fffaf5';
  const ink = '#0d111b';
  const eyeTop = sh ? '#451a03' : '#2e1508';
  const eyeMid = sh ? '#b45309' : '#7c431f';
  const eyeLow = sh ? '#fbbf24' : '#c27a3a';
  const blush = sh ? '#fb7185' : '#f9a8d4';
  const matcha = sh ? '#fb7185' : '#65a30d';
  const matchaHi = sh ? '#fecdd3' : '#bef264';

  // Ground contact shadow + soft halo aura
  groundShadow(ctx, 18.5, 4.8, 25.2, lilac);
  glowAura(ctx, 0, -2 + bob, sh ? 29 : 26, sh ? '#fde68a' : lilac, sh ? 0.2 : 0.16);

  // Floating tilted golden Cozy Halo hovering above her crown
  const haloY = -31.5 + bob * 0.65;
  ctx.save();
  ctx.translate(0, haloY);
  ctx.rotate(-0.07);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.2, 3.0, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.2, 3.0, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fff9c4';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(0, -0.4, 10.6, 2.1, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  drawFourPointStar(ctx, -11.5, -0.6, 2.6, lilac);
  drawFourPointStar(ctx, 11.8, -1.2, 2.1, '#ffffff');
  ctx.restore();

  // Flowing back wavy chestnut hair cascade (fuller, layered curls)
  poly(
    ctx,
    [
      [-11, -24 + bob],
      [11, -24 + bob],
      [16.5 + sway * 0.4, -10 + bob],
      [18 + sway * 0.7, 2 + bob],
      [15.5 + sway + hairTip * 0.4, 13 + bob],
      [10.5 + sway * 0.8, 10 + bob],
      [6.5 + sway * 0.5, 16 + bob],
      [0, 12 + bob],
      [-6.5 + sway * 0.5, 16.5 + bob],
      [-11 + sway * 0.8, 11 + bob],
      [-16 + sway - hairTip * 0.3, 13.5 + bob],
      [-18 + sway * 0.6, 2 + bob],
      [-16 + sway * 0.3, -10 + bob],
    ],
    hairDark,
    ink,
    1.15,
  );
  poly(
    ctx,
    [
      [-9.5, -22 + bob],
      [9.5, -22 + bob],
      [14.2 + sway * 0.35, -9 + bob],
      [14.8 + sway * 0.65, 2 + bob],
      [11.5 + sway * 0.8, 10 + bob],
      [6.5 + sway * 0.5, 12.5 + bob],
      [0, 9.5 + bob],
      [-6.5 + sway * 0.5, 13 + bob],
      [-11.5 + sway * 0.8, 10 + bob],
      [-14.8 + sway * 0.6, 2 + bob],
      [-13.8 + sway * 0.35, -9 + bob],
    ],
    hair,
    null,
  );
  // Subtle lower hair highlight curls
  line(ctx, -12 + sway * 0.5, -3 + bob, -13 + sway * 0.8, 7 + bob, hairMid, 1.3);
  line(ctx, 12 + sway * 0.5, -3 + bob, 13 + sway * 0.8, 7 + bob, hairMid, 1.3);

  // Back-most left arm silhouette (relaxed hand resting near hip)
  if (!sh) {
    // Cozy slouched cream sweater sleeve tucked slightly behind left hip
    poly(
      ctx,
      [
        [-9.5, -7.2 + bob],
        [-15.2, -3.0 + bob],
        [-16.4, 3.2 + bob],
        [-12.2, 6.2 + bob],
        [-9.2, 2.2 + bob],
      ],
      cream,
      ink,
      1.1,
    );
    poly(
      ctx,
      [
        [-14.8, -1.8 + bob],
        [-15.8, 3.0 + bob],
        [-12.6, 5.4 + bob],
        [-11.4, 1.8 + bob],
      ],
      creamShade,
      null,
    );
    // Cute ribbed lilac cuff
    poly(
      ctx,
      [
        [-13.5, 4.0 + bob],
        [-11.0, 5.0 + bob],
        [-10.2, 3.2 + bob],
        [-12.6, 2.2 + bob],
      ],
      lilac,
      ink,
      0.85,
    );
    ellipse(ctx, -10.8, 5.8 + bob, 2.1, 1.8, skin, ink, 0.9);
  } else {
    // Sculpted bare left arm curving to hip
    poly(
      ctx,
      [
        [-9.2, -7.2 + bob],
        [-14.2, -1.8 + bob],
        [-14.8, 3.5 + bob],
        [-10.6, 6.2 + bob],
        [-9.0, 4.2 + bob],
        [-11.6, 2.2 + bob],
        [-11.2, -1.5 + bob],
        [-7.6, -5.0 + bob],
      ],
      skinMid,
      ink,
      1.05,
    );
    line(ctx, -12.6, -1.2 + bob, -13.2, 2.8 + bob, skinHi, 0.8);
    ellipse(ctx, -9.8, 5.6 + bob, 2.0, 1.7, skin, ink, 0.9);
    // Gold wrist bangle
    line(ctx, -11.4, 4.0 + bob, -9.3, 4.8 + bob, gold, 1.0);
  }

  // Sculpted hourglass legs (Normal: sleek dark leggings / Shiny: bare tanned legs)
  const legFillL = sh ? skinMid : leggingDark;
  const legFillR = sh ? skin : legging;
  // Left leg (weight-shifted contrapposto)
  poly(
    ctx,
    [
      [-1.2, 6.5 + bob * 0.4],
      [-8.6, 5.8 + bob * 0.4],
      [-10.5, 11.2 + bob * 0.2],
      [-9.2, 16.5],
      [-8.2, 22.8],
      [-4.2, 22.8],
      [-3.4, 16.6],
      [-1.6, 11.0 + bob * 0.2],
    ],
    legFillL,
    ink,
    1.1,
  );
  // Right leg (slightly stepped out, foreground lit)
  poly(
    ctx,
    [
      [0.4, 6.6 + bob * 0.4],
      [8.8, 5.8 + bob * 0.4],
      [10.8, 11.4 + bob * 0.2],
      [9.4, 16.6],
      [8.6, 22.8],
      [4.5, 22.8],
      [3.6, 16.6],
      [1.8, 11.2 + bob * 0.2],
    ],
    legFillR,
    ink,
    1.1,
  );

  // Thigh highlight & contour depth
  if (!sh) {
    // Sleek satin-sheen legging highlights
    poly(
      ctx,
      [
        [-7.6, 8.2 + bob * 0.3],
        [-5.2, 8.4 + bob * 0.3],
        [-5.6, 14.6],
        [-7.4, 14.2],
      ],
      leggingHi,
      null,
    );
    poly(
      ctx,
      [
        [4.0, 8.2 + bob * 0.3],
        [7.6, 8.4 + bob * 0.3],
        [7.0, 14.8],
        [4.4, 14.4],
      ],
      leggingHi,
      null,
    );
    // Subtle outer calf gloss
    line(ctx, 7.6, 16.2, 7.2, 20.6, '#433859', 1.1);
    line(ctx, -7.8, 16.2, -7.0, 20.4, '#362d47', 0.9);
    // Cute ribbed cream ankle cuff socks peeking out
    px(ctx, -8.3, 20.2, 4.1, 2.2, creamShade);
    px(ctx, 4.5, 20.2, 4.1, 2.2, cream);
    px(ctx, -8.3, 20.0, 4.1, 0.9, lilac);
    px(ctx, 4.5, 20.0, 4.1, 0.9, lilac);
  } else {
    // Soft sun-kissed skin thigh highlights & knee ticks
    poly(
      ctx,
      [
        [-7.4, 8.5 + bob * 0.3],
        [-5.0, 8.8 + bob * 0.3],
        [-5.4, 13.8],
        [-7.2, 13.5],
      ],
      skin,
      null,
    );
    poly(
      ctx,
      [
        [4.2, 8.4 + bob * 0.3],
        [7.4, 8.6 + bob * 0.3],
        [6.8, 14.0],
        [4.5, 13.6],
      ],
      skinHi,
      null,
    );
    line(ctx, -7.6, 15.6, -5.8, 15.9, skinShade, 0.7);
    line(ctx, 5.2, 15.6, 7.2, 15.9, skinShade, 0.7);
    // Gold thigh chain / charm strap on right thigh (front) or left (back)
    const txL = isBack ? -9.8 : 2.3;
    const txR = isBack ? -2.2 : 10.2;
    line(ctx, txL, 10.4 + bob * 0.25, txR, 11.4 + bob * 0.25, goldDeep, 1.4);
    line(ctx, txL, 10.4 + bob * 0.25, txR, 11.4 + bob * 0.25, gold, 0.8);
    drawFourPointStar(ctx, (txL + txR) * 0.5, 11.5 + bob * 0.25, 1.6, lilacHi);
  }

  // Footwear — Normal: chunky cream & lilac sneakers / Shiny: pearl-gold beach sandals
  if (!sh) {
    // Left sneaker
    poly(
      ctx,
      [
        [-9.2, 22.0],
        [-3.8, 22.0],
        [-3.6, 25.0],
        [-9.6, 25.0],
      ],
      cream,
      ink,
      1.05,
    );
    px(ctx, -9.4, 23.8, 5.7, 1.2, lilacDeep);
    px(ctx, -9.0, 22.5, 3.6, 0.9, '#ffffff');
    // Right sneaker
    poly(
      ctx,
      [
        [3.8, 22.0],
        [9.4, 22.0],
        [9.8, 25.0],
        [3.6, 25.0],
      ],
      cream,
      ink,
      1.05,
    );
    px(ctx, 3.7, 23.8, 5.9, 1.2, lilacDeep);
    px(ctx, 4.4, 22.5, 4.0, 0.9, '#ffffff');
    px(ctx, 5.2, 22.8, 2.2, 0.8, lilac);
  } else {
    // Bare feet in strappy pearl-and-gold sandals flush at y=25
    poly(ctx, [[-8.6, 22.8], [-4.0, 22.8], [-3.6, 25.0], [-9.2, 25.0]], skinMid, ink, 0.95);
    poly(ctx, [[4.2, 22.8], [8.8, 22.8], [9.4, 25.0], [3.8, 25.0]], skin, ink, 0.95);
    // Sole plates
    px(ctx, -9.2, 24.4, 5.6, 1.0, '#78350f');
    px(ctx, 3.8, 24.4, 5.6, 1.0, '#78350f');
    // Crossed pearl/gold straps
    line(ctx, -8.6, 23.4, -4.1, 23.9, pearl, 1.1);
    line(ctx, 4.3, 23.9, 8.8, 23.3, pearl, 1.1);
    px(ctx, -6.7, 23.2, 1.2, 1.0, gold);
    px(ctx, 6.0, 23.1, 1.2, 1.0, gold);
  }

  // Hourglass Hips, Waist & Midriff
  if (!sh) {
    // High-waisted sculpted legging hip yoke
    poly(
      ctx,
      [
        [-6.6, 1.2 + bob * 0.7],
        [6.6, 1.2 + bob * 0.7],
        [9.8, 6.2 + bob * 0.4],
        [8.6, 8.4 + bob * 0.4],
        [0, 9.2 + bob * 0.4],
        [-8.6, 8.4 + bob * 0.4],
        [-9.8, 6.2 + bob * 0.4],
      ],
      legging,
      ink,
      1.1,
    );
    // Sculpted waist band sheen
    px(ctx, -6.2, 1.5 + bob * 0.7, 12.4, 1.2, leggingHi);
    px(ctx, -6.0, 2.7 + bob * 0.7, 12.0, 0.8, leggingDark);
    if (isBack) {
      // Back contouring seam highlights
      line(ctx, 0, 2.8 + bob * 0.7, 0, 8.6 + bob * 0.4, leggingDark, 1.0);
      ellipse(ctx, -4.2, 6.0 + bob * 0.5, 2.6, 1.8, leggingHi, null);
      ellipse(ctx, 4.2, 6.0 + bob * 0.5, 2.6, 1.8, leggingHi, null);
    } else {
      // Subtle front hip curve seam
      line(ctx, -4.5, 4.0 + bob * 0.5, -1.0, 7.6 + bob * 0.4, leggingDark, 0.8);
      line(ctx, 4.5, 4.0 + bob * 0.5, 1.0, 7.6 + bob * 0.4, leggingDark, 0.8);
      ellipse(ctx, -5.0, 5.2 + bob * 0.5, 1.8, 1.3, leggingHi, null);
      ellipse(ctx, 5.0, 5.2 + bob * 0.5, 1.8, 1.3, leggingHi, null);
    }
  } else {
    // Bare sunlit hourglass waist & hips + pastel lilac side-tie bikini bottoms
    poly(
      ctx,
      [
        [-5.2, -1.2 + bob],
        [5.2, -1.2 + bob],
        [6.8, 3.0 + bob * 0.7],
        [9.8, 6.5 + bob * 0.4],
        [8.4, 8.6 + bob * 0.4],
        [0, 9.2 + bob * 0.4],
        [-8.4, 8.6 + bob * 0.4],
        [-9.8, 6.5 + bob * 0.4],
        [-6.8, 3.0 + bob * 0.7],
      ],
      skin,
      ink,
      1.1,
    );
    // Warm side shading on waist
    poly(ctx, [[-5.0, -0.5 + bob], [-6.6, 3.2 + bob * 0.7], [-4.8, 4.6 + bob * 0.5], [-3.6, -0.5 + bob]], skinMid, null);
    if (!isBack) {
      // Subtle sculpted navel & hip-line highlights
      px(ctx, -0.5, 3.1 + bob * 0.65, 1.1, 1.3, skinShade);
      line(ctx, -3.5, 0.2 + bob * 0.9, -2.5, 2.2 + bob * 0.75, skinHi, 0.75);
      line(ctx, 3.5, 0.2 + bob * 0.9, 2.5, 2.2 + bob * 0.75, skinHi, 0.75);
    } else {
      // Subtle back dimples
      px(ctx, -2.6, 3.8 + bob * 0.6, 1, 1, skinShade);
      px(ctx, 1.8, 3.8 + bob * 0.6, 1, 1, skinShade);
    }
    // Bikini bottoms (lilac with pearl trim & gold hip rings)
    poly(
      ctx,
      [
        [-8.8, 4.8 + bob * 0.5],
        [-2.8, 5.4 + bob * 0.5],
        [2.8, 5.4 + bob * 0.5],
        [8.8, 4.8 + bob * 0.5],
        [9.4, 6.4 + bob * 0.4],
        [2.8, 8.6 + bob * 0.4],
        [0, 9.5 + bob * 0.4],
        [-2.8, 8.6 + bob * 0.4],
        [-9.4, 6.4 + bob * 0.4],
      ],
      lilac,
      ink,
      1.05,
    );
    // Pearl top trim & shading
    line(ctx, -8.3, 5.1 + bob * 0.5, 8.3, 5.1 + bob * 0.5, pearl, 1.0);
    line(ctx, -3.5, 7.6 + bob * 0.4, 3.5, 7.6 + bob * 0.4, lilacDeep, 0.9);
    // Side-tie bows + gold bead accents on both hips
    poly(ctx, [[-8.8, 5.2 + bob * 0.5], [-11.0, 4.4 + bob * 0.5], [-10.4, 6.8 + bob * 0.4]], pearl, ink, 0.8);
    poly(ctx, [[8.8, 5.2 + bob * 0.5], [11.0, 4.4 + bob * 0.5], [10.4, 6.8 + bob * 0.4]], pearl, ink, 0.8);
    px(ctx, -9.2, 4.8 + bob * 0.5, 1.4, 1.4, gold);
    px(ctx, 7.9, 4.8 + bob * 0.5, 1.4, 1.4, gold);
    if (isBack) {
      // Center seam + satin ruffle edge sheen
      line(ctx, 0, 5.3 + bob * 0.5, 0, 9.1 + bob * 0.4, lilacDeep, 0.95);
    }
  }

  // Torso / Upper Body
  if (!sh) {
    // Cozy cropped off-shoulder cream knit sweater with full hourglass silhouette
    poly(
      ctx,
      [
        [-8.8, -8.0 + bob],
        [8.8, -8.0 + bob],
        [10.2, -3.4 + bob],
        [7.2, 1.8 + bob * 0.7],
        [-7.2, 1.8 + bob * 0.7],
        [-10.2, -3.4 + bob],
      ],
      cream,
      ink,
      1.15,
    );
    // Ribbed knit underside shadow defining bust & tapered waist
    poly(
      ctx,
      [
        [-8.2, -2.0 + bob],
        [-4.2, -1.0 + bob],
        [0, -1.7 + bob],
        [4.2, -1.0 + bob],
        [8.2, -2.0 + bob],
        [6.8, 1.6 + bob * 0.7],
        [-6.8, 1.6 + bob * 0.7],
      ],
      creamShade,
      null,
    );
    // Soft knit vertical rib ticks
    for (let rx = -5; rx <= 5; rx += 2.5) {
      line(ctx, rx, -0.2 + bob * 0.85, rx, 1.5 + bob * 0.7, '#cbbaaa', 0.7);
    }
    // Warm collarbone shoulder strip peaking above off-shoulder drape
    if (!isBack) {
      poly(
        ctx,
        [
          [-7.6, -9.2 + bob],
          [7.6, -9.2 + bob],
          [8.6, -6.2 + bob],
          [-8.6, -6.2 + bob],
        ],
        skin,
        ink,
        0.95,
      );
      line(ctx, -4.5, -7.8 + bob, 4.5, -7.8 + bob, skinShade, 0.7);
    }
    // Plush lilac folded off-shoulder knit collar drape
    poly(
      ctx,
      [
        [-11.2, -7.6 + bob],
        [-4.5, -5.8 + bob],
        [0, -5.3 + bob],
        [4.5, -5.8 + bob],
        [11.2, -7.6 + bob],
        [10.2, -3.2 + bob],
        [4.8, -2.4 + bob],
        [0, -3.0 + bob],
        [-4.8, -2.4 + bob],
        [-10.2, -3.2 + bob],
      ],
      lilac,
      ink,
      1.1,
    );
    // Collar highlight + cozy fold shadow
    line(ctx, -9.2, -6.4 + bob, 0, -4.6 + bob, lilacHi, 1.1);
    line(ctx, 0, -4.6 + bob, 9.2, -6.4 + bob, lilacHi, 1.1);
    line(ctx, -8.5, -3.2 + bob, 8.5, -3.2 + bob, lilacDeep, 0.85);
    // Ribbed cream waistband hem sitting cleanly over leggings
    px(ctx, -6.8, 0.7 + bob * 0.72, 13.6, 1.4, cream);
    line(ctx, -6.8, 0.7 + bob * 0.72, 6.8, 0.7 + bob * 0.72, ink, 0.65);
    // Tiny lilac heart patch on left chest (front view)
    if (!isBack) {
      ellipse(ctx, 4.3, -1.6 + bob, 1.2, 1.0, lilacDeep, null);
      px(ctx, 3.8, -2.1 + bob, 1.0, 0.8, lilacHi);
    }
  } else {
    // Sculpted bare upper torso + pastel lilac & pearl halter bikini top
    poly(
      ctx,
      [
        [-7.6, -9.2 + bob],
        [7.6, -9.2 + bob],
        [9.8, -3.8 + bob],
        [6.4, -0.8 + bob],
        [-6.4, -0.8 + bob],
        [-9.8, -3.8 + bob],
      ],
      skin,
      ink,
      1.1,
    );
    // Shoulders & clavicle sheen
    line(ctx, -6.4, -8.2 + bob, -2.2, -7.2 + bob, skinHi, 0.9);
    line(ctx, 2.2, -7.2 + bob, 6.4, -8.2 + bob, skinHi, 0.9);

    if (!isBack) {
      // Soft underbust shadow defining full hourglass figure
      ellipse(ctx, -4.2, -2.0 + bob, 3.9, 1.8, skinShade, null);
      ellipse(ctx, 4.2, -2.0 + bob, 3.9, 1.8, skinShade, null);
      // Halter straps tying to neck
      line(ctx, -4.5, -5.8 + bob, -1.8, -9.2 + bob, pearl, 1.3);
      line(ctx, 4.5, -5.8 + bob, 1.8, -9.2 + bob, pearl, 1.3);
      // Lilac halter triangle cups with pearl trim
      poly(
        ctx,
        [
          [-8.0, -4.8 + bob],
          [-4.2, -6.8 + bob],
          [-0.6, -3.2 + bob],
          [-2.0, -1.2 + bob],
          [-7.2, -1.5 + bob],
        ],
        lilac,
        ink,
        1.05,
      );
      poly(
        ctx,
        [
          [8.0, -4.8 + bob],
          [4.2, -6.8 + bob],
          [0.6, -3.2 + bob],
          [2.0, -1.2 + bob],
          [7.2, -1.5 + bob],
        ],
        lilac,
        ink,
        1.05,
      );
      // Cup highlights & pearl edge scallops
      ellipse(ctx, -5.0, -4.5 + bob, 1.8, 1.0, lilacHi, null);
      ellipse(ctx, 4.6, -4.5 + bob, 1.8, 1.0, lilacHi, null);
      line(ctx, -7.5, -1.8 + bob, 7.5, -1.8 + bob, pearl, 1.0);
      // Center gold ring + tiny heart charm connecting cups
      ellipse(ctx, 0, -3.2 + bob, 1.3, 1.3, gold, ink, 0.75);
      px(ctx, -0.4, -3.6 + bob, 0.8, 0.8, '#fff7cc');
    } else {
      // Back view: horizontal bikini clasp band + dainty bow & flowing ribbon tails
      line(ctx, -8.5, -3.2 + bob, 8.5, -3.2 + bob, ink, 2.5);
      line(ctx, -8.5, -3.2 + bob, 8.5, -3.2 + bob, lilac, 1.4);
      line(ctx, -8.0, -3.6 + bob, 8.0, -3.6 + bob, pearl, 0.7);
      // Bow at spine
      poly(ctx, [[-0.5, -3.2 + bob], [-4.2, -4.8 + bob], [-3.8, -1.6 + bob]], pearl, ink, 0.8);
      poly(ctx, [[0.5, -3.2 + bob], [4.2, -4.8 + bob], [3.8, -1.6 + bob]], pearl, ink, 0.8);
      line(ctx, -1.0, -2.5 + bob, -2.8, 1.6 + bob * 0.8, pearl, 1.1);
      line(ctx, 1.0, -2.5 + bob, 2.6, 1.8 + bob * 0.8, pearl, 1.1);
      ellipse(ctx, 0, -3.2 + bob, 1.1, 1.0, gold, ink, 0.7);
      // Back neck halter knot
      line(ctx, -4.2, -7.6 + bob, -1.2, -9.2 + bob, pearl, 1.1);
      line(ctx, 4.2, -7.6 + bob, 1.2, -9.2 + bob, pearl, 1.1);
    }
  }

  // Right Foreground Arm + Signature Drink Prop (Matcha Latte normal / Sunset Tropical shiny)
  if (!sh) {
    // Cozy balloon sweater sleeve angled up holding iced matcha latte
    poly(
      ctx,
      [
        [9.0, -7.0 + bob],
        [14.6, -2.6 + bob],
        [15.8, 1.8 + bob],
        [12.4, 3.6 + bob],
        [9.2, -1.2 + bob],
      ],
      cream,
      ink,
      1.1,
    );
    poly(
      ctx,
      [
        [14.0, -1.5 + bob],
        [15.0, 1.6 + bob],
        [12.6, 2.8 + bob],
        [11.4, 0.4 + bob],
      ],
      creamShade,
      null,
    );
    // Lilac cuff
    vbox(ctx, 12.0, 0.8 + bob, 3.5, 2.0, lilac, ink);
    ellipse(ctx, 14.5, 0.6 + bob, 2.0, 1.8, skin, ink, 0.9);
  } else {
    // Bare sculpted arm angled up holding tropical beach drink
    poly(
      ctx,
      [
        [8.4, -7.2 + bob],
        [13.6, -2.0 + bob],
        [15.2, 0.8 + bob],
        [13.2, 2.2 + bob],
        [10.8, -1.2 + bob],
        [7.4, -4.6 + bob],
      ],
      skin,
      ink,
      1.05,
    );
    line(ctx, 10.6, -4.8 + bob, 13.8, -1.0 + bob, skinHi, 0.85);
    ellipse(ctx, 14.5, 0.6 + bob, 2.0, 1.8, skin, ink, 0.9);
    line(ctx, 13.0, 1.2 + bob, 15.0, 0.0 + bob, gold, 1.0);
  }

  // Iced drink prop (Normal: Iced Matcha Latte w/ straw · Shiny: Pink Sunset Cocktail w/ umbrella)
  const cupX = 16.5;
  const cupY = -1.2 + bob;
  poly(
    ctx,
    [
      [cupX - 2.6, cupY - 4.0],
      [cupX + 2.6, cupY - 4.0],
      [cupX + 2.0, cupY + 3.2],
      [cupX - 2.0, cupY + 3.2],
    ],
    '#e0f2fe',
    ink,
    0.95,
  );
  poly(
    ctx,
    [
      [cupX - 2.1, cupY - 1.4],
      [cupX + 2.1, cupY - 1.4],
      [cupX + 1.7, cupY + 2.8],
      [cupX - 1.7, cupY + 2.8],
    ],
    matcha,
    null,
  );
  px(ctx, cupX - 1.6, cupY - 1.2, 3.2, 1.0, matchaHi);
  // Dome lid & straw
  ellipse(ctx, cupX, cupY - 4.2, 2.7, 1.6, '#f8fafc', ink, 0.85);
  line(ctx, cupX + 0.4, cupY - 4.8, cupX + 1.5, cupY - 8.6, sh ? gold : '#15803d', 1.3);
  if (sh) {
    // Mini cocktail paper umbrella
    poly(
      ctx,
      [
        [cupX - 4.2, cupY - 6.8],
        [cupX - 0.8, cupY - 8.4],
        [cupX + 1.2, cupY - 5.8],
      ],
      '#fde047',
      ink,
      0.8,
    );
    line(ctx, cupX - 1.6, cupY - 6.8, cupX - 0.5, cupY - 3.6, '#92400e', 0.8);
  } else {
    // Cozy milk swirl + cup highlight
    px(ctx, cupX - 1.2, cupY + 0.6, 2.2, 1.0, cream);
  }

  // Slender Neck
  vbox(ctx, -2.0, -11.4 + bob, 4.0, 3.6, skinMid, ink);
  if (!isBack) {
    // Dainty gold necklace chain & glowing star pendant
    line(ctx, -2.6, -8.8 + bob, 0, -7.8 + bob, goldDeep, 0.9);
    line(ctx, 2.6, -8.8 + bob, 0, -7.8 + bob, goldDeep, 0.9);
    drawFourPointStar(ctx, 0, -7.4 + bob, 1.5, gold);
  }

  // Sculpted Anime Head
  ellipse(ctx, 0, -18.0 + bob, 8.6, 8.2, skin, ink, 1.15);
  // Soft jawline shade
  ellipse(ctx, 0, -12.8 + bob, 5.2, 1.4, skinMid, null);

  // Lush wavy chestnut-brown crown hair + glossy halo sheen band
  poly(
    ctx,
    [
      [-9.8, -17.5 + bob],
      [-9.5, -24.8 + bob],
      [-4.2, -28.0 + bob],
      [4.2, -28.0 + bob],
      [9.6, -24.8 + bob],
      [10.0, -17.5 + bob],
      [7.5, -21.2 + bob],
      [2.6, -22.2 + bob],
      [-2.8, -21.5 + bob],
      [-7.6, -20.2 + bob],
    ],
    hair,
    ink,
    1.1,
  );
  // Wispy parted side-swept bangs
  if (!isBack) {
    poly(ctx, [[-8.6, -22.0 + bob], [-3.2, -19.2 + bob], [-6.6, -16.2 + bob], [-9.2, -18.5 + bob]], hairMid, ink, 0.8);
    poly(ctx, [[1.8, -22.0 + bob], [8.8, -22.0 + bob], [7.4, -16.8 + bob], [3.6, -19.5 + bob]], hairMid, ink, 0.8);
    poly(ctx, [[-2.4, -22.4 + bob], [1.6, -22.2 + bob], [-0.4, -18.6 + bob]], hair, ink, 0.75);
  }
  // Curved anime hair gloss bands
  px(ctx, -6.2, -25.4 + bob, 4.4, 1.3, hairHi);
  px(ctx, 1.4, -25.4 + bob, 5.0, 1.3, hairHi);

  // Face-framing lush wavy side curls
  poly(ctx, [[-9.6, -21.5 + bob], [-12.2, -13.0 + bob], [-10.8, -6.5 + bob], [-7.4, -9.2 + bob], [-7.8, -16.5 + bob]], hair, ink, 1.0);
  poly(ctx, [[9.6, -21.5 + bob], [12.2, -13.0 + bob], [10.8, -6.5 + bob], [7.4, -9.2 + bob], [7.8, -16.5 + bob]], hair, ink, 1.0);
  line(ctx, -10.2, -17.5 + bob, -10.8, -11.5 + bob, hairHi, 1.0);
  line(ctx, 10.2, -17.5 + bob, 10.8, -11.5 + bob, hairHi, 1.0);

  // Signature Star Hairpin (+ Shiny pushed-up beach sunglasses & hibiscus blossom!)
  drawFourPointStar(ctx, 7.2, -22.8 + bob, 3.0, lilac);
  px(ctx, 6.8, -23.2 + bob, 1.1, 1.1, '#ffffff');
  if (sh) {
    // Pushed-up tinted retro beach sunglasses on top of hair
    ellipse(ctx, -4.2, -26.8 + bob, 3.6, 2.2, '#4c1d95', ink, 0.95);
    ellipse(ctx, 4.2, -26.8 + bob, 3.6, 2.2, '#4c1d95', ink, 0.95);
    line(ctx, -0.8, -26.8 + bob, 0.8, -26.8 + bob, gold, 1.1);
    line(ctx, -6.0, -27.5 + bob, -3.2, -27.9 + bob, lilacHi, 0.9);
    line(ctx, 2.5, -27.5 + bob, 5.2, -27.9 + bob, lilacHi, 0.9);
    // Cute pastel hibiscus flower tucked on her left side
    ellipse(ctx, -7.8, -23.4 + bob, 2.3, 2.0, '#fda4af', ink, 0.75);
    px(ctx, -8.3, -23.9 + bob, 1.2, 1.2, gold);
  }

  if (isBack) {
    // Distinct back view: lush cascading wavy hair draped cleanly across upper back
    // (In bikini shiny mode, sweep hair slightly left/up so the back halter bow stays visible!)
    poly(
      ctx,
      sh
        ? [
            [-9.2, -22.5 + bob],
            [9.2, -22.5 + bob],
            [11.0 + sway * 0.3, -9.8 + bob],
            [6.4 + sway * 0.4, -5.6 + bob],
            [0.8, -8.8 + bob],
            [-4.8 + sway * 0.4, -4.5 + bob],
            [-11.2 + sway * 0.4, -8.2 + bob],
          ]
        : [
            [-9.2, -22.5 + bob],
            [9.2, -22.5 + bob],
            [12.4 + sway * 0.35, -3.5 + bob],
            [10.8 + sway * 0.65, 5.5 + bob],
            [4.5 + sway * 0.5, 2.8 + bob],
            [0, 6.8 + bob],
            [-4.8 + sway * 0.5, 2.8 + bob],
            [-10.8 + sway * 0.65, 5.5 + bob],
            [-12.4 + sway * 0.35, -3.5 + bob],
          ],
      hair,
      ink,
      1.05,
    );
    // Crown sheen & wave shadow arcs
    line(ctx, -6.2, -18.5 + bob, 6.2, -18.5 + bob, hairHi, 1.6);
    line(ctx, -5.5, -13.0 + bob, 5.5, -13.0 + bob, hairDark, 1.0);
    // Half-up lilac satin hair bow with gold clasp
    const bowY = sh ? -12.6 + bob : -10.5 + bob;
    poly(ctx, [[-1, bowY], [-6.8, bowY - 2.6], [-5.2, bowY + 3.0]], lilac, ink, 0.9);
    poly(ctx, [[1, bowY], [6.8, bowY - 2.6], [5.2, bowY + 3.0]], lilac, ink, 0.9);
    line(ctx, -1.6, bowY + 1.4, -4.4, bowY + 6.0, lilacDeep, 1.3);
    line(ctx, 1.6, bowY + 1.4, 4.4, bowY + 6.0, lilacDeep, 1.3);
    vbox(ctx, -1.3, bowY - 1.2, 2.6, 2.4, gold, ink);
  } else {
    // Expressive big layered anime honey-brown eyes, winged liner, blush & warm smile
    // Sclera
    ellipse(ctx, -3.9, -16.8 + bob, 2.5, 2.3, '#ffffff', ink, 0.85);
    ellipse(ctx, 3.9, -16.8 + bob, 2.5, 2.3, '#ffffff', ink, 0.85);
    // Layered warm amber/brown irises
    ellipse(ctx, -3.8, -16.6 + bob, 1.8, 2.0, eyeMid, null);
    ellipse(ctx, 3.8, -16.6 + bob, 1.8, 2.0, eyeMid, null);
    px(ctx, -5.0, -15.6 + bob, 2.4, 1.0, eyeLow);
    px(ctx, 2.6, -15.6 + bob, 2.4, 1.0, eyeLow);
    // Pupils & upper lash shadow
    ellipse(ctx, -3.8, -17.0 + bob, 1.0, 1.2, eyeTop, null);
    ellipse(ctx, 3.8, -17.0 + bob, 1.0, 1.2, eyeTop, null);
    // Crisp winged upper lashes & brows
    line(ctx, -6.8, -18.5 + bob, -1.5, -18.4 + bob, ink, 1.4);
    line(ctx, 1.5, -18.4 + bob, 6.8, -18.5 + bob, ink, 1.4);
    line(ctx, -6.0, -20.2 + bob, -2.2, -20.0 + bob, hairDark, 0.9);
    line(ctx, 2.2, -20.0 + bob, 6.0, -20.2 + bob, hairDark, 0.9);
    // Double sparkle catchlights
    px(ctx, -4.8, -17.8 + bob, 1.3, 1.3, '#ffffff');
    px(ctx, 2.8, -17.8 + bob, 1.3, 1.3, '#ffffff');
    px(ctx, -3.0, -15.7 + bob, 0.8, 0.8, '#fff7ed');
    px(ctx, 4.6, -15.7 + bob, 0.8, 0.8, '#fff7ed');
    // Soft cheek blush & happy little grin
    ellipse(ctx, -5.8, -13.9 + bob, 1.7, 0.9, blush, null);
    ellipse(ctx, 5.8, -13.9 + bob, 1.7, 0.9, blush, null);
    px(ctx, -0.3, -14.8 + bob, 0.7, 0.7, skinShade);
    ctx.strokeStyle = '#9f3a3a';
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -13.2 + bob, 2.1, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Orbiting cozy / beach sparkles
  const sp1 = Math.sin(t * 3.2) * 2.0;
  drawFourPointStar(ctx, -18.5, -9 + sp1, 2.6, lilac);
  drawFourPointStar(ctx, 18.0, -16 - sp1, 2.4, gold);
  drawFourPointStar(ctx, -15.5, 9 - sp1 * 0.6, 1.9, sh ? '#fde047' : '#ffffff');
}

// ---------------------------------------------------------------------------
// 2. EMIRU — Starforged Cosplay Empress
//    (Curvy hourglass stylized silhouette matching user request accurately)
// ---------------------------------------------------------------------------
function drawEmiru(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 3.0) * 1.0;
  const puffBob = Math.sin(t * 4.4) * 2.5;
  const sway = Math.sin(t * 2.2) * 1.3;
  const sh = pal.shiny;

  const skin = '#fce2d6';
  const skinShade = '#e2b5a2';
  const hair = sh ? '#312e81' : '#181822';
  const hairHi = sh ? '#818cf8' : '#3f4259';
  const pink = sh ? '#67e8f9' : '#f472b6';
  const pinkDeep = sh ? '#0891b2' : '#be185d';
  const cream = '#fff8fb';
  const gold = '#fde047';
  const eyeCol = sh ? '#06b6d4' : '#7e22ce';

  groundShadow(ctx, 20, 5.4, 25, pink);
  glowAura(ctx, 0, -3 + bob, 27, pink, 0.17);

  // Floating mini star-puff buddy (cosplay Kirby nod!)
  const pxBuddyX = 19;
  const pxBuddyY = -12 + puffBob;
  ellipse(ctx, pxBuddyX, pxBuddyY, 5.6, 5.2, sh ? '#a5f3fc' : '#f9a8d4');
  ellipse(ctx, pxBuddyX - 3, pxBuddyY + 4, 2.2, 1.4, pinkDeep);
  ellipse(ctx, pxBuddyX + 3, pxBuddyY + 4, 2.2, 1.4, pinkDeep);
  px(ctx, pxBuddyX - 2, pxBuddyY - 2, 1, 2, '#0d111b');
  px(ctx, pxBuddyX + 1, pxBuddyY - 2, 1, 2, '#0d111b');
  px(ctx, pxBuddyX - 4, pxBuddyY + 1, 1, 1, '#fb7185');
  px(ctx, pxBuddyX + 3, pxBuddyY + 1, 1, 1, '#fb7185');

  // Giant plush pastel-pink bow behind crown
  poly(ctx, [[-3, -26 + bob], [-16, -32 + bob], [-18, -22 + bob], [-6, -22 + bob]], pink);
  poly(ctx, [[3, -26 + bob], [16, -32 + bob], [18, -22 + bob], [6, -22 + bob]], pink);
  px(ctx, -14, -29 + bob, 7, 2, adj(pink, 1.25, 14));
  px(ctx, 7, -29 + bob, 7, 2, adj(pink, 1.25, 14));
  px(ctx, -14, -24 + bob, 5, 1, pinkDeep);
  px(ctx, 9, -24 + bob, 5, 1, pinkDeep);
  vbox(ctx, -3, -28 + bob, 6, 5, pinkDeep);
  px(ctx, -2, -27 + bob, 2, 2, '#fff');

  // Long silky dark hair back drape
  poly(
    ctx,
    [
      [-12, -21 + bob],
      [12, -21 + bob],
      [15 + sway * 0.4, 2 + bob],
      [12 + sway, 15 + bob],
      [-12 + sway, 15 + bob],
      [-15 + sway * 0.4, 2 + bob],
    ],
    hair,
  );

  // Legs, white lace thigh-highs & platform Mary Jane shoes
  vbox(ctx, -6, 11, 4, 11, cream);
  vbox(ctx, 2, 11, 4, 11, cream);
  px(ctx, -6, 12, 4, 1, pink);
  px(ctx, 2, 12, 4, 1, pink);
  px(ctx, -6, 10, 4, 2, skinShade);
  px(ctx, 2, 10, 4, 2, skin);
  vbox(ctx, -8, 21, 6, 4, '#18181b');
  vbox(ctx, 2, 21, 6, 4, '#18181b');
  px(ctx, -7, 21, 4, 1, pink);
  px(ctx, 3, 21, 4, 1, pink);

  // Ruffled layered cosplay skirt flaring cleanly from cinched hourglass waist
  poly(
    ctx,
    [
      [-6, 1 + bob],
      [6, 1 + bob],
      [15, 12 + bob * 0.4],
      [-15, 12 + bob * 0.4],
    ],
    pinkDeep,
  );
  poly(
    ctx,
    [
      [-6, 1 + bob],
      [6, 1 + bob],
      [13, 10 + bob * 0.4],
      [-13, 10 + bob * 0.4],
    ],
    pink,
    null,
  );
  // Crisp white lace scallop hem
  for (let x = -13; x <= 11; x += 4) {
    px(ctx, x, 10 + bob * 0.4, 3, 2, cream);
  }
  px(ctx, -10, 10 + bob * 0.4, 2, 1, gold);
  px(ctx, 0, 10 + bob * 0.4, 2, 1, gold);
  px(ctx, 9, 10 + bob * 0.4, 2, 1, gold);

  // Tailored curvy hourglass corset bodice with sculpted bust volume & specular shading
  poly(
    ctx,
    [
      [-7, -9 + bob],
      [7, -9 + bob],
      [10, -4 + bob],
      [6, 2 + bob],
      [-6, 2 + bob],
      [-10, -4 + bob],
    ],
    cream,
  );
  // Corset waist side panels (emphasizes narrow waist → fuller bust proportion)
  poly(ctx, [[-6, -3 + bob], [-9, -3 + bob], [-6, 2 + bob], [-3, 2 + bob]], pinkDeep, null);
  poly(ctx, [[6, -3 + bob], [9, -3 + bob], [6, 2 + bob], [3, 2 + bob]], pinkDeep, null);
  if (!isBack) {
    // Sculpted dual bust contours with soft under-shadow + crisp top cel highlights
    ellipse(ctx, -3.9, -4.4 + bob, 4.3, 3.6, cream, '#0d111b', 0.85);
    ellipse(ctx, 3.9, -4.4 + bob, 4.3, 3.6, cream, '#0d111b', 0.85);
    // Warm shaded under-curve giving clear rounded volume at 1x pixel scale
    px(ctx, -7, -2 + bob, 6, 1, '#f9a8d4');
    px(ctx, 1, -2 + bob, 6, 1, '#f9a8d4');
    px(ctx, -6, -7 + bob, 4, 1, '#fff');
    px(ctx, 2, -7 + bob, 4, 1, '#fff');
    // Subtle sweetheart ribbon lace bow at center chest
    px(ctx, -1, -6 + bob, 2, 2, pinkDeep);
    px(ctx, -2, -5 + bob, 4, 1, pink);
    // Soft collarbone skin peek above sweetheart neckline
    poly(ctx, [[-5, -9 + bob], [5, -9 + bob], [2, -7 + bob], [-2, -7 + bob]], skin, null);
    px(ctx, -1, -8 + bob, 2, 1, skinShade);
    // Delicate corset seam lines
    line(ctx, -2, -1 + bob, -1, 2 + bob, pinkDeep, 0.9);
    line(ctx, 2, -1 + bob, 1, 2 + bob, pinkDeep, 0.9);
  } else {
    // Distinct back corset lacing
    px(ctx, -2, -6 + bob, 4, 8, pinkDeep);
    for (let y = -5; y <= 0; y += 2) {
      px(ctx, -2, y + bob, 4, 1, cream);
    }
  }

  // Puff shoulders & gloved wrists
  ellipse(ctx, -10, -7 + bob, 3.2, 2.7, pink);
  ellipse(ctx, 10, -7 + bob, 3.2, 2.7, pink);
  poly(ctx, [[-11, -5 + bob], [-15, 2 + bob], [-12, 4 + bob], [-8, -2 + bob]], skin);
  poly(ctx, [[11, -5 + bob], [15, 2 + bob], [12, 4 + bob], [8, -2 + bob]], skin);
  vbox(ctx, -15, 2 + bob, 3, 2, pink);
  vbox(ctx, 12, 2 + bob, 3, 2, pink);

  // Neck + sculpted head
  px(ctx, -2, -11 + bob, 4, 3, skinShade);
  ellipse(ctx, 0, -17 + bob, 8.6, 8.4, skin);

  // Hime-cut raven bangs & crisp sheen band
  poly(
    ctx,
    [
      [-10, -18 + bob],
      [-9, -25 + bob],
      [-2, -27 + bob],
      [5, -27 + bob],
      [10, -24 + bob],
      [10, -18 + bob],
      [6, -20 + bob],
      [-6, -20 + bob],
    ],
    hair,
  );
  px(ctx, -6, -24 + bob, 12, 1, hairHi);
  // Straight hime side-locks
  vbox(ctx, -10, -20 + bob, 3, 12, hair);
  vbox(ctx, 7, -20 + bob, 3, 12, hair);
  px(ctx, -9, -15 + bob, 1, 5, hairHi);
  px(ctx, 8, -15 + bob, 1, 5, hairHi);

  if (isBack) {
    // Long flowing back hair & trailing pink bow tails
    poly(
      ctx,
      [
        [-10, -22 + bob],
        [10, -22 + bob],
        [12 + sway * 0.4, 5 + bob],
        [8 + sway * 0.7, 15 + bob],
        [-8 + sway * 0.7, 15 + bob],
        [-12 + sway * 0.4, 5 + bob],
      ],
      hair,
    );
    px(ctx, -7, -18 + bob, 14, 2, hairHi);
    poly(ctx, [[-3, -24 + bob], [-10 + sway, -8 + bob], [-5 + sway, -6 + bob], [0, -22 + bob]], pink);
    poly(ctx, [[3, -24 + bob], [10 + sway, -8 + bob], [5 + sway, -6 + bob], [0, -22 + bob]], pink);
    // Waist ribbon bow
    poly(ctx, [[-2, 2 + bob], [-8, 0 + bob], [-7, 5 + bob]], pinkDeep);
    poly(ctx, [[2, 2 + bob], [8, 0 + bob], [7, 5 + bob]], pinkDeep);
    vbox(ctx, -1, 1 + bob, 2, 2, gold);
  } else {
    // Large sparkling anime eyes & playful smirk
    px(ctx, -6, -18 + bob, 4, 1, '#09090b');
    px(ctx, 2, -18 + bob, 4, 1, '#09090b');
    px(ctx, -5, -17 + bob, 3, 4, eyeCol);
    px(ctx, 2, -17 + bob, 3, 4, eyeCol);
    px(ctx, -5, -14 + bob, 3, 1, pink);
    px(ctx, 2, -14 + bob, 3, 1, pink);
    px(ctx, -5, -17 + bob, 1, 1, '#fff');
    px(ctx, 2, -17 + bob, 1, 1, '#fff');
    px(ctx, -6, -13 + bob, 2, 1, '#fda4af');
    px(ctx, 4, -13 + bob, 2, 1, '#fda4af');
    line(ctx, -2, -12 + bob, 2, -13 + bob, '#be123c', 1.1);
    // Small pink choker
    px(ctx, -3, -10 + bob, 6, 1, pinkDeep);
    px(ctx, 0, -9 + bob, 1, 1, gold);
  }

  drawFourPointStar(ctx, -18, -14 + sway, 2.8, gold);
  drawFourPointStar(ctx, -16, 4 - sway, 2.0, pink);
}

// ---------------------------------------------------------------------------
// 3. FUSLIE — Guitar Riff Showstopper (Rebecca-Level Hourglass Overhaul)
//   Normal: Chestnut-espresso waves w/ caramel & pink highlights, pushed-up
//           gold-rimmed Oakley-style frames, cropped coral bomber over snug
//           black halter top, pleated denim stage skirt w/ gold chain belt,
//           curvy thighs, ankle boots, sculpted coral electric guitar, notes!
//   Shiny:  Midnight Pop / Teal Encore — indigo hair w/ cyan streaks, teal
//           bomber & guitar, glowing cyan notes!
// ---------------------------------------------------------------------------
function drawFuslie(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 3.4) * 1.1;
  const noteY = (t * 14) % 14;
  const sway = Math.sin(t * 2.5) * 1.2;
  const sh = pal.shiny;

  const skin = '#f7d6be';
  const skinShade = '#d9a282';
  const skinHi = '#fff3e8';
  const hair = sh ? '#141c33' : '#2c1a17';
  const hairHi = sh ? '#38bdf8' : '#854d3a';
  const streak = sh ? '#2dd4bf' : '#f472b6';
  const coral = sh ? '#14b8a6' : '#fb7185';
  const coralDeep = sh ? '#0f766e' : '#be123c';
  const coralHi = sh ? '#99f6e4' : '#fecdd3';
  const denim = sh ? '#1e3a8a' : '#232b40';
  const denimHi = sh ? '#3b82f6' : '#404e73';
  const gold = '#fde047';

  groundShadow(ctx, 21, 5.2, 25, coral);
  glowAura(ctx, 0, -2 + bob, 28, coral, 0.16);

  // Floating golden & coral musical notes
  px(ctx, 20, -13 - noteY * 0.4, 2, 6, gold);
  px(ctx, 18, -8 - noteY * 0.4, 3, 2, gold);
  px(ctx, 22, -13 - noteY * 0.4, 2, 1, gold);
  px(ctx, -21, -6 - ((noteY + 6) % 14) * 0.35, 2, 5, coral);
  px(ctx, -23, -2 - ((noteY + 6) % 14) * 0.35, 3, 2, coral);

  // Long lush cascading back hair waves
  poly(
    ctx,
    [
      [-12, -22 + bob],
      [12, -22 + bob],
      [15 + sway * 0.4, -3 + bob],
      [12 + sway * 0.6, 9 + bob],
      [-12 + sway * 0.6, 9 + bob],
      [-15 + sway * 0.4, -3 + bob],
    ],
    hair,
  );

  // Sculpted curvy thighs & sleek heeled stage ankle boots (flush y = 25)
  poly(ctx, [[-10, 8 + bob * 0.4], [-2, 8 + bob * 0.4], [-3, 16], [-11, 16]], skin);
  px(ctx, -9, 10 + bob * 0.3, 2, 4, skinHi);
  px(ctx, -4, 10 + bob * 0.3, 1, 5, skinShade);
  poly(ctx, [[2, 8 + bob * 0.4], [10, 8 + bob * 0.4], [11, 16], [3, 16]], skin);
  px(ctx, 7, 10 + bob * 0.3, 2, 4, skinHi);
  px(ctx, 3, 10 + bob * 0.3, 1, 5, skinShade);

  vbox(ctx, -11, 19, 7, 6, '#14141c');
  vbox(ctx, 4, 19, 7, 6, '#14141c');
  px(ctx, -11, 20, 7, 1, gold);
  px(ctx, 4, 20, 7, 1, gold);
  px(ctx, -11, 24, 7, 1, coral);
  px(ctx, 4, 24, 7, 1, coral);

  // High-waisted pleated stage mini-skirt w/ wide curvy hips & gold chain belt
  poly(
    ctx,
    [
      [-7, 1 + bob * 0.7],
      [7, 1 + bob * 0.7],
      [13, 11 + bob * 0.4],
      [5, 12 + bob * 0.4],
      [0, 11 + bob * 0.4],
      [-5, 12 + bob * 0.4],
      [-13, 11 + bob * 0.4],
    ],
    denim,
  );
  line(ctx, -5, 2 + bob * 0.7, -8, 11 + bob * 0.4, denimHi, 1.2);
  line(ctx, 5, 2 + bob * 0.7, 8, 11 + bob * 0.4, denimHi, 1.2);
  px(ctx, -7, 1 + bob * 0.7, 14, 2, '#0f1018');
  line(ctx, -6, 3 + bob * 0.7, 0, 5 + bob * 0.6, gold, 1.1);
  line(ctx, 0, 5 + bob * 0.6, 6, 3 + bob * 0.7, gold, 1.1);
  px(ctx, -1, 5 + bob * 0.6, 2, 2, coral); // heart charm

  // Narrow waist peek + bombastic hourglass halter crop top & cropped bomber jacket!
  poly(ctx, [[-5, -2 + bob], [5, -2 + bob], [6, 1 + bob * 0.7], [-6, 1 + bob * 0.7]], skin);
  poly(
    ctx,
    [
      [-8, -10 + bob],
      [8, -10 + bob],
      [10, -5 + bob],
      [6, -1 + bob],
      [-6, -1 + bob],
      [-10, -5 + bob],
    ],
    coral,
  );
  if (!isBack) {
    // Sculpted snug black ribbed halter top bust framed by open coral stage jacket
    ellipse(ctx, -4.1, -5.5 + bob, 4.7, 4.0, '#181822', '#0d111b', 0.9);
    ellipse(ctx, 4.1, -5.5 + bob, 4.7, 4.0, '#181822', '#0d111b', 0.9);
    px(ctx, -6, -8 + bob, 3, 1, '#52526b');
    px(ctx, 3, -8 + bob, 3, 1, '#52526b');
    poly(ctx, [[-3, -10 + bob], [3, -10 + bob], [0, -6.5 + bob]], skin, '#0d111b', 0.6);
    // Open coral varsity jacket sides & white shoulder stripes
    poly(ctx, [[-12, -10 + bob], [-6, -10 + bob], [-6, -1 + bob], [-11, -1 + bob]], coral);
    poly(ctx, [[12, -10 + bob], [6, -10 + bob], [6, -1 + bob], [11, -1 + bob]], coral);
    px(ctx, -11, -9 + bob, 4, 2, '#ffffff');
    px(ctx, 7, -9 + bob, 4, 2, '#ffffff');
    px(ctx, -10, -3 + bob, 4, 1, coralHi);
    px(ctx, 6, -3 + bob, 4, 1, coralHi);
    px(ctx, -4, -11 + bob, 8, 1, '#0d111b');
    px(ctx, -1, -10 + bob, 2, 1, gold);
  } else {
    poly(ctx, [[-12, -10 + bob], [12, -10 + bob], [9, -1 + bob], [-9, -1 + bob]], coral);
    px(ctx, -7, -6 + bob, 14, 2, '#ffffff');
    drawFourPointStar(ctx, 0, -3 + bob, 3.2, gold);
  }

  // Sculpted cropped bomber sleeves & hands
  poly(ctx, [[-11, -9 + bob], [-16, -2 + bob], [-13, 3 + bob], [-9, -1 + bob]], coralDeep);
  poly(ctx, [[11, -9 + bob], [16, -2 + bob], [13, 3 + bob], [9, -1 + bob]], coralDeep);
  px(ctx, -15, 1 + bob, 4, 1, '#ffffff');
  px(ctx, 11, 1 + bob, 4, 1, '#ffffff');
  ellipse(ctx, -12, 3 + bob, 2.2, 2.0, skin);
  ellipse(ctx, 12, 3 + bob, 2.2, 2.0, skin);

  // Iconic slung double-cut electric guitar!
  if (!isBack) {
    line(ctx, -7, -9 + bob, 9, 5 + bob, '#111827', 2.2);
    line(ctx, -6, 2 + bob, 20, -16 + bob, '#78350f', 3.4);
    line(ctx, -6, 2 + bob, 20, -16 + bob, '#fef3c7', 1.1);
    poly(ctx, [[19, -18 + bob], [24, -21 + bob], [26, -17 + bob], [21, -14 + bob]], coralDeep);
    px(ctx, 22, -21 + bob, 1, 1, gold);
    px(ctx, 24, -20 + bob, 1, 1, gold);
    ellipse(ctx, -8, 3.5 + bob, 6.4, 5.2, coral);
    ellipse(ctx, -13, 6.5 + bob, 4.5, 3.6, coralDeep);
    px(ctx, -9, 1.5 + bob, 4, 4, '#ffffff');
    px(ctx, -7, 2.5 + bob, 2, 2, '#18181b');
    px(ctx, -12, 5.5 + bob, 2, 1, gold);
    px(ctx, -9, 1 + bob, 2, 1, coralHi);
  }

  // Neck + sculpted head
  px(ctx, -2, -11.5 + bob, 4, 3.5, skinShade);
  ellipse(ctx, 0, -18 + bob, 8.2, 7.8, skin);

  // Layered caramel-kissed espresso waves + pink pop streak + curtain bangs!
  poly(
    ctx,
    [
      [-10, -19 + bob],
      [-9, -26 + bob],
      [-2, -28.5 + bob],
      [5, -28.5 + bob],
      [10, -25 + bob],
      [10, -19 + bob],
      [4, -22 + bob],
      [-4, -22 + bob],
    ],
    hair,
  );
  px(ctx, -6, -26 + bob, 5, 1.5, hairHi);
  px(ctx, 2, -25 + bob, 5, 1.5, hairHi);
  poly(ctx, [[-11, -21 + bob], [-13, -8 + bob], [-9, -6 + bob], [-7, -15 + bob]], hair);
  poly(ctx, [[11, -21 + bob], [13, -8 + bob], [9, -6 + bob], [7, -15 + bob]], hair);
  px(ctx, -11, -15 + bob, 2, 5, streak);
  px(ctx, 9, -15 + bob, 2, 5, streak);

  // Trendy gold-rimmed translucent eyewear pushed up atop bangs
  ellipse(ctx, -4.4, -25.2 + bob, 2.8, 1.8, 'rgba(255,255,255,0.22)', gold, 1.0);
  ellipse(ctx, 4.4, -25.2 + bob, 2.8, 1.8, 'rgba(255,255,255,0.22)', gold, 1.0);
  line(ctx, -1.6, -25.2 + bob, 1.6, -25.2 + bob, gold, 1.0);

  if (isBack) {
    poly(
      ctx,
      [
        [-10, -22 + bob],
        [10, -22 + bob],
        [13 + sway * 0.4, 2 + bob],
        [8 + sway * 0.6, 11 + bob],
        [-8 + sway * 0.6, 11 + bob],
        [-13 + sway * 0.4, 2 + bob],
      ],
      hair,
    );
    px(ctx, -6, -18 + bob, 12, 2, hairHi);
    line(ctx, -7, -6 + bob, 8, 2 + bob, '#111827', 2.4);
    line(ctx, -7, -6 + bob, 8, 2 + bob, gold, 0.9);
  } else {
    // Expressive winking showstopper face w/ bold liner & big joyful smile!
    line(ctx, -7, -19 + bob, -2, -18.5 + bob, '#0d111b', 1.8);
    line(ctx, 2, -18 + bob, 6.5, -18.5 + bob, '#0d111b', 1.8); // cute wink!
    px(ctx, -5.5, -18 + bob, 3.5, 3.5, '#4a251a');
    px(ctx, -5.5, -15.5 + bob, 3.5, 1, '#a16244');
    px(ctx, -5.2, -17.8 + bob, 1.4, 1.4, '#ffffff');
    px(ctx, -6.5, -13.8 + bob, 2.5, 1.4, 'rgba(251, 113, 133, 0.6)');
    px(ctx, 4.0, -13.8 + bob, 2.5, 1.4, 'rgba(251, 113, 133, 0.6)');
    poly(ctx, [[-3.5, -13.5 + bob], [3.5, -13.5 + bob], [2.5, -10.5 + bob], [-2.5, -10.5 + bob]], '#be123c', '#0d111b', 0.7);
    px(ctx, -2.5, -13.5 + bob, 5, 1, '#ffffff');
    px(ctx, -2, -11.5 + bob, 4, 1, '#fb7185');
  }

  drawFourPointStar(ctx, -19, -20 + sway * 0.4, 2.3, gold);
  drawFourPointStar(ctx, 22, -23 - sway * 0.4, 2.0, coralHi);
}

// ---------------------------------------------------------------------------
// 4. DOKIBIRD — Bounty Hunter Dragoon (Rebecca-Level Hourglass Overhaul)
//   Normal: Short spiky golden-blonde hair w/ purple tips & twin feather ahoge,
//           purple shades on brow, cropped royal-purple moto vest over fitted
//           white/teal striped crop tank, brown leather bandolier w/ tomato pin,
//           dark shorts, sculpted curvy thighs, yellow Dragoon bird, trophy!
//   Shiny:  Tomato Overlord — crimson hair w/ gold tips, black/gold vest,
//           ruby trophy & glowing golden shades!
// ---------------------------------------------------------------------------
function drawDokibird(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const bob = Math.sin(t * 3.3) * 1.1;
  const wingFlap = Math.sin(t * 7.2) * 2.2;
  const sway = Math.sin(t * 2.5) * 1.5;
  const spark = Math.sin(t * 5.2) * 1.0;
  const sh = pal.shiny;

  const skin = '#fae0cc';
  const skinShade = '#dfab8b';
  const skinHi = '#fff5eb';
  const goldHair = sh ? '#e11d48' : '#facc15';
  const goldHairHi = sh ? '#fda4af' : '#fef08a';
  const purple = sh ? '#18181f' : '#6d28d9';
  const purpleBright = sh ? '#f59e0b' : '#a855f7';
  const tealStripe = sh ? '#fbbf24' : '#2dd4bf';
  const leather = '#78350f';
  const gold = '#f59e0b';
  const goldBright = '#fde047';
  const white = '#f8fafc';

  groundShadow(ctx, 21, 5.2, 25, goldBright);
  glowAura(ctx, 0, -3 + bob, 28, goldBright, 0.16);

  // Cute round yellow Dragoon bird buddy hovering by left shoulder!
  const bx = -20;
  const by = -11 + Math.sin(t * 4.5) * 2.2;
  ellipse(ctx, bx - 4, by + wingFlap * 0.4, 3.2, 1.8, goldBright);
  ellipse(ctx, bx, by, 5.2, 4.5, goldBright);
  poly(ctx, [[bx + 4, by], [bx + 8, by + 1], [bx + 4, by + 3]], '#f97316', '#0d111b', 0.9);
  px(ctx, bx + 1, by - 2, 1, 2, '#0d111b');
  px(ctx, bx - 1, by - 5, 2, 2, purpleBright);

  // Gleaming Golden Trophy Cup raised aloft in sculpted right hand!
  const tx = 19;
  const ty = -11 + bob;
  vbox(ctx, tx - 3, ty + 8, 6, 3, leather);
  px(ctx, tx - 1, ty + 4, 2, 4, gold);
  poly(ctx, [[tx - 5, ty - 5], [tx + 5, ty - 5], [tx + 3, ty + 4], [tx - 3, ty + 4]], sh ? '#ef4444' : goldBright);
  line(ctx, tx - 5, ty - 3, tx - 7, ty, gold, 1.4);
  line(ctx, tx + 5, ty - 3, tx + 7, ty, gold, 1.4);
  px(ctx, tx - 3, ty - 3, 2, 5, '#ffffff');
  drawFourPointStar(ctx, tx + 5, ty - 7, 2.8, '#ffffff');

  // Feathery blonde-to-violet back bob tail
  poly(
    ctx,
    [
      [-11, -21 + bob],
      [11, -21 + bob],
      [14 + sway * 0.5, -2 + bob],
      [11 + sway * 0.8, 7 + bob],
      [-11 + sway * 0.4, 6 + bob],
      [-14, -4 + bob],
    ],
    purple,
  );
  poly(ctx, [[-10, -21 + bob], [10, -21 + bob], [11, -6 + bob], [-11, -6 + bob]], goldHair, null);

  // Sculpted curvy thighs, purple/gold garter strap & combat boots (flush y = 25)
  poly(ctx, [[-10, 8 + bob * 0.4], [-2, 8 + bob * 0.4], [-3, 15], [-11, 15]], skin);
  px(ctx, -9, 10 + bob * 0.3, 2, 4, skinHi);
  px(ctx, -4, 10 + bob * 0.3, 1, 4, skinShade);
  px(ctx, -11, 11 + bob * 0.3, 8, 1, purple);
  px(ctx, -8, 11 + bob * 0.3, 2, 1, goldBright);
  poly(ctx, [[2, 8 + bob * 0.4], [10, 8 + bob * 0.4], [11, 15], [3, 15]], skin);
  px(ctx, 7, 10 + bob * 0.3, 2, 4, skinHi);
  px(ctx, 3, 10 + bob * 0.3, 1, 4, skinShade);

  vbox(ctx, -11, 18, 7, 7, '#161522');
  vbox(ctx, 4, 18, 7, 7, '#161522');
  px(ctx, -11, 19, 7, 2, goldBright);
  px(ctx, 4, 19, 7, 2, goldBright);
  px(ctx, -11, 24, 7, 1, purpleBright);
  px(ctx, 4, 24, 7, 1, purpleBright);

  // Curvy dark tactical shorts + brown leather utility bandolier belt + TOMATO pin!
  poly(
    ctx,
    [
      [-7, 1 + bob * 0.7],
      [7, 1 + bob * 0.7],
      [12, 6 + bob * 0.4],
      [10, 10 + bob * 0.4],
      [1, 9 + bob * 0.4],
      [-1, 9 + bob * 0.4],
      [-10, 10 + bob * 0.4],
      [-12, 6 + bob * 0.4],
    ],
    '#1b182a',
  );
  px(ctx, -8, 1 + bob * 0.7, 16, 3, leather);
  vbox(ctx, -2, 1 + bob * 0.7, 4, 3, goldBright);
  vbox(ctx, -12, 3 + bob * 0.6, 5, 5, purple);
  // Iconic cheeky sentient red TOMATO lore pin tucked on hip pouch!
  ellipse(ctx, -9.5, 5.5 + bob * 0.6, 2.0, 1.8, '#ef4444', '#0d111b', 0.6);
  px(ctx, -10, 3.8 + bob * 0.6, 2, 1, '#22c55e');

  // Narrow waist peek + bombastic hourglass white/teal striped crop tank + purple moto vest!
  poly(ctx, [[-5, -2 + bob], [5, -2 + bob], [6, 1 + bob * 0.7], [-6, 1 + bob * 0.7]], skin);
  poly(
    ctx,
    [
      [-8, -10 + bob],
      [8, -10 + bob],
      [10, -5 + bob],
      [6, -1 + bob],
      [-6, -1 + bob],
      [-10, -5 + bob],
    ],
    white,
  );
  if (!isBack) {
    // Sculpted hourglass bust in canon white & teal-striped crop tank!
    ellipse(ctx, -4.1, -5.5 + bob, 4.8, 4.1, white, '#0d111b', 0.9);
    ellipse(ctx, 4.1, -5.5 + bob, 4.8, 4.1, white, '#0d111b', 0.9);
    px(ctx, -7, -5 + bob, 6, 1, tealStripe);
    px(ctx, 1, -5 + bob, 6, 1, tealStripe);
    px(ctx, -7, -3 + bob, 6, 1, tealStripe);
    px(ctx, 1, -3 + bob, 6, 1, tealStripe);
    px(ctx, -6, -8 + bob, 3, 1, '#ffffff');
    px(ctx, 3, -8 + bob, 3, 1, '#ffffff');
    // Cropped royal-purple bounty-hunter vest w/ gold lapel trim & leather strap
    poly(ctx, [[-12, -10 + bob], [-6, -10 + bob], [-6, -1 + bob], [-11, -1 + bob]], purple);
    poly(ctx, [[12, -10 + bob], [6, -10 + bob], [6, -1 + bob], [11, -1 + bob]], purple);
    px(ctx, -7, -9 + bob, 1.5, 8, goldBright);
    px(ctx, 5.5, -9 + bob, 1.5, 8, goldBright);
    line(ctx, -6, -10 + bob, 5, -1 + bob, leather, 1.6);
  } else {
    poly(ctx, [[-12, -10 + bob], [12, -10 + bob], [9, -1 + bob], [-9, -1 + bob]], purple);
    poly(ctx, [[-7, -6 + bob], [0, -2 + bob], [7, -6 + bob], [5, -1 + bob], [-5, -1 + bob]], goldBright);
  }

  // Sculpted dynamic arms (viewer right raised toward trophy!)
  poly(ctx, [[-10, -9 + bob], [-15, -4 + bob], [-14, 3 + bob], [-10, 2 + bob]], skin);
  poly(ctx, [[10, -9 + bob], [17, -6 + bob], [18, -1 + bob], [13, 0 + bob]], skin);
  px(ctx, -14, 1 + bob, 4, 1, leather);
  px(ctx, 14, -4 + bob, 3, 1, leather);

  // Neck + sculpted head
  px(ctx, -2, -11.5 + bob, 4, 3.5, skinShade);
  ellipse(ctx, 0, -18 + bob, 8.2, 7.8, skin);

  // Signature twin feathery ahoge bouncing atop golden hair!
  poly(ctx, [[-3, -27 + bob], [-1, -35 + bob], [2, -28 + bob]], goldHair);
  poly(ctx, [[1, -27 + bob], [5, -34 + bob], [6, -26 + bob]], goldHair);
  poly(
    ctx,
    [
      [-10, -19 + bob],
      [-9, -26 + bob],
      [-2, -28.5 + bob],
      [6, -27.5 + bob],
      [10, -24 + bob],
      [10, -19 + bob],
      [5, -21 + bob],
      [-5, -21 + bob],
    ],
    goldHair,
  );
  px(ctx, -6, -26 + bob, 11, 1.5, goldHairHi);
  // Slanted stylish violet bounty-hunter sunglasses perched across brow
  vbox(ctx, -8, -24.5 + bob, 7, 4, purpleBright);
  vbox(ctx, 1, -24.5 + bob, 7, 4, purpleBright);
  px(ctx, -1, -23.5 + bob, 2, 1, goldBright);
  px(ctx, -7, -23.5 + bob, 3, 1, '#ffffff');
  px(ctx, 2, -23.5 + bob, 3, 1, '#ffffff');

  if (isBack) {
    poly(
      ctx,
      [
        [-9, -22 + bob],
        [9, -22 + bob],
        [11 + sway * 0.5, 2 + bob],
        [6 + sway * 0.8, 9 + bob],
        [-6 + sway * 0.5, 9 + bob],
        [-11, 2 + bob],
      ],
      goldHair,
    );
    poly(ctx, [[-9, 1 + bob], [9, 1 + bob], [6 + sway * 0.8, 9 + bob], [-6 + sway * 0.5, 9 + bob]], purple, null);
    px(ctx, -5, -18 + bob, 10, 2, goldHairHi);
  } else {
    // Winged liner + bright mischievous violet-gold anime eyes + cocky fang grin!
    line(ctx, -7, -19 + bob, -2, -18.5 + bob, '#0d111b', 1.8);
    line(ctx, 2, -18.5 + bob, 7, -19 + bob, '#0d111b', 1.8);
    px(ctx, -5.5, -18 + bob, 3.5, 3.5, purpleBright);
    px(ctx, 2, -18 + bob, 3.5, 3.5, purpleBright);
    px(ctx, -5.5, -15.5 + bob, 3.5, 1, goldBright);
    px(ctx, 2, -15.5 + bob, 3.5, 1, goldBright);
    px(ctx, -5.2, -17.8 + bob, 1.4, 1.4, '#ffffff');
    px(ctx, 2.2, -17.8 + bob, 1.4, 1.4, '#ffffff');
    px(ctx, -6.5, -14 + bob, 2.4, 1.2, 'rgba(253, 164, 175, 0.55)');
    px(ctx, 4.1, -14 + bob, 2.4, 1.2, 'rgba(253, 164, 175, 0.55)');
    poly(ctx, [[-3.5, -13.5 + bob], [3.5, -13.5 + bob], [2.5, -10.5 + bob], [-2.5, -10.5 + bob]], '#be123c', '#0d111b', 0.7);
    px(ctx, -2.5, -13.5 + bob, 5, 1, '#ffffff');
    px(ctx, 2, -13.5 + bob, 1, 1.5, '#ffffff');
  }

  drawFourPointStar(ctx, -18, -22 + spark * 0.5, 2.2, goldBright);
  drawFourPointStar(ctx, 23, -24 - spark * 0.5, 2.4, purpleBright);
}

// ---------------------------------------------------------------------------
// 5. IRONMOUSE (UPGRADED) — Pink Demoness of High Notes
//    (Batch 10 overhaul w/ articulated bat wings, drill twin-tails, curvy
//     plum/magenta corset silhouette, bell choker, mic & frost-demon shiny)
// ---------------------------------------------------------------------------
export function drawIronmouseUpgraded(
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void {
  const flt = Math.sin(t * 3.8) * 1.8;
  const flap = Math.sin(t * 5.0) * 3.0;
  const sway = Math.sin(t * 2.4) * 1.4;
  const sh = pal.shiny;

  const skin = '#fde4ee';
  const skinShade = '#e3b3c8';
  const hair = sh ? '#7dd3fc' : '#f472b6';
  const hairDeep = sh ? '#0284c7' : '#db2777';
  const hairHi = sh ? '#e0f2fe' : '#fbcfe8';
  const velvet = sh ? '#1e3a8a' : '#581c87';
  const velvetDeep = sh ? '#172554' : '#3b0764';
  const accent = sh ? '#38bdf8' : '#ec4899';
  const cream = '#fdf2f8';
  const gold = '#fde047';
  const horn = '#18181b';

  groundShadow(ctx, 23, 5.8, 26, accent);
  glowAura(ctx, 0, -4 + flt, 30, accent, 0.22);

  // Sinuous spade-tipped demon tail sweeping gracefully behind
  line(ctx, 6, 8 + flt, 18 + sway, 13 + flt * 0.5, hairDeep, 2.2);
  line(ctx, 18 + sway, 13 + flt * 0.5, 24 + sway * 1.2, 4 + flt * 0.3, hairDeep, 2.0);
  poly(
    ctx,
    [
      [24 + sway * 1.2, 0 + flt * 0.3],
      [28 + sway * 1.2, 4 + flt * 0.3],
      [24 + sway * 1.2, 7 + flt * 0.3],
      [20 + sway * 1.2, 4 + flt * 0.3],
    ],
    accent,
  );

  // Wide articulated scalloped bat-demon wings with bone ribs
  poly(
    ctx,
    [
      [-6, -6 + flt],
      [-28, -20 + flt + flap * 0.6],
      [-31, -4 + flt + flap],
      [-22, -2 + flt + flap * 0.5],
      [-18, 6 + flt + flap * 0.4],
      [-11, 2 + flt],
    ],
    velvet,
  );
  line(ctx, -8, -5 + flt, -27, -18 + flt + flap * 0.6, '#0d111b', 1.4);
  line(ctx, -18, -11 + flt + flap * 0.3, -24, -3 + flt + flap * 0.6, hairDeep, 1.0);
  line(ctx, -14, -7 + flt, -17, 4 + flt + flap * 0.3, hairDeep, 1.0);

  poly(
    ctx,
    [
      [6, -6 + flt],
      [28, -20 + flt + flap * 0.6],
      [31, -4 + flt + flap],
      [22, -2 + flt + flap * 0.5],
      [18, 6 + flt + flap * 0.4],
      [11, 2 + flt],
    ],
    velvet,
  );
  line(ctx, 8, -5 + flt, 27, -18 + flt + flap * 0.6, '#0d111b', 1.4);
  line(ctx, 18, -11 + flt + flap * 0.3, 24, -3 + flt + flap * 0.6, hairDeep, 1.0);
  line(ctx, 14, -7 + flt, 17, 4 + flt + flap * 0.3, hairDeep, 1.0);

  // Floating delicate broken halo crown
  ctx.save();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -32 + flt * 0.7, 9.5, 2.5, 0, 0.25, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Legs, sheer thigh-highs & heeled lace boots
  vbox(ctx, -6, 12 + flt * 0.2, 4, 9, skinShade);
  vbox(ctx, 2, 12 + flt * 0.2, 4, 9, skin);
  vbox(ctx, -6, 13 + flt * 0.2, 4, 5, '#18181b');
  vbox(ctx, 2, 13 + flt * 0.2, 4, 5, '#18181b');
  vbox(ctx, -7, 19 + flt * 0.2, 5, 6, velvetDeep);
  vbox(ctx, 2, 19 + flt * 0.2, 5, 6, velvetDeep);
  px(ctx, -6, 20 + flt * 0.2, 3, 1, accent);
  px(ctx, 3, 20 + flt * 0.2, 3, 1, accent);

  // Layered scalloped gothic-lolita ruffled skirt
  poly(
    ctx,
    [
      [-7, 1 + flt],
      [7, 1 + flt],
      [18, 13 + flt * 0.5],
      [-18, 13 + flt * 0.5],
    ],
    velvetDeep,
  );
  poly(
    ctx,
    [
      [-6, 1 + flt],
      [6, 1 + flt],
      [15, 11 + flt * 0.5],
      [-15, 11 + flt * 0.5],
    ],
    velvet,
    null,
  );
  for (let x = -15; x <= 13; x += 4) {
    px(ctx, x, 11 + flt * 0.5, 3, 2, cream);
  }
  px(ctx, -12, 9 + flt * 0.5, 24, 1, accent);

  // Curvy hourglass plum-velvet & magenta fitted corset bodice
  poly(
    ctx,
    [
      [-7, -9 + flt],
      [7, -9 + flt],
      [10, -4 + flt],
      [6, 2 + flt],
      [-6, 2 + flt],
      [-10, -4 + flt],
    ],
    velvet,
  );
  if (!isBack) {
    // Sculpted fuller bust contours with soft cream lace trim & magenta keylight rim
    ellipse(ctx, -4.0, -4.2 + flt, 4.4, 3.7, accent, '#0d111b', 0.9);
    ellipse(ctx, 4.0, -4.2 + flt, 4.4, 3.7, accent, '#0d111b', 0.9);
    px(ctx, -7, -2 + flt, 6, 1, velvetDeep);
    px(ctx, 1, -2 + flt, 6, 1, velvetDeep);
    px(ctx, -6, -7 + flt, 4, 1, cream);
    px(ctx, 2, -7 + flt, 4, 1, cream);
    px(ctx, -1, -6 + flt, 2, 2, gold);
    // Heart-cutout skin peek + center lacing
    poly(ctx, [[-4, -9 + flt], [4, -9 + flt], [2, -7 + flt], [-2, -7 + flt]], skin, null);
    line(ctx, 0, -2 + flt, 0, 2 + flt, cream, 1.0);
  } else {
    // Back satin waist bow + corset lacing
    px(ctx, -2, -6 + flt, 4, 8, accent);
    for (let y = -5; y <= 0; y += 2) px(ctx, -2, y + flt, 4, 1, cream);
    poly(ctx, [[-2, 2 + flt], [-9, -1 + flt], [-8, 5 + flt]], accent);
    poly(ctx, [[2, 2 + flt], [9, -1 + flt], [8, 5 + flt]], accent);
    vbox(ctx, -1, 1 + flt, 2, 2, gold);
  }

  // Puff shoulder frills & slender arms (left holding floating rose-gold mic!)
  ellipse(ctx, -10, -7 + flt, 3.0, 2.5, velvetDeep);
  ellipse(ctx, 10, -7 + flt, 3.0, 2.5, velvetDeep);
  line(ctx, -10, -5 + flt, -14, 1 + flt, skin, 2.6);
  line(ctx, 10, -5 + flt, 14, 1 + flt, skin, 2.6);
  // Floating rose-gold stage mic
  line(ctx, -14, 1 + flt, -18, -5 + flt, '#18181b', 2.0);
  ellipse(ctx, -19, -7 + flt, 2.6, 3.0, gold);
  px(ctx, -20, -8 + flt, 1, 2, '#fff');

  // Neck + gold bell collar choker
  px(ctx, -2, -11 + flt, 4, 3, skinShade);
  px(ctx, -3, -10 + flt, 6, 1, '#18181b');
  vbox(ctx, -1, -9 + flt, 2, 2, gold);

  // Twin bouncy drill-curl twin-tails cascading outside shoulders
  for (const side of [-1, 1] as const) {
    poly(
      ctx,
      [
        [side * 9, -23 + flt],
        [side * 16 + sway * 0.3, -16 + flt],
        [side * 20 + sway * 0.5, -5 + flt],
        [side * 17 + sway * 0.7, 8 + flt],
        [side * 12 + sway * 0.4, 3 + flt],
        [side * 11, -12 + flt],
      ],
      hair,
    );
    // Drill spiral shadow ribs
    px(ctx, side * 14 + sway * 0.4 - 1, -12 + flt, 4, 1, hairDeep);
    px(ctx, side * 15 + sway * 0.5 - 1, -6 + flt, 4, 1, hairDeep);
    px(ctx, side * 14 + sway * 0.6 - 1, 0 + flt, 4, 1, hairDeep);
    px(ctx, side * 13 + sway * 0.3 - 1, -16 + flt, 3, 1, hairHi);
  }

  // Sculpted head
  ellipse(ctx, 0, -17 + flt, 8.8, 8.4, skin);

  // Lush bubble-gum pink crown + sweeping side bangs
  poly(
    ctx,
    [
      [-10, -18 + flt],
      [-9, -25 + flt],
      [-3, -28 + flt],
      [4, -28 + flt],
      [10, -25 + flt],
      [10, -18 + flt],
      [5, -21 + flt],
      [-5, -21 + flt],
    ],
    hair,
  );
  px(ctx, -6, -25 + flt, 12, 1, hairHi);
  // Tiny gold-and-pink heart hairclips
  px(ctx, -7, -23 + flt, 3, 2, gold);
  px(ctx, 5, -23 + flt, 3, 2, accent);

  // Sculpted curved obsidian demon horns peeking through hair
  poly(ctx, [[-8, -24 + flt], [-13, -34 + flt], [-7, -29 + flt], [-4, -25 + flt]], horn);
  poly(ctx, [[8, -24 + flt], [13, -34 + flt], [7, -29 + flt], [4, -25 + flt]], horn);
  px(ctx, -11, -31 + flt, 2, 2, hairDeep);
  px(ctx, 10, -31 + flt, 2, 2, hairDeep);

  if (isBack) {
    // Rich twin-tail back crown + glowing wing-root crest
    poly(
      ctx,
      [
        [-9, -22 + flt],
        [9, -22 + flt],
        [10, -10 + flt],
        [-10, -10 + flt],
      ],
      hair,
    );
    px(ctx, -6, -19 + flt, 12, 2, hairHi);
    px(ctx, -5, -13 + flt, 10, 2, hairDeep);
  } else {
    // Expressive large luminous magenta-violet eyes, dual catchlights & playful fang smirk
    px(ctx, -6, -18 + flt, 4, 1, '#1e1b2e');
    px(ctx, 2, -18 + flt, 4, 1, '#1e1b2e');
    px(ctx, -5, -17 + flt, 3, 4, hairDeep);
    px(ctx, 2, -17 + flt, 3, 4, hairDeep);
    px(ctx, -5, -14 + flt, 3, 1, mix(accent, '#fff', 0.45));
    px(ctx, 2, -14 + flt, 3, 1, mix(accent, '#fff', 0.45));
    px(ctx, -5, -17 + flt, 1, 1, '#fff');
    px(ctx, 2, -17 + flt, 1, 1, '#fff');
    px(ctx, -6, -13 + flt, 2, 1, '#fda4af');
    px(ctx, 4, -13 + flt, 2, 1, '#fda4af');
    poly(ctx, [[-3, -12 + flt], [3, -12 + flt], [2, -10 + flt], [-2, -10 + flt]], '#be123c', null);
    px(ctx, 1, -12 + flt, 1, 1, '#fff'); // tiny playful fang
  }

  // Rising opera sparkle notes
  const nY = (t * 10) % 12;
  drawFourPointStar(ctx, -23, -18 - nY * 0.35, 2.2, hairHi);
  drawFourPointStar(ctx, 23, -14 - ((nY + 5) % 12) * 0.35, 2.4, gold);
}

export const BESPOKE_SPRITES_BATCH10: Record<string, BespokeSpriteDrawer> = {
  pokimane: drawPokimane,
  emiru: drawEmiru,
  fuslie: drawFuslie,
  dokibird: drawDokibird,
};
