import type { CrossModeProfile } from './crossModeProfile';

export interface SummaryCardModel {
  title: string;
  subtitle: string;
  levelLabel: string;
  rankTitle: string;
  xpText: string;
  bossText: string;
  trophyText: string;
  stats: Array<{ label: string; value: string; accent: string }>;
  activePerks: string[];
  accentHex: string;
}

export function buildSummaryCardModel(
  profile: CrossModeProfile,
  lifetimeKills: number,
  bestCombo: number,
): SummaryCardModel {
  const perks: string[] = [];
  if (profile.perks.shinyCharm) perks.push('Shiny Charm 3×');
  if (profile.perks.goldenAura) perks.push('Golden Aura');
  if (profile.perks.jukeboxMaster) perks.push('Jukebox Master');
  if (profile.perks.creatorLegend) perks.push('Creator Legend');
  if (profile.perks.speedrunnerTrail) perks.push('Hyper Trail');
  if (profile.perks.championBanner) perks.push('Champion Banner');

  return {
    title: 'STRIKEVECTOR',
    subtitle: 'CROSS-MODE TRAINER & MASTERY CARD',
    levelLabel: `LV.${profile.level}`,
    rankTitle: profile.rankTitle,
    xpText: `${profile.xp.toLocaleString()} XP`,
    bossText: `${profile.unlockedBossCount} / ${profile.totalBossCount}`,
    trophyText: `${profile.unlockedTrophies} / ${profile.totalTrophies}`,
    stats: [
      { label: 'BOSSES UNLOCKED', value: `${profile.unlockedBossCount}/${profile.totalBossCount}`, accent: '#fb7185' },
      { label: 'VECTORMON DEX', value: `${profile.vectormon.caughtDex} · ${profile.vectormon.badges}/10 GYM`, accent: '#34d399' },
      { label: 'RHYTHM BEST', value: profile.rhythmBestScore.toLocaleString(), accent: '#e879f9' },
      { label: 'TROPHIES', value: `${profile.unlockedTrophies}/${profile.totalTrophies}`, accent: '#fbbf24' },
      { label: 'LIFETIME KILLS', value: lifetimeKills.toLocaleString(), accent: '#38bdf8' },
      { label: 'BEST COMBO', value: `${bestCombo}×`, accent: '#fb923c' },
    ],
    activePerks: perks,
    accentHex: profile.perks.championBanner ? '#fbbf24' : '#38bdf8',
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderSummaryCardToCanvas(
  canvas: HTMLCanvasElement,
  model: SummaryCardModel,
): void {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep atmospheric backdrop.
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#070b14');
  bg.addColorStop(0.52, '#0e1628');
  bg.addColorStop(1, '#19122e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric vector grid.
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Ambient glow corners.
  const g1 = ctx.createRadialGradient(180, 120, 10, 180, 120, 420);
  g1.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(1020, 500, 10, 1020, 500, 420);
  g2.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Outer frame.
  roundRectPath(ctx, 32, 32, W - 64, H - 64, 28);
  ctx.fillStyle = 'rgba(9, 13, 24, 0.82)';
  ctx.fill();
  ctx.strokeStyle = model.accentHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Header brand + level badge.
  ctx.fillStyle = model.accentHex;
  ctx.font = '800 18px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(model.subtitle, 74, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 54px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(model.title, 74, 152);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`${model.rankTitle} · ${model.xpText}`, 74, 190);

  roundRectPath(ctx, W - 266, 76, 190, 96, 18);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fill();
  ctx.strokeStyle = model.accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('MASTERY', W - 171, 108);
  ctx.fillStyle = model.accentHex;
  ctx.font = '900 44px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(model.levelLabel, W - 171, 154);
  ctx.textAlign = 'left';

  // 3×2 stat grid.
  const cardW = 330;
  const cardH = 108;
  const startX = 74;
  const startY = 232;
  const gapX = 31;
  const gapY = 24;

  model.stats.forEach((st, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);
    roundRectPath(ctx, x, y, cardW, cardH, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent strip.
    ctx.fillStyle = st.accent;
    ctx.fillRect(x + 18, y + 20, 4, 68);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(st.label, x + 36, y + 42);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 30px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(st.value, x + 36, y + 84);
  });

  // Active perks footer strip.
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('ACTIVE CROSS-MODE PERKS', 74, 516);

  if (model.activePerks.length === 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('Defeat bosses and earn badges to unlock cross-mode perks.', 74, 552);
  } else {
    let px = 74;
    ctx.font = '700 16px ui-sans-serif, system-ui, sans-serif';
    for (const perk of model.activePerks.slice(0, 6)) {
      const tw = ctx.measureText(perk).width + 30;
      if (px + tw > W - 74) break;
      roundRectPath(ctx, px, 530, tw, 36, 10);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText(perk, px + 15, 554);
      px += tw + 12;
    }
  }
}

export function downloadSummaryCardPng(
  profile: CrossModeProfile,
  lifetimeKills: number,
  bestCombo: number,
): void {
  if (typeof document === 'undefined') return;
  const model = buildSummaryCardModel(profile, lifetimeKills, bestCombo);
  const canvas = document.createElement('canvas');
  renderSummaryCardToCanvas(canvas, model);
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `strikevector-trainer-lv${profile.level}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
