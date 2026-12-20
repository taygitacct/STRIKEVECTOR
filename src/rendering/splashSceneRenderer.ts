import type { BossCatalogEntry } from '../game/bossCatalog';
import type { SplashSceneDef } from '../game/splashScreenData';
import type { FighterAction } from '../game/types';
import { RigCache, drawRigToCanvas } from './canvas2dRigAdapter';
import {
  renderBackFutureDelorean,
  renderBreakingRv,
  renderFightClubWindows,
  renderGhostbustersCrossing,
  renderJurassicCup,
  renderMandalorianPod,
  renderOfficePretzel,
  renderPulpBriefcase,
  renderRockySteps,
  renderSeinfeldDiner,
  renderShiningHallway,
  renderSquidRedLight,
  renderStrangerLights,
} from './splashScenesExtraA';
import {
  renderAkiraSlide,
  renderAotWall,
  renderBladeRunnerRain,
  renderChainsawAlley,
  renderDemonSlayerTrain,
  renderEvangelionSync,
  renderJjkDomain,
  renderKillBillHall,
  renderNarutoValley,
  renderOnePieceGoing,
  renderSkyrimCart,
  renderTotoroBusStop,
} from './splashScenesExtraB';
import {
  renderHdCinderEclipse,
  renderHdCyberOverdrive,
  renderHdMasterGloves,
  renderHdMechaSkyline,
  renderHdShrineDomain,
} from './splashScenesHd';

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

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function drawSkyGradient(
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

function drawComicBubble(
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

function drawGroundShadow(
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

interface DrawActorOpts {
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

function drawSplashActor(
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

function renderMatrixRooftop(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.38, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#020806', '#0d2b1f', '#061a12');

  // Distant neon-green city skyline
  const buildingCount = 16;
  const bw = w / buildingCount;
  for (let i = 0; i < buildingCount; i++) {
    const bh = h * (0.26 + hash01(i + 3) * 0.36);
    const bx = i * bw;
    const by = groundY - bh;
    ctx.fillStyle = i % 2 === 0 ? '#04120d' : '#061912';
    ctx.fillRect(bx, by, bw + 1, bh + 12);

    // Subtle green office window dots
    ctx.fillStyle = 'rgba(52, 211, 153, 0.18)';
    const cols = 3;
    const rows = Math.floor(bh / 22);
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (hash01(i * 31 + r * 7 + c * 13) > 0.62) {
          ctx.fillRect(bx + 8 + c * (bw * 0.28), by + r * 18, 5, 8);
        }
      }
    }

    // Blinking red rooftop aviation beacon
    if (hash01(i * 19 + 5) > 0.68) {
      const blink = reducedFlashing ? 0.6 : Math.sin(elapsed * 3.1 + i) > 0.25 ? 0.9 : 0.2;
      ctx.fillStyle = `rgba(248, 113, 113, ${blink})`;
      ctx.beginPath();
      ctx.arc(bx + bw * 0.5, by - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Matrix falling digital rain streaks
  const columns = Math.min(54, Math.floor(w / 26));
  ctx.font = '700 12px ui-monospace, SFMono-Regular, monospace';
  const glyphs = '01アイウエオカキクケコ';
  for (let i = 0; i < columns; i++) {
    const x = (i + 0.5) * (w / columns);
    const speed = 75 + hash01(i * 11) * 140;
    const headY = ((elapsed * speed + hash01(i * 23) * h) % (h + 160)) - 80;
    for (let k = 0; k < 6; k++) {
      const y = headY - k * 14;
      if (y < 0 || y > h) continue;
      const alpha = (1 - k / 6) * (k === 0 ? 0.42 : 0.16);
      ctx.fillStyle = k === 0
        ? `rgba(187, 247, 208, ${alpha})`
        : `rgba(16, 185, 129, ${alpha})`;
      const ch = glyphs[Math.floor((i * 7 + k * 3 + elapsed * 3) % glyphs.length)]!;
      ctx.fillText(ch, x, y);
    }
  }

  // Rooftop surface & parapet
  ctx.fillStyle = '#071410';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = '#10b981';
  ctx.globalAlpha = 0.22;
  ctx.fillRect(0, groundY, w, 2);
  ctx.globalAlpha = 1;

  // AC Condenser unit prop (left background)
  const acX = w * 0.1;
  const acW = 92;
  const acH = 58;
  ctx.fillStyle = '#0f231c';
  ctx.strokeStyle = '#1f4437';
  ctx.lineWidth = 2;
  ctx.fillRect(acX, groundY - acH, acW, acH);
  ctx.strokeRect(acX, groundY - acH, acW, acH);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
  ctx.beginPath();
  ctx.arc(acX + 30, groundY - acH * 0.5, 18, 0, Math.PI * 2);
  ctx.stroke();

  // Actors
  const aLeft = actors[0]!;
  const aRight = actors[1] ?? actors[0]!;
  const leftBaseX = w * 0.28;
  const rightX = w * 0.74;

  // Bullet-time lean back dodge + upward jump finale
  const dodgeAmt =
    t < 0.2 ? 0 : t < 0.62 ? Math.sin(clamp01((t - 0.2) / 0.42) * Math.PI) : 0;
  const leapT = clamp01((t - 0.68) / 0.28);
  const leftX = lerp(leftBaseX, w * 0.46, leapT);
  const leftY = groundY - Math.sin(leapT * Math.PI) * h * 0.22;
  const tiltRad = -dodgeAmt * 0.92;

  const leftAction: FighterAction =
    t > 0.68 ? 'jump' : t > 0.2 && t < 0.62 ? 'backstep' : 'idle';
  const rightAction: FighterAction =
    t > 0.18 && t < 0.62 ? 'light2' : t > 0.68 ? 'staggered' : 'block';

  // Slow-mo bullets + concentric air ripples
  if (t > 0.2 && t < 0.68) {
    const bulletStartX = rightX - 38;
    const bulletEndX = w * 0.12;
    for (let b = 0; b < 3; b++) {
      const bt = ((t - 0.2) * 2.4 - b * 0.28) % 1;
      if (bt <= 0 || bt >= 1) continue;
      const bx = lerp(bulletStartX, bulletEndX, easeInOutQuad(bt));
      const by = groundY - 76 - b * 18 + Math.sin(bt * 6 + b) * 4;

      // Concentric slow-mo ripples behind projectile
      for (let r = 1; r <= 4; r++) {
        ctx.strokeStyle = `rgba(167, 243, 208, ${0.32 - r * 0.06})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(bx + r * 24, by, 5, 11 + r * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Golden slug + trail
      const trail = ctx.createLinearGradient(bx, by, bx + 55, by);
      trail.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
      trail.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = trail;
      ctx.fillRect(bx, by - 2.5, 55, 5);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(bx, by, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSplashActor(ctx, state, {
    key: 'matrix_left',
    actor: aLeft,
    x: leftX,
    y: leftY,
    facing: 1,
    action: leftAction,
    actionProgress: (t * 2) % 1,
    scale: actorScale,
    tiltRad,
    groundY,
  });

  drawSplashActor(ctx, state, {
    key: 'matrix_right',
    actor: aRight,
    x: rightX,
    y: groundY,
    facing: -1,
    action: rightAction,
    actionProgress: t > 0.18 && t < 0.62 ? (elapsed * 3.5) % 1 : 0,
    scale: actorScale,
    groundY,
  });

  if (t > 0.28 && t < 0.52) {
    drawComicBubble(ctx, leftX - 10, leftY - 120, 'WHOA.', {
      matte: Boolean(aLeft.southParkSpec),
      borderColor: '#34d399',
      alpha: Math.sin(clamp01((t - 0.28) / 0.24) * Math.PI),
    });
  }
}

function renderDbzBeamClash(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.81;
  const actorScale = Math.max(0.95, Math.min(1.36, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#101633', '#5c3124', '#2e2144');

  // Stratified canyon mesa silhouettes
  ctx.fillStyle = '#3d1f18';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(0, h * 0.34);
  ctx.lineTo(w * 0.12, h * 0.38);
  ctx.lineTo(w * 0.18, h * 0.58);
  ctx.lineTo(w * 0.28, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, groundY);
  ctx.lineTo(w, h * 0.31);
  ctx.lineTo(w * 0.86, h * 0.37);
  ctx.lineTo(w * 0.8, h * 0.59);
  ctx.lineTo(w * 0.72, groundY);
  ctx.closePath();
  ctx.fill();

  // Cracked crater floor
  ctx.fillStyle = '#291512';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const cx = w * (0.14 + i * 0.1);
    ctx.beginPath();
    ctx.moveTo(cx, groundY + 4);
    ctx.lineTo(cx + (i % 2 === 0 ? 18 : -16), groundY + 26);
    ctx.stroke();
  }

  // Levitating rubble pebbles
  for (let i = 0; i < 18; i++) {
    const px = w * (0.08 + hash01(i * 17) * 0.84);
    const lift = ((elapsed * (18 + hash01(i * 9) * 28) + i * 19) % 120);
    const py = groundY - 10 - lift * (0.4 + t * 0.9);
    const r = 3 + hash01(i * 5) * 6;
    ctx.fillStyle = i % 3 === 0 ? '#92400e' : '#572820';
    ctx.beginPath();
    ctx.roundRect?.(px - r, py - r * 0.7, r * 2, r * 1.4, 2);
    ctx.fill();
  }

  const leftX = w * 0.18;
  const rightX = w * 0.82;
  const beamY = groundY - 56 * actorScale;

  // Draw actors first so beams erupt cleanly forward
  drawSplashActor(ctx, state, {
    key: 'dbz_left',
    actor: actors[0]!,
    x: leftX,
    y: groundY,
    facing: 1,
    action: t < 0.18 ? 'powerup' : 'special',
    actionProgress: t < 0.18 ? (elapsed * 2) % 1 : 0.6,
    scale: actorScale,
    groundY,
  });

  drawSplashActor(ctx, state, {
    key: 'dbz_right',
    actor: actors[1] ?? actors[0]!,
    x: rightX,
    y: groundY,
    facing: -1,
    action: t < 0.18 ? 'powerup' : 'special',
    actionProgress: t < 0.18 ? (elapsed * 2) % 1 : 0.6,
    scale: actorScale,
    groundY,
  });

  // Energy beam struggle
  if (t > 0.16) {
    const intensity = clamp01((t - 0.16) / 0.12);
    const osc = Math.sin(elapsed * 5.2) * w * 0.045;
    const pushBias = t > 0.72 ? easeInOutQuad((t - 0.72) / 0.25) * w * 0.16 : 0;
    const clashX = w * 0.5 + osc + pushBias;
    const beamH = (22 + (reducedFlashing ? 0 : Math.sin(elapsed * 24) * 5)) * intensity;
    const glowAlpha = reducedFlashing ? 0.35 : 0.75;

    ctx.save();
    // Left cyan beam
    ctx.globalAlpha = glowAlpha;
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(leftX + 34, beamY - beamH * 0.85, Math.max(0, clashX - leftX - 34), beamH * 1.7);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(leftX + 34, beamY - beamH * 0.38, Math.max(0, clashX - leftX - 34), beamH * 0.76);

    // Right magenta beam
    ctx.globalAlpha = glowAlpha;
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(clashX, beamY - beamH * 0.85, Math.max(0, rightX - 34 - clashX), beamH * 1.7);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = '#fae8ff';
    ctx.fillRect(clashX, beamY - beamH * 0.38, Math.max(0, rightX - 34 - clashX), beamH * 0.76);

    // Central clash sphere
    const orbR = (30 + (reducedFlashing ? 4 : Math.sin(elapsed * 28) * 9)) * intensity;
    const orbGrad = ctx.createRadialGradient(clashX, beamY, 4, clashX, beamY, orbR * 1.9);
    orbGrad.addColorStop(0, '#ffffff');
    orbGrad.addColorStop(0.45, 'rgba(186, 230, 253, 0.88)');
    orbGrad.addColorStop(0.75, 'rgba(232, 121, 249, 0.4)');
    orbGrad.addColorStop(1, 'rgba(232, 121, 249, 0)');
    ctx.globalAlpha = reducedFlashing ? 0.65 : 1;
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(clashX, beamY, orbR * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderStarWarsLava(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const lavaY = h * 0.82;
  const actorScale = Math.max(0.92, Math.min(1.34, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#100708', '#7c2d12', '#2d0f0a');

  // Molten lava river
  const lavaGrad = ctx.createLinearGradient(0, lavaY, 0, h);
  lavaGrad.addColorStop(0, '#fb923c');
  lavaGrad.addColorStop(0.35, '#ea580c');
  lavaGrad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = lavaGrad;
  ctx.fillRect(0, lavaY, w, h - lavaY);

  // Flowing magma ribbons
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const ry = lavaY + 14 + i * 16;
    const shift = ((elapsed * 42 + i * 95) % (w + 180)) - 90;
    ctx.beginPath();
    ctx.moveTo(shift, ry);
    ctx.quadraticCurveTo(shift + 50, ry + Math.sin(elapsed * 2 + i) * 5, shift + 110, ry);
    ctx.stroke();
  }

  // Stepped basalt ledges (LEFT is clearly the High Ground)
  const highY = h * 0.65;
  const lowY = h * 0.79;
  ctx.fillStyle = '#181316';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, highY - 12);
  ctx.lineTo(w * 0.34, highY);
  ctx.lineTo(w * 0.44, lavaY + 8);
  ctx.lineTo(0, lavaY + 8);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, h);
  ctx.lineTo(w, lowY);
  ctx.lineTo(w * 0.58, lowY);
  ctx.lineTo(w * 0.52, lavaY + 12);
  ctx.lineTo(w, lavaY + 12);
  ctx.closePath();
  ctx.fill();

  // Rising volcanic embers
  for (let i = 0; i < 24; i++) {
    const ex = (hash01(i * 29) * w + Math.sin(elapsed + i) * 18 + w) % w;
    const ey = lavaY - ((elapsed * (35 + hash01(i * 7) * 50) + i * 47) % (h * 0.75));
    ctx.fillStyle = `rgba(253, 186, 116, ${0.35 + hash01(i) * 0.5})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 1.5 + hash01(i * 3) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const highX = w * 0.27;
  const lowBaseX = w * 0.7;
  const leap = t > 0.28 && t < 0.72 ? Math.sin(clamp01((t - 0.28) / 0.44) * Math.PI) : 0;
  const lowX = lerp(lowBaseX, w * 0.41, leap);
  const lowYPos = lowY - leap * h * 0.2;

  // Draw glowing sabers behind/beside hands
  const drawSaber = (x: number, y: number, angle: number, color: string, core: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = reducedFlashing ? 7 : 10;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(66, 0);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = core;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(66, 0);
    ctx.stroke();
    ctx.restore();
  };

  drawSaber(highX + 24, highY - 56, -0.35 + leap * 0.45, '#38bdf8', '#e0f2fe');
  drawSaber(lowX - 24, lowYPos - 56, Math.PI + 0.35 - leap * 0.5, '#ef4444', '#fee2e2');

  drawSplashActor(ctx, state, {
    key: 'sw_high',
    actor: actors[0]!,
    x: highX,
    y: highY,
    facing: 1,
    action: leap > 0.45 ? 'block' : 'idle',
    isBlocking: leap > 0.45,
    scale: actorScale,
    groundY: highY,
  });

  drawSplashActor(ctx, state, {
    key: 'sw_low',
    actor: actors[1] ?? actors[0]!,
    x: lowX,
    y: lowYPos,
    facing: -1,
    action: leap > 0.15 ? 'jump' : t > 0.72 ? 'staggered' : 'light1',
    scale: actorScale,
    groundY: lowY,
  });

  if (t > 0.08 && t < 0.34) {
    drawComicBubble(ctx, highX, highY - 122, 'HIGH GROUND!', {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#38bdf8',
      alpha: Math.sin(clamp01((t - 0.08) / 0.26) * Math.PI),
    });
  }
}

function renderJojoCrosswalk(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.4, Math.min(w, h) / 550));

  drawSkyGradient(ctx, w, h, '#2d124d', '#ea580c', '#831843');

  // Giant golden-hour sun
  const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.62, Math.min(w, h) * 0.34);
  sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
  sunGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.35)');
  sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle radial manga speedlines
  ctx.save();
  ctx.translate(w * 0.5, h * 0.54);
  if (!reducedFlashing) ctx.rotate(elapsed * 0.08);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 140, Math.sin(a) * 140);
    ctx.lineTo(Math.cos(a) * w, Math.sin(a) * w);
    ctx.stroke();
  }
  ctx.restore();

  // Utility poles & wires
  ctx.strokeStyle = '#1e1033';
  ctx.fillStyle = '#1e1033';
  ctx.fillRect(w * 0.14, h * 0.2, 10, groundY - h * 0.2);
  ctx.fillRect(w * 0.85, h * 0.22, 10, groundY - h * 0.22);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h * 0.26);
  ctx.quadraticCurveTo(w * 0.5, h * 0.35, w * 0.85, h * 0.28);
  ctx.stroke();

  // Asphalt & striped crosswalk
  ctx.fillStyle = '#1c1528';
  ctx.fillRect(0, groundY - 6, w, h - groundY + 6);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const sx = w * (0.08 + i * 0.11);
    ctx.beginPath();
    ctx.moveTo(sx + 10, groundY + 4);
    ctx.lineTo(sx + 58, groundY + 4);
    ctx.lineTo(sx + 68, groundY + 44);
    ctx.lineTo(sx, groundY + 44);
    ctx.closePath();
    ctx.fill();
  }

  // Menacing floating glyphs (ゴ)
  const glyphCount = 8;
  ctx.font = '900 34px system-ui, sans-serif';
  for (let i = 0; i < glyphCount; i++) {
    const side = i % 2 === 0 ? 0.16 + hash01(i) * 0.14 : 0.7 + hash01(i + 4) * 0.14;
    const gx = w * side;
    const gy = groundY - 80 - ((elapsed * 26 + i * 52) % 210);
    const sway = Math.sin(elapsed * 4 + i) * 6;
    ctx.save();
    ctx.translate(gx + sway, gy);
    ctx.rotate((i % 2 === 0 ? -0.18 : 0.18) + Math.sin(elapsed * 2 + i) * 0.05);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#11071f';
    ctx.fillStyle = '#c084fc';
    ctx.strokeText('ゴ', 0, 0);
    ctx.fillText('ゴ', 0, 0);
    ctx.restore();
  }

  const walkT = easeOutCubic(clamp01(t / 0.38));
  const leftX = lerp(w * 0.14, w * 0.31, walkT);
  const rightX = lerp(w * 0.86, w * 0.69, walkT);
  const posing = t >= 0.38;

  drawSplashActor(ctx, state, {
    key: 'jojo_left',
    actor: actors[0]!,
    x: leftX,
    y: groundY,
    facing: 1,
    action: posing ? 'powerup' : 'run',
    runPhase: posing ? 0 : elapsed * 6,
    scale: actorScale,
    groundY,
  });

  drawSplashActor(ctx, state, {
    key: 'jojo_right',
    actor: actors[1] ?? actors[0]!,
    x: rightX,
    y: groundY,
    facing: -1,
    action: posing ? 'block' : 'run',
    runPhase: posing ? 0 : elapsed * 6 + 1.5,
    scale: actorScale,
    groundY,
  });
}

function renderSitcomCouch(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.77;
  const actorScale = Math.max(0.88, Math.min(1.24, Math.min(w, h) / 600));

  // Warm cel-shaded matte sitcom wall
  ctx.fillStyle = '#d48d7a';
  ctx.fillRect(0, 0, w, floorY);
  // Baseboard teal strip
  ctx.fillStyle = '#5c9aa0';
  ctx.fillRect(0, floorY - 22, w, 22);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, floorY - 22);
  ctx.lineTo(w, floorY - 22);
  ctx.stroke();

  // Floor & green oval rug
  ctx.fillStyle = '#8b5e4b';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.fillStyle = '#4d7c47';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, floorY + 34, w * 0.28, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crooked sailboat painting (tilts more once couch gag lands!)
  const tiltExtra = t > 0.55 ? easeOutCubic((t - 0.55) / 0.14) * 0.18 : 0;
  ctx.save();
  ctx.translate(w * 0.5, h * 0.34);
  ctx.rotate(-0.07 - tiltExtra);
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.fillRect(-62, -40, 124, 80);
  ctx.strokeRect(-62, -40, 124, 80);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(-52, -30, 104, 60);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(-52, 8, 104, 22);
  // Little sailboat
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.moveTo(-24, 8);
  ctx.lineTo(24, 8);
  ctx.lineTo(14, 18);
  ctx.lineTo(-14, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(20, 4);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Standing lamp (right side)
  const lampX = w * 0.78;
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(lampX - 4, floorY - 165, 8, 165);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(lampX - 28, floorY - 150);
  ctx.lineTo(lampX + 28, floorY - 150);
  ctx.lineTo(lampX + 18, floorY - 196);
  ctx.lineTo(lampX - 18, floorY - 196);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Boxy wooden CRT TV (left side)
  const tvX = w * 0.14;
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.fillRect(tvX - 46, floorY - 78, 92, 78);
  ctx.strokeRect(tvX - 46, floorY - 78, 92, 78);
  ctx.fillStyle = '#334155';
  ctx.fillRect(tvX - 36, floorY - 68, 56, 48);

  // Iconic chunky orange-brown sofa centered
  const sofaW = Math.min(340, w * 0.34);
  const sofaH = 92;
  const sofaX = w * 0.5 - sofaW * 0.5;
  const bounce = t > 0.54 && t < 0.68 ? Math.sin(clamp01((t - 0.54) / 0.14) * Math.PI) * 10 : 0;
  const sofaY = floorY - sofaH + 14 + bounce;

  ctx.fillStyle = '#c26d3a';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect?.(sofaX, sofaY, sofaW, sofaH - 14, 16);
  ctx.fill();
  ctx.stroke();

  // Actors pile onto the sofa
  const a0 = actors[0]!;
  const a1 = actors[1] ?? a0;
  const a2 = actors[2] ?? a1;

  const p0 = easeOutCubic(clamp01((t - 0.16) / 0.34));
  const p1 = easeOutCubic(clamp01((t - 0.24) / 0.32));
  const p2 = easeOutCubic(clamp01((t - 0.38) / 0.22));

  const x0 = lerp(-80, w * 0.5 - sofaW * 0.26, p0);
  const x1 = lerp(w + 80, w * 0.5 + sofaW * 0.26, p1);
  const y2 = lerp(-120, floorY - 12 + bounce, p2);

  drawSplashActor(ctx, state, {
    key: 'couch_0',
    actor: a0,
    x: x0,
    y: floorY - 12 + bounce,
    facing: 1,
    action: p0 < 0.99 ? 'run' : 'idle',
    runPhase: p0 < 0.99 ? elapsed * 10 : 0,
    scale: actorScale,
  });

  drawSplashActor(ctx, state, {
    key: 'couch_1',
    actor: a1,
    x: x1,
    y: floorY - 12 + bounce,
    facing: -1,
    action: p1 < 0.99 ? 'run' : 'block',
    runPhase: p1 < 0.99 ? elapsed * 10 + 1 : 0,
    scale: actorScale,
  });

  if (t > 0.36) {
    drawSplashActor(ctx, state, {
      key: 'couch_2',
      actor: a2,
      x: w * 0.5,
      y: y2,
      facing: 1,
      action: p2 < 0.98 ? 'fall' : 'flask',
      scale: actorScale,
    });
  }

  // Front sofa armrests / bottom lip for crisp foreground overlap
  ctx.fillStyle = '#a8552a';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3;
  ctx.fillRect(sofaX + 10, sofaY + 56, sofaW - 20, 22);
  ctx.strokeRect(sofaX + 10, sofaY + 56, sofaW - 20, 22);

  // Comic dust puffs on landing
  if (t > 0.54 && t < 0.85) {
    const dtPuff = clamp01((t - 0.54) / 0.31);
    ctx.save();
    ctx.globalAlpha = (1 - dtPuff) * 0.72;
    ctx.fillStyle = '#f5f5f4';
    for (let i = 0; i < 6; i++) {
      const dx = (i - 2.5) * 44 * (0.4 + dtPuff);
      const r = 12 + dtPuff * 16;
      ctx.beginPath();
      ctx.arc(w * 0.5 + dx, floorY - 4 - dtPuff * 18, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderSoulsBonfire(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.81;
  const actorScale = Math.max(0.95, Math.min(1.36, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#050816', '#1e1b2e', '#0f172a');

  // Huge pale full moon
  const moonX = w * 0.72;
  const moonY = h * 0.25;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
  ctx.fill();

  // Gothic ruined stone arches
  ctx.fillStyle = '#0f1320';
  for (let i = 0; i < 5; i++) {
    const ax = w * (0.1 + i * 0.2);
    const aw = 34;
    const ah = h * (0.44 + (i % 2) * 0.14);
    ctx.fillRect(ax - aw * 0.5, groundY - ah, aw, ah);
    if (i < 4) {
      ctx.strokeStyle = '#181e30';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(ax + w * 0.1, groundY - ah + 10, w * 0.1, Math.PI, 0);
      ctx.stroke();
    }
  }

  // Flagstone ground
  ctx.fillStyle = '#141722';
  ctx.fillRect(0, groundY, w, h - groundY);

  // Warm bonfire pool light
  const fireX = w * 0.5;
  const flicker = reducedFlashing ? 1 : 0.92 + Math.sin(elapsed * 9) * 0.08;
  const glow = ctx.createRadialGradient(fireX, groundY - 24, 12, fireX, groundY - 24, 240 * flicker);
  glow.addColorStop(0, 'rgba(251, 146, 60, 0.48)');
  glow.addColorStop(0.5, 'rgba(217, 119, 6, 0.16)');
  glow.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Bonfire ash pile + coiled sword
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(fireX, groundY + 4, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fireX - 4, groundY + 2);
  ctx.quadraticCurveTo(fireX + 6, groundY - 30, fireX + 2, groundY - 62);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fireX - 10, groundY - 46);
  ctx.lineTo(fireX + 14, groundY - 50);
  ctx.stroke();

  // Animated bonfire flame tongues
  for (let i = 0; i < 3; i++) {
    const fH = (32 + i * 10) * (reducedFlashing ? 1 : 0.9 + Math.sin(elapsed * 8 + i * 2) * 0.14);
    ctx.fillStyle = i === 0 ? 'rgba(234, 88, 12, 0.85)' : i === 1 ? 'rgba(251, 191, 36, 0.9)' : 'rgba(254, 249, 195, 0.85)';
    ctx.beginPath();
    ctx.moveTo(fireX - 14 + i * 4, groundY + 2);
    ctx.quadraticCurveTo(fireX + Math.sin(elapsed * 6 + i) * 6, groundY - fH, fireX + 14 - i * 4, groundY + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting pale ash motes
  for (let i = 0; i < 20; i++) {
    const ax = (hash01(i * 13) * w + elapsed * 14) % w;
    const ay = groundY - ((elapsed * 18 + i * 37) % (h * 0.72));
    ctx.fillStyle = i % 4 === 0 ? 'rgba(251, 191, 36, 0.6)' : 'rgba(203, 213, 225, 0.35)';
    ctx.beginPath();
    ctx.arc(ax, ay, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const walkT = clamp01((t - 0.25) / 0.38);
  const rightX = lerp(w * 0.88, w * 0.63, easeOutCubic(walkT));
  const sittingRight = t > 0.72;

  drawSplashActor(ctx, state, {
    key: 'souls_left',
    actor: actors[0]!,
    x: w * 0.37,
    y: groundY + 2,
    facing: 1,
    action: 'downed',
    scale: actorScale,
    groundY,
  });

  drawSplashActor(ctx, state, {
    key: 'souls_right',
    actor: actors[1] ?? actors[0]!,
    x: rightX,
    y: groundY + (sittingRight ? 2 : 0),
    facing: -1,
    action: sittingRight ? 'downed' : t > 0.63 ? 'windup' : walkT > 0.02 && walkT < 0.99 ? 'run' : 'idle',
    runPhase: elapsed * 5.2,
    scale: actorScale,
    groundY,
  });

  if (t > 0.74) {
    ctx.save();
    ctx.globalAlpha = Math.sin(clamp01((t - 0.74) / 0.24) * Math.PI) * 0.88;
    ctx.font = '700 18px Georgia, serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText('BONFIRE LIT', fireX, groundY - 98);
    ctx.restore();
  }
}

function renderThroneBlades(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.81;
  const actorScale = Math.max(0.92, Math.min(1.3, Math.min(w, h) / 580));

  drawSkyGradient(ctx, w, h, '#090d16', '#1e293b', '#111827');

  // Stone hall pillars & crimson banners
  for (let i = 0; i < 4; i++) {
    const px = w * (0.14 + i * 0.24);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(px - 22, 0, 44, floorY);
    if (i === 0 || i === 3) {
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.moveTo(px - 16, h * 0.14);
      ctx.lineTo(px + 16, h * 0.14);
      ctx.lineTo(px + 16, h * 0.56);
      ctx.lineTo(px, h * 0.62);
      ctx.lineTo(px - 16, h * 0.56);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Diagonal spotlight shaft onto the throne
  const cx = w * 0.5;
  ctx.save();
  const beamGrad = ctx.createLinearGradient(cx - 80, 0, cx + 20, floorY);
  beamGrad.addColorStop(0, 'rgba(226, 232, 240, 0.16)');
  beamGrad.addColorStop(1, 'rgba(226, 232, 240, 0.02)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 120, 0);
  ctx.lineTo(cx + 40, 0);
  ctx.lineTo(cx + 180, floorY);
  ctx.lineTo(cx - 160, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Floor & stone dais steps
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, floorY, w, h - floorY);
  for (let s = 0; s < 3; s++) {
    const sw = 240 - s * 44;
    ctx.fillStyle = s % 2 === 0 ? '#334155' : '#1e293b';
    ctx.fillRect(cx - sw * 0.5, floorY - (s + 1) * 14, sw, 14);
  }
  const daisTopY = floorY - 42;

  // Fanned-blade throne silhouette
  ctx.save();
  ctx.translate(cx, daisTopY);
  for (let i = -7; i <= 7; i++) {
    const ang = i * 0.11;
    const len = 104 - Math.abs(i) * 4 + (i % 2 === 0 ? 10 : 0);
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#475569' : '#334155';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(0, -len);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-38, -28, 76, 28);
  ctx.restore();

  // Photobomber behind the throne
  if (t > 0.62) {
    const pop = easeOutCubic(clamp01((t - 0.62) / 0.16));
    drawSplashActor(ctx, state, {
      key: 'throne_bomb',
      actor: actors[2] ?? actors[0]!,
      x: cx + 56,
      y: lerp(daisTopY + 12, daisTopY - 62, pop),
      facing: -1,
      action: 'flask',
      scale: actorScale * 0.9,
    });
  }

  // Ruler atop the dais
  drawSplashActor(ctx, state, {
    key: 'throne_king',
    actor: actors[0]!,
    x: cx,
    y: daisTopY,
    facing: 1,
    action: t < 0.25 ? 'run' : 'powerup',
    runPhase: elapsed * 6,
    scale: actorScale,
    groundY: daisTopY,
  });

  // Kneeling knight on left
  const kneelT = easeOutCubic(clamp01((t - 0.2) / 0.34));
  drawSplashActor(ctx, state, {
    key: 'throne_knight',
    actor: actors[1] ?? actors[0]!,
    x: lerp(w * 0.1, w * 0.31, kneelT),
    y: floorY,
    facing: 1,
    action: t > 0.56 ? 'downed' : 'run',
    runPhase: elapsed * 5.8,
    scale: actorScale,
    groundY: floorY,
  });

  // Drifting snow motes
  for (let i = 0; i < 28; i++) {
    const sx = (hash01(i * 19) * w + Math.sin(elapsed * 0.9 + i) * 28 + w) % w;
    const sy = (elapsed * (24 + hash01(i * 7) * 22) + i * 31) % h;
    ctx.fillStyle = `rgba(241, 245, 249, ${0.28 + hash01(i) * 0.4})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderOfficePrinter(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.34, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#38bdf8', '#e0f2fe', '#7dd3fc');

  // Fluffy stylized clouds
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 8 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(cx + 48 * s, cy, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(((w * 0.12 + elapsed * 8) % (w + 140)) - 60, h * 0.22, 1.0);
  drawCloud(((w * 0.72 + elapsed * 6) % (w + 140)) - 60, h * 0.18, 0.85);

  // Rolling sunny hills & meadow grass
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.quadraticCurveTo(w * 0.3, groundY - 46, w * 0.6, groundY - 12);
  ctx.quadraticCurveTo(w * 0.82, groundY - 38, w, groundY - 6);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, groundY, w, h - groundY);

  // Chunky beige office printer center-stage
  const pX = w * 0.5;
  const beating = t > 0.2 && t < 0.8;
  const shakeX = beating && !reducedFlashing ? Math.sin(elapsed * 48) * 4 : 0;
  const slump = t > 0.8 ? easeOutCubic((t - 0.8) / 0.15) * 8 : 0;

  drawGroundShadow(ctx, pX, groundY + 6, 62, 0.28);

  ctx.save();
  ctx.translate(pX + shakeX, groundY + slump);
  ctx.rotate(t > 0.8 ? 0.08 : 0);
  ctx.fillStyle = '#d6d3c4';
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 2.6;
  ctx.fillRect(-52, -56, 104, 56);
  ctx.strokeRect(-52, -56, 104, 56);
  // Top scanner bed
  ctx.fillStyle = '#e7e5d8';
  ctx.fillRect(-44, -68, 88, 12);
  ctx.strokeRect(-44, -68, 88, 12);
  // Output tray
  ctx.fillStyle = '#44403c';
  ctx.fillRect(-26, -34, 52, 12);
  // Fault LED
  ctx.fillStyle = reducedFlashing || Math.sin(elapsed * 12) > 0 ? '#ef4444' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(34, -42, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dark smoke puffs drifting up
  if (t > 0.35) {
    for (let i = 0; i < 6; i++) {
      const sp = ((elapsed * 0.7 + i * 0.18) % 1);
      ctx.fillStyle = `rgba(71, 85, 105, ${(1 - sp) * 0.38})`;
      ctx.beginPath();
      ctx.arc(pX + Math.sin(elapsed * 2 + i) * 16, groundY - 72 - sp * 95, 10 + sp * 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Spinning white paper sheets flying out during beatdown
  if (t > 0.22) {
    for (let i = 0; i < 16; i++) {
      const pt = ((t - 0.22) * 1.6 + hash01(i * 11)) % 1;
      const dir = i % 2 === 0 ? 1 : -1;
      const px = pX + dir * (40 + pt * w * 0.32);
      const py = groundY - 58 - Math.sin(pt * Math.PI) * 145 + pt * 55;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(elapsed * (3 + i % 4) * dir + i);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.fillRect(-10, -7, 20, 14);
      ctx.strokeRect(-10, -7, 20, 14);
      ctx.restore();
    }
  }

  // Flanking actors pummeling the printer
  const cycleAction = (offset: number): FighterAction => {
    if (!beating) return t >= 0.8 ? 'idle' : 'block';
    const k = Math.floor((elapsed * 3.8 + offset) % 3);
    return k === 0 ? 'heavy' : k === 1 ? 'light3' : 'airSlam';
  };

  drawSplashActor(ctx, state, {
    key: 'printer_left',
    actor: actors[0]!,
    x: pX - 96,
    y: groundY,
    facing: 1,
    action: cycleAction(0),
    actionProgress: (elapsed * 3.8) % 1,
    scale: actorScale,
    groundY,
  });

  drawSplashActor(ctx, state, {
    key: 'printer_right',
    actor: actors[1] ?? actors[0]!,
    x: pX + 96,
    y: groundY,
    facing: -1,
    action: cycleAction(1.4),
    actionProgress: (elapsed * 3.8 + 0.45) % 1,
    scale: actorScale,
    groundY,
  });

  if (t > 0.05 && t < 0.32) {
    drawComicBubble(ctx, pX, groundY - 82, 'PC LOAD LETTER', {
      matte: true,
      bgColor: '#fef2f2',
      borderColor: '#991b1b',
      textColor: '#991b1b',
      alpha: Math.sin(clamp01((t - 0.05) / 0.27) * Math.PI),
    });
  }
}

export function renderSplashScene(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, scene } = state;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  switch (scene.id) {
    case 'matrix_rooftop':
      renderMatrixRooftop(ctx, state);
      break;
    case 'dbz_beam_clash':
      renderDbzBeamClash(ctx, state);
      break;
    case 'star_wars_lava':
      renderStarWarsLava(ctx, state);
      break;
    case 'jojo_crosswalk':
      renderJojoCrosswalk(ctx, state);
      break;
    case 'sitcom_couch':
      renderSitcomCouch(ctx, state);
      break;
    case 'souls_bonfire':
      renderSoulsBonfire(ctx, state);
      break;
    case 'throne_blades':
      renderThroneBlades(ctx, state);
      break;
    case 'office_printer':
      renderOfficePrinter(ctx, state);
      break;
    // Extra Batch A: Movies & TV Classics (13)
    case 'pulp_briefcase':
      renderPulpBriefcase(ctx, state);
      break;
    case 'jurassic_cup':
      renderJurassicCup(ctx, state);
      break;
    case 'shining_hallway':
      renderShiningHallway(ctx, state);
      break;
    case 'back_future_delorean':
      renderBackFutureDelorean(ctx, state);
      break;
    case 'ghostbusters_crossing':
      renderGhostbustersCrossing(ctx, state);
      break;
    case 'rocky_steps':
      renderRockySteps(ctx, state);
      break;
    case 'fight_club_windows':
      renderFightClubWindows(ctx, state);
      break;
    case 'breaking_rv':
      renderBreakingRv(ctx, state);
      break;
    case 'stranger_lights':
      renderStrangerLights(ctx, state);
      break;
    case 'seinfeld_diner':
      renderSeinfeldDiner(ctx, state);
      break;
    case 'office_pretzel':
      renderOfficePretzel(ctx, state);
      break;
    case 'mandalorian_pod':
      renderMandalorianPod(ctx, state);
      break;
    case 'squid_red_light':
      renderSquidRedLight(ctx, state);
      break;
    // Extra Batch B: Anime, Sci-Fi & Gaming Cinema (12)
    case 'akira_slide':
      renderAkiraSlide(ctx, state);
      break;
    case 'evangelion_sync':
      renderEvangelionSync(ctx, state);
      break;
    case 'naruto_valley':
      renderNarutoValley(ctx, state);
      break;
    case 'one_piece_going':
      renderOnePieceGoing(ctx, state);
      break;
    case 'aot_wall':
      renderAotWall(ctx, state);
      break;
    case 'demon_slayer_train':
      renderDemonSlayerTrain(ctx, state);
      break;
    case 'jjk_domain':
      renderJjkDomain(ctx, state);
      break;
    case 'chainsaw_alley':
      renderChainsawAlley(ctx, state);
      break;
    case 'kill_bill_hall':
      renderKillBillHall(ctx, state);
      break;
    case 'totoro_bus_stop':
      renderTotoroBusStop(ctx, state);
      break;
    case 'blade_runner_rain':
      renderBladeRunnerRain(ctx, state);
      break;
    case 'skyrim_cart':
      renderSkyrimCart(ctx, state);
      break;
    // HD 3D PBR Showcase Backdrops (5)
    case 'hd_master_gloves':
      renderHdMasterGloves(ctx, state);
      break;
    case 'hd_cinder_eclipse':
      renderHdCinderEclipse(ctx, state);
      break;
    case 'hd_cyber_overdrive':
      renderHdCyberOverdrive(ctx, state);
      break;
    case 'hd_shrine_domain':
      renderHdShrineDomain(ctx, state);
      break;
    case 'hd_mecha_skyline':
      renderHdMechaSkyline(ctx, state);
      break;
  }

  // Subtle vignette + center contrast wash so the main title stays crisp over every scene
  const vignette = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    Math.min(w, h) * 0.22,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.72,
  );
  vignette.addColorStop(0, 'rgba(2, 6, 23, 0.22)');
  vignette.addColorStop(1, 'rgba(2, 6, 23, 0.62)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  // Cinematic letterbox bars
  const barH = Math.round(Math.max(26, Math.min(62, h * 0.06)));
  ctx.fillStyle = '#03050a';
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);

  ctx.restore();
}
