import type { Graphics } from 'pixi.js';
import type { GraphicsQualityId } from './graphicsQuality';

export type EnvironmentalWeatherKind = 'none' | 'rain' | 'ash' | 'snow' | 'embers';

export interface EnvironmentalWeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: number;
}

export interface ReflectiveLightSource {
  x: number;
  color: number;
  radius: number;
  intensity?: number;
}

export function resolveStageWeather(
  mode: string,
  isSouthPark: boolean,
  stageHasSnow: boolean,
): EnvironmentalWeatherKind {
  if (isSouthPark || stageHasSnow) return 'snow';
  switch (mode) {
    case 'cyberpunk':
    case 'arcane':
    case 'matrix':
    case 'bleach':
    case 'hollow_knight':
    case 'one_piece':
      return 'rain';
    case 'dark_souls':
    case 'doom':
    case 'chainsaw_man':
    case 'jujutsu_kaisen':
      return 'ash';
    case 'demon_slayer':
    case 'hazbin_hotel':
    case 'hades':
    case 'dragon_ball':
    case 'playstation':
    case 'homestar':
      return 'embers';
    default:
      return 'none';
  }
}

export function shouldEnableWetFloorReflections(
  weather: EnvironmentalWeatherKind,
  graphicsQuality: GraphicsQualityId,
  isSouthPark: boolean,
  reducedFlashing: boolean,
): boolean {
  if (isSouthPark || reducedFlashing) return false;
  if (weather !== 'rain' && weather !== 'ash' && weather !== 'embers') return false;
  return graphicsQuality === 'high' || graphicsQuality === 'ultra';
}

export function getWeatherParticleCount(
  weather: EnvironmentalWeatherKind,
  graphicsQuality: GraphicsQualityId,
  reducedFlashing: boolean,
): number {
  if (weather === 'none') return 0;
  const base =
    weather === 'rain' ? 76 : weather === 'ash' ? 42 : weather === 'embers' ? 38 : 54;
  const qualityMult =
    graphicsQuality === 'ultra'
      ? 1.25
      : graphicsQuality === 'high'
        ? 1.0
        : graphicsQuality === 'classic'
          ? 0.65
          : 0.35;
  const flashMult = reducedFlashing ? 0.4 : 1.0;
  return Math.max(8, Math.round(base * qualityMult * flashMult));
}

export function createWeatherParticles(
  weather: EnvironmentalWeatherKind,
  width: number,
  floorY: number,
  count: number,
  accentHex = 0x38bdf8,
): EnvironmentalWeatherParticle[] {
  const out: EnvironmentalWeatherParticle[] = [];
  if (weather === 'none' || count <= 0) return out;
  for (let i = 0; i < count; i++) {
    const phase = Math.random() * Math.PI * 2;
    if (weather === 'rain') {
      out.push({
        x: Math.random() * width,
        y: Math.random() * floorY,
        vx: -110 - Math.random() * 65,
        vy: 640 + Math.random() * 320,
        size: 1.1 + Math.random() * 1.1,
        alpha: 0.22 + Math.random() * 0.28,
        phase,
        color: accentHex,
      });
    } else if (weather === 'embers') {
      out.push({
        x: Math.random() * width,
        y: Math.random() * floorY,
        vx: (Math.random() - 0.5) * 44,
        vy: -(52 + Math.random() * 76),
        size: 1.6 + Math.random() * 2.2,
        alpha: 0.35 + Math.random() * 0.5,
        phase,
        color: Math.random() < 0.45 ? 0xfb923c : 0xfde047,
      });
    } else if (weather === 'ash') {
      out.push({
        x: Math.random() * width,
        y: Math.random() * floorY,
        vx: -24 - Math.random() * 26,
        vy: 28 + Math.random() * 34,
        size: 1.8 + Math.random() * 2.4,
        alpha: 0.25 + Math.random() * 0.38,
        phase,
        color: Math.random() < 0.25 ? 0xfca5a5 : 0xcbd5e1,
      });
    } else {
      // Flat matte paper snow.
      out.push({
        x: Math.random() * width,
        y: Math.random() * floorY,
        vx: -18 - Math.random() * 22,
        vy: 42 + Math.random() * 48,
        size: 2.0 + Math.random() * 2.4,
        alpha: 0.5 + Math.random() * 0.4,
        phase,
        color: 0xffffff,
      });
    }
  }
  return out;
}

