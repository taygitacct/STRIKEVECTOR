/**
 * Bespoke sprite — `sodapop`
 * Effervescent aluminium can-creature: env-mapped chrome chassis with a
 * painted label band, tapered neck + pull tab, erupting foam crown, bent
 * straw antenna, bottle-cap boots and rising CO2 bubbles.
 * Front: emissive visor eyes. Back: barcode panel, can seam and hologram.
 */
import {
  adj,
  ell,
  glow,
  groundShadow,
  mix,
  metalBox,
  poly,
  px,
  vbox,
  type BespokeSpriteDrawer,
  type ExtraSpritePalette,
} from './_shared';

export const drawSodapop: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const cy = Math.sin(t * 2.2) * 1.2;
  const ink = '#0d111b';

  const chrome = pal.shiny ? '#cfe6ff' : '#d9dee7';
  const chromeDark = adj(chrome, 0.58);
  const chromeLite = mix(chrome, '#ffffff', 0.62);
  const paint = pal.shiny ? '#12c98d' : '#d8342f';
  const paintDark = adj(paint, 0.48, -8);
  const paintLite = mix(paint, '#ffffff', 0.55);
  const foam = pal.shiny ? '#e9fff8' : '#fff1cc';
  const foamDeep = mix(foam, '#8fb4d8', 0.45);
  const neon = pal.shiny ? '#5cf7c6' : '#ffc93c';

  groundShadow(ctx, 24, 30);

  // ---- bottle-cap boots + shin struts ---------------------------------
  for (let s = -1; s <= 1; s += 2) {
    const bx = s * 8;
    vbox(ctx, bx - 2, 13, 4, 6, adj(chrome, 0.78));
    vbox(ctx, bx - 5, 17, 10, 8, chromeDark);
    for (let i = 0; i < 5; i += 1) px(ctx, bx - 4 + i * 2, 21, 1, 4, ink);
    px(ctx, bx - 5, 18, 10, 1, chromeLite);
    px(ctx, bx - 4, 20, 3, 2, neon);
  }

  // ---- tapered base + chrome chassis ----------------------------------
  poly(ctx, [[-11, 5 + cy], [11, 5 + cy], [8, 14 + cy], [-8, 14 + cy]], chromeDark);
  metalBox(ctx, -12, -18 + cy, 24, 24, chrome);
  px(ctx, -12, -5 + cy, 24, 1, adj(chrome, 0.42));

  // ---- painted label band ---------------------------------------------
  vbox(ctx, -12, -4 + cy, 24, 10, paint);
  poly(ctx, [[-12, 5 + cy], [-6, -3 + cy], [-2, -3 + cy], [-8, 5 + cy]], paintLite);
  poly(ctx, [[2, 5 + cy], [8, -3 + cy], [12, -3 + cy], [6, 5 + cy]], paintLite);
  for (let i = 0; i < 6; i += 1) px(ctx, -11 + i * 4, -3 + cy, 2, 1, paintDark);

  // ---- visor / face ----------------------------------------------------
  if (!isBack) {
    vbox(ctx, -10, -15 + cy, 20, 9, ink);
    px(ctx, -10, -15 + cy, 20, 1, chromeLite);
    const blink = Math.sin(t * 1.3) > 0.93 ? 0.3 : 1;
    for (let s = -1; s <= 1; s += 2) {
      const ex = s * 5;
      ell(ctx, ex, -10 + cy, 3.2, 2.6 * blink, neon);
      px(ctx, ex - 1, -12 + cy, 2, 1, '#ffffff');
      poly(
        ctx,
        [
          [ex - s * 3, -14 + cy],
          [ex + s * 3, -13 + cy],
          [ex + s * 3, -12 + cy],
          [ex - s * 3, -13 + cy],
        ],
        paintDark,
      );
    }
    glow(ctx, 0, -10 + cy, 13, neon);
  } else {
    // barcode panel + can seam + shiny hologram
    for (let i = 0; i < 9; i += 1) {
      px(ctx, -9 + i * 2, -2 + cy, i % 3 === 0 ? 2 : 1, 7, ink);
    }
    px(ctx, 0, -17 + cy, 1, 30, chromeDark);
    ell(ctx, 0, -10 + cy, 5, 4, mix(paint, neon, 0.5));
    ell(ctx, -1, -11 + cy, 2, 1.4, '#ffffff');
  }

  // ---- rivets ----------------------------------------------------------
  for (let s = -1; s <= 1; s += 2) {
    px(ctx, s * 10, -17 + cy, 2, 2, chromeLite);
    px(ctx, s * 10, 3 + cy, 2, 2, chromeLite);
  }

  // ---- neck, rim, pull tab --------------------------------------------
  poly(ctx, [[-9, -18 + cy], [9, -18 + cy], [7, -24 + cy], [-7, -24 + cy]], adj(chrome, 1.05));
  ell(ctx, 0, -24 + cy, 8, 3, chromeLite);
  ell(ctx, 0, -24 + cy, 5, 1.6, ink);
  vbox(ctx, 2, -26 + cy, 6, 2, adj(chrome, 0.9));
  px(ctx, 3, -26 + cy, 4, 1, '#ffffff');

  // ---- foam crown ------------------------------------------------------
  const f = Math.sin(t * 3.1);
  ell(ctx, 0, -27 + cy, 12, 5, foamDeep);
  ell(ctx, -6, -30 + cy + f, 8, 5, foam);
  ell(ctx, 6, -31 + cy - f, 7, 4.5, foam);
  ell(ctx, 0, -34 + cy + f * 0.6, 6, 4, mix(foam, '#ffffff', 0.35));
  ell(ctx, -3, -37 + cy, 3.2, 2.4, '#ffffff');
  poly(ctx, [[-11, -26 + cy], [-8, -26 + cy], [-9, -18 + cy], [-12, -19 + cy]], foamDeep);
  poly(ctx, [[9, -26 + cy], [12, -26 + cy], [12, -20 + cy], [9, -18 + cy]], foamDeep);

  // ---- straw antenna ---------------------------------------------------
  poly(ctx, [[3, -24 + cy], [7, -24 + cy], [11, -34 + cy], [7, -35 + cy]], paint);
  poly(ctx, [[8, -34 + cy], [12, -35 + cy], [19, -32 + cy], [18, -29 + cy]], paintLite);
  ell(ctx, 19, -30.5 + cy, 2.2, 2.2, neon);
  glow(ctx, 19, -30 + cy, 8, neon);

  // ---- foam-glove arms --------------------------------------------------
  for (let s = -1; s <= 1; s += 2) {
    const swing = Math.sin(t * 2.2 + s) * 1.6;
    poly(
      ctx,
      [
        [s * 11, -6 + cy],
        [s * 17, -3 + cy + swing],
        [s * 17, 1 + cy + swing],
        [s * 11, -1 + cy],
      ],
      adj(chrome, 0.85),
    );
    ell(ctx, s * 19, -1 + cy + swing, 4, 4, foam);
    px(ctx, s * 19 - 2, -3 + cy + swing, 3, 1, neon);
  }

  // ---- rising CO2 bubbles ----------------------------------------------
  for (let i = 0; i < 5; i += 1) {
    const ph = (t * 0.35 + i * 0.21) % 1;
    const bx = -11 + i * 5 + Math.sin(t * 2 + i) * 2;
    const by = -32 + cy - ph * 6;
    const a = 1 - ph;
    ctx.save();
    ctx.globalAlpha = 0.2 + a * 0.55;
    ell(ctx, bx, by, 1.2 + a * 1.4, 1.2 + a * 1.4, mix(foam, '#ffffff', 0.45));
    ctx.restore();
  }
};
