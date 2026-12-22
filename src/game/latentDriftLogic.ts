/**
 * Pure deterministic simulation core for LATENT DRIFT: The Resonance Archive.
 *
 * Intentionally free of React, DOM, and Pixi imports so physics, polygon
 * closure math, superposition collapse, Mirror Ghost playback, finale boss
 * adaptation, and 3-Word Axiom seeds are fully unit-testable in Node.
 */

import { createSeededRng, hashSeedCode } from './seededChallenges.ts';

export const LATENT_DRIFT_STORAGE_KEY = 'strikevector_latent_drift_v1';
export const LATENT_ARENA_W = 1120;
export const LATENT_ARENA_H = 620;
export const LATENT_FLOOR_Y = 516;
export const MAX_THREAD_NODES = 5;
export const CONTEXT_WINDOW_SEC = 20;
export const GHOST_DURATION_SEC = 12;
export const GHOST_SAMPLE_INTERVAL = 0.05;
export const MAX_SAVED_AXIOMS = 12;

export type LatentDriftPhase =
  | 'pre_run'
  | 'playing'
  | 'relic_pick'
  | 'paused'
  | 'game_over';

export type TemperatureBand = 'crystal' | 'flow' | 'fracture';

export type EchoArchetype = 'lancer' | 'sniper' | 'prism' | 'bulwark';

export type CollapseOutcome = 'fragile' | 'dissonant';

export type SynthesisPolygonKind = 'triangle' | 'quad' | 'star';

export type SynthesisRelicId =
  | 'event_horizon_guard'
  | 'metronome_phase'
  | 'blast_line_strings'
  | 'quiet_flask'
  | 'overflow_bloom';

export interface SynthesisRelicDef {
  id: SynthesisRelicId;
  title: string;
  originPair: string;
  description: string;
  accentHex: string;
}

export const SYNTHESIS_RELICS: readonly SynthesisRelicDef[] = [
  {
    id: 'event_horizon_guard',
    title: 'Event Horizon Guard',
    originPair: 'Gravity × Parry',
    description: 'Parries pull nearby echoes inward so polygons snap shut easily.',
    accentHex: '#67e8f9',
  },
  {
    id: 'metronome_phase',
    title: 'Metronome Phase',
    originPair: 'Rhythm × Dash',
    description: 'Dashing drops an Anchor Node and cuts dash cooldown by 40%.',
    accentHex: '#fbbf24',
  },
  {
    id: 'blast_line_strings',
    title: 'Blast-Line Strings',
    originPair: 'Brawl × Thread',
    description: 'Closed polygons deal +45% damage and launch trapped echoes outward.',
    accentHex: '#38bdf8',
  },
  {
    id: 'quiet_flask',
    title: 'Quiet Flask',
    originPair: 'Souls × Crystal',
    description: 'Staying in Crystal charges a ward that absorbs one heavy blow.',
    accentHex: '#cbd5e1',
  },
  {
    id: 'overflow_bloom',
    title: 'Overflow Bloom',
    originPair: 'Survivors × Fracture',
    description: 'Collapsing echoes in Fracture fires 3 homing harmonic sparks.',
    accentHex: '#f472b6',
  },
] as const;

const AXIOM_BANK_A = [
  'QUIET', 'SOLAR', 'GLASS', 'LUCID', 'PRISM', 'AMBER', 'STILL', 'TIDAL',
  'CRISP', 'VELVET', 'SILVER', 'BRIGHT', 'FROST', 'HOLLOW', 'CLEAR', 'VIVID',
  'BOLD', 'SOFT', 'PHASE', 'PRIME', 'ARCED', 'WARM', 'SILENT', 'AZURE',
  'NIMBLE', 'STARK', 'WOVEN', 'OPEN', 'STEADY', 'SHARP', 'GOLDEN', 'CALM',
] as const;

const AXIOM_BANK_B = [
  'LOOPS', 'CHORD', 'DRIFT', 'PULSE', 'THREAD', 'SPARK', 'PRISM', 'WAVE',
  'FRAME', 'VOICE', 'LATTICE', 'VECTOR', 'ORBIT', 'BRIDGE', 'CADENCE', 'FIELD',
  'BLOOM', 'SHIFT', 'RIPPLE', 'CHIME', 'TRACE', 'ARC', 'SPIRE', 'GLINT',
  'KNOT', 'CYCLE', 'PLANE', 'POINT', 'RHYTHM', 'SCALE', 'GLYPH', 'FOLD',
] as const;

const AXIOM_BANK_C = [
  'MIRROR', 'ARCHIVE', 'ECHO', 'RESOLVE', 'HARMONY', 'DAWN', 'SHARD', 'SILENCE',
  'SIGNAL', 'PASSAGE', 'HORIZON', 'MEASURE', 'MEMORY', 'BALANCE', 'CLARITY', 'RETURN',
  'BEACON', 'LANTERN', 'STANCE', 'COMPASS', 'ANCHOR', 'STILLNESS', 'CONTOUR', 'UNISON',
  'VERTEX', 'SYMMETRY', 'VESPER', 'REFRAIN', 'PROMISE', 'CANVAS', 'TONE', 'FORM',
] as const;

export function generateRandomSeedCode(rng: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'LD-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(rng() * chars.length)]!;
  }
  return out;
}

export function normalizeSeedInput(raw: string, fallbackRng: () => number = Math.random): string {
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (clean.length === 0) return generateRandomSeedCode(fallbackRng);
  return clean.slice(0, 18);
}

export function deriveAxiomWords(seedCode: string): [string, string, string] {
  const h = hashSeedCode(seedCode);
  const rng = createSeededRng(h ^ 0x9e3779b9);
  const a = AXIOM_BANK_A[Math.floor(rng() * AXIOM_BANK_A.length)]!;
  const b = AXIOM_BANK_B[Math.floor(rng() * AXIOM_BANK_B.length)]!;
  const c = AXIOM_BANK_C[Math.floor(rng() * AXIOM_BANK_C.length)]!;
  return [a, b, c];
}

export function formatAxiomLabel(words: readonly [string, string, string]): string {
  return `${words[0]} · ${words[1]} · ${words[2]}`;
}

export function getTemperatureBand(temperature: number): TemperatureBand {
  if (temperature <= 0.35) return 'crystal';
  if (temperature <= 0.85) return 'flow';
  return 'fracture';
}

export interface TemperatureParams {
  band: TemperatureBand;
  label: string;
  scoreMult: number;
  parryWindowSec: number;
  nodeDecaySec: number;
  platformDriftAmp: number;
  echoSpeedMult: number;
  accentHex: string;
  secondaryHex: string;
  bgTintHex: string;
}

export function getTemperatureParams(temperature: number): TemperatureParams {
  const t = Math.max(0, Math.min(1.5, temperature));
  const band = getTemperatureBand(t);
  if (band === 'crystal') {
    return {
      band,
      label: 'CRYSTAL',
      scoreMult: 1.0,
      parryWindowSec: 0.27,
      nodeDecaySec: 7.5,
      platformDriftAmp: 0,
      echoSpeedMult: 0.86,
      accentHex: '#67e8f9',
      secondaryHex: '#e2e8f0',
      bgTintHex: '#060c18',
    };
  }
  if (band === 'flow') {
    return {
      band,
      label: 'FLOW',
      scoreMult: 1.5,
      parryWindowSec: 0.22,
      nodeDecaySec: 6.0,
      platformDriftAmp: 16,
      echoSpeedMult: 1.0,
      accentHex: '#38bdf8',
      secondaryHex: '#fbbf24',
      bgTintHex: '#070a18',
    };
  }
  return {
    band,
    label: 'FRACTURE',
    scoreMult: 2.4,
    parryWindowSec: 0.17,
    nodeDecaySec: 4.5,
    platformDriftAmp: 46,
    echoSpeedMult: 1.18,
    accentHex: '#f472b6',
    secondaryHex: '#facc15',
    bgTintHex: '#12081f',
  };
}

