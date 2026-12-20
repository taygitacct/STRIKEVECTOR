import {
  type SplashRenderState,
  clamp01,
  drawSkyGradient,
  drawSplashActor,
  hash01,
} from './splashSceneShared';

/**
 * High-detail atmospheric backdrops specifically framed for the lazy-loaded
 * Three.js `Finale3DBossLayer` HD 3D PBR overlay positioned center-right/center.
 */
export function renderHdMasterGloves(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, actors } = state;
  const deckY = h * 0.78;
  const actorScale = Math.max(0.86, Math.min(1.18, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#050414', '#1e1b4b', '#171036');

  // Deep-space nebula washes
  const neb = ctx.createRadialGradient(w * 0.55, h * 0.44, 30, w * 0.55, h * 0.44, Math.max(w, h) * 0.5);
  neb.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
  neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
  neb.addColorStop(1, 'rgba(9, 7, 26, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, w, h);

  // Drifting starfield
  for (let i = 0; i < 64; i++) {
    const sx = (hash01(i * 19) * w + elapsed * (4 + hash01(i) * 10)) % w;
    const sy = hash01(i * 31) * deckY * 0.92;
    const tw = reducedFlashing ? 0.6 : 0.35 + Math.sin(elapsed * 2 + i) * 0.35;
    ctx.fillStyle = `rgba(248, 250, 252, ${tw})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1 + hash01(i * 7) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic floating Final-Destination-style prism platform
  const pW = Math.min(w * 0.74, 760);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - pW * 0.5, deckY);
  ctx.lineTo(w * 0.5 + pW * 0.5, deckY);
  ctx.lineTo(w * 0.5 + pW * 0.34, deckY + 56);
  ctx.lineTo(w * 0.5 - pW * 0.34, deckY + 56);
  ctx.closePath();
  ctx.fill();

  const rim = ctx.createLinearGradient(w * 0.5 - pW * 0.5, deckY, w * 0.5 + pW * 0.5, deckY);
  rim.addColorStop(0, '#38bdf8');
  rim.addColorStop(0.5, '#c084fc');
  rim.addColorStop(1, '#38bdf8');
  ctx.fillStyle = rim;
  ctx.fillRect(w * 0.5 - pW * 0.5, deckY, pW, 4);

  // Challenger dodging along the left side below the giant 3D glove
  drawSplashActor(ctx, state, {
    key: 'hd_mh_hero',
    actor: actors[0]!,
    x: w * 0.28 + Math.sin(elapsed * 1.4) * 28,
    y: deckY,
    facing: 1,
    action: Math.floor(elapsed * 2.2) % 3 === 0 ? 'dash' : 'block',
    scale: actorScale,
    groundY: deckY,
  });
}

export function renderHdCinderEclipse(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, actors } = state;
  const groundY = h * 0.8;
  const actorScale = Math.max(0.86, Math.min(1.18, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#070303', '#451a03', '#1c0a06');

  // Monumental dark solar eclipse bleeding molten amber fire
  const ex = w * 0.58;
  const ey = h * 0.3;
  const corona = ctx.createRadialGradient(ex, ey, 44, ex, ey, 220);
  corona.addColorStop(0, 'rgba(251, 146, 60, 0.88)');
  corona.addColorStop(0.35, 'rgba(234, 88, 12, 0.35)');
  corona.addColorStop(1, 'rgba(124, 45, 18, 0)');
  ctx.fillStyle = corona;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#070303';
  ctx.beginPath();
  ctx.arc(ex, ey, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = reducedFlashing ? 3 : 4;
  ctx.beginPath();
  ctx.arc(ex, ey, 57, 0, Math.PI * 2);
  ctx.stroke();

  // Ash hill silhouette + rising embers
  ctx.fillStyle = '#120806';
  ctx.beginPath();
  ctx.moveTo(0, groundY + 12);
  ctx.quadraticCurveTo(w * 0.35, groundY - 26, w * 0.65, groundY - 4);
  ctx.quadraticCurveTo(w * 0.85, groundY - 18, w, groundY + 10);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 32; i++) {
    const ax = (hash01(i * 17) * w + Math.sin(elapsed + i) * 24 + w) % w;
    const ay = groundY - ((elapsed * (22 + hash01(i * 9) * 32) + i * 33) % (h * 0.82));
    ctx.fillStyle = `rgba(253, 186, 116, ${0.3 + hash01(i) * 0.5})`;
    ctx.beginPath();
    ctx.arc(ax, ay, 1.5 + hash01(i * 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSplashActor(ctx, state, {
    key: 'hd_cinder_hero',
    actor: actors[0]!,
    x: w * 0.25,
    y: groundY - 8,
    facing: 1,
    action: 'downed',
    scale: actorScale,
    groundY,
  });
}

export function renderHdCyberOverdrive(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, actors } = state;
  const floorY = h * 0.81;
  const actorScale = Math.max(0.86, Math.min(1.18, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#050814', '#2a0f18', '#0f172a');

  // Megastructure skyscraper canyon
  for (let i = 0; i < 10; i++) {
    const bx = i * (w / 10);
    const bh = h * (0.36 + hash01(i * 13) * 0.38);
    ctx.fillStyle = i % 2 === 0 ? '#0b1020' : '#111827';
    ctx.fillRect(bx, floorY - bh, w / 10 - 4, bh);
    if (i === 1 || i === 8) {
      ctx.fillStyle = i === 1 ? 'rgba(239, 68, 68, 0.26)' : 'rgba(34, 211, 238, 0.24)';
      ctx.fillRect(bx + 12, floorY - bh + 28, w / 10 - 28, 72);
    }
  }

  // Sweeping searchlight beam
  if (!reducedFlashing) {
    ctx.save();
    ctx.translate(w * 0.5, floorY);
    ctx.rotate(Math.sin(elapsed * 0.45) * 0.48);
    const beam = ctx.createLinearGradient(0, 0, 0, -h);
    beam.addColorStop(0, 'rgba(248, 113, 113, 0.22)');
    beam.addColorStop(1, 'rgba(248, 113, 113, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(140, -h);
    ctx.lineTo(-140, -h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Diagonal neon rain
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.24)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 40; i++) {
    const rx = (hash01(i * 23) * w + elapsed * 32) % w;
    const ry = ((elapsed * 340 + i * 29) % floorY);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 24);
    ctx.stroke();
  }

  // Wet catwalk floor
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, floorY, w, 3);

  drawSplashActor(ctx, state, {
    key: 'hd_cp_hero',
    actor: actors[0]!,
    x: w * 0.24,
    y: floorY,
    facing: 1,
    action: 'idle',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderHdShrineDomain(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, actors } = state;
  const waterY = h * 0.79;
  const actorScale = Math.max(0.86, Math.min(1.18, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#080104', '#4c0519', '#1e030a');

  // Enormous blood-crimson moon behind the 3D boss
  ctx.fillStyle = reducedFlashing ? 'rgba(225, 29, 72, 0.65)' : 'rgba(244, 63, 94, 0.85)';
  ctx.beginPath();
  ctx.arc(w * 0.56, h * 0.36, Math.min(w, h) * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Mirror obsidian water & expanding crimson domain rings
  ctx.fillStyle = '#0f0307';
  ctx.fillRect(0, waterY, w, h - waterY);
  for (let i = 0; i < 5; i++) {
    const rp = ((elapsed * 0.42 + i * 0.2) % 1);
    ctx.strokeStyle = `rgba(244, 63, 94, ${(1 - rp) * 0.55})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(w * 0.56, waterY + 28, rp * 320, rp * 34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle floating slash marks in upper corners
  ctx.strokeStyle = 'rgba(255, 228, 230, 0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const lx = hash01(i * 19) * w;
    const ly = hash01(i * 11) * waterY * 0.8;
    ctx.beginPath();
    ctx.moveTo(lx - 42, ly - 16);
    ctx.lineTo(lx + 42, ly + 16);
    ctx.stroke();
  }

  drawSplashActor(ctx, state, {
    key: 'hd_jjk_hero',
    actor: actors[0]!,
    x: w * 0.24,
    y: waterY,
    facing: 1,
    action: 'powerup',
    scale: actorScale,
    groundY: waterY,
  });
}

export function renderHdMechaSkyline(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, actors } = state;
  const horizonY = h * 0.62;
  const roadY = h * 0.8;
  const actorScale = Math.max(0.86, Math.min(1.18, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#050b24', '#1e3a8a', '#0c1f5e');

  // Orbital glowing horizon ring
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  // Perspective checkered speedway ribbon
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, horizonY, w, h - horizonY);
  const lines = 10;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  for (let i = -lines; i <= lines; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 24, horizonY);
    ctx.lineTo(w * 0.5 + i * 160, h);
    ctx.stroke();
  }
  for (let r = 0; r < 6; r++) {
    const p = ((elapsed * 0.7 + r / 6) % 1);
    const ry = horizonY + p * p * (h - horizonY);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.15 + p * 0.45})`;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
    ctx.stroke();
  }

  // Spinning golden rings drifting left
  for (let i = 0; i < 6; i++) {
    const rx = w - (((elapsed * 180 + i * 210) % (w + 180)) - 90);
    const ry = roadY - 46 + Math.sin(elapsed * 3 + i) * 14;
    ctx.strokeStyle = reducedFlashing ? '#eab308' : '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 10 + Math.abs(Math.sin(elapsed * 4 + i)) * 6, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawSplashActor(ctx, state, {
    key: 'hd_sonic_hero',
    actor: actors[0]!,
    x: w * 0.22,
    y: roadY,
    facing: 1,
    action: 'run',
    runPhase: elapsed * 12,
    scale: actorScale,
    groundY: roadY,
  });
}
