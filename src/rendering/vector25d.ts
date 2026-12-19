import type { Graphics } from 'pixi.js';
import type { MeshRopeTrailPool } from './MeshRopeTrails';

export interface Vec2Like {
  x: number;
  y: number;
}

/**
 * Optional three-channel rendering sink passed from `StickFighterEngine` into `updateRigAndDraw`.
 * Keeps `rig.ts` cleanly compatible with standalone/online callers while populating
 * Albedo / Normal / Emissive+Occluder layers and `MeshRope` ribbons.
 */
export interface RigChannelSink {
  normalG: Graphics;
  occluderG: Graphics;
  emissiveG: Graphics;
  trailPool?: MeshRopeTrailPool | null;
}

/** Pseudo tangent-space normal palette (matches `normalRT` convention: flat = 0x8080ff). */
export const NORMAL_FLAT = 0x8080ff;      // ( 0.0,  0.0, 1.0)
export const NORMAL_TOP_LEFT = 0x4b42f5;  // (-0.42, -0.48, 0.92) key-lit bevel
export const NORMAL_BOT_RIGHT = 0xc2b8d8; // (+0.52, +0.44, 0.69) shaded bevel

export function shadeHex(hex: number, factor: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * factor)));
  return ((r << 16) | (g << 8) | b) >>> 0;
}

export function mixHex(a: number, b: number, t: number): number {
  const u = Math.max(0, Math.min(1, t));
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * u);
  const g = Math.round(ag + (bg - ag) * u);
  const bl = Math.round(ab + (bb - ab) * u);
  return ((r << 16) | (g << 8) | bl) >>> 0;
}

/**
 * Tier 1/2 stylized 2.5D limb capsule:
 *   1. Shadowed underside fill (volume base)
 *   2. Slightly offset key-lit midtone core
 *   3. Crisp upper-left rim-light highlight stroke
 */
export function drawCapsule25D(
  g: Graphics,
  a: Vec2Like,
  b: Vec2Like,
  width: number,
  baseColor: number,
  rimColor: number,
  alpha = 1,
  rimAlpha = 0.55,
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // Perpendicular unit vector oriented toward upper-left key light (-0.35, -0.75)
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * -0.35 + ny * -0.75 < 0) {
    nx = -nx;
    ny = -ny;
  }

  const shadowCol = shadeHex(baseColor, 0.58);
  const offset = width * 0.2;

  // Base volume / shadow core
  g.moveTo(a.x, a.y).lineTo(b.x, b.y);
  g.stroke({ width, color: shadowCol, alpha, cap: 'round', join: 'round' });

  // Lit inner core shifted toward key light
  g.moveTo(a.x + nx * offset, a.y + ny * offset).lineTo(b.x + nx * offset, b.y + ny * offset);
  g.stroke({ width: width * 0.72, color: baseColor, alpha, cap: 'round', join: 'round' });

  // Crisp rim-light highlight edge
  if (rimAlpha > 0.02 && width >= 2.2) {
    const rimOff = width * 0.34;
    g.moveTo(a.x + nx * rimOff, a.y + ny * rimOff).lineTo(b.x + nx * rimOff, b.y + ny * rimOff);
    g.stroke({
      width: Math.max(1.0, Math.min(2.0, width * 0.22)),
      color: mixHex(rimColor, 0xffffff, 0.45),
      alpha: rimAlpha * alpha,
      cap: 'round',
    });
  }
}

/** Tier 1/2 shaded 2.5D head sphere with inner core shift + crisp key-light rim arc. */
export function drawHead25D(
  g: Graphics,
  x: number,
  y: number,
  radius: number,
  baseColor: number,
  rimColor: number,
  flashWhite: boolean,
): void {
  if (flashWhite) {
    g.circle(x, y, radius).fill({ color: 0xffffff, alpha: 1 });
    return;
  }
  // Shadow sphere base
  g.circle(x, y, radius).fill({ color: shadeHex(baseColor, 0.56), alpha: 1 });
  // Lit upper-left inner sphere
  g.circle(x - radius * 0.14, y - radius * 0.16, radius * 0.82).fill({ color: baseColor, alpha: 1 });
  // Specular rim arc (PixiJS v8 safety: beginPath() before standalone arc)
  g.beginPath().arc(x, y, radius * 0.82, -Math.PI * 0.92, -Math.PI * 0.28);
  g.stroke({
    width: Math.max(1.2, radius * 0.19),
    color: mixHex(rimColor, 0xffffff, 0.58),
    alpha: 0.72,
    cap: 'round',
  });
}

