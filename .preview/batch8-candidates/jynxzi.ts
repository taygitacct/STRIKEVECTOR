/**
 * Batch 8 draft — JYNXZI (SPIRIT / cyber) — Rainbow Rampage Storm Rager.
 * Material showcase: RAINBOW-CYBER env-mapped headset & visor rig (multi-band
 * chrome gradient), red-energy storm aura, emissive RGB LED strip with
 * phase-animated chase lights, glass streaming-desk monitor, and chrome
 * mic boom arm. Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, groundShadow, metalBox, mix, px, poly, vbox } from './_shared';

export const drawJynxzi: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const shout = Math.sin(t * 5.4); // rage-shout pose
  const lean = shout > 0 ? 1 : 0;
  const cyber = pal.shiny ? '#fde047' : '#38bdf8';
  const rage = pal.shiny ? '#38bdf8' : '#ef4444';
  const chrome = '#94a3b8';
  const skin = '#f0c8a4';
  const hoodie = pal.shiny ? '#fef08a' : '#1e293b';

  groundShadow(ctx, 21, 6, 26, rage);
  glow(ctx, 0, -10, 32, rage, 0.2);

  // ---- Storm RGB chase LEDs flanking feet (phase-animated) ----
  const chase = Math.floor(t * 10) % 3;
  const led = [cyber, rage, '#facc15'];
  for (let i = 0; i < 3; i += 1) {
    px(ctx, -16, 20 + i * 2, 3, 2, led[(i + chase) % 3]);
    px(ctx, 13, 20 + i * 2, 3, 2, led[(i + 2 + chase) % 3]);
  }

  // ---- Legs: jogger pants + chrome-soled sneakers ----
  vbox(ctx, -9, 10, 7, 11, '#111827');
  vbox(ctx, 2, 10, 7, 11, '#111827');
  metalBox(ctx, -10, 21, 9, 4, chrome);
  metalBox(ctx, 1, 21, 9, 4, chrome);
  px(ctx, -9, 22, 7, 1, cyber);
  px(ctx, 2, 22, 7, 1, cyber);

  // ---- Torso: dark hoodie + emissive RGB chest stripe ----
  vbox(ctx, -12, -9, 24, 19, hoodie);
  // Rim lighting: cool blue edge lights so the torso never merges into
  // a single dark block on dark backgrounds
  px(ctx, -12, -9, 1, 19, mix(cyber, hoodie, 0.35)); // left cyan rim
  px(ctx, 11, -9, 1, 19, mix(cyber, hoodie, 0.5)); // right brighter rim
  px(ctx, -11, -9, 22, 1, adj(hoodie, 1.45, 14)); // shoulder top rim light
  px(ctx, -11, -8, 4, 1, mix(cyber, '#ffffff', 0.25)); // left shoulder glint
  px(ctx, 7, -8, 4, 1, mix(cyber, '#ffffff', 0.15)); // right shoulder glint
  px(ctx, -12, 9, 24, 1, adj(hoodie, 0.6)); // hem shadow bevel
  px(ctx, -12, -2, 24, 2, led[chase]); // chest LED stripe
  px(ctx, -12, 2, 24, 1, led[(chase + 1) % 3]);
  if (!isBack) {
    px(ctx, -3, -9, 6, 14, adj(hoodie, 0.75)); // zipper line
    px(ctx, -4, -9, 1, 14, adj(hoodie, 1.3, 8)); // zipper lit bevel seam
    px(ctx, 3, -9, 1, 14, adj(hoodie, 0.6)); // zipper shadow bevel seam
    // Beveled fabric fold seams (lit top edge + shadow bottom edge)
    px(ctx, -9, -5, 2, 10, adj(hoodie, 1.25));
    px(ctx, -8, -5, 1, 10, adj(hoodie, 0.65));
    px(ctx, 7, -5, 2, 10, adj(hoodie, 1.25));
    px(ctx, 8, -5, 1, 10, adj(hoodie, 0.65));
    px(ctx, -5, 6, 10, 4, adj(hoodie, 0.85)); // kangaroo pocket
    px(ctx, -5, 5, 10, 1, adj(hoodie, 1.3, 8)); // pocket top bevel
    px(ctx, -5, 10, 10, 1, adj(hoodie, 0.6)); // pocket bottom shadow
  } else {
    // Drawstring hood back panel with rim-lit seam edges
    poly(ctx, [[-8, -9], [8, -9], [5, -2], [-5, -2]], adj(hoodie, 1.2));
    px(ctx, -8, -9, 16, 1, mix(cyber, '#ffffff', 0.2));
    px(ctx, -5, -3, 10, 1, adj(hoodie, 0.6));
    px(ctx, -3, -8, 2, 5, adj(hoodie, 0.7)); // drawstring shadow
    px(ctx, 1, -8, 2, 5, adj(hoodie, 0.7));
  }

  // ---- Arms: raised rage fists (rim-lit sleeves match torso) ----
  vbox(ctx, -19, -12, 6, 10, hoodie);
  vbox(ctx, 13, -12, 6, 10, hoodie);
  px(ctx, -19, -12, 1, 10, mix(cyber, hoodie, 0.4));
  px(ctx, 18, -12, 1, 10, mix(cyber, hoodie, 0.55));
  px(ctx, -18, -12, 4, 1, adj(hoodie, 1.4, 12));
  px(ctx, 14, -12, 4, 1, adj(hoodie, 1.4, 12));
  vbox(ctx, -20, -19 - lean, 7, 7, skin); // clenched fists up
  vbox(ctx, 13, -19 - lean, 7, 7, skin);
  px(ctx, -19, -18 - lean, 5, 1, adj(skin, 0.8));
  px(ctx, 14, -18 - lean, 5, 1, adj(skin, 0.8));
  // Rage impact sparks above fists (phase-flipped)
  if (shout > 0) {
    poly(ctx, [[-22, -26], [-19, -22], [-23, -20]], rage, '', 1.6);
    poly(ctx, [[22, -28], [19, -23], [23, -21]], rage, '', 1.6);
  } else {
    poly(ctx, [[-21, -28], [-18, -24], [-22, -22]], '#facc15', '', 1.6);
    poly(ctx, [[21, -25], [18, -21], [22, -19]], '#facc15', '', 1.6);
  }

  // ---- Head: angry shout face ----
  vbox(ctx, -10, -26, 20, 16, skin);
  px(ctx, -8, -25, 16, 2, adj(skin, 1.15, 8));

  // ---- Chrome gaming headset (env-mapped band + cups) ----
  metalBox(ctx, -12, -30, 24, 4, chrome); // headband over skull
  metalBox(ctx, -13, -24, 4, 8, chrome); // left cup
  metalBox(ctx, 9, -24, 4, 8, chrome); // right cup
  px(ctx, -12, -29, 24, 1, '#f8fafc'); // band specular
  // Cup RGB rings
  px(ctx, -13, -22, 4, 1, led[(chase + 1) % 3]);
  px(ctx, 9, -22, 4, 1, led[(chase + 2) % 3]);
  // Chrome mic boom arm angled to mouth
  poly(ctx, [[-11, -17], [-4, -12], [-4, -13]], chrome, '#0d111b', 2);
  px(ctx, -5, -14, 3, 3, '#0f172a'); // mic tip

  if (!isBack) {
    // Furrowed rage brows + wide-open shouting mouth
    px(ctx, -8, -21, 5, 2, '#0d111b');
    px(ctx, 3, -21, 5, 2, '#0d111b');
    px(ctx, -7, -19, 3, 3, '#fff');
    px(ctx, 4, -19, 3, 3, '#fff');
    px(ctx, -6, -18, 2, 2, rage);
    px(ctx, 5, -18, 2, 2, rage);
    vbox(ctx, -4, -14, 8, 4, '#450a0a', '#0d111b'); // open mouth
    px(ctx, -3, -13, 6, 1, '#f8fafc'); // teeth
    px(ctx, -2, -11, 4, 1, '#dc2626'); // tongue
  } else {
    // Back of headset band plate
    px(ctx, -6, -29, 12, 2, rage);
  }

  // ---- Glass mini-monitor beside head (stream HUD glow) ----
  ctx.save();
  ctx.globalAlpha = 0.7;
  vbox(ctx, 16, -34, 12, 8, mix(cyber, '#0f172a', 0.6), '#0d111b');
  px(ctx, 17, -33, 10, 1, cyber);
  px(ctx, 17, -31, 7, 1, rage);
  px(ctx, 17, -29, 9, 1, '#facc15');
  ctx.restore();
  glow(ctx, 22, -30, 6, cyber, 0.25);
};