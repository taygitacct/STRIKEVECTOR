import type { FighterColorId } from './types';

export const BRAWL_WIDTH = 1280;
export const BRAWL_HEIGHT = 720;
export const BRAWL_BLAST_LEFT = -250;
export const BRAWL_BLAST_RIGHT = BRAWL_WIDTH + 250;
export const BRAWL_BLAST_TOP = -270;
export const BRAWL_BLAST_BOTTOM = BRAWL_HEIGHT + 240;
export const BRAWL_STORAGE_KEY = 'strikevector_brawl_records_v1';

export type BrawlArchetypeId = 'striker' | 'vanguard' | 'cipher' | 'nova';
export type BrawlStageId = 'vector_field' | 'final_grid' | 'sky_spires' | 'twin_pillars';
export type BrawlSlotKind = 'human' | 'cpu' | 'off';
export type BrawlCpuLevel = 'easy' | 'normal' | 'hard';
export type BrawlAttackKind =
  | 'jab'
  | 'smash_side'
  | 'smash_up'
  | 'spike_down'
  | 'special_neutral'
  | 'special_up';

export interface BrawlArchetypeDef {
  id: BrawlArchetypeId;
  name: string;
  role: string;
  weight: number; // higher = harder to launch (1.0 = normal)
  moveSpeed: number;
  jumpVel: number;
  airJumps: number;
  fallSpeed: number;
  damageMult: number;
  kbMult: number;
  recoveryBoost: number;
  summary: string;
}

export const BRAWL_ARCHETYPES: Record<BrawlArchetypeId, BrawlArchetypeDef> = {
  striker: {
    id: 'striker',
    name: 'Striker',
    role: 'All-Rounder',
    weight: 1.0,
    moveSpeed: 390,
    jumpVel: 660,
    airJumps: 1,
    fallSpeed: 1380,
    damageMult: 1.0,
    kbMult: 1.0,
    recoveryBoost: 690,
    summary: 'Balanced speed, crisp forward smash & rising uppercut.',
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    role: 'Heavy Bruiser',
    weight: 1.28,
    moveSpeed: 335,
    jumpVel: 625,
    airJumps: 1,
    fallSpeed: 1520,
    damageMult: 1.24,
    kbMult: 1.22,
    recoveryBoost: 650,
    summary: 'Hard to ring-out with crushing smash knockback.',
  },
  cipher: {
    id: 'cipher',
    name: 'Cipher',
    role: 'Rushdown',
    weight: 0.86,
    moveSpeed: 455,
    jumpVel: 690,
    airJumps: 2,
    fallSpeed: 1320,
    damageMult: 0.88,
    kbMult: 0.94,
    recoveryBoost: 720,
    summary: 'Lightning speed, extra air jump & deadly spikes.',
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    role: 'Zoner',
    weight: 0.92,
    moveSpeed: 375,
    jumpVel: 675,
    airJumps: 2,
    fallSpeed: 1180,
    damageMult: 0.96,
    kbMult: 1.04,
    recoveryBoost: 710,
    summary: 'Floaty air control, charged orbs & wide nova bursts.',
  },
};

export const BRAWL_ARCHETYPE_LIST: BrawlArchetypeDef[] = [
  BRAWL_ARCHETYPES.striker,
  BRAWL_ARCHETYPES.vanguard,
  BRAWL_ARCHETYPES.cipher,
  BRAWL_ARCHETYPES.nova,
];

export interface BrawlPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
}

export interface BrawlStageDef {
  id: BrawlStageId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  accentHex: string;
  gridColor: string;
  platforms: BrawlPlatform[];
  spawns: Array<{ x: number; y: number }>;
}

export const BRAWL_STAGES: BrawlStageDef[] = [
  {
    id: 'vector_field',
    name: 'Vector Field',
    subtitle: 'Tri-platform classic',
    skyTop: '#071124',
    skyBottom: '#132247',
    accentHex: '#38bdf8',
    gridColor: 'rgba(56, 189, 248, 0.12)',
    platforms: [
      { x: 240, y: 500, w: 800, h: 46, solid: true },
      { x: 320, y: 370, w: 185, h: 16, solid: false },
      { x: 775, y: 370, w: 185, h: 16, solid: false },
      { x: 540, y: 255, w: 200, h: 16, solid: false },
    ],
    spawns: [
      { x: 390, y: 440 },
      { x: 890, y: 440 },
      { x: 412, y: 310 },
      { x: 868, y: 310 },
    ],
  },
  {
    id: 'final_grid',
    name: 'Final Grid',
    subtitle: 'No platforms · Pure duel',
    skyTop: '#160920',
    skyBottom: '#2d123e',
    accentHex: '#e879f9',
    gridColor: 'rgba(232, 121, 249, 0.14)',
    platforms: [{ x: 210, y: 510, w: 860, h: 52, solid: true }],
    spawns: [
      { x: 370, y: 450 },
      { x: 910, y: 450 },
      { x: 550, y: 450 },
      { x: 730, y: 450 },
    ],
  },
  {
    id: 'sky_spires',
    name: 'Sky Spires',
    subtitle: 'High ledges & center void',
    skyTop: '#061918',
    skyBottom: '#0e3633',
    accentHex: '#2dd4bf',
    gridColor: 'rgba(45, 212, 191, 0.12)',
    platforms: [
      { x: 180, y: 495, w: 320, h: 40, solid: true },
      { x: 780, y: 495, w: 320, h: 40, solid: true },
      { x: 510, y: 420, w: 260, h: 16, solid: false },
      { x: 220, y: 300, w: 170, h: 16, solid: false },
      { x: 890, y: 300, w: 170, h: 16, solid: false },
    ],
    spawns: [
      { x: 320, y: 430 },
      { x: 960, y: 430 },
      { x: 305, y: 240 },
      { x: 975, y: 240 },
    ],
  },
  {
    id: 'twin_pillars',
    name: 'Twin Pillars',
    subtitle: 'Spike pit between towers',
    skyTop: '#1f0d0a',
    skyBottom: '#3c1812',
    accentHex: '#fb923c',
    gridColor: 'rgba(251, 146, 60, 0.13)',
    platforms: [
      { x: 195, y: 465, w: 345, h: 52, solid: true },
      { x: 740, y: 465, w: 345, h: 52, solid: true },
      { x: 470, y: 295, w: 340, h: 16, solid: false },
    ],
    spawns: [
      { x: 310, y: 400 },
      { x: 970, y: 400 },
      { x: 550, y: 230 },
      { x: 730, y: 230 },
    ],
  },
];

