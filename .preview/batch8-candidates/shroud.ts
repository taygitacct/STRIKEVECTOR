/**
 * Batch 8 draft — SHROUD (CYBER / cyber) — Chrome Sniper Mech.
 * Material showcase: METALLIC env-mapped chrome plating (vertical sky/horizon/
 * ground reflection bands + specular streaks), glass holo-visor with refraction
 * glints, emissive scan-line optic, phase-animated target-lock reticle, and
 * rim-lit matte black tactical gear. Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glassBox, glow, groundShadow, metalBox, mix, px, poly, vbox } from './_shared';

export const drawShroud: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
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