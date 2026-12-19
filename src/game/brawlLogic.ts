import type { FighterColorId } from './types';
import {
  loadSaveWithEnvelope,
  saveWithEnvelope,
  type SavePipelineOptions,
  type StorageLike,
} from '../sim/saveEnvelope.ts';

// Scaled-up Smash-style virtual arena (1.5× wider & taller than original 1280×720)
export const BRAWL_WIDTH = 1920;
export const BRAWL_HEIGHT = 1080;
export const BRAWL_BLAST_LEFT = -360;
export const BRAWL_BLAST_RIGHT = BRAWL_WIDTH + 360;
export const BRAWL_BLAST_TOP = -380;
export const BRAWL_BLAST_BOTTOM = BRAWL_HEIGHT + 340;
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

export type BrawlPropKind = 'crate' | 'barrel' | 'pillar' | 'crystal';
export type BrawlPickupKind = 'heal' | 'overcharge';
export type BrawlAnimState =
  | 'idle'
  | 'run'
  | 'jumpsquat'
  | 'air_rise'
  | 'air_fall'
  | 'fast_fall'
  | 'land'
  | 'attack'
  | 'special'
  | 'shield'
  | 'dodge'
  | 'hitstun'
  | 'dizzy'
  | 'victory';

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
    moveSpeed: 435,
    jumpVel: 730,
    airJumps: 1,
    fallSpeed: 1480,
    damageMult: 1.0,
    kbMult: 1.0,
    recoveryBoost: 775,
    summary: 'Balanced speed, crisp forward smash & rising uppercut.',
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    role: 'Heavy Bruiser',
    weight: 1.28,
    moveSpeed: 375,
    jumpVel: 690,
    airJumps: 1,
    fallSpeed: 1620,
    damageMult: 1.25,
    kbMult: 1.24,
    recoveryBoost: 730,
    summary: 'Hard to ring-out with crushing smash knockback.',
  },
  cipher: {
    id: 'cipher',
    name: 'Cipher',
    role: 'Rushdown',
    weight: 0.86,
    moveSpeed: 505,
    jumpVel: 760,
    airJumps: 2,
    fallSpeed: 1420,
    damageMult: 0.9,
    kbMult: 0.95,
    recoveryBoost: 805,
    summary: 'Lightning speed, extra air jump & deadly spikes.',
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    role: 'Zoner',
    weight: 0.92,
    moveSpeed: 415,
    jumpVel: 745,
    airJumps: 2,
    fallSpeed: 1260,
    damageMult: 0.98,
    kbMult: 1.05,
    recoveryBoost: 790,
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

export interface BrawlDecorProp {
  kind: 'pylon' | 'beacon' | 'banner' | 'ring_gate' | 'reactor' | 'cable_post' | 'spire_statue';
  x: number;
  y: number;
  w: number;
  h: number;
  tint?: string;
}

export interface BrawlDestructibleTemplate {
  kind: BrawlPropKind;
  x: number;
  y: number;
  w: number;
  h: number;
  maxHp: number;
  solid: boolean;
}

export interface BrawlStageDef {
  id: BrawlStageId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accentHex: string;
  secondaryHex: string;
  gridColor: string;
  horizonKind: 'city' | 'orbital' | 'canyon_spires' | 'foundry';
  platforms: BrawlPlatform[];
  spawns: Array<{ x: number; y: number }>;
  decor: BrawlDecorProp[];
  destructibles: BrawlDestructibleTemplate[];
}

export const BRAWL_STAGES: BrawlStageDef[] = [
  {
    id: 'vector_field',
    name: 'Vector Field',
    subtitle: 'Grand tri-platform skyline',
    skyTop: '#040916',
    skyMid: '#0b1834',
    skyBottom: '#162c58',
    accentHex: '#38bdf8',
    secondaryHex: '#818cf8',
    gridColor: 'rgba(56, 189, 248, 0.10)',
    horizonKind: 'city',
    platforms: [
      { x: 320, y: 760, w: 1280, h: 68, solid: true },
      { x: 430, y: 560, w: 280, h: 22, solid: false },
      { x: 1210, y: 560, w: 280, h: 22, solid: false },
      { x: 785, y: 385, w: 350, h: 22, solid: false },
      { x: 140, y: 615, w: 160, h: 18, solid: false },
      { x: 1620, y: 615, w: 160, h: 18, solid: false },
    ],
    spawns: [
      { x: 560, y: 675 },
      { x: 1360, y: 675 },
      { x: 570, y: 475 },
      { x: 1350, y: 475 },
    ],
    decor: [
      { kind: 'reactor', x: 960, y: 828, w: 240, h: 90, tint: '#38bdf8' },
      { kind: 'pylon', x: 385, y: 642, w: 26, h: 118, tint: '#38bdf8' },
      { kind: 'pylon', x: 1509, y: 642, w: 26, h: 118, tint: '#38bdf8' },
      { kind: 'beacon', x: 948, y: 292, w: 24, h: 93, tint: '#818cf8' },
      { kind: 'banner', x: 690, y: 760, w: 38, h: 120, tint: '#38bdf8' },
      { kind: 'banner', x: 1192, y: 760, w: 38, h: 120, tint: '#818cf8' },
      { kind: 'ring_gate', x: 960, y: 540, w: 280, h: 280, tint: '#38bdf8' },
    ],
    destructibles: [
      { kind: 'crate', x: 650, y: 702, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'crate', x: 1212, y: 702, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'barrel', x: 936, y: 694, w: 48, h: 66, maxHp: 14, solid: false },
      { kind: 'pillar', x: 470, y: 448, w: 34, h: 112, maxHp: 38, solid: false },
      { kind: 'pillar', x: 1416, y: 448, w: 34, h: 112, maxHp: 38, solid: false },
      { kind: 'crystal', x: 942, y: 318, w: 36, h: 54, maxHp: 16, solid: false },
    ],
  },
  {
    id: 'final_grid',
    name: 'Final Grid',
    subtitle: 'Colossal orbital duel deck',
    skyTop: '#0d0418',
    skyMid: '#1f0b33',
    skyBottom: '#3b1554',
    accentHex: '#e879f9',
    secondaryHex: '#38bdf8',
    gridColor: 'rgba(232, 121, 249, 0.12)',
    horizonKind: 'orbital',
    platforms: [
      { x: 280, y: 770, w: 1360, h: 74, solid: true },
    ],
    spawns: [
      { x: 520, y: 685 },
      { x: 1400, y: 685 },
      { x: 800, y: 685 },
      { x: 1120, y: 685 },
    ],
    decor: [
      { kind: 'ring_gate', x: 960, y: 470, w: 460, h: 460, tint: '#e879f9' },
      { kind: 'reactor', x: 960, y: 844, w: 320, h: 105, tint: '#e879f9' },
      { kind: 'cable_post', x: 320, y: 610, w: 22, h: 160, tint: '#e879f9' },
      { kind: 'cable_post', x: 1578, y: 610, w: 22, h: 160, tint: '#e879f9' },
      { kind: 'banner', x: 570, y: 770, w: 42, h: 145, tint: '#e879f9' },
      { kind: 'banner', x: 1308, y: 770, w: 42, h: 145, tint: '#38bdf8' },
    ],
    destructibles: [
      { kind: 'pillar', x: 640, y: 642, w: 38, h: 128, maxHp: 42, solid: false },
      { kind: 'pillar', x: 1242, y: 642, w: 38, h: 128, maxHp: 42, solid: false },
      { kind: 'barrel', x: 936, y: 704, w: 48, h: 66, maxHp: 14, solid: false },
      { kind: 'crate', x: 400, y: 712, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'crate', x: 1462, y: 712, w: 58, h: 58, maxHp: 22, solid: false },
    ],
  },
  {
    id: 'sky_spires',
    name: 'Sky Spires',
    subtitle: 'Floating cliffs & spike abyss',
    skyTop: '#031214',
    skyMid: '#072729',
    skyBottom: '#0f4440',
    accentHex: '#2dd4bf',
    secondaryHex: '#67e8f9',
    gridColor: 'rgba(45, 212, 191, 0.10)',
    horizonKind: 'canyon_spires',
    platforms: [
      { x: 240, y: 750, w: 500, h: 62, solid: true },
      { x: 1180, y: 750, w: 500, h: 62, solid: true },
      { x: 765, y: 625, w: 390, h: 22, solid: false },
      { x: 310, y: 455, w: 260, h: 22, solid: false },
      { x: 1350, y: 455, w: 260, h: 22, solid: false },
      { x: 810, y: 310, w: 300, h: 20, solid: false },
    ],
    spawns: [
      { x: 460, y: 665 },
      { x: 1460, y: 665 },
      { x: 440, y: 370 },
      { x: 1480, y: 370 },
    ],
    decor: [
      { kind: 'spire_statue', x: 290, y: 585, w: 40, h: 165, tint: '#2dd4bf' },
      { kind: 'spire_statue', x: 1590, y: 585, w: 40, h: 165, tint: '#2dd4bf' },
      { kind: 'reactor', x: 490, y: 812, w: 140, h: 65, tint: '#2dd4bf' },
      { kind: 'reactor', x: 1290, y: 812, w: 140, h: 65, tint: '#2dd4bf' },
      { kind: 'beacon', x: 948, y: 222, w: 24, h: 88, tint: '#67e8f9' },
      { kind: 'ring_gate', x: 960, y: 510, w: 340, h: 340, tint: '#2dd4bf' },
    ],
    destructibles: [
      { kind: 'crystal', x: 942, y: 558, w: 36, h: 56, maxHp: 16, solid: false },
      { kind: 'crate', x: 565, y: 692, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'crate', x: 1297, y: 692, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'barrel', x: 418, y: 389, w: 48, h: 66, maxHp: 14, solid: false },
      { kind: 'barrel', x: 1454, y: 389, w: 48, h: 66, maxHp: 14, solid: false },
      { kind: 'crystal', x: 942, y: 244, w: 36, h: 54, maxHp: 16, solid: false },
    ],
  },
  {
    id: 'twin_pillars',
    name: 'Twin Pillars',
    subtitle: 'Forge towers & molten gap',
    skyTop: '#160705',
    skyMid: '#2d100a',
    skyBottom: '#4f1b10',
    accentHex: '#fb923c',
    secondaryHex: '#facc15',
    gridColor: 'rgba(251, 146, 60, 0.11)',
    horizonKind: 'foundry',
    platforms: [
      { x: 250, y: 710, w: 540, h: 74, solid: true },
      { x: 1130, y: 710, w: 540, h: 74, solid: true },
      { x: 700, y: 455, w: 520, h: 24, solid: false },
      { x: 300, y: 525, w: 210, h: 20, solid: false },
      { x: 1410, y: 525, w: 210, h: 20, solid: false },
    ],
    spawns: [
      { x: 460, y: 625 },
      { x: 1460, y: 625 },
      { x: 830, y: 370 },
      { x: 1090, y: 370 },
    ],
    decor: [
      { kind: 'pylon', x: 270, y: 550, w: 30, h: 160, tint: '#fb923c' },
      { kind: 'pylon', x: 1620, y: 550, w: 30, h: 160, tint: '#fb923c' },
      { kind: 'reactor', x: 520, y: 784, w: 180, h: 80, tint: '#f97316' },
      { kind: 'reactor', x: 1220, y: 784, w: 180, h: 80, tint: '#f97316' },
      { kind: 'banner', x: 670, y: 710, w: 40, h: 135, tint: '#fb923c' },
      { kind: 'banner', x: 1210, y: 710, w: 40, h: 135, tint: '#facc15' },
    ],
    destructibles: [
      { kind: 'barrel', x: 620, y: 644, w: 48, h: 66, maxHp: 14, solid: false },
      { kind: 'barrel', x: 1252, y: 644, w: 48, h: 66, maxHp: 14, solid: false },
      { kind: 'pillar', x: 942, y: 328, w: 36, h: 127, maxHp: 38, solid: false },
      { kind: 'crate', x: 375, y: 652, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'crate', x: 1487, y: 652, w: 58, h: 58, maxHp: 22, solid: false },
      { kind: 'crystal', x: 388, y: 458, w: 36, h: 54, maxHp: 16, solid: false },
      { kind: 'crystal', x: 1496, y: 458, w: 36, h: 54, maxHp: 16, solid: false },
    ],
  },
];

export function getBrawlStage(id: BrawlStageId): BrawlStageDef {
  return BRAWL_STAGES.find((s) => s.id === id) ?? BRAWL_STAGES[0]!;
}

export interface BrawlSlotConfig {
  slot: 0 | 1 | 2 | 3;
  kind: BrawlSlotKind;
  archetype: BrawlArchetypeId;
  colorId: FighterColorId;
  cpuLevel: BrawlCpuLevel;
  /** Optional unlocked boss skin ID (null = classic archetype look). */
  bossSkinId?: string | null;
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
      { slot: 0, kind: 'human', archetype: 'striker', colorId: 'cyan', cpuLevel: 'normal', bossSkinId: null },
      { slot: 1, kind: 'cpu', archetype: 'vanguard', colorId: 'red', cpuLevel: 'normal', bossSkinId: null },
      { slot: 2, kind: 'cpu', archetype: 'cipher', colorId: 'green', cpuLevel: 'normal', bossSkinId: null },
      { slot: 3, kind: 'cpu', archetype: 'nova', colorId: 'yellow', cpuLevel: 'normal', bossSkinId: null },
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
    startup: 0.05,
    active: 0.095,
    recovery: 0.125,
    damage: 7,
    baseKb: 225,
    kbScaling: 2.5,
    angleDeg: 28,
    reachX: 66,
    reachY: 42,
    offsetX: 40,
    offsetY: -38,
    hitstop: 0.038,
  },
  smash_side: {
    kind: 'smash_side',
    startup: 0.15,
    active: 0.115,
    recovery: 0.24,
    damage: 17,
    baseKb: 360,
    kbScaling: 5.8,
    angleDeg: 32,
    reachX: 90,
    reachY: 52,
    offsetX: 54,
    offsetY: -40,
    hitstop: 0.09,
  },
  smash_up: {
    kind: 'smash_up',
    startup: 0.12,
    active: 0.125,
    recovery: 0.23,
    damage: 15,
    baseKb: 345,
    kbScaling: 5.4,
    angleDeg: 82,
    reachX: 72,
    reachY: 86,
    offsetX: 14,
    offsetY: -78,
    hitstop: 0.08,
  },
  spike_down: {
    kind: 'spike_down',
    startup: 0.125,
    active: 0.115,
    recovery: 0.22,
    damage: 15,
    baseKb: 320,
    kbScaling: 5.2,
    angleDeg: 270,
    reachX: 70,
    reachY: 66,
    offsetX: 12,
    offsetY: -2,
    hitstop: 0.1,
    isSpike: true,
  },
  special_neutral: {
    kind: 'special_neutral',
    startup: 0.16,
    active: 0.08,
    recovery: 0.22,
    damage: 11,
    baseKb: 245,
    kbScaling: 3.4,
    angleDeg: 24,
    reachX: 0,
    reachY: 0,
    offsetX: 38,
    offsetY: -42,
    hitstop: 0.045,
  },
  special_up: {
    kind: 'special_up',
    startup: 0.05,
    active: 0.24,
    recovery: 0.25,
    damage: 12,
    baseKb: 320,
    kbScaling: 4.5,
    angleDeg: 78,
    reachX: 68,
    reachY: 80,
    offsetX: 20,
    offsetY: -56,
    hitstop: 0.065,
  },
};

