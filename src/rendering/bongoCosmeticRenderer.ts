import type {
  BongoCosmeticDef,
  BongoEffectShape,
} from '../game/bongoCosmeticsCatalog';

export interface BongoPetParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  secondaryColor: string;
  kind: BongoEffectShape;
  glyph?: string;
  rot: number;
  vrot: number;
  glow?: boolean;
}

export function drawBongoDesk(
  ctx: CanvasRenderingContext2D,
  def: BongoCosmeticDef,
  w: number,
  deskY: number,
  time: number,
  isPaper: boolean,
  reducedFlashing = false,
): void {
  const dw = w - 18;
  const dh = 32;
  const dx = 9;
  const tilt = 7; // subtle Bongo Cat perspective slant (higher left, lower right)
  const v = def.visual;
  const pattern = v.deskPattern ?? 'glass';
  const matte = isPaper || Boolean(v.matte);
  const animT = reducedFlashing ? 0 : time;

  const traceDeskPath = (inset = 0, extraY = 0) => {
    const lx = dx + inset;
    const rx = dx + dw - inset;
    const lyTop = deskY - tilt * 0.45 + inset * 0.5 + extraY;
    const ryTop = deskY + tilt * 0.55 + inset * 0.5 + extraY;
    const lyBot = lyTop + dh - inset;
    const ryBot = ryTop + dh - inset;
    const r = Math.max(3, (matte ? 5 : 8) - inset * 0.5);
    ctx.beginPath();
    ctx.moveTo(lx + r, lyTop);
    ctx.lineTo(rx - r, ryTop);
    ctx.quadraticCurveTo(rx, ryTop, rx, ryTop + r);
    ctx.lineTo(rx, ryBot - r);
    ctx.quadraticCurveTo(rx, ryBot, rx - r, ryBot);
    ctx.lineTo(lx + r, lyBot);
    ctx.quadraticCurveTo(lx, lyBot, lx, lyBot - r);
    ctx.lineTo(lx, lyTop + r);
    ctx.quadraticCurveTo(lx, lyTop, lx + r, lyTop);
    ctx.closePath();
  };

  ctx.save();

  // Thin crisp underside lip so the floating desk reads cleanly on any wallpaper
  ctx.fillStyle = matte ? '#1c1917' : 'rgba(2, 6, 23, 0.72)';
  traceDeskPath(0, matte ? 3.5 : 4);
  ctx.fill();

  const baseGrad = ctx.createLinearGradient(0, deskY - 4, 0, deskY + dh + 6);
  baseGrad.addColorStop(0, v.primaryHex);
  baseGrad.addColorStop(1, v.secondaryHex);

  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = matte ? '#1c1917' : v.edgeHex;
  ctx.lineWidth = matte ? 2.8 : v.glow ? 2.3 : 2.1;
  if (!matte && v.glow && !reducedFlashing) {
    ctx.shadowColor = v.edgeHex;
    ctx.shadowBlur = 7;
  }

  traceDeskPath(0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Clip interior patterns cleanly inside desk silhouette
  ctx.save();
  traceDeskPath(1.2, 0);
  ctx.clip();

  switch (pattern) {
    case 'paper': {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(dx + 4, deskY + 4, dw - 8, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(dx, deskY + dh - 7, dw, 7);
      break;
    }
    case 'wood': {
      ctx.strokeStyle = 'rgba(255,235,205,0.12)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const y = deskY + 6 + i * 7;
        ctx.beginPath();
        ctx.moveTo(dx, y);
        ctx.bezierCurveTo(dx + dw * 0.35, y + (i % 2 === 0 ? 2 : -2), dx + dw * 0.7, y - 1, dx + dw, y + 1);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.11)';
      ctx.fillRect(dx + 10, deskY + 3, dw - 20, 3);
      break;
    }
    case 'carbon': {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let x = dx; x < dx + dw; x += 10) {
        for (let y = deskY; y < deskY + dh; y += 10) {
          ctx.fillRect(x, y, 5, 5);
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(dx, deskY + 2, dw, 4);
      break;
    }
    case 'neon_grid': {
      ctx.strokeStyle = v.edgeHex;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.1;
      for (let i = 0; i <= 9; i++) {
        const gx = dx + (dw / 9) * i;
        ctx.beginPath();
        ctx.moveTo(gx, deskY);
        ctx.lineTo(gx + (gx - w / 2) * 0.32, deskY + dh);
        ctx.stroke();
      }
      const scroll = (animT * 22) % 16;
      for (let y = deskY + scroll; y < deskY + dh; y += 16) {
        ctx.beginPath();
        ctx.moveTo(dx, y);
        ctx.lineTo(dx + dw, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'obsidian': {
      ctx.fillStyle = v.edgeHex;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(dx + 14, deskY + 4, dw - 28, 2);
      ctx.fillRect(dx + 22, deskY + dh - 6, dw - 44, 1.5);
      ctx.globalAlpha = 0.14;
      const sweepX = dx + ((animT * 90) % (dw + 80)) - 40;
      ctx.fillStyle = v.edgeHex;
      ctx.beginPath();
      ctx.moveTo(sweepX, deskY);
      ctx.lineTo(sweepX + 26, deskY);
      ctx.lineTo(sweepX + 8, deskY + dh);
      ctx.lineTo(sweepX - 18, deskY + dh);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'marble': {
      ctx.strokeStyle = v.edgeHex;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const sx = dx + 22 + i * 68;
        ctx.beginPath();
        ctx.moveTo(sx, deskY);
        ctx.bezierCurveTo(sx + 18, deskY + 14, sx - 12, deskY + 30, sx + 24, deskY + dh);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'circuit': {
      ctx.strokeStyle = v.edgeHex;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const cx = dx + 20 + i * 44;
        ctx.beginPath();
        ctx.moveTo(cx, deskY + 6);
        ctx.lineTo(cx, deskY + 22);
        ctx.lineTo(cx + 16, deskY + 36);
        ctx.stroke();
        ctx.fillStyle = v.edgeHex;
        ctx.globalAlpha = 0.5 + 0.35 * Math.sin(animT * 3 + i);
        ctx.beginPath();
        ctx.arc(cx, deskY + 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'lava': {
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.72 + Math.sin(animT * 4) * 0.16;
      for (let i = 0; i < 5; i++) {
        const lx = dx + 18 + i * 54;
        ctx.beginPath();
        ctx.moveTo(lx, deskY + 3);
        ctx.lineTo(lx + 14, deskY + 18);
        ctx.lineTo(lx - 4, deskY + 31);
        ctx.lineTo(lx + 18, deskY + dh - 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'ice': {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 5; i++) {
        const ix = dx + 10 + i * 58;
        ctx.beginPath();
        ctx.moveTo(ix, deskY);
        ctx.lineTo(ix + 30, deskY);
        ctx.lineTo(ix + 6, deskY + dh);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(dx + 8, deskY + 3, dw - 16, 2.5);
      break;
    }
    case 'brick': {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 3; row++) {
        const y = deskY + row * 15;
        const offset = row % 2 === 0 ? 0 : 16;
        ctx.beginPath();
        ctx.moveTo(dx, y);
        ctx.lineTo(dx + dw, y);
        ctx.stroke();
        for (let x = dx + offset; x < dx + dw; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 15);
          ctx.stroke();
        }
      }
      break;
    }
    case 'sakura': {
      ctx.fillStyle = '#fbcfe8';
      for (let i = 0; i < 10; i++) {
        const px = dx + ((i * 31 + animT * 14) % dw);
        const py = deskY + 8 + ((i * 19 + Math.sin(animT * 2 + i) * 6) % (dh - 14));
        ctx.beginPath();
        ctx.ellipse(px, py, 3.8, 2.1, i * 0.7 + animT * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'starfield': {
      for (let i = 0; i < 20; i++) {
        const sx = dx + ((i * 47 + 13) % (dw - 12)) + 6;
        const sy = deskY + ((i * 23 + 7) % (dh - 10)) + 5;
        const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(animT * 2.2 + i * 1.4));
        ctx.fillStyle = `rgba(255,255,255,${twinkle.toFixed(2)})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 2.5 : 1.5, i % 4 === 0 ? 2.5 : 1.5);
      }
      break;
    }
    case 'matrix': {
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = v.edgeHex;
      for (let col = 0; col < 15; col++) {
        const mx = dx + 10 + col * 18;
        const my = deskY + 10 + ((animT * (26 + (col % 4) * 9) + col * 13) % dh);
        ctx.globalAlpha = 0.45;
        ctx.fillText((col + Math.floor(animT * 4)) % 2 === 0 ? '1' : '0', mx, my);
        ctx.globalAlpha = 0.22;
        ctx.fillText(col % 3 === 0 ? 'A' : '0', mx, ((my - deskY + dh - 12) % dh) + deskY);
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'gold_leaf': {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
      for (let i = 0; i < 12; i++) {
        const gx = dx + (i * 25) % dw;
        ctx.fillRect(gx, deskY + (i % 3) * 14, 14, 9);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(dx + 12, deskY + 3, dw - 24, 3);
      break;
    }
    case 'checker': {
      const cell = 15;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < Math.ceil(dw / cell); col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? v.primaryHex : v.secondaryHex;
          ctx.fillRect(dx + col * cell, deskY + row * cell, cell, cell);
        }
      }
      break;
    }
    case 'stripe': {
      ctx.fillStyle = v.secondaryHex;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(dx + dw * 0.24, deskY, 12, dh);
      ctx.fillRect(dx + dw * 0.24 + 18, deskY, 6, dh);
      ctx.globalAlpha = 1;
      break;
    }
    case 'hazard': {
      ctx.fillStyle = v.secondaryHex;
      for (let x = dx - 30; x < dx + dw + 30; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, deskY);
        ctx.lineTo(x + 12, deskY);
        ctx.lineTo(x - 10, deskY + dh);
        ctx.lineTo(x - 22, deskY + dh);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'honeycomb': {
      ctx.strokeStyle = v.edgeHex;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.1;
      for (let x = dx + 10; x < dx + dw; x += 22) {
        for (let y = deskY + 10; y < deskY + dh; y += 18) {
          const ox = Math.floor((y - deskY) / 18) % 2 === 0 ? 0 : 11;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k;
            const hx = x + ox + Math.cos(ang) * 8;
            const hy = y + Math.sin(ang) * 8;
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'waves': {
      ctx.strokeStyle = v.edgeHex;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.6;
      for (let row = 0; row < 3; row++) {
        ctx.beginPath();
        for (let x = dx; x <= dx + dw; x += 8) {
          const wy = deskY + 12 + row * 12 + Math.sin(x * 0.06 + animT * 2.5 + row) * 3.5;
          if (x === dx) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'velvet': {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(dx + 8, deskY + 5, dw - 16, 4);
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(dx + 8, deskY + 8, dw - 16, dh - 16);
      ctx.setLineDash([]);
      break;
    }
    case 'pixel': {
      for (let x = dx + 6; x < dx + dw - 6; x += 12) {
        for (let y = deskY + 6; y < deskY + dh - 6; y += 12) {
          ctx.fillStyle = (x + y) % 24 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
          ctx.fillRect(x, y, 8, 8);
        }
      }
      break;
    }
    case 'plasma': {
      const grad = ctx.createLinearGradient(dx + Math.sin(animT) * 40, deskY, dx + dw, deskY + dh);
      grad.addColorStop(0, v.primaryHex);
      grad.addColorStop(0.5, v.edgeHex);
      grad.addColorStop(1, v.secondaryHex);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(dx, deskY, dw, dh);
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx + 14, deskY + 4, dw - 28, 3);
      ctx.globalAlpha = 1;
      break;
    }
    case 'blueprint': {
      ctx.strokeStyle = 'rgba(191,219,254,0.28)';
      ctx.lineWidth = 1;
      for (let x = dx + 14; x < dx + dw; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, deskY);
        ctx.lineTo(x, deskY + dh);
        ctx.stroke();
      }
      for (let y = deskY + 12; y < deskY + dh; y += 12) {
        ctx.beginPath();
        ctx.moveTo(dx, y);
        ctx.lineTo(dx + dw, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.strokeRect(dx + 20, deskY + 10, 44, 24);
      break;
    }
    case 'glass':
    default: {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(dx + 10, deskY + 3, dw - 20, 3);
      break;
    }
  }

  ctx.restore();
  ctx.restore();
}

export function drawBongoProp(
  ctx: CanvasRenderingContext2D,
  def: BongoCosmeticDef,
  cx: number,
  deskY: number,
  leftSlap: number,
  rightSlap: number,
  time: number,
  isPaper: boolean,
  reducedFlashing = false,
): void {
  const v = def.visual;
  const shape = v.propShape ?? 'bongos';
  const matte = isPaper || Boolean(v.matte);
  const animT = reducedFlashing ? 0 : time;
  const baseY = deskY + 8;

  ctx.save();
  if (!matte && v.glow && !reducedFlashing) {
    ctx.shadowColor = v.edgeHex;
    ctx.shadowBlur = 8;
  }

  switch (shape) {
    case 'bongos': {
      const drawDrum = (x: number, rX: number, rY: number, slap: number) => {
        const sy = baseY + slap * 5;
        ctx.fillStyle = v.primaryHex;
        ctx.strokeStyle = matte ? '#1c1917' : v.edgeHex;
        ctx.lineWidth = matte ? 2.4 : 2;
        ctx.beginPath();
        ctx.roundRect(x - rX + 2, sy - 6, (rX - 2) * 2, 24 - slap * 2, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = slap > 0.25 ? '#ffffff' : v.secondaryHex;
        ctx.beginPath();
        ctx.ellipse(x, sy - 6, rX, rY - slap * 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawDrum(cx - 34, 24, 9, leftSlap);
      drawDrum(cx + 34, 21, 8, rightSlap);
      ctx.fillStyle = v.edgeHex;
      ctx.fillRect(cx - 12, baseY + 2, 24, 6);
      break;
    }
    case 'keyboard': {
      const kw = 114;
      const kh = 24;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - kw / 2, baseY - 4, kw, kh, 5);
      ctx.fill();
      ctx.stroke();
      const cols = 10;
      const keyW = (kw - 12) / cols;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < cols; c++) {
          const dip = c < cols / 2 ? leftSlap * 2.4 : rightSlap * 2.4;
          ctx.fillStyle =
            v.animated && !reducedFlashing && !matte
              ? `hsl(${(animT * 85 + c * 32 + r * 40) % 360}, 84%, ${dip > 0.5 ? 74 : 55}%)`
              : dip > 0.5
                ? '#ffffff'
                : c % 2 === 0
                  ? v.secondaryHex
                  : v.edgeHex;
          ctx.fillRect(cx - kw / 2 + 6 + c * keyW, baseY + r * 9 + dip, keyW - 2, 6.5 - dip * 0.4);
        }
      }
      break;
    }
    case 'arcade_stick': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 58, baseY - 6, 116, 26, 6);
      ctx.fill();
      ctx.stroke();
      const tilt = (leftSlap - rightSlap) * 8;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - 32, baseY + 5);
      ctx.lineTo(cx - 32 + tilt, baseY - 19);
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(cx - 32 + tilt, baseY - 21, 7, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        ctx.fillStyle = i % 2 === 0 ? v.edgeHex : v.secondaryHex;
        ctx.beginPath();
        ctx.arc(cx + 12 + col * 16, baseY + 3 + row * 10 + rightSlap * 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'turntable': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 60, baseY - 5, 120, 26, 6);
      ctx.fill();
      ctx.stroke();
      const drawDisc = (x: number, slap: number) => {
        ctx.save();
        ctx.translate(x, baseY + 8);
        ctx.rotate(animT * 2.2 + slap * 1.4);
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 5.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = slap > 0.2 ? '#ffffff' : v.secondaryHex;
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawDisc(cx - 32, leftSlap);
      drawDisc(cx + 32, rightSlap);
      break;
    }
    case 'drum_kit': {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 52, baseY + 18);
      ctx.lineTo(cx + 52, baseY - 12 + rightSlap * 4);
      ctx.stroke();
      ctx.fillStyle = rightSlap > 0.2 ? '#fef08a' : v.edgeHex;
      ctx.beginPath();
      ctx.ellipse(cx + 52, baseY - 12 + rightSlap * 4, 18, 4.5, rightSlap * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - 48, baseY - 2 + leftSlap * 3, 42, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(cx - 2, baseY - 5 + rightSlap * 3, 38, 21, 5);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'orb': {
      const pulse = (leftSlap + rightSlap) * 4 + Math.sin(animT * 4) * 1.5;
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(cx - 22, baseY + 8, 44, 12, 4);
      ctx.fill();
      const rg = ctx.createRadialGradient(cx - 6, baseY - 8, 3, cx, baseY - 4, 20 + pulse);
      rg.addColorStop(0, v.secondaryHex);
      rg.addColorStop(0.55, v.primaryHex);
      rg.addColorStop(1, v.edgeHex);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, baseY - 4, 17 + pulse * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;
    }
    case 'piano': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 58, baseY - 6, 116, 26, 4);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const dip = i < 6 ? leftSlap * 2.5 : rightSlap * 2.5;
        ctx.fillStyle = dip > 0.5 ? '#fde047' : v.secondaryHex;
        ctx.fillRect(cx - 54 + i * 9, baseY - 2 + dip, 8, 18 - dip);
      }
      ctx.fillStyle = '#09090b';
      for (const idx of [0, 1, 3, 4, 5, 7, 8, 10]) {
        ctx.fillRect(cx - 48 + idx * 9, baseY - 2, 5, 11);
      }
      break;
    }
    case 'synth': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 60, baseY - 8, 120, 28, 5);
      ctx.fill();
      ctx.stroke();
      // Knobs + LED meter
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = v.secondaryHex;
        ctx.beginPath();
        ctx.arc(cx - 44 + k * 15, baseY - 1, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let m = 0; m < 6; m++) {
        const lit = m <= 2 + Math.round((leftSlap + rightSlap) * 2.5 + Math.sin(animT * 6));
        ctx.fillStyle = lit ? v.edgeHex : 'rgba(255,255,255,0.12)';
        ctx.fillRect(cx + 18 + m * 6, baseY - 3, 4, 6);
      }
      for (let i = 0; i < 10; i++) {
        const dip = i < 5 ? leftSlap * 2 : rightSlap * 2;
        ctx.fillStyle = dip > 0.4 ? '#ffffff' : '#f8fafc';
        ctx.fillRect(cx - 52 + i * 10.4, baseY + 7 + dip, 8.5, 9 - dip * 0.4);
      }
      break;
    }
    case 'controller': {
      const sy = baseY + (leftSlap + rightSlap) * 2;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 46, sy - 4, 92, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.edgeHex;
      ctx.fillRect(cx - 30, sy + 5 + leftSlap * 2, 16, 5);
      ctx.fillRect(cx - 24, sy - 1 + leftSlap * 2, 5, 16);
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(cx + 22, sy + 6 + rightSlap * 2, 4.5, 0, Math.PI * 2);
      ctx.arc(cx + 33, sy + 2 + rightSlap * 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'handheld': {
      const sy = baseY + (leftSlap + rightSlap) * 1.5;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 42, sy - 6, 84, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 18, sy - 2, 36, 18);
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(cx - 14, sy + 2, 28, 10);
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(cx + 28, sy + 4 + rightSlap * 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = v.edgeHex;
      ctx.fillRect(cx - 34, sy + 4 + leftSlap * 2, 10, 4);
      break;
    }
    case 'launchpad': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 44, baseY - 8, 88, 30, 5);
      ctx.fill();
      ctx.stroke();
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          const hit = (c < 3 && leftSlap > 0.25) || (c >= 3 && rightSlap > 0.25);
          ctx.fillStyle = hit
            ? '#ffffff'
            : (r + c + Math.floor(animT * 3)) % 2 === 0
              ? v.secondaryHex
              : v.edgeHex;
          ctx.globalAlpha = hit ? 1 : 0.7;
          ctx.fillRect(cx - 38 + c * 13, baseY - 4 + r * 8, 10, 6);
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'coffee_cup': {
      const sy = baseY - 2 + (leftSlap + rightSlap) * 2;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 18, sy - 6, 36, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 19, sy + 6, 7, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.ellipse(cx, sy - 4, 15, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.6;
      for (let s = 0; s < 2; s++) {
        const sx = cx - 6 + s * 12;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 10);
        ctx.quadraticCurveTo(sx + Math.sin(animT * 4 + s) * 4, sy - 19, sx, sy - 27);
        ctx.stroke();
      }
      break;
    }
    case 'sushi_tray': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = '#291507';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 46, baseY + 2, 92, 16, 4);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const nx = cx - 26 + i * 26;
        const hop = (i === 0 ? leftSlap : i === 2 ? rightSlap : (leftSlap + rightSlap) * 0.5) * 4;
        ctx.fillStyle = v.edgeHex;
        ctx.beginPath();
        ctx.roundRect(nx - 10, baseY - 5 - hop, 20, 10, 4);
        ctx.fill();
        ctx.fillStyle = i === 1 ? '#facc15' : v.secondaryHex;
        ctx.beginPath();
        ctx.ellipse(nx, baseY - 6 - hop, 12, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'pizza_box': {
      const sy = baseY + (leftSlap + rightSlap) * 2;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 46, sy - 2, 92, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.edgeHex;
      ctx.beginPath();
      ctx.moveTo(cx, sy - 14 - leftSlap * 4);
      ctx.lineTo(cx - 18, sy + 10);
      ctx.lineTo(cx + 18, sy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(cx - 5, sy + 2, 3, 0, Math.PI * 2);
      ctx.arc(cx + 6, sy + 4, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'treasure_chest': {
      const pop = (leftSlap + rightSlap) * 5;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(cx - 34, baseY - 6 - pop * 0.4, 68, 26, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.edgeHex;
      ctx.fillRect(cx - 34, baseY + 5, 68, 3.5);
      ctx.beginPath();
      ctx.roundRect(cx - 6, baseY + 2, 12, 10, 2);
      ctx.fill();
      break;
    }
    case 'spellbook': {
      const tilt = (leftSlap - rightSlap) * 0.08;
      ctx.save();
      ctx.translate(cx, baseY + 6);
      ctx.rotate(tilt);
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-42, -8, 84, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-36, -6, 34, 16);
      ctx.fillRect(2, -6, 34, 16);
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-26, -1);
      ctx.lineTo(-10, -1);
      ctx.moveTo(10, -1);
      ctx.lineTo(26, -1);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'anvil': {
      const sy = baseY + (leftSlap + rightSlap) * 3;
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 44, sy - 6);
      ctx.lineTo(cx + 38, sy - 6);
      ctx.lineTo(cx + 22, sy + 6);
      ctx.lineTo(cx + 28, sy + 18);
      ctx.lineTo(cx - 28, sy + 18);
      ctx.lineTo(cx - 20, sy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(cx - 30, sy - 5, 56, 3);
      break;
    }
    case 'cauldron': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 6, 30, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 6, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const bx = cx - 12 + i * 12;
        const by = baseY - 12 - ((animT * 22 + i * 10) % 16) - (leftSlap + rightSlap) * 4;
        ctx.fillStyle = v.edgeHex;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'typewriter': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 24, baseY - 22 - leftSlap * 3, 48, 22);
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 46, baseY - 4, 92, 24, 5);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = v.secondaryHex;
        ctx.beginPath();
        ctx.arc(cx - 34 + i * 9.5, baseY + 8 + (i % 2 === 0 ? leftSlap * 2 : rightSlap * 2), 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'katana_stand': {
      ctx.fillStyle = v.primaryHex;
      ctx.fillRect(cx - 42, baseY + 12, 84, 7);
      ctx.fillRect(cx - 28, baseY - 10, 6, 24);
      ctx.fillRect(cx + 22, baseY - 10, 6, 24);
      const drawBlade = (y: number, slap: number) => {
        ctx.fillStyle = v.secondaryHex;
        ctx.fillRect(cx - 52, y - slap * 3, 86, 4.5);
        ctx.fillStyle = v.edgeHex;
        ctx.fillRect(cx + 30, y - 3 - slap * 3, 6, 10);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(cx + 36, y - 1 - slap * 3, 18, 6.5);
      };
      drawBlade(baseY - 10, leftSlap);
      drawBlade(baseY, rightSlap);
      break;
    }
    case 'shield_rack': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 26, baseY - 12 + leftSlap * 2);
      ctx.lineTo(cx + 26, baseY - 12 + rightSlap * 2);
      ctx.lineTo(cx + 22, baseY + 8);
      ctx.lineTo(cx, baseY + 20);
      ctx.lineTo(cx - 22, baseY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(cx, baseY + 1, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mixer': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 56, baseY - 6, 112, 26, 5);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const fx = cx - 42 + i * 16;
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(fx, baseY - 1, 4, 16);
        const knobY = baseY + 2 + ((Math.sin(animT * 3 + i) + 1) * 4) + (i < 3 ? leftSlap * 4 : rightSlap * 4);
        ctx.fillStyle = i % 2 === 0 ? v.secondaryHex : v.edgeHex;
        ctx.fillRect(fx - 3, Math.min(baseY + 11, knobY), 10, 4.5);
      }
      break;
    }
    case 'dice_tray': {
      ctx.fillStyle = v.primaryHex;
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 44, baseY + 6);
      ctx.lineTo(cx - 26, baseY - 8);
      ctx.lineTo(cx + 26, baseY - 8);
      ctx.lineTo(cx + 44, baseY + 6);
      ctx.lineTo(cx + 26, baseY + 20);
      ctx.lineTo(cx - 26, baseY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const bounceL = leftSlap * 6;
      const bounceR = rightSlap * 6;
      ctx.fillStyle = v.edgeHex;
      ctx.beginPath();
      ctx.arc(cx - 12, baseY + 4 - bounceL, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(cx + 12, baseY + 6 - bounceR, 6.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hourglass': {
      ctx.fillStyle = v.primaryHex;
      ctx.fillRect(cx - 20, baseY - 22, 40, 5);
      ctx.fillRect(cx - 20, baseY + 17, 40, 5);
      ctx.fillStyle = 'rgba(224,242,254,0.22)';
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 16, baseY - 17);
      ctx.lineTo(cx + 16, baseY - 17);
      ctx.lineTo(cx + 3, baseY);
      ctx.lineTo(cx + 16, baseY + 17);
      ctx.lineTo(cx - 16, baseY + 17);
      ctx.lineTo(cx - 3, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.moveTo(cx - 11, baseY + 15);
      ctx.lineTo(cx + 11, baseY + 15);
      ctx.lineTo(cx, baseY + 5 - (leftSlap + rightSlap) * 3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'gong': {
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(cx - 34, baseY - 26, 68, 44);
      const sway = (leftSlap - rightSlap) * 3;
      const g = ctx.createRadialGradient(cx + sway, baseY - 4, 2, cx + sway, baseY - 4, 24);
      g.addColorStop(0, v.secondaryHex);
      g.addColorStop(0.6, v.primaryHex);
      g.addColorStop(1, v.edgeHex);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx + sway, baseY - 4, 21 + (leftSlap + rightSlap) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawBongoHat(
  ctx: CanvasRenderingContext2D,
  def: BongoCosmeticDef,
  hx: number,
  hy: number,
  bounce: number,
  time: number,
  isPaper: boolean,
  reducedFlashing = false,
): void {
  const v = def.visual;
  const shape = v.hatShape ?? 'none';
  if (shape === 'none') return;
  const matte = isPaper || Boolean(v.matte);
  const animT = reducedFlashing ? 0 : time;

  ctx.save();
  ctx.translate(hx, hy - bounce * 4);
  if (!matte && v.glow && !reducedFlashing) {
    ctx.shadowColor = v.primaryHex;
    ctx.shadowBlur = 9;
  }

  ctx.fillStyle = v.primaryHex;
  ctx.strokeStyle = matte ? '#1c1917' : v.edgeHex;
  ctx.lineWidth = matte ? 2.2 : 1.9;

  switch (shape) {
    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-17, 4);
      ctx.lineTo(-19, -12);
      ctx.lineTo(-8, -3);
      ctx.lineTo(0, -18);
      ctx.lineTo(8, -3);
      ctx.lineTo(19, -12);
      ctx.lineTo(17, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(0, -1, 2.8, 0, Math.PI * 2);
      ctx.arc(-11, -2, 1.8, 0, Math.PI * 2);
      ctx.arc(11, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'party': {
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(0, -24);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(0, -25, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wizard': {
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13, 2);
      ctx.lineTo(5, -28);
      ctx.lineTo(14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(0, -11, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'visor': {
      ctx.beginPath();
      ctx.roundRect(-16, 12, 32, 9, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-12, 14, 24, 2);
      break;
    }
    case 'halo': {
      ctx.strokeStyle = v.primaryHex;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, -13 + Math.sin(animT * 4) * 2.5, 19, 5.2, Math.sin(animT * 2) * 0.08, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'beanie': {
      ctx.beginPath();
      ctx.arc(0, 2, 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-17, -1, 34, 6);
      ctx.beginPath();
      ctx.arc(0, -15, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cap': {
      ctx.beginPath();
      ctx.arc(0, 2, 15, Math.PI, 0);
      ctx.lineTo(22, 2);
      ctx.lineTo(22, 6);
      ctx.lineTo(-15, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(0, -6, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cat_ears': {
      const drawEar = (dir: number) => {
        ctx.fillStyle = v.primaryHex;
        ctx.beginPath();
        ctx.moveTo(dir * 5, 2);
        ctx.lineTo(dir * 19, -15);
        ctx.lineTo(dir * 20, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = v.secondaryHex;
        ctx.beginPath();
        ctx.moveTo(dir * 9, 1);
        ctx.lineTo(dir * 16, -9);
        ctx.lineTo(dir * 16, 2);
        ctx.closePath();
        ctx.fill();
      };
      drawEar(-1);
      drawEar(1);
      break;
    }
    case 'bunny_ears': {
      const flop = Math.sin(animT * 3.5) * 0.08 + bounce * 0.14;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 9, -2);
        ctx.rotate(dir * (0.18 + flop));
        ctx.fillStyle = v.primaryHex;
        ctx.beginPath();
        ctx.ellipse(0, -15, 6, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = v.secondaryHex;
        ctx.beginPath();
        ctx.ellipse(0, -14, 3, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'headphones': {
      ctx.strokeStyle = v.primaryHex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 12, 18, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.roundRect(-22, 6, 8, 16, 4);
      ctx.roundRect(14, 6, 8, 16, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'sunglasses': {
      ctx.fillStyle = v.primaryHex;
      ctx.fillRect(-16, 12, 13, 8);
      ctx.fillRect(3, 12, 13, 8);
      ctx.fillRect(-3, 13, 6, 3);
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-13, 14, 4, 2);
      ctx.fillRect(6, 14, 4, 2);
      break;
    }
    case 'horns': {
      for (const dir of [-1, 1]) {
        ctx.fillStyle = v.primaryHex;
        ctx.beginPath();
        ctx.moveTo(dir * 8, 2);
        ctx.quadraticCurveTo(dir * 26, -6, dir * 18, -22);
        ctx.quadraticCurveTo(dir * 16, -8, dir * 14, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'cowboy': {
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-13, -15, 26, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-13, -2, 26, 3.5);
      break;
    }
    case 'top_hat': {
      ctx.beginPath();
      ctx.ellipse(0, 3, 21, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-12, -24, 24, 26);
      ctx.strokeRect(-12, -24, 24, 26);
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-12, -4, 24, 5);
      break;
    }
    case 'samurai': {
      ctx.beginPath();
      ctx.moveTo(-22, 4);
      ctx.lineTo(-14, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(22, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -14, 14, 0.25 * Math.PI, 0.75 * Math.PI, true);
      ctx.stroke();
      break;
    }
    case 'viking': {
      ctx.beginPath();
      ctx.arc(0, 2, 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 14, -4);
        ctx.quadraticCurveTo(dir * 27, -8, dir * 24, -20);
        ctx.quadraticCurveTo(dir * 19, -11, dir * 13, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'beret': {
      ctx.beginPath();
      ctx.ellipse(-2, -2, 19, 8, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(-4, -11, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'chef': {
      ctx.fillRect(-13, -6, 26, 10);
      ctx.strokeRect(-13, -6, 26, 10);
      ctx.beginPath();
      ctx.arc(-10, -10, 9, 0, Math.PI * 2);
      ctx.arc(0, -14, 10, 0, Math.PI * 2);
      ctx.arc(10, -10, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pirate': {
      ctx.beginPath();
      ctx.moveTo(-24, 4);
      ctx.quadraticCurveTo(0, -20, 24, 4);
      ctx.lineTo(14, 8);
      ctx.lineTo(-14, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(0, -2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'helmet': {
      ctx.beginPath();
      ctx.roundRect(-16, -8, 32, 26, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-10, 10, 20, 3.5);
      break;
    }
    case 'fedora': {
      ctx.beginPath();
      ctx.ellipse(0, 3, 24, 5.5, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-12, -13, 24, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.fillRect(-12, -2, 24, 3);
      break;
    }
    case 'leaf': {
      ctx.strokeStyle = v.edgeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(2, -10, 0, -16);
      ctx.stroke();
      ctx.fillStyle = v.primaryHex;
      ctx.beginPath();
      ctx.ellipse(8, -14, 9, 4.5, -0.45 + Math.sin(animT * 3) * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'antenna': {
      ctx.strokeStyle = v.primaryHex;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(Math.sin(animT * 5) * 4, -20);
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.arc(Math.sin(animT * 5) * 4, -22, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tiara': {
      ctx.strokeStyle = v.primaryHex;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.lineTo(-8, -8);
      ctx.lineTo(0, -14);
      ctx.lineTo(8, -8);
      ctx.lineTo(16, 2);
      ctx.stroke();
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(4, -7);
      ctx.lineTo(0, -2);
      ctx.lineTo(-4, -7);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bandana': {
      ctx.fillRect(-16, 2, 32, 6);
      ctx.strokeRect(-16, 2, 32, 6);
      const wave = Math.sin(animT * 6) * 4;
      ctx.beginPath();
      ctx.moveTo(16, 4);
      ctx.lineTo(29, 2 + wave);
      ctx.lineTo(26, 9 + wave);
      ctx.lineTo(15, 7);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'ninja': {
      ctx.fillRect(-17, 1, 34, 7);
      ctx.fillStyle = v.secondaryHex;
      ctx.beginPath();
      ctx.roundRect(-10, 1, 20, 7, 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'fox_mask': {
      ctx.save();
      ctx.translate(14, -4);
      ctx.rotate(0.32);
      ctx.fillStyle = v.primaryHex;
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-3, -3);
      ctx.lineTo(3, -3);
      ctx.lineTo(10, -8);
      ctx.lineTo(9, 6);
      ctx.lineTo(0, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = v.secondaryHex;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, 1);
      ctx.lineTo(-2, 3);
      ctx.moveTo(5, 1);
      ctx.lineTo(2, 3);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'flame_crown': {
      for (let i = -2; i <= 2; i++) {
        const fh = 12 + (2 - Math.abs(i)) * 6 + Math.sin(animT * 10 + i * 1.3) * 3.5;
        ctx.fillStyle = i % 2 === 0 ? v.primaryHex : v.secondaryHex;
        ctx.beginPath();
        ctx.moveTo(i * 7 - 5, 4);
        ctx.quadraticCurveTo(i * 7, -fh, i * 7 + 5, 4);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'ghost_sheet': {
      ctx.beginPath();
      ctx.arc(0, -4, 14, Math.PI, 0);
      ctx.lineTo(14, 14);
      ctx.lineTo(7, 9);
      ctx.lineTo(0, 14);
      ctx.lineTo(-7, 9);
      ctx.lineTo(-14, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawBongoParticle(
  ctx: CanvasRenderingContext2D,
  pt: BongoPetParticle,
): void {
  const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(pt.x, pt.y);
  ctx.rotate(pt.rot);
  if (pt.glow) {
    ctx.shadowColor = pt.color;
    ctx.shadowBlur = 7;
  }

  switch (pt.kind) {
    case 'ring':
    case 'ripple': {
      const r = pt.size + (1 - alpha) * (pt.kind === 'ripple' ? 42 : 34);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1, 3.2 * alpha);
      ctx.beginPath();
      if (pt.kind === 'ripple') {
        ctx.ellipse(0, 0, r * 1.35, r * 0.45, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      }
      ctx.stroke();
      break;
    }
    case 'heart': {
      ctx.fillStyle = pt.color;
      const s = pt.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.8, -s * 0.5, -s * 1.2, -s * 2.1, 0, -s * 0.7);
      ctx.bezierCurveTo(s * 1.2, -s * 2.1, s * 1.8, -s * 0.5, 0, s);
      ctx.fill();
      break;
    }
    case 'bit':
    case 'rune': {
      ctx.fillStyle = pt.color;
      ctx.font = `bold ${Math.round(pt.size * 2.2)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pt.glyph ?? '1', 0, 0);
      break;
    }
    case 'star': {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? pt.size * 1.2 : pt.size * 0.5;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'petal':
    case 'leaf': {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 1.15, pt.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'snow': {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.4;
      const r = pt.size * 0.9;
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * -r, Math.sin(ang) * -r);
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        ctx.stroke();
      }
      break;
    }
    case 'lightning': {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(3, -3);
      ctx.lineTo(-3, 2);
      ctx.lineTo(6, 12);
      ctx.stroke();
      break;
    }
    case 'bubble': {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.5;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-pt.size * 0.35, -pt.size * 0.35, pt.size * 0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'note': {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(-2, 3, pt.size * 0.75, pt.size * 0.52, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(pt.size * 0.35, -pt.size * 2.1, 2, pt.size * 2.4);
      ctx.fillRect(pt.size * 0.35, -pt.size * 2.1, pt.size, 2.5);
      break;
    }
    case 'confetti': {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size, -pt.size * 0.45, pt.size * 2, pt.size * 0.9);
      break;
    }
    case 'coin': {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = pt.secondaryColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 0.9, pt.size * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'skull': {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, -1, pt.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-pt.size * 0.5, pt.size * 0.2, pt.size, pt.size * 0.65);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-pt.size * 0.42, -2, 2.5, 2.5);
      ctx.fillRect(pt.size * 0.14, -2, 2.5, 2.5);
      break;
    }
    case 'slash': {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.6 * alpha;
      ctx.beginPath();
      ctx.moveTo(-pt.size * 2.6, pt.size * 1.4);
      ctx.lineTo(pt.size * 2.6, -pt.size * 1.4);
      ctx.stroke();
      break;
    }
    case 'prism':
    case 'diamond': {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size * 1.25);
      ctx.lineTo(pt.size * 0.9, 0);
      ctx.lineTo(0, pt.size * 1.25);
      ctx.lineTo(-pt.size * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'comet': {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.size * 0.85;
      ctx.beginPath();
      ctx.moveTo(-pt.vx * 0.08, -pt.vy * 0.08);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = pt.secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pixel': {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size, -pt.size, pt.size * 2, pt.size * 2);
      break;
    }
    case 'ember':
    case 'spark':
    default: {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws a crisp live miniature preview for any cosmetic card inside BongoBossWardrobeModal.
 */
export function drawCosmeticCardPreview(
  ctx: CanvasRenderingContext2D,
  def: BongoCosmeticDef,
  w: number,
  h: number,
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (def.category === 'desk') {
    const scale = Math.min(w / 180, h / 66);
    ctx.translate((w - 220 * scale) / 2, (h - 46 * scale) / 2 + 2);
    ctx.scale(scale, scale);
    drawBongoDesk(ctx, def, 220, 0, 0.7, Boolean(def.visual.matte), true);
  } else if (def.category === 'prop') {
    const scale = Math.min(w / 140, h / 68);
    ctx.translate(w / 2, h / 2 + 12 * scale);
    ctx.scale(scale, scale);
    drawBongoProp(ctx, def, 0, -14, 0.35, 0.05, 0.7, Boolean(def.visual.matte), true);
  } else if (def.category === 'hat') {
    // Subtle dummy head silhouette so hats read immediately
    ctx.fillStyle = 'rgba(148,163,184,0.22)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 + 14, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(w / 2, h / 2 + 1);
    ctx.scale(0.95, 0.95);
    drawBongoHat(ctx, def, 0, 0, 0, 0.5, Boolean(def.visual.matte), true);
  } else {
    const shape = def.visual.effectShape ?? 'spark';
    if (shape === 'none') {
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const palette = def.visual.accentPalette;
      const samples = shape === 'ring' || shape === 'ripple' ? 2 : 5;
      for (let i = 0; i < samples; i++) {
        const ang = (Math.PI * 2 * i) / samples - 0.5;
        const dist = samples === 2 ? 0 : i % 2 === 0 ? 18 : 11;
        const color = palette ? palette[i % palette.length]! : i % 2 === 0 ? def.visual.primaryHex : def.visual.secondaryHex;
        drawBongoParticle(ctx, {
          x: w / 2 + Math.cos(ang) * dist,
          y: h / 2 + Math.sin(ang) * dist * 0.65,
          vx: Math.cos(ang) * 90,
          vy: Math.sin(ang) * 90,
          life: samples === 2 ? 0.45 + i * 0.35 : 0.85,
          maxLife: 1,
          size: shape === 'ring' || shape === 'ripple' ? 6 : 4.5,
          color,
          secondaryColor: def.visual.edgeHex,
          kind: shape,
          glyph: def.visual.glyphs?.[i % def.visual.glyphs.length],
          rot: i * 0.45,
          vrot: 0,
          glow: Boolean(def.visual.glow),
        });
      }
    }
  }
  ctx.restore();
}
