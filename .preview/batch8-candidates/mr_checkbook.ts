/**
 * Batch 8 draft — MR. CHECKBOOK (STRIKE / armored) — Blue Panther Arcade Knight.
 * Head is a stylized ANGLED-EAR BLUE PANTHER matching the Mr_Checkbook logo:
 * sharp brow/snout geometry, crisp `#0d111b` outline, env-mapped blue metallic
 * sheen, rim highlights, and readable glowing eyes at 1x-3x.
 * Torso palette is committed: ONE dominant deep-slate base + ONE cyan accent,
 * with clean beveled shoulder/arm plates (no floating flat stripes).
 * Materials: env-mapped blue chrome (metalBox bands + specular streak),
 * phase-animated cyan chest core. Frozen pose t=0.13, bbox 68x66,
 * bottom-center anchor (0,26), full pal.shiny + isBack support.
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, glow, groundShadow, metalBox, mix, px, poly, vbox } from './_shared';

export const drawMrCheckbook: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const bob = Math.sin(t * 3.6) * 1.0;

  // Committed palette: MAGENTA #E3447C accent + CYAN #08B0D5 panther head,
  // with white filling the smaller accent details.
  const base = pal.shiny ? '#701a3c' : '#1e293b'; // dominant armor base
  const baseLit = adj(base, 1.35, 10);
  const accent = pal.shiny ? '#fb7185' : '#e3447c'; // lightning-bolt pink accent
  const accentSoft = mix(accent, base, 0.55);
  const white = pal.shiny ? '#fff7ed' : '#ffffff'; // white small-accent fill
  const fur = pal.shiny ? '#0e7490' : '#08b0d5'; // panther head: cyan #08B0D5
  const furDeep = pal.shiny ? '#155e75' : '#067e9c'; // shaded cyan for cavities
  const furLit = pal.shiny ? '#67e8f9' : '#5cd6f2'; // lit cyan sheen
  const eye = pal.shiny ? '#fef08a' : accent; // magenta glowing eyes
  const eyeCore = white;

  groundShadow(ctx, 21, 6, 26, accent);
  glow(ctx, 0, -8 + bob, 26, accent, 0.12);

  // ---- Legs: slate greaves + accent knee bevels ----
  vbox(ctx, -10, 11, 8, 11, base);
  vbox(ctx, 2, 11, 8, 11, base);
  px(ctx, -10, 13, 8, 1, baseLit);
  px(ctx, 2, 13, 8, 1, baseLit);
  px(ctx, -9, 15, 6, 1, accentSoft); // knee accent line
  px(ctx, 3, 15, 6, 1, accentSoft);
  vbox(ctx, -12, 21, 10, 4, adj(base, 0.7)); // slate boots
  vbox(ctx, 2, 21, 10, 4, adj(base, 0.7));
  px(ctx, -11, 22, 8, 1, accentSoft);
  px(ctx, 3, 22, 8, 1, accentSoft);

  // ---- Torso: ONE dominant slate base plate + ONE cyan accent core ----
  metalBox(ctx, -13, -9 + bob, 26, 18, base);
  px(ctx, -13, -4 + bob, 26, 1, adj(base, 0.6)); // horizon reflection (env map)
  px(ctx, -12, -8 + bob, 24, 1, baseLit); // top bevel
  // Chest: cyan accent hex core (the only accent field)
  poly(
    ctx,
    [
      [0, -7 + bob],
      [5, -4 + bob],
      [5, 2 + bob],
      [0, 5 + bob],
      [-5, 2 + bob],
      [-5, -4 + bob],
    ],
    accentSoft,
  );
  poly(
    ctx,
    [
      [0, -5 + bob],
      [3, -3 + bob],
      [3, 1 + bob],
      [0, 3 + bob],
      [-3, 1 + bob],
      [-3, -3 + bob],
    ],
    accent,
  );
  const corePhase = Math.sin(t * 7) > 0;
  glow(ctx, 0, -1 + bob, 7, accent, corePhase ? 0.4 : 0.25);
  px(ctx, -1, -2 + bob, 2, 2, corePhase ? white : accentSoft);
  // Belt: simple dark break, no stripes
  vbox(ctx, -13, 7 + bob, 26, 3, adj(base, 0.65));
  px(ctx, -2, 7 + bob, 4, 3, white); // single white buckle accent
  px(ctx, -1, 8 + bob, 2, 1, accent); // buckle core tick

  // ---- Clean beveled shoulder plates (slate, cyan edge only) ----
  poly(ctx, [[-13, -9 + bob], [-21, -6 + bob], [-20, 2 + bob], [-13, 0 + bob]], base);
  poly(ctx, [[13, -9 + bob], [21, -6 + bob], [20, 2 + bob], [13, 0 + bob]], base);
  px(ctx, -20, -6 + bob, 7, 1, baseLit); // left plate top bevel
  px(ctx, 13, -6 + bob, 7, 1, baseLit);
  px(ctx, -20, 1 + bob, 7, 1, accentSoft); // left plate accent edge
  px(ctx, 13, 1 + bob, 7, 1, accentSoft);

  // ---- Arms: slate vambraces + slate fists ----
  vbox(ctx, -20, 2 + bob, 7, 7, base);
  vbox(ctx, 13, 2 + bob, 7, 7, base);
  px(ctx, -19, 3 + bob, 5, 1, baseLit);
  px(ctx, 14, 3 + bob, 5, 1, baseLit);
  vbox(ctx, -19, 9 + bob, 6, 5, adj(base, 0.8));
  vbox(ctx, 13, 9 + bob, 6, 5, adj(base, 0.8));

  // ---- Stylized BLUE PANTHER HEAD (Mr_Checkbook logo geometry) ----
  const hy = -26 + bob; // head top

  // Sleek angled ears (sharp triangles, wide-set like the logo)
  poly(ctx, [[-13, hy + 6], [-16, hy - 6], [-5, hy + 1]], fur);
  poly(ctx, [[13, hy + 6], [16, hy - 6], [5, hy + 1]], fur);
  // Inner-ear accent notches (deep cyan shade)
  poly(ctx, [[-12, hy + 4], [-14, hy - 3], [-8, hy + 1]], furDeep);
  poly(ctx, [[12, hy + 4], [14, hy - 3], [8, hy + 1]], furDeep);
  // Ear rim highlights
  px(ctx, -15, hy - 4, 2, 3, furLit);
  px(ctx, 13, hy - 4, 2, 3, furLit);

  // Skull: wide angular dome tapering to the snout
  poly(
    ctx,
    [
      [-13, hy + 4], // left temple
      [-10, hy], // left brow rise
      [10, hy], // right brow rise
      [13, hy + 4], // right temple
      [11, hy + 12], // right cheek
      [6, hy + 16], // jaw corner
      [-6, hy + 16],
      [-11, hy + 12],
    ],
    fur,
  );
  // Env-mapped metallic blue sheen across the brow (top light band)
  poly(
    ctx,
    [
      [-10, hy],
      [10, hy],
      [11, hy + 3],
      [-11, hy + 3],
    ],
    furLit,
    '',
    0,
  );
  px(ctx, -8, hy + 1, 6, 1, mix(furLit, white, 0.4)); // left brow glint
  px(ctx, 2, hy + 1, 6, 1, mix(furLit, white, 0.25)); // right brow glint
  // Sharp angled brow ridge shadow over the eyes (deep cyan)
  poly(ctx, [[-9, hy + 4], [-2, hy + 6], [-2, hy + 8], [-9, hy + 7]], furDeep, '', 0);
  poly(ctx, [[9, hy + 4], [2, hy + 6], [2, hy + 8], [9, hy + 7]], furDeep, '', 0);

  // ---- MAGENTA LIGHTNING-BOLT FLAIR on the brow/forehead (logo crest) ----
  glow(ctx, 0, hy + 3, 6, accent, 0.35);
  poly(
    ctx,
    [
      [2, hy - 4], // bolt tip above the skull (between the ears)
      [-3, hy + 3], // upper left shoulder of the Z-step
      [0, hy + 3], // inner notch
      [-2, hy + 8], // lower point driving toward the snout
      [3, hy + 1], // right re-entry of the Z-step
      [0, hy + 1],
    ],
    accent,
  );
  px(ctx, 1, hy - 3, 1, 2, mix(accent, white, 0.5)); // bolt hot edge glint
  px(ctx, -2, hy + 5, 1, 2, white); // white spark pixel on the bolt

  // Glowing panther eyes: sharp angled slits (readable 1x-3x)
  glow(ctx, -5, hy + 9, 5, eye, 0.35);
  glow(ctx, 5, hy + 9, 5, eye, 0.35);
  poly(ctx, [[-9, hy + 7], [-2, hy + 9], [-3, hy + 11], [-8, hy + 10]], eye);
  poly(ctx, [[9, hy + 7], [2, hy + 9], [3, hy + 11], [8, hy + 10]], eye);
  px(ctx, -6, hy + 9, 2, 1, eyeCore);
  px(ctx, 4, hy + 9, 2, 1, eyeCore);

  // Sharp snout wedge + nose + muzzle line
  poly(ctx, [[-5, hy + 12], [5, hy + 12], [3, hy + 16], [-3, hy + 16]], furDeep);
  px(ctx, -2, hy + 12, 4, 2, '#0d111b'); // nose
  px(ctx, -1, hy + 12, 2, 1, white); // nose glint
  px(ctx, -3, hy + 15, 6, 1, '#0d111b'); // mouth seam
  // Cheek whisker accents (white small-accent fill)
  px(ctx, -10, hy + 12, 3, 1, white);
  px(ctx, 7, hy + 12, 3, 1, white);

  if (isBack) {
    // Back view: cyan helm nape + magenta spine accent, panther ears still read
    poly(ctx, [[-8, hy + 8], [8, hy + 8], [6, hy + 14], [-6, hy + 14]], furDeep);
    px(ctx, -1, hy + 4, 2, 10, accent); // spine accent line
    px(ctx, -6, hy + 1, 12, 1, mix(furLit, white, 0.2));
  }
};

