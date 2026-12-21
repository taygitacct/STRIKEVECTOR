import {
  groundShadow,
  glow,
  metalBox,
  vbox,
  poly,
  px,
  adj,
  mix,
  ell,
} from './_shared';
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';

/**
 * TIDEWRAITH — a wraith knotted from a cresting wave: tapered hood with
 * slanted ember eyes, layered surge bands, twin crest fins, a curling
 * ribbon tail and rising foam. Back view seals the hood with a foam spiral.
 * Shiny: violet undertow with gold eyes. 68x66 bbox, anchor (0,26).
 */
export const drawTidewraith: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const deep = pal.shiny ? '#2a1150' : '#0e2b46';
  const mid = pal.shiny ? '#6b2f9e' : '#1c6c90';
  const lite = pal.shiny ? '#b56ceb' : '#43bbdc';
  const foam = pal.shiny ? '#f4dcff' : '#dcfbff';
  const eye = pal.shiny ? '#ffd166' : '#9dfff0';
  const brass = pal.shiny ? '#ffe9a8' : '#c9a24a';

  const b = Math.sin(t * 2.1) * 1.3;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);
  const dir = isBack ? -1 : 1;

  groundShadow(ctx, 24, 0.24);
  glow(ctx, 0, -8 + b, 22, lite, 0.08 + pulse * 0.05);

  // ---- curling ribbon tail ----
  const tw = Math.sin(t * 2.0 + 1.1) * 2.4;
  poly(
    ctx,
    [
      [dir * 2, 15 + b],
      [dir * 12, 18 + b],
      [dir * 21, 15 + tw],
      [dir * 28, 7 + tw],
      [dir * 30, -2 + tw * 1.3],
      [dir * 26, 0 + tw * 1.3],
      [dir * 23, 9 + tw],
      [dir * 14, 12 + b],
      [dir * 2, 10 + b],
    ],
    mix(mid, deep, 0.2),
    '#0d111b',
    1.6,
  );
  px(ctx, dir * 12, 16 + b, 10, 1, mix(foam, mid, 0.45));
  ell(ctx, dir * 29, -1 + tw * 1.2, 3, 3.4, foam);

  // ---- crest fins ----
  const fin = (sx: number): void => {
    const f = Math.sin(t * 2.6 + sx * 1.4) * 2.2;
    poly(
      ctx,
      [
        [sx * 10, -8 + b],
        [sx * 19, -20 + b + f],
        [sx * 24, -8 + b + f],
        [sx * 17, 2 + b],
        [sx * 10, 0 + b],
      ],
      mix(lite, deep, 0.25),
      '#0d111b',
      1.5,
    );
    px(ctx, sx * 16 - 1, -13 + b + f * 0.6, 2, 11, mix(foam, lite, 0.35));
    px(ctx, sx * 20 - 1, -14 + b + f * 0.8, 1, 7, mix(foam, lite, 0.55));
  };
  fin(-1);
  fin(1);

  // ---- layered surge bands ----
  const band = (i: number, y: number, w: number, col: string): void => {
    const o = Math.sin(t * 2.4 + i * 0.85) * 1.8;
    poly(
      ctx,
      [
        [-w + o, y + 4],
        [-w * 0.6 + o, y - 5],
        [w * 0.6 + o, y - 4],
        [w + o, y + 3],
        [w * 0.7 + o, y + 9],
        [-w * 0.7 + o, y + 9],
      ],
      col,
      '#0d111b',
      1.5,
    );
    px(ctx, -w * 0.55 + o, y - 4, Math.round(w * 1.1), 1, mix(col, foam, 0.5));
    px(ctx, -w * 0.7 + o, y + 8, Math.round(w * 1.4), 1, adj(col, 0.6));
  };
  band(0, -6 + b, 12, mid);
  band(1, 1 + b, 15, mix(mid, lite, 0.15));
  band(2, 8 + b, 16, mid);
  band(3, 14 + b, 13, mix(mid, deep, 0.3));

  // ---- throat clasp ----
  metalBox(ctx, -7, -3 + b, 14, 4, brass);
  vbox(ctx, -10, -4 + b, 3, 5, brass);
  vbox(ctx, 7, -4 + b, 3, 5, brass);
  px(ctx, -1, -3 + b, 2, 4, adj(brass, 0.5));

  // ---- hood ----
  poly(
    ctx,
    [
      [0, -34 + b],
      [-8, -24 + b],
      [-13, -10 + b],
      [-9, -2 + b],
      [9, -2 + b],
      [13, -10 + b],
      [8, -24 + b],
    ],
    mid,
    '#0d111b',
    2,
  );
  poly(
    ctx,
    [
      [0, -30 + b],
      [-6, -20 + b],
      [-9, -8 + b],
      [9, -8 + b],
      [6, -20 + b],
    ],
    mix(mid, deep, 0.4),
    '',
  );
  poly(
    ctx,
    [
      [-9, -16 + b],
      [0, -23 + b],
      [9, -16 + b],
      [0, -19 + b],
    ],
    lite,
    '',
  );

  if (!isBack) {
    // ---- face void + ember eyes ----
    poly(
      ctx,
      [
        [0, -25 + b],
        [-7, -16 + b],
        [-5, -6 + b],
        [5, -6 + b],
        [7, -16 + b],
      ],
      deep,
      '',
    );
    glow(ctx, 0, -14 + b, 15, eye, 0.16 + pulse * 0.16);
    poly(
      ctx,
      [
        [-8, -18 + b],
        [-2, -15 + b],
        [-2, -11 + b],
        [-8, -13 + b],
      ],
      eye,
      '',
    );
    poly(
      ctx,
      [
        [8, -18 + b],
        [2, -15 + b],
        [2, -11 + b],
        [8, -13 + b],
      ],
      eye,
      '',
    );
    px(ctx, -6, -16 + b, 2, 1, foam);
    px(ctx, 4, -16 + b, 2, 1, foam);
    px(ctx, -2, -8 + b, 4, 1, mix(foam, deep, 0.35));
  } else {
    // ---- sealed foam spiral sigil ----
    for (let i = 0; i < 14; i += 1) {
      const a = i * 0.62 + t * 0.8;
      const r = 1.4 + i * 0.6;
      px(
        ctx,
        Math.cos(a) * r - 1,
        -14 + b + Math.sin(a) * r - 1,
        2,
        2,
        mix(foam, mid, 0.15 + i * 0.05),
      );
    }
    poly(
      ctx,
      [
        [-4, -6 + b],
        [4, -6 + b],
        [2, 2 + b],
        [-2, 2 + b],
      ],
      deep,
      '#0d111b',
      1.3,
    );
  }

  // ---- rising foam ----
  for (let i = 0; i < 7; i += 1) {
    const ph = (t * 0.55 + i / 7) % 1;
    const dx = Math.sin(i * 2.3 + t * 0.6) * 21;
    const dy = 20 - ph * 50;
    ctx.globalAlpha = 0.85 * (1 - ph);
    px(ctx, dx, dy + b, 2, 2, foam);
    ctx.globalAlpha = 1;
  }
};