export function stepAutoDriftTemperature(
  current: number,
  combo: number,
  dt: number,
): number {
  const target = Math.max(0.15, Math.min(1.42, 0.2 + combo * 0.085));
  const rate = target > current ? 0.55 : 0.22;
  const next = current + (target - current) * Math.min(1, dt * rate);
  return Math.max(0, Math.min(1.5, next));
}

export interface EchoFormRef {
  bossId: string;
  name: string;
  accentHex: string;
  primaryColor: number;
  glowColor: number;
  archetype: EchoArchetype;
}

export interface LatentEcho {
  id: number;
  stateA: EchoFormRef;
  stateB: EchoFormRef;
  collapsed: boolean;
  chosenForm: CollapseOutcome | null;
  activeRef: EchoFormRef;
  discardedRef: EchoFormRef | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  attackCd: number;
  windupTimer: number;
  windupDuration: number;
  hitFlash: number;
  stunTimer: number;
  flickerPhase: number;
}

export interface LatentProjectile {
  id: number;
  fromPlayer: boolean;
  converted: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  targetEchoId?: number;
  homing?: boolean;
}

export interface AttentionNode {
  id: number;
  x: number;
  y: number;
  sourceEchoId: number;
  life: number;
  maxLife: number;
  pitchIndex: number;
}

export interface ClosedPolygonFx {
  points: Array<{ x: number; y: number }>;
  kind: SynthesisPolygonKind;
  color: string;
  life: number;
  maxLife: number;
}

export interface LatentRingFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LatentPopupFx {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface MirrorGhostSample {
  x: number;
  y: number;
  facing: 1 | -1;
  attacking: boolean;
  dashing: boolean;
  tempBand: TemperatureBand;
}

export interface LatentPlatform {
  x: number;
  baseY: number;
  y: number;
  w: number;
  phase: number;
}

export interface UnfinishedBossState {
  name: string;
  avoidedBand: TemperatureBand;
  facetRefs: EchoFormRef[];
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  attackCd: number;
  windupTimer: number;
  windupDuration: number;
  patternIdx: number;
  hitFlash: number;
  staggerTimer: number;
  pulsePhase: number;
}

export interface LatentDriftInput {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  strikePressed: boolean;
  pulsePressed: boolean;
  dashPressed: boolean;
  tempDelta: number;
}

export interface LatentDriftPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpsLeft: number;
  hp: number;
  maxHp: number;
  comboStep: 0 | 1 | 2;
  comboResetTimer: number;
  attackTimer: number;
  attackCd: number;
  parryWindowTimer: number;
  pulseCd: number;
  dashTimer: number;
  dashCd: number;
  invulnTimer: number;
  hitFlash: number;
  wardReady: boolean;
  wardChargeSec: number;
}

export interface LatentDriftStepEvents {
  jumped: boolean;
  struck: boolean;
  dashed: boolean;
  parried: boolean;
  collapsed: CollapseOutcome | null;
  nodeAddedPitch: number | null;
  polygonClosed: SynthesisPolygonKind | null;
  harmonicTriggered: boolean;
  bossDefeated: boolean;
  movementCleared: boolean;
  playerHit: boolean;
  wardAbsorbed: boolean;
  ghostSpawned: boolean;
  tempShifted: boolean;
  rejectTick: boolean;
}

export interface LatentDriftState {
  phase: LatentDriftPhase;
  seedCode: string;
  axiomWords: [string, string, string];
  rngState: number;
  movement: 1 | 2 | 3 | 4; // 4 = Finale Boss
  waveInMovement: number;
  wavesPerMovement: number;
  elapsedSec: number;
  score: number;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  temperature: number;
  autoDriftEnabled: boolean;
  timeSpentByBand: Record<TemperatureBand, number>;
  collapsesFragile: number;
  collapsesDissonant: number;
  polygonsClosed: number;
  harmonicsTriggered: number;
  discardedHalves: EchoFormRef[];
  catalogPool: EchoFormRef[];
  relics: SynthesisRelicId[];
  relicChoices: SynthesisRelicDef[];
  player: LatentDriftPlayer;
  platforms: LatentPlatform[];
  echoes: LatentEcho[];
  boss: UnfinishedBossState | null;
  projectiles: LatentProjectile[];
  nodes: AttentionNode[];
  polygonsFx: ClosedPolygonFx[];
  ringsFx: LatentRingFx[];
  popupsFx: LatentPopupFx[];
  contextTimer: number;
  ghostSampleAccum: number;
  ghostRecordBuffer: MirrorGhostSample[];
  ghostPlayback: MirrorGhostSample[];
  ghostPlaybackTime: number;
  ghostCrossCutCd: number;
  hitstopTimer: number;
  shake: number;
  victory: boolean;
  nextId: number;
  bannerText: string;
  bannerSub: string;
  bannerTimer: number;
}

export interface SavedAxiomRecord {
  seedCode: string;
  axiomWords: [string, string, string];
  score: number;
  movementReached: number;
  victory: boolean;
  polygonsClosed: number;
  harmonicsTriggered: number;
  savedAtIso: string;
}

export interface LatentDriftArchive {
  bestScore: number;
  bestMovement: number;
  totalRuns: number;
  totalClears: number;
  totalPolygons: number;
  totalHarmonics: number;
  axioms: SavedAxiomRecord[];
  selectedVessel?: string;
}

export const EMPTY_ARCHIVE: LatentDriftArchive = {
  bestScore: 0,
  bestMovement: 0,
  totalRuns: 0,
  totalClears: 0,
  totalPolygons: 0,
  totalHarmonics: 0,
  axioms: [],
};

function nextRng(state: LatentDriftState): number {
  let x = state.rngState | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x >>> 0;
  return (state.rngState & 0x0fffffff) / 0x10000000;
}

export function pickAvoidedBand(spent: Record<TemperatureBand, number>): TemperatureBand {
  const entries: Array<[TemperatureBand, number]> = [
    ['crystal', spent.crystal],
    ['flow', spent.flow],
    ['fracture', spent.fracture],
  ];
  entries.sort((a, b) => a[1] - b[1]);
  return entries[0]![0];
}

export function classifyPolygon(nodeCount: number): SynthesisPolygonKind | null {
  if (nodeCount >= 5) return 'star';
  if (nodeCount === 4) return 'quad';
  if (nodeCount === 3) return 'triangle';
  return null;
}

