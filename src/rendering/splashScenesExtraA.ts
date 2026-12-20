import type { FighterAction } from '../game/types';
import {
  type SplashRenderState,
  clamp01,
  drawComicBubble,
  drawGroundShadow,
  drawSkyGradient,
  drawSplashActor,
  easeInOutQuad,
  easeOutCubic,
  hash01,
  lerp,
} from './splashSceneShared';

export function renderPulpBriefcase(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.8;
  const actorScale = Math.max(1.0, Math.min(1.42, Math.min(w, h) / 520));

  drawSkyGradient(ctx, w, h, '#050507', '#1c1917', '#111113');

  // Subtle diner alley wall bricks & streetlamp
  ctx.fillStyle = '#0c0c10';
  ctx.fillRect(0, 0, w, floorY);
  const glowPulse = reducedFlashing ? 0.85 : 0.85 + Math.sin(elapsed * 2.4) * 0.1;

  // Molten golden trunk glow rising from bottom center
  const cx = w * 0.5;
  const trunkY = h * 0.83;
  const coneGrad = ctx.createRadialGradient(cx, trunkY, 16, cx, trunkY - 90, Math.max(w, h) * 0.42);
  coneGrad.addColorStop(0, `rgba(254, 240, 138, ${0.95 * glowPulse})`);
  coneGrad.addColorStop(0.28, `rgba(250, 204, 21, ${0.58 * glowPulse})`);
  coneGrad.addColorStop(0.65, `rgba(217, 119, 6, ${0.18 * glowPulse})`);
  coneGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = coneGrad;
  ctx.fillRect(0, 0, w, h);

  // Actors looking down mesmerized into the glowing briefcase
  drawSplashActor(ctx, state, {
    key: 'pulp_left',
    actor: actors[0]!,
    x: cx - Math.min(140, w * 0.14),
    y: floorY - 6,
    facing: 1,
    action: t > 0.25 && t < 0.72 ? 'block' : 'idle',
    scale: actorScale,
    groundY: floorY,
  });

  drawSplashActor(ctx, state, {
    key: 'pulp_right',
    actor: actors[1] ?? actors[0]!,
    x: cx + Math.min(140, w * 0.14),
    y: floorY - 6,
    facing: -1,
    action: t > 0.35 && t < 0.8 ? 'powerup' : 'idle',
    scale: actorScale,
    groundY: floorY,
  });

  // Foreground car trunk rim & glowing open briefcase lid
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, trunkY, w, h - trunkY);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(cx - 110, trunkY - 22, 220, 26);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 88, trunkY - 18, 176, 8);

  // Drifting golden dust motes
  for (let i = 0; i < 18; i++) {
    const mx = cx + (hash01(i * 17) - 0.5) * 320;
    const my = trunkY - ((elapsed * (14 + hash01(i * 7) * 20) + i * 23) % (h * 0.52));
    ctx.fillStyle = `rgba(254, 249, 195, ${0.28 + hash01(i) * 0.45})`;
    ctx.beginPath();
    ctx.arc(mx, my, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (t > 0.18 && t < 0.45) {
    drawComicBubble(ctx, cx - 120, floorY - 130, 'WE HAPPY?', {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#facc15',
      alpha: Math.sin(clamp01((t - 0.18) / 0.27) * Math.PI),
    });
  }
  if (t > 0.5 && t < 0.78) {
    drawComicBubble(ctx, cx + 120, floorY - 130, 'YEAH, WE HAPPY.', {
      matte: Boolean(actors[1]?.southParkSpec),
      borderColor: '#facc15',
      alpha: Math.sin(clamp01((t - 0.5) / 0.28) * Math.PI),
    });
  }
}

export function renderJurassicCup(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const dashY = h * 0.76;
  const actorScale = Math.max(0.86, Math.min(1.22, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#02150c', '#0b2217', '#052e16');

  // Rainy jungle palms & silhouettes outside SUV window
  for (let i = 0; i < 8; i++) {
    const tx = w * (0.06 + i * 0.13);
    const sway = Math.sin(elapsed * 0.8 + i) * 6;
    ctx.fillStyle = '#041f12';
    ctx.fillRect(tx - 10, h * 0.12, 20, dashY - h * 0.12);
    ctx.beginPath();
    ctx.ellipse(tx + sway, h * 0.18, 65, 22, (i % 2 === 0 ? 0.25 : -0.25), 0, Math.PI * 2);
    ctx.fill();
  }

  // Giant looming shadow passing behind the trees
  const dinoX = lerp(-180, w + 180, (t * 0.85) % 1);
  ctx.fillStyle = 'rgba(2, 6, 4, 0.55)';
  ctx.beginPath();
  ctx.arc(dinoX, h * 0.38, 72, 0, Math.PI * 2);
  ctx.fill();

  // Falling rain streaks
  ctx.strokeStyle = 'rgba(187, 247, 208, 0.25)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 36; i++) {
    const rx = (hash01(i * 19) * w + elapsed * 35) % w;
    const ry = ((elapsed * 320 + i * 41) % dashY);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 20);
    ctx.stroke();
  }

  // Periodic heavy stomp tremor cycle
  const stompCycle = elapsed % 3.2;
  const rippleP = stompCycle < 1.2 ? stompCycle / 1.2 : 0;
  const shakeY = !reducedFlashing && stompCycle < 0.18 ? Math.sin(stompCycle * 70) * 4 : 0;

  // SUV dashboard
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, dashY + shakeY, w, h - dashY + 20);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, dashY + shakeY, w, 8);

  // Actors flanking the trembling cup
  drawSplashActor(ctx, state, {
    key: 'jp_left',
    actor: actors[0]!,
    x: w * 0.22,
    y: dashY + shakeY,
    facing: 1,
    action: stompCycle < 0.4 ? 'staggered' : 'idle',
    scale: actorScale,
    groundY: dashY,
  });

  drawSplashActor(ctx, state, {
    key: 'jp_right',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.78,
    y: dashY + shakeY,
    facing: -1,
    action: stompCycle < 0.4 ? 'block' : 'idle',
    scale: actorScale,
    groundY: dashY,
  });

  // Iconic clear water cup on the center dashboard with concentric ripples
  const cupX = w * 0.5;
  const cupY = dashY + 8 + shakeY;
  ctx.save();
  ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cupX - 28, cupY - 68);
  ctx.lineTo(cupX + 28, cupY - 68);
  ctx.lineTo(cupX + 22, cupY);
  ctx.lineTo(cupX - 22, cupY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cupX, cupY - 38, 25, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (rippleP > 0) {
    for (let r = 0; r < 3; r++) {
      const rp = clamp01(rippleP - r * 0.16);
      if (rp <= 0) continue;
      ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - rp) * 0.9})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cupX, cupY - 38, rp * 24, rp * 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderShiningHallway(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const vpX = w * 0.5;
  const vpY = h * 0.52;
  const floorY = h * 0.88;

  // Teal vintage hotel walls in one-point perspective
  ctx.fillStyle = '#115e59';
  ctx.fillRect(0, 0, w, h);

  // Far hallway back wall
  const bw = w * 0.24;
  const bh = h * 0.38;
  ctx.fillStyle = '#0f3f3c';
  ctx.fillRect(vpX - bw * 0.5, vpY - bh * 0.5, bw, bh);

  // Side ceiling triangle
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(vpX + bw * 0.5, vpY - bh * 0.5);
  ctx.lineTo(vpX - bw * 0.5, vpY - bh * 0.5);
  ctx.closePath();
  ctx.fill();

  // Iconic orange/brown/red geometric carpet trapezoid
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w, h);
  ctx.lineTo(vpX + bw * 0.5, vpY + bh * 0.5);
  ctx.lineTo(vpX - bw * 0.5, vpY + bh * 0.5);
  ctx.closePath();
  ctx.fill();

  // Bold repeating orange & brown hexagon carpet stripes
  for (let row = 0; row < 6; row++) {
    const p = (row + 0.5) / 6;
    const ry = lerp(vpY + bh * 0.5, floorY + 25, p * p);
    const rw = lerp(bw, w * 0.92, p * p);
    const hexCount = 5;
    for (let c = 0; c < hexCount; c++) {
      const hx = vpX - rw * 0.5 + (c + 0.5) * (rw / hexCount);
      const hr = lerp(8, 38, p * p);
      ctx.strokeStyle = c % 2 === 0 ? '#fb923c' : '#451a03';
      ctx.lineWidth = lerp(2, 6, p);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const px = hx + Math.cos(a) * hr;
        const py = ry + Math.sin(a) * hr * 0.36;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Flickering overhead hallway lamps
  const flicker = reducedFlashing ? 1 : Math.sin(elapsed * 7) > -0.7 ? 1 : 0.45;
  ctx.fillStyle = `rgba(254, 243, 199, ${0.8 * flicker})`;
  for (let i = 0; i < 3; i++) {
    const ly = lerp(vpY - bh * 0.46, h * 0.14, i / 2.2);
    const lr = lerp(6, 16, i / 2.2);
    ctx.beginPath();
    ctx.ellipse(vpX, ly, lr * 1.4, lr * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two actors standing side-by-side dead-center in haunting stillness
  const actorScale = Math.max(0.84, Math.min(1.16, Math.min(w, h) / 600));
  const gy = h * 0.78;
  drawSplashActor(ctx, state, {
    key: 'shining_l',
    actor: actors[0]!,
    x: vpX - 42,
    y: gy,
    facing: 1,
    action: 'idle',
    scale: actorScale,
    groundY: gy,
  });
  drawSplashActor(ctx, state, {
    key: 'shining_r',
    actor: actors[1] ?? actors[0]!,
    x: vpX + 42,
    y: gy,
    facing: -1,
    action: 'idle',
    scale: actorScale,
    groundY: gy,
  });

  if (t > 0.3 && t < 0.7) {
    drawComicBubble(ctx, vpX, gy - 122, 'PLAY WITH US.', {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#f97316',
      alpha: Math.sin(clamp01((t - 0.3) / 0.4) * Math.PI),
    });
  }
}

export function renderBackFutureDelorean(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const roadY = h * 0.76;
  const actorScale = Math.max(0.92, Math.min(1.3, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#060a1f', '#1e1b4b', '#0f172a');

  // Distant town square clock tower silhouette
  const tx = w * 0.5;
  ctx.fillStyle = '#0c1224';
  ctx.fillRect(tx - 48, h * 0.24, 96, roadY - h * 0.24);
  ctx.beginPath();
  ctx.moveTo(tx - 58, h * 0.24);
  ctx.lineTo(tx, h * 0.1);
  ctx.lineTo(tx + 58, h * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(tx, h * 0.33, 20, 0, Math.PI * 2);
  ctx.fill();

  // Midnight asphalt road
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, roadY, w, h - roadY);

  // Twin blazing fire tire tracks streaking across the pavement
  const burnLen = easeOutCubic(clamp01(t / 0.45)) * w;
  for (let row = 0; row < 2; row++) {
    const ty = roadY + 26 + row * 28;
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = reducedFlashing ? 8 : 11;
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(burnLen, ty);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(burnLen, ty);
    ctx.stroke();

    // Flickering flames along the tracks
    for (let i = 0; i < 18; i++) {
      const fx = (i / 18) * burnLen;
      const fh = 12 + (reducedFlashing ? 4 : Math.sin(elapsed * 12 + i + row * 3) * 8);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.78)';
      ctx.beginPath();
      ctx.moveTo(fx - 8, ty);
      ctx.quadraticCurveTo(fx, ty - fh, fx + 8, ty);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Two actors reacting on the sidewalk
  drawSplashActor(ctx, state, {
    key: 'bttf_l',
    actor: actors[0]!,
    x: w * 0.28,
    y: roadY,
    facing: 1,
    action: t > 0.3 ? 'powerup' : 'idle',
    scale: actorScale,
    groundY: roadY,
  });
  drawSplashActor(ctx, state, {
    key: 'bttf_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.72,
    y: roadY,
    facing: -1,
    action: t > 0.35 ? 'staggered' : 'idle',
    scale: actorScale,
    groundY: roadY,
  });

  if (t > 0.26 && t < 0.62) {
    drawComicBubble(ctx, w * 0.28, roadY - 122, '88 MPH!!', {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#fb923c',
      alpha: Math.sin(clamp01((t - 0.26) / 0.36) * Math.PI),
    });
  }
}

export function renderGhostbustersCrossing(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.8;
  const actorScale = Math.max(0.92, Math.min(1.3, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#14122d', '#2e1f4d', '#1e1b4b');

  // Grand chandelier silhouette
  const cx = w * 0.5;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 22, h * 0.18 + Math.abs(i) * 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ballroom floor
  ctx.fillStyle = '#1f1633';
  ctx.fillRect(0, floorY, w, h - floorY);

  // Floating glowing green ecto-blob center-stage
  const ghostX = cx + Math.sin(elapsed * 1.4) * 32;
  const ghostY = h * 0.56 + Math.sin(elapsed * 2.1) * 18;
  ctx.save();
  const gGlow = ctx.createRadialGradient(ghostX, ghostY, 8, ghostX, ghostY, 72);
  gGlow.addColorStop(0, 'rgba(74, 222, 128, 0.82)');
  gGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
  ctx.fillStyle = gGlow;
  ctx.beginPath();
  ctx.arc(ghostX, ghostY, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.arc(ghostX, ghostY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#052e16';
  ctx.beginPath();
  ctx.arc(ghostX - 9, ghostY - 5, 4, 0, Math.PI * 2);
  ctx.arc(ghostX + 9, ghostY - 5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const lx = w * 0.2;
  const rx = w * 0.8;

  // Jagged proton streams crossing near the ghost
  const drawBeam = (x0: number, y0: number, x1: number, y1: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = reducedFlashing ? 4 : 6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    const segs = 10;
    for (let i = 1; i < segs; i++) {
      const p = i / segs;
      const jitter = Math.sin(elapsed * 18 + i * 2.3) * 10;
      ctx.lineTo(lerp(x0, x1, p), lerp(y0, y1, p) + jitter);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  if (t > 0.1) {
    drawBeam(lx + 34, floorY - 58, ghostX, ghostY, '#f97316');
    drawBeam(lx + 34, floorY - 58, ghostX, ghostY, '#38bdf8');
    drawBeam(rx - 34, floorY - 58, ghostX, ghostY, '#f97316');
    drawBeam(rx - 34, floorY - 58, ghostX, ghostY, '#a855f7');
  }

  drawSplashActor(ctx, state, {
    key: 'gb_l',
    actor: actors[0]!,
    x: lx,
    y: floorY,
    facing: 1,
    action: 'special',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'gb_r',
    actor: actors[1] ?? actors[0]!,
    x: rx,
    y: floorY,
    facing: -1,
    action: 'special',
    scale: actorScale,
    groundY: floorY,
  });

  if (t > 0.4 && t < 0.72) {
    drawComicBubble(ctx, lx + 20, floorY - 122, "DON'T CROSS!", {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#4ade80',
      alpha: Math.sin(clamp01((t - 0.4) / 0.32) * Math.PI),
    });
  }
}

export function renderRockySteps(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const actorScale = Math.max(0.88, Math.min(1.24, Math.min(w, h) / 590));

  drawSkyGradient(ctx, w, h, '#1e3a8a', '#fb923c', '#7c2d12');

  // Rising sunrise sun
  const sunY = lerp(h * 0.62, h * 0.32, easeOutCubic(t));
  ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
  ctx.beginPath();
  ctx.arc(w * 0.5, sunY, 64, 0, Math.PI * 2);
  ctx.fill();

  // Grand limestone steps ascending center-stage
  const steps = 10;
  for (let i = 0; i < steps; i++) {
    const sw = w * (0.98 - i * 0.055);
    const sy = h * 0.92 - i * 24;
    ctx.fillStyle = i % 2 === 0 ? '#d6d3d1' : '#a8a29e';
    ctx.fillRect(w * 0.5 - sw * 0.5, sy, sw, 24);
  }
  const topY = h * 0.92 - (steps - 1) * 24;

  // Actor 1 sprints up & raises arms in triumph
  const climbT = easeOutCubic(clamp01(t / 0.42));
  const y1 = lerp(h * 0.9, topY, climbT);
  drawSplashActor(ctx, state, {
    key: 'rocky_1',
    actor: actors[0]!,
    x: w * 0.5,
    y: y1,
    facing: 1,
    action: climbT < 0.99 ? 'run' : 'powerup',
    runPhase: elapsed * 8,
    scale: actorScale,
    groundY: y1,
  });

  // Actor 2 trails tiredly halfway up
  const climb2 = easeOutCubic(clamp01(t / 0.78));
  const y2 = lerp(h * 0.94, topY + 96, climb2);
  drawSplashActor(ctx, state, {
    key: 'rocky_2',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.32,
    y: y2,
    facing: 1,
    action: climb2 < 0.98 ? 'run' : 'staggered',
    runPhase: elapsed * 4,
    scale: actorScale * 0.92,
    groundY: y2,
  });

  if (climbT >= 0.99 && t < 0.78) {
    drawComicBubble(ctx, w * 0.5, topY - 118, 'ADRIAAAN!', {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#fbbf24',
      alpha: Math.sin(clamp01((t - 0.42) / 0.36) * Math.PI),
    });
  }
}

export function renderFightClubWindows(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.8;
  const actorScale = Math.max(0.92, Math.min(1.3, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#1e1b4b', '#831843', '#4c1d95');

  // Distant skyscrapers gently settling down in calm slow motion
  const buildings = 12;
  const bw = w / buildings;
  for (let i = 0; i < buildings; i++) {
    const baseH = h * (0.3 + hash01(i * 11) * 0.35);
    const collapse = i % 3 === 1 ? t * 48 : i % 4 === 2 ? t * 24 : 0;
    const by = floorY - baseH + collapse;
    ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#1e1b4b';
    ctx.fillRect(i * bw + 4, by, bw - 8, baseH);
    if (collapse > 4) {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
      ctx.beginPath();
      ctx.arc(i * bw + bw * 0.5, by + 12, 18 + collapse * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Panoramic office window frame bars
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, floorY, w, h - floorY);
  for (let i = 1; i < 4; i++) {
    ctx.fillRect((w / 4) * i - 6, 0, 12, floorY);
  }

  // Two actors standing quietly watching shoulder to shoulder
  drawSplashActor(ctx, state, {
    key: 'fc_l',
    actor: actors[0]!,
    x: w * 0.44,
    y: floorY,
    facing: 1,
    action: 'idle',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'fc_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.56,
    y: floorY,
    facing: -1,
    action: 'idle',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderBreakingRv(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.79;
  const actorScale = Math.max(0.92, Math.min(1.28, Math.min(w, h) / 580));

  drawSkyGradient(ctx, w, h, '#92400e', '#fde047', '#ca8a04');

  // Distant desert mesas
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w * 0.14, h * 0.56);
  ctx.lineTo(w * 0.34, h * 0.56);
  ctx.lineTo(w * 0.42, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, groundY, w, h - groundY);

  // Iconic beige striped desert camper RV
  const rvX = w * 0.5;
  ctx.fillStyle = '#e7e5d8';
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 2.6;
  ctx.fillRect(rvX - 135, groundY - 110, 270, 96);
  ctx.strokeRect(rvX - 135, groundY - 110, 270, 96);
  // Retro brown/orange stripes
  ctx.fillStyle = '#92400e';
  ctx.fillRect(rvX - 135, groundY - 62, 270, 10);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(rvX - 135, groundY - 52, 270, 6);
  // Wheels
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(rvX - 80, groundY - 12, 18, 0, Math.PI * 2);
  ctx.arc(rvX + 86, groundY - 12, 18, 0, Math.PI * 2);
  ctx.fill();

  // Rising yellow-green cook smoke curls
  for (let i = 0; i < 8; i++) {
    const sp = ((elapsed * 0.45 + i * 0.125) % 1);
    ctx.fillStyle = `rgba(217, 249, 157, ${(1 - sp) * 0.55})`;
    ctx.beginPath();
    ctx.arc(rvX + 32 + Math.sin(elapsed * 2 + i) * 18, groundY - 120 - sp * 150, 12 + sp * 22, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSplashActor(ctx, state, {
    key: 'bb_l',
    actor: actors[0]!,
    x: rvX - 190,
    y: groundY,
    facing: 1,
    action: t > 0.4 ? 'powerup' : 'block',
    scale: actorScale,
    groundY,
  });
  drawSplashActor(ctx, state, {
    key: 'bb_r',
    actor: actors[1] ?? actors[0]!,
    x: rvX + 190,
    y: groundY,
    facing: -1,
    action: 'flask',
    scale: actorScale,
    groundY,
  });

  if (t > 0.32 && t < 0.65) {
    drawComicBubble(ctx, rvX + 190, groundY - 120, 'SCIENCE!', {
      matte: Boolean(actors[1]?.southParkSpec),
      borderColor: '#eab308',
      alpha: Math.sin(clamp01((t - 0.32) / 0.33) * Math.PI),
    });
  }
}

export function renderStrangerLights(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.8;
  const actorScale = Math.max(0.92, Math.min(1.28, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#1e1b2e', '#3f2c22', '#2d1f2d');

  // Painted alphabet fairy-light wall
  const colors = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#ec4899'];
  const rows = ['ABCDEFGH', 'IJKLMNOPQ', 'RSTUVWXYZ'];
  const activeWord = ['R', 'U', 'N'];
  const wordIdx = Math.floor(elapsed * 1.1) % activeWord.length;

  ctx.font = '800 18px Georgia, serif';
  ctx.textAlign = 'center';
  for (let r = 0; r < rows.length; r++) {
    const str = rows[r]!;
    const y = h * (0.28 + r * 0.14);
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, y - 10);
    ctx.lineTo(w * 0.88, y - 10);
    ctx.stroke();

    for (let c = 0; c < str.length; c++) {
      const ch = str[c]!;
      const x = w * (0.16 + (c / (str.length - 1)) * 0.68);
      const isLit = ch === activeWord[wordIdx];
      const col = colors[(r * 3 + c) % colors.length]!;
      ctx.fillStyle = isLit ? col : `${col}55`;
      ctx.beginPath();
      ctx.arc(x, y - 6, isLit && !reducedFlashing ? 8 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isLit ? '#fef9c3' : 'rgba(226, 232, 240, 0.55)';
      ctx.fillText(ch, x, y + 18);
    }
  }

  // Drifting Upside Down spores
  for (let i = 0; i < 20; i++) {
    const sx = (hash01(i * 23) * w + Math.sin(elapsed + i) * 20 + w) % w;
    const sy = (elapsed * 14 + i * 33) % h;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.25)';
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, floorY, w, h - floorY);

  drawSplashActor(ctx, state, {
    key: 'st_l',
    actor: actors[0]!,
    x: w * 0.25,
    y: floorY,
    facing: 1,
    action: t > 0.55 ? 'backstep' : 'idle',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'st_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.75,
    y: floorY,
    facing: -1,
    action: 'block',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderSeinfeldDiner(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const floorY = h * 0.78;
  const actorScale = Math.max(0.84, Math.min(1.18, Math.min(w, h) / 600));

  // Classic teal diner walls & checkered floor
  ctx.fillStyle = '#115e59';
  ctx.fillRect(0, 0, w, floorY);
  const tile = 36;
  for (let x = 0; x < w; x += tile) {
    for (let y = floorY; y < h; y += tile) {
      const dark = ((Math.floor(x / tile) + Math.floor(y / tile)) % 2) === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#e2e8f0';
      ctx.fillRect(x, y, tile, tile);
    }
  }

  // Retro neon DINER sign in window
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(w * 0.28, h * 0.2, w * 0.44, h * 0.34);
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('DINER', w * 0.5, h * 0.36);

  // Red vinyl diner booths + center table
  const cx = w * 0.5;
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(cx - 210, floorY - 76, 62, 76);
  ctx.fillRect(cx + 148, floorY - 76, 62, 76);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 90, floorY - 46, 180, 12);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(cx - 8, floorY - 34, 16, 34);

  // Actors wildly gesturing about nothing
  const talkAction = (offset: number): FighterAction =>
    Math.floor(elapsed * 2.2 + offset) % 2 === 0 ? 'flask' : 'idle';

  drawSplashActor(ctx, state, {
    key: 'sein_1',
    actor: actors[0]!,
    x: cx - 120,
    y: floorY,
    facing: 1,
    action: talkAction(0),
    scale: actorScale,
  });
  drawSplashActor(ctx, state, {
    key: 'sein_2',
    actor: actors[1] ?? actors[0]!,
    x: cx + 120,
    y: floorY,
    facing: -1,
    action: talkAction(1),
    scale: actorScale,
  });
  drawSplashActor(ctx, state, {
    key: 'sein_3',
    actor: actors[2] ?? actors[0]!,
    x: cx,
    y: floorY,
    facing: 1,
    action: 'powerup',
    scale: actorScale * 0.94,
  });
}

export function renderOfficePretzel(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const floorY = h * 0.79;
  const actorScale = Math.max(0.86, Math.min(1.22, Math.min(w, h) / 600));

  // Neutral corporate conference room & vertical gray blinds
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, w, floorY);
  for (let x = w * 0.14; x < w * 0.86; x += 22) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x, h * 0.22, 10, h * 0.32);
  }
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, floorY, w, h - floorY);

  // Whiteboard
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.fillRect(w * 0.36, h * 0.24, w * 0.28, h * 0.2);
  ctx.strokeRect(w * 0.36, h * 0.24, w * 0.28, h * 0.2);
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NO GOD NO', w * 0.5, h * 0.35);

  // Actor 1 deadpan stare, Actor 2 panic, Actor 3 coffee sip
  drawSplashActor(ctx, state, {
    key: 'off_1',
    actor: actors[0]!,
    x: w * 0.5,
    y: floorY,
    facing: 1,
    action: 'idle',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'off_2',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.25,
    y: floorY,
    facing: 1,
    action: Math.floor(elapsed * 3) % 2 === 0 ? 'jump' : 'staggered',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'off_3',
    actor: actors[2] ?? actors[0]!,
    x: w * 0.75,
    y: floorY,
    facing: -1,
    action: t > 0.3 ? 'flask' : 'idle',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderMandalorianPod(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const groundY = h * 0.79;
  const actorScale = Math.max(0.92, Math.min(1.28, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#451a03', '#fb923c', '#9a3412');

  // Iconic twin setting suns
  ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
  ctx.beginPath();
  ctx.arc(w * 0.68, h * 0.34, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(253, 186, 116, 0.85)';
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.44, 26, 0, Math.PI * 2);
  ctx.fill();

  // Rolling desert dunes
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(0, groundY + 10);
  ctx.quadraticCurveTo(w * 0.32, groundY - 40, w * 0.65, groundY - 6);
  ctx.quadraticCurveTo(w * 0.86, groundY - 30, w, groundY + 8);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const walkX = lerp(w * 0.14, w * 0.82, easeInOutQuad(t));
  const podX = walkX - 88;
  const podY = groundY - 34 + Math.sin(elapsed * 2.5) * 8;

  // Floating metallic egg-pod
  drawGroundShadow(ctx, podX, groundY + 2, 24, 0.25);
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(podX, podY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawSplashActor(ctx, state, {
    key: 'mando_main',
    actor: actors[0]!,
    x: walkX,
    y: groundY,
    facing: 1,
    action: 'run',
    runPhase: elapsed * 3.8,
    scale: actorScale,
    groundY,
  });

  if (actors[1]) {
    drawSplashActor(ctx, state, {
      key: 'mando_pet',
      actor: actors[1],
      x: podX,
      y: podY + 8,
      facing: 1,
      action: 'idle',
      scale: actorScale * 0.45,
    });
  }
}

export function renderSquidRedLight(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const groundY = h * 0.8;
  const actorScale = Math.max(0.88, Math.min(1.24, Math.min(w, h) / 580));

  drawSkyGradient(ctx, w, h, '#38bdf8', '#fde68a', '#bae6fd');

  // Sandy courtyard
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, groundY - 12, w, h - groundY + 12);
  ctx.fillStyle = '#fef2f2';
  ctx.fillRect(w * 0.78, groundY - 12, 8, h - groundY + 12);

  // Red Light / Green Light cycle
  const cycle = elapsed % 5.0;
  const isRed = cycle > 2.8;

  // Giant doll head silhouette by the finish tree
  const dx = w * 0.88;
  ctx.fillStyle = '#78350f';
  ctx.fillRect(dx - 16, h * 0.25, 32, groundY - h * 0.25);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(dx, h * 0.44, 34, 0, Math.PI * 2);
  ctx.fill();

  if (isRed) {
    ctx.fillStyle = reducedFlashing ? 'rgba(239, 68, 68, 0.14)' : 'rgba(239, 68, 68, 0.22)';
    ctx.beginPath();
    ctx.moveTo(dx, h * 0.44);
    ctx.lineTo(0, groundY - 120);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  // Runners sprint on GREEN and freeze absurdly on RED
  const runDist = (elapsed - Math.floor(elapsed / 5.0) * (isRed ? 2.2 : 0)) * 22;
  const bx = (base: number) => w * base + (runDist % (w * 0.42));

  const freezePose = (idx: number): FighterAction =>
    idx === 0 ? 'jump' : idx === 1 ? 'staggered' : 'block';

  drawSplashActor(ctx, state, {
    key: 'sg_1',
    actor: actors[0]!,
    x: bx(0.14),
    y: isRed ? groundY - 26 : groundY,
    facing: 1,
    action: isRed ? freezePose(0) : 'run',
    runPhase: isRed ? 0 : elapsed * 9,
    scale: actorScale,
    groundY,
  });
  drawSplashActor(ctx, state, {
    key: 'sg_2',
    actor: actors[1] ?? actors[0]!,
    x: bx(0.24),
    y: groundY,
    facing: 1,
    action: isRed ? freezePose(1) : 'run',
    runPhase: isRed ? 0 : elapsed * 8 + 1,
    scale: actorScale,
    groundY,
  });
  drawSplashActor(ctx, state, {
    key: 'sg_3',
    actor: actors[2] ?? actors[0]!,
    x: bx(0.08),
    y: groundY,
    facing: 1,
    action: isRed ? freezePose(2) : 'run',
    runPhase: isRed ? 0 : elapsed * 7 + 2,
    scale: actorScale,
    groundY,
  });

  drawComicBubble(ctx, w * 0.5, h * 0.24, isRed ? 'RED LIGHT!' : 'GREEN LIGHT!', {
    matte: true,
    bgColor: isRed ? '#fef2f2' : '#f0fdf4',
    borderColor: isRed ? '#dc2626' : '#16a34a',
    textColor: isRed ? '#dc2626' : '#16a34a',
  });
}
