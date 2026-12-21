/**
 * Batch 8 draft — VALKYRAE (BLAZE / armored) — Crimson Valkyrie of the Battle Pass.
 * Material showcase: CRIMSON-CHROME env-mapped battle armor (metal env bands
 * + specular streaks), glass wing-blade membranes with rim light and refraction
 * glints, emissive hair-flame core with phase flicker, and organic ponytail
 * gradient. Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, glassBox, groundShadow, metalBox, mix, organicBox, px, poly, vbox } from './_shared';

export const drawValkyrae: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const float = Math.sin(t * 3.4) * 1.2;
  const armor = pal.shiny ? '#fbbf24' : '#e11d48';
  const armorDark = pal.shiny ? '#f59e0b' : '#9f1239';
  const chrome = '#cbd5e1';
  const skin = '#f3cfb0';
  const hair = pal.shiny ? '#38bdf8' : '#f472b6';
  const flame = pal.shiny ? '#fde047' : '#fb7185';
  const wingCore = pal.shiny ? '#fef08a' : '#fda4af';

  groundShadow(ctx, 20, 5.5, 26, flame);
  glow(ctx, 0, -10 + float, 30, flame, 0.2);

  // ---- Glass wing-blades (translucent membranes over chrome spars) ----
  const flap = Math.sin(t * 5.0) * 2.0;
  for (const side of [-1, 1] as const) {
    const sx = side;
    // Chrome spar
    poly(
      ctx,
      [
        [sx * 10, -12 + float],
        [sx * 26, -26 + flap],
        [sx * 27, -23 + flap],
        [sx * 12, -9 + float],
      ],
      chrome,
    );
    // Glass membrane panels between spars
    poly(
      ctx,
      [
        [sx * 12, -10 + float],
        [sx * 26, -24 + flap],
        [sx * 29, -6 + flap * 0.6],
        [sx * 15, 4 + float],
      ],
      'rgba(0,0,0,0)',
      mix(wingCore, '#ffffff', 0.3),
      1.8,
    );
    ctx.save();
    ctx.globalAlpha = 0.4;
    poly(
      ctx,
      [
        [sx * 12, -10 + float],
        [sx * 26, -24 + flap],
        [sx * 29, -6 + flap * 0.6],
        [sx * 15, 4 + float],
      ],
      wingCore,
      '',
      0,
    );
    ctx.restore();
    // Refraction glint on membrane
    px(ctx, sx * 20 - (side < 0 ? 0 : 2), -16 + flap * 0.7, 3, 1, '#f8fafc');
    px(ctx, sx * 24 - (side < 0 ? 0 : 1), -12 + flap * 0.5, 1, 4, '#f0f9ff');
  }

  // ---- Legs: chrome greaves + crimson boots ----
  metalBox(ctx, -9, 9, 7, 12, chrome);
  metalBox(ctx, 2, 9, 7, 12, chrome);
  vbox(ctx, -11, 20, 9, 5, armor);
  vbox(ctx, 2, 20, 9, 5, armor);
  px(ctx, -10, 21, 7, 1, '#fecdd3');
  px(ctx, 3, 21, 7, 1, '#fecdd3');

  // ---- Torso: crimson-chrome env-mapped cuirass ----
  metalBox(ctx, -11, -9 + float, 22, 18, armor);
  px(ctx, -11, -4 + float, 22, 1, '#f8fafc'); // horizon reflection
  if (!isBack) {
    // Layered chest plate + emissive core gem
    poly(ctx, [[-9, -9 + float], [9, -9 + float], [6, -2 + float], [-6, -2 + float]], armorDark);
    glow(ctx, 0, -4 + float, 6, flame, 0.45);
    px(ctx, -2, -6 + float, 4, 4, '#ffe4e6');
    px(ctx, -1, -5 + float, 2, 2, flame);
    // Skirt tassets
    poly(ctx, [[-11, 9 + float], [-4, 9 + float], [-5, 16], [-12, 14]], armorDark);
    poly(ctx, [[11, 9 + float], [4, 9 + float], [5, 16], [12, 14]], armorDark);
  } else {
    metalBox(ctx, -8, -6 + float, 16, 10, chrome); // back plate
    px(ctx, -5, -2 + float, 10, 2, armorDark);
  }

  // ---- Arms + chrome vambraces ----
  vbox(ctx, -17, -8 + float, 6, 10, armor);
  vbox(ctx, 11, -8 + float, 6, 10, armor);
  metalBox(ctx, -18, 2 + float, 7, 6, chrome);
  metalBox(ctx, 11, 2 + float, 7, 6, chrome);
  px(ctx, -17, 7 + float, 5, 4, skin);
  px(ctx, 12, 7 + float, 5, 4, skin);

  // ---- Head: ponytail + emissive hair-flame core ----
  vbox(ctx, -9, -25 + float, 18, 15, skin);
  // High ponytail (organic gradient) with flame-tip emissive
  organicBox(ctx, -4, -34 + float, 8, 8, hair);
  poly(ctx, [[-3, -34 + float], [0, -40 + float], [3, -34 + float]], flame);
  const flick = Math.sin(t * 8);
  if (flick > 0) {
    px(ctx, -1, -42 + float, 2, 3, mix(flame, '#ffffff', 0.4));
    glow(ctx, 0, -38 + float, 6, flame, 0.4);
  } else {
    px(ctx, 1, -41 + float, 2, 2, flame);
    glow(ctx, 1, -37 + float, 5, flame, 0.3);
  }
  // Chrome circlet with gem
  metalBox(ctx, -10, -24 + float, 20, 3, chrome);
  glow(ctx, 0, -23 + float, 4, flame, 0.4);
  px(ctx, -1, -24 + float, 3, 3, '#ffe4e6');

  if (!isBack) {
    // Bright confident eyes
    px(ctx, -6, -18 + float, 4, 3, '#fff');
    px(ctx, 2, -18 + float, 4, 3, '#fff');
    px(ctx, -5, -17 + float, 2, 2, armor);
    px(ctx, 3, -17 + float, 2, 2, armor);
    px(ctx, -5, -17 + float, 1, 1, '#fdf2f8');
    px(ctx, 3, -17 + float, 1, 1, '#fdf2f8');
    // Small smile
    px(ctx, -2, -12 + float, 5, 1, '#9f1239');
    // Side hair strands
    px(ctx, -10, -22 + float, 2, 8, hair);
    px(ctx, 8, -22 + float, 2, 8, hair);
  } else {
    px(ctx, -6, -22 + float, 12, 3, hair);
    px(ctx, -3, -19 + float, 6, 5, adj(hair, 0.8));
  }
};