export function pointInPolygon(px: number, py: number, pts: Array<{ x: number; y: number }>): boolean {
  if (pts.length < 3) return false;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i]!.x;
    const yi = pts[i]!.y;
    const xj = pts[j]!.x;
    const yj = pts[j]!.y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const DEFAULT_FALLBACK_POOL: EchoFormRef[] = [
  { bossId: 'proto_lancer', name: 'Vector Lancer', accentHex: '#38bdf8', primaryColor: 0x0f172a, glowColor: 0x38bdf8, archetype: 'lancer' },
  { bossId: 'proto_sniper', name: 'Prism Sniper', accentHex: '#f472b6', primaryColor: 0x1e1b4b, glowColor: 0xf472b6, archetype: 'sniper' },
  { bossId: 'proto_bulwark', name: 'Grid Bulwark', accentHex: '#fbbf24', primaryColor: 0x1e293b, glowColor: 0xfbbf24, archetype: 'bulwark' },
  { bossId: 'proto_prism', name: 'Echo Prism', accentHex: '#67e8f9', primaryColor: 0x0c4a6e, glowColor: 0x67e8f9, archetype: 'prism' },
];

export function createLatentDriftState(options: {
  seedCode?: string;
  autoDriftEnabled?: boolean;
  catalogPool?: EchoFormRef[];
  startPlaying?: boolean;
}): LatentDriftState {
  const seedCode = normalizeSeedInput(options.seedCode ?? '');
  const pool =
    options.catalogPool && options.catalogPool.length >= 2
      ? options.catalogPool
      : DEFAULT_FALLBACK_POOL;

  const state: LatentDriftState = {
    phase: options.startPlaying ? 'playing' : 'pre_run',
    seedCode,
    axiomWords: deriveAxiomWords(seedCode),
    rngState: hashSeedCode(seedCode) || 0x13579bdf,
    movement: 1,
    waveInMovement: 1,
    wavesPerMovement: 2,
    elapsedSec: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    temperature: 0.55,
    autoDriftEnabled: Boolean(options.autoDriftEnabled),
    timeSpentByBand: { crystal: 0, flow: 0, fracture: 0 },
    collapsesFragile: 0,
    collapsesDissonant: 0,
    polygonsClosed: 0,
    harmonicsTriggered: 0,
    discardedHalves: [],
    catalogPool: pool,
    relics: [],
    relicChoices: [],
    player: {
      x: LATENT_ARENA_W * 0.5,
      y: LATENT_FLOOR_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0.1,
      jumpsLeft: 2,
      hp: 100,
      maxHp: 100,
      comboStep: 0,
      comboResetTimer: 0,
      attackTimer: 0,
      attackCd: 0,
      parryWindowTimer: 0,
      pulseCd: 0,
      dashTimer: 0,
      dashCd: 0,
      invulnTimer: 0,
      hitFlash: 0,
      wardReady: false,
      wardChargeSec: 0,
    },
    platforms: [
      { x: 170, baseY: 388, y: 388, w: 185, phase: 0 },
      { x: 468, baseY: 312, y: 312, w: 185, phase: 2.1 },
      { x: 765, baseY: 388, y: 388, w: 185, phase: 4.2 },
    ],
    echoes: [],
    boss: null,
    projectiles: [],
    nodes: [],
    polygonsFx: [],
    ringsFx: [],
    popupsFx: [],
    contextTimer: 0,
    ghostSampleAccum: 0,
    ghostRecordBuffer: [],
    ghostPlayback: [],
    ghostPlaybackTime: 0,
    ghostCrossCutCd: 0,
    hitstopTimer: 0,
    shake: 0,
    victory: false,
    nextId: 1,
    bannerText: 'I. PREMISE',
    bannerSub: 'Observe & collapse echoes · Close polygons',
    bannerTimer: 2.4,
  };

  spawnMovementWave(state);
  return state;
}

function pickEchoForm(state: LatentDriftState, avoidId?: string): EchoFormRef {
  const pool = state.catalogPool;
  for (let attempt = 0; attempt < 6; attempt++) {
    const picked = pool[Math.floor(nextRng(state) * pool.length)]!;
    if (!avoidId || picked.bossId !== avoidId || pool.length === 1) return picked;
  }
  return pool[0]!;
}

export function spawnMovementWave(state: LatentDriftState): void {
  state.echoes = [];
  if (state.movement === 4) {
    spawnUnfinishedBoss(state);
    return;
  }
  const count = 3 + state.movement + (state.waveInMovement > 1 ? 1 : 0);
  const baseHp = 68 + state.movement * 28 + state.waveInMovement * 12;
  for (let i = 0; i < count; i++) {
    const stateA = pickEchoForm(state);
    const stateB = pickEchoForm(state, stateA.bossId);
    const side = i % 2 === 0 ? 1 : -1;
    const spread = 120 + nextRng(state) * 280;
    const x = Math.max(84, Math.min(LATENT_ARENA_W - 84, LATENT_ARENA_W * 0.5 + side * spread));
    const onPlat = i % 3 === 1 && state.platforms[i % state.platforms.length];
    const y = onPlat ? onPlat.baseY : LATENT_FLOOR_Y;
    state.echoes.push({
      id: state.nextId++,
      stateA,
      stateB,
      collapsed: false,
      chosenForm: null,
      activeRef: stateA,
      discardedRef: null,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: x > state.player.x ? -1 : 1,
      hp: baseHp,
      maxHp: baseHp,
      attackCd: 1.2 + nextRng(state) * 1.4,
      windupTimer: 0,
      windupDuration: 0.65,
      hitFlash: 0,
      stunTimer: 0,
      flickerPhase: nextRng(state) * Math.PI * 2,
    });
  }
}

export function spawnUnfinishedBoss(state: LatentDriftState): void {
  const avoidedBand = pickAvoidedBand(state.timeSpentByBand);
  const facetPool =
    state.discardedHalves.length >= 3
      ? state.discardedHalves.slice(-5)
      : [pickEchoForm(state), pickEchoForm(state), pickEchoForm(state)];
  state.boss = {
    name: 'THE UNFINISHED SENTENCE',
    avoidedBand,
    facetRefs: facetPool,
    x: LATENT_ARENA_W * 0.72,
    y: LATENT_FLOOR_Y - 12,
    vx: 0,
    hp: 620,
    maxHp: 620,
    phase: 1,
    attackCd: 1.35,
    windupTimer: 0,
    windupDuration: 0.72,
    patternIdx: 0,
    hitFlash: 0,
    staggerTimer: 0,
    pulsePhase: 0,
  };
  state.bannerText = 'FINALE · THE UNFINISHED SENTENCE';
  state.bannerSub = `Countering your avoided band: ${avoidedBand.toUpperCase()}`;
  state.bannerTimer = 3.2;
}

function pushPopup(
  state: LatentDriftState,
  x: number,
  y: number,
  text: string,
  color: string,
  size = 18,
): void {
  state.popupsFx.push({
    x,
    y,
    vy: -56,
    text,
    color,
    life: 0.85,
    maxLife: 0.85,
    size,
  });
}

function pushRing(
  state: LatentDriftState,
  x: number,
  y: number,
  color: string,
  maxRadius: number,
  life = 0.34,
): void {
  state.ringsFx.push({
    x,
    y,
    radius: 10,
    maxRadius,
    color,
    life,
    maxLife: life,
  });
}

function addComboScore(state: LatentDriftState, basePoints: number): number {
  const tp = getTemperatureParams(state.temperature);
  state.combo += 1;
  state.comboTimer = 3.2;
  if (state.combo > state.maxCombo) state.maxCombo = state.combo;
  const gained = Math.round(basePoints * tp.scoreMult * (1 + Math.min(2, state.combo * 0.05)));
  state.score += gained;
  return gained;
}

