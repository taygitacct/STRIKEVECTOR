import type { BespokeSpriteDrawer, ExtraSpritePalette } from './_shared';
import { adj, ell, glow, groundShadow, metalBox, mix, poly, px, vbox } from './_shared';

export const drawPyrelisk: BespokeSpriteDrawer = (ctx, pal: ExtraSpritePalette, isBack, t) => {
  const y = Math.sin(t * 2.1) * 1.1;
  const heat = 0.5 + 0.5 * Math.sin(t * 3.6);
  const hide = pal.shiny ? '#3c2352' : '#2f2531';
  const plate = pal.shiny ? '#6b4489' : '#4c3e4b';
  const lava = pal.shiny ? '#3fdcff' : '#ff7d1c';
  const hot = pal.shiny ? '#dcfbff' : '#ffe392';
  const tw = Math.sin(t * 2.6) * 1.8;

  groundShadow(ctx, 0, 24, 19, 5);

  // --- tail: tapered obsidian segments whipping right ---
  vbox(ctx, 8, 10 + y, 10, 9, hide);
  vbox(ctx, 16, 6 + y + tw * 0.25, 8, 8, hide);
  vbox(ctx, 22, 1 + y + tw * 0.55, 7, 7, plate);
  vbox(ctx, 26, -5 + y + tw * 0.8, 5, 6, plate);
  poly(ctx, [[26, -3 + y + tw], [33, -13 + y + tw], [29, 1 + y + tw]], lava);
  glow(ctx, 30, -7 + y + tw, 8, lava);

  // --- haunches + clawed feet ---
  vbox(ctx, -19, 8 + y, 12, 13, hide);
  vbox(ctx, 7, 8 + y, 12, 13, hide);
  vbox(ctx, -18, 11 + y, 10, 4, adj(plate, 1.15, 8));
  vbox(ctx, 8, 11 + y, 10, 4, adj(plate, 1.15, 8));
  metalBox(ctx, -18, 19 + y, 10, 5, plate);
  metalBox(ctx, 8, 19 + y, 10, 5, plate);
  for (let i = 0; i < 3; i += 1) {
    px(ctx, -18 + i * 4, 22 + y, 2, 3, hot);
    px(ctx, 9 + i * 4, 22 + y, 2, 3, hot);
  }

  // --- torso: tapered armored barrel with belly scutes ---
  poly(ctx, [[-15, 15 + y], [15, 15 + y], [12, -4 + y], [-12, -4 + y]], hide);
  poly(ctx, [[-12, 13 + y], [12, 13 + y], [9, 0 + y], [-9, 0 + y]], adj(hide, 1.35, 10));
  for (let i = 0; i < 3; i += 1) {
    const bw = 18 - i * 4;
    vbox(ctx, -bw / 2, 1 + y + i * 4, bw, 3, adj(plate, 1 - i * 0.1));
  }
  ell(ctx, 0, 7 + y, 7, 5, adj(lava, 0.55));
  ell(ctx, 0, 7 + y, 4, 3, hot);
  glow(ctx, 0, 7 + y, 13, lava);
  px(ctx, -9, 4 + y, 4, 1, mix(lava, hot, heat));
  px(ctx, 5, 10 + y, 5, 1, mix(lava, hot, heat));

  // --- dorsal frill fan ---
  const fr = 17 + Math.sin(t * 1.7) * 1.6;
  const fan: [number, number][] = [[-12, -2 + y], [12, -2 + y]];
  for (let i = 3; i >= -3; i -= 1) {
    const a = -Math.PI / 2 + i * 0.4;
    const rr = fr - Math.abs(i) * 1.4;
    fan.push([Math.cos(a) * rr * 1.25, -4 + y + Math.sin(a) * rr * 0.92]);
  }
  poly(ctx, fan, adj(plate, 0.78));
  for (let i = -3; i <= 3; i += 1) {
    const a = -Math.PI / 2 + i * 0.4;
    const rr = fr - Math.abs(i) * 1.4;
    poly(ctx, [
      [Math.cos(a - 0.15) * rr * 1.25, -4 + y + Math.sin(a - 0.15) * rr * 0.92],
      [Math.cos(a) * (rr + 3) * 1.25, -4 + y + Math.sin(a) * (rr + 3) * 0.92],
      [Math.cos(a + 0.15) * rr * 1.25, -4 + y + Math.sin(a + 0.15) * rr * 0.92],
    ], mix(lava, plate, 0.32));
  }
  glow(ctx, 0, -13 + y, 16, lava);

  // --- horns ---
  poly(ctx, [[-9, -20 + y], [-17, -29 + y], [-6, -23 + y]], plate);
  poly(ctx, [[9, -20 + y], [17, -29 + y], [6, -23 + y]], plate);
  px(ctx, -16, -28 + y, 3, 2, mix(lava, hot, heat));
  px(ctx, 13, -28 + y, 3, 2, mix(lava, hot, heat));

  // --- head wedge ---
  poly(ctx, [[-13, -3 + y], [13, -3 + y], [15, -13 + y], [9, -21 + y], [-9, -21 + y], [-15, -13 + y]], hide);
  metalBox(ctx, -14, -17 + y, 28, 5, plate);
  vbox(ctx, -4, -23 + y, 8, 5, plate);

  if (!isBack) {
    poly(ctx, [[-11, -15 + y], [-3, -13 + y], [-3, -9 + y], [-11, -11 + y]], adj(lava, 0.4));
    poly(ctx, [[11, -15 + y], [3, -13 + y], [3, -9 + y], [11, -11 + y]], adj(lava, 0.4));
    px(ctx, -10, -14 + y, 6, 2, hot);
    px(ctx, 4, -14 + y, 6, 2, hot);
    glow(ctx, -7, -12 + y, 7, lava);
    glow(ctx, 7, -12 + y, 7, lava);
    poly(ctx, [[-9, -6 + y], [9, -6 + y], [6, 1 + y], [-6, 1 + y]], '#150d16');
    for (let i = 0; i < 4; i += 1) {
      px(ctx, -7 + i * 4, -6 + y, 2, 3, hot);
      px(ctx, -5 + i * 4, -2 + y, 2, 3, hot);
    }
    px(ctx, -3, -3 + y, 6, 2, mix(lava, hot, heat));
  } else {
    for (let i = 0; i < 3; i += 1) {
      vbox(ctx, -8 + i * 1, -18 + y + i * 5, 16 - i * 2, 4, adj(plate, 1 - i * 0.12));
    }
    for (let i = 0; i < 4; i += 1) {
      px(ctx, -2, -20 + y + i * 5, 4, 2, mix(lava, hot, heat));
      glow(ctx, 0, -19 + y + i * 5, 5, lava);
    }
  }

  // --- embers ---
  for (let i = 0; i < 6; i += 1) {
    const ph = (t * 0.55 + i * 0.37) % 1;
    const ex = Math.sin(i * 2.1 + t * 1.4) * (9 + i * 2.5);
    const ey = -16 - ph * 20 + y;
    const s = ph < 0.5 ? 2 : 1;
    px(ctx, ex, ey, s, s, mix(hot, lava, ph));
  }
};
