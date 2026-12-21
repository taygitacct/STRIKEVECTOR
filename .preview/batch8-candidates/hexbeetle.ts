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
 * HEXBEETLE — hex-plated siege beetle with forked stag mandibles, six
 * articulated legs, resonant hex vents and swaying antennae.
 * Front: glowing compound eyes + tusked mandibles. Back: elytral seam + stinger.
 * Shiny: jade carapace with aqua vents. 68x66 bbox, anchor (0,26).
 */
export const drawHexbeetle: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const shell = pal.shiny ? '#1d6f5c' : '#2c3a63';
  const shellLit = pal.shiny ? '#4fd6a6' : '#5f79c4';
  const shellDark = adj(shell, 0.52);
  const accent = pal.shiny ? '#8affe4' : '#ffc247';
  const accentHot = mix(accent, '#ffffff', 0.6);

  const b = Math.sin(t * 2.6) * 1.1;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
  const sway = Math.sin(t * 2.2);

  const hexPts = (cx: number, cy: number, rx: number, ry: number): [number, number][] => [
    [cx - rx * 0.5, cy - ry],
    [cx + rx * 0.5, cy - ry],
    [cx + rx, cy],
    [cx + rx * 0.5, cy + ry],
    [cx - rx * 0.5, cy + ry],
    [cx - rx, cy],
  ];

  const leg = (
    sx: number,
    hipY: number,
    kneeX: number,
    kneeY: number,
    footX: number,
    footY: number,
    ph: number,
    col: string,
  ): void => {
    const w = Math.sin(t * 3.1 + ph) * 1.2;
    const kx = sx * kneeX;
    const fx = sx * footX;
    poly(
      ctx,
      [
        [sx * 11, hipY - 4 + b],
        [kx, kneeY - 3 + w],
        [fx, footY - 2],
        [fx - sx * 3, footY + 2],
        [kx - sx * 3, kneeY + 4 + w],
        [sx * 10, hipY + 3 + b],
      ],
      col,
      '#0d111b',
      1.4,
    );
    vbox(ctx, kx - 2, kneeY - 2 + w, 5, 5, shellLit);
    px(ctx, fx - sx * 4, footY + 1, 5, 1, shellDark);
  };

  const mandible = (sx: number): void => {
    poly(
      ctx,
      [
        [sx * 7, 6 + b],
        [sx * 13, -2 + b],
        [sx * 17, -14 + b],
        [sx * 15, -26 + b],
        [sx * 10, -32 + b],
        [sx * 11, -25 + b],
        [sx * 12, -15 + b],
        [sx * 9, -4 + b],
        [sx * 4, 4 + b],
      ],
      shellLit,
      '#0d111b',
      1.6,
    );
    poly(
      ctx,
      [
        [sx * 14, -8 + b],
        [sx * 21, -13 + b],
        [sx * 17, -3 + b],
      ],
      shell,
      '#0d111b',
      1.3,
    );
    px(ctx, sx * 12 - 1, -21 + b, 2, 11, mix(accent, '#0d111b', 0.5 - pulse * 0.22));
    px(ctx, sx * 15 - 1, -30 + b, 2, 5, mix(accentHot, '#0d111b', 0.35));
  };

  const antenna = (sx: number): void => {
    const a = sway * sx * 2;
    poly(
      ctx,
      [
        [sx * 7, 7 + b],
        [sx * 13, 4 + b + a],
        [sx * 18, 8 + b + a],
        [sx * 18, 10 + b + a],
        [sx * 13, 7 + b + a],
        [sx * 7, 10 + b],
      ],
      shellDark,
      '#0d111b',
      1.2,
    );
    vbox(ctx, sx * 18 - 2, 7 + b + a, 4, 4, accent);
  };

  groundShadow(ctx, 30, 0.3);

  // ---- rear legs (behind carapace) ----
  leg(-1, -4, 24, 0, 29, 17, 0.4, shellDark);
  leg(1, -4, 24, 0, 29, 17, 2.2, shellDark);

  // ---- hex carapace: three nested plates ----
  poly(ctx, hexPts(0, -4 + b, 19, 16), shell, '#0d111b', 2);
  poly(ctx, hexPts(0, -5 + b, 14, 11.5), shellLit, '');
  poly(ctx, hexPts(0, -6 + b, 9, 7), shell, '');
  px(ctx, -8, -19 + b, 16, 1, mix(shellLit, '#ffffff', 0.5));
  px(ctx, -18, -5 + b, 3, 1, mix(shellLit, '#ffffff', 0.3));
  px(ctx, 15, -5 + b, 3, 1, mix(shellLit, '#ffffff', 0.3));

  // ---- resonant hex vents ----
  const vents: [number, number][] = [
    [-9, -3],
    [9, -3],
    [0, 5],
  ];
  for (let i = 0; i < vents.length; i += 1) {
    const vx = vents[i][0];
    const vy = vents[i][1];
    const p = 0.5 + 0.5 * Math.sin(t * 3.2 - i * 0.85);
    glow(ctx, vx, vy + b, 8, accent, 0.1 + p * 0.16);
    poly(ctx, hexPts(vx, vy + b, 4.2, 3.6), shellDark, '#0d111b', 1.2);
    poly(ctx, hexPts(vx, vy + b, 2.4, 2), mix(accent, '#0d111b', 0.55 - p * 0.32), '');
  }

  // ---- collar band ----
  metalBox(ctx, -8, 6 + b, 16, 4, shellLit);

  // ---- mandibles + antennae ----
  mandible(-1);
  mandible(1);
  antenna(-1);
  antenna(1);

  // ---- mid + front legs (in front of shell) ----
  leg(-1, 3, 27, 7, 30, 22, 1.3, shell);
  leg(1, 3, 27, 7, 30, 22, 3.1, shell);
  leg(-1, 10, 22, 14, 26, 24, 2.1, shell);
  leg(1, 10, 22, 14, 26, 24, 0.9, shell);

  // ---- head ----
  poly(
    ctx,
    [
      [-9, 8 + b],
      [9, 8 + b],
      [7, 17 + b],
      [0, 21 + b],
      [-7, 17 + b],
    ],
    shell,
    '#0d111b',
    1.8,
  );
  if (!isBack) {
    poly(
      ctx,
      [
        [-6, 10 + b],
        [6, 10 + b],
        [4, 16 + b],
        [-4, 16 + b],
      ],
      shellDark,
      '',
    );
    glow(ctx, 0, 12 + b, 12, accent, 0.12 + pulse * 0.14);
    ell(ctx, -5, 12 + b, 2.6, 3.1, accentHot);
    ell(ctx, 5, 12 + b, 2.6, 3.1, accentHot);
    px(ctx, -6, 11 + b, 2, 1, '#ffffff');
    px(ctx, 4, 11 + b, 2, 1, '#ffffff');
    poly(
      ctx,
      [
        [-3, 17 + b],
        [-1, 17 + b],
        [-2, 23 + b],
      ],
      shellLit,
      '#0d111b',
      1.2,
    );
    poly(
      ctx,
      [
        [3, 17 + b],
        [1, 17 + b],
        [2, 23 + b],
      ],
      shellLit,
      '#0d111b',
      1.2,
    );
  } else {
    // ---- rear plate, elytral seam and stinger ----
    px(ctx, -1, -19 + b, 2, 26, shellDark);
    poly(
      ctx,
      [
        [-6, 9 + b],
        [6, 9 + b],
        [4, 18 + b],
        [-4, 18 + b],
      ],
      shellDark,
      '#0d111b',
      1.4,
    );
    vbox(ctx, -2, 16 + b, 4, 7, shellLit);
    px(ctx, -1, 21 + b, 2, 3, accent);
    glow(ctx, 0, 21 + b, 7, accent, 0.14 + pulse * 0.12);
  }
};