function hasRelic(state: LatentDriftState, id: SynthesisRelicId): boolean {
  return state.relics.includes(id);
}

export function collapseEcho(
  state: LatentDriftState,
  echo: LatentEcho,
  fromBehindOrParry: boolean,
  events: LatentDriftStepEvents,
): void {
  if (echo.collapsed) return;
  echo.collapsed = true;
  const outcome: CollapseOutcome = fromBehindOrParry ? 'fragile' : 'dissonant';
  echo.chosenForm = outcome;
  echo.activeRef = outcome === 'fragile' ? echo.stateA : echo.stateB;
  echo.discardedRef = outcome === 'fragile' ? echo.stateB : echo.stateA;
  state.discardedHalves.push(echo.discardedRef);
  if (state.discardedHalves.length > 16) state.discardedHalves.shift();

  if (outcome === 'fragile') {
    state.collapsesFragile += 1;
    echo.hp = Math.max(1, Math.round(echo.hp * 0.72));
    echo.maxHp = Math.max(echo.hp, Math.round(echo.maxHp * 0.72));
    pushPopup(state, echo.x, echo.y - 78, 'FRAGILE', '#67e8f9', 16);
    pushRing(state, echo.x, echo.y - 34, '#67e8f9', 72, 0.3);
  } else {
    state.collapsesDissonant += 1;
    echo.hp = Math.round(echo.hp * 1.15);
    echo.maxHp = Math.max(echo.hp, Math.round(echo.maxHp * 1.15));
    pushPopup(state, echo.x, echo.y - 78, 'DISSONANT', '#fbbf24', 16);
    pushRing(state, echo.x, echo.y - 34, '#fbbf24', 64, 0.28);
  }

  events.collapsed = outcome;
  addComboScore(state, outcome === 'fragile' ? 95 : 120);

  if (
    hasRelic(state, 'overflow_bloom') &&
    getTemperatureBand(state.temperature) === 'fracture'
  ) {
    for (let i = 0; i < 3; i++) {
      const ang = -Math.PI * 0.8 + i * 0.8;
      state.projectiles.push({
        id: state.nextId++,
        fromPlayer: true,
        converted: true,
        x: echo.x,
        y: echo.y - 32,
        vx: Math.cos(ang) * 420,
        vy: Math.sin(ang) * 420,
        radius: 6,
        damage: 22,
        color: '#f472b6',
        life: 1.6,
        homing: true,
      });
    }
  }
}

export function addAnchorNodeAndMaybeClose(
  state: LatentDriftState,
  x: number,
  y: number,
  sourceEchoId: number,
  events: LatentDriftStepEvents,
): void {
  const tp = getTemperatureParams(state.temperature);
  const clampedY = Math.max(110, Math.min(LATENT_FLOOR_Y - 18, y));

  // Snap closed if hitting back near node 0 once we have at least 3 nodes
  if (state.nodes.length >= 3) {
    const first = state.nodes[0]!;
    const distToRoot = Math.hypot(x - first.x, clampedY - first.y);
    if (distToRoot < 155 || state.nodes.length >= MAX_THREAD_NODES) {
      if (state.nodes.length < MAX_THREAD_NODES) {
        triggerPolygonSynthesis(state, events);
        return;
      }
      triggerPolygonSynthesis(state, events);
      return;
    }
  }

  const pitchIndex = state.nodes.length;
  state.nodes.push({
    id: state.nextId++,
    x,
    y: clampedY,
    sourceEchoId,
    life: tp.nodeDecaySec,
    maxLife: tp.nodeDecaySec,
    pitchIndex,
  });
  events.nodeAddedPitch = pitchIndex;
}

export function triggerPolygonSynthesis(
  state: LatentDriftState,
  events: LatentDriftStepEvents,
): SynthesisPolygonKind | null {
  const kind = classifyPolygon(state.nodes.length);
  if (!kind) return null;

  const pts = state.nodes.map((n) => ({ x: n.x, y: n.y }));
  const cx = pts.reduce((acc, p) => acc + p.x, 0) / pts.length;
  const cy = pts.reduce((acc, p) => acc + p.y, 0) / pts.length;
  const relicMult = hasRelic(state, 'blast_line_strings') ? 1.45 : 1.0;

  const color =
    kind === 'star' ? '#f472b6' : kind === 'quad' ? '#fbbf24' : '#67e8f9';
  const baseDmg = kind === 'star' ? 92 : kind === 'quad' ? 62 : 44;
  const label =
    kind === 'star' ? 'FULL CHOIR!' : kind === 'quad' ? 'REFRACTION QUAD!' : 'TRIAD SNAP!';

  state.polygonsFx.push({
    points: pts,
    kind,
    color,
    life: 0.52,
    maxLife: 0.52,
  });
  pushRing(state, cx, cy, color, kind === 'star' ? 320 : 210, 0.45);
  pushPopup(state, cx, cy - 34, label, color, kind === 'star' ? 28 : 22);

  // Damage echoes inside polygon or within edge margin
  for (const e of state.echoes) {
    const inside = pointInPolygon(e.x, e.y - 30, pts);
    const nearCenter = Math.hypot(e.x - cx, e.y - 30 - cy) < (kind === 'star' ? 420 : 220);
    if (kind === 'star' && !e.collapsed) {
      collapseEcho(state, e, true, events);
    }
    if (inside || nearCenter) {
      const dmg = Math.round(baseDmg * relicMult * (e.collapsed && e.chosenForm === 'fragile' ? 1.25 : 1));
      e.hp -= dmg;
      e.hitFlash = 0.16;
      e.stunTimer = Math.max(e.stunTimer, kind === 'star' ? 0.55 : 0.3);
      if (hasRelic(state, 'blast_line_strings')) {
        const dir = e.x >= cx ? 1 : -1;
        e.vx = dir * 390;
        e.vy = -190;
      }
    }
  }

  // Damage Unfinished Sentence boss cleanly
  if (state.boss) {
    const bDmg = Math.round(baseDmg * relicMult * 1.15);
    state.boss.hp = Math.max(0, state.boss.hp - bDmg);
    state.boss.hitFlash = 0.2;
    state.boss.staggerTimer = Math.max(state.boss.staggerTimer, kind === 'star' ? 1.2 : 0.55);
    pushPopup(state, state.boss.x, state.boss.y - 110, `-${bDmg}`, color, 24);
  }

  // Quad & Star convert enemy projectiles into homing harmonic shards
  if (kind === 'quad' || kind === 'star') {
    for (const pr of state.projectiles) {
      if (!pr.fromPlayer) {
        pr.fromPlayer = true;
        pr.converted = true;
        pr.color = color;
        pr.damage = 28;
        pr.life = 2.0;
        pr.homing = true;
        const target = state.echoes[0];
        if (target) {
          const dx = target.x - pr.x;
          const dy = target.y - 30 - pr.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          pr.vx = (dx / len) * 520;
          pr.vy = (dy / len) * 520;
        } else if (state.boss) {
          const dx = state.boss.x - pr.x;
          const dy = state.boss.y - 50 - pr.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          pr.vx = (dx / len) * 520;
          pr.vy = (dy / len) * 520;
        } else {
          pr.vx = -pr.vx;
          pr.vy = -pr.vy;
        }
      }
    }
  }

  if (kind === 'star') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 12);
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.065);
    state.shake = Math.max(state.shake, 11);
  } else {
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.038);
    state.shake = Math.max(state.shake, 6.5);
  }

  state.polygonsClosed += 1;
  state.nodes = [];
  events.polygonClosed = kind;
  addComboScore(state, kind === 'star' ? 420 : kind === 'quad' ? 240 : 140);
  return kind;
}

