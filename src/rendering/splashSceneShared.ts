import type { BossCatalogEntry } from '../game/bossCatalog';
import type { SplashSceneDef } from '../game/splashScreenData';
import type { FighterAction } from '../game/types';
import { RigCache, drawRigToCanvas } from './canvas2dRigAdapter';

export interface SplashRenderState {
  width: number;
  height: number;
  scene: SplashSceneDef;
  actors: BossCatalogEntry[];
  elapsed: number;
  dt: number;
  reducedFlashing: boolean;
  rigCache: RigCache;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutQuad(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

export function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function drawSkyGradient(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topHex: string,
  bottomHex: string,
  midHex?: string,
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topHex);
  if (midHex) grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

export function drawComicBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  opts?: {
    matte?: boolean;
    borderColor?: string;
    bgColor?: string;
    textColor?: string;
    alpha?: number;
  },
): void {
  const alpha = opts?.alpha ?? 1;
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  const padX = 12;
  const metrics = ctx.measureText(text);
  const bw = Math.max(58, metrics.width + padX * 2);
  const bh = 28;
  const bx = x - bw * 0.5;
  const by = y - bh;

  ctx.fillStyle = opts?.bgColor ?? (opts?.matte ? '#fffdf5' : '#0f172a');
  ctx.strokeStyle = opts?.borderColor ?? (opts?.matte ? '#111111' : '#e2e8f0');
  ctx.lineWidth = opts?.matte ? 2.6 : 1.8;

  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(bx, by, bw, bh, opts?.matte ? 4 : 10);
  } else {
    ctx.rect(bx, by, bw, bh);
  }
  ctx.fill();
  ctx.stroke();

  // Tail triangle
  ctx.beginPath();
  ctx.moveTo(x - 6, by + bh - 1);
  ctx.lineTo(x + 6, by + bh - 1);
  ctx.lineTo(x, by + bh + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = opts?.textColor ?? (opts?.matte ? '#111111' : '#f8fafc');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, by + bh * 0.5 + 0.5);
  ctx.restore();
}

export function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  alpha = 0.34,
): void {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, Math.max(4, rx * 0.22), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface DrawActorOpts {
  key: string;
  actor: BossCatalogEntry;
  x: number;
  y: number;
  facing: 1 | -1;
  action: FighterAction;
  actionProgress?: number;
  runPhase?: number;
  vy?: number;
  scale: number;
  tiltRad?: number;
  isBlocking?: boolean;
  isWindup?: boolean;
  flashWhite?: boolean;
  groundY?: number;
  alpha?: number;
}

export function drawSplashActor(
  ctx: CanvasRenderingContext2D,
  state: SplashRenderState,
  opts: DrawActorOpts,
): void {
  const { rigCache, elapsed, dt, reducedFlashing } = state;
  const cached = rigCache.getBossRig(
    opts.key,
    opts.actor,
    opts.x,
    opts.y,
    opts.facing,
    opts.scale,
    reducedFlashing,
  );
  const isPaper = Boolean(opts.actor.southParkSpec);

  if (opts.groundY !== undefined) {
    const heightGap = Math.max(0, opts.groundY - opts.y);
    const shrink = Math.max(0.35, 1 - heightGap / 260);
    drawGroundShadow(ctx, opts.x, opts.groundY + 2, 34 * opts.scale * shrink, 0.35 * shrink);
  }

  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.tiltRad && Math.abs(opts.tiltRad) > 0.001) {
    ctx.translate(opts.x, opts.y);
    ctx.rotate(opts.tiltRad);
    ctx.translate(-opts.x, -opts.y);
  }
  drawRigToCanvas(ctx, {
    rig: cached.rig,
    x: opts.x,
    y: opts.y,
    facing: opts.facing,
    action: opts.action,
    actionProgress: opts.actionProgress ?? 0,
    runPhase: opts.runPhase ?? 0,
    vy: opts.vy ?? 0,
    time: elapsed,
    dt,
    appearance: cached.appearance,
    isBlocking: opts.isBlocking ?? false,
    isWindup: opts.isWindup ?? false,
    flashWhite: reducedFlashing ? false : (opts.flashWhite ?? false),
    glowAlpha: isPaper ? 0 : reducedFlashing ? 0.14 : 0.34,
  });
  ctx.restore();
}