export interface BrawlAfterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
  angle: number;
  scaleX: number;
  scaleY: number;
}

export interface BrawlFighter {
  slot: 0 | 1 | 2 | 3;
  label: string;
  isCpu: boolean;
  cpuLevel: BrawlCpuLevel;
  archetype: BrawlArchetypeId;
  bossSkinId: string | null;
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
  propsBroken: number;
  lastHitBy: number | null;
  lastHitTimer: number;
  hitstunTimer: number;
  invulnTimer: number;
  respawnPlatformTimer: number;
  overchargeTimer: number;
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
    hitPropIds: number[];
    spawnedProj: boolean;
  } | null;
  animTime: number;
  animState: BrawlAnimState;
  squashX: number;
  squashY: number;
  leanAngle: number;
  landTimer: number;
  jumpSquatTimer: number;
  spinAngle: number;
  tumbleAngle: number;
  flashTimer: number;
  afterimages: BrawlAfterimage[];
  afterimageCooldown: number;
  aiDecisionTimer: number;
  aiTargetSlot: number | null;
}

export interface BrawlDestructible {
  id: number;
  kind: BrawlPropKind;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  respawnTimer: number;
  flashTimer: number;
  shakeTimer: number;
}

export interface BrawlPickup {
  id: number;
  kind: BrawlPickupKind;
  x: number;
  y: number;
  vy: number;
  life: number;
  bobPhase: number;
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
  shard?: boolean;
  rot?: number;
  rotVel?: number;
  gravity?: number;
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
  | 'prop_hit'
  | 'prop_break'
  | 'barrel_explode'
  | 'pickup_collect'
  | 'ko'
  | 'countdown_tick'
  | 'go'
  | 'finish';

export interface BrawlCameraState {
  cx: number;
  cy: number;
  zoom: number;
  trauma: number;
  shakeTime: number;
}

export interface BrawlState {
  stage: BrawlStageDef;
  config: BrawlMatchConfig;
  fighters: BrawlFighter[];
  destructibles: BrawlDestructible[];
  pickups: BrawlPickup[];
  projectiles: BrawlProjectile[];
  particles: BrawlParticle[];
  blasts: BrawlBlastEffect[];
  banners: BrawlBanner[];
  camera: BrawlCameraState;
  nextProjectileId: number;
  nextPickupId: number;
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
    ((safePercent / 10 + (safePercent * kbScaling) / 28) * 19.5 * attackerKbMult) / safeWeight;
  return Math.min(2050, raw);
}

const COLOR_HEX_MAP: Record<FighterColorId, string> = {
  cyan: '#38bdf8',
  red: '#f43f5e',
  green: '#10b981',
  yellow: '#facc15',
  violet: '#a855f7',
  orange: '#f97316',
};

function spawnStageDestructibles(stage: BrawlStageDef): BrawlDestructible[] {
  return stage.destructibles.map((tpl, idx) => ({
    id: idx + 1,
    kind: tpl.kind,
    x: tpl.x,
    y: tpl.y,
    w: tpl.w,
    h: tpl.h,
    hp: tpl.maxHp,
    maxHp: tpl.maxHp,
    broken: false,
    respawnTimer: 0,
    flashTimer: 0,
    shakeTimer: 0,
  }));
}

export function createBrawlState(config: BrawlMatchConfig): BrawlState {
  const stage = getBrawlStage(config.stageId);
  const activeSlots = config.slots.filter((s) => s.kind !== 'off');
  const fighters: BrawlFighter[] = activeSlots.map((slotCfg, idx) => {
    const sp = stage.spawns[idx % stage.spawns.length]!;
    const arch = BRAWL_ARCHETYPES[slotCfg.archetype];
    return {
      slot: slotCfg.slot,
      label: slotCfg.kind === 'human' ? `P${slotCfg.slot + 1}` : `CPU ${slotCfg.slot + 1}`,
      isCpu: slotCfg.kind === 'cpu',
      cpuLevel: slotCfg.cpuLevel,
      archetype: slotCfg.archetype,
      bossSkinId: slotCfg.bossSkinId ?? null,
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
      propsBroken: 0,
      lastHitBy: null,
      lastHitTimer: 0,
      hitstunTimer: 0,
      invulnTimer: 0.6,
      respawnPlatformTimer: 0,
      overchargeTimer: 0,
      shieldHp: 100,
      shielding: false,
      shieldBreakTimer: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      upSpecialUsed: false,
      attack: null,
      animTime: idx * 0.7,
      animState: 'idle',
      squashX: 1,
      squashY: 1,
      leanAngle: 0,
      landTimer: 0,
      jumpSquatTimer: 0,
      spinAngle: 0,
      tumbleAngle: 0,
      flashTimer: 0,
      afterimages: [],
      afterimageCooldown: 0,
      aiDecisionTimer: 0.08 * idx,
      aiTargetSlot: null,
    };
  });

  return {
    stage,
    config,
    fighters,
    destructibles: spawnStageDestructibles(stage),
    pickups: [],
    projectiles: [],
    particles: [],
    blasts: [],
    banners: [{ text: '3', sub: 'READY', color: '#38bdf8', life: 0.8, maxLife: 0.8 }],
    camera: {
      cx: BRAWL_WIDTH * 0.5,
      cy: BRAWL_HEIGHT * 0.54,
      zoom: 1.0,
      trauma: 0,
      shakeTime: 0,
    },
    nextProjectileId: 1,
    nextPickupId: 1,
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

function addCameraTrauma(state: BrawlState, amount: number): void {
  state.camera.trauma = Math.min(1, state.camera.trauma + amount);
  state.shakeAmp = Math.max(state.shakeAmp, amount * 20);
}

function pushParticles(
  state: BrawlState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed: number,
  ring = false,
  shards = false,
): void {
  if (ring) {
    state.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 20,
      color,
      life: 0.3,
      maxLife: 0.3,
      ring: true,
    });
  }
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.55;
    const sp = speed * (0.42 + Math.random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (shards ? 180 + Math.random() * 140 : 0),
      size: shards ? 6 + Math.random() * 8 : 3.5 + Math.random() * 5,
      color,
      life: shards ? 0.55 + Math.random() * 0.35 : 0.25 + Math.random() * 0.28,
      maxLife: shards ? 0.9 : 0.53,
      shard: shards,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() - 0.5) * 14,
      gravity: shards ? 980 : 0,
    });
  }
  if (state.particles.length > 360) {
    state.particles.splice(0, state.particles.length - 360);
  }
}