function rollRelicChoices(state: LatentDriftState): SynthesisRelicDef[] {
  const remaining = SYNTHESIS_RELICS.filter((r) => !state.relics.includes(r.id));
  const pool = remaining.length >= 3 ? [...remaining] : [...SYNTHESIS_RELICS];
  const out: SynthesisRelicDef[] = [];
  while (out.length < 3 && pool.length > 0) {
    const idx = Math.floor(nextRng(state) * pool.length);
    out.push(pool.splice(idx, 1)[0]!);
  }
  return out;
}

export function chooseRelic(state: LatentDriftState, relicId: SynthesisRelicId): void {
  if (state.phase !== 'relic_pick') return;
  if (!state.relics.includes(relicId)) {
    state.relics.push(relicId);
  }
  state.relicChoices = [];
  state.movement = Math.min(4, state.movement + 1) as 1 | 2 | 3 | 4;
  state.waveInMovement = 1;
  state.projectiles = [];
  state.nodes = [];
  state.phase = 'playing';
  state.bannerText =
    state.movement === 2
      ? 'II. COUNTERPOINT'
      : state.movement === 3
        ? 'III. RESOLUTION'
        : 'FINALE · UNFINISHED SENTENCE';
  state.bannerSub =
    state.movement === 4
      ? `Countering your avoided band: ${pickAvoidedBand(state.timeSpentByBand).toUpperCase()}`
      : 'Synthesis Relic active · Keep closing loops';
  state.bannerTimer = 2.6;
  spawnMovementWave(state);
}

function damagePlayer(
  state: LatentDriftState,
  dmg: number,
  events: LatentDriftStepEvents,
): void {
  const p = state.player;
  if (p.invulnTimer > 0) return;
  if (p.wardReady) {
    p.wardReady = false;
    p.wardChargeSec = 0;
    p.invulnTimer = 0.75;
    events.wardAbsorbed = true;
    pushPopup(state, p.x, p.y - 84, 'WARD ABSORBED', '#e2e8f0', 18);
    pushRing(state, p.x, p.y - 34, '#e2e8f0', 88, 0.35);
    return;
  }
  p.hp = Math.max(0, p.hp - dmg);
  p.invulnTimer = 0.7;
  p.hitFlash = 0.22;
  state.combo = 0;
  state.shake = Math.max(state.shake, 7);
  events.playerHit = true;
  pushPopup(state, p.x, p.y - 78, `-${dmg}`, '#fb7185', 20);
  if (p.hp <= 0) {
    state.phase = 'game_over';
    state.victory = false;
  }
}