export function getBrawlStage(id: BrawlStageId): BrawlStageDef {
  return BRAWL_STAGES.find((s) => s.id === id) ?? BRAWL_STAGES[0];
}

export interface BrawlSlotConfig {
  slot: 0 | 1 | 2 | 3;
  kind: BrawlSlotKind;
  archetype: BrawlArchetypeId;
  colorId: FighterColorId;
  cpuLevel: BrawlCpuLevel;
}

export interface BrawlMatchConfig {
  stageId: BrawlStageId;
  stocks: number;
  timeLimitSeconds: number; // 0 = unlimited
  slots: [BrawlSlotConfig, BrawlSlotConfig, BrawlSlotConfig, BrawlSlotConfig];
}

export function createDefaultBrawlConfig(): BrawlMatchConfig {
  return {
    stageId: 'vector_field',
    stocks: 3,
    timeLimitSeconds: 0,
    slots: [
      { slot: 0, kind: 'human', archetype: 'striker', colorId: 'cyan', cpuLevel: 'normal' },
      { slot: 1, kind: 'cpu', archetype: 'vanguard', colorId: 'red', cpuLevel: 'normal' },
      { slot: 2, kind: 'cpu', archetype: 'cipher', colorId: 'green', cpuLevel: 'normal' },
      { slot: 3, kind: 'cpu', archetype: 'nova', colorId: 'yellow', cpuLevel: 'normal' },
    ],
  };
}

export interface BrawlInputFrame {
  moveX: number; // -1..1
  moveY: number; // -1 (up) .. +1 (down)
  jumpPressed: boolean;
  lightPressed: boolean;
  heavyPressed: boolean;
  specialPressed: boolean;
  shieldHeld: boolean;
  dodgePressed: boolean;
}

export const EMPTY_BRAWL_INPUT: BrawlInputFrame = {
  moveX: 0,
  moveY: 0,
  jumpPressed: false,
  lightPressed: false,
  heavyPressed: false,
  specialPressed: false,
  shieldHeld: false,
  dodgePressed: false,
};

export interface BrawlAttackSpec {
  kind: BrawlAttackKind;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  baseKb: number;
  kbScaling: number;
  angleDeg: number; // relative to facing (+1 right); 270 = straight down spike
  reachX: number;
  reachY: number;
  offsetX: number;
  offsetY: number;
  hitstop: number;
  isSpike?: boolean;
}

export const BRAWL_ATTACKS: Record<BrawlAttackKind, BrawlAttackSpec> = {
  jab: {
    kind: 'jab',
    startup: 0.055,
    active: 0.09,
    recovery: 0.13,
    damage: 7,
    baseKb: 195,
    kbScaling: 2.3,
    angleDeg: 28,
    reachX: 54,
    reachY: 36,
    offsetX: 34,
    offsetY: -34,
    hitstop: 0.035,
  },
  smash_side: {
    kind: 'smash_side',
    startup: 0.15,
    active: 0.11,
    recovery: 0.24,
    damage: 16,
    baseKb: 310,
    kbScaling: 5.4,
    angleDeg: 32,
    reachX: 74,
    reachY: 44,
    offsetX: 46,
    offsetY: -34,
    hitstop: 0.085,
  },
  smash_up: {
    kind: 'smash_up',
    startup: 0.12,
    active: 0.12,
    recovery: 0.23,
    damage: 14,
    baseKb: 300,
    kbScaling: 5.0,
    angleDeg: 82,
    reachX: 60,
    reachY: 72,
    offsetX: 12,
    offsetY: -66,
    hitstop: 0.075,
  },
  spike_down: {
    kind: 'spike_down',
    startup: 0.13,
    active: 0.11,
    recovery: 0.22,
    damage: 14,
    baseKb: 270,
    kbScaling: 4.8,
    angleDeg: 270,
    reachX: 58,
    reachY: 56,
    offsetX: 10,
    offsetY: -4,
    hitstop: 0.095,
    isSpike: true,
  },
  special_neutral: {
    kind: 'special_neutral',
    startup: 0.16,
    active: 0.08,
    recovery: 0.22,
    damage: 10,
    baseKb: 210,
    kbScaling: 3.1,
    angleDeg: 24,
    reachX: 0,
    reachY: 0,
    offsetX: 30,
    offsetY: -36,
    hitstop: 0.04,
  },
  special_up: {
    kind: 'special_up',
    startup: 0.05,
    active: 0.22,
    recovery: 0.25,
    damage: 11,
    baseKb: 280,
    kbScaling: 4.1,
    angleDeg: 78,
    reachX: 56,
    reachY: 68,
    offsetX: 18,
    offsetY: -48,
    hitstop: 0.06,
  },
};