/** Writes beveled pseudo-normals for a rounded capsule into `normalG`. */
export function drawNormalCapsule(
  normalG: Graphics,
  a: Vec2Like,
  b: Vec2Like,
  width: number,
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * -0.35 + ny * -0.75 < 0) {
    nx = -nx;
    ny = -ny;
  }
  const off = width * 0.28;

  // Lower-right bevel edge
  normalG.moveTo(a.x - nx * off, a.y - ny * off).lineTo(b.x - nx * off, b.y - ny * off);
  normalG.stroke({ width: width * 0.92, color: NORMAL_BOT_RIGHT, alpha: 1, cap: 'round' });

  // Upper-left bevel edge
  normalG.moveTo(a.x + nx * off, a.y + ny * off).lineTo(b.x + nx * off, b.y + ny * off);
  normalG.stroke({ width: width * 0.92, color: NORMAL_TOP_LEFT, alpha: 1, cap: 'round' });

  // Flat facing core
  normalG.moveTo(a.x, a.y).lineTo(b.x, b.y);
  normalG.stroke({ width: width * 0.52, color: NORMAL_FLAT, alpha: 1, cap: 'round' });
}

/** Writes a beveled dome pseudo-normal sphere into `normalG`. */
export function drawNormalSphere(
  normalG: Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  normalG.circle(x, y, radius).fill({ color: NORMAL_BOT_RIGHT, alpha: 1 });
  normalG.circle(x - radius * 0.16, y - radius * 0.18, radius * 0.84).fill({
    color: NORMAL_TOP_LEFT,
    alpha: 1,
  });
  normalG.circle(x - radius * 0.05, y - radius * 0.05, radius * 0.54).fill({
    color: NORMAL_FLAT,
    alpha: 1,
  });
}

/** Writes a solid black ray-blocking silhouette capsule into `occluderG` (`RGB=0, A=1`). */
export function drawOccluderBone(
  occluderG: Graphics,
  a: Vec2Like,
  b: Vec2Like,
  width: number,
): void {
  occluderG.moveTo(a.x, a.y).lineTo(b.x, b.y);
  occluderG.stroke({ width, color: 0x000000, alpha: 1, cap: 'round', join: 'round' });
}

/** Writes a solid black ray-blocking silhouette circle into `occluderG` (`RGB=0, A=1`). */
export function drawOccluderCircle(
  occluderG: Graphics,
  x: number,
  y: number,
  radius: number,
): void {
  occluderG.circle(x, y, radius).fill({ color: 0x000000, alpha: 1 });
}

/**
 * Fallback three-channel proxy for South Park paper cutouts & Themed Universe characters.
 * - `isPaperCutout` (South Park): flat paper normal, solid black occluder, ZERO emissive.
 * - Themed characters: beveled torso/head normals, solid occluder, optional subtle accent core.
 */
export function drawProxyCharacterChannels(
  sink: RigChannelSink,
  x: number,
  y: number,
  scale: number,
  isPaperCutout: boolean,
  accentColor: number,
  emissiveAlpha: number,
): void {
  const bodyW = 24 * scale;
  const bodyH = 44 * scale;
  const headR = 13 * scale;
  const headY = y - 50 * scale;

  // Solid black occluder silhouette
  sink.occluderG
    .roundRect(x - bodyW * 0.5, y - bodyH, bodyW, bodyH, 8 * scale)
    .fill({ color: 0x000000, alpha: 1 });
  sink.occluderG.circle(x, headY, headR).fill({ color: 0x000000, alpha: 1 });

  if (isPaperCutout) {
    // Strictly flat construction-paper normal & zero emissive glow
    sink.normalG
      .roundRect(x - bodyW * 0.5, y - bodyH, bodyW, bodyH, 8 * scale)
      .fill({ color: NORMAL_FLAT, alpha: 1 });
    sink.normalG.circle(x, headY, headR).fill({ color: NORMAL_FLAT, alpha: 1 });
    return;
  }

  // Beveled 2.5D normal relief for themed rigs
  sink.normalG
    .roundRect(x - bodyW * 0.5, y - bodyH, bodyW, bodyH, 8 * scale)
    .fill({ color: NORMAL_BOT_RIGHT, alpha: 1 });
  sink.normalG
    .roundRect(x - bodyW * 0.44, y - bodyH + 1.5 * scale, bodyW * 0.78, bodyH * 0.88, 7 * scale)
    .fill({ color: NORMAL_TOP_LEFT, alpha: 1 });
  sink.normalG
    .roundRect(x - bodyW * 0.28, y - bodyH + 5 * scale, bodyW * 0.52, bodyH * 0.68, 5 * scale)
    .fill({ color: NORMAL_FLAT, alpha: 1 });
  drawNormalSphere(sink.normalG, x, headY, headR);

  if (emissiveAlpha > 0.02) {
    sink.emissiveG.circle(x, headY, 2.8 * scale).fill({ color: accentColor, alpha: emissiveAlpha });
    sink.emissiveG.circle(x, y - bodyH * 0.6, 3.8 * scale).fill({
      color: accentColor,
      alpha: emissiveAlpha * 0.6,
    });
  }
}