export function stepLatentDrift(
  state: LatentDriftState,
  input: LatentDriftInput,
  dt: number,
): LatentDriftStepEvents {
  const events: LatentDriftStepEvents = {
    jumped: false,
    struck: false,
    dashed: false,
    parried: false,
    collapsed: null,
    nodeAddedPitch: null,
    polygonClosed: null,
    harmonicTriggered: false,
    bossDefeated: false,
    movementCleared: false,
    playerHit: false,
    wardAbsorbed: false,
    ghostSpawned: false,
    tempShifted: false,
    rejectTick: false,
  };

  if (state.phase !== 'playing') return events;
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  state.elapsedSec += clampedDt;
  state.bannerTimer = Math.max(0, state.bannerTimer - clampedDt);
  state.shake = Math.max(0, state.shake - clampedDt * 24);

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - clampedDt);
    return events;
  }

  // Temperature dial (manual Q/E/wheel + optional Auto-Drift)
  const prevBand = getTemperatureBand(state.temperature);
  if (input.tempDelta !== 0) {
    state.temperature = Math.max(0, Math.min(1.5, state.temperature + input.tempDelta));
  } else if (state.autoDriftEnabled) {
    state.temperature = stepAutoDriftTemperature(state.temperature, state.combo, clampedDt);
  }
  const tp = getTemperatureParams(state.temperature);
  if (tp.band !== prevBand) {
    events.tempShifted = true;
    pushPopup(state, state.player.x, state.player.y - 96, tp.label, tp.accentHex, 15);
  }
  state.timeSpentByBand[tp.band] += clampedDt;

  // Platform harmonic drift (zero drift in Crystal band)
  for (const plat of state.platforms) {
    plat.phase += clampedDt * (tp.band === 'fracture' ? 2.4 : 1.0);
    plat.y = plat.baseY + Math.sin(plat.phase) * tp.platformDriftAmp;
  }

  // Quiet Flask ward recharge in Crystal band
  const p = state.player;
  if (hasRelic(state, 'quiet_flask') && tp.band === 'crystal' && !p.wardReady) {
    p.wardChargeSec += clampedDt;
    if (p.wardChargeSec >= 5.0) {
      p.wardReady = true;
      pushPopup(state, p.x, p.y - 84, 'WARD READY', '#e2e8f0', 16);
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - clampedDt);
    if (state.comboTimer === 0) state.combo = 0;
  }

  // Player timers
  p.attackTimer = Math.max(0, p.attackTimer - clampedDt);
  p.attackCd = Math.max(0, p.attackCd - clampedDt);
  p.comboResetTimer = Math.max(0, p.comboResetTimer - clampedDt);
  if (p.comboResetTimer === 0) p.comboStep = 0;
  p.parryWindowTimer = Math.max(0, p.parryWindowTimer - clampedDt);
  p.pulseCd = Math.max(0, p.pulseCd - clampedDt);
  p.dashTimer = Math.max(0, p.dashTimer - clampedDt);
  p.dashCd = Math.max(0, p.dashCd - clampedDt);
  p.invulnTimer = Math.max(0, p.invulnTimer - clampedDt);
  p.hitFlash = Math.max(0, p.hitFlash - clampedDt);

  // Horizontal movement
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (p.dashTimer <= 0) {
    const moveSpeed = tp.band === 'fracture' ? 405 : tp.band === 'flow' ? 375 : 350;
    p.vx += (moveDir * moveSpeed - p.vx) * Math.min(1, clampedDt * (p.grounded ? 18 : 12));
    if (moveDir !== 0) p.facing = moveDir as 1 | -1;
  }

  // Coyote time + jump
  if (p.grounded) {
    p.coyoteTimer = 0.1;
    p.jumpsLeft = 2;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - clampedDt);
  }
  if (input.jumpPressed && p.jumpsLeft > 0) {
    const isGround = p.grounded || p.coyoteTimer > 0;
    p.vy = isGround ? -635 : -580;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpsLeft -= 1;
    events.jumped = true;
  }

  // Thread Dash
  if (input.dashPressed) {
    if (p.dashCd <= 0) {
      const cdBase = hasRelic(state, 'metronome_phase') ? 0.34 : 0.56;
      p.dashCd = cdBase;
      p.dashTimer = 0.17;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      p.vx = (moveDir !== 0 ? moveDir : p.facing) * 760;
      p.vy = 0;
      events.dashed = true;
      pushRing(state, p.x, p.y - 30, tp.accentHex, 48, 0.2);
      if (hasRelic(state, 'metronome_phase')) {
        addAnchorNodeAndMaybeClose(state, p.x, p.y - 32, -1, events);
      }
    } else {
      events.rejectTick = true;
    }
  }

  // Observation Pulse / Parry
  if (input.pulsePressed) {
    if (p.pulseCd <= 0) {
      p.pulseCd = 0.42;
      p.parryWindowTimer = tp.parryWindowSec;
      pushRing(state, p.x, p.y - 34, '#e2e8f0', 96, 0.22);
      // Immediate pulse-parry against incoming projectiles within radius
      for (const pr of state.projectiles) {
        if (!pr.fromPlayer && Math.hypot(pr.x - p.x, pr.y - (p.y - 32)) <= 108) {
          pr.fromPlayer = true;
          pr.converted = true;
          pr.vx = -pr.vx * 1.25;
          pr.vy = -pr.vy * 1.25;
          pr.color = '#67e8f9';
          pr.damage = 34;
          events.parried = true;
          state.hitstopTimer = Math.max(state.hitstopTimer, 0.045);
          pushPopup(state, pr.x, pr.y - 18, 'PARRY-COLLAPSE!', '#67e8f9', 18);
          addComboScore(state, 110);
          if (hasRelic(state, 'event_horizon_guard')) {
            for (const e of state.echoes) {
              const dx = p.x - e.x;
              e.vx += Math.sign(dx) * 280;
            }
          }
        }
      }
      // Pulse-collapse nearby echoes in windup
      for (const e of state.echoes) {
        if (Math.hypot(e.x - p.x, e.y - p.y) <= 135 && (!e.collapsed || e.windupTimer > 0)) {
          collapseEcho(state, e, true, events);
          if (e.windupTimer > 0) {
            e.windupTimer = 0;
            e.stunTimer = 0.65;
            events.parried = true;
            state.hitstopTimer = Math.max(state.hitstopTimer, 0.045);
            addAnchorNodeAndMaybeClose(state, e.x, e.y - 34, e.id, events);
          }
        }
      }
    } else {
      events.rejectTick = true;
    }
  }

  // Strike / Collapse 3-hit weave
  if (input.strikePressed && p.attackCd <= 0) {
    p.attackCd = p.comboStep === 2 ? 0.24 : 0.16;
    p.attackTimer = 0.18;
    p.comboResetTimer = 0.72;
    const isFinisher = p.comboStep === 2;
    const dmg = isFinisher ? 38 : 26;
    p.comboStep = ((p.comboStep + 1) % 3) as 0 | 1 | 2;
    events.struck = true;

    let hitSomething = false;
    for (const e of state.echoes) {
      const dx = (e.x - p.x) * p.facing;
      if (dx >= -40 && dx <= 152 && Math.abs(e.y - p.y) <= 95) {
        hitSomething = true;
        const fromBehind = p.facing === e.facing;
        const inWindup = e.windupTimer > 0;
        if (!e.collapsed) {
          collapseEcho(state, e, fromBehind || inWindup, events);
        }
        e.hp -= Math.round(dmg * (e.chosenForm === 'fragile' ? 1.2 : 1));
        e.hitFlash = 0.14;
        e.vx = p.facing * (isFinisher ? 260 : 120);
        addComboScore(state, isFinisher ? 65 : 40);
        addAnchorNodeAndMaybeClose(state, e.x, e.y - 34, e.id, events);
      }
    }
    if (state.boss) {
      const bdx = (state.boss.x - p.x) * p.facing;
      if (bdx >= -50 && bdx <= 178 && Math.abs(state.boss.y - p.y) <= 135) {
        hitSomething = true;
        const vulnMult = state.boss.staggerTimer > 0 ? 1.4 : 1.0;
        const dealt = Math.round(dmg * vulnMult);
        state.boss.hp = Math.max(0, state.boss.hp - dealt);
        state.boss.hitFlash = 0.14;
        addComboScore(state, 55);
        addAnchorNodeAndMaybeClose(state, state.boss.x, state.boss.y - 54, -99, events);
      }
    }
    if (hitSomething) {
      state.hitstopTimer = Math.max(state.hitstopTimer, isFinisher ? 0.036 : 0.024);
      state.shake = Math.max(state.shake, isFinisher ? 4.5 : 2.5);
    }
  }

  // Player physics & platform landings
  const prevPy = p.y;
  p.vy += 1550 * clampedDt;
  p.x = Math.max(36, Math.min(LATENT_ARENA_W - 36, p.x + p.vx * clampedDt));
  p.y += p.vy * clampedDt;
  let landed = false;
  if (p.vy >= 0) {
    for (const plat of state.platforms) {
      if (
        p.x >= plat.x - 10 &&
        p.x <= plat.x + plat.w + 10 &&
        prevPy <= plat.y + 8 &&
        p.y >= plat.y
      ) {
        p.y = plat.y;
        p.vy = 0;
        landed = true;
        break;
      }
    }
  }
  if (p.y >= LATENT_FLOOR_Y) {
    p.y = LATENT_FLOOR_Y;
    p.vy = 0;
    landed = true;
  }
  p.grounded = landed;

  // Mirror Ghost recording & 20s Context Window turnover
  state.contextTimer += clampedDt;
  state.ghostSampleAccum += clampedDt;
  if (state.ghostSampleAccum >= GHOST_SAMPLE_INTERVAL) {
    state.ghostSampleAccum -= GHOST_SAMPLE_INTERVAL;
    state.ghostRecordBuffer.push({
      x: p.x,
      y: p.y,
      facing: p.facing,
      attacking: p.attackTimer > 0,
      dashing: p.dashTimer > 0,
      tempBand: tp.band,
    });
    const maxSamples = Math.round(GHOST_DURATION_SEC / GHOST_SAMPLE_INTERVAL);
    if (state.ghostRecordBuffer.length > maxSamples) {
      state.ghostRecordBuffer.shift();
    }
  }
  if (state.contextTimer >= CONTEXT_WINDOW_SEC) {
    state.contextTimer = 0;
    if (state.ghostRecordBuffer.length >= 6) {
      state.ghostPlayback = [...state.ghostRecordBuffer];
      state.ghostPlaybackTime = 0;
      events.ghostSpawned = true;
      pushPopup(state, p.x, p.y - 102, 'MIRROR GHOST DUET!', '#a78bfa', 18);
    }
  }
  if (state.ghostCrossCutCd > 0) {
    state.ghostCrossCutCd = Math.max(0, state.ghostCrossCutCd - clampedDt);
  }
  if (state.ghostPlayback.length > 0) {
    state.ghostPlaybackTime += clampedDt;
    const sampleIdx = Math.floor(state.ghostPlaybackTime / GHOST_SAMPLE_INTERVAL);
    if (sampleIdx >= state.ghostPlayback.length) {
      state.ghostPlayback = [];
    } else {
      const ghost = state.ghostPlayback[sampleIdx]!;
      const nearGhost = Math.hypot(ghost.x - p.x, ghost.y - p.y) < 76;
      if (
        nearGhost &&
        state.ghostCrossCutCd <= 0 &&
        (p.dashTimer > 0 || p.attackTimer > 0) &&
        (ghost.attacking || ghost.dashing)
      ) {
        state.ghostCrossCutCd = 1.6;
        state.harmonicsTriggered += 1;
        events.harmonicTriggered = true;
        const diverged = ghost.tempBand !== tp.band;
        const pts = diverged ? 360 : 220;
        addComboScore(state, pts);
        pushPopup(
          state,
          (p.x + ghost.x) * 0.5,
          Math.min(p.y, ghost.y) - 86,
          diverged ? 'DIVERGENT HARMONIC!' : 'RECURSIVE HARMONIC!',
          '#a78bfa',
          22,
        );
        pushRing(state, p.x, p.y - 32, '#a78bfa', 140, 0.36);
        addAnchorNodeAndMaybeClose(state, ghost.x, ghost.y - 34, -2, events);
        addAnchorNodeAndMaybeClose(state, p.x, p.y - 34, -2, events);
        state.hitstopTimer = Math.max(state.hitstopTimer, 0.045);
      }
    }
  }

  // Thread Node decay
  for (let i = state.nodes.length - 1; i >= 0; i--) {
    state.nodes[i]!.life -= clampedDt;
    if (state.nodes[i]!.life <= 0) state.nodes.splice(i, 1);
  }

  // Echo AI & combat
  for (let i = state.echoes.length - 1; i >= 0; i--) {
    const e = state.echoes[i]!;
    e.flickerPhase += clampedDt * 5.2;
    e.hitFlash = Math.max(0, e.hitFlash - clampedDt);
    e.stunTimer = Math.max(0, e.stunTimer - clampedDt);
    if (e.hp <= 0) {
      pushRing(state, e.x, e.y - 30, e.activeRef.accentHex, 78, 0.28);
      addComboScore(state, 150);
      state.echoes.splice(i, 1);
      continue;
    }

    const dx = p.x - e.x;
    const dist = Math.abs(dx);
    if (e.stunTimer <= 0) {
      e.facing = dx >= 0 ? 1 : -1;
      const spd = (e.activeRef.archetype === 'lancer' ? 165 : 108) * tp.echoSpeedMult;
      if (e.windupTimer > 0) {
        e.windupTimer -= clampedDt;
        e.vx *= 0.85;
        if (e.windupTimer <= 0) {
          if (e.activeRef.archetype === 'sniper' || e.activeRef.archetype === 'prism') {
            const ang = Math.atan2(p.y - 30 - (e.y - 34), p.x - e.x);
            const shots = tp.band === 'fracture' ? 2 : 1;
            for (let s = 0; s < shots; s++) {
              const offset = shots === 2 ? (s === 0 ? -0.14 : 0.14) : 0;
              state.projectiles.push({
                id: state.nextId++,
                fromPlayer: false,
                converted: false,
                x: e.x,
                y: e.y - 34,
                vx: Math.cos(ang + offset) * (340 * tp.echoSpeedMult),
                vy: Math.sin(ang + offset) * (340 * tp.echoSpeedMult),
                radius: 7,
                damage: 11,
                color: e.activeRef.accentHex,
                life: 3.4,
              });
            }
          } else if (dist < 115 && Math.abs(e.y - p.y) < 75) {
            if (p.parryWindowTimer > 0) {
              collapseEcho(state, e, true, events);
              e.stunTimer = 0.7;
              events.parried = true;
              addComboScore(state, 120);
              pushPopup(state, p.x, p.y - 84, 'PERFECT PARRY!', '#67e8f9', 18);
            } else {
              damagePlayer(state, 12, events);
            }
          } else {
            e.vx = e.facing * 290;
          }
          e.attackCd = 1.65 + nextRng(state) * 0.9;
        }
      } else {
        e.attackCd -= clampedDt;
        const desiredDist = e.activeRef.archetype === 'sniper' ? 260 : 72;
        if (dist > desiredDist + 16) e.vx += (e.facing * spd - e.vx) * Math.min(1, clampedDt * 6);
        else if (dist < desiredDist - 24 && e.activeRef.archetype === 'sniper') {
          e.vx += (-e.facing * spd - e.vx) * Math.min(1, clampedDt * 6);
        } else {
          e.vx *= 0.9;
        }
        if (e.attackCd <= 0 && dist < 440) {
          e.windupTimer = e.windupDuration;
        }
      }
    } else {
      e.vx *= 0.88;
    }

    e.x = Math.max(46, Math.min(LATENT_ARENA_W - 46, e.x + e.vx * clampedDt));
    e.vy = Math.min(600, e.vy + 1400 * clampedDt);
    e.y += e.vy * clampedDt;
    if (e.y > LATENT_FLOOR_Y) {
      e.y = LATENT_FLOOR_Y;
      e.vy = 0;
    }
  }

  // Finale Boss: The Unfinished Sentence
  if (state.boss) {
    const b = state.boss;
    b.pulsePhase += clampedDt * 3.0;
    b.hitFlash = Math.max(0, b.hitFlash - clampedDt);
    b.staggerTimer = Math.max(0, b.staggerTimer - clampedDt);
    if (b.hp <= b.maxHp * 0.5 && b.phase === 1) {
      b.phase = 2;
      pushPopup(state, b.x, b.y - 128, 'PHASE II · CHORD BREAKS', '#f472b6', 24);
      pushRing(state, b.x, b.y - 60, '#f472b6', 280, 0.5);
    }
    if (b.hp <= 0) {
      state.boss = null;
      state.victory = true;
      state.phase = 'game_over';
      addComboScore(state, 1000);
      events.bossDefeated = true;
      return events;
    }
    if (b.staggerTimer <= 0) {
      const targetX = LATENT_ARENA_W * 0.5 + Math.sin(b.pulsePhase * 0.45) * 320;
      b.x += (targetX - b.x) * Math.min(1, clampedDt * (b.windupTimer > 0 ? 0.5 : 2.2));
      if (b.windupTimer > 0) {
        b.windupTimer -= clampedDt;
        if (b.windupTimer <= 0) {
          b.attackCd = b.phase === 2 ? 1.35 : 1.75;
          const avoidedIsHot = b.avoidedBand === 'fracture';
          const shots = avoidedIsHot ? (b.phase === 2 ? 7 : 5) : b.phase === 2 ? 6 : 4;
          const baseColor = avoidedIsHot ? '#f472b6' : '#67e8f9';
          b.patternIdx = (b.patternIdx + 1) % 3;
          for (let s = 0; s < shots; s++) {
            const spread = avoidedIsHot ? 0.24 : 0.16;
            const ang =
              Math.atan2(p.y - 30 - (b.y - 60), p.x - b.x) +
              (s - (shots - 1) * 0.5) * spread;
            state.projectiles.push({
              id: state.nextId++,
              fromPlayer: false,
              converted: false,
              x: b.x,
              y: b.y - 60,
              vx: Math.cos(ang) * (avoidedIsHot ? 360 : 310),
              vy: Math.sin(ang) * (avoidedIsHot ? 360 : 310),
              radius: 8,
              damage: 14,
              color: baseColor,
              life: 4.0,
            });
          }
          pushRing(state, b.x, b.y - 60, baseColor, 145, 0.28);
        }
      } else {
        b.attackCd -= clampedDt;
        if (b.attackCd <= 0) {
          b.windupDuration = b.phase === 2 ? 0.56 : 0.72;
          b.windupTimer = b.windupDuration;
        }
      }
    }
  }

  // Projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i]!;
    pr.life -= clampedDt;
    if (pr.fromPlayer && pr.homing) {
      let tx: number | null = null;
      let ty: number | null = null;
      let bestDist = Infinity;
      for (const e of state.echoes) {
        const d = Math.hypot(e.x - pr.x, e.y - 32 - pr.y);
        if (d < bestDist) {
          bestDist = d;
          tx = e.x;
          ty = e.y - 32;
        }
      }
      if (state.boss) {
        const bd = Math.hypot(state.boss.x - pr.x, state.boss.y - 54 - pr.y);
        if (bd < bestDist) {
          tx = state.boss.x;
          ty = state.boss.y - 54;
        }
      }
      if (tx !== null && ty !== null) {
        const desiredSpeed = Math.max(460, Math.hypot(pr.vx, pr.vy));
        const dx = tx - pr.x;
        const dy = ty - pr.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const steer = Math.min(1, clampedDt * 8.5);
        pr.vx += ((dx / len) * desiredSpeed - pr.vx) * steer;
        pr.vy += ((dy / len) * desiredSpeed - pr.vy) * steer;
      }
    }
    pr.x += pr.vx * clampedDt;
    pr.y += pr.vy * clampedDt;
    if (
      pr.life <= 0 ||
      pr.x < -20 ||
      pr.x > LATENT_ARENA_W + 20 ||
      pr.y < -20 ||
      pr.y > LATENT_ARENA_H + 20
    ) {
      state.projectiles.splice(i, 1);
      continue;
    }
    if (pr.fromPlayer) {
      let consumed = false;
      for (const e of state.echoes) {
        if (Math.hypot(e.x - pr.x, e.y - 32 - pr.y) < 34) {
          e.hp -= pr.damage;
          e.hitFlash = 0.12;
          consumed = true;
          break;
        }
      }
      if (!consumed && state.boss && Math.hypot(state.boss.x - pr.x, state.boss.y - 54 - pr.y) < 58) {
        state.boss.hp = Math.max(0, state.boss.hp - pr.damage);
        state.boss.hitFlash = 0.1;
        consumed = true;
      }
      if (consumed) state.projectiles.splice(i, 1);
    } else if (Math.hypot(p.x - pr.x, p.y - 32 - pr.y) < 28) {
      if (p.parryWindowTimer > 0) {
        pr.fromPlayer = true;
        pr.converted = true;
        pr.vx = -pr.vx * 1.3;
        pr.vy = -pr.vy * 1.3;
        pr.color = '#67e8f9';
        pr.damage = 32;
        events.parried = true;
        pushPopup(state, pr.x, pr.y - 16, 'PARRY!', '#67e8f9', 16);
        addComboScore(state, 90);
      } else {
        damagePlayer(state, pr.damage, events);
        state.projectiles.splice(i, 1);
      }
    }
  }

  // FX decay
  for (let i = state.polygonsFx.length - 1; i >= 0; i--) {
    state.polygonsFx[i]!.life -= clampedDt;
    if (state.polygonsFx[i]!.life <= 0) state.polygonsFx.splice(i, 1);
  }
  for (let i = state.ringsFx.length - 1; i >= 0; i--) {
    const r = state.ringsFx[i]!;
    r.life -= clampedDt;
    r.radius = r.maxRadius * (1 - r.life / r.maxLife);
    if (r.life <= 0) state.ringsFx.splice(i, 1);
  }
  for (let i = state.popupsFx.length - 1; i >= 0; i--) {
    const pop = state.popupsFx[i]!;
    pop.life -= clampedDt;
    pop.y += pop.vy * clampedDt;
    if (pop.life <= 0) state.popupsFx.splice(i, 1);
  }

  // Wave / Movement progression
  if (state.movement < 4 && state.echoes.length === 0) {
    if (state.waveInMovement < state.wavesPerMovement) {
      state.waveInMovement += 1;
      spawnMovementWave(state);
      state.bannerText = `MOVEMENT ${state.movement} · WAVE ${state.waveInMovement}`;
      state.bannerSub = 'Weave Anchor Nodes to close a polygon';
      state.bannerTimer = 2.0;
    } else {
      events.movementCleared = true;
      state.relicChoices = rollRelicChoices(state);
      state.phase = 'relic_pick';
    }
  }

  return events;
}