export interface BrawlFighter {
  slot: 0 | 1 | 2 | 3;
  label: string;
  isCpu: boolean;
  cpuLevel: BrawlCpuLevel;
  archetype: BrawlArchetypeId;
  colorId: FighterColorId;
  hex: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  airJumpsLeft: number;
  dropThroughTimer: number;
  percent: number;
  stocks: number;
  eliminated: boolean;
  kos: number;
  spikes: number;
  damageDealt: number;
  lastHitBy: number | null;
  lastHitTimer: number;
  hitstunTimer: number;
  invulnTimer: number;
  respawnPlatformTimer: number;
  shieldHp: number;
  shielding: boolean;
  shieldBreakTimer: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  upSpecialUsed: boolean;
  attack: {
    kind: BrawlAttackKind;
    timer: number;
    hitSlots: number[];
    spawnedProj: boolean;
  } | null;
  animTime: number;
  tumbleAngle: number;
  flashTimer: number;
  aiDecisionTimer: number;
  aiTargetSlot: number | null;
}

export interface BrawlProjectile {
  id: number;
  ownerSlot: number;
  hex: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  baseKb: number;
  kbScaling: number;
  life: number;
}

export interface BrawlParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  ring?: boolean;
}

export interface BrawlBlastEffect {
  x: number;
  y: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface BrawlBanner {
  text: string;
  sub: string;
  color: string;
  life: number;
  maxLife: number;
}

export type BrawlEventKind =
  | 'hit'
  | 'heavy_hit'
  | 'spike'
  | 'jump'
  | 'double_jump'
  | 'dodge'
  | 'shield_block'
  | 'shield_break'
  | 'special'
  | 'ko'
  | 'countdown_tick'
  | 'go'
  | 'finish';

export interface BrawlState {
  stage: BrawlStageDef;
  config: BrawlMatchConfig;
  fighters: BrawlFighter[];
  projectiles: BrawlProjectile[];
  particles: BrawlParticle[];
  blasts: BrawlBlastEffect[];
  banners: BrawlBanner[];
  nextProjectileId: number;
  phase: 'countdown' | 'playing' | 'finished';
  countdownTimer: number;
  lastCountdownInt: number;
  elapsed: number;
  timeRemaining: number; // 0 if unlimited
  hitstopTimer: number;
  shakeAmp: number;
  winnerSlot: number | null;
  events: BrawlEventKind[];
}

export function computeSmashKnockback(
  percent: number,
  baseKb: number,
  kbScaling: number,
  attackerKbMult: number,
  targetWeight: number,
): number {
  const safePercent = Math.max(0, Math.min(999, percent));
  const safeWeight = Math.max(0.5, targetWeight);
  const raw =
    baseKb +
    ((safePercent / 10 + (safePercent * kbScaling) / 28) * 18.5 * attackerKbMult) / safeWeight;
  return Math.min(1850, raw);
}

const COLOR_HEX_MAP: Record<FighterColorId, string> = {
  cyan: '#38bdf8',
  red: '#f43f5e',
  green: '#10b981',
  yellow: '#facc15',
  violet: '#a855f7',
  orange: '#f97316',
};

export function createBrawlState(config: BrawlMatchConfig): BrawlState {
  const stage = getBrawlStage(config.stageId);
  const activeSlots = config.slots.filter((s) => s.kind !== 'off');
  const fighters: BrawlFighter[] = activeSlots.map((slotCfg, idx) => {
    const sp = stage.spawns[idx % stage.spawns.length];
    const arch = BRAWL_ARCHETYPES[slotCfg.archetype];
    return {
      slot: slotCfg.slot,
      label: slotCfg.kind === 'human' ? `P${slotCfg.slot + 1}` : `CPU ${slotCfg.slot + 1}`,
      isCpu: slotCfg.kind === 'cpu',
      cpuLevel: slotCfg.cpuLevel,
      archetype: slotCfg.archetype,
      colorId: slotCfg.colorId,
      hex: COLOR_HEX_MAP[slotCfg.colorId] ?? '#38bdf8',
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 0,
      facing: sp.x < BRAWL_WIDTH * 0.5 ? 1 : -1,
      grounded: false,
      coyoteTimer: 0,
      airJumpsLeft: arch.airJumps,
      dropThroughTimer: 0,
      percent: 0,
      stocks: Math.max(1, Math.min(9, config.stocks)),
      eliminated: false,
      kos: 0,
      spikes: 0,
      damageDealt: 0,
      lastHitBy: null,
      lastHitTimer: 0,
      hitstunTimer: 0,
      invulnTimer: 0.6,
      respawnPlatformTimer: 0,
      shieldHp: 100,
      shielding: false,
      shieldBreakTimer: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      upSpecialUsed: false,
      attack: null,
      animTime: idx * 0.7,
      tumbleAngle: 0,
      flashTimer: 0,
      aiDecisionTimer: 0.08 * idx,
      aiTargetSlot: null,
    };
  });

  return {
    stage,
    config,
    fighters,
    projectiles: [],
    particles: [],
    blasts: [],
    banners: [{ text: '3', sub: 'READY', color: '#38bdf8', life: 0.8, maxLife: 0.8 }],
    nextProjectileId: 1,
    phase: 'countdown',
    countdownTimer: 2.4,
    lastCountdownInt: 3,
    elapsed: 0,
    timeRemaining: config.timeLimitSeconds > 0 ? config.timeLimitSeconds : 0,
    hitstopTimer: 0,
    shakeAmp: 0,
    winnerSlot: null,
    events: ['countdown_tick'],
  };
}

function pushParticles(
  state: BrawlState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed: number,
  ring = false,
): void {
  if (ring) {
    state.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 16,
      color,
      life: 0.28,
      maxLife: 0.28,
      ring: true,
    });
  }
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.45;
    const sp = speed * (0.45 + Math.random() * 0.8);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 3 + Math.random() * 4.5,
      color,
      life: 0.24 + Math.random() * 0.26,
      maxLife: 0.5,
    });
  }
  if (state.particles.length > 260) {
    state.particles.splice(0, state.particles.length - 260);
  }
}

