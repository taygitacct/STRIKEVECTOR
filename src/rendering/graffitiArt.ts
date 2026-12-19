import type { Graphics } from 'pixi.js';
import type { GameMode, StageConfig } from '../game/types';

export interface GraffitiDrawContext {
  bg: Graphics;
  mode: GameMode;
  stage: StageConfig;
  arenaWidth: number;
  waveNumber: number;
  level: number;
  isDarkSouls: boolean;
}

type RandFn = () => number;

function makePrng(seedInit: number): RandFn {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function resolveSprayPalette(
  mode: GameMode,
  pal: StageConfig['palette'],
  isDarkSouls: boolean,
): number[] {
  if (isDarkSouls || mode === 'dark_souls') {
    return [0xd97706, 0x94a3b8, 0xb45309, pal.accent, 0x64748b];
  }
  switch (mode) {
    case 'homestar':
      return [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, pal.accent];
    case 'dragon_ball':
      return [0xf97316, 0xfacc15, 0x38bdf8, 0xef4444, pal.accent];
    case 'matrix':
      return [0x22c55e, 0x10b981, 0x4ade80, 0x059669, pal.accent];
    case 'playstation':
      return [0x38bdf8, 0xf472b6, 0x34d399, 0xef4444, pal.accent];
    case 'nintendo':
      return [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, pal.accent];
    case 'xbox':
      return [0x22c55e, 0x84cc16, 0x10b981, 0xe2e8f0, pal.accent];
    case 'cyberpunk':
      return [0xfacc15, 0x22d3ee, 0xf43f5e, 0xa855f7, pal.accent];
    case 'one_piece':
      return [0xef4444, 0xfacc15, 0x38bdf8, 0xf59e0b, pal.accent];
    case 'sega_genesis':
      return [0x2563eb, 0xfacc15, 0x38bdf8, 0xef4444, pal.accent];
    case 'jujutsu_kaisen':
      return [0x6366f1, 0x38bdf8, 0xef4444, 0xa855f7, pal.accent];
    case 'demon_slayer':
      return [0x10b981, 0xf97316, 0x38bdf8, 0xc084fc, pal.accent];
    case 'chainsaw_man':
      return [0xf97316, 0xef4444, 0xfacc15, 0x94a3b8, pal.accent];
    case 'hazbin_hotel':
      return [0xf43f5e, 0xfbbf24, 0xec4899, 0xa855f7, pal.accent];
    case 'hades':
      return [0xef4444, 0xf59e0b, 0x10b981, 0x38bdf8, pal.accent];
    case 'hollow_knight':
      return [0xe2e8f0, 0x93c5fd, 0x38bdf8, 0xfbbf24, pal.accent];
    case 'jojo':
      return [0xd946ef, 0xfacc15, 0x38bdf8, 0xf43f5e, pal.accent];
    case 'bleach':
      return [0xf97316, 0x38bdf8, 0xe2e8f0, 0xef4444, pal.accent];
    case 'arcane':
      return [0x38bdf8, 0xec4899, 0xf59e0b, 0x22d3ee, pal.accent];
    case 'doom':
      return [0xef4444, 0xf97316, 0xd97706, 0xb91c1c, pal.accent];
    case 'roguelike':
    case 'coop_roguelike':
      return [0xa855f7, 0x38bdf8, 0xfacc15, 0x10b981, pal.accent];
    case 'pvp':
      return [0xef4444, 0x38bdf8, 0xfacc15, 0xf43f5e, pal.accent];
    default:
      return [
        pal.accent,
        pal.hazardColor,
        pal.platformStroke,
        0x38bdf8,
        0xfacc15,
        0xf43f5e,
        0xa855f7,
        0x10b981,
      ];
  }
}

function drawPolygonStar(
  bg: Graphics,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  rot: number,
  col: number,
  fillAlpha: number,
  strokeAlpha: number,
): void {
  const pts: number[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  if (fillAlpha > 0) bg.poly(pts).fill({ color: col, alpha: fillAlpha });
  bg.poly(pts).stroke({ width: 3.2, color: col, alpha: strokeAlpha, join: 'round' });
}

function drawRegularPoly(
  bg: Graphics,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rot: number,
  col: number,
  fillAlpha: number,
  strokeAlpha: number,
  strokeWidth = 3.5,
): void {
  const pts: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  if (fillAlpha > 0) bg.poly(pts).fill({ color: col, alpha: fillAlpha });
  bg.poly(pts).stroke({ width: strokeWidth, color: col, alpha: strokeAlpha, join: 'round' });
}

function drawSprayBackdropMist(
  bg: Graphics,
  arenaWidth: number,
  floorY: number,
  sprayPalette: number[],
  rand: RandFn,
  subtle: boolean,
): void {
  const cloudCount = subtle ? 4 : 6;
  const alphaMul = subtle ? 0.52 : 1;

  for (let i = 0; i < cloudCount; i++) {
    const cx = 130 + rand() * (arenaWidth - 260);
    const cy = 115 + rand() * (floorY - 215);
    const col = sprayPalette[Math.floor(rand() * sprayPalette.length)];
    const baseR = 48 + rand() * 74;

    bg.circle(cx, cy, baseR).fill({ color: col, alpha: 0.075 * alphaMul });
    bg.circle(cx + (rand() - 0.5) * 28, cy + (rand() - 0.5) * 22, baseR * 0.54).fill({
      color: col,
      alpha: 0.115 * alphaMul,
    });

    const dots = subtle ? 5 : 9;
    for (let d = 0; d < dots; d++) {
      const ang = rand() * Math.PI * 2;
      const dist = baseR * (0.45 + rand() * 0.72);
      bg.circle(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 2 + rand() * 4).fill({
        color: col,
        alpha: 0.21 * alphaMul,
      });
    }

    if (!subtle) {
      const dripCount = 1 + Math.floor(rand() * 3);
      for (let dr = 0; dr < dripCount; dr++) {
        const dx = cx + (rand() - 0.5) * baseR * 0.85;
        const dy = cy + baseR * 0.28;
        const dLen = 28 + rand() * 78;
        bg.moveTo(dx, dy).lineTo(dx, Math.min(floorY - 14, dy + dLen));
        bg.stroke({ width: 2.3 + rand() * 2.2, color: col, alpha: 0.26, cap: 'round' });
      }
    }
  }
}

function drawAbstractRandomMotif(
  bg: Graphics,
  mx: number,
  my: number,
  sz: number,
  col: number,
  rand: RandFn,
): void {
  const kind = Math.floor(rand() * 4);
  if (kind === 0) {
    const startA = rand() * Math.PI;
    bg.beginPath().arc(mx, my, sz, startA, startA + Math.PI * 1.45);
    bg.stroke({ width: 6, color: col, alpha: 0.26, cap: 'round' });
    bg.beginPath().arc(mx, my, sz * 0.62, startA + 1.2, startA + 1.2 + Math.PI * 1.35);
    bg.stroke({ width: 3.5, color: 0xffffff, alpha: 0.2, cap: 'round' });
  } else if (kind === 1) {
    const dir = rand() < 0.5 ? 1 : -1;
    bg.moveTo(mx - sz * dir, my + sz * 0.45)
      .lineTo(mx - sz * 0.15 * dir, my - sz * 0.5)
      .lineTo(mx + sz * 0.2 * dir, my + sz * 0.12)
      .lineTo(mx + sz * dir, my - sz * 0.48);
    bg.stroke({ width: 9, color: 0x05070c, alpha: 0.55, cap: 'round', join: 'round' });
    bg.moveTo(mx - sz * dir, my + sz * 0.45)
      .lineTo(mx - sz * 0.15 * dir, my - sz * 0.5)
      .lineTo(mx + sz * 0.2 * dir, my + sz * 0.12)
      .lineTo(mx + sz * dir, my - sz * 0.48);
    bg.stroke({ width: 4.5, color: col, alpha: 0.36, cap: 'round', join: 'round' });
  } else if (kind === 2) {
    const sides = 5 + Math.floor(rand() * 3);
    drawPolygonStar(bg, mx, my, sz, sz * 0.52, Math.max(4, Math.floor(sides * 0.7)), rand() * Math.PI * 2, col, 0.12, 0.32);
  } else {
    for (let s = -2; s <= 2; s++) {
      const off = s * 16;
      bg.moveTo(mx - sz * 0.7 + off, my + sz * 0.55).lineTo(mx + sz * 0.2 + off, my - sz * 0.65);
    }
    bg.stroke({ width: 5, color: col, alpha: 0.24, cap: 'round' });
  }
}

function drawThemedMotif(
  bg: Graphics,
  mode: GameMode,
  isDarkSouls: boolean,
  mx: number,
  my: number,
  sz: number,
  col: number,
  altCol: number,
  slotIdx: number,
  rand: RandFn,
): void {
  const variant = (slotIdx + Math.floor(rand() * 2)) % 3;

  if (isDarkSouls || mode === 'dark_souls') {
    if (variant === 0) {
      // Darksign eclipse ring
      bg.circle(mx, my, sz * 0.72).stroke({ width: 5, color: 0xf97316, alpha: 0.2 });
      bg.circle(mx, my, sz * 0.62).stroke({ width: 2.5, color: 0xfde047, alpha: 0.16 });
      bg.circle(mx, my, sz * 0.52).fill({ color: 0x05070c, alpha: 0.35 });
    } else if (variant === 1) {
      // Coiled sword silhouette
      bg.moveTo(mx, my + sz * 0.75).lineTo(mx, my - sz * 0.72);
      bg.stroke({ width: 4.5, color: 0x94a3b8, alpha: 0.22, cap: 'round' });
      bg.moveTo(mx - sz * 0.38, my - sz * 0.26).lineTo(mx + sz * 0.38, my - sz * 0.26);
      bg.stroke({ width: 4, color: 0xd97706, alpha: 0.22, cap: 'round' });
      bg.beginPath().arc(mx, my + sz * 0.48, sz * 0.36, Math.PI * 1.15, Math.PI * 1.85);
      bg.stroke({ width: 2.5, color: 0xf97316, alpha: 0.18, cap: 'round' });
    } else {
      // Gothic diamond rune sigil
      drawRegularPoly(bg, mx, my, sz * 0.7, 4, 0, 0x94a3b8, 0.05, 0.2, 2.6);
      drawRegularPoly(bg, mx, my, sz * 0.42, 4, Math.PI / 4, 0xd97706, 0.04, 0.18, 2);
    }
    return;
  }

  switch (mode) {
    case 'homestar': {
      if (variant === 0) {
        // Trogdor dragon-S curve stencil + wing flare
        bg.moveTo(mx - sz * 0.45, my - sz * 0.55)
          .lineTo(mx + sz * 0.35, my - sz * 0.55)
          .lineTo(mx - sz * 0.38, my + sz * 0.02)
          .lineTo(mx + sz * 0.42, my + sz * 0.02)
          .lineTo(mx - sz * 0.28, my + sz * 0.62);
        bg.stroke({ width: 7.5, color: 0x05070c, alpha: 0.45, cap: 'round', join: 'round' });
        bg.moveTo(mx - sz * 0.45, my - sz * 0.55)
          .lineTo(mx + sz * 0.35, my - sz * 0.55)
          .lineTo(mx - sz * 0.38, my + sz * 0.02)
          .lineTo(mx + sz * 0.42, my + sz * 0.02)
          .lineTo(mx - sz * 0.28, my + sz * 0.62);
        bg.stroke({ width: 4.5, color: col, alpha: 0.34, cap: 'round', join: 'round' });
      } else if (variant === 1) {
        // Starburst pennant + Homestar star
        drawPolygonStar(bg, mx, my, sz * 0.85, sz * 0.36, 5, -Math.PI / 2, col, 0.12, 0.34);
      } else {
        // Propeller cap dome & cheese wedge
        bg.beginPath().arc(mx, my + sz * 0.2, sz * 0.62, Math.PI, 0);
        bg.fill({ color: altCol, alpha: 0.14 }).stroke({ width: 3.5, color: col, alpha: 0.32 });
        bg.moveTo(mx - sz * 0.5, my - sz * 0.45).lineTo(mx + sz * 0.5, my - sz * 0.45);
        bg.stroke({ width: 4, color: 0xfacc15, alpha: 0.34, cap: 'round' });
      }
      break;
    }

    case 'dragon_ball': {
      if (variant === 0) {
        // Dragon Ball orb with stenciled star cluster
        bg.circle(mx, my, sz * 0.72).fill({ color: 0xf97316, alpha: 0.14 }).stroke({ width: 4.5, color: 0xfacc15, alpha: 0.34 });
        const starOffsets = [
          [0, -0.22],
          [-0.24, 0.1],
          [0.24, 0.1],
          [0, 0.28],
        ];
        for (const [ox, oy] of starOffsets) {
          drawPolygonStar(bg, mx + ox * sz, my + oy * sz, sz * 0.14, sz * 0.06, 5, -Math.PI / 2, 0xef4444, 0.28, 0.38);
        }
      } else if (variant === 1) {
        // Saiyan aura flame crown
        const pts = [
          mx - sz * 0.68, my + sz * 0.55,
          mx - sz * 0.52, my - sz * 0.15,
          mx - sz * 0.25, my + sz * 0.12,
          mx, my - sz * 0.78,
          mx + sz * 0.26, my + sz * 0.1,
          mx + sz * 0.54, my - sz * 0.22,
          mx + sz * 0.68, my + sz * 0.55,
        ];
        bg.poly(pts).fill({ color: col, alpha: 0.11 }).stroke({ width: 3.8, color: 0xfacc15, alpha: 0.34, join: 'round' });
      } else {
        // Capsule Corp dual-ring & crosshair radar
        bg.circle(mx, my, sz * 0.68).stroke({ width: 4, color: altCol, alpha: 0.28 });
        bg.circle(mx, my, sz * 0.34).stroke({ width: 2.5, color: 0xffffff, alpha: 0.22 });
        bg.moveTo(mx - sz * 0.85, my).lineTo(mx + sz * 0.85, my).moveTo(mx, my - sz * 0.85).lineTo(mx, my + sz * 0.85);
        bg.stroke({ width: 2.2, color: col, alpha: 0.22 });
      }
      break;
    }

    case 'matrix': {
      if (variant === 0) {
        // Abstract digital bar glyphs cluster (zero text)
        for (let c = -3; c <= 3; c++) {
          const bx = mx + c * (sz * 0.22);
          const segs = 2 + Math.floor(rand() * 3);
          let by = my - sz * 0.7;
          for (let s = 0; s < segs; s++) {
            const h = 10 + rand() * 18;
            bg.rect(bx - 3, by, 6, h).fill({ color: col, alpha: 0.16 + s * 0.05 });
            by += h + 9;
          }
        }
      } else if (variant === 1) {
        // Red & blue capsule pills tilted
        bg.roundRect(mx - sz * 0.55, my - sz * 0.18, sz * 0.5, sz * 0.24, 12)
          .fill({ color: 0xef4444, alpha: 0.16 })
          .stroke({ width: 2.8, color: 0xef4444, alpha: 0.32 });
        bg.roundRect(mx + sz * 0.08, my + sz * 0.08, sz * 0.5, sz * 0.24, 12)
          .fill({ color: 0x38bdf8, alpha: 0.16 })
          .stroke({ width: 2.8, color: 0x38bdf8, alpha: 0.32 });
      } else {
        // Construct concentric reticle + sentinel arcs
        bg.circle(mx, my, sz * 0.65).stroke({ width: 3.5, color: 0x22c55e, alpha: 0.28 });
        bg.beginPath().arc(mx, my, sz * 0.85, -0.5, 0.9);
        bg.stroke({ width: 3, color: 0x4ade80, alpha: 0.24, cap: 'round' });
        bg.beginPath().arc(mx, my, sz * 0.85, Math.PI - 0.5, Math.PI + 0.9);
        bg.stroke({ width: 3, color: 0x4ade80, alpha: 0.24, cap: 'round' });
      }
      break;
    }

    case 'playstation': {
      // Iconic Triangle, Circle, Cross, Square geometric button quartet
      const r = sz * 0.28;
      const d = sz * 0.44;
      // Triangle (top)
      drawRegularPoly(bg, mx, my - d, r, 3, -Math.PI / 2, 0x34d399, 0.08, 0.34, 4);
      // Circle (right)
      bg.circle(mx + d, my, r * 0.92).stroke({ width: 4, color: 0xf43f5e, alpha: 0.34 });
      // Cross (bottom)
      bg.moveTo(mx - r * 0.72, my + d - r * 0.72).lineTo(mx + r * 0.72, my + d + r * 0.72);
      bg.moveTo(mx + r * 0.72, my + d - r * 0.72).lineTo(mx - r * 0.72, my + d + r * 0.72);
      bg.stroke({ width: 4.5, color: 0x38bdf8, alpha: 0.36, cap: 'round' });
      // Square (left)
      bg.rect(mx - d - r * 0.82, my - r * 0.82, r * 1.64, r * 1.64).stroke({ width: 4, color: 0xf472b6, alpha: 0.34 });
      break;
    }

    case 'nintendo': {
      if (variant === 0) {
        // Triforce triple triangle emblem
        const s = sz * 0.42;
        drawRegularPoly(bg, mx, my - s * 0.78, s, 3, -Math.PI / 2, 0xfacc15, 0.14, 0.36, 3.5);
        drawRegularPoly(bg, mx - s * 0.86, my + s * 0.72, s, 3, -Math.PI / 2, 0xfacc15, 0.14, 0.36, 3.5);
        drawRegularPoly(bg, mx + s * 0.86, my + s * 0.72, s, 3, -Math.PI / 2, 0xfacc15, 0.14, 0.36, 3.5);
      } else if (variant === 1) {
        // Super Mushroom silhouette
        bg.beginPath().arc(mx, my + sz * 0.05, sz * 0.66, Math.PI, 0);
        bg.closePath().fill({ color: 0xef4444, alpha: 0.16 }).stroke({ width: 3.5, color: 0xef4444, alpha: 0.34 });
        bg.circle(mx, my - sz * 0.25, sz * 0.18).fill({ color: 0xffffff, alpha: 0.2 });
        bg.roundRect(mx - sz * 0.26, my + sz * 0.05, sz * 0.52, sz * 0.48, 8).stroke({ width: 3.2, color: 0xfde68a, alpha: 0.32 });
      } else {
        // Pixel D-pad cross + 5-pt star
        bg.rect(mx - sz * 0.18, my - sz * 0.58, sz * 0.36, sz * 1.16).fill({ color: col, alpha: 0.12 }).stroke({ width: 3, color: col, alpha: 0.3 });
        bg.rect(mx - sz * 0.58, my - sz * 0.18, sz * 1.16, sz * 0.36).fill({ color: col, alpha: 0.12 }).stroke({ width: 3, color: col, alpha: 0.3 });
      }
      break;
    }

    case 'xbox': {
      if (variant === 0) {
        // Glowing emerald split-X sphere emblem
        bg.circle(mx, my, sz * 0.72).fill({ color: 0x22c55e, alpha: 0.11 }).stroke({ width: 4, color: 0x84cc16, alpha: 0.34 });
        bg.moveTo(mx - sz * 0.46, my - sz * 0.48).quadraticCurveTo(mx, my - sz * 0.04, mx + sz * 0.46, my + sz * 0.48);
        bg.moveTo(mx + sz * 0.46, my - sz * 0.48).quadraticCurveTo(mx, my - sz * 0.04, mx - sz * 0.46, my + sz * 0.48);
        bg.stroke({ width: 6, color: 0x4ade80, alpha: 0.34, cap: 'round' });
      } else {
        // Hex armor plate & radar sweep
        drawRegularPoly(bg, mx, my, sz * 0.72, 6, Math.PI / 6, col, 0.1, 0.32, 3.8);
        bg.beginPath().arc(mx, my, sz * 0.44, -0.8, 1.4);
        bg.stroke({ width: 3.5, color: 0xe2e8f0, alpha: 0.28, cap: 'round' });
      }
      break;
    }

    case 'cyberpunk': {
      if (variant === 0) {
        // Oni cyber-mask horn crest
        bg.moveTo(mx - sz * 0.62, my - sz * 0.55)
          .lineTo(mx - sz * 0.32, my + sz * 0.55)
          .lineTo(mx, my + sz * 0.72)
          .lineTo(mx + sz * 0.32, my + sz * 0.55)
          .lineTo(mx + sz * 0.62, my - sz * 0.55)
          .lineTo(mx + sz * 0.26, my - sz * 0.12)
          .lineTo(mx - sz * 0.26, my - sz * 0.12)
          .closePath();
        bg.fill({ color: 0xf43f5e, alpha: 0.12 }).stroke({ width: 3.8, color: 0xfacc15, alpha: 0.34, join: 'round' });
      } else if (variant === 1) {
        // Targeting reticle brackets + glitch bars
        const b = sz * 0.62;
        bg.moveTo(mx - b, my - b * 0.45).lineTo(mx - b, my - b).lineTo(mx - b * 0.45, my - b);
        bg.moveTo(mx + b, my - b * 0.45).lineTo(mx + b, my - b).lineTo(mx + b * 0.45, my - b);
        bg.moveTo(mx - b, my + b * 0.45).lineTo(mx - b, my + b).lineTo(mx - b * 0.45, my + b);
        bg.moveTo(mx + b, my + b * 0.45).lineTo(mx + b, my + b).lineTo(mx + b * 0.45, my + b);
        bg.stroke({ width: 3.8, color: 0x22d3ee, alpha: 0.34, cap: 'round' });
        bg.rect(mx - b * 0.55, my - 8, b * 0.9, 6).fill({ color: 0xfacc15, alpha: 0.26 });
        bg.rect(mx - b * 0.25, my + 8, b * 0.85, 6).fill({ color: 0xf43f5e, alpha: 0.26 });
      } else {
        drawRegularPoly(bg, mx, my, sz * 0.66, 6, 0, col, 0.09, 0.3, 3.2);
        drawRegularPoly(bg, mx + sz * 0.36, my - sz * 0.26, sz * 0.34, 6, 0, altCol, 0.09, 0.28, 2.5);
      }
      break;
    }

    case 'one_piece': {
      if (variant === 0) {
        // Straw Hat stencil (dome, ribbon band, wide brim)
        bg.beginPath().arc(mx, my + sz * 0.06, sz * 0.46, Math.PI, 0);
        bg.closePath().fill({ color: 0xfacc15, alpha: 0.16 }).stroke({ width: 3.5, color: 0xfacc15, alpha: 0.36 });
        bg.rect(mx - sz * 0.46, my - sz * 0.04, sz * 0.92, sz * 0.12).fill({ color: 0xef4444, alpha: 0.28 });
        bg.ellipse(mx, my + sz * 0.1, sz * 0.82, sz * 0.14).stroke({ width: 4, color: 0xfacc15, alpha: 0.34 });
      } else if (variant === 1) {
        // Crossbones & skull silhouette
        bg.moveTo(mx - sz * 0.62, my - sz * 0.48).lineTo(mx + sz * 0.62, my + sz * 0.48);
        bg.moveTo(mx + sz * 0.62, my - sz * 0.48).lineTo(mx - sz * 0.62, my + sz * 0.48);
        bg.stroke({ width: 6, color: 0xe2e8f0, alpha: 0.22, cap: 'round' });
        bg.circle(mx, my - sz * 0.06, sz * 0.38).fill({ color: 0x0b0f18, alpha: 0.45 }).stroke({ width: 3.5, color: 0xffffff, alpha: 0.32 });
      } else {
        // Compass rose star
        drawPolygonStar(bg, mx, my, sz * 0.78, sz * 0.24, 4, 0, col, 0.14, 0.34);
        bg.circle(mx, my, sz * 0.46).stroke({ width: 2.5, color: 0x38bdf8, alpha: 0.24 });
      }
      break;
    }

    case 'sega_genesis': {
      if (variant === 0) {
        // Iconic golden power ring
        bg.circle(mx, my, sz * 0.68).stroke({ width: 10, color: 0x05070c, alpha: 0.42 });
        bg.circle(mx, my, sz * 0.68).stroke({ width: 6, color: 0xfacc15, alpha: 0.36 });
        bg.beginPath().arc(mx, my, sz * 0.68, -Math.PI * 0.85, -Math.PI * 0.2);
        bg.stroke({ width: 2.5, color: 0xffffff, alpha: 0.32, cap: 'round' });
      } else if (variant === 1) {
        // Blue lightning quill spikes
        bg.moveTo(mx - sz * 0.75, my + sz * 0.3)
          .lineTo(mx + sz * 0.45, my - sz * 0.62)
          .lineTo(mx + sz * 0.06, my - sz * 0.1)
          .lineTo(mx + sz * 0.72, my - sz * 0.05)
          .lineTo(mx + sz * 0.02, my + sz * 0.36)
          .lineTo(mx + sz * 0.52, my + sz * 0.62)
          .closePath();
        bg.fill({ color: 0x2563eb, alpha: 0.16 }).stroke({ width: 3.5, color: 0x38bdf8, alpha: 0.34, join: 'round' });
      } else {
        // Chaos diamond emerald shard
        drawRegularPoly(bg, mx, my, sz * 0.65, 4, 0, 0x10b981, 0.15, 0.36, 3.8);
      }
      break;
    }

    case 'jujutsu_kaisen': {
      if (variant === 0) {
        // Six-eyes concentric cursed spiral
        bg.circle(mx, my, sz * 0.72).stroke({ width: 4, color: 0x38bdf8, alpha: 0.3 });
        bg.beginPath().arc(mx, my, sz * 0.48, 0.2, Math.PI * 1.65);
        bg.stroke({ width: 4.5, color: 0x6366f1, alpha: 0.34, cap: 'round' });
        bg.circle(mx, my, sz * 0.18).fill({ color: 0x38bdf8, alpha: 0.26 });
      } else if (variant === 1) {
        // Jagged black-flash crimson/obsidian bolt
        bg.moveTo(mx - sz * 0.7, my - sz * 0.5)
          .lineTo(mx - sz * 0.12, my + sz * 0.06)
          .lineTo(mx + sz * 0.18, my - sz * 0.22)
          .lineTo(mx + sz * 0.72, my + sz * 0.55);
        bg.stroke({ width: 10, color: 0x05070c, alpha: 0.6, cap: 'round', join: 'round' });
        bg.moveTo(mx - sz * 0.7, my - sz * 0.5)
          .lineTo(mx - sz * 0.12, my + sz * 0.06)
          .lineTo(mx + sz * 0.18, my - sz * 0.22)
          .lineTo(mx + sz * 0.72, my + sz * 0.55);
        bg.stroke({ width: 4, color: 0xef4444, alpha: 0.36, cap: 'round', join: 'round' });
      } else {
        drawRegularPoly(bg, mx, my, sz * 0.7, 4, 0, 0x6366f1, 0.08, 0.32, 3.2);
        drawRegularPoly(bg, mx, my, sz * 0.48, 4, Math.PI / 4, 0xef4444, 0.08, 0.3, 2.8);
      }
      break;
    }

    case 'demon_slayer': {
      if (variant === 0) {
        // Checkered haori diamond blocks (emerald & charcoal)
        const cell = sz * 0.32;
        for (let r = -1; r <= 1; r++) {
          for (let c = -1; c <= 1; c++) {
            const isGreen = (r + c) % 2 === 0;
            bg.rect(mx + c * cell - cell * 0.5, my + r * cell - cell * 0.5, cell, cell).fill({
              color: isGreen ? 0x10b981 : 0x05070c,
              alpha: isGreen ? 0.24 : 0.4,
            });
          }
        }
      } else if (variant === 1) {
        // Sun-wheel rays emblem
        drawPolygonStar(bg, mx, my, sz * 0.78, sz * 0.42, 8, 0, 0xf97316, 0.12, 0.34);
        bg.circle(mx, my, sz * 0.28).fill({ color: 0xfacc15, alpha: 0.18 });
      } else {
        // Swirling water-breathing crest
        bg.beginPath().arc(mx, my, sz * 0.65, Math.PI * 0.85, Math.PI * 2.25);
        bg.stroke({ width: 5.5, color: 0x38bdf8, alpha: 0.32, cap: 'round' });
        bg.beginPath().arc(mx + sz * 0.12, my + sz * 0.08, sz * 0.38, Math.PI * 0.5, Math.PI * 1.9);
        bg.stroke({ width: 3.5, color: 0xffffff, alpha: 0.22, cap: 'round' });
      }
      break;
    }

    case 'chainsaw_man': {
      if (variant === 0) {
        // Jagged chainsaw blade-tooth strip
        const pts: number[] = [];
        const teeth = 5;
        for (let i = 0; i <= teeth; i++) {
          const x = mx - sz * 0.72 + (i / teeth) * sz * 1.44;
          pts.push(x, my - (i % 2 === 0 ? sz * 0.26 : sz * 0.02));
        }
        for (let i = teeth; i >= 0; i--) {
          const x = mx - sz * 0.72 + (i / teeth) * sz * 1.44;
          pts.push(x, my + (i % 2 === 0 ? sz * 0.28 : sz * 0.04));
        }
        bg.poly(pts).fill({ color: 0x94a3b8, alpha: 0.14 }).stroke({ width: 3.2, color: 0xf97316, alpha: 0.34, join: 'round' });
      } else {
        // Rip-cord ring handle + caution diagonal stripes
        bg.circle(mx, my - sz * 0.18, sz * 0.36).stroke({ width: 5, color: 0xf97316, alpha: 0.34 });
        bg.moveTo(mx, my + sz * 0.18).lineTo(mx, my + sz * 0.68);
        bg.stroke({ width: 4.5, color: 0xef4444, alpha: 0.32, cap: 'round' });
        for (let s = -1; s <= 1; s++) {
          bg.moveTo(mx - sz * 0.68 + s * 18, my + sz * 0.56).lineTo(mx - sz * 0.48 + s * 18, my + sz * 0.24);
        }
        bg.stroke({ width: 4, color: 0xfacc15, alpha: 0.28, cap: 'round' });
      }
      break;
    }

    case 'hazbin_hotel': {
      if (variant === 0) {
        // Top-hat silhouette + crimson hatband
        bg.rect(mx - sz * 0.36, my - sz * 0.62, sz * 0.72, sz * 0.72)
          .fill({ color: 0x05070c, alpha: 0.35 })
          .stroke({ width: 3.2, color: 0xf43f5e, alpha: 0.32 });
        bg.rect(mx - sz * 0.36, my - sz * 0.08, sz * 0.72, sz * 0.16).fill({ color: 0xf43f5e, alpha: 0.28 });
        bg.ellipse(mx, my + sz * 0.12, sz * 0.64, sz * 0.12).stroke({ width: 3.8, color: 0xfbbf24, alpha: 0.34 });
      } else if (variant === 1) {
        // Grinning crescent arch + bowtie diamond
        bg.beginPath().arc(mx, my - sz * 0.1, sz * 0.62, 0.2, Math.PI - 0.2);
        bg.stroke({ width: 5, color: 0xfbbf24, alpha: 0.32, cap: 'round' });
        bg.poly([mx - sz * 0.42, my + sz * 0.52, mx, my + sz * 0.38, mx + sz * 0.42, my + sz * 0.52, mx, my + sz * 0.66])
          .fill({ color: 0xf43f5e, alpha: 0.18 })
          .stroke({ width: 2.8, color: 0xec4899, alpha: 0.34 });
      } else {
        drawPolygonStar(bg, mx, my, sz * 0.72, sz * 0.26, 6, Math.PI / 6, 0xfbbf24, 0.1, 0.32);
      }
      break;
    }

    case 'hades': {
      if (variant === 0) {
        // Laurel wreath semi-arcs
        bg.beginPath().arc(mx, my, sz * 0.66, Math.PI * 0.22, Math.PI * 0.88);
        bg.stroke({ width: 5.5, color: 0xf59e0b, alpha: 0.34, cap: 'round' });
        bg.beginPath().arc(mx, my, sz * 0.66, Math.PI * 1.12, Math.PI * 1.78);
        bg.stroke({ width: 5.5, color: 0xef4444, alpha: 0.34, cap: 'round' });
        drawRegularPoly(bg, mx, my, sz * 0.3, 4, 0, 0x10b981, 0.16, 0.34, 3);
      } else {
        // Winged spearhead chevron
        bg.poly([mx, my - sz * 0.72, mx + sz * 0.36, my + sz * 0.16, mx, my + sz * 0.64, mx - sz * 0.36, my + sz * 0.16])
          .fill({ color: 0xef4444, alpha: 0.14 })
          .stroke({ width: 3.5, color: 0xf59e0b, alpha: 0.34, join: 'round' });
      }
      break;
    }

    case 'hollow_knight': {
      if (variant === 0) {
        // Pale vessel horned mask silhouette
        bg.moveTo(mx - sz * 0.36, my + sz * 0.36)
          .lineTo(mx - sz * 0.44, my - sz * 0.08)
          .lineTo(mx - sz * 0.56, my - sz * 0.64)
          .lineTo(mx - sz * 0.16, my - sz * 0.32)
          .lineTo(mx + sz * 0.16, my - sz * 0.32)
          .lineTo(mx + sz * 0.56, my - sz * 0.64)
          .lineTo(mx + sz * 0.44, my - sz * 0.08)
          .lineTo(mx + sz * 0.36, my + sz * 0.36)
          .closePath();
        bg.fill({ color: 0xe2e8f0, alpha: 0.1 }).stroke({ width: 3.5, color: 0xe2e8f0, alpha: 0.34, join: 'round' });
        bg.ellipse(mx - sz * 0.16, my + sz * 0.02, sz * 0.08, sz * 0.13).fill({ color: 0x05070c, alpha: 0.5 });
        bg.ellipse(mx + sz * 0.16, my + sz * 0.02, sz * 0.08, sz * 0.13).fill({ color: 0x05070c, alpha: 0.5 });
      } else {
        // Dreamcatcher concentric soul sigil
        bg.circle(mx, my, sz * 0.66).stroke({ width: 3.2, color: 0xfbbf24, alpha: 0.28 });
        bg.circle(mx, my, sz * 0.4).stroke({ width: 2.8, color: 0x93c5fd, alpha: 0.32 });
        drawPolygonStar(bg, mx, my, sz * 0.22, sz * 0.1, 4, 0, 0xe2e8f0, 0.2, 0.34);
      }
      break;
    }

    case 'jojo': {
      if (variant === 0) {
        // Tilted 5-point star birthmark
        drawPolygonStar(bg, mx, my, sz * 0.78, sz * 0.32, 5, -0.35, 0xfacc15, 0.16, 0.38);
      } else if (variant === 1) {
        // Dramatic radial kinetic speed-lines burst
        for (let r = 0; r < 10; r++) {
          const a = (r * Math.PI * 2) / 10 + 0.15;
          bg.moveTo(mx + Math.cos(a) * sz * 0.26, my + Math.sin(a) * sz * 0.26)
            .lineTo(mx + Math.cos(a) * sz * 0.85, my + Math.sin(a) * sz * 0.85);
        }
        bg.stroke({ width: 3.2, color: 0xd946ef, alpha: 0.28, cap: 'round' });
      } else {
        // Sharp menacing angled chevron bolts
        for (let k = -1; k <= 1; k += 2) {
          bg.moveTo(mx + k * sz * 0.48, my - sz * 0.48)
            .lineTo(mx + k * sz * 0.12, my - sz * 0.12)
            .lineTo(mx + k * sz * 0.42, my + sz * 0.48);
        }
        bg.stroke({ width: 5, color: 0xd946ef, alpha: 0.34, cap: 'round', join: 'round' });
      }
      break;
    }

    case 'bleach': {
      if (variant === 0) {
        // Curved zanpakuto crescent slash arc
        bg.beginPath().arc(mx, my, sz * 0.72, -Math.PI * 0.65, Math.PI * 0.45);
        bg.stroke({ width: 8, color: 0x05070c, alpha: 0.45, cap: 'round' });
        bg.beginPath().arc(mx, my, sz * 0.72, -Math.PI * 0.65, Math.PI * 0.45);
        bg.stroke({ width: 4.5, color: 0x38bdf8, alpha: 0.36, cap: 'round' });
      } else {
        // Shinigami diamond knot crest
        drawRegularPoly(bg, mx, my, sz * 0.62, 4, 0, 0xf97316, 0.12, 0.34, 3.6);
        bg.moveTo(mx - sz * 0.72, my).lineTo(mx + sz * 0.72, my);
        bg.stroke({ width: 2.5, color: 0xe2e8f0, alpha: 0.25 });
      }
      break;
    }

    case 'arcane': {
      if (variant === 0) {
        // Faceted Hextech crystal cluster
        drawRegularPoly(bg, mx, my, sz * 0.62, 6, Math.PI / 6, 0x38bdf8, 0.16, 0.36, 3.6);
        bg.moveTo(mx, my - sz * 0.62).lineTo(mx, my + sz * 0.62);
        bg.moveTo(mx - sz * 0.54, my - sz * 0.3).lineTo(mx + sz * 0.54, my + sz * 0.3);
        bg.stroke({ width: 2.2, color: 0xe0f2fe, alpha: 0.26 });
      } else {
        // Rebel spray-paint X-mark over clockwork ring
        bg.circle(mx, my, sz * 0.58).stroke({ width: 4.5, color: 0xf59e0b, alpha: 0.28 });
        bg.moveTo(mx - sz * 0.62, my - sz * 0.58).lineTo(mx + sz * 0.62, my + sz * 0.58);
        bg.moveTo(mx + sz * 0.62, my - sz * 0.58).lineTo(mx - sz * 0.62, my + sz * 0.58);
        bg.stroke({ width: 6.5, color: 0xec4899, alpha: 0.34, cap: 'round' });
      }
      break;
    }

    case 'doom': {
      if (variant === 0) {
        // Pentagonal rune seal sigil
        bg.circle(mx, my, sz * 0.72).stroke({ width: 3.5, color: 0xef4444, alpha: 0.3 });
        drawRegularPoly(bg, mx, my, sz * 0.6, 5, -Math.PI / 2, 0xf97316, 0.08, 0.32, 3);
        drawPolygonStar(bg, mx, my, sz * 0.36, sz * 0.18, 5, Math.PI / 2, 0xef4444, 0.1, 0.3);
      } else {
        // Angular double-chevron slayer crest
        for (const oy of [-sz * 0.22, sz * 0.22]) {
          bg.moveTo(mx - sz * 0.56, my + oy + sz * 0.18)
            .lineTo(mx, my + oy - sz * 0.36)
            .lineTo(mx + sz * 0.56, my + oy + sz * 0.18);
        }
        bg.stroke({ width: 6, color: 0xf97316, alpha: 0.34, cap: 'round', join: 'round' });
      }
      break;
    }

    case 'roguelike':
    case 'coop_roguelike': {
      // Mystic rune circle + relic diamond + upward level chevron
      bg.circle(mx, my, sz * 0.66).stroke({ width: 3.2, color: col, alpha: 0.28 });
      drawRegularPoly(bg, mx, my, sz * 0.44, 4, 0, altCol, 0.12, 0.32, 3);
      bg.moveTo(mx - sz * 0.28, my - sz * 0.04)
        .lineTo(mx, my - sz * 0.32)
        .lineTo(mx + sz * 0.28, my - sz * 0.04);
      bg.stroke({ width: 3.5, color: 0xfacc15, alpha: 0.32, cap: 'round', join: 'round' });
      break;
    }

    case 'pvp': {
      if (variant === 0) {
        // Crossed twin blades X + clash ring
        bg.moveTo(mx - sz * 0.62, my - sz * 0.58).lineTo(mx + sz * 0.62, my + sz * 0.58);
        bg.moveTo(mx + sz * 0.62, my - sz * 0.58).lineTo(mx - sz * 0.62, my + sz * 0.58);
        bg.stroke({ width: 6, color: 0x05070c, alpha: 0.45, cap: 'round' });
        bg.moveTo(mx - sz * 0.62, my - sz * 0.58).lineTo(mx + sz * 0.62, my + sz * 0.58);
        bg.moveTo(mx + sz * 0.62, my - sz * 0.58).lineTo(mx - sz * 0.62, my + sz * 0.58);
        bg.stroke({ width: 3.8, color: col, alpha: 0.34, cap: 'round' });
        bg.circle(mx, my, sz * 0.32).stroke({ width: 2.8, color: 0xfacc15, alpha: 0.3 });
      } else {
        // Versus split bolt
        bg.moveTo(mx + sz * 0.22, my - sz * 0.68)
          .lineTo(mx - sz * 0.26, my - sz * 0.02)
          .lineTo(mx + sz * 0.16, my - sz * 0.02)
          .lineTo(mx - sz * 0.24, my + sz * 0.68);
        bg.stroke({ width: 5, color: 0xfacc15, alpha: 0.34, cap: 'round', join: 'round' });
      }
      break;
    }

    default:
      drawAbstractRandomMotif(bg, mx, my, sz, col, rand);
      break;
  }
}

/**
 * Draw back-wall graffiti across every non-South-Park mode:
 * - Story / Survival / Co-Op Story / Co-Op Survival stay classic random abstract street art.
 * - Dark Souls receives subtle dusty ember-chalk gothic carvings/sigils.
 * - All 19 themed fandoms, Roguelike, and PvP render recognizable zero-text themed emblems.
 */
export function drawModeGraffitiBackdrop(ctx: GraffitiDrawContext): void {
  const { bg, mode, stage, arenaWidth, waveNumber, level, isDarkSouls } = ctx;
  const pal = stage.palette;
  const floorY = stage.floorY;

  const seedInit =
    (stage.stageNumber * 73856093) ^
    (waveNumber * 19349663) ^
    (level * 83492791) ^
    ((stage.themeIndex + 1) * 2971215073);
  const rand = makePrng(seedInit);
  const sprayPalette = resolveSprayPalette(mode, pal, isDarkSouls);
  const subtle = isDarkSouls || mode === 'dark_souls';

  drawSprayBackdropMist(bg, arenaWidth, floorY, sprayPalette, rand, subtle);

  const motifCount = subtle ? 3 : 4;
  for (let m = 0; m < motifCount; m++) {
    const mx = 190 + ((m + 0.35 + rand() * 0.4) / motifCount) * (arenaWidth - 380);
    const my = 150 + rand() * (floorY - 270);
    const sz = 44 + rand() * 48;
    const col = sprayPalette[(m + Math.floor(rand() * 3)) % sprayPalette.length];
    const altCol = sprayPalette[(m + 2) % sprayPalette.length];
    drawThemedMotif(bg, mode, isDarkSouls, mx, my, sz, col, altCol, m, rand);
  }

  // Sweeping spray-arc swoosh across the back wall
  const swooshCol = sprayPalette[Math.floor(rand() * sprayPalette.length)];
  const yLeft = 175 + rand() * 200;
  const yMid = 125 + rand() * 245;
  const yRight = 180 + rand() * 210;
  bg.moveTo(90, yLeft).quadraticCurveTo(arenaWidth * 0.5, yMid, arenaWidth - 90, yRight);
  bg.stroke({ width: subtle ? 5 : 10, color: swooshCol, alpha: subtle ? 0.09 : 0.16, cap: 'round' });
  if (!subtle) {
    bg.moveTo(140, yLeft + 18).quadraticCurveTo(arenaWidth * 0.5, yMid + 22, arenaWidth - 140, yRight + 16);
    bg.stroke({ width: 3, color: 0xffffff, alpha: 0.15, cap: 'round' });
  }
}