function pushBanner(state: BrawlState, text: string, sub: string, color: string, life = 1.0): void {
  state.banners.push({ text, sub, color, life, maxLife: life });
  if (state.banners.length > 4) state.banners.shift();
}

function destroyProp(state: BrawlState, prop: BrawlDestructible, attacker: BrawlFighter | null): void {
  if (prop.broken) return;
  prop.broken = true;
  prop.hp = 0;
  prop.respawnTimer = prop.kind === 'barrel' ? 18 : 22;
  if (attacker) attacker.propsBroken += 1;

  const cx = prop.x + prop.w * 0.5;
  const cy = prop.y + prop.h * 0.5;

  if (prop.kind === 'barrel') {
    state.events.push('barrel_explode');
    addCameraTrauma(state, 0.72);
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.08);
    pushParticles(state, cx, cy, '#fb923c', 22, 520, true, true);
    pushParticles(state, cx, cy, '#fef08a', 14, 340, false, false);
    pushBanner(state, 'BOOM!', 'BARREL BLAST', '#fb923c', 0.72);

    const blastRadius = 210;
    for (const f of state.fighters) {
      if (f.eliminated) continue;
      const dist = Math.hypot(f.x - cx, f.y - 38 - cy);
      if (dist <= blastRadius) {
        const angle = dist < 10 ? 78 : Math.max(25, Math.min(72, Math.abs(Math.atan2(cy - (f.y - 38), f.x - cx) * (180 / Math.PI))));
        applyHit(state, attacker, f, 20, 420, 6.2, angle, 0.075, '#fb923c', false);
      }
    }
    // Chain-detonate nearby props!
    for (const other of state.destructibles) {
      if (other.id === prop.id || other.broken) continue;
      const ox = other.x + other.w * 0.5;
      const oy = other.y + other.h * 0.5;
      if (Math.hypot(ox - cx, oy - cy) <= blastRadius + 30) {
        damageProp(state, other, 26, attacker);
      }
    }
  } else if (prop.kind === 'crate') {
    state.events.push('prop_break');
    addCameraTrauma(state, 0.25);
    pushParticles(state, cx, cy, '#38bdf8', 14, 290, true, true);
    pushParticles(state, cx, cy, '#94a3b8', 10, 220, false, true);
    // Drop heal core or overcharge pickup!
    const kind: BrawlPickupKind = Math.random() < 0.55 ? 'heal' : 'overcharge';
    state.pickups.push({
      id: state.nextPickupId++,
      kind,
      x: cx,
      y: cy - 10,
      vy: -240,
      life: 14,
      bobPhase: Math.random() * Math.PI * 2,
    });
  } else if (prop.kind === 'crystal') {
    state.events.push('prop_break');
    addCameraTrauma(state, 0.35);
    pushParticles(state, cx, cy, '#e879f9', 18, 360, true, true);
    state.pickups.push({
      id: state.nextPickupId++,
      kind: 'overcharge',
      x: cx,
      y: cy - 14,
      vy: -220,
      life: 14,
      bobPhase: Math.random() * Math.PI * 2,
    });
  } else {
    // Plasma pillar shatter
    state.events.push('prop_break');
    addCameraTrauma(state, 0.48);
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.05);
    pushParticles(state, cx, cy, state.stage.accentHex, 24, 380, true, true);
    pushParticles(state, cx, cy, '#cbd5e1', 14, 260, false, true);
  }
}

