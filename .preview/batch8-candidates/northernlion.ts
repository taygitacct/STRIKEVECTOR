/**
 * Batch 8 draft — NORTHERNLION (SPIRIT / agile) — Bearded Lion King of Strategy.
 * Material showcase: GOLD-CHROME env-mapped lion mane plates & crown,
 * glass gaming-visor with refraction glints over the eyes, emissive mane
 * edge-light runes, and organic gradient fur/robe layers. Frozen pose t=0.13,
 * bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, glassBox, groundShadow, metalBox, mix, organicBox, px, poly, vbox } from './_shared';

export const drawNorthernlion: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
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