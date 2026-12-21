/**
 * Batch 8 draft — BUDDHA (SPIRIT / cyber) — Jade Mecha Bodhisattva.
 * Material showcase: GOLD-CHROME env-mapped halo ring & crown (metal env
 * bands), jade organic gradient skin, glass mandorla aura panel, emissive
 * third-eye + lotus core, and slow phase-animated prayer-orb orbit.
 * Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, ell, glow, groundShadow, metalBox, mix, px, poly, vbox } from './_shared';

export const drawBuddha: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const float = Math.sin(t * 2.6) * 1.4;
  const jade = pal.shiny ? '#fde047' : '#34d399';
  const jadeDeep = pal.shiny ? '#fbbf24' : '#10b981';
  const gold = pal.shiny ? '#fef08a' : '#facc15';
  const robe = pal.shiny ? '#fde68a' : '#fb923c';
  const haloPhase = t * 1.4;

  groundShadow(ctx, 24, 6.5, 26, jade);
  glow(ctx, 0, -10 + float, 36, jade, 0.2);

  // ---- Chrome env-mapped halo ring behind head (mandorla) ----
  ctx.save();
  const hg = ctx.createLinearGradient(0, -36 + float, 0, -8 + float);
  hg.addColorStop(0, adj(gold, 1.4, 30));
  hg.addColorStop(0.5, gold);
  hg.addColorStop(0.55, adj(gold, 0.55));
  hg.addColorStop(1, adj(gold, 1.05, 10));
  ctx.strokeStyle = '#0d111b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -20 + float, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = hg;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Specular arc sweep on halo
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -20 + float, 15, -2.4, -1.2);
  ctx.stroke();
  ctx.restore();

  // ---- Orbiting prayer beads (phase-animated, frozen at t=0.13) ----
  for (let i = 0; i < 3; i += 1) {
    const a = haloPhase + (i * Math.PI * 2) / 3;
    const bx = Math.cos(a) * 19;
    const by = -20 + float + Math.sin(a) * 6;
    px(ctx, bx - 1, by - 1, 3, 3, i === 0 ? jade : gold);
    if (i === 0) glow(ctx, bx, by, 4, jade, 0.5);
  }

  // ---- Lotus pedestal (organic gradient petals) ----
  const petals: [number, number][][] = [
    [[-20, 24], [-16, 15], [-10, 24]],
    [[-9, 24], [-4, 14], [0, 24]],
    [[0, 24], [4, 14], [9, 24]],
    [[10, 24], [16, 15], [20, 24]],
  ];
  for (const pts of petals) poly(ctx, pts, jadeDeep);
  px(ctx, -20, 23, 40, 3, adj(jadeDeep, 0.7));

  // ---- Crossed meditative legs (robe-wrapped) ----
  poly(
    ctx,
    [
      [-19, 8],
      [19, 8],
      [16, 22],
      [-16, 22],
    ],
    robe,
  );
  px(ctx, -14, 14, 28, 2, adj(robe, 0.72)); // lap fold shadow
  ell(ctx, -8, 18, 5, 3, jade); // visible crossed foot
  ell(ctx, 8, 18, 5, 3, jade);

  // ---- Torso: jade organic skin + draped robe sash ----
  vbox(ctx, -13, -9 + float, 26, 18, jade);
  poly(
    ctx,
    [
      [-13, -9 + float],
      [-4, -9 + float],
      [-13, 4 + float],
    ],
    robe,
  );
  px(ctx, -12, 2 + float, 24, 3, adj(robe, 0.85)); // sash belt
  px(ctx, -2, 2 + float, 4, 3, gold); // sash clasp

  // Emissive lotus heart core
  glow(ctx, 0, -3 + float, 7, '#fef08a', 0.4);
  px(ctx, -2, -5 + float, 5, 5, '#fef9c3');
  px(ctx, -1, -4 + float, 3, 3, '#ffffff');

  // ---- Arms resting in dhyana mudra ----
  vbox(ctx, -19, -7 + float, 6, 12, jade);
  vbox(ctx, 13, -7 + float, 6, 12, jade);
  ell(ctx, -13, 8 + float, 5, 3.5, jade); // hands stacked in lap
  ell(ctx, 13, 8 + float, 5, 3.5, jade);
  px(ctx, -16, 6 + float, 6, 2, adj(jade, 1.25, 12));
  px(ctx, 10, 6 + float, 6, 2, adj(jade, 1.25, 12));

  // ---- Head: serene jade face + gold chignon crown ----
  vbox(ctx, -10, -26 + float, 20, 16, jade);
  px(ctx, -8, -25 + float, 16, 2, adj(jade, 1.3, 16)); // forehead light
  // Chignon topknot
  vbox(ctx, -4, -31 + float, 8, 5, gold);
  px(ctx, -3, -30 + float, 6, 1, '#fef9c3');
  // Long earlobes
  px(ctx, -12, -20 + float, 2, 7, jade);
  px(ctx, 10, -20 + float, 2, 7, jade);
  px(ctx, -12, -14 + float, 2, 2, adj(jade, 0.75));
  px(ctx, 10, -14 + float, 2, 2, adj(jade, 0.75));

  if (!isBack) {
    // Closed serene eyes (calm lines)
    px(ctx, -6, -18 + float, 4, 1, '#0d111b');
    px(ctx, 2, -18 + float, 4, 1, '#0d111b');
    // Emissive third eye (emissive layer)
    glow(ctx, 0, -22 + float, 4, jadeDeep, 0.55);
    px(ctx, -1, -23 + float, 3, 3, '#f0fdf4');
    px(ctx, 0, -22 + float, 1, 1, jadeDeep);
    // Gentle smile
    px(ctx, -2, -13 + float, 5, 1, adj(jade, 0.6));
  } else {
    // Back view: ushnisha crest on chignon
    poly(ctx, [[-2, -31 + float], [0, -37 + float], [2, -31 + float]], gold);
  }
};