export function damageProp(
  state: BrawlState,
  prop: BrawlDestructible,
  damage: number,
  attacker: BrawlFighter | null,
): void {
  if (prop.broken) return;
  prop.hp -= Math.max(1, damage);
  prop.flashTimer = 0.14;
  prop.shakeTimer = 0.22;
  const cx = prop.x + prop.w * 0.5;
  const cy = prop.y + prop.h * 0.5;
  if (prop.hp <= 0) {
    destroyProp(state, prop, attacker);
  } else {
    state.events.push('prop_hit');
    pushParticles(
      state,
      cx,
      cy,
      prop.kind === 'barrel' ? '#fb923c' : prop.kind === 'crystal' ? '#e879f9' : state.stage.accentHex,
      6,
      170,
      false,
      true,
    );
  }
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
    }, null) ?? state.stage.platforms[0]!;

  const deckCenterX = nearestDeck.x + nearestDeck.w * 0.5;
  const offLeft = f.x < nearestDeck.x + 36;
  const offRight = f.x > nearestDeck.x + nearestDeck.w - 36;
  const belowDeck = f.y > nearestDeck.y + 20;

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

  if (absX > 78) {
    input.moveX = dx > 0 ? 1 : -1;
  } else {
    input.moveX = dx >= 0 ? 0.35 : -0.35;
  }

  // Navigate vertically.
  if (dy < -110 && f.grounded && Math.random() < 0.14 + aggr * 0.12) {
    input.jumpPressed = true;
  } else if (dy > 95 && f.grounded && Math.random() < 0.08) {
    input.moveY = 1;
  }

  // Defensive shield/dodge when enemy attacks nearby.
  if (
    target.attack &&
    absX < 130 &&
    absY < 90 &&
    f.hitstunTimer <= 0 &&
    Math.random() < (f.cpuLevel === 'hard' ? 0.48 : f.cpuLevel === 'normal' ? 0.24 : 0.09)
  ) {
    if (f.grounded) input.shieldHeld = true;
    else input.dodgePressed = true;
    return input;
  }

  // Attacks.
  if (absX < 102 && absY < 86 && Math.random() < 0.12 + aggr * 0.16) {
    if (!f.grounded && dy > 28 && f.cpuLevel !== 'easy' && Math.random() < 0.38) {
      input.moveY = 1;
      input.heavyPressed = true;
    } else if (target.percent >= 72 && Math.random() < 0.45 + aggr * 0.2) {
      if (dy < -42) input.moveY = -1;
      input.heavyPressed = true;
    } else {
      input.lightPressed = true;
    }
  } else if (absX > 220 && absX < 620 && absY < 95 && f.grounded && Math.random() < 0.015 + aggr * 0.025) {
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
    rx: spec.reachX * 0.56,
    ry: spec.reachY * 0.56,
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
    pushParticles(state, target.x, target.y - 40, target.hex, 6, 180);
    if (target.shieldHp <= 0) {
      target.shieldHp = 0;
      target.shielding = false;
      target.shieldBreakTimer = 2.6;
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.14);
      addCameraTrauma(state, 0.65);
      state.events.push('shield_break');
      pushBanner(state, 'SHIELD BREAK!', target.label, '#facc15', 1.15);
      pushParticles(state, target.x, target.y - 40, '#facc15', 20, 400, true);
    }
    return;
  }

  const archAtt = attacker ? BRAWL_ARCHETYPES[attacker.archetype] : BRAWL_ARCHETYPES.striker;
  const archTgt = BRAWL_ARCHETYPES[target.archetype];
  const overchargeMult = attacker && attacker.overchargeTimer > 0 ? 1.28 : 1.0;
  const dmg = Math.max(1, Math.round(damage * (attacker ? archAtt.damageMult : 1) * overchargeMult));
  target.percent = Math.min(999, target.percent + dmg);
  target.lastHitBy = attacker ? attacker.slot : target.lastHitBy;
  target.lastHitTimer = 6.5;
  if (attacker) {
    attacker.damageDealt += dmg;
  }

  const kb = computeSmashKnockback(
    target.percent,
    baseKb,
    kbScaling,
    (attacker ? archAtt.kbMult : 1) * overchargeMult,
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
  target.hitstunTimer = Math.min(1.1, 0.16 + kb / 1550);
  target.flashTimer = 0.2;
  target.squashX = 0.72;
  target.squashY = 1.32;

  state.hitstopTimer = Math.max(state.hitstopTimer, hitstop + (isSpike ? 0.04 : 0));
  addCameraTrauma(state, isSpike ? 0.8 : kb > 820 ? 0.65 : kb > 480 ? 0.42 : 0.22);

  if (isSpike && attacker) {
    attacker.spikes += 1;
    state.events.push('spike');
    pushBanner(state, 'SPIKE!', `${attacker.label} METEOR`, '#facc15', 0.9);
    pushParticles(state, target.x, target.y - 36, '#facc15', 22, 460, true);
  } else if (dmg >= 14 || kb >= 720) {
    state.events.push('heavy_hit');
    pushParticles(state, target.x, target.y - 38, color, 16, 390, true);
  } else {
    state.events.push('hit');
    pushParticles(state, target.x, target.y - 38, '#f8fafc', 8, 250);
  }
}

