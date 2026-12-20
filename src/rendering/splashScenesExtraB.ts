import {
  type SplashRenderState,
  clamp01,
  drawComicBubble,
  drawGroundShadow,
  drawSkyGradient,
  drawSplashActor,
  easeOutCubic,
  hash01,
  lerp,
} from './splashSceneShared';

export function renderAkiraSlide(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const roadY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.36, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#05060b', '#1f2937', '#0f172a');

  // Streaking neo-city neon taillight ribbons
  for (let i = 0; i < 14; i++) {
    const ry = h * (0.18 + hash01(i * 11) * 0.56);
    const rx = w - (((elapsed * (180 + hash01(i) * 260) + i * 110) % (w + 260)) - 130);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(239, 68, 68, 0.45)' : i % 3 === 1 ? 'rgba(56, 189, 248, 0.32)' : 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 110, ry);
    ctx.stroke();
  }

  // Asphalt highway
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, roadY, w, h - roadY);

  // Skid spark trail across asphalt
  const slideX = lerp(w * 0.78, w * 0.38, easeOutCubic(clamp01(t / 0.68)));
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w, roadY + 4);
  ctx.lineTo(slideX + 32, roadY + 4);
  ctx.stroke();

  if (!reducedFlashing) {
    for (let i = 0; i < 12; i++) {
      const sp = ((elapsed * 5 + i * 0.09) % 1);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(slideX + 30 + sp * 95, roadY - sp * 42 + sp * sp * 55, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sleek crimson futuristic motorcycle silhouette
  ctx.save();
  ctx.translate(slideX, roadY - 12);
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect?.(-58, -32, 116, 28, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(-40, 0, 16, 0, Math.PI * 2);
  ctx.arc(42, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sliding hero bracing sideways
  drawSplashActor(ctx, state, {
    key: 'akira_rider',
    actor: actors[0]!,
    x: slideX - 66,
    y: roadY,
    facing: -1,
    action: 'backstep',
    tiltRad: 0.25,
    scale: actorScale,
    groundY: roadY,
  });

  drawSplashActor(ctx, state, {
    key: 'akira_rival',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.16,
    y: roadY,
    facing: 1,
    action: 'idle',
    scale: actorScale * 0.92,
    groundY: roadY,
  });
}

export function renderEvangelionSync(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const floorY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.32, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#09090b', '#431407', '#1c1917');

  // Glowing amber hexagon grid rings
  ctx.strokeStyle = reducedFlashing ? 'rgba(249, 115, 22, 0.25)' : `rgba(249, 115, 22, ${0.28 + Math.sin(elapsed * 4) * 0.12})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const hx = (i % 6) * (w / 5);
    const hy = Math.floor(i / 6) * (h * 0.28) + h * 0.16;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const px = hx + Math.cos(a) * 44;
      const py = hy + Math.sin(a) * 44;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Scrolling oscilloscope waveform line
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 12) {
    const y = h * 0.62 + Math.sin(x * 0.03 + elapsed * 5) * 20;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Hazard stripe bars top & bottom
  ctx.fillStyle = '#f97316';
  for (let x = -40; x < w + 40; x += 48) {
    ctx.fillRect(x, h * 0.09, 24, 12);
    ctx.fillRect(x, h * 0.88, 24, 12);
  }

  drawSplashActor(ctx, state, {
    key: 'eva_l',
    actor: actors[0]!,
    x: w * 0.24,
    y: floorY,
    facing: 1,
    action: 'powerup',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'eva_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.76,
    y: floorY,
    facing: -1,
    action: 'block',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderNarutoValley(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const waterY = h * 0.82;
  const actorScale = Math.max(0.92, Math.min(1.28, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#0c4a6e', '#1e3a8a', '#0284c7');

  // Roaring central waterfall
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(w * 0.38, 0, w * 0.24, waterY);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const fx = w * (0.4 + i * 0.036);
    const fy = (elapsed * 180 + i * 65) % waterY;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy + 64);
    ctx.stroke();
  }

  // Twin colossal cliff statues framing the waterfall
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, h * 0.56, w * 0.36, h * 0.44);
  ctx.fillRect(w * 0.64, h * 0.56, w * 0.36, h * 0.44);

  // River foam
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, waterY, w, h - waterY);

  const dash = easeOutCubic(clamp01((t - 0.15) / 0.55));
  const lx = lerp(w * 0.18, w * 0.44, dash);
  const rx = lerp(w * 0.82, w * 0.56, dash);
  const ay = lerp(h * 0.56, h * 0.68, dash);

  // Twin aura orbs (blue vs violet)
  if (!reducedFlashing) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.arc(lx + 30, ay - 46, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
    ctx.beginPath();
    ctx.arc(rx - 30, ay - 46, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSplashActor(ctx, state, {
    key: 'nv_l',
    actor: actors[0]!,
    x: lx,
    y: ay,
    facing: 1,
    action: dash < 0.9 ? 'dash' : 'heavy',
    scale: actorScale,
    groundY: h * 0.56,
  });
  drawSplashActor(ctx, state, {
    key: 'nv_r',
    actor: actors[1] ?? actors[0]!,
    x: rx,
    y: ay,
    facing: -1,
    action: dash < 0.9 ? 'dash' : 'heavy',
    scale: actorScale,
    groundY: h * 0.56,
  });
}

export function renderOnePieceGoing(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const deckY = h * 0.78;
  const actorScale = Math.max(0.88, Math.min(1.24, Math.min(w, h) / 590));

  drawSkyGradient(ctx, w, h, '#0284c7', '#ea580c', '#38bdf8');

  // Radiant sun & ocean waves
  ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.54, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0369a1';
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  // Wooden ship bow deck & mast
  const bob = Math.sin(elapsed * 1.8) * 6;
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, deckY + bob, w, h - deckY + 20);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(w * 0.5 - 10, h * 0.1, 20, deckY - h * 0.1 + bob);
  // Fluttering gold banner
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 + 10, h * 0.14);
  ctx.quadraticCurveTo(w * 0.5 + 65, h * 0.16 + Math.sin(elapsed * 4) * 8, w * 0.5 + 115, h * 0.15);
  ctx.lineTo(w * 0.5 + 10, h * 0.22);
  ctx.closePath();
  ctx.fill();

  // Crew standing along deck rail raising fists
  drawSplashActor(ctx, state, {
    key: 'op_1',
    actor: actors[0]!,
    x: w * 0.5,
    y: deckY + bob,
    facing: 1,
    action: 'powerup',
    scale: actorScale,
    groundY: deckY + bob,
  });
  drawSplashActor(ctx, state, {
    key: 'op_2',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.26,
    y: deckY + bob,
    facing: 1,
    action: 'flask',
    scale: actorScale * 0.94,
    groundY: deckY + bob,
  });
  drawSplashActor(ctx, state, {
    key: 'op_3',
    actor: actors[2] ?? actors[0]!,
    x: w * 0.74,
    y: deckY + bob,
    facing: -1,
    action: 'block',
    scale: actorScale * 0.94,
    groundY: deckY + bob,
  });
}

export function renderAotWall(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const actorScale = Math.max(0.9, Math.min(1.26, Math.min(w, h) / 580));

  drawSkyGradient(ctx, w, h, '#64748b', '#1e293b', '#475569');

  // Towering pale bastion wall
  const wallY = h * 0.28;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, wallY, w, h - wallY);
  ctx.fillStyle = '#94a3b8';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(i * (w / 8), wallY, 6, h - wallY);
  }

  // Rising steam plumes peeking over the top of the wall
  for (let i = 0; i < 10; i++) {
    const sp = ((elapsed * 0.3 + i * 0.1) % 1);
    ctx.fillStyle = `rgba(241, 245, 249, ${(1 - sp) * 0.55})`;
    ctx.beginPath();
    ctx.arc(w * (0.1 + i * 0.09), wallY - sp * 110, 26 + sp * 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grapple cables & swinging scouts
  const p1 = (elapsed * 0.32) % 1;
  const x1 = lerp(w * 0.08, w * 0.92, p1);
  const y1 = h * 0.58 - Math.sin(p1 * Math.PI) * 140;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, wallY);
  ctx.lineTo(x1, y1 - 36);
  ctx.stroke();

  const p2 = ((elapsed * 0.28 + 0.5) % 1);
  const x2 = lerp(w * 0.92, w * 0.08, p2);
  const y2 = h * 0.64 - Math.sin(p2 * Math.PI) * 110;
  ctx.beginPath();
  ctx.moveTo(w * 0.22, wallY);
  ctx.lineTo(x2, y2 - 36);
  ctx.stroke();

  drawSplashActor(ctx, state, {
    key: 'aot_1',
    actor: actors[0]!,
    x: x1,
    y: y1,
    facing: 1,
    action: 'jump',
    scale: actorScale,
  });
  drawSplashActor(ctx, state, {
    key: 'aot_2',
    actor: actors[1] ?? actors[0]!,
    x: x2,
    y: y2,
    facing: -1,
    action: 'dash',
    scale: actorScale,
  });
}

export function renderDemonSlayerTrain(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const roofY = h * 0.72;
  const actorScale = Math.max(0.92, Math.min(1.3, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#020617', '#1e1b4b', '#0f172a');

  // Racing starlight motion streaks
  for (let i = 0; i < 18; i++) {
    const sx = w - (((elapsed * 260 + i * 95) % (w + 180)) - 90);
    const sy = hash01(i * 19) * roofY * 0.85;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 60, sy);
    ctx.stroke();
  }

  // Curved obsidian train roof
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, roofY, w, h - roofY);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, roofY, w, 10);

  // Flowing flame & water slash arcs
  if (!reducedFlashing) {
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w * 0.5, roofY - 56, 86, Math.PI * 1.1 + Math.sin(elapsed * 4) * 0.2, Math.PI * 1.9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.beginPath();
    ctx.arc(w * 0.5, roofY - 56, 68, Math.PI * 0.2, Math.PI * 0.9);
    ctx.stroke();
  }

  drawSplashActor(ctx, state, {
    key: 'ds_l',
    actor: actors[0]!,
    x: w * 0.34,
    y: roofY,
    facing: 1,
    action: Math.floor(elapsed * 2.5) % 2 === 0 ? 'light2' : 'heavy',
    scale: actorScale,
    groundY: roofY,
  });
  drawSplashActor(ctx, state, {
    key: 'ds_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.66,
    y: roofY,
    facing: -1,
    action: 'block',
    scale: actorScale,
    groundY: roofY,
  });
}

export function renderJjkDomain(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const waterY = h * 0.79;
  const actorScale = Math.max(0.95, Math.min(1.32, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#090205', '#4c0519', '#1c040b');

  // Giant blood-crimson moon
  ctx.fillStyle = reducedFlashing ? 'rgba(225, 29, 72, 0.7)' : 'rgba(244, 63, 94, 0.88)';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.36, 98, 0, Math.PI * 2);
  ctx.fill();

  // Ornate silhouetted shrine gate center-stage
  const cx = w * 0.5;
  ctx.fillStyle = '#090205';
  ctx.fillRect(cx - 110, waterY - 190, 22, 190);
  ctx.fillRect(cx + 88, waterY - 190, 22, 190);
  ctx.fillRect(cx - 148, waterY - 210, 296, 26);
  ctx.fillRect(cx - 125, waterY - 155, 250, 18);

  // Dark mirror water with crimson ripples
  ctx.fillStyle = '#0f0307';
  ctx.fillRect(0, waterY, w, h - waterY);
  for (let i = 0; i < 4; i++) {
    const rp = ((elapsed * 0.5 + i * 0.25) % 1);
    ctx.strokeStyle = `rgba(244, 63, 94, ${(1 - rp) * 0.55})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, waterY + 26, rp * 260, rp * 28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawSplashActor(ctx, state, {
    key: 'jjk_l',
    actor: actors[0]!,
    x: w * 0.26,
    y: waterY,
    facing: 1,
    action: 'powerup',
    scale: actorScale,
    groundY: waterY,
  });
  drawSplashActor(ctx, state, {
    key: 'jjk_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.74,
    y: waterY,
    facing: -1,
    action: 'block',
    scale: actorScale,
    groundY: waterY,
  });
}

export function renderChainsawAlley(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, reducedFlashing, scene, actors } = state;
  const floorY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.32, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#09071a', '#3b0764', '#1e1b4b');

  // Neon alleyway walls & glowing vertical signs
  ctx.fillStyle = '#0f0a1f';
  ctx.fillRect(0, 0, w * 0.16, floorY);
  ctx.fillRect(w * 0.84, 0, w * 0.16, floorY);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(w * 0.14, h * 0.22, 18, 120);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(w * 0.83, h * 0.28, 18, 110);

  // Diagonal rain
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.28)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 40; i++) {
    const rx = (hash01(i * 13) * w + elapsed * 24) % w;
    const ry = ((elapsed * 360 + i * 37) % floorY);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 22);
    ctx.stroke();
  }

  ctx.fillStyle = '#180d2c';
  ctx.fillRect(0, floorY, w, h - floorY);

  // Revving orange sparks
  if (!reducedFlashing) {
    for (let i = 0; i < 10; i++) {
      const sp = ((elapsed * 6 + i * 0.1) % 1);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(w * 0.34 + sp * 70, floorY - 58 - Math.sin(sp * Math.PI) * 35, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSplashActor(ctx, state, {
    key: 'csm_l',
    actor: actors[0]!,
    x: w * 0.3,
    y: floorY,
    facing: 1,
    action: Math.floor(elapsed * 4) % 2 === 0 ? 'light1' : 'light3',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'csm_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.72,
    y: floorY,
    facing: -1,
    action: 'windup',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderKillBillHall(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const floorY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.34, Math.min(w, h) / 560));

  // Unmistakable electric cobalt-blue backlit dojo screen wall
  drawSkyGradient(ctx, w, h, '#1d4ed8', '#172554', '#2563eb');
  ctx.strokeStyle = '#090d1a';
  ctx.lineWidth = 6;
  for (let x = 0; x <= w; x += w / 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, floorY);
    ctx.stroke();
  }
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(0, floorY, w, h - floorY);

  // Subtle horizontal golden katana glint band
  const glint = (elapsed * 0.8) % 1;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
  ctx.fillRect(glint * w - 120, h * 0.56, 240, 4);

  drawSplashActor(ctx, state, {
    key: 'kb_l',
    actor: actors[0]!,
    x: w * 0.28,
    y: floorY,
    facing: 1,
    action: Math.floor(elapsed * 2.2) % 2 === 0 ? 'light2' : 'idle',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'kb_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.72,
    y: floorY,
    facing: -1,
    action: 'block',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderTotoroBusStop(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const floorY = h * 0.8;
  const actorScale = Math.max(0.92, Math.min(1.28, Math.min(w, h) / 570));

  drawSkyGradient(ctx, w, h, '#022c22', '#0f172a', '#064e3b');

  // Warm yellow streetlamp pool
  const lampX = w * 0.5;
  const pool = ctx.createRadialGradient(lampX, h * 0.24, 12, lampX, floorY, 260);
  pool.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
  pool.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, w, h);

  // Classic round bus stop sign
  ctx.fillStyle = '#64748b';
  ctx.fillRect(w * 0.34, h * 0.36, 8, floorY - h * 0.36);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(w * 0.344, h * 0.35, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(w * 0.326, h * 0.344, 36, 12);

  // Steady gentle rain
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 30; i++) {
    const rx = hash01(i * 17) * w;
    const ry = ((elapsed * 240 + i * 31) % floorY);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx, ry + 18);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, floorY, w, h - floorY);

  // Big umbrella sheltering both actors
  drawSplashActor(ctx, state, {
    key: 'tot_big',
    actor: actors[0]!,
    x: w * 0.58,
    y: floorY,
    facing: -1,
    action: 'idle',
    scale: actorScale * 1.18,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'tot_sm',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.44,
    y: floorY,
    facing: 1,
    action: 'idle',
    scale: actorScale * 0.72,
    groundY: floorY,
  });

  // Umbrella dome above both
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(w * 0.52, floorY - 122, 68, Math.PI, 0);
  ctx.fill();
}

export function renderBladeRunnerRain(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const floorY = h * 0.8;
  const actorScale = Math.max(0.95, Math.min(1.32, Math.min(w, h) / 560));

  drawSkyGradient(ctx, w, h, '#05081a', '#0e7490', '#164e63');

  // Towering brutalist skyline + glowing hologram billboards
  for (let i = 0; i < 8; i++) {
    const bx = i * (w / 8);
    const bh = h * (0.35 + hash01(i * 7) * 0.35);
    ctx.fillStyle = '#090f20';
    ctx.fillRect(bx + 2, floorY - bh, w / 8 - 6, bh);
    if (i % 3 === 1) {
      ctx.fillStyle = i === 1 ? 'rgba(34, 211, 238, 0.25)' : 'rgba(244, 114, 182, 0.22)';
      ctx.fillRect(bx + 12, floorY - bh + 28, w / 8 - 26, 62);
    }
  }

  // Passing flying car headlights
  const carX = ((elapsed * 110) % (w + 160)) - 80;
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(carX, h * 0.32, 18, 4);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(w - carX, h * 0.4, 22, 4);

  // Heavy blue rain
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.26)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 42; i++) {
    const rx = (hash01(i * 29) * w + elapsed * 18) % w;
    const ry = ((elapsed * 320 + i * 29) % floorY);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 22);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, floorY, w, h - floorY);

  drawSplashActor(ctx, state, {
    key: 'br_l',
    actor: actors[0]!,
    x: w * 0.36,
    y: floorY,
    facing: 1,
    action: 'idle',
    scale: actorScale,
    groundY: floorY,
  });
  drawSplashActor(ctx, state, {
    key: 'br_r',
    actor: actors[1] ?? actors[0]!,
    x: w * 0.64,
    y: floorY,
    facing: -1,
    action: 'downed',
    scale: actorScale,
    groundY: floorY,
  });
}

export function renderSkyrimCart(ctx: CanvasRenderingContext2D, state: SplashRenderState): void {
  const { width: w, height: h, elapsed, scene, actors } = state;
  const t = clamp01(elapsed / scene.durationSec);
  const roadY = h * 0.78;
  const actorScale = Math.max(0.86, Math.min(1.2, Math.min(w, h) / 600));

  drawSkyGradient(ctx, w, h, '#334155', '#94a3b8', '#64748b');

  // Pine forest mountain silhouettes
  for (let i = 0; i < 12; i++) {
    const px = i * (w / 10) - 20;
    const ph = h * (0.22 + hash01(i * 11) * 0.22);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(px, roadY);
    ctx.lineTo(px + 45, roadY - ph);
    ctx.lineTo(px + 90, roadY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, roadY, w, h - roadY);

  // Gently bumping rustic wooden wagon
  const bounce = Math.sin(elapsed * 5.2) * 3;
  const wx = w * 0.5;
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  ctx.fillRect(wx - 150, roadY - 56 + bounce, 300, 46);
  ctx.strokeRect(wx - 150, roadY - 56 + bounce, 300, 46);

  drawGroundShadow(ctx, wx, roadY + 12, 145, 0.28);

  // Actors riding inside the wagon
  drawSplashActor(ctx, state, {
    key: 'sky_1',
    actor: actors[0]!,
    x: wx - 80,
    y: roadY - 12 + bounce,
    facing: 1,
    action: 'idle',
    scale: actorScale,
  });
  drawSplashActor(ctx, state, {
    key: 'sky_2',
    actor: actors[1] ?? actors[0]!,
    x: wx + 80,
    y: roadY - 12 + bounce,
    facing: -1,
    action: 'block',
    scale: actorScale,
  });
  drawSplashActor(ctx, state, {
    key: 'sky_3',
    actor: actors[2] ?? actors[0]!,
    x: wx,
    y: roadY - 12 + bounce,
    facing: 1,
    action: 'downed',
    scale: actorScale * 0.92,
  });

  // Wooden spoked wheels
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.arc(wx - 108, roadY - 2 + bounce * 0.4, 22, 0, Math.PI * 2);
  ctx.arc(wx + 108, roadY - 2 + bounce * 0.4, 22, 0, Math.PI * 2);
  ctx.fill();

  // Falling snowflakes
  for (let i = 0; i < 26; i++) {
    const sx = (hash01(i * 19) * w + Math.sin(elapsed + i) * 20 + w) % w;
    const sy = (elapsed * 26 + i * 29) % h;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (t > 0.12 && t < 0.55) {
    drawComicBubble(ctx, wx - 80, roadY - 128, 'FINALLY AWAKE?', {
      matte: Boolean(actors[0]?.southParkSpec),
      borderColor: '#e2e8f0',
      alpha: Math.sin(clamp01((t - 0.12) / 0.43) * Math.PI),
    });
  }
}
