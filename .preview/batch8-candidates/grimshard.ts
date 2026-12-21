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
 * GRIMSHARD — a levitating obsidian monolith with a molten rune heart,
 * plated collar blades, ground claws and four orbiting shard-blades.
 * Front: ember eye-slit + cracked core lattice. Back: sealed sigil ring + spine vents.
 * Shiny: violet glass-obsidian shell with cyan runes. 68x66 bbox, anchor (0,26).
 */
export const drawGrimshard: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const obs = pal.shiny ? '#2b2158' : '#161b28';
  const obsLit = pal.shiny ? '#6d5bc8' : '#3d4864';
  const obsDark = adj(obs, 0.55);
  const rune = pal.shiny ? '#7ff0ff' : '#ff8a34';
  const runeHot = mix(rune, '#ffffff', 0.62);
  const runeDeep = adj(rune, 0.4);
  const steel = pal.shiny ? '#dce9ff' : '#96a1b8';

  const b = Math.sin(t * 2.3) * 1.4;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  const spin = t * 1.3;

  groundShadow(ctx, 26 + pulse * 3, 0.26);
  glow(ctx, 0, -4 + b, 24, rune, 0.08 + pulse * 0.06);

  const shardBlade = (cx: number, cy: number, s: number, tilt: number, lit: number): void => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    poly(
      ctx,
      [
        [0, -8 * s],
        [3.4 * s, -1 * s],
        [1.5 * s, 8 * s],
        [-1.5 * s, 8 * s],
        [-3.4 * s, -1 * s],
      ],
      mix(obs, steel, lit),
      '#0d111b',
      1.4,
    );
    px(ctx, -1, -4 * s, 2, 9 * s, mix(rune, '#0d111b', 0.6 - pulse * 0.25));
    ctx.restore();
  };

  // ---- orbiting debris: back half ----
  for (let i = 0; i < 4; i += 1) {
    const a = spin + (i * Math.PI) / 2;
    const d = Math.sin(a);
    if (d >= 0) continue;
    shardBlade(Math.cos(a) * 24, -10 + d * 6 + b * 0.5, 0.7 + d * 0.1, a * 0.5, 0.3);
  }

  // ---- ground claws gripping the shard bed ----
  const claw = (sx: number): void => {
    poly(
      ctx,
      [
        [sx * 4, 11 + b],
        [sx * 12, 9 + b],
        [sx * 15, 24],
        [sx * 9, 22],
        [sx * 5, 15],
      ],
      obsDark,
      '#0d111b',
      1.6,
    );
    px(ctx, sx * 9 - 1, 15 + b * 0.4, 2, 6, runeDeep);
  };
  claw(-1);
  claw(1);

  // ---- monolith body: tapered obelisk with three facets ----
  const top = -36 + b;
  poly(
    ctx,
    [
      [-12, 14 + b],
      [12, 14 + b],
      [10, -16 + b],
      [0, top],
      [-10, -16 + b],
    ],
    obs,
    '#0d111b',
    2,
  );
  poly(
    ctx,
    [
      [2, 14 + b],
      [12, 14 + b],
      [10, -16 + b],
      [0, top],
    ],
    obsLit,
    '',
  );
  poly(
    ctx,
    [
      [-12, 14 + b],
      [-6, 14 + b],
      [-5, -18 + b],
      [0, top],
    ],
    obsDark,
    '',
  );
  // strata banding + chrome edge specular
  for (let i = 0; i < 4; i += 1) {
    const yy = 9 - i * 9 + b;
    px(ctx, -9 + i * 0.7, yy, 18 - i * 1.6, 1, adj(obs, 0.72));
  }
  px(ctx, 7, -14 + b, 1, 24, mix(steel, '#ffffff', 0.35));

  // ---- plated collar blades ----
  metalBox(ctx, -17, -15 + b, 9, 5, steel);
  metalBox(ctx, 8, -15 + b, 9, 5, steel);
  px(ctx, -16, -14 + b, 7, 1, mix(steel, '#ffffff', 0.55));
  px(ctx, 9, -14 + b, 7, 1, mix(steel, '#ffffff', 0.55));

  // ---- plinth band + molten core lattice ----
  vbox(ctx, -7, 9 + b, 14, 6, steel);
  glow(ctx, 0, -2 + b, 17, rune, 0.2 + pulse * 0.2);
  poly(
    ctx,
    [
      [0, -14 + b],
      [8, -2 + b],
      [0, 10 + b],
      [-8, -2 + b],
    ],
    obsDark,
    '#0d111b',
    1.6,
  );
  poly(
    ctx,
    [
      [0, -11 + b],
      [5.5, -2 + b],
      [0, 7 + b],
      [-5.5, -2 + b],
    ],
    runeDeep,
    '',
  );
  poly(
    ctx,
    [
      [0, -7 + b],
      [3, -2 + b],
      [0, 3 + b],
      [-3, -2 + b],
    ],
    rune,
    '',
  );
  ell(ctx, 0, -2 + b, 1.6, 2.6, runeHot);

  // radiating cracks
  const crack = (sx: number, sy: number): void => {
    px(ctx, sx * 6, -2 + sy * 4 + b, sx * 4, 1, mix(rune, '#0d111b', 0.45 - pulse * 0.2));
    px(ctx, sx * 9, -2 + sy * 7 + b, 1, 3, mix(rune, '#0d111b', 0.6 - pulse * 0.25));
  };
  crack(-1, -1);
  crack(1, -1);
  crack(-1, 1);
  crack(1, 1);

  if (!isBack) {
    // ---- ember eye-slit ----
    glow(ctx, 0, -25 + b, 9, rune, 0.18 + pulse * 0.18);
    vbox(ctx, -2, -29 + b, 4, 8, runeDeep);
    px(ctx, -1, -28 + b, 2, 6, rune);
    px(ctx, -1, -27 + b, 1, 3, runeHot);
    px(ctx, -6, -31 + b, 3, 2, obsLit);
    px(ctx, 3, -31 + b, 3, 2, obsLit);
  } else {
    // ---- sealed sigil ring + spine vents ----
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + spin * 0.45;
      px(
        ctx,
        Math.cos(a) * 7.5 - 1,
        -4 + b + Math.sin(a) * 7.5 - 1,
        2,
        2,
        mix(rune, '#0d111b', 0.35 + (i % 3) * 0.12),
      );
    }
    for (let i = 0; i < 3; i += 1) {
      vbox(ctx, -3, -22 + i * 7 + b, 6, 4, i === 1 ? runeDeep : obsDark);
      px(ctx, -2, -21 + i * 7 + b, 4, 1, mix(rune, '#0d111b', 0.5 - pulse * 0.2));
    }
    poly(
      ctx,
      [
        [0, -34 + b],
        [4, -26 + b],
        [0, -20 + b],
        [-4, -26 + b],
      ],
      obsLit,
      '#0d111b',
      1.4,
    );
  }

  // ---- orbiting debris: front half ----
  for (let i = 0; i < 4; i += 1) {
    const a = spin + (i * Math.PI) / 2;
    const d = Math.sin(a);
    if (d < 0) continue;
    shardBlade(Math.cos(a) * 24, -10 + d * 6 + b * 0.5, 0.8 + d * 0.14, a * 0.5, 0.5);
  }

  // ---- crown sparks ----
  for (let i = 0; i < 4; i += 1) {
    const ph = (t * 0.8 + i / 4) % 1;
    ctx.globalAlpha = 0.9 * (1 - ph);
    px(ctx, Math.sin(i * 1.9) * 6, -38 - ph * 4 + b, 2, 2, runeHot);
    ctx.globalAlpha = 1;
  }
};
