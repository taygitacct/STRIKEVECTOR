import {
  interpolateGhostAtTime,
  type CollectibleRing,
  type CrumbleBridge,
  type MegaSonicHeroSpec,
  type MegaSonicStageDef,
  type SideScrollDropKind,
  type StageGhostRecord,
  type StageLayout,
} from './sideScrollLogic';
import {
  drawBespokeBossSprite,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';
import {
  buildStageSetDressing,
  drawStageBackdrop,
  drawStageForegroundProps,
  drawStageGround,
  drawStagePlatform,
  drawStageSetProps,
  drawStageWeather,
  resolveStageArtTheme,
  type StageArtTheme,
} from './sideScrollStageArt';
import {
  drawBespokeHero,
  drawHeroAfterimage,
  drawHeroGhost,
} from './sideScrollHeroSprites';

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
  camY?: number;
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
  onGrindRail?: boolean;
  isSkidding?: boolean;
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
  weaponLevel?: number;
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
  reducedFlashing?: boolean;
}


function drawHero(
  ctx: CanvasRenderingContext2D,
  snap: SideScrollRenderSnapshot,
  mattePaper: boolean,
): void {
  // Fading silhouette afterimages matching the actual hero rig
  for (const ai of snap.afterimages) {
    drawHeroAfterimage(
      ctx,
      snap.hero.id,
      ai.x,
      ai.y,
      ai.facing,
      ai.color,
      ai.alpha * (mattePaper ? 0.35 : 0.55),
      ai.spinning,
    );
  }

  drawBespokeHero(ctx, {
    hero: snap.hero,
    x: snap.px,
    y: snap.py,
    vx: snap.pvx,
    vy: snap.pvy,
    facing: snap.facing,
    grounded: snap.grounded,
    isFlying: snap.isFlying,
    onGrindRail: snap.onGrindRail,
    isSkidding: snap.isSkidding,
    walkCycle: snap.walkCycle,
    squashX: snap.squashX,
    squashY: snap.squashY,
    leanAngle: snap.leanAngle,
    time: snap.time,
    invulnTimer: snap.invulnTimer,
    hurtFlashTimer: snap.hurtFlashTimer,
    chargeTimer: snap.chargeTimer,
    spinDashTimer: snap.spinDashTimer,
    speedBoostTimer: snap.speedBoostTimer,
    recoilTimer: snap.recoilTimer,
    weaponLevel: snap.weaponLevel ?? 1,
    transformTier: snap.transformTier,
    transformBeamTimer: snap.transformBeamTimer,
    ringBank: snap.ringBank,
    activeStolenColor: snap.activeStolenColor,
    bossDefeated: snap.bossDefeated,
    mattePaper,
    reducedFlashing: snap.reducedFlashing,
  });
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

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: RenderProp,
  stage: MegaSonicStageDef,
  theme: StageArtTheme,
  time: number,
): void {
  if (prop.broken) return;
  const dmgRatio = 1 - Math.max(0, prop.hp / Math.max(1, prop.maxHp));
  const shakeX = prop.shakeTimer > 0 ? Math.sin(time * 85) * 4 * (prop.shakeTimer / 0.2) : 0;
  const flash = prop.flashTimer > 0;
  const matte = theme.mattePaper;

  ctx.save();
  ctx.translate(prop.x + prop.w * 0.5 + shakeX, prop.y + prop.h * 0.5);
  const hw = prop.w * 0.5;
  const hh = prop.h * 0.5;

  // Ground contact shadow
  ctx.fillStyle = matte ? 'rgba(0,0,0,0.22)' : 'rgba(2, 6, 23, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, hh + 1, hw * 0.95, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (prop.kind === 'crate') {
    const isWood =
      theme.variant === 'green_hill' ||
      theme.variant === 'kingdom_wilds' ||
      theme.variant === 'emerald_wilds' ||
      theme.variant === 'snow_village' ||
      matte;
    const baseFill = flash ? '#ffffff' : isWood ? (matte ? '#a87c52' : '#92400e') : '#1e293b';
    const trimFill = flash ? '#ffffff' : isWood ? (matte ? '#c9a176' : '#b45309') : stage.accentHex;
    ctx.fillStyle = baseFill;
    ctx.fillRect(-hw, -hh, prop.w, prop.h);
    // Horizontal plank slats or steel recess
    ctx.fillStyle = flash ? '#ffffff' : isWood ? (matte ? '#855f3b' : '#78350f') : '#0f172a';
    ctx.fillRect(-hw + 4, -hh + 6, prop.w - 8, prop.h - 12);
    if (isWood) {
      for (let py = -hh + 10; py < hh - 8; py += 9) {
        ctx.fillStyle = flash ? '#ffffff' : matte ? '#9c7148' : '#a16207';
        ctx.fillRect(-hw + 4, py, prop.w - 8, 6);
      }
    }
    // Cross brace & corner rivets
    ctx.strokeStyle = trimFill;
    ctx.lineWidth = matte ? 2.5 : 2.2;
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);
    ctx.beginPath();
    ctx.moveTo(-hw + 5, -hh + 5);
    ctx.lineTo(hw - 5, hh - 5);
    ctx.moveTo(hw - 5, -hh + 5);
    ctx.lineTo(-hw + 5, hh - 5);
    ctx.stroke();
    // Glowing core badge (flat diamond for matte South Park)
    ctx.fillStyle = flash ? '#ffffff' : isWood && matte ? '#d9534f' : isWood ? '#facc15' : '#34d399';
    ctx.fillRect(-5, -5, 10, 10);
    if (matte) {
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-hw, -hh, prop.w, prop.h);
    }
  } else {
    ctx.fillStyle = flash ? '#ffffff' : matte ? '#8f2d28' : '#7f1d1d';
    ctx.strokeStyle = flash ? '#fef08a' : matte ? theme.outline : '#fb923c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, prop.w, prop.h, 6);
    ctx.fill();
    ctx.stroke();
    // Iron containment hoops
    ctx.fillStyle = matte ? '#4b5563' : '#334155';
    ctx.fillRect(-hw + 1, -hh + 6, prop.w - 2, 5);
    ctx.fillRect(-hw + 1, hh - 11, prop.w - 2, 5);
    if (!matte) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-hw + 5, -hh + 3, 5, prop.h - 6);
    }
    ctx.fillStyle = matte ? '#e8b948' : '#fde047';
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
  const calm = Boolean(snap.reducedFlashing);
  const theme = resolveStageArtTheme(st);
  const matte = theme.mattePaper;
  const setPlan = buildStageSetDressing(st, layout);

  // 1. Multi-layer biome parallax sky, landmarks, towns & horizons
  drawStageBackdrop(ctx, st, theme, camX, w, h, time, calm);

  ctx.save();
  ctx.scale(worldScale, worldScale);
  const viewW = w / worldScale;
  const viewH = h / worldScale;
  const offsetY =
    typeof snap.camY === 'number' ? -snap.camY : Math.max(0, viewH - 640);
  ctx.translate(-camX + shakeX, offsetY + shakeY);

  // 1.5 Mid-ground village houses, windmills, palm groves, cathedrals, waterfalls & arena arches
  drawStageSetProps(ctx, setPlan, theme, layout.floorY, camX, viewW, time, calm, 'mid');

  // 1.75 Ground-line near props (streetlamps, benches, fences, wildflowers, braziers, snowmen)
  drawStageSetProps(ctx, setPlan, theme, layout.floorY, camX, viewW, time, calm, 'near');

  // 2. Cached biome-textured ground deck with overhanging grass/snow/steel/paper caps
  drawStageGround(ctx, theme, layout.floorY, layout.stageWidth, camX, viewW);

  // 3. Architectural platforms with support pillars/trusses/icicles
  for (const plat of layout.platforms) {
    if (plat.x + plat.w < camX - 120 || plat.x > camX + viewW + 120) continue;
    drawStagePlatform(ctx, plat, theme, layout.floorY);
  }

  // Grind rails with stanchion collars & moving energy pulse (calm-gated)
  for (const rail of layout.grindRails) {
    const stanchionH = Math.max(0, layout.floorY - (rail.y + 9));
    ctx.fillStyle = matte ? '#4a5568' : '#1e293b';
    ctx.fillRect(rail.x + 8, rail.y + 9, 6, stanchionH);
    ctx.fillRect(rail.x + rail.w - 14, rail.y + 9, 6, stanchionH);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(rail.x, rail.y + 3, rail.w, 6);
    ctx.fillStyle = rail.color;
    ctx.fillRect(rail.x, rail.y, rail.w, 4);
    if (!calm && !matte) {
      const pulseX = rail.x + ((time * 240) % Math.max(10, rail.w));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pulseX, rail.y - 1, Math.min(26, rail.x + rail.w - pulseX), 6);
    }
    ctx.fillStyle = matte ? '#1a1a1a' : '#64748b';
    ctx.fillRect(rail.x - 3, rail.y - 2, 6, 11);
    ctx.fillRect(rail.x + rail.w - 3, rail.y - 2, 6, 11);
  }

  // Crumbling bridges with timber planks, iron brackets & cracks
  for (const cb of snap.crumbleStates) {
    if (cb.state === 'gone') continue;
    const jx = cb.state === 'shaking' && !calm ? Math.sin(time * 85) * 4 : 0;
    const br = cb.bridge;
    ctx.fillStyle = cb.state === 'shaking' ? '#d97706' : '#78350f';
    ctx.fillRect(br.x + jx, br.y, br.w, br.h);
    // Plank dividers
    ctx.fillStyle = '#451a03';
    for (let px = br.x + 18; px < br.x + br.w - 4; px += 18) {
      ctx.fillRect(px + jx, br.y, 2, br.h);
    }
    ctx.strokeStyle = cb.state === 'shaking' ? '#fef08a' : '#b45309';
    ctx.lineWidth = 2;
    ctx.strokeRect(br.x + jx, br.y, br.w, br.h);
    ctx.beginPath();
    ctx.moveTo(br.x + br.w * 0.32 + jx, br.y);
    ctx.lineTo(br.x + br.w * 0.4 + jx, br.y + br.h);
    ctx.moveTo(br.x + br.w * 0.68 + jx, br.y);
    ctx.lineTo(br.x + br.w * 0.6 + jx, br.y + br.h);
    ctx.stroke();
  }

  // Animated Bounce Springs with machined base & coiled helix
  for (const sp of layout.springs) {
    const coil = calm ? 0 : Math.sin(time * 5 + sp.x * 0.03) * 1.4;
    ctx.fillStyle = '#334155';
    ctx.fillRect(sp.x - 16, sp.y - 4, 32, 4);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sp.x - 9, sp.y - 4);
    ctx.lineTo(sp.x + 9, sp.y - 8 - coil * 0.5);
    ctx.lineTo(sp.x - 9, sp.y - 12 - coil);
    ctx.stroke();
    ctx.fillStyle = matte ? '#c9403c' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(sp.x - 18, sp.y - 20 - coil, 36, 9, 3);
    ctx.fill();
    ctx.fillStyle = matte ? '#e8b948' : '#facc15';
    ctx.fillRect(sp.x - 12, sp.y - 22 - coil, 24, 3);
    if (matte) {
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sp.x - 18, sp.y - 20 - coil, 36, 9);
    }
  }

  // Scrolling Neon / Hazard Boost Strips
  for (const pad of layout.boostPads) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(pad.x - 2, pad.y - 9, pad.w + 4, 9);
    ctx.strokeStyle = matte ? theme.outline : '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad.x - 2, pad.y - 9, pad.w + 4, 9);
    const shift = calm ? 0 : (time * 90) % 18;
    ctx.fillStyle = matte ? '#e8b948' : '#22d3ee';
    for (let gx = pad.x + shift; gx < pad.x + pad.w - 8; gx += 18) {
      ctx.beginPath();
      ctx.moveTo(gx, pad.y - 7);
      ctx.lineTo(gx + 10, pad.y - 4.5);
      ctx.lineTo(gx, pad.y - 2);
      ctx.fill();
    }
  }

  // Destructible Crates & Explosive Barrels
  for (const prop of snap.props) {
    drawProp(ctx, prop, st, theme, time);
  }

  // Monumental Boss Arena Framing & Warp Beam
  if (snap.bossGateLocked) {
    const gateProg = Math.max(0.08, snap.bossArenaGateProgress);
    const shutterH = Math.round(490 * gateProg);
    const shutterTop = layout.floorY - shutterH;

    ctx.fillStyle = 'rgba(4, 7, 15, 0.72)';
    ctx.fillRect(camX - 160, -280, layout.arenaLeft - 18 - (camX - 160), 1240);
    ctx.fillRect(layout.arenaRight + 18, -280, camX + viewW + 180 - (layout.arenaRight + 18), 1240);

    for (const bx of [layout.arenaLeft - 24, layout.arenaRight]) {
      ctx.fillStyle = matte ? '#4b5563' : '#0f172a';
      ctx.fillRect(bx, shutterTop, 24, shutterH);
      ctx.fillStyle = theme.accent;
      for (let sy = shutterTop + 14; sy < layout.floorY - 14; sy += 34) {
        ctx.fillRect(bx + 4, sy, 16, 12);
      }
      // Crown cap
      ctx.fillStyle = matte ? '#374151' : '#334155';
      ctx.fillRect(bx - 5, shutterTop - 10, 34, 12);
      ctx.strokeStyle = matte ? theme.outline : '#f8fafc';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, shutterTop, 24, shutterH);
    }

    if (snap.bossIntroTimer > 0 && snap.boss && !calm) {
      ctx.save();
      ctx.globalAlpha = 0.24 + Math.sin(snap.bossIntroTimer * 18) * 0.1;
      ctx.fillStyle = theme.accent;
      ctx.fillRect(snap.boss.x - 28, -140, 56, layout.floorY + 140);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(snap.boss.x - 10, -140, 20, layout.floorY + 140);
      ctx.restore();
    }
  } else {
    // Ornate Boss Gate Archway & Beacon
    ctx.save();
    const gx = layout.gateX;
    // Outer stone/steel portal frame
    ctx.fillStyle = matte ? '#5b6169' : '#1e293b';
    ctx.fillRect(gx - 10, 152, 38, 172);
    ctx.fillStyle = matte ? '#3f454d' : '#334155';
    ctx.fillRect(gx - 16, 146, 50, 12);
    ctx.fillRect(gx - 16, 316, 50, 12);
    // Glowing inner shutter door
    ctx.fillStyle = theme.accent;
    if (!matte && !calm) {
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = 14;
    }
    ctx.fillRect(gx, 170, 18, 134);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a';
    for (let ry = 186; ry < 292; ry += 22) {
      ctx.fillRect(gx + 3, ry, 12, 4);
    }
    ctx.strokeStyle = matte ? theme.outline : '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, 170, 18, 134);
    ctx.restore();
  }

  // 4. Pseudo-3D Spinning Rings
  for (const r of snap.rings) {
    if (r.collected) continue;
    const bob = calm ? 0 : Math.sin(time * 5 + r.id) * 3.5;
    const spinRx = Math.max(2.6, Math.abs(Math.cos(time * (calm ? 2.4 : 4.2) + r.id * 0.6)) * 9.5);
    ctx.save();
    ctx.translate(r.x, r.y + bob);
    ctx.strokeStyle = matte ? '#d4a62a' : '#facc15';
    if (!matte && !calm) {
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 9;
    }
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, spinRx, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Drops with radial halos (matte & calm safe)
  for (const d of snap.drops) {
    const bob = calm ? 0 : Math.sin(d.bobPhase) * 3.5;
    const col =
      d.kind === 'weapon_up'
        ? '#38bdf8'
        : d.kind === 'health_pack' || d.kind === 'mega_heal'
          ? '#4ade80'
          : '#facc15';
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    ctx.fillStyle = col;
    if (!matte && !calm) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = matte ? theme.outline : '#ffffff';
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
      drawHeroGhost(ctx, snap.hero.id, gf.x, gf.y, gf.facing ?? snap.facing);
    }
  }

  // 8. Hero (bespoke Mega Striker / Sonic Dasher rig w/ matte South Park override)
  drawHero(ctx, snap, matte);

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

  // 12. Sparse translucent foreground depth framing silhouettes (1.18x parallax)
  drawStageForegroundProps(ctx, setPlan, theme, layout.floorY, camX, viewW, time);

  ctx.restore();

  // 13. Screen-space biome atmospheric weather (snow, embers, petals, rain, digital, fireflies)
  drawStageWeather(ctx, theme, camX, w, h, time, calm);
}
