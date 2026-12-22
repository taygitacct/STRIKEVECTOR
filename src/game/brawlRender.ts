import {
  drawBespokeBossSprite,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';
import type { PlayableBossSpec } from './bossPlayLogic';
import {
  BRAWL_ATTACKS,
  BRAWL_HEIGHT,
  BRAWL_WIDTH,
  type BrawlAfterimage,
  type BrawlDecorProp,
  type BrawlDestructible,
  type BrawlFighter,
  type BrawlPickup,
  type BrawlStageDef,
  type BrawlState,
} from './brawlLogic';

function numToHex(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
}

function drawSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  stage: BrawlStageDef,
  camCx: number,
  camCy: number,
  w: number,
  h: number,
  time: number,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.55, stage.skyMid);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle parallax offsets anchored around stage center.
  const px = ((camCx - BRAWL_WIDTH * 0.5) / BRAWL_WIDTH) * w;
  const py = ((camCy - BRAWL_HEIGHT * 0.5) / BRAWL_HEIGHT) * h;

  ctx.save();
  if (stage.horizonKind === 'city') {
    // Distant atmosphere glow
    const glow = ctx.createRadialGradient(w * 0.5 - px * 0.08, h * 0.72, 10, w * 0.5 - px * 0.08, h * 0.72, Math.max(w, h) * 0.6);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    glow.addColorStop(0.5, 'rgba(129, 140, 248, 0.08)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Far skyline silhouettes
    ctx.fillStyle = 'rgba(7, 16, 36, 0.72)';
    const farCount = 18;
    for (let i = -1; i <= farCount; i++) {
      const bw = w / farCount + 8;
      const bx = i * (w / farCount) - ((px * 0.08) % (w / farCount));
      const bh = h * (0.18 + ((Math.abs(i * 37 + 11) % 7) * 0.048));
      ctx.fillRect(bx, h - bh, bw, bh);
    }

    // Mid skyscrapers with lit window strips
    const midCount = 11;
    for (let i = -1; i <= midCount; i++) {
      const seed = Math.abs(i * 53 + 7);
      const bw = w / midCount - 14;
      const bx = i * (w / midCount) - ((px * 0.16) % (w / midCount)) + 7;
      const bh = h * (0.13 + ((seed % 5) * 0.045));
      const by = h - bh + py * 0.04;
      ctx.fillStyle = 'rgba(10, 20, 44, 0.88)';
      ctx.fillRect(bx, by, bw, bh + 40);
      ctx.fillStyle = seed % 2 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(129, 140, 248, 0.32)';
      for (let wy = by + 12; wy < h - 10; wy += 16) {
        if ((Math.floor(wy + seed) % 3) !== 0) {
          ctx.fillRect(bx + 8, wy, bw - 16, 3);
        }
      }
      // Roof beacon
      if (seed % 3 === 0) {
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.2 + i));
        ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
        ctx.beginPath();
        ctx.arc(bx + bw * 0.5, by - 4, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (stage.horizonKind === 'orbital') {
    // Deep-space starfield
    for (let i = 0; i < 64; i++) {
      const sx = (((i * 197.3) % 1) * w - px * 0.04 + w * 2) % w;
      const sy = (((i * 83.7) % 1) * h * 0.85 - py * 0.03 + h * 2) % (h * 0.85);
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * (1.2 + (i % 5) * 0.4) + i));
      ctx.fillStyle = `rgba(248, 250, 252, ${twinkle * 0.7})`;
      const r = i % 7 === 0 ? 2 : 1.1;
      ctx.fillRect(sx, sy, r, r);
    }

    // Giant ringed planet limb
    const planetX = w * 0.52 - px * 0.07;
    const planetY = h * 0.92 - py * 0.05;
    const pr = Math.min(w, h) * 0.58;
    const pGrad = ctx.createRadialGradient(planetX - pr * 0.25, planetY - pr * 0.3, pr * 0.1, planetX, planetY, pr);
    pGrad.addColorStop(0, '#4c1d95');
    pGrad.addColorStop(0.55, '#2e1065');
    pGrad.addColorStop(1, '#0d0418');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(planetX, planetY, pr, 0, Math.PI * 2);
    ctx.fill();

    // Rim halo
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(planetX, planetY, pr, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Tilted orbital ring
    ctx.save();
    ctx.translate(planetX, planetY - pr * 0.32);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.35, pr * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.18, pr * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (stage.horizonKind === 'canyon_spires') {
    // Pale teal atmospheric mist
    const mist = ctx.createLinearGradient(0, h * 0.4, 0, h);
    mist.addColorStop(0, 'transparent');
    mist.addColorStop(1, 'rgba(45, 212, 191, 0.18)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.4, w, h * 0.6);

    // Jagged floating cliff spires
    const drawSpireRow = (count: number, parallax: number, fill: string, heightScale: number) => {
      ctx.fillStyle = fill;
      for (let i = -1; i <= count; i++) {
        const seed = Math.abs(i * 41 + 19);
        const cx = i * (w / count) - ((px * parallax) % (w / count));
        const sw = w / count * (0.55 + (seed % 3) * 0.15);
        const sh = h * heightScale * (0.65 + (seed % 5) * 0.12);
        const sy = h - sh + Math.sin(time * 0.45 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(cx, sy);
        ctx.lineTo(cx + sw * 0.55, sy + sh * 0.35);
        ctx.lineTo(cx + sw * 0.42, h + 30);
        ctx.lineTo(cx - sw * 0.42, h + 30);
        ctx.lineTo(cx - sw * 0.55, sy + sh * 0.4);
        ctx.closePath();
        ctx.fill();
      }
    };
    drawSpireRow(10, 0.08, 'rgba(6, 48, 50, 0.65)', 0.46);
    drawSpireRow(7, 0.15, 'rgba(5, 34, 38, 0.85)', 0.33);
  } else {
    // Foundry — volcanic magma glow & industrial gantries
    const magma = ctx.createLinearGradient(0, h * 0.55, 0, h);
    magma.addColorStop(0, 'transparent');
    magma.addColorStop(0.65, 'rgba(249, 115, 22, 0.2)');
    magma.addColorStop(1, 'rgba(234, 88, 12, 0.42)');
    ctx.fillStyle = magma;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    // Smokestacks & gantry crossbeams
    ctx.fillStyle = 'rgba(24, 10, 8, 0.82)';
    for (let i = -1; i <= 6; i++) {
      const bx = i * (w / 6) - ((px * 0.12) % (w / 6));
      const bw = 44 + (Math.abs(i * 17) % 30);
      const bh = h * (0.34 + (Math.abs(i * 29) % 4) * 0.07);
      ctx.fillRect(bx, h - bh, bw, bh + 30);
      // Warm rim slit
      ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
      ctx.fillRect(bx + 8, h - bh + 18, bw - 16, 4);
      ctx.fillStyle = 'rgba(24, 10, 8, 0.82)';
    }
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.15)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.lineTo(w, h * 0.68);
    ctx.stroke();
  }

  // Drifting ambient motes / embers
  for (let i = 0; i < 24; i++) {
    const speed = 14 + (i % 5) * 6;
    const mx = (((i * 131.7 + time * (stage.horizonKind === 'foundry' ? 12 : 6)) % w) + w) % w;
    const my = (((i * 97.3 - time * speed) % h) + h) % h;
    const alpha = 0.18 + 0.22 * Math.sin(time * 2.5 + i);
    ctx.fillStyle = stage.horizonKind === 'foundry' ? `rgba(251, 191, 36, ${alpha})` : stage.accentHex;
    ctx.globalAlpha = stage.horizonKind === 'foundry' ? 1 : alpha;
    ctx.beginPath();
    ctx.arc(mx, my, stage.horizonKind === 'foundry' ? 2.2 : 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawDecorProp(ctx: CanvasRenderingContext2D, d: BrawlDecorProp, stage: BrawlStageDef, time: number): void {
  const tint = d.tint ?? stage.accentHex;
  ctx.save();
  if (d.kind === 'ring_gate') {
    const r = d.w * 0.5;
    ctx.translate(d.x, d.y);
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = tint;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(time * 0.22);
    ctx.setLineDash([28, 22]);
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.rotate(-time * 0.35);
    ctx.strokeStyle = stage.secondaryHex;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (d.kind === 'reactor') {
    const pulse = 0.72 + 0.28 * Math.sin(time * 5.2 + d.x * 0.01);
    const grad = ctx.createLinearGradient(0, d.y, 0, d.y + d.h * 2.1);
    grad.addColorStop(0, tint);
    grad.addColorStop(0.35, `${tint}66`);
    grad.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.62 * pulse;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(d.x - d.w * 0.42, d.y);
    ctx.lineTo(d.x + d.w * 0.42, d.y);
    ctx.lineTo(d.x + d.w * 0.22, d.y + d.h * 2.0 * pulse);
    ctx.lineTo(d.x - d.w * 0.22, d.y + d.h * 2.0 * pulse);
    ctx.closePath();
    ctx.fill();

    // Nozzle collar
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2;
    ctx.fillRect(d.x - d.w * 0.48, d.y - 4, d.w * 0.96, 16);
    ctx.strokeRect(d.x - d.w * 0.48, d.y - 4, d.w * 0.96, 16);
  } else if (d.kind === 'pylon' || d.kind === 'cable_post' || d.kind === 'spire_statue') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    if (d.kind === 'spire_statue') {
      ctx.beginPath();
      ctx.moveTo(d.x + d.w * 0.5, d.y);
      ctx.lineTo(d.x + d.w, d.y + d.h * 0.35);
      ctx.lineTo(d.x + d.w * 0.85, d.y + d.h);
      ctx.lineTo(d.x + d.w * 0.15, d.y + d.h);
      ctx.lineTo(d.x, d.y + d.h * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(d.x, d.y, d.w, d.h);
      ctx.strokeRect(d.x, d.y, d.w, d.h);
    }
    // Glowing vertical strip
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.65 + 0.3 * Math.sin(time * 3 + d.x);
    ctx.fillRect(d.x + d.w * 0.4, d.y + 12, d.w * 0.2, d.h - 24);
    // Cap emitter
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(d.x + d.w * 0.5, d.y, d.kind === 'cable_post' ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'beacon') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(d.x + d.w * 0.32, d.y + 22, d.w * 0.36, d.h - 22);
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.beginPath();
    ctx.arc(d.x + d.w * 0.5, d.y + 16, 12 + pulse * 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(d.x + d.w * 0.5, d.y + 16, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'banner') {
    // Hanging pennant under main deck with gentle wind sway
    const sway = Math.sin(time * 2.6 + d.x * 0.02) * 8;
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y + 18);
    ctx.lineTo(d.x + d.w, d.y + 18);
    ctx.lineTo(d.x + d.w + sway, d.y + d.h - 14);
    ctx.lineTo(d.x + d.w * 0.5 + sway * 1.15, d.y + d.h);
    ctx.lineTo(d.x + sway, d.y + d.h - 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tint;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDestructible(ctx: CanvasRenderingContext2D, prop: BrawlDestructible, stage: BrawlStageDef, time: number): void {
  if (prop.broken) return;
  const dmgRatio = 1 - Math.max(0, prop.hp / Math.max(1, prop.maxHp));
  const shakeX = prop.shakeTimer > 0 ? Math.sin(time * 90) * 5 * (prop.shakeTimer / 0.22) : 0;
  const flash = prop.flashTimer > 0;

  ctx.save();
  ctx.translate(prop.x + prop.w * 0.5 + shakeX, prop.y + prop.h * 0.5);
  const hw = prop.w * 0.5;
  const hh = prop.h * 0.5;

  if (prop.kind === 'crate') {
    ctx.fillStyle = flash ? '#f8fafc' : '#1e293b';
    ctx.strokeStyle = flash ? '#ffffff' : stage.accentHex;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-hw, -hh, prop.w, prop.h);
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);

    // Armored X brace + core light
    ctx.strokeStyle = flash ? '#e2e8f0' : 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw + 6, -hh + 6);
    ctx.lineTo(hw - 6, hh - 6);
    ctx.moveTo(hw - 6, -hh + 6);
    ctx.lineTo(-hw + 6, hh - 6);
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 4 + prop.id);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.globalAlpha = 1;
  } else if (prop.kind === 'barrel') {
    const pulse = 0.6 + 0.4 * Math.sin(time * 6.5 + prop.id);
    ctx.fillStyle = flash ? '#ffffff' : '#450a0a';
    ctx.strokeStyle = flash ? '#fef08a' : '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, prop.w, prop.h, 8);
    ctx.fill();
    ctx.stroke();

    // Hazard stripe bands
    ctx.fillStyle = `rgba(251, 146, 60, ${0.7 + pulse * 0.3})`;
    ctx.fillRect(-hw + 3, -hh + 12, prop.w - 6, 8);
    ctx.fillRect(-hw + 3, hh - 20, prop.w - 6, 8);

    // Warning diamond
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
  } else if (prop.kind === 'pillar') {
    const grad = ctx.createLinearGradient(-hw, 0, hw, 0);
    grad.addColorStop(0, flash ? '#ffffff' : '#0f172a');
    grad.addColorStop(0.5, flash ? '#ffffff' : '#334155');
    grad.addColorStop(1, flash ? '#e2e8f0' : '#0f172a');
    ctx.fillStyle = grad;
    ctx.strokeStyle = stage.accentHex;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-hw, -hh, prop.w, prop.h);
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);

    // Capital & base bevels
    ctx.fillStyle = '#475569';
    ctx.fillRect(-hw - 4, -hh, prop.w + 8, 12);
    ctx.fillRect(-hw - 4, hh - 12, prop.w + 8, 12);

    // Glowing flute seam
    ctx.fillStyle = stage.accentHex;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(-3, -hh + 16, 6, prop.h - 32);
    ctx.globalAlpha = 1;
  } else {
    // Levitating crystal node
    const bob = Math.sin(time * 3.8 + prop.id) * 4;
    ctx.translate(0, bob);
    ctx.fillStyle = flash ? '#ffffff' : '#a855f7';
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 2.2;
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(hw, -hh * 0.1);
    ctx.lineTo(0, hh);
    ctx.lineTo(-hw, -hh * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -hh + 4);
    ctx.lineTo(hw * 0.45, -hh * 0.1);
    ctx.lineTo(0, hh * 0.4);
    ctx.closePath();
    ctx.fill();
  }

  // Progressive fracture crack overlay
  if (dmgRatio > 0.18) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.65, -hh * 0.55);
    ctx.lineTo(-hw * 0.1, -hh * 0.05);
    ctx.lineTo(hw * 0.35, hh * 0.2);
    if (dmgRatio > 0.5) {
      ctx.moveTo(hw * 0.55, -hh * 0.5);
      ctx.lineTo(0, 0);
      ctx.lineTo(-hw * 0.45, hh * 0.55);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, pk: BrawlPickup): void {
  const bob = Math.sin(pk.bobPhase) * 6;
  const isHeal = pk.kind === 'heal';
  const color = isHeal ? '#34d399' : '#facc15';
  const fade = pk.life < 2.5 ? 0.35 + 0.65 * Math.abs(Math.sin(pk.life * 10)) : 1;

  ctx.save();
  ctx.translate(pk.x, pk.y + bob);
  ctx.globalAlpha = fade;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isHeal ? 'rgba(16, 185, 129, 0.28)' : 'rgba(250, 204, 21, 0.3)';
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  if (isHeal) {
    ctx.fillRect(-2.5, -8, 5, 16);
    ctx.fillRect(-8, -2.5, 16, 5);
  } else {
    // Lightning bolt glyph
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.lineTo(-6, 1);
    ctx.lineTo(0, 1);
    ctx.lineTo(-2, 9);
    ctx.lineTo(6, -1);
    ctx.lineTo(0, -1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawAfterimage(ctx: CanvasRenderingContext2D, ai: BrawlAfterimage): void {
  ctx.save();
  ctx.translate(ai.x, ai.y);
  ctx.globalAlpha = ai.alpha * 0.65;
  ctx.translate(0, -34);
  ctx.rotate(ai.angle);
  ctx.scale(ai.facing * ai.scaleX, ai.scaleY);
  ctx.translate(0, 34);
  ctx.strokeStyle = ai.color;
  ctx.fillStyle = ai.color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(0, -48);
  ctx.moveTo(0, -24);
  ctx.lineTo(-10, -2);
  ctx.moveTo(0, -24);
  ctx.lineTo(10, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -58, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBossSilhouetteAccents(
  ctx: CanvasRenderingContext2D,
  boss: PlayableBossSpec,
  headY: number,
  shoulderY: number,
  time: number,
): void {
  const glowHex = numToHex(boss.glowColor);
  ctx.save();
  ctx.strokeStyle = boss.accentHex;
  ctx.fillStyle = glowHex;
  ctx.lineWidth = 2.8;

  if (boss.specialStyle === 'abyss_hellfire' || boss.specialStyle === 'greatsword_quake') {
    // Sweeping demon horns + armored pauldrons
    ctx.beginPath();
    ctx.moveTo(-6, headY - 8);
    ctx.quadraticCurveTo(-18, headY - 22, -10, headY - 28);
    ctx.moveTo(6, headY - 8);
    ctx.quadraticCurveTo(18, headY - 22, 10, headY - 28);
    ctx.stroke();
    // Heavy shoulder pauldrons
    ctx.beginPath();
    ctx.moveTo(-16, shoulderY + 2);
    ctx.lineTo(-6, shoulderY - 9);
    ctx.lineTo(6, shoulderY - 9);
    ctx.lineTo(16, shoulderY + 2);
    ctx.stroke();
  } else if (boss.specialStyle === 'laser_sweep' || boss.specialStyle === 'sonic_nova') {
    // Sovereign crown crest + floating back ring
    ctx.beginPath();
    ctx.moveTo(-11, headY - 9);
    ctx.lineTo(-7, headY - 21);
    ctx.lineTo(0, headY - 14);
    ctx.lineTo(7, headY - 23);
    ctx.lineTo(11, headY - 9);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(-4, shoulderY + 2);
    ctx.rotate(time * 1.9);
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (boss.specialStyle === 'tidal_wave' || boss.specialStyle === 'blitz_slash') {
    // Finned crest + energy wings
    const wingWave = Math.sin(time * 7) * 5;
    ctx.beginPath();
    ctx.moveTo(-4, shoulderY + 2);
    ctx.lineTo(-28, shoulderY - 14 + wingWave);
    ctx.lineTo(-18, shoulderY + 12 + wingWave * 0.5);
    ctx.closePath();
    ctx.globalAlpha = 0.48;
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.stroke();
  } else {
    // Heist / goober orbiting halo pods
    for (let i = 0; i < 3; i++) {
      const a = time * 3.4 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 18, headY - 8 + Math.sin(a) * 6, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBrawlFighter(
  ctx: CanvasRenderingContext2D,
  f: BrawlFighter,
  time: number,
  bossSpec: PlayableBossSpec | null,
): void {
  if (f.eliminated) return;

  // Fading afterimage ghosts first
  for (const ai of f.afterimages) drawAfterimage(ctx, ai);

  const primaryHex = bossSpec ? bossSpec.accentHex : f.hex;
  const bodyHex = bossSpec ? numToHex(bossSpec.primaryColor) : '#f8fafc';
  const glowHex = bossSpec ? numToHex(bossSpec.glowColor) : f.hex;
  const blink = f.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;

  ctx.save();
  ctx.translate(f.x, f.y);

  // Subtle grounded contact shadow
  if (f.grounded) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Angel drop-in respawn platform
  if (f.respawnPlatformTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.shadowColor = primaryHex;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-30, 2);
    ctx.lineTo(30, 2);
    ctx.lineTo(18, 13);
    ctx.lineTo(-18, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Overcharge golden aura rings
  if (f.overchargeTimer > 0) {
    ctx.save();
    const p = 0.55 + 0.45 * Math.sin(time * 11);
    ctx.strokeStyle = '#facc15';
    ctx.globalAlpha = 0.45 + p * 0.35;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -34, 28 + p * 6, 40 + p * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Fast-fall speed lines
  if (f.animState === 'fast_fall') {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 15, -72);
      ctx.lineTo(i * 15, -18 - ((time * 180 + i * 23) % 24));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Overhead player badge (+ boss crown icon if boss skin equipped)
  ctx.save();
  ctx.translate(0, bossSpec ? -102 : -92);
  ctx.fillStyle = primaryHex;
  ctx.font = '800 13px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.lineWidth = 4;
  const badgeText = bossSpec ? `★ ${f.label}` : f.label;
  ctx.strokeText(badgeText, 0, -6);
  ctx.fillText(badgeText, 0, -6);
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(6, -2);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hexagonal faceted shield bubble
  if (f.shielding && f.shieldHp > 0) {
    const r = 22 + (f.shieldHp / 100) * 28;
    ctx.save();
    ctx.translate(0, -34);
    ctx.globalAlpha = 0.22 + (f.shieldHp / 100) * 0.22;
    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + time * 0.4;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = f.shieldHp < 35 ? '#fb7185' : primaryHex;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  // Main articulated body transform
  ctx.save();
  const baseScale = bossSpec
    ? Math.min(1.22, Math.max(1.06, bossSpec.scale * 0.88))
    : f.archetype === 'vanguard'
      ? 1.12
      : f.archetype === 'cipher'
        ? 0.96
        : 1.02;

  ctx.translate(0, -34);
  if (f.hitstunTimer > 0) ctx.rotate(f.tumbleAngle);
  else if (Math.abs(f.spinAngle) > 0.05) ctx.rotate(f.spinAngle);
  else ctx.rotate(f.leanAngle * f.facing);
  ctx.scale(f.facing * baseScale * f.squashX, baseScale * f.squashY);
  ctx.translate(0, 34);

  if (blink) ctx.globalAlpha = 0.48;
  if (f.dodgeTimer > 0) ctx.globalAlpha = 0.35;

  const isRunning = f.animState === 'run';
  const crouchDrop =
    f.animState === 'land' || f.animState === 'jumpsquat' || f.animState === 'shield' ? 8 : f.animState === 'dizzy' ? 5 : 0;
  const idleBob = f.animState === 'idle' ? Math.sin(f.animTime * 4.2) * 2.2 : 0;
  const runT = f.animTime * 15;
  const legPhase = isRunning ? Math.sin(runT) : 0;
  const hipY = -24 + idleBob + crouchDrop;
  const shoulderY = -48 + idleBob + crouchDrop * 0.9;
  const headY = -60 + idleBob + crouchDrop * 0.85;
  const torsoTopX = isRunning ? 6 : f.animState === 'victory' ? -1 : 0;

  const strokeColor = f.flashTimer > 0 ? '#ffffff' : primaryHex;
  const headFill = f.flashTimer > 0 ? '#ffffff' : bodyHex;
  const lineW = bossSpec || f.archetype === 'vanguard' ? 6.8 : f.archetype === 'cipher' ? 4.8 : 5.6;

  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = headFill;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const isPaperBoss = bossSpec?.modeCategory === 'south_park';
  ctx.shadowColor = glowHex;
  ctx.shadowBlur = isPaperBoss
    ? 0
    : f.flashTimer > 0
      ? 24
      : f.overchargeTimer > 0
        ? 20
        : f.percent >= 120
          ? 18
          : 11;

  const useBespokeSprite = Boolean(bossSpec && hasBespokeBossSprite(bossSpec.id));
  if (useBespokeSprite && bossSpec) {
    ctx.save();
    ctx.shadowBlur = 0;
    drawBespokeBossSprite(ctx, {
      bossId: bossSpec.id,
      x: 0,
      y: 0,
      facing: 1,
      scale: 0.96,
      time,
      action:
        f.hitstunTimer > 0
          ? 'hitstun'
          : f.attack
            ? 'heavy'
            : isRunning
              ? 'run'
              : !f.grounded
                ? f.vy < 0
                  ? 'jump'
                  : 'fall'
                : 'idle',
      runPhase: runT,
      vy: f.vy,
      flashWhite: f.flashTimer > 0,
      isPaperCutout: isPaperBoss,
      glowColorHex: glowHex,
    });
    ctx.restore();
  }

  // Flowing scarf/cape for Cipher, Nova, or Boss Skins (vector fallback)
  if (!useBespokeSprite && (f.archetype === 'cipher' || f.archetype === 'nova' || bossSpec)) {
    ctx.save();
    ctx.strokeStyle = bossSpec ? glowHex : primaryHex;
    ctx.globalAlpha *= 0.85;
    ctx.lineWidth = bossSpec ? 6.5 : f.archetype === 'cipher' ? 4.5 : 5.2;
    const flap = Math.sin(f.animTime * (isRunning ? 16 : 9)) * (isRunning ? 11 : 6);
    ctx.beginPath();
    ctx.moveTo(torsoTopX - 2, shoulderY + 2);
    ctx.quadraticCurveTo(-22, shoulderY + 6 + flap, -40, shoulderY + 22 - flap * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  // Boss silhouette horns / wings / crown halo behind head (vector fallback)
  if (!useBespokeSprite && bossSpec) drawBossSilhouetteAccents(ctx, bossSpec, headY, shoulderY, time);

  // Articulated Legs (hip -> knee -> foot)
  ctx.lineWidth = lineW;
  let lkX = -6;
  let lkY = -12 + crouchDrop * 0.5;
  let lfX = -10;
  let lfY = -2;
  let rkX = 8;
  let rkY = -12 + crouchDrop * 0.5;
  let rfX = 11;
  let rfY = -2;

  if (isRunning) {
    lkX = -legPhase * 12 + 2;
    lkY = -13 + Math.abs(legPhase) * -3;
    lfX = -legPhase * 19;
    lfY = -2 - Math.max(0, -legPhase) * 6;
    rkX = legPhase * 12 + 2;
    rkY = -13 + Math.abs(legPhase) * -3;
    rfX = legPhase * 19;
    rfY = -2 - Math.max(0, legPhase) * 6;
  } else if (!f.grounded && !f.attack) {
    lkX = -9;
    lkY = -16;
    lfX = -15;
    lfY = -7;
    rkX = 12;
    rkY = -14;
    rfX = 8;
    rfY = -3;
  }
  if (!useBespokeSprite) {
    drawLimb(ctx, 0, hipY, lkX, lkY, lfX, lfY);
    drawLimb(ctx, 0, hipY, rkX, rkY, rfX, rfY);

    // Torso
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(torsoTopX, shoulderY);
    ctx.stroke();
  }

  // Articulated Arms & Attack Choreography
  let bElbowX = torsoTopX - 10;
  let bElbowY = shoulderY + 12;
  let bHandX = torsoTopX - 14;
  let bHandY = shoulderY + 21;

  let fElbowX = torsoTopX + 11;
  let fElbowY = shoulderY + 10;
  let fHandX = torsoTopX + 18;
  let fHandY = shoulderY + 4;

  let attackChargeGlint = false;
  let activeSmear: { kind: string; progress: number; isSpike: boolean } | null = null;

  if (f.animState === 'victory') {
    bHandX = torsoTopX - 14;
    bHandY = headY - 18;
    bElbowX = torsoTopX - 15;
    bElbowY = shoulderY - 8;
    fHandX = torsoTopX + 16;
    fHandY = headY - 22;
    fElbowX = torsoTopX + 16;
    fElbowY = shoulderY - 10;
  } else if (f.animState === 'shield') {
    fElbowX = 10;
    fElbowY = shoulderY + 9;
    fHandX = 12;
    fHandY = shoulderY + 1;
    bElbowX = 8;
    bElbowY = shoulderY + 12;
    bHandX = 12;
    bHandY = shoulderY + 5;
  } else if (isRunning) {
    bElbowX = torsoTopX - 8 + legPhase * 10;
    bElbowY = shoulderY + 10;
    bHandX = torsoTopX + legPhase * 16;
    bHandY = shoulderY + 16;
    fElbowX = torsoTopX + 6 - legPhase * 10;
    fElbowY = shoulderY + 10;
    fHandX = torsoTopX + 10 - legPhase * 16;
    fHandY = shoulderY + 16;
  } else if (f.attack) {
    const spec = BRAWL_ATTACKS[f.attack.kind];
    const inStartup = f.attack.timer < spec.startup;
    const inActive = f.attack.timer >= spec.startup && f.attack.timer <= spec.startup + spec.active;
    const progress = inActive
      ? (f.attack.timer - spec.startup) / Math.max(0.01, spec.active)
      : f.attack.timer / Math.max(0.01, spec.startup + spec.active + spec.recovery);

    if (f.attack.kind === 'smash_side') {
      if (inStartup) {
        attackChargeGlint = true;
        fElbowX = -14;
        fElbowY = shoulderY + 6;
        fHandX = -26;
        fHandY = shoulderY + 10;
      } else {
        fElbowX = 20;
        fElbowY = shoulderY + 6;
        fHandX = 44;
        fHandY = shoulderY + 8;
        if (inActive) activeSmear = { kind: 'smash_side', progress, isSpike: false };
      }
    } else if (f.attack.kind === 'jab') {
      fElbowX = 16;
      fElbowY = shoulderY + 8;
      fHandX = inActive ? 36 : 22;
      fHandY = shoulderY + 7;
      if (inActive) activeSmear = { kind: 'jab', progress, isSpike: false };
    } else if (f.attack.kind === 'smash_up' || f.attack.kind === 'special_up') {
      if (inStartup) {
        fElbowX = 12;
        fElbowY = shoulderY + 12;
        fHandX = 18;
        fHandY = shoulderY + 18;
      } else {
        fElbowX = 9;
        fElbowY = shoulderY - 12;
        fHandX = 12;
        fHandY = shoulderY - 34;
        if (inActive) activeSmear = { kind: f.attack.kind, progress, isSpike: false };
      }
    } else if (f.attack.kind === 'spike_down') {
      if (inStartup) {
        attackChargeGlint = true;
        fElbowX = 4;
        fElbowY = shoulderY - 16;
        fHandX = -6;
        fHandY = shoulderY - 28;
      } else {
        fElbowX = 14;
        fElbowY = shoulderY + 22;
        fHandX = 14;
        fHandY = 4;
        if (inActive) activeSmear = { kind: 'spike_down', progress, isSpike: true };
      }
    } else if (f.attack.kind === 'special_neutral') {
      attackChargeGlint = inStartup;
      fElbowX = 16;
      fElbowY = shoulderY + 7;
      fHandX = 30;
      fHandY = shoulderY + 6;
    }
  }

  if (!useBespokeSprite) {
    // Articulated arms (vector fallback)
    drawLimb(ctx, torsoTopX, shoulderY + 2, bElbowX, bElbowY, bHandX, bHandY);
    drawLimb(ctx, torsoTopX, shoulderY + 2, fElbowX, fElbowY, fHandX, fHandY);

    // Archetype / Boss weapon silhouette in leading hand
    ctx.save();
    ctx.shadowBlur = isPaperBoss ? 0 : 10;
    if (bossSpec?.specialStyle === 'greatsword_quake') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(fHandX, fHandY);
      ctx.lineTo(fHandX + 28, fHandY - 16);
      ctx.stroke();
    } else if (f.archetype === 'vanguard') {
      // Heavy kinetic hammer
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(fHandX, fHandY);
      ctx.lineTo(fHandX + 18, fHandY - 12);
      ctx.stroke();
      ctx.fillStyle = primaryHex;
      ctx.fillRect(fHandX + 13, fHandY - 21, 12, 16);
    } else if (f.archetype === 'striker' || bossSpec?.specialStyle === 'blitz_slash') {
      // Sleek energy blade
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fHandX, fHandY);
      ctx.lineTo(fHandX + 22, fHandY - 10);
      ctx.stroke();
    } else if (f.archetype === 'cipher') {
      // Dual kunai gleam
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fHandX, fHandY);
      ctx.lineTo(fHandX + 13, fHandY - 3);
      ctx.moveTo(bHandX, bHandY);
      ctx.lineTo(bHandX - 10, bHandY + 4);
      ctx.stroke();
    }
    ctx.restore();

    // Head
    const headR = bossSpec || f.archetype === 'vanguard' ? 11.5 : 10;
    ctx.beginPath();
    ctx.arc(torsoTopX, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();

    // Visor / Archetype emblem
    ctx.fillStyle = glowHex;
    if (f.archetype === 'vanguard' && !bossSpec) {
      ctx.fillRect(torsoTopX - 12, headY + 7, 24, 5.5);
    } else if (f.archetype === 'nova' && !bossSpec) {
      ctx.beginPath();
      ctx.ellipse(torsoTopX, headY - 14, 12, 3.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Orbiting prism node
      const ox = Math.cos(time * 4.5) * 16;
      const oy = Math.sin(time * 4.5) * 4;
      ctx.beginPath();
      ctx.arc(torsoTopX + ox, headY - 14 + oy, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(torsoTopX + 1, headY - 3, 9, 4);
    }
  }

  // Smash charge wind-up flash glint
  if (attackChargeGlint) {
    ctx.save();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.translate(fHandX, fHandY);
    ctx.rotate(time * 12);
    const gl = 12 + Math.sin(time * 40) * 4;
    ctx.beginPath();
    ctx.moveTo(-gl, 0);
    ctx.lineTo(gl, 0);
    ctx.moveTo(0, -gl);
    ctx.lineTo(0, gl);
    ctx.stroke();
    ctx.restore();
  }

  // Tapered anime/Smash attack smear crescent
  if (activeSmear) {
    ctx.save();
    const smearColor = activeSmear.isSpike ? '#fde047' : primaryHex;
    ctx.strokeStyle = smearColor;
    ctx.shadowColor = activeSmear.isSpike ? '#facc15' : glowHex;
    ctx.shadowBlur = 22;
    ctx.lineWidth = activeSmear.kind === 'jab' ? 7 : 13 * (1 - activeSmear.progress * 0.35);
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    if (activeSmear.kind === 'smash_up' || activeSmear.kind === 'special_up') {
      ctx.arc(6, -54, 48, -Math.PI * 0.96, -Math.PI * 0.04);
    } else if (activeSmear.kind === 'spike_down') {
      ctx.arc(6, -8, 44, Math.PI * 0.08, Math.PI * 0.92);
    } else if (activeSmear.kind === 'smash_side') {
      ctx.arc(20, -34, 58, -Math.PI * 0.5, Math.PI * 0.5);
    } else {
      ctx.arc(16, -34, 38, -Math.PI * 0.36, Math.PI * 0.36);
    }
    ctx.stroke();

    // Inner bright white core edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = activeSmear.kind === 'jab' ? 2.5 : 4.2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Dizzy stars when Shield Broken
  if (f.shieldBreakTimer > 0) {
    for (let i = 0; i < 3; i++) {
      const a = time * 5.2 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 20, -82 + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function renderBrawlScene(
  ctx: CanvasRenderingContext2D,
  state: BrawlState,
  w: number,
  h: number,
  calmShake: boolean,
  bossSkinMap: Map<string, PlayableBossSpec>,
): void {
  // 1. Sky + parallax horizon + drifting motes
  drawSkyAndParallax(ctx, state.stage, state.camera.cx, state.camera.cy, w, h, state.elapsed);

  // 2. Dynamic Smash Camera transform + smooth trauma² shake
  const baseScale = Math.min(w / BRAWL_WIDTH, h / BRAWL_HEIGHT);
  const scale = baseScale * state.camera.zoom;
  const traumaSq = state.camera.trauma * state.camera.trauma;
  const shakeGain = calmShake ? 0 : traumaSq * 22;
  const tShake = state.camera.shakeTime;
  const sx = (Math.sin(tShake * 47.3) * 0.6 + Math.sin(tShake * 83.1) * 0.4) * shakeGain;
  const sy = (Math.cos(tShake * 53.7) * 0.6 + Math.sin(tShake * 71.9) * 0.4) * shakeGain;

  ctx.save();
  ctx.translate(w * 0.5 - state.camera.cx * scale + sx, h * 0.5 - state.camera.cy * scale + sy);
  ctx.scale(scale, scale);

  // 3. Subtle spatial grid in virtual arena space
  ctx.strokeStyle = state.stage.gridColor;
  ctx.lineWidth = 1.2;
  for (let gx = 0; gx <= BRAWL_WIDTH; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, BRAWL_HEIGHT);
    ctx.stroke();
  }
  for (let gy = 0; gy <= BRAWL_HEIGHT; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(BRAWL_WIDTH, gy);
    ctx.stroke();
  }

  // Subtle blast-zone perimeter warning border
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.2)';
  ctx.setLineDash([16, 14]);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, BRAWL_WIDTH - 48, BRAWL_HEIGHT - 48);
  ctx.setLineDash([]);

  // 4. Background set decoration (ring gates, banners, pylons, reactors)
  for (const d of state.stage.decor) {
    if (d.kind === 'ring_gate' || d.kind === 'reactor') drawDecorProp(ctx, d, state.stage, state.elapsed);
  }

  // 5. Platforms with layered bevels & underside support trusses
  for (const p of state.stage.platforms) {
    ctx.save();
    if (p.solid) {
      // Underside hull silhouette
      ctx.fillStyle = 'rgba(7, 11, 22, 0.84)';
      ctx.beginPath();
      ctx.moveTo(p.x + 28, p.y + p.h);
      ctx.lineTo(p.x + p.w - 28, p.y + p.h);
      ctx.lineTo(p.x + p.w - 110, p.y + p.h + 230);
      ctx.lineTo(p.x + 110, p.y + p.h + 230);
      ctx.closePath();
      ctx.fill();

      // Diagonal truss lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 2;
      for (let tx = p.x + 110; tx < p.x + p.w - 110; tx += 120) {
        ctx.beginPath();
        ctx.moveTo(tx, p.y + p.h);
        ctx.lineTo(tx + 60, p.y + p.h + 95);
        ctx.lineTo(tx + 120, p.y + p.h);
        ctx.stroke();
      }

      // Main deck body
      const pg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      pg.addColorStop(0, '#1e293b');
      pg.addColorStop(0.55, '#0f172a');
      pg.addColorStop(1, '#050811');
      ctx.fillStyle = pg;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Trim accents along deck edge
      ctx.fillStyle = state.stage.accentHex;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(p.x + 20, p.y + p.h - 10, p.w - 40, 4);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = state.stage.accentHex;
      ctx.lineWidth = 4;
      ctx.shadowColor = state.stage.accentHex;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = state.stage.secondaryHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + p.h);
      ctx.lineTo(p.x + p.w, p.y + p.h);
      ctx.stroke();

      ctx.strokeStyle = state.stage.accentHex;
      ctx.lineWidth = 3.2;
      ctx.shadowColor = state.stage.accentHex;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Midground deck-mounted props (pylons, banners, beacons, statues)
  for (const d of state.stage.decor) {
    if (d.kind !== 'ring_gate' && d.kind !== 'reactor') drawDecorProp(ctx, d, state.stage, state.elapsed);
  }

  // 6. Destructible environment props
  for (const prop of state.destructibles) {
    drawDestructible(ctx, prop, state.stage, state.elapsed);
  }

  // 7. Pickups
  for (const pk of state.pickups) {
    drawPickup(ctx, pk);
  }

  // 8. Blast-zone ring-out plasma beams
  for (const b of state.blasts) {
    const t = b.life / b.maxLife;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.globalAlpha = t * 0.88;
    const bg = ctx.createLinearGradient(0, 0, 720, 0);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.28, b.color);
    bg.addColorStop(1, 'transparent');
    ctx.fillStyle = bg;
    const bw = 28 + t * 118;
    ctx.fillRect(0, -bw * 0.5, 720, bw);
    ctx.restore();
  }

  // 9. Fighters
  for (const f of state.fighters) {
    const bossSpec = f.bossSkinId ? (bossSkinMap.get(f.bossSkinId) ?? null) : null;
    drawBrawlFighter(ctx, f, state.elapsed, bossSpec);
  }

  // 10. Projectiles with trailing plasma cores
  for (const proj of state.projectiles) {
    ctx.save();
    const trailGrad = ctx.createLinearGradient(proj.x, proj.y, proj.x - Math.sign(proj.vx) * 58, proj.y);
    trailGrad.addColorStop(0, proj.hex);
    trailGrad.addColorStop(1, 'transparent');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = proj.radius * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(proj.x, proj.y);
    ctx.lineTo(proj.x - Math.sign(proj.vx) * 58, proj.y);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = proj.hex;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = proj.hex;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // 11. Particles & tumbling debris shards
  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.ring) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 5 * alpha;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shard) {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot ?? 0);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size);
      ctx.lineTo(pt.size * 0.75, pt.size * 0.2);
      ctx.lineTo(-pt.size * 0.5, pt.size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  // 12. Screen-space callout banners (never clipped by dynamic zoom)
  const topBanner = state.banners[state.banners.length - 1];
  if (topBanner) {
    const t = topBanner.life / topBanner.maxLife;
    ctx.save();
    ctx.translate(w * 0.5, h * 0.24);
    const pop = 1 + Math.max(0, (t - 0.72) * 1.15);
    ctx.scale(pop, pop);
    ctx.globalAlpha = Math.min(1, t * 2.1);
    ctx.textAlign = 'center';
    const fontSize = Math.max(42, Math.min(88, Math.floor(h * 0.12)));
    ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = Math.max(8, fontSize * 0.16);
    ctx.strokeText(topBanner.text, 0, 0);
    ctx.fillStyle = topBanner.color;
    ctx.shadowColor = topBanner.color;
    ctx.shadowBlur = 22;
    ctx.fillText(topBanner.text, 0, 0);
    if (topBanner.sub) {
      ctx.shadowBlur = 8;
      ctx.font = `800 ${Math.max(14, Math.floor(fontSize * 0.26))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(topBanner.sub, 0, fontSize * 0.38);
    }
    ctx.restore();
  }
}