function handleRingOut(state: BrawlState, f: BrawlFighter): void {
  const angle = Math.atan2(BRAWL_HEIGHT * 0.5 - f.y, BRAWL_WIDTH * 0.5 - f.x);
  const clampX = Math.max(48, Math.min(BRAWL_WIDTH - 48, f.x));
  const clampY = Math.max(48, Math.min(BRAWL_HEIGHT - 48, f.y));
  state.blasts.push({
    x: clampX,
    y: clampY,
    angle,
    color: f.hex,
    life: 0.62,
    maxLife: 0.62,
  });
  pushParticles(state, clampX, clampY, f.hex, 28, 620, true, true);
  state.hitstopTimer = Math.max(state.hitstopTimer, 0.13);
  addCameraTrauma(state, 0.88);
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
  f.overchargeTimer = 0;
  f.lastHitBy = null;
  f.lastHitTimer = 0;
  f.afterimages = [];

  if (f.stocks <= 0) {
    f.eliminated = true;
    pushBanner(state, 'OUT!', f.label, f.hex, 1.05);
  } else {
    f.x = BRAWL_WIDTH * 0.5 + (f.slot - 1.5) * 90;
    f.y = 220;
    f.invulnTimer = 2.4;
    f.respawnPlatformTimer = 2.4;
    f.airJumpsLeft = BRAWL_ARCHETYPES[f.archetype].airJumps;
    pushBanner(state, 'KO!', `${f.stocks} ${f.stocks === 1 ? 'STOCK' : 'STOCKS'}`, f.hex, 0.95);
  }

  checkMatchWinner(state);
}

