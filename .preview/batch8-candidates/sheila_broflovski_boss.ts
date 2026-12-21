/**
 * Batch 8 draft — SHEILA BROFLOVSKI (WILD / winged) — Gun-Toting Desert Matriarch.
 * Material showcase: GOLD-CHROME env-mapped shotgun receiver & scope glint,
 * translucent green camouflage net wing-cape with rim light, glass canteen
 * flask on the belt, emissive muzzle-flash with phase flicker, and leather
 * organic gradient saddle gear. Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, groundShadow, glassBox, metalBox, mix, organicBox, px, poly, vbox } from './_shared';

export const drawSheila: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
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