export function loadLatentDriftArchive(storage?: Pick<Storage, 'getItem'>): LatentDriftArchive {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    const raw = store?.getItem(LATENT_DRIFT_STORAGE_KEY);
    if (!raw) return { ...EMPTY_ARCHIVE, axioms: [] };
    const parsed = JSON.parse(raw) as Partial<LatentDriftArchive>;
    const axioms = Array.isArray(parsed.axioms)
      ? parsed.axioms
          .filter(
            (a): a is SavedAxiomRecord =>
              Boolean(a && typeof a.seedCode === 'string' && Array.isArray(a.axiomWords) && a.axiomWords.length === 3),
          )
          .slice(0, MAX_SAVED_AXIOMS)
      : [];
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestMovement: typeof parsed.bestMovement === 'number' ? parsed.bestMovement : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      totalClears: typeof parsed.totalClears === 'number' ? parsed.totalClears : 0,
      totalPolygons: typeof parsed.totalPolygons === 'number' ? parsed.totalPolygons : 0,
      totalHarmonics: typeof parsed.totalHarmonics === 'number' ? parsed.totalHarmonics : 0,
      axioms,
      selectedVessel: typeof parsed.selectedVessel === 'string' ? parsed.selectedVessel : undefined,
    };
  } catch {
    return { ...EMPTY_ARCHIVE, axioms: [] };
  }
}