function pushBanner(state: BrawlState, text: string, sub: string, color: string, life = 1.0): void {
  state.banners.push({ text, sub, color, life, maxLife: life });
  if (state.banners.length > 4) state.banners.shift();
}

export function computeCpuBrawlInput(state: BrawlState, f: BrawlFighter): BrawlInputFrame {
  const input: BrawlInputFrame = { ...EMPTY_BRAWL_INPUT };
  if (f.eliminated || f.shieldBreakTimer > 0) return input;

  // Recover to stage center if off-stage or low.
  const mainDeck = state.stage.platforms.filter((p) => p.solid);
  const nearestDeck =
    mainDeck.reduce<BrawlPlatform | null>((best, p) => {
      if (!best) return p;
      const dBest = Math.abs(best.x + best.w * 0.5 - f.x);
      const dCurr = Math.abs(p.x + p.w * 0.5 - f.x);
      return dCurr < dBest ? p : best;
    }, null) ?? state.stage.platforms[0];

  const deckCenterX = nearestDeck.x + nearestDeck.w * 0.5;
  const offLeft = f.x < nearestDeck.x + 28;
  const offRight = f.x > nearestDeck.x + nearestDeck.w - 28;
  const belowDeck = f.y > nearestDeck.y + 18;

  if (!f.grounded && (belowDeck || (offLeft && f.x < nearestDeck.x - 40) || (offRight && f.x > nearestDeck.x + nearestDeck.w + 40))) {
    input.moveX = f.x < deckCenterX ? 1 : -1;
    input.moveY = -1;
    if (f.vy > 80 && f.airJumpsLeft > 0) {
      input.jumpPressed = true;
    } else if (f.vy > 110 && f.airJumpsLeft === 0 && !f.upSpecialUsed && f.y > nearestDeck.y - 25) {
      input.specialPressed = true;
    }
    return input;
  }

  // Pick nearest living enemy.
  let target: BrawlFighter | null = null;
  let bestDist = Infinity;
  for (const other of state.fighters) {
    if (other.slot === f.slot || other.eliminated) continue;
    const d = Math.hypot(other.x - f.x, other.y - f.y);
    if (d < bestDist) {
      bestDist = d;
      target = other;
    }
  }
  if (!target) return input;

  const dx = target.x - f.x;
  const dy = target.y - f.y;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const aggr = f.cpuLevel === 'hard' ? 0.92 : f.cpuLevel === 'normal' ? 0.65 : 0.35;

  if (absX > 66) {
    input.moveX = dx > 0 ? 1 : -1;
  } else {
    input.moveX = dx >= 0 ? 0.35 : -0.35;
  }

  // Navigate vertically.
  if (dy < -85 && f.grounded && Math.random() < 0.14 + aggr * 0.12) {
    input.jumpPressed = true;
  } else if (dy > 75 && f.grounded && Math.random() < 0.08) {
    input.moveY = 1;
  }

  // Defensive shield/dodge when enemy attacks nearby.
  if (
    target.attack &&
    absX < 105 &&
    absY < 75 &&
    f.hitstunTimer <= 0 &&
    Math.random() < (f.cpuLevel === 'hard' ? 0.45 : f.cpuLevel === 'normal' ? 0.22 : 0.08)
  ) {
    if (f.grounded) input.shieldHeld = true;
    else input.dodgePressed = true;
    return input;
  }

  // Attacks.
  if (absX < 84 && absY < 72 && Math.random() < 0.12 + aggr * 0.16) {
    if (!f.grounded && dy > 25 && f.cpuLevel !== 'easy' && Math.random() < 0.38) {
      input.moveY = 1;
      input.heavyPressed = true;
    } else if (target.percent >= 72 && Math.random() < 0.45 + aggr * 0.2) {
      if (dy < -36) input.moveY = -1;
      input.heavyPressed = true;
    } else {
      input.lightPressed = true;
    }
  } else if (absX > 180 && absX < 460 && absY < 80 && f.grounded && Math.random() < 0.015 + aggr * 0.025) {
    input.moveY = 0;
    input.specialPressed = true;
  }

  return input;
}