export function stepWeatherParticles(
  particles: EnvironmentalWeatherParticle[],
  weather: EnvironmentalWeatherKind,
  dt: number,
  worldTime: number,
  width: number,
  floorY: number,
): void {
  if (weather === 'none' || particles.length === 0) return;
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  for (const p of particles) {
    if (weather === 'rain') {
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      if (p.y > floorY) {
        p.y = -18 - Math.random() * 40;
        p.x = Math.random() * (width + 180);
      }
      if (p.x < -40) p.x += width + 80;
    } else if (weather === 'embers') {
      p.x += (p.vx + Math.sin(worldTime * 2.6 + p.phase) * 28) * safeDt;
      p.y += p.vy * safeDt;
      if (p.y < -20) {
        p.y = floorY + Math.random() * 20;
        p.x = Math.random() * width;
      }
      if (p.x < -20) p.x += width + 40;
      else if (p.x > width + 20) p.x -= width + 40;
    } else {
      // Ash or flat snow.
      const sway = weather === 'snow' ? 22 : 16;
      p.x += (p.vx + Math.sin(worldTime * 1.9 + p.phase) * sway) * safeDt;
      p.y += p.vy * safeDt;
      if (p.y > floorY + 8) {
        p.y = -12 - Math.random() * 28;
        p.x = Math.random() * width;
      }
      if (p.x < -20) p.x += width + 40;
      else if (p.x > width + 20) p.x -= width + 40;
    }
  }
}

export function drawWeatherParticles(
  g: Graphics,
  particles: EnvironmentalWeatherParticle[],
  weather: EnvironmentalWeatherKind,
  isSouthPark: boolean,
  reducedFlashing: boolean,
): void {
  if (weather === 'none' || particles.length === 0) return;
  const alphaMult = reducedFlashing ? 0.55 : 1.0;

  for (const p of particles) {
    if (weather === 'rain') {
      g.moveTo(p.x, p.y)
        .lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032)
        .stroke({ width: p.size, color: p.color, alpha: p.alpha * alphaMult, cap: 'round' });
    } else if (weather === 'embers') {
      if (!reducedFlashing) {
        g.circle(p.x, p.y, p.size * 2.1).fill({ color: p.color, alpha: p.alpha * 0.24 });
      }
      g.circle(p.x, p.y, p.size).fill({ color: p.color, alpha: p.alpha * alphaMult });
    } else if (weather === 'snow' && isSouthPark) {
      // Strictly flat matte construction-paper snow dots — zero glow.
      g.circle(p.x, p.y, p.size).fill({ color: 0xffffff, alpha: p.alpha * alphaMult });
    } else {
      g.circle(p.x, p.y, p.size).fill({ color: p.color, alpha: p.alpha * alphaMult });
    }
  }
}

export function drawWetFloorReflections(
  g: Graphics,
  width: number,
  floorY: number,
  weather: EnvironmentalWeatherKind,
  lights: ReflectiveLightSource[],
  worldTime: number,
): void {
  const wetness = weather === 'rain' ? 0.26 : weather === 'embers' ? 0.14 : 0.1;
  // Subtle horizontal wet sheen band right beneath the stage floor horizon.
  g.rect(0, floorY + 2, width, 68).fill({ color: 0x0f172a, alpha: wetness * 0.85 });

  for (const l of lights) {
    const shimmer = 0.82 + Math.sin(worldTime * 3.8 + l.x * 0.02) * 0.18;
    const baseAlpha = Math.min(0.32, (l.intensity ?? 0.9) * wetness * shimmer);
    const rw = Math.max(26, Math.min(180, l.radius * 0.65));
    // Elongated layered specular pools giving a crisp wet-puddle sheen.
    g.ellipse(l.x, floorY + 12, rw, 7).fill({ color: l.color, alpha: baseAlpha });
    g.ellipse(l.x, floorY + 26, rw * 0.72, 10).fill({ color: l.color, alpha: baseAlpha * 0.52 });
    g.ellipse(l.x, floorY + 46, rw * 0.48, 12).fill({ color: l.color, alpha: baseAlpha * 0.26 });
  }
}
