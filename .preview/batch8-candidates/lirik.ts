/**
 * Batch 8 draft — LIRIK (SHADOW / armored) — Cursed Lich-King of the Blue Flame.
 * Material showcase: INDIGO-CHROME env-mapped cursed plate armor (metal env
 * bands + specular streaks), shadow-ember cloak with gradient falloff, glass
 * soul-lantern with refraction glints, emissive gold soul-flames with phase
 * flicker, and horned bone crown. Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, glassBox, groundShadow, metalBox, mix, px, poly, vbox } from './_shared';

export const drawLirik: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const breathe = Math.sin(t * 2.7) * 1.2;
  const plate = pal.shiny ? '#fde047' : '#6366f1';
  const plateDeep = pal.shiny ? '#fbbf24' : '#3730a3';
  const chrome = '#a5b4fc';
  const gold = pal.shiny ? '#fef08a' : '#fbbf24';
  const shadow = '#1e1b4b';
  const flame = pal.shiny ? '#38bdf8' : '#60a5fa';
  const bone = '#e7e5e4';

  groundShadow(ctx, 22, 6, 26, flame);
  glow(ctx, 0, -10 + breathe, 32, flame, 0.2);

  // ---- Shadow-ember cloak (gradient falloff, torn hem) ----
  const cloakG = ctx.createLinearGradient(0, -12 + breathe, 0, 22);
  cloakG.addColorStop(0, plateDeep);
  cloakG.addColorStop(1, '#0c0a2e');
  ctx.beginPath();
  ctx.moveTo(-14, -10 + breathe);
  ctx.lineTo(14, -10 + breathe);
  ctx.lineTo(21, 20);
  ctx.lineTo(13, 16);
  ctx.lineTo(7, 22);
  ctx.lineTo(0, 17);
  ctx.lineTo(-7, 22);
  ctx.lineTo(-13, 16);
  ctx.lineTo(-21, 20);
  ctx.closePath();
  ctx.fillStyle = cloakG;
  ctx.fill();
  ctx.strokeStyle = '#0d111b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Ember specks drifting up the cloak (phase-animated)
  const em = (t * 4) % 1;
  px(ctx, -16, 14 - em * 20, 2, 2, flame);
  px(ctx, 14, 10 - ((em + 0.4) % 1) * 16, 2, 2, gold);
  px(ctx, -8, 6 - ((em + 0.7) % 1) * 12, 1, 1, mix(flame, '#ffffff', 0.4));

  // ---- Legs: indigo chrome greaves ----
  metalBox(ctx, -9, 10, 7, 12, plate);
  metalBox(ctx, 2, 10, 7, 12, plate);
  px(ctx, -9, 12, 7, 1, '#f8fafc');
  px(ctx, 2, 12, 7, 1, '#f8fafc');
  vbox(ctx, -11, 21, 9, 4, shadow);
  vbox(ctx, 2, 21, 9, 4, shadow);

  // ---- Torso: indigo-chrome cursed cuirass ----
  metalBox(ctx, -12, -9 + breathe, 24, 19, plate);
  px(ctx, -12, -4 + breathe, 24, 1, '#f8fafc'); // horizon reflection line
  if (!isBack) {
    // Chest sigil: emissive gold rune diamond
    poly(ctx, [[0, -6 + breathe], [4, -1 + breathe], [0, 4 + breathe], [-4, -1 + breathe]], gold);
    glow(ctx, 0, -1 + breathe, 8, gold, 0.35);
    px(ctx, -1, -2 + breathe, 2, 2, '#fef9c3');
    // Layered pauldron rims
    poly(ctx, [[-12, -9 + breathe], [-19, -6 + breathe], [-13, -2 + breathe]], plateDeep);
    poly(ctx, [[12, -9 + breathe], [19, -6 + breathe], [13, -2 + breathe]], plateDeep);
    // Belt
    vbox(ctx, -12, 7 + breathe, 24, 3, shadow);
    px(ctx, -2, 7 + breathe, 4, 3, gold);
  } else {
    metalBox(ctx, -9, -6 + breathe, 18, 11, chrome); // back plate
    px(ctx, -6, -2 + breathe, 12, 2, plateDeep);
  }

  // ---- Arms: gauntlets + soul-lantern (left hand) ----
  vbox(ctx, -18, -8 + breathe, 6, 11, plateDeep);
  vbox(ctx, 12, -8 + breathe, 6, 11, plateDeep);
  metalBox(ctx, -19, 3 + breathe, 7, 5, plate); // left gauntlet
  metalBox(ctx, 12, 3 + breathe, 7, 5, plate);
  // Glass soul-lantern dangling from left gauntlet
  vbox(ctx, -22, 8 + breathe, 1, 4, chrome); // chain
  glassBox(ctx, -24, 12 + breathe, 6, 7, flame);
  const lanternFlick = Math.sin(t * 10) > 0;
  glow(ctx, -21, 15 + breathe, 7, flame, lanternFlick ? 0.5 : 0.3);
  px(ctx, -22, 14 + breathe, 4, 4, lanternFlick ? '#dbeafe' : flame);
  // Right hand raised casting
  px(ctx, 13, 8 + breathe, 5, 4, shadow);
  if (lanternFlick) glow(ctx, 16, 10 + breathe, 5, flame, 0.4);

  // ---- Head: horned bone-crown lich ----
  vbox(ctx, -10, -26 + breathe, 20, 16, shadow);
  // Bone crown horns (ivory gradient tips)
  poly(ctx, [[-10, -24 + breathe], [-16, -34 + breathe], [-8, -26 + breathe]], bone);
  poly(ctx, [[10, -24 + breathe], [16, -34 + breathe], [8, -26 + breathe]], bone);
  poly(ctx, [[-4, -26 + breathe], [0, -33 + breathe], [4, -26 + breathe]], bone);
  px(ctx, -15, -32 + breathe, 2, 2, '#f8fafc');
  px(ctx, 13, -32 + breathe, 2, 2, '#f8fafc');

  if (!isBack) {
    // Hollow glowing eyes (emissive layer)
    glow(ctx, 0, -18 + breathe, 10, flame, 0.3);
    px(ctx, -7, -20 + breathe, 5, 3, '#0d111b');
    px(ctx, 2, -20 + breathe, 5, 3, '#0d111b');
    px(ctx, -6, -19 + breathe, 3, 2, flame);
    px(ctx, 3, -19 + breathe, 3, 2, flame);
    px(ctx, -6, -19 + breathe, 1, 1, '#dbeafe');
    px(ctx, 3, -19 + breathe, 1, 1, '#dbeafe');
    // Grim mouth slit
    px(ctx, -4, -13 + breathe, 8, 1, '#0d111b');
    px(ctx, -2, -14 + breathe, 1, 1, flame);
    px(ctx, 1, -14 + breathe, 1, 1, flame);
    // Jaw guard plates
    poly(ctx, [[-10, -16 + breathe], [-10, -10 + breathe], [-5, -10 + breathe]], plateDeep);
    poly(ctx, [[10, -16 + breathe], [10, -10 + breathe], [5, -10 + breathe]], plateDeep);
  } else {
    px(ctx, -7, -21 + breathe, 14, 2, plateDeep);
    px(ctx, -5, -17 + breathe, 10, 2, flame);
  }
};