function getActiveHitbox(f: BrawlFighter): { x: number; y: number; rx: number; ry: number; spec: BrawlAttackSpec } | null {
  if (!f.attack) return null;
  const spec = BRAWL_ATTACKS[f.attack.kind];
  if (spec.reachX <= 0) return null;
  if (f.attack.timer < spec.startup || f.attack.timer > spec.startup + spec.active) return null;
  return {
    x: f.x + f.facing * spec.offsetX,
    y: f.y + spec.offsetY,
    rx: spec.reachX * 0.55,
    ry: spec.reachY * 0.55,
    spec,
  };
}

function applyHit(
  state: BrawlState,
  attacker: BrawlFighter | null,
  target: BrawlFighter,
  damage: number,
  baseKb: number,
  kbScaling: number,
  angleDeg: number,
  hitstop: number,
  color: string,
  isSpike = false,
): void {
  if (target.eliminated || target.invulnTimer > 0 || target.dodgeTimer > 0) return;

  // Shield check.
  if (target.shielding && target.grounded) {
    target.shieldHp -= damage * 2.4;
    state.events.push('shield_block');
    pushParticles(state, target.x, target.y - 34, target.hex, 5, 160);
    if (target.shieldHp <= 0) {
      target.shieldHp = 0;
      target.shielding = false;
      target.shieldBreakTimer = 2.6;
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.14);
      state.shakeAmp = Math.max(state.shakeAmp, 14);
      state.events.push('shield_break');
      pushBanner(state, 'SHIELD BREAK!', target.label, '#facc15', 1.1);
      pushParticles(state, target.x, target.y - 34, '#facc15', 16, 360, true);
    }
    return;
  }

  const archAtt = attacker ? BRAWL_ARCHETYPES[attacker.archetype] : BRAWL_ARCHETYPES.striker;
  const archTgt = BRAWL_ARCHETYPES[target.archetype];
  const dmg = Math.max(1, Math.round(damage * (attacker ? archAtt.damageMult : 1)));
  target.percent = Math.min(999, target.percent + dmg);
  target.lastHitBy = attacker ? attacker.slot : target.lastHitBy;
  target.lastHitTimer = 6.0;
  if (attacker) {
    attacker.damageDealt += dmg;
  }

  const kb = computeSmashKnockback(
    target.percent,
    baseKb,
    kbScaling,
    attacker ? archAtt.kbMult : 1,
    archTgt.weight,
  );
  const rad = (angleDeg * Math.PI) / 180;
  const dirX = attacker ? (target.x >= attacker.x ? 1 : -1) : target.vx >= 0 ? -1 : 1;
  const launchVx = Math.cos(rad) * kb * (Math.abs(Math.cos(rad)) < 0.08 ? 0.15 : dirX);
  const launchVy = -Math.sin(rad) * kb;

  target.vx = launchVx;
  target.vy = launchVy;
  target.grounded = false;
  target.attack = null;
  target.shielding = false;
  target.respawnPlatformTimer = 0;
  target.hitstunTimer = Math.min(1.05, 0.16 + kb / 1450);
  target.flashTimer = 0.18;

  state.hitstopTimer = Math.max(state.hitstopTimer, hitstop + (isSpike ? 0.04 : 0));
  state.shakeAmp = Math.max(state.shakeAmp, isSpike ? 16 : kb > 720 ? 13 : kb > 420 ? 8 : 4);

  if (isSpike && attacker) {
    attacker.spikes += 1;
    state.events.push('spike');
    pushBanner(state, 'SPIKE!', `${attacker.label} METEOR`, '#facc15', 0.85);
    pushParticles(state, target.x, target.y - 30, '#facc15', 18, 420, true);
  } else if (dmg >= 13 || kb >= 620) {
    state.events.push('heavy_hit');
    pushParticles(state, target.x, target.y - 32, color, 14, 340, true);
  } else {
    state.events.push('hit');
    pushParticles(state, target.x, target.y - 32, '#f8fafc', 7, 220);
  }
}

