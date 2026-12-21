/**
 * Batch 8 draft — X-ELIXIR (BLAZE / horned) — Arcane Glass Elixir Golem.
 * Material showcase: GLASS body shell (translucent gradient, rim light,
 * refraction glints) filled with phase-animated BUBBLING energy liquid
 * (emissive core + rising bubble pixels), horned glass decanters, and a
 * swirling cork-plug head. Frozen pose t=0.13, bbox 68x66, anchor (0,26).
 */
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, energyPoly, glassBox, glow, groundShadow, mix, px, poly, vbox } from './_shared';

export const drawXElixir: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const breathe = Math.sin(t * 3.2) * 1.1;
  const glass = pal.shiny ? '#fde047' : '#c084fc';
  const liquid = pal.shiny ? '#fb923c' : '#a855f7';
  const liquidHot = pal.shiny ? '#fef08a' : '#f0abfc';
  const cork = '#92400e';

  groundShadow(ctx, 20, 6, 26, liquidHot);
  glow(ctx, 0, -2 + breathe, 32, liquid, 0.26);

  // ---- Stubby glass legs (decanter feet) ----
  glassBox(ctx, -11, 14, 9, 11, glass);
  glassBox(ctx, 2, 14, 9, 11, glass);
  // Liquid pooled inside feet
  px(ctx, -10, 19, 7, 5, liquid);
  px(ctx, 3, 19, 7, 5, liquid);
  px(ctx, -10, 19, 7, 1, liquidHot);
  px(ctx, 3, 19, 7, 1, liquidHot);

  // ---- Round flask torso: glass shell + emissive liquid volume ----
  const bodyPts: [number, number][] = [
    [-15, -6 + breathe],
    [-17, 4 + breathe],
    [-13, 15],
    [13, 15],
    [17, 4 + breathe],
    [15, -6 + breathe],
  ];
  // Liquid fill first (behind glass walls)
  energyPoly(ctx, bodyPts, liquidHot, adj(liquid, 0.7), -8, 16, '', mix(liquidHot, '#ffffff', 0.3));
  // Rising bubble pixels (phase-animated with t, frozen at 0.13)
  const b1 = ((t * 5) % 1) * 18;
  px(ctx, -6, 10 - b1, 2, 2, liquidHot);
  px(ctx, 4, 12 - ((b1 + 7) % 18), 2, 2, mix(liquidHot, '#ffffff', 0.5));
  px(ctx, 9, 6 - ((b1 + 3) % 14), 1, 1, '#f0f9ff');
  px(ctx, -10, 4 - ((b1 + 11) % 12), 1, 1, liquidHot);

  // ---- Tapered armored chest plates framing the X (armor over glass) ----
  const plate = mix(glass, '#0d111b', 0.45);
  const plateLit = mix(glass, '#ffffff', 0.3);
  // Left tapered pauldron plate
  poly(
    ctx,
    [
      [-15, -6 + breathe],
      [-9, -7 + breathe],
      [-7, 12],
      [-13, 13],
      [-16, 2 + breathe],
    ],
    plate,
  );
  px(ctx, -14, -5 + breathe, 5, 1, plateLit); // top bevel L
  px(ctx, -13, 12, 5, 1, adj(plate, 0.6)); // bottom shade L
  // Right tapered pauldron plate
  poly(
    ctx,
    [
      [15, -6 + breathe],
      [9, -7 + breathe],
      [7, 12],
      [13, 13],
      [16, 2 + breathe],
    ],
    plate,
  );
  px(ctx, 9, -5 + breathe, 5, 1, plateLit); // top bevel R
  px(ctx, 8, 12, 5, 1, adj(plate, 0.6)); // bottom shade R
  // Hexagonal beveled frame around the X emblem
  const hexPts: [number, number][] = [
    [0, -5 + breathe],
    [9, 0 + breathe],
    [9, 7],
    [0, 12],
    [-9, 7],
    [-9, 0 + breathe],
  ];
  poly(ctx, hexPts, adj(plate, 0.7));
  poly(ctx, hexPts, 'rgba(0,0,0,0)', plateLit, 1.4); // beveled bright frame edge
  px(ctx, -8, 1 + breathe, 1, 5, plateLit); // inner left bevel tick
  px(ctx, 7, 1 + breathe, 1, 5, adj(plate, 0.55)); // inner right shade tick

  // X emblem (namesake) glowing inside the hex frame
  poly(ctx, [[-5, -2 + breathe], [-2, -2 + breathe], [5, 8 + breathe], [2, 8 + breathe]], '#fdf4ff');
  poly(ctx, [[5, -2 + breathe], [2, -2 + breathe], [-5, 8 + breathe], [-2, 8 + breathe]], '#fdf4ff');
  glow(ctx, 0, 3 + breathe, 8, liquidHot, 0.3);

  // Glass shell over everything
  poly(ctx, bodyPts, 'rgba(0,0,0,0)', glass, 2.2);
  glassBox(ctx, -14, -5 + breathe, 4, 14, glass); // left wall light band
  px(ctx, 11, -3 + breathe, 2, 10, mix(glass, '#ffffff', 0.6)); // right rim light

  // ---- Glass arms with cork-gloved fists ----
  glassBox(ctx, -22, -2 + breathe, 7, 10, glass);
  glassBox(ctx, 15, -2 + breathe, 7, 10, glass);
  vbox(ctx, -23, 7 + breathe, 8, 7, cork);
  vbox(ctx, 15, 7 + breathe, 8, 7, cork);
  px(ctx, -22, 8 + breathe, 6, 1, adj(cork, 1.4));
  px(ctx, 16, 8 + breathe, 6, 1, adj(cork, 1.4));

  // ---- Neck ring + cork stopper head with vertical detail ----
  vbox(ctx, -6, -12 + breathe, 12, 5, adj(glass, 0.8));
  px(ctx, -6, -12 + breathe, 12, 1, mix(glass, '#ffffff', 0.4)); // neck ring top bevel
  px(ctx, -6, -8 + breathe, 12, 1, adj(glass, 0.55)); // neck ring under-shade
  // Stacked collar rings above the cork (vertical crown structure)
  vbox(ctx, -7, -14 + breathe, 14, 2, adj(cork, 0.8));
  vbox(ctx, -6, -16 + breathe, 12, 2, cork);
  px(ctx, -6, -16 + breathe, 12, 1, adj(cork, 1.3)); // collar ring light
  vbox(ctx, -5, -24 + breathe, 10, 8, cork); // cork head (taller now)
  // Vertical engraved band down the cork front
  px(ctx, -1, -23 + breathe, 2, 6, adj(cork, 0.7));
  px(ctx, -1, -23 + breathe, 1, 6, adj(cork, 1.25));
  // Cork top light + wax drip rim
  px(ctx, -4, -24 + breathe, 8, 1, adj(cork, 1.4));
  px(ctx, -5, -24 + breathe, 2, 3, mix(liquid, '#ffffff', 0.25)); // wax drip L
  px(ctx, 3, -24 + breathe, 2, 2, mix(liquid, '#ffffff', 0.25)); // wax drip R
  px(ctx, -3, -17 + breathe, 6, 1, adj(cork, 0.7)); // cork grain
  // Eyes glowing THROUGH the cork stopper
  if (!isBack) {
    px(ctx, -3, -20 + breathe, 2, 3, liquidHot);
    px(ctx, 1, -20 + breathe, 2, 3, liquidHot);
    px(ctx, -3, -20 + breathe, 1, 1, '#ffffff');
    px(ctx, 1, -20 + breathe, 1, 1, '#ffffff');
    px(ctx, -2, -16 + breathe, 4, 1, '#0d111b'); // tiny determined mouth
  } else {
    px(ctx, -3, -20 + breathe, 6, 5, adj(cork, 0.75));
  }

  // ---- Horned side decanters (BLAZE horned silhouette) ----
  poly(
    ctx,
    [
      [-15, -6 + breathe],
      [-24, -14 + breathe],
      [-26, -4 + breathe],
      [-18, 0 + breathe],
    ],
    glass,
  );
  poly(
    ctx,
    [
      [15, -6 + breathe],
      [24, -14 + breathe],
      [26, -4 + breathe],
      [18, 0 + breathe],
    ],
    glass,
  );
  // ---- Horn-tip ENERGY/CRYSTAL HOUSINGS (beveled exhaust vents) ----
  // Left housing: dark metal socket clamping the horn, emissive crystal core
  poly(
    ctx,
    [
      [-22, -10 + breathe],
      [-25, -13 + breathe],
      [-27, -9 + breathe],
      [-24, -6 + breathe],
    ],
    '#312e81',
  );
  px(ctx, -25, -12 + breathe, 3, 1, '#818cf8'); // housing top rim light L
  px(ctx, -24, -7 + breathe, 3, 1, '#1e1b4b'); // housing under-shade L
  px(ctx, -26, -11 + breathe, 2, 2, liquidHot); // crystal core L
  px(ctx, -26, -11 + breathe, 1, 1, '#ffffff');
  // Right housing (mirrored)
  poly(
    ctx,
    [
      [22, -10 + breathe],
      [25, -13 + breathe],
      [27, -9 + breathe],
      [24, -6 + breathe],
    ],
    '#312e81',
  );
  px(ctx, 22, -12 + breathe, 3, 1, '#818cf8'); // housing top rim light R
  px(ctx, 21, -7 + breathe, 3, 1, '#1e1b4b'); // housing under-shade R
  px(ctx, 24, -11 + breathe, 2, 2, liquidHot); // crystal core R
  px(ctx, 25, -11 + breathe, 1, 1, '#ffffff');
  // Vent exhaust glow from the housing cores (phase-animated)
  const ventPulse = Math.sin(t * 9) > -0.3;
  glow(ctx, -25, -10 + breathe, 5, liquidHot, ventPulse ? 0.45 : 0.25);
  glow(ctx, 25, -10 + breathe, 5, liquidHot, ventPulse ? 0.45 : 0.25);
  // Heat shimmer pixels venting outward
  px(ctx, -28, -12 + breathe, 1, 2, mix(liquidHot, '#ffffff', 0.4));
  px(ctx, 27, -12 + breathe, 1, 2, mix(liquidHot, '#ffffff', 0.4));

  // ---- Cork cap plume vapor (phase animated) ----
  const puff = Math.sin(t * 6) > 0;
  if (puff) {
    px(ctx, 0, -27 + breathe, 2, 2, mix(liquidHot, '#ffffff', 0.4));
    px(ctx, 2, -30 + breathe, 2, 2, 'rgba(240,171,252,0.6)');
  } else {
    px(ctx, -2, -29 + breathe, 2, 2, 'rgba(240,171,252,0.6)');
  }
};