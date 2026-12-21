import {
  RING_SHIELD_MIN,
  interpolateGhostAtTime,
  type CollectibleRing,
  type CrumbleBridge,
  type MegaSonicHeroSpec,
  type MegaSonicStageDef,
  type SideScrollDropKind,
  type StageGhostRecord,
  type StageLayout,
} from './sideScrollLogic';
import { getTransformSpecByTier } from './transformations';
import {
  drawBespokeBossSprite,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';

export interface RenderSlime {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  kind: 'hopper' | 'giant' | 'spitter';
  color: string;
  glow: string;
  wobblePhase: number;
  hitFlash: number;
  shootTimer: number;
}

export interface RenderBoss {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  color: string;
  accentHex: string;
  facing: -1 | 1;
  state: 'idle' | 'jump' | 'dash_windup' | 'dash' | 'volley';
  hitFlash: number;
  wobblePhase: number;
}

export interface RenderProp {
  id: number;
  kind: 'crate' | 'barrel';
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  flashTimer: number;
  shakeTimer: number;
}

export interface RenderProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  fromPlayer: boolean;
  charged: boolean;
}

export interface RenderDrop {
  kind: SideScrollDropKind;
  x: number;
  y: number;
  bobPhase: number;
}

export interface RenderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  ring?: boolean;
  shard?: boolean;
  rot?: number;
}

export interface RenderCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderAfterimage {
  x: number;
  y: number;
  facing: -1 | 1;
  alpha: number;
  color: string;
  spinning: boolean;
}

export interface SideScrollRenderSnapshot {
  w: number;
  h: number;
  stage: MegaSonicStageDef;
  layout: StageLayout;
  hero: MegaSonicHeroSpec;
  worldScale: number;
  camX: number;
  shakeX: number;
  shakeY: number;
  time: number;
  stageElapsedSec: number;
  px: number;
  py: number;
  pvx: number;
  pvy: number;
  facing: -1 | 1;
  grounded: boolean;
  isFlying: boolean;
  walkCycle: number;
  squashX: number;
  squashY: number;
  leanAngle: number;
  invulnTimer: number;
  hurtFlashTimer: number;
  chargeTimer: number;
  spinDashTimer: number;
  speedBoostTimer: number;
  recoilTimer: number;
  transformTier: number;
  transformBeamTimer: number;
  ringBank: number;
  activeStolenColor: string | null;
  bossGateLocked: boolean;
  bossIntroTimer: number;
  bossArenaGateProgress: number;
  bossDefeated: boolean;
  pbGhost: StageGhostRecord | null;
  crumbleStates: Array<{ bridge: CrumbleBridge; state: 'solid' | 'shaking' | 'gone'; timer: number }>;
  props: RenderProp[];
  rings: CollectibleRing[];
  drops: RenderDrop[];
  slimes: RenderSlime[];
  boss: RenderBoss | null;
  projectiles: RenderProjectile[];
  particles: RenderParticle[];
  callouts: RenderCallout[];
  afterimages: RenderAfterimage[];
}

function drawBiomeBackdrop(
  ctx: CanvasRenderingContext2D,
  st: MegaSonicStageDef,
  camX: number,
  w: number,
  h: number,
  time: number,
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, st.skyTop);
  skyGrad.addColorStop(0.6, st.skyBottom);
  skyGrad.addColorStop(1, '#050811');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Celestial / atmospheric hero glow
  const glowX = w * 0.68 - ((camX * 0.03) % (w * 0.5));
  const glowY = h * 0.28;
  const glow = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, Math.max(w, h) * 0.45);
  glow.addColorStop(0, `${st.accentHex}38`);
  glow.addColorStop(0.5, `${st.secondaryHex}14`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (st.motif === 'cosmic' || st.motif === 'cyber' || st.motif === 'snow') {
    for (let i = 0; i < 48; i++) {
      const sx = (((i * 197.3) % 1) * w - camX * 0.04 + w * 4) % w;
      const sy = (((i * 79.1) % 1) * h * 0.72);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * (1.2 + (i % 5) * 0.35) + i));
      ctx.fillStyle = `rgba(248,250,252,${tw * 0.72})`;
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2.2 : 1.3, i % 7 === 0 ? 2.2 : 1.3);
    }
  }

  // Far Parallax Layer (0.12x)
  const farStep = 140;
  const farOff = -(camX * 0.12) % farStep;
  ctx.save();
  ctx.fillStyle = st.horizonColor;
  ctx.globalAlpha = 0.36;
  for (let x = farOff - farStep; x < w + farStep; x += farStep) {
    const idx = Math.round((x - farOff + camX * 0.12) / farStep);
    const bh = 120 + (Math.abs(idx * 43 + st.stageNumber * 17) % 140);
    if (st.motif === 'gothic') {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.86);
      ctx.lineTo(x + 25, h * 0.86 - bh * 0.6);
      ctx.lineTo(x + 56, h * 0.86 - bh);
      ctx.lineTo(x + 88, h * 0.86 - bh * 0.58);
      ctx.lineTo(x + 114, h * 0.86);
      ctx.closePath();
      ctx.fill();
    } else if (st.motif === 'forest' || st.motif === 'snow') {
      ctx.beginPath();
      ctx.moveTo(x - 16, h * 0.86);
      ctx.lineTo(x + farStep * 0.5, h * 0.86 - bh);
      ctx.lineTo(x + farStep + 16, h * 0.86);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, h * 0.86 - bh, farStep - 24, bh + 60);
    }
  }
  ctx.restore();

  // Mid Parallax Layer (0.28x) with lit biome details
  const midStep = 110;
  const midOff = -(camX * 0.28) % midStep;
  ctx.save();
  for (let x = midOff - midStep; x < w + midStep; x += midStep) {
    const idx = Math.round((x - midOff + camX * 0.28) / midStep);
    const seed = Math.abs(idx * 29 + st.stageNumber * 11);
    const bh = 70 + (seed % 95);
    const by = h * 0.88 - bh;
    if (st.motif === 'forest') {
      // Pine silhouettes
      ctx.fillStyle = 'rgba(6, 36, 28, 0.72)';
      ctx.beginPath();
      ctx.moveTo(x + 42, by - 22);
      ctx.lineTo(x + 82, h * 0.9);
      ctx.lineTo(x + 2, h * 0.9);
      ctx.closePath();
      ctx.fill();
    } else if (st.motif === 'city' || st.motif === 'cyber') {
      ctx.fillStyle = 'rgba(9, 14, 28, 0.78)';
      ctx.fillRect(x, by, 78, bh + 80);
      ctx.fillStyle = seed % 2 === 0 ? `${st.accentHex}44` : `${st.secondaryHex}3c`;
      for (let wy = by + 12; wy < h * 0.86; wy += 16) {
        if ((wy + seed) % 3 !== 0) ctx.fillRect(x + 10, wy, 58, 3);
      }
    } else if (st.motif === 'gothic') {
      ctx.fillStyle = 'rgba(20, 10, 18, 0.82)';
      ctx.fillRect(x + 16, by, 42, bh + 80);
      ctx.fillStyle = `${st.accentHex}44`;
      ctx.fillRect(x + 31, by + 14, 12, 24);
    } else {
      ctx.fillStyle = 'rgba(12, 18, 34, 0.62)';
      ctx.fillRect(x + 6, by + 16, 72, bh + 80);
    }
  }
  ctx.restore();

  // Drifting ambient atmospheric motes / snowflakes / embers
  ctx.save();
  const isSnow = st.motif === 'snow';
  const isGothic = st.motif === 'gothic';
  for (let i = 0; i < 20; i++) {
    const mx = (((i * 137.3 - camX * 0.22 + time * (isSnow ? -16 : 10)) % w) + w) % w;
    const my = (((i * 89.7 + time * (isSnow ? 38 : isGothic ? -28 : -16)) % h) + h) % h;
    ctx.globalAlpha = 0.22 + 0.2 * Math.sin(time * 2.2 + i);
    ctx.fillStyle = isSnow ? '#e2e8f0' : isGothic ? '#fb923c' : st.accentHex;
    ctx.beginPath();
    ctx.arc(mx, my, isSnow ? 2.4 : 1.7, 0, Math.PI * 2);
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

function drawHero(ctx: CanvasRenderingContext2D, snap: SideScrollRenderSnapshot): void {
  // Fading high-speed afterimages first
  for (const ai of snap.afterimages) {
    ctx.save();
    ctx.translate(ai.x, ai.y);
    ctx.globalAlpha = ai.alpha * 0.55;
    ctx.fillStyle = ai.color;
    if (ai.spinning) {
      ctx.beginPath();
      ctx.arc(0, -19, 17, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-9, -34, 18, 22);
      ctx.beginPath();
      ctx.arc(0, -42, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const tSpec = getTransformSpecByTier(snap.transformTier);
  const tTime = snap.time;
  const auraCol = tSpec.whiteTipHighlight ? '#f8fafc' : snap.hero.accentColor;

  // Ground contact shadow
  if (snap.grounded) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
    ctx.beginPath();
    ctx.ellipse(snap.px, snap.py + 2, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ring Shield halo
  if (snap.ringBank >= RING_SHIELD_MIN) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 0.55 + Math.sin(tTime * 8) * 0.2;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(snap.px, snap.py - 24, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // DBZ Transformation beam & aura
  if (snap.transformBeamTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, snap.transformBeamTimer);
    ctx.fillStyle = auraCol;
    ctx.fillRect(snap.px - 22, snap.py - 520, 44, 520);
    ctx.restore();
  }
  if (tSpec.tier >= 2) {
    ctx.save();
    ctx.globalAlpha = 0.36 + Math.sin(tTime * 11) * 0.14;
    ctx.strokeStyle = auraCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(snap.px, snap.py - 24, 24 + tSpec.tier * 1.4, 32 + tSpec.tier * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(snap.px, snap.py);
  const blink = snap.invulnTimer > 0 && Math.floor(tTime * 18) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.55;

  // Sonic Spinball / Spin-Dash visual with spinning quill smear
  if (snap.hero.id === 'sonic' && snap.spinDashTimer > 0) {
    ctx.save();
    ctx.translate(0, -19);
    ctx.rotate(tTime * 30 * snap.facing);
    ctx.fillStyle = snap.hurtFlashTimer > 0 ? '#ef4444' : snap.hero.primaryColor;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    // Quill fin arcs
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, a, a + 0.85);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Squash & Stretch + Dynamic Lean
  ctx.translate(0, -24);
  ctx.rotate(snap.leanAngle);
  ctx.scale(snap.facing * snap.squashX, snap.squashY);
  ctx.translate(0, 24);

  const running = snap.grounded && Math.abs(snap.pvx) > 25;
  const runSin = running ? Math.sin(snap.walkCycle) : 0;
  const bob = running ? Math.abs(Math.cos(snap.walkCycle)) * -3 : Math.sin(tTime * 4) * 1.4;
  const hipY = -17 + bob;
  const shY = -34 + bob;
  const headY = -44 + bob;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Hover / Flight Jet Flame
  if (snap.isFlying) {
    ctx.save();
    ctx.fillStyle = snap.hero.id === 'mega' ? '#facc15' : '#38bdf8';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(0, 15 + Math.sin(tTime * 48) * 5);
    ctx.lineTo(7, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Articulated Legs + Power Shoes / Mega Boots
  ctx.strokeStyle = snap.hero.secondaryColor;
  ctx.lineWidth = 4.6;
  const lFootX = running ? -runSin * 11 : -6;
  const rFootX = running ? runSin * 11 : 6;
  const lKneeX = lFootX * 0.5 + 3;
  const rKneeX = rFootX * 0.5 + 3;
  drawLimb(ctx, 0, hipY, lKneeX, -9 + bob * 0.5, lFootX, -3);
  drawLimb(ctx, 0, hipY, rKneeX, -9 + bob * 0.5, rFootX, -3);

  const shoeColor = snap.hero.id === 'sonic' ? '#ef4444' : '#0ea5e9';
  ctx.fillStyle = shoeColor;
  ctx.fillRect(lFootX - 4, -6, 11, 6);
  ctx.fillRect(rFootX - 4, -6, 11, 6);
  if (snap.hero.id === 'sonic') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(lFootX - 1, -5, 4, 4);
    ctx.fillRect(rFootX - 1, -5, 4, 4);
  }

  // Swept Sonic Quills behind head
  if (snap.hero.id === 'sonic') {
    ctx.fillStyle = snap.hurtFlashTimer > 0 ? '#ef4444' : '#2563eb';
    ctx.beginPath();
    ctx.moveTo(-4, headY - 6);
    ctx.lineTo(-21, headY - 2 + Math.sin(tTime * 14) * 2);
    ctx.lineTo(-9, headY + 2);
    ctx.lineTo(-19, headY + 7);
    ctx.lineTo(-4, headY + 7);
    ctx.closePath();
    ctx.fill();
  }

  // Armored Torso
  ctx.fillStyle = snap.hurtFlashTimer > 0 ? '#ef4444' : snap.hero.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-9, shY, 18, 19, 4);
  ctx.fill();
  ctx.strokeStyle = snap.activeStolenColor ?? snap.hero.secondaryColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Back arm
  ctx.strokeStyle = snap.hero.secondaryColor;
  ctx.lineWidth = 4;
  drawLimb(ctx, -2, shY + 4, -8 + runSin * 6, shY + 11, -10 + runSin * 9, shY + 16);

  // Leading arm: Mega X-Buster Arm Cannon OR Sonic sprint arm
  if (snap.hero.id === 'mega') {
    const recoil = snap.recoilTimer > 0 ? -4.5 * (snap.recoilTimer / 0.1) : 0;
    const charged = snap.chargeTimer >= 0.45;
    const cannonColor = snap.activeStolenColor ?? (charged ? '#facc15' : '#38bdf8');
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = cannonColor;
    ctx.lineWidth = 2;
    ctx.fillRect(3 + recoil, shY + 4, 19, 10);
    ctx.strokeRect(3 + recoil, shY + 4, 19, 10);
    ctx.fillStyle = cannonColor;
    ctx.fillRect(19 + recoil, shY + 6, 4, 6);

    // Pulsing Buster Charge Ring
    if (snap.chargeTimer > 0.1) {
      const ratio = Math.min(1, snap.chargeTimer / 0.45);
      ctx.save();
      ctx.strokeStyle = charged ? '#fef08a' : '#38bdf8';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = charged ? 18 : 10;
      ctx.lineWidth = charged ? 3 : 2;
      ctx.beginPath();
      ctx.arc(24 + recoil, shY + 9, 4 + ratio * 10 + Math.sin(tTime * 35) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    drawLimb(ctx, 2, shY + 4, 9 - runSin * 6, shY + 11, 12 - runSin * 9, shY + 14);
  }

  // Head + Visor + Mega Helmet ear-pod / DBZ spikes
  ctx.fillStyle = snap.hurtFlashTimer > 0 ? '#ef4444' : snap.hero.primaryColor;
  ctx.beginPath();
  ctx.arc(0, headY, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (snap.hero.id === 'mega') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-4, headY, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = snap.hero.visorColor;
  ctx.fillRect(2, headY - 4, 8, 4.5);

  if (tSpec.tier >= 2) {
    ctx.fillStyle = tSpec.whiteTipHighlight ? '#f8fafc' : '#facc15';
    ctx.beginPath();
    ctx.moveTo(-7, headY - 8);
    ctx.lineTo(-2, headY - 17 - tSpec.tier * 1.2);
    ctx.lineTo(4, headY - 8);
    ctx.lineTo(9, headY - 15 - tSpec.tier * 0.9);
    ctx.lineTo(10, headY - 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawBoss(ctx: CanvasRenderingContext2D, b: RenderBoss, stage: MegaSonicStageDef, time: number): void {
  const bob = Math.sin(b.wobblePhase) * 3.5;
  const specialStyle = stage.boss.creatorProfile?.specialStyle;

  ctx.save();
  ctx.translate(b.x, b.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 2, b.radius * 0.95, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Telegraphed dash reticle
  if (b.state === 'dash_windup') {
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, -38, b.radius + 18 + Math.sin(time * 28) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Use bespoke high-detail pixel sprite when available (193 bosses!)
  if (hasBespokeBossSprite(stage.boss.id)) {
    const bossAction =
      b.hitFlash > 0
        ? 'hitstun'
        : b.state === 'dash_windup'
          ? 'windup'
          : b.state === 'dash'
            ? 'dash'
            : 'idle';
    drawBespokeBossSprite(ctx, {
      bossId: stage.boss.id,
      x: 0,
      y: 0,
      facing: b.facing,
      scale: 1.5,
      time,
      action: bossAction,
      isWindup: b.state === 'dash_windup',
      flashWhite: b.hitFlash > 0,
      isPaperCutout: Boolean(stage.boss.southParkSpec),
      glowColorHex: b.accentHex,
    });
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.scale(b.facing, 1);

  const bodyFill = b.hitFlash > 0 ? '#ffffff' : b.color;
  const accent = b.hitFlash > 0 ? '#ffffff' : b.accentHex;

  // Floating cape / back ring / wings by boss style
  if (specialStyle === 'laser_sweep' || specialStyle === 'sonic_nova') {
    ctx.save();
    ctx.translate(0, -44 + bob);
    ctx.rotate(time * 2.1);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.6;
    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (specialStyle === 'tidal_wave' || specialStyle === 'blitz_slash') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(-12, -48 + bob);
    ctx.lineTo(-48, -66 + bob + Math.sin(time * 6) * 5);
    ctx.lineTo(-34, -28 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Heavy armored torso & pauldrons
  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-24, -56 + bob, 48, 46, 8);
  ctx.fill();
  ctx.stroke();

  // Legs
  ctx.fillStyle = bodyFill;
  ctx.fillRect(-16, -12 + bob * 0.4, 12, 12);
  ctx.fillRect(4, -12 + bob * 0.4, 12, 12);

  // Head + Horns/Crown
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, -72 + bob, 18, 0, Math.PI * 2);
  ctx.fill();
  if (stage.boss.kind === 'dark_souls' || specialStyle === 'abyss_hellfire' || specialStyle === 'greatsword_quake') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -86 + bob);
    ctx.quadraticCurveTo(-24, -104 + bob, -14, -110 + bob);
    ctx.moveTo(8, -86 + bob);
    ctx.quadraticCurveTo(24, -104 + bob, 14, -110 + bob);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-12, -88 + bob);
    ctx.lineTo(-6, -100 + bob);
    ctx.lineTo(0, -91 + bob);
    ctx.lineTo(6, -102 + bob);
    ctx.lineTo(12, -88 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Glowing visor eye
  ctx.fillStyle = '#09090b';
  ctx.fillRect(3, -76 + bob, 12, 6);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(7, -75 + bob, 6, 4);

  ctx.restore();
  ctx.restore();
}

function drawProp(ctx: CanvasRenderingContext2D, prop: RenderProp, stage: MegaSonicStageDef, time: number): void {
  if (prop.broken) return;
  const dmgRatio = 1 - Math.max(0, prop.hp / Math.max(1, prop.maxHp));
  const shakeX = prop.shakeTimer > 0 ? Math.sin(time * 85) * 4 * (prop.shakeTimer / 0.2) : 0;
  const flash = prop.flashTimer > 0;

  ctx.save();
  ctx.translate(prop.x + prop.w * 0.5 + shakeX, prop.y + prop.h * 0.5);
  const hw = prop.w * 0.5;
  const hh = prop.h * 0.5;

  if (prop.kind === 'crate') {
    ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = flash ? '#ffffff' : stage.accentHex;
    ctx.lineWidth = 2.2;
    ctx.fillRect(-hw, -hh, prop.w, prop.h);
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.beginPath();
    ctx.moveTo(-hw + 5, -hh + 5);
    ctx.lineTo(hw - 5, hh - 5);
    ctx.moveTo(hw - 5, -hh + 5);
    ctx.lineTo(-hw + 5, hh - 5);
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.fillRect(-5, -5, 10, 10);
  } else {
    ctx.fillStyle = flash ? '#ffffff' : '#450a0a';
    ctx.strokeStyle = flash ? '#fef08a' : '#fb923c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, prop.w, prop.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(-hw + 2, -hh + 7, prop.w - 4, 5);
    ctx.fillRect(-hw + 2, hh - 12, prop.w - 4, 5);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
  }

  if (dmgRatio > 0.2) {
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.6, -hh * 0.4);
    ctx.lineTo(0, 0);
    ctx.lineTo(hw * 0.5, hh * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderSideScrollScene(ctx: CanvasRenderingContext2D, snap: SideScrollRenderSnapshot): void {
  const { w, h, stage: st, layout, worldScale, camX, shakeX, shakeY, time } = snap;

  // 1. Multi-layer biome parallax sky
  drawBiomeBackdrop(ctx, st, camX, w, h, time);

  ctx.save();
  ctx.scale(worldScale, worldScale);
  const viewW = w / worldScale;
  const viewH = h / worldScale;
  const floorOffset = Math.max(0, viewH - 640);
  ctx.translate(-camX + shakeX, floorOffset + shakeY);

  // 2. Ground deck with bevels & checkered trim
  ctx.fillStyle = st.groundColor;
  ctx.fillRect(0, layout.floorY, layout.stageWidth, 320);
  for (let tx = 0; tx < layout.stageWidth; tx += 52) {
    if ((tx / 52) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(tx, layout.floorY + 6, 52, 34);
    }
  }
  ctx.save();
  ctx.fillStyle = st.accentHex;
  ctx.shadowColor = st.accentHex;
  ctx.shadowBlur = 10;
  ctx.fillRect(0, layout.floorY, layout.stageWidth, 5);
  ctx.restore();

  // 3. Platforms with subtle underside truss depth
  for (const plat of layout.platforms) {
    ctx.fillStyle = st.platformColor;
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.fillRect(plat.x, plat.y + plat.h - 5, plat.w, 5);
    ctx.fillStyle = st.platformTrim;
    ctx.fillRect(plat.x, plat.y, plat.w, 4);
  }

  // Grind rails with moving electric energy pulse
  for (const rail of layout.grindRails) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(rail.x, rail.y + 3, rail.w, 6);
    ctx.fillStyle = rail.color;
    ctx.fillRect(rail.x, rail.y, rail.w, 4);
    const pulseX = rail.x + ((time * 240) % Math.max(10, rail.w));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pulseX, rail.y - 1, Math.min(26, rail.x + rail.w - pulseX), 6);
    ctx.fillStyle = 'rgba(148,163,184,0.3)';
    ctx.fillRect(rail.x + 8, rail.y + 9, 4, Math.max(0, layout.floorY - (rail.y + 9)));
    ctx.fillRect(rail.x + rail.w - 12, rail.y + 9, 4, Math.max(0, layout.floorY - (rail.y + 9)));
  }

  // Crumbling bridges with cracks
  for (const cb of snap.crumbleStates) {
    if (cb.state === 'gone') continue;
    const jx = cb.state === 'shaking' ? Math.sin(time * 85) * 4 : 0;
    const br = cb.bridge;
    ctx.fillStyle = cb.state === 'shaking' ? '#f59e0b' : '#78350f';
    ctx.fillRect(br.x + jx, br.y, br.w, br.h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(br.x + jx, br.y, br.w, br.h);
    ctx.beginPath();
    ctx.moveTo(br.x + br.w * 0.32 + jx, br.y);
    ctx.lineTo(br.x + br.w * 0.4 + jx, br.y + br.h);
    ctx.moveTo(br.x + br.w * 0.68 + jx, br.y);
    ctx.lineTo(br.x + br.w * 0.6 + jx, br.y + br.h);
    ctx.stroke();
  }

  // Animated Bounce Springs
  for (const sp of layout.springs) {
    const coil = Math.sin(time * 5 + sp.x * 0.03) * 1.4;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(sp.x - 10, sp.y - 9 - coil, 20, 9 + coil);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(sp.x - 17, sp.y - 17 - coil, 34, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sp.x - 12, sp.y - 19 - coil, 24, 3);
  }

  // Scrolling Neon Boost Strips
  for (const pad of layout.boostPads) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(pad.x, pad.y - 7, pad.w, 7);
    const shift = (time * 90) % 18;
    ctx.fillStyle = '#22d3ee';
    for (let gx = pad.x + shift; gx < pad.x + pad.w - 8; gx += 18) {
      ctx.beginPath();
      ctx.moveTo(gx, pad.y - 6);
      ctx.lineTo(gx + 10, pad.y - 3.5);
      ctx.lineTo(gx, pad.y - 1);
      ctx.fill();
    }
  }

  // Destructible Crates & Explosive Barrels
  for (const prop of snap.props) {
    drawProp(ctx, prop, st, time);
  }

  // Boss Arena Framing & Warp Beam
  if (snap.bossGateLocked) {
    const gateProg = Math.max(0.08, snap.bossArenaGateProgress);
    const shutterH = Math.round(490 * gateProg);
    const shutterTop = layout.floorY - shutterH;

    ctx.fillStyle = 'rgba(4, 7, 15, 0.72)';
    ctx.fillRect(camX - 160, -280, layout.arenaLeft - 18 - (camX - 160), 1240);
    ctx.fillRect(layout.arenaRight + 18, -280, camX + viewW + 180 - (layout.arenaRight + 18), 1240);

    for (const bx of [layout.arenaLeft - 18, layout.arenaRight]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, shutterTop, 18, shutterH);
      ctx.fillStyle = st.accentHex;
      for (let sy = shutterTop + 12; sy < layout.floorY - 12; sy += 32) {
        ctx.fillRect(bx + 3, sy, 12, 14);
      }
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, shutterTop, 18, shutterH);
    }

    if (snap.bossIntroTimer > 0 && snap.boss) {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(snap.bossIntroTimer * 18) * 0.12;
      ctx.fillStyle = st.accentHex;
      ctx.fillRect(snap.boss.x - 28, -140, 56, layout.floorY + 140);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(snap.boss.x - 10, -140, 20, layout.floorY + 140);
      ctx.restore();
    }
  } else {
    // Open upper gate shutter beacon
    ctx.save();
    ctx.fillStyle = st.accentHex;
    ctx.shadowColor = st.accentHex;
    ctx.shadowBlur = 14;
    ctx.fillRect(layout.gateX, 175, 18, 124);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(layout.gateX, 175, 18, 124);
    ctx.restore();
  }

  // 4. Pseudo-3D Spinning Rings
  for (const r of snap.rings) {
    if (r.collected) continue;
    const bob = Math.sin(time * 5 + r.id) * 3.5;
    const spinRx = Math.max(2.6, Math.abs(Math.cos(time * 4.2 + r.id * 0.6)) * 9.5);
    ctx.save();
    ctx.translate(r.x, r.y + bob);
    ctx.strokeStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 9;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, spinRx, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Drops with radial halos
  for (const d of snap.drops) {
    const bob = Math.sin(d.bobPhase) * 3.5;
    const col =
      d.kind === 'weapon_up'
        ? '#38bdf8'
        : d.kind === 'health_pack' || d.kind === 'mega_heal'
          ? '#4ade80'
          : '#facc15';
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#09090b';
    ctx.fillText(d.kind === 'weapon_up' ? 'W+' : d.kind === 'speed_ring' ? '★' : '+', 0, 3.5);
    ctx.restore();
  }

  // 6. Glossy Slimes with tracking eyes
  for (const s of snap.slimes) {
    const squash = Math.sin(s.wobblePhase) * 0.14;
    const rx = s.radius * (1.08 + squash);
    const ry = s.radius * (0.94 - squash);
    const lookDir = snap.px >= s.x ? 1 : -1;

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 1, rx * 0.9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = s.hitFlash > 0 ? '#ffffff' : s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - rx, s.y);
    ctx.bezierCurveTo(s.x - rx, s.y - ry * 1.4, s.x + rx, s.y - ry * 1.4, s.x + rx, s.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = s.kind === 'spitter' && s.shootTimer < 0.6 ? '#fde047' : '#09090b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(s.x - rx * 0.34, s.y - ry * 0.78, rx * 0.22, ry * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Tracking eyes
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(s.x - rx * 0.22 + lookDir * 2, s.y - ry * 0.45, 2.5, 0, Math.PI * 2);
    ctx.arc(s.x + rx * 0.32 + lookDir * 2, s.y - ry * 0.45, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Giant slime crown spike
    if (s.kind === 'giant') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(s.x - 9, s.y - ry * 1.02);
      ctx.lineTo(s.x, s.y - ry * 1.42);
      ctx.lineTo(s.x + 9, s.y - ry * 1.02);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Boss Rig
  if (snap.boss && snap.boss.hp > 0) {
    drawBoss(ctx, snap.boss, st, time);
  }

  // 7.5 PB Ghost Replay Silhouette
  if (snap.pbGhost && !snap.bossDefeated) {
    const gf = interpolateGhostAtTime(snap.pbGhost.frames, snap.stageElapsedSec);
    if (gf) {
      ctx.save();
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.fillRect(gf.x - 8, gf.y - 32, 16, 20);
      ctx.beginPath();
      ctx.arc(gf.x, gf.y - 40, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 0.78;
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('PB', gf.x, gf.y - 54);
      ctx.restore();
    }
  }

  // 8. Hero
  drawHero(ctx, snap);

  // 9. Trailing Plasma Projectiles
  for (const p of snap.projectiles) {
    ctx.save();
    const len = p.charged ? 42 : 22;
    const tx = p.x - Math.sign(p.vx || 1) * len;
    const trail = ctx.createLinearGradient(p.x, p.y, tx, p.y);
    trail.addColorStop(0, p.color);
    trail.addColorStop(1, 'transparent');
    ctx.strokeStyle = trail;
    ctx.lineWidth = p.radius * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(tx, p.y);
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.charged ? 18 : 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // 10. Particles (rings, tumbling shards & sparks)
  for (const pt of snap.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.ring) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4 * a;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shard) {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot ?? 0);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size);
      ctx.lineTo(pt.size * 0.7, pt.size * 0.25);
      ctx.lineTo(-pt.size * 0.5, pt.size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.restore();
  }

  // 11. Floating Callouts
  ctx.textAlign = 'center';
  for (const c of snap.callouts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(c.text, c.x + 1, c.y + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }

  ctx.restore();
}