function checkMatchWinner(state: BrawlState): void {
  if (state.phase === 'finished') return;
  const alive = state.fighters.filter((f) => !f.eliminated);
  if (alive.length <= 1) {
    state.phase = 'finished';
    state.winnerSlot = alive[0]?.slot ?? null;
    if (alive[0]) alive[0].animState = 'victory';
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

function updateDynamicCamera(state: BrawlState, dt: number): void {
  const living = state.fighters.filter((f) => !f.eliminated);
  if (living.length === 0) return;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const f of living) {
    const fx = Math.max(-140, Math.min(BRAWL_WIDTH + 140, f.x));
    const fy = Math.max(-140, Math.min(BRAWL_HEIGHT + 120, f.y - 40));
    if (fx < minX) minX = fx;
    if (fx > maxX) maxX = fx;
    if (fy < minY) minY = fy;
    if (fy > maxY) maxY = fy;
  }

  const targetCx = Math.max(BRAWL_WIDTH * 0.28, Math.min(BRAWL_WIDTH * 0.72, (minX + maxX) * 0.5));
  const targetCy = Math.max(BRAWL_HEIGHT * 0.34, Math.min(BRAWL_HEIGHT * 0.62, (minY + maxY) * 0.5));
  const spanX = Math.max(520, maxX - minX + 460);
  const spanY = Math.max(320, maxY - minY + 340);
  const zoomX = BRAWL_WIDTH / spanX;
  const zoomY = BRAWL_HEIGHT / spanY;
  const targetZoom = Math.max(0.86, Math.min(1.42, Math.min(zoomX, zoomY)));

  const blend = 1 - Math.exp(-5.8 * dt);
  state.camera.cx += (targetCx - state.camera.cx) * blend;
  state.camera.cy += (targetCy - state.camera.cy) * blend;
  state.camera.zoom += (targetZoom - state.camera.zoom) * blend;
}

export function stepBrawlState(
  state: BrawlState,
  inputsBySlot: Partial<Record<number, BrawlInputFrame>>,
  rawDt: number,
): void {
  state.events = [];
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  // Visual decay always runs (including during hitstop freeze!)
  state.camera.shakeTime += dt;
  state.camera.trauma = Math.max(0, state.camera.trauma - dt * 2.15);
  state.shakeAmp = Math.max(0, state.shakeAmp - dt * 44);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i]!;
    p.life -= dt;
    if (p.ring) {
      p.size += dt * 360;
    } else {
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.shard ? 0.985 : 0.94;
      p.vy *= p.shard ? 0.99 : 0.94;
      if (p.rot !== undefined && p.rotVel !== undefined) p.rot += p.rotVel * dt;
    }
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.blasts.length - 1; i >= 0; i--) {
    state.blasts[i]!.life -= dt;
    if (state.blasts[i]!.life <= 0) state.blasts.splice(i, 1);
  }
  for (let i = state.banners.length - 1; i >= 0; i--) {
    state.banners[i]!.life -= dt;
    if (state.banners[i]!.life <= 0) state.banners.splice(i, 1);
  }
  for (const prop of state.destructibles) {
    prop.flashTimer = Math.max(0, prop.flashTimer - dt);
    prop.shakeTimer = Math.max(0, prop.shakeTimer - dt);
  }

  updateDynamicCamera(state, dt);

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

  // Destructible respawn timers.
  for (const prop of state.destructibles) {
    if (!prop.broken) continue;
    prop.respawnTimer -= dt;
    if (prop.respawnTimer <= 0) {
      prop.broken = false;
      prop.hp = prop.maxHp;
      prop.flashTimer = 0.25;
      pushParticles(state, prop.x + prop.w * 0.5, prop.y + prop.h * 0.5, state.stage.accentHex, 8, 130, true);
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
    f.overchargeTimer = Math.max(0, f.overchargeTimer - dt);
    f.landTimer = Math.max(0, f.landTimer - dt);
    f.jumpSquatTimer = Math.max(0, f.jumpSquatTimer - dt);
    f.afterimageCooldown = Math.max(0, f.afterimageCooldown - dt);

    // Smooth squash & stretch return to (1, 1)
    const sqBlend = 1 - Math.exp(-14 * dt);
    f.squashX += (1 - f.squashX) * sqBlend;
    f.squashY += (1 - f.squashY) * sqBlend;

    // Fade afterimages
    for (let ai = f.afterimages.length - 1; ai >= 0; ai--) {
      f.afterimages[ai]!.alpha -= dt * 4.5;
      if (f.afterimages[ai]!.alpha <= 0) f.afterimages.splice(ai, 1);
    }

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
        f.animState = 'idle';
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
      f.dodgeCooldown = 0.6;
      f.invulnTimer = Math.max(f.invulnTimer, 0.2);
      f.squashX = 1.24;
      f.squashY = 0.8;
      if (!f.grounded) {
        f.vx = input.moveX * 480;
        f.vy = input.moveY * 290;
      } else if (Math.abs(input.moveX) > 0.2) {
        f.vx = Math.sign(input.moveX) * 520;
      }
      state.events.push('dodge');
      pushParticles(state, f.x, f.y - 36, f.hex, 6, 150);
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
          f.attack = { kind: 'special_up', timer: 0, hitSlots: [], hitPropIds: [], spawnedProj: false };
          f.upSpecialUsed = true;
          f.vy = -arch.recoveryBoost;
          f.vx = input.moveX * 290;
          f.grounded = false;
          f.squashX = 0.72;
          f.squashY = 1.38;
          state.events.push('special');
          pushParticles(state, f.x, f.y - 24, f.hex, 12, 290, true);
        } else {
          f.attack = { kind: 'special_neutral', timer: 0, hitSlots: [], hitPropIds: [], spawnedProj: false };
          f.squashX = 1.18;
          f.squashY = 0.86;
          state.events.push('special');
        }
      } else if (input.heavyPressed) {
        const kind: BrawlAttackKind =
          !f.grounded && input.moveY > 0.35
            ? 'spike_down'
            : input.moveY < -0.35
              ? 'smash_up'
              : 'smash_side';
        f.attack = { kind, timer: 0, hitSlots: [], hitPropIds: [], spawnedProj: false };
        if (kind === 'smash_side' && f.grounded) {
          f.vx += f.facing * 165;
          f.squashX = 0.84;
          f.squashY = 1.18;
        } else if (kind === 'smash_up') {
          f.squashX = 1.24;
          f.squashY = 0.78;
        } else if (kind === 'spike_down') {
          f.squashX = 0.85;
          f.squashY = 1.22;
        }
      } else if (input.lightPressed) {
        const kind: BrawlAttackKind =
          !f.grounded && input.moveY > 0.35
            ? 'spike_down'
            : input.moveY < -0.35
              ? 'smash_up'
              : 'jab';
        f.attack = { kind, timer: 0, hitSlots: [], hitPropIds: [], spawnedProj: false };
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
          vx: f.facing * (f.archetype === 'nova' ? 760 : 660),
          vy: 0,
          radius: f.archetype === 'nova' ? 19 : 14,
          damage: spec.damage,
          baseKb: spec.baseKb,
          kbScaling: spec.kbScaling,
          life: 1.7,
        });
        pushParticles(state, f.x + f.facing * 36, f.y - 40, f.hex, 9, 220);
      }
      if (f.attack.timer >= spec.startup + spec.active + spec.recovery) {
        f.attack = null;
      }
    }

    // Movement.
    if (canAct && !f.shielding) {
      const moveFactor = f.attack ? (f.grounded ? 0.25 : 0.6) : 1.0;
      const targetVx = input.moveX * arch.moveSpeed * moveFactor;
      const accel = f.grounded ? 3100 : 1850;
      if (Math.abs(targetVx - f.vx) <= accel * dt) f.vx = targetVx;
      else f.vx += Math.sign(targetVx - f.vx) * accel * dt;

      if (input.moveY > 0.6 && f.grounded) {
        f.dropThroughTimer = 0.24;
      }

      if (input.jumpPressed) {
        if (f.grounded || f.coyoteTimer > 0) {
          f.vy = -arch.jumpVel;
          f.grounded = false;
          f.coyoteTimer = 0;
          f.jumpSquatTimer = 0.09;
          f.squashX = 0.72;
          f.squashY = 1.32;
          state.events.push('jump');
          pushParticles(state, f.x, f.y, '#e2e8f0', 6, 130);
        } else if (f.airJumpsLeft > 0) {
          f.airJumpsLeft -= 1;
          f.vy = -arch.jumpVel * 0.94;
          f.vx = Math.abs(input.moveX) > 0.15 ? input.moveX * arch.moveSpeed * 0.92 : f.vx;
          f.spinAngle = 0;
          f.squashX = 0.78;
          f.squashY = 1.24;
          state.events.push('double_jump');
          pushParticles(state, f.x, f.y, f.hex, 8, 175, true);
        }
      }
    } else if (f.hitstunTimer > 0) {
      f.vx *= 0.985;
      f.tumbleAngle += dt * (f.vx >= 0 ? 13 : -13);
    }

    // Gravity & fast-fall.
    const fastFall = !f.grounded && input.moveY > 0.6 && f.vy > 0 && f.hitstunTimer <= 0;
    f.vy += arch.fallSpeed * (fastFall ? 1.55 : 1.0) * dt;
    f.vy = Math.min(fastFall ? 1080 : 840, f.vy);

    const prevY = f.y;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    // Platform collisions (one-way landing on top).
    const wasGrounded = f.grounded;
    f.grounded = false;
    if (f.vy >= 0) {
      for (const p of state.stage.platforms) {
        if (!p.solid && f.dropThroughTimer > 0) continue;
        if (f.x >= p.x - 18 && f.x <= p.x + p.w + 18 && prevY <= p.y + 16 && f.y >= p.y) {
          f.y = p.y;
          if (!wasGrounded) {
            f.landTimer = 0.1;
            f.squashX = 1.28;
            f.squashY = 0.74;
            pushParticles(state, f.x, f.y, '#cbd5e1', 5, 110);
          }
          f.vy = 0;
          f.grounded = true;
          f.airJumpsLeft = arch.airJumps;
          f.upSpecialUsed = false;
          f.tumbleAngle = 0;
          f.spinAngle = 0;
          break;
        }
      }
    }
    if (wasGrounded && !f.grounded && f.vy >= 0) {
      f.coyoteTimer = 0.095;
    } else if (f.grounded) {
      f.coyoteTimer = 0.095;
    } else {
      f.coyoteTimer = Math.max(0, f.coyoteTimer - dt);
    }

    // Dynamic lean & spin angle
    const targetLean = f.grounded ? (f.vx / arch.moveSpeed) * 0.24 : Math.max(-0.22, Math.min(0.22, f.vx / 680));
    f.leanAngle += (targetLean - f.leanAngle) * (1 - Math.exp(-12 * dt));
    if (!f.grounded && f.airJumpsLeft < arch.airJumps && f.vy < 0 && f.hitstunTimer <= 0 && !f.attack) {
      f.spinAngle += dt * 16 * f.facing;
    } else {
      f.spinAngle *= 0.78;
    }

    // Compute Smash animation state label
    if (f.shieldBreakTimer > 0) f.animState = 'dizzy';
    else if (f.hitstunTimer > 0) f.animState = 'hitstun';
    else if (f.dodgeTimer > 0) f.animState = 'dodge';
    else if (f.shielding) f.animState = 'shield';
    else if (f.attack) f.animState = f.attack.kind.startsWith('special') ? 'special' : 'attack';
    else if (f.landTimer > 0) f.animState = 'land';
    else if (f.jumpSquatTimer > 0) f.animState = 'jumpsquat';
    else if (!f.grounded) f.animState = fastFall ? 'fast_fall' : f.vy < 0 ? 'air_rise' : 'air_fall';
    else if (Math.abs(f.vx) > 40) f.animState = 'run';
    else f.animState = 'idle';

    // Run dust & afterimages for snappy Smash feel
    if (f.grounded && Math.abs(f.vx) > arch.moveSpeed * 0.72 && Math.random() < 0.28) {
      state.particles.push({
        x: f.x - f.facing * 12,
        y: f.y - 2,
        vx: -f.facing * (45 + Math.random() * 55),
        vy: -25 - Math.random() * 35,
        size: 3 + Math.random() * 3.5,
        color: '#cbd5e1',
        life: 0.24,
        maxLife: 0.24,
      });
    }
    const fastAction =
      f.dodgeTimer > 0 ||
      f.overchargeTimer > 0 ||
      (f.attack?.kind === 'special_up') ||
      (f.hitstunTimer > 0 && Math.hypot(f.vx, f.vy) > 540);
    if (fastAction && f.afterimageCooldown <= 0) {
      f.afterimageCooldown = 0.036;
      f.afterimages.push({
        x: f.x,
        y: f.y,
        facing: f.facing,
        alpha: 0.42,
        color: f.overchargeTimer > 0 ? '#facc15' : f.hex,
        angle: f.hitstunTimer > 0 ? f.tumbleAngle : f.spinAngle,
        scaleX: f.squashX,
        scaleY: f.squashY,
      });
      if (f.afterimages.length > 6) f.afterimages.shift();
    }

    // High-speed hitstun bodies smash through destructible props!
    if (f.hitstunTimer > 0 && Math.hypot(f.vx, f.vy) > 420) {
      for (const prop of state.destructibles) {
        if (prop.broken) continue;
        if (f.x + 22 > prop.x && f.x - 22 < prop.x + prop.w && f.y > prop.y && f.y - 68 < prop.y + prop.h) {
          damageProp(state, prop, 16, state.fighters.find((o) => o.slot === f.lastHitBy) ?? null);
        }
      }
    }

    // High-percent launch smoke trails.
    if (f.hitstunTimer > 0 && Math.hypot(f.vx, f.vy) > 380 && Math.random() < 0.72) {
      state.particles.push({
        x: f.x,
        y: f.y - 36,
        vx: -f.vx * 0.08,
        vy: -f.vy * 0.08,
        size: f.percent >= 100 ? 8.5 : 6,
        color: f.percent >= 130 ? '#fb7185' : f.percent >= 80 ? '#fb923c' : '#e2e8f0',
        life: 0.28,
        maxLife: 0.28,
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

  // Pickups physics & collection.
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i]!;
    pk.life -= dt;
    pk.bobPhase += dt * 4.5;
    pk.vy += 900 * dt;
    const prevY = pk.y;
    pk.y += pk.vy * dt;
    if (pk.vy >= 0) {
      for (const p of state.stage.platforms) {
        if (pk.x >= p.x && pk.x <= p.x + p.w && prevY <= p.y + 8 && pk.y >= p.y - 16) {
          pk.y = p.y - 16;
          pk.vy = 0;
          break;
        }
      }
    }
    let collected = false;
    for (const f of state.fighters) {
      if (f.eliminated) continue;
      if (Math.hypot(f.x - pk.x, f.y - 34 - pk.y) <= 44) {
        collected = true;
        state.events.push('pickup_collect');
        if (pk.kind === 'heal') {
          f.percent = Math.max(0, f.percent - 20);
          pushParticles(state, f.x, f.y - 36, '#34d399', 12, 220, true);
          pushBanner(state, '-20%', `${f.label} HEAL`, '#34d399', 0.65);
        } else {
          f.overchargeTimer = 6.5;
          pushParticles(state, f.x, f.y - 36, '#facc15', 14, 240, true);
          pushBanner(state, 'OVERCHARGE!', f.label, '#facc15', 0.72);
        }
        break;
      }
    }
    if (collected || pk.life <= 0 || pk.y > BRAWL_BLAST_BOTTOM) {
      state.pickups.splice(i, 1);
    }
  }

  // Melee hit resolution (fighters + destructibles).
  for (const attacker of state.fighters) {
    if (attacker.eliminated || !attacker.attack) continue;
    const hb = getActiveHitbox(attacker);
    if (!hb) continue;

    for (const target of state.fighters) {
      if (!attacker.attack) break;
      if (target.slot === attacker.slot || target.eliminated) continue;
      if (attacker.attack.hitSlots.includes(target.slot)) continue;
      const dx = Math.abs(target.x - hb.x);
      const dy = Math.abs(target.y - 38 - hb.y);
      if (dx <= hb.rx + 24 && dy <= hb.ry + 38) {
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

    for (const prop of state.destructibles) {
      if (!attacker.attack) break;
      if (prop.broken || attacker.attack.hitPropIds.includes(prop.id)) continue;
      const px = prop.x + prop.w * 0.5;
      const py = prop.y + prop.h * 0.5;
      if (Math.abs(px - hb.x) <= hb.rx + prop.w * 0.5 && Math.abs(py - hb.y) <= hb.ry + prop.h * 0.5) {
        attacker.attack.hitPropIds.push(prop.id);
        damageProp(state, prop, hb.spec.damage, attacker);
      }
    }
  }

  // Projectile step & collision (fighters + destructibles).
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i]!;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.life -= dt;
    let remove = proj.life <= 0 || proj.x < BRAWL_BLAST_LEFT || proj.x > BRAWL_BLAST_RIGHT;
    if (!remove) {
      const owner = state.fighters.find((f) => f.slot === proj.ownerSlot) ?? null;
      for (const target of state.fighters) {
        if (target.slot === proj.ownerSlot || target.eliminated) continue;
        if (Math.hypot(target.x - proj.x, target.y - 38 - proj.y) <= proj.radius + 28) {
          applyHit(state, owner, target, proj.damage, proj.baseKb, proj.kbScaling, 26, 0.048, proj.hex);
          remove = true;
          break;
        }
      }
      if (!remove) {
        for (const prop of state.destructibles) {
          if (prop.broken) continue;
          if (
            proj.x + proj.radius > prop.x &&
            proj.x - proj.radius < prop.x + prop.w &&
            proj.y + proj.radius > prop.y &&
            proj.y - proj.radius < prop.y + prop.h
          ) {
            damageProp(state, prop, proj.damage, owner);
            remove = true;
            break;
          }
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

const DEFAULT_BRAWL_RECORDS: BrawlRecords = {
  matchesPlayed: 0,
  p1Wins: 0,
  totalKos: 0,
  totalSpikes: 0,
  highestDamageDealt: 0,
};

const BRAWL_SAVE_OPTS: SavePipelineOptions<BrawlRecords> = {
  key: BRAWL_STORAGE_KEY,
  currentSchemaVersion: 2,
  appVersion: '2.0.0',
  legacyAdapter: (raw) =>
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? { fromVersion: 1, payload: raw }
      : null,
  validateAndSanitize: (payload) => {
    const parsed = (payload && typeof payload === 'object' ? payload : {}) as Partial<BrawlRecords>;
    return {
      matchesPlayed: Number.isFinite(parsed.matchesPlayed) ? Number(parsed.matchesPlayed) : 0,
      p1Wins: Number.isFinite(parsed.p1Wins) ? Number(parsed.p1Wins) : 0,
      totalKos: Number.isFinite(parsed.totalKos) ? Number(parsed.totalKos) : 0,
      totalSpikes: Number.isFinite(parsed.totalSpikes) ? Number(parsed.totalSpikes) : 0,
      highestDamageDealt: Number.isFinite(parsed.highestDamageDealt)
        ? Number(parsed.highestDamageDealt)
        : 0,
    };
  },
};

function getBrawlStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadBrawlRecords(): BrawlRecords {
  const res = loadSaveWithEnvelope(getBrawlStorage(), BRAWL_SAVE_OPTS);
  return res.data ?? { ...DEFAULT_BRAWL_RECORDS };
}

export function saveBrawlRecords(records: BrawlRecords): void {
  saveWithEnvelope(getBrawlStorage(), BRAWL_SAVE_OPTS, records);
}
