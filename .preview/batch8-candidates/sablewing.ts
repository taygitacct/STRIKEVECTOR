/**
 * Sablewing — bespoke obsidian raven spirit.
 * Silhouette: narrow wedge torso, three swept feather blades per wing,
 * five-blade fanned tail, triple obsidian crest, down-swept beak wedge.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, ell, glow, groundShadow, mix, metalBox, poly, px, vbox } from './_shared';

export const drawSablewing: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const flap = Math.sin(t * Math.PI * 1.7);
  const bob = flap * 1.1;
  const dark = pal.shiny ? '#101a30' : '#0e1119';
  const body = pal.shiny ? '#1e2c4d' : '#1a1f30';
  const plate = pal.shiny ? '#3f6ea8' : '#333c5c';
  const rim = pal.shiny ? '#9fe4ff' : '#8d99cc';
  const ember = pal.shiny ? '#c6ff6a' : '#ffb03c';
  const hot = mix(ember, '#ffffff', 0.55);

  groundShadow(ctx, 0, 24, 16, 4, 0.32);

  // ---- fanned tail blades (behind torso) ----
  const spread = 1 + 0.14 * Math.sin(t * Math.PI * 1.7 + 1.1);
  for (let i = -2; i <= 2; i += 1) {
    const a = i * 0.3 * spread;
    const len = 20 - Math.abs(i) * 2.5;
    const tx = Math.sin(a) * len;
    const ty = 5 + Math.cos(a) * len + bob * 0.4;
    poly(
      ctx,
      [
        [i * 1.4, 1 + bob],
        [tx - 3.5, ty - 3],
        [tx, ty + 3.5],
        [tx + 3.5, ty - 3],
        [i * 1.4 + 1.2, 7 + bob],
      ],
      Math.abs(i) === 2 ? dark : Math.abs(i) === 1 ? body : plate,
    );
    px(ctx, tx - 1, ty - 2, 2, 3, adj(plate, 1.3, 10));
  }

  // ---- swept feather wings ----
  const wing = (dir: number) => {
    for (let i = 0; i < 3; i += 1) {
      const rootX = dir * (5 + i * 1.2);
      const rootY = -12 + i * 3.2 + bob;
      const len = 21 - i * 4;
      const tipX = dir * (rootX + len);
      const tipY = rootY - 5 + i * 6 - 4.5 * flap * (1 + i * 0.22);
      poly(
        ctx,
        [
          [rootX, rootY - 3],
          [tipX, tipY - 2],
          [tipX - dir * 3, tipY + 5],
          [rootX + dir * 3, rootY + 6],
        ],
        i === 0 ? plate : i === 1 ? body : dark,
      );
      poly(
        ctx,
        [
          [rootX, rootY - 3],
          [tipX, tipY - 2],
          [tipX - dir * 2, tipY + 1],
        ],
        adj(rim, 0.85),
      );
    }
  };
  wing(-1);
  wing(1);

  // ---- tapered wedge torso ----
  poly(
    ctx,
    [
      [-9, -16 + bob],
      [9, -16 + bob],
      [11, -2 + bob],
      [7, 10 + bob],
      [0, 14 + bob],
      [-7, 10 + bob],
      [-11, -2 + bob],
    ],
    body,
  );

  if (!isBack) {
    metalBox(ctx, -6, -9 + bob, 12, 14, plate);
    glow(ctx, 0, -2 + bob, 10, ember, 0.34);
    poly(
      ctx,
      [
        [0, -8 + bob],
        [4, -2 + bob],
        [0, 4 + bob],
        [-4, -2 + bob],
      ],
      ember,
    );
    poly(
      ctx,
      [
        [0, -6 + bob],
        [2, -2 + bob],
        [0, 2 + bob],
        [-2, -2 + bob],
      ],
      hot,
    );
  } else {
    metalBox(ctx, -8, -13 + bob, 16, 10, plate);
    for (let i = 0; i < 4; i += 1) {
      px(ctx, -1, -12 + i * 4 + bob, 2, 3, mix(ember, '#ffffff', 0.15 + 0.35 * (0.5 + 0.5 * flap)));
    }
  }

  // ---- talons ----
  for (const d of [-1, 1]) {
    vbox(ctx, d * 6 - 2, 11 + bob * 0.5, 4, 7, dark);
    poly(
      ctx,
      [
        [d * 6 - 4, 18],
        [d * 6 + 4, 18],
        [d * 6 + 5, 22],
        [d * 6 - 5, 22],
      ],
      adj(plate, 0.9),
    );
    px(ctx, d * 6 - 5, 22, 10, 2, dark);
  }

  // ---- head + crest ----
  const hy = -22 + bob;
  ell(ctx, 0, hy, 9, 8, body);
  poly(
    ctx,
    [
      [-2, hy - 6],
      [0, hy - 16],
      [2, hy - 6],
    ],
    plate,
  );
  poly(
    ctx,
    [
      [-7, hy - 4],
      [-9, hy - 13],
      [-3, hy - 5],
    ],
    dark,
  );
  poly(
    ctx,
    [
      [7, hy - 4],
      [9, hy - 13],
      [3, hy - 5],
    ],
    dark,
  );

  if (!isBack) {
    px(ctx, -8, hy - 4, 16, 2, adj(plate, 0.78));
    glow(ctx, 0, hy - 1, 13, ember, 0.24);
    ell(ctx, -4, hy - 1, 2.6, 2.2, ember);
    ell(ctx, 4, hy - 1, 2.6, 2.2, ember);
    px(ctx, -5, hy - 2, 2, 1, hot);
    px(ctx, 3, hy - 2, 2, 1, hot);
    poly(
      ctx,
      [
        [-3, hy + 3],
        [3, hy + 3],
        [1.4, hy + 11],
        [0, hy + 13],
        [-1.4, hy + 11],
      ],
      adj(plate, 1.15, 6),
    );
    px(ctx, -1, hy + 4, 1, 6, adj(rim, 1.2));
  } else {
    for (let i = -1; i <= 1; i += 1) {
      poly(
        ctx,
        [
          [i * 4 - 2, hy + 1],
          [i * 4 + 2, hy + 1],
          [i * 4, hy + 9],
        ],
        dark,
      );
    }
    px(ctx, -1, hy - 8, 2, 8, adj(rim, 1.1));
  }
};