function handleRingOut(state: BrawlState, f: BrawlFighter): void {
  const angle = Math.atan2(BRAWL_HEIGHT * 0.5 - f.y, BRAWL_WIDTH * 0.5 - f.x);
  const clampX = Math.max(40, Math.min(BRAWL_WIDTH - 40, f.x));
  const clampY = Math.max(40, Math.min(BRAWL_HEIGHT - 40, f.y));
  state.blasts.push({
    x: clampX,
    y: clampY,
    angle,
    color: f.hex,
    life: 0.55,
    maxLife: 0.55,
  });
  pushParticles(state, clampX, clampY, f.hex, 24, 520, true);
  state.hitstopTimer = Math.max(state.hitstopTimer, 0.12);
  state.shakeAmp = Math.max(state.shakeAmp, 18);
  state.events.push('ko');

  if (f.lastHitBy !== null && f.lastHitTimer > 0) {
    const killer = state.fighters.find((other) => other.slot === f.lastHitBy);
    if (killer && killer.slot !== f.slot) killer.kos += 1;
  }

  f.stocks -= 1;
  f.percent = 0;
  f.vx = 0;
  f.vy = 0;
  f.attack = null;
  f.hitstunTimer = 0;
  f.shielding = false;
  f.shieldHp = 100;
  f.shieldBreakTimer = 0;
  f.upSpecialUsed = false;
  f.lastHitBy = null;
  f.lastHitTimer = 0;

  if (f.stocks <= 0) {
    f.eliminated = true;
    pushBanner(state, 'OUT!', f.label, f.hex, 1.0);
  } else {
    f.x = BRAWL_WIDTH * 0.5 + (f.slot - 1.5) * 60;
    f.y = 140;
    f.invulnTimer = 2.4;
    f.respawnPlatformTimer = 2.4;
    f.airJumpsLeft = BRAWL_ARCHETYPES[f.archetype].airJumps;
    pushBanner(state, 'KO!', `${f.stocks} ${f.stocks === 1 ? 'STOCK' : 'STOCKS'}`, f.hex, 0.9);
  }

  checkMatchWinner(state);
}

function checkMatchWinner(state: BrawlState): void {
  if (state.phase === 'finished') return;
  const alive = state.fighters.filter((f) => !f.eliminated);
  if (alive.length <= 1) {
    state.phase = 'finished';
    state.winnerSlot = alive[0]?.slot ?? null;
    state.events.push('finish');
    pushBanner(
      state,
      'GAME!',
      alive[0] ? `${alive[0].label} WINS` : 'DRAW',
      alive[0]?.hex ?? '#facc15',
      3.0,
    );
  }
}