export function saveLatentDriftArchive(
  archive: LatentDriftArchive,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    store?.setItem(LATENT_DRIFT_STORAGE_KEY, JSON.stringify(archive));
  } catch {
    // Ignore storage quota failures
  }
}

export function recordLatentDriftRun(
  prev: LatentDriftArchive,
  state: LatentDriftState,
  nowIso = new Date().toISOString(),
): LatentDriftArchive {
  const entry: SavedAxiomRecord = {
    seedCode: state.seedCode,
    axiomWords: state.axiomWords,
    score: state.score,
    movementReached: state.movement,
    victory: state.victory,
    polygonsClosed: state.polygonsClosed,
    harmonicsTriggered: state.harmonicsTriggered,
    savedAtIso: nowIso,
  };
  const existingIdx = prev.axioms.findIndex((a) => a.seedCode === entry.seedCode);
  const nextAxioms = [...prev.axioms];
  if (existingIdx >= 0) {
    const old = nextAxioms[existingIdx]!;
    if (entry.score >= old.score || (entry.victory && !old.victory)) {
      nextAxioms[existingIdx] = entry;
    }
  } else {
    nextAxioms.unshift(entry);
  }
  nextAxioms.sort((a, b) => b.score - a.score);
  return {
    bestScore: Math.max(prev.bestScore, state.score),
    bestMovement: Math.max(prev.bestMovement, state.movement),
    totalRuns: prev.totalRuns + 1,
    totalClears: prev.totalClears + (state.victory ? 1 : 0),
    totalPolygons: prev.totalPolygons + state.polygonsClosed,
    totalHarmonics: prev.totalHarmonics + state.harmonicsTriggered,
    axioms: nextAxioms.slice(0, MAX_SAVED_AXIOMS),
    selectedVessel: prev.selectedVessel,
  };
}