export function stepBrawlState(
  state: BrawlState,
  inputsBySlot: Partial<Record<number, BrawlInputFrame>>,
  rawDt: number,
): void {
  state.events = [];
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  // Visual decay always runs.
  state.shakeAmp = Math.max(0, state.shakeAmp - dt * 44);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.ring) {
      p.size += dt * 290;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.blasts.length - 1; i >= 0; i--) {
    state.blasts[i].life -= dt;
    if (state.blasts[i].life <= 0) state.blasts.splice(i, 1);
  }
  for (let i = state.banners.length - 1; i >= 0; i--) {
    state.banners[i].life -= dt;
    if (state.banners[i].life <= 0) state.banners.splice(i, 1);
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  if (state.phase === 'countdown') {
    state.countdownTimer -= dt;
    const countInt = Math.ceil(state.countdownTimer / 0.8);
    if (countInt !== state.lastCountdownInt && countInt > 0 && countInt <= 3) {
      state.lastCountdownInt = countInt;
      state.events.push('countdown_tick');
      pushBanner(state, `${countInt}`, 'READY', '#38bdf8', 0.72);
    }
    if (state.countdownTimer <= 0) {
      state.phase = 'playing';
      state.events.push('go');
      pushBanner(state, 'BRAWL!', 'FIGHT!', '#facc15', 0.85);
    }
    return;
  }

  if (state.phase === 'finished') return;

  state.elapsed += dt;
  if (state.timeRemaining > 0) {
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining === 0) {
      const alive = state.fighters.filter((f) => !f.eliminated);
      alive.sort((a, b) => b.stocks - a.stocks || a.percent - b.percent || b.kos - a.kos);
      state.phase = 'finished';
      state.winnerSlot = alive[0]?.slot ?? null;
      state.events.push('finish');
      pushBanner(state, 'TIME!', alive[0] ? `${alive[0].label} WINS` : 'DRAW', alive[0]?.hex ?? '#facc15', 3.0);
      return;
    }
  }

  // Fighter step.
  for (const f of state.fighters) {
    if (f.eliminated) continue;
    const arch = BRAWL_ARCHETYPES[f.archetype];
    const input = f.isCpu ? computeCpuBrawlInput(state, f) : (inputsBySlot[f.slot] ?? EMPTY_BRAWL_INPUT);

    f.animTime += dt;
    f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    f.hitstunTimer = Math.max(0, f.hitstunTimer - dt);
    f.dodgeTimer = Math.max(0, f.dodgeTimer - dt);
    f.dodgeCooldown = Math.max(0, f.dodgeCooldown - dt);
    f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
    f.flashTimer = Math.max(0, f.flashTimer - dt);
    f.lastHitTimer = Math.max(0, f.lastHitTimer - dt);

    if (f.respawnPlatformTimer > 0) {
      f.respawnPlatformTimer = Math.max(0, f.respawnPlatformTimer - dt);
      f.vx = 0;
      f.vy = 0;
      if (
        Math.abs(input.moveX) > 0.25 ||
        input.jumpPressed ||
        input.lightPressed ||
        input.heavyPressed ||
        input.specialPressed
      ) {
        f.respawnPlatformTimer = 0;
      } else {
        continue;
      }
    }

    if (f.shieldBreakTimer > 0) {
      f.shieldBreakTimer = Math.max(0, f.shieldBreakTimer - dt);
      f.shielding = false;
      if (f.shieldBreakTimer === 0) f.shieldHp = 50;
    }

    const canAct = f.hitstunTimer <= 0 && f.shieldBreakTimer <= 0 && f.dodgeTimer <= 0;

    // Facing.
    if (canAct && !f.attack && Math.abs(input.moveX) > 0.15) {
      f.facing = input.moveX > 0 ? 1 : -1;
    }

    // Shield / air-dodge.
    if (canAct && !f.attack && input.dodgePressed && f.dodgeCooldown <= 0) {
      f.dodgeTimer = 0.22;
      f.dodgeCooldown = 0.62;
      f.invulnTimer = Math.max(f.invulnTimer, 0.2);
      if (!f.grounded) {
        f.vx = input.moveX * 420;
        f.vy = input.moveY * 260;
      }
      state.events.push('dodge');
      pushParticles(state, f.x, f.y - 30, f.hex, 5, 130);
    }
    f.shielding = canAct && !f.attack && f.grounded && input.shieldHeld && f.shieldHp > 8;
    if (f.shielding) {
      f.shieldHp = Math.max(0, f.shieldHp - dt * 16);
      f.vx *= 0.8;
    } else {
      f.shieldHp = Math.min(100, f.shieldHp + dt * 14);
    }

    // Attacks.
    if (canAct && !f.attack && !f.shielding) {
      if (input.specialPressed) {
        if (input.moveY < -0.35 && !f.upSpecialUsed) {
          f.attack = { kind: 'special_up', timer: 0, hitSlots: [], spawnedProj: false };
          f.upSpecialUsed = true;
          f.vy = -arch.recoveryBoost;
          f.vx = input.moveX * 260;
          f.grounded = false;
          state.events.push('special');
          pushParticles(state, f.x, f.y - 20, f.hex, 10, 260);
        } else {
          f.attack = { kind: 'special_neutral', timer: 0, hitSlots: [], spawnedProj: false };
          state.events.push('special');
        }
      } else if (input.heavyPressed) {
        const kind: BrawlAttackKind =
          !f.grounded && input.moveY > 0.35
            ? 'spike_down'
            : input.moveY < -0.35
              ? 'smash_up'
              : 'smash_side';
        f.attack = { kind, timer: 0, hitSlots: [], spawnedProj: false };
        if (kind === 'smash_side' && f.grounded) {
          f.vx += f.facing * 120;
        }
      } else if (input.lightPressed) {
        const kind: BrawlAttackKind =
          !f.grounded && input.moveY > 0.35
            ? 'spike_down'
            : input.moveY < -0.35
              ? 'smash_up'
              : 'jab';
        f.attack = { kind, timer: 0, hitSlots: [], spawnedProj: false };
      }
    }

    // Active attack progression.
    if (f.attack) {
      const spec = BRAWL_ATTACKS[f.attack.kind];
      f.attack.timer += dt;
      if (f.attack.kind === 'special_neutral' && !f.attack.spawnedProj && f.attack.timer >= spec.startup) {
        f.attack.spawnedProj = true;
        state.projectiles.push({
          id: state.nextProjectileId++,
          ownerSlot: f.slot,
          hex: f.hex,
          x: f.x + f.facing * spec.offsetX,
          y: f.y + spec.offsetY,
          vx: f.facing * (f.archetype === 'nova' ? 680 : 590),
          vy: 0,
          radius: f.archetype === 'nova' ? 16 : 12,
          damage: spec.damage,
          baseKb: spec.baseKb,
          kbScaling: spec.kbScaling,
          life: 1.5,
        });
        pushParticles(state, f.x + f.facing * 28, f.y - 34, f.hex, 7, 190);
      }
      if (f.attack.timer >= spec.startup + spec.active + spec.recovery) {
        f.attack = null;
      }
    }

    // Movement.
    if (canAct && !f.shielding) {
      const moveFactor = f.attack ? (f.grounded ? 0.25 : 0.6) : 1.0;
      const targetVx = input.moveX * arch.moveSpeed * moveFactor;
      const accel = f.grounded ? 2700 : 1650;
      if (Math.abs(targetVx - f.vx) <= accel * dt) f.vx = targetVx;
      else f.vx += Math.sign(targetVx - f.vx) * accel * dt;

      if (input.moveY > 0.6 && f.grounded) {
        f.dropThroughTimer = 0.22;
      }

      if (input.jumpPressed) {
        if (f.grounded || f.coyoteTimer > 0) {
          f.vy = -arch.jumpVel;
          f.grounded = false;
          f.coyoteTimer = 0;
          state.events.push('jump');
          pushParticles(state, f.x, f.y, '#e2e8f0', 5, 110);
        } else if (f.airJumpsLeft > 0) {
          f.airJumpsLeft -= 1;
          f.vy = -arch.jumpVel * 0.94;
          f.vx = Math.abs(input.moveX) > 0.15 ? input.moveX * arch.moveSpeed * 0.9 : f.vx;
          state.events.push('double_jump');
          pushParticles(state, f.x, f.y, f.hex, 7, 150, true);
        }
      }
    } else if (f.hitstunTimer > 0) {
      f.vx *= 0.985;
      f.tumbleAngle += dt * (f.vx >= 0 ? 12 : -12);
    }

    // Gravity & fast-fall.
    const fastFall = !f.grounded && input.moveY > 0.6 && f.vy > 0 && f.hitstunTimer <= 0;
    f.vy += arch.fallSpeed * (fastFall ? 1.55 : 1.0) * dt;
    f.vy = Math.min(fastFall ? 960 : 760, f.vy);

    const prevY = f.y;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    // Platform collisions (one-way landing on top).
    const wasGrounded = f.grounded;
    f.grounded = false;
    if (f.vy >= 0) {
      for (const p of state.stage.platforms) {
        if (!p.solid && f.dropThroughTimer > 0) continue;
        if (f.x >= p.x - 16 && f.x <= p.x + p.w + 16 && prevY <= p.y + 14 && f.y >= p.y) {
          f.y = p.y;
          f.vy = 0;
          f.grounded = true;
          f.airJumpsLeft = arch.airJumps;
          f.upSpecialUsed = false;
          f.tumbleAngle = 0;
          break;
        }
      }
    }
    if (wasGrounded && !f.grounded && f.vy >= 0) {
      f.coyoteTimer = 0.09;
    } else if (f.grounded) {
      f.coyoteTimer = 0.09;
    } else {
      f.coyoteTimer = Math.max(0, f.coyoteTimer - dt);
    }

    // High-percent launch smoke trails.
    if (f.hitstunTimer > 0 && Math.hypot(f.vx, f.vy) > 360 && Math.random() < 0.7) {
      state.particles.push({
        x: f.x,
        y: f.y - 30,
        vx: -f.vx * 0.08,
        vy: -f.vy * 0.08,
        size: f.percent >= 100 ? 7 : 5,
        color: f.percent >= 120 ? '#fb7185' : '#e2e8f0',
        life: 0.24,
        maxLife: 0.24,
      });
    }

    // Blast-zone ring-out check.
    if (
      f.x < BRAWL_BLAST_LEFT ||
      f.x > BRAWL_BLAST_RIGHT ||
      f.y < BRAWL_BLAST_TOP ||
      f.y > BRAWL_BLAST_BOTTOM
    ) {
      handleRingOut(state, f);
    }
  }

  // Melee hit resolution.
  for (const attacker of state.fighters) {
    if (attacker.eliminated || !attacker.attack) continue;
    const hb = getActiveHitbox(attacker);
    if (!hb) continue;
    for (const target of state.fighters) {
      if (target.slot === attacker.slot || target.eliminated) continue;
      if (attacker.attack.hitSlots.includes(target.slot)) continue;
      const dx = Math.abs(target.x - hb.x);
      const dy = Math.abs(target.y - 32 - hb.y);
      if (dx <= hb.rx + 20 && dy <= hb.ry + 32) {
        attacker.attack.hitSlots.push(target.slot);
        applyHit(
          state,
          attacker,
          target,
          hb.spec.damage,
          hb.spec.baseKb,
          hb.spec.kbScaling,
          hb.spec.angleDeg,
          hb.spec.hitstop,
          attacker.hex,
          Boolean(hb.spec.isSpike),
        );
      }
    }
  }

  // Projectile step & collision.
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.life -= dt;
    let remove = proj.life <= 0 || proj.x < BRAWL_BLAST_LEFT || proj.x > BRAWL_BLAST_RIGHT;
    if (!remove) {
      const owner = state.fighters.find((f) => f.slot === proj.ownerSlot) ?? null;
      for (const target of state.fighters) {
        if (target.slot === proj.ownerSlot || target.eliminated) continue;
        if (Math.hypot(target.x - proj.x, target.y - 32 - proj.y) <= proj.radius + 24) {
          applyHit(state, owner, target, proj.damage, proj.baseKb, proj.kbScaling, 26, 0.045, proj.hex);
          remove = true;
          break;
        }
      }
    }
    if (remove) state.projectiles.splice(i, 1);
  }
}

export interface BrawlRecords {
  matchesPlayed: number;
  p1Wins: number;
  totalKos: number;
  totalSpikes: number;
  highestDamageDealt: number;
}

export function loadBrawlRecords(): BrawlRecords {
  const empty: BrawlRecords = {
    matchesPlayed: 0,
    p1Wins: 0,
    totalKos: 0,
    totalSpikes: 0,
    highestDamageDealt: 0,
  };
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(BRAWL_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<BrawlRecords>;
    return {
      matchesPlayed: Number.isFinite(parsed.matchesPlayed) ? Number(parsed.matchesPlayed) : 0,
      p1Wins: Number.isFinite(parsed.p1Wins) ? Number(parsed.p1Wins) : 0,
      totalKos: Number.isFinite(parsed.totalKos) ? Number(parsed.totalKos) : 0,
      totalSpikes: Number.isFinite(parsed.totalSpikes) ? Number(parsed.totalSpikes) : 0,
      highestDamageDealt: Number.isFinite(parsed.highestDamageDealt)
        ? Number(parsed.highestDamageDealt)
        : 0,
    };
  } catch {
    return empty;
  }
}

export function saveBrawlRecords(records: BrawlRecords): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(BRAWL_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage errors
  }
}
