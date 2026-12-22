import type { AudioEngine } from './audio';
import { getBossThemeTrack } from './musicTracks';
import { pickRandomBossShoutLine, recordBossDefeat } from './bossCatalog';
import { commitRunRecords, recordLocalRun } from './storage';
import {
  isKeySetDown,
  loadKeyBindings,
  matchesKeyAction,
  subscribeKeyBindings,
  type KeyBindings,
} from './keyBindings';
import {
  isWebGLAvailable,
  loadVsRenderMode,
  saveVsRenderMode,
  type VsRenderMode,
} from './vsRenderMode';
import type {
  VsHordeEnemyDraw,
  VsHordeGemDraw,
  VsWebGLHordeLayer,
} from '../rendering/VsWebGLHordeLayer';
import {
  drawBespokeBossSprite,
  hasBespokeBossSprite,
} from '../rendering/bespokeBossSprite';
import { drawRigToCanvas } from '../rendering/canvas2dRigAdapter';
import { createInitialRigState, type RigState } from './rig';
import { SOUTH_PARK_BOYS } from './southPark';
import { isMainSouthParkBoyId } from './southParkBoysRig';
import { SOUTH_PARK_BOY_SIGNATURE_LOADOUTS } from './weapons';
import type { SouthParkBoyId } from './types';
import { SpatialHashGrid } from './spatialGrid';
import { FixedTimestepAccumulator } from '../sim/simClock.ts';
import { sweptSegmentCircleT } from '../sim/spatialHash.ts';
import {
  XP_GEM_MERGE_THRESHOLD,
  computeArmorDamageTaken,
  mergeExcessXpGems,
} from '../sim/arenaProgression.ts';
import {
  VS_PASSIVES,
  VS_WEAPONS,
  buildAllModesBossPool,
  buildAllModesMiniBossPool,
  buildAllModesMinionPool,
  classifySwarmArchetype,
  loadVsSave,
  saveVsSave,
  type VsCharacterDef,
  type VsEnemyTemplate,
  type VsPassiveDef,
  type VsPassiveId,
  type VsSaveState,
  type VsStageDef,
  type VsWeaponDef,
  type VsWeaponId,
} from './vampireSurvivorsData';
import {
  VS_WORLD_TILE,
  VS_WORLD_ZOOM,
  drawForestBush,
  drawForestCanopy,
  drawForestFence,
  drawForestRockCluster,
  drawForestTrunk,
  drawSoftDirectionalShadow,
  drawSoftRectShadow,
  drawStagePillarOrKiosk,
  drawSwarmArchetype2D,
  drawVsHeroSprite,
  getStageLightingProfile,
} from './vsStageVisuals';
import {
  computeVsPlayerPowerScore,
  getTransformSpecByTier,
  resolveTransformTierFromPower,
} from './transformations';
import {
  VS_MAX_RUN_SECONDS,
  computeFurthestOnScreenSpawn,
  computeVsSpawnDirector,
  rollVsSwarmEvent,
  stepMagnetPickup,
} from './vsHelpers';
import {
  computeChestJackpotPulse,
  createVsEventState,
  getActiveVsEventBadge,
  spawnVsPulseWave,
  stepVsEvents,
  type VsEventState,
} from './vsEvents';

export type VsPlayState =
  | 'RUNNING'
  | 'PAUSED'
  | 'LEVEL_UP'
  | 'CHEST_OPENING'
  | 'GAME_OVER'
  | 'VICTORY';

export interface VsWeaponSlotHud {
  def: VsWeaponDef;
  level: number;
  evolved: boolean;
  totalDamage: number;
  dps: number;
}

export interface VsPassiveSlotHud {
  def: VsPassiveDef;
  level: number;
}

export interface VsDraftOption {
  kind: 'weapon_new' | 'weapon_up' | 'passive_new' | 'passive_up' | 'heal_chicken' | 'gold_bag';
  weaponId?: VsWeaponId;
  passiveId?: VsPassiveId;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  color: string;
  iconText: string;
  nextLevel?: number;
  catalystName?: string;
}

export interface VsChestReward {
  kind: 'evolution' | 'weapon' | 'passive' | 'gold';
  title: string;
  subtitle: string;
  color: string;
  iconText: string;
  goldAmount?: number;
}

export interface VsComputedStats {
  might: number;
  armor: number;
  maxHp: number;
  recovery: number;
  moveSpeed: number;
  area: number;
  cooldown: number;
  projSpeed: number;
  duration: number;
  amount: number;
  magnet: number;
  luck: number;
  growth: number;
  greed: number;
  curse: number;
}

export interface VsSummaryPayload {
  victory: boolean;
  elapsedSeconds: number;
  kills: number;
  goldEarned: number;
  finalLevel: number;
  bossesSlain: number;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  weaponBreakdown: VsWeaponSlotHud[];
}

export interface VsStageRelicItem {
  id: string;
  name: string;
  bonusLabel: string;
  description: string;
  color: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface VsMinimapSnapshot {
  px: number;
  py: number;
  range: number;
  isCorridor: boolean;
  xpGems: Array<{ x: number; y: number; tier: 1 | 2 | 3 }>;
  healthItems: Array<{ x: number; y: number }>;
  powerUps: Array<{ x: number; y: number; kind: 'magnet' | 'freeze' | 'rosary' | 'chest' | 'gold' }>;
  uniqueItems: VsStageRelicItem[];
  bosses: Array<{ name: string; x: number; y: number; color: string }>;
  obstacles: Array<{ x: number; y: number; shape: 'tree' | 'pine' | 'rock' | 'fence' | 'pillar' | 'kiosk' }>;
}

export interface VsHudSnapshot {
  state: VsPlayState;
  elapsedSeconds: number;
  durationSeconds: number;
  stage: VsStageDef;
  character: VsCharacterDef;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  kills: number;
  goldEarned: number;
  bossesSlain: number;
  revivalsLeft: number;
  revivalsUsed: number;
  laurelShieldCharges: number;
  weapons: VsWeaponSlotHud[];
  passives: VsPassiveSlotHud[];
  stats: VsComputedStats;
  activeBoss: {
    name: string;
    sourceLabel: string;
    hp: number;
    maxHp: number;
    color: string;
    glowColor: string;
  } | null;
  draftOptions: VsDraftOption[];
  rerollsLeft: number;
  skipsLeft: number;
  chestRewards: VsChestReward[];
  chestTier: 1 | 3 | 5;
  banner: { title: string; subtitle: string; color: string } | null;
  newlyUnlockedBosses: string[];
  transformTier: number;
  transformName: string;
  threatLevel: number;
  activeBossCount: number;
  enemyCount: number;
  activeEventBadge: string | null;
  minimap: VsMinimapSnapshot;
  summary: VsSummaryPayload | null;
}

interface ActiveWeapon {
  id: VsWeaponId;
  level: number;
  evolved: boolean;
  cooldownTimer: number;
  totalDamage: number;
}

interface ActivePassive {
  id: VsPassiveId;
  level: number;
}

interface EnemyEntity {
  uid: number;
  template: VsEnemyTemplate;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  hitFlash: number;
  freezeTimer: number;
  knockVx: number;
  knockVy: number;
  wobblePhase: number;
}

interface ProjectileEntity {
  weaponId: VsWeaponId;
  evolved: boolean;
  kind:
    | 'bolt'
    | 'kunai'
    | 'cleaver'
    | 'cross'
    | 'fireball'
    | 'rail';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierce: number;
  life: number;
  maxLife: number;
  color: string;
  angle: number;
  spin: number;
  gravity?: number;
  boomerangTime?: number;
  originVx?: number;
  originVy?: number;
  hitSet: Set<number>;
}

interface SlashEffect {
  weaponId: VsWeaponId;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

interface StrikeEffect {
  kind: 'lightning' | 'explosion' | 'nova' | 'garlic';
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface PickupEntity {
  uid: number;
  kind: 'gem_blue' | 'gem_green' | 'gem_red' | 'coin' | 'bag_gold' | 'chicken' | 'magnet' | 'rosary' | 'freeze' | 'chest';
  x: number;
  y: number;
  value: number;
  magnetized: boolean;
  pullStrength?: number;
  bobPhase: number;
  chestTier?: 1 | 3 | 5;
}

interface BrazierProp {
  uid: number;
  x: number;
  y: number;
  hp: number;
  flicker: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface WorldObstacle {
  cx: number;
  cy: number;
  shape: 'tree' | 'pine' | 'rock' | 'fence' | 'pillar' | 'kiosk';
  kind: 'circle' | 'rect';
  x: number;
  y: number;
  radius: number;
  halfW: number;
  halfH: number;
  scale: number;
  variant: number;
  drawX: number;
  drawY: number;
}

interface StageRelicEntity {
  id: string;
  name: string;
  bonusLabel: string;
  description: string;
  color: string;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
  applyEffect: () => void;
}

const MAX_WEAPON_SLOTS = 6;
const MAX_PASSIVE_SLOTS = 6;
const WORLD_TILE = VS_WORLD_TILE;
const WORLD_ZOOM = VS_WORLD_ZOOM;

export class VampireSurvivorsEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private floorCanvas: HTMLCanvasElement | null = null;
  private floorCtx: CanvasRenderingContext2D | null = null;
  private webglCanvas: HTMLCanvasElement | null = null;
  private webglLayer: VsWebGLHordeLayer | null = null;
  private webglInitPending = false;
  private webglFailed = false;
  private renderMode: VsRenderMode = loadVsRenderMode();
  private hordeEnemyBuffer: VsHordeEnemyDraw[] = [];
  private hordeGemBuffer: VsHordeGemDraw[] = [];
  private stage: VsStageDef;
  private character: VsCharacterDef;
  private saveState: VsSaveState;
  private audio: AudioEngine | null;
  private onHudUpdate: (hud: VsHudSnapshot) => void;
  private onBossCompendiumUnlock?: () => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private readonly simClock = new FixedTimestepAccumulator({
    fixedDt: 1 / 60,
    maxFrameDt: 0.12,
    maxStepsPerFrame: 8,
  });
  private timeScale = 1;
  private destroyed = false;

  private state: VsPlayState = 'RUNNING';
  private elapsedSeconds = 0;
  private durationSeconds = 900;

  // Player state
  private px = 0;
  private py = 0;
  private facingX = 1;
  private facingY = 0;
  private walkAnim = 0;
  private isPlayerMoving = false;
  private hp = 100;
  private maxHp = 100;
  private xp = 0;
  private xpToNext = 5;
  private level = 1;
  private kills = 0;
  private goldEarned = 0;
  private bossesSlain = 0;
  private revivalsLeft = 0;
  private revivalsUsed = 0;
  private invulnTimer = 0;
  private hurtFlashTimer = 0;
  private laurelCharges = 0;
  private laurelRechargeTimer = 0;
  private transformTier = 1;
  private transformBeamTimer = 0;
  private bossAvatarId: string | null = null;
  private southParkBoyId: SouthParkBoyId | null = null;
  private playerRigState: RigState = createInitialRigState(0, 0);
  private bossShoutTimer = 0;
  private lastBossShout: string | undefined = undefined;
  private cpuControl = false;
  private cpuAutoTimer = 0;

  // Equipment & drafts
  private weapons: ActiveWeapon[] = [];
  private passives: ActivePassive[] = [];
  private rerollsLeft = 3;
  private skipsLeft = 3;
  private draftOptions: VsDraftOption[] = [];
  private pendingLevelUps = 0;
  private chestRewards: VsChestReward[] = [];
  private chestTier: 1 | 3 | 5 = 1;

  // Pools & active entities
  private minionPool: VsEnemyTemplate[];
  private miniBossPool: VsEnemyTemplate[];
  private bossPool: VsEnemyTemplate[];
  private nextBossPoolIdx = 0;

  private nextUid = 1;
  private enemies: EnemyEntity[] = [];
  private enemyGrid = new SpatialHashGrid<EnemyEntity>(96);
  private gridQueryBuf: EnemyEntity[] = [];
  private gridBlastBuf: EnemyEntity[] = [];
  private cachedStats: VsComputedStats | null = null;
  private cachedStatsSig = '';
  private projectiles: ProjectileEntity[] = [];
  private slashes: SlashEffect[] = [];
  private strikes: StrikeEffect[] = [];
  private pickups: PickupEntity[] = [];
  private braziers: BrazierProp[] = [];
  private floatingTexts: FloatingText[] = [];
  private stageRelics: StageRelicEntity[] = [];

  // Unique stage pickup permanent run bonuses
  private relicMightBonus = 0;
  private relicAreaBonus = 0;
  private relicLuckBonus = 0;
  private relicGrowthBonus = 0;
  private relicGreedBonus = 0;
  private relicMaxHpBonus = 0;
  private relicRegenBonus = 0;
  private relicMoveSpeedBonus = 0;
  private relicCooldownBonus = 0;
  private relicAmountBonus = 0;
  private relicDurationBonus = 0;
  private relicMagnetBonus = 0;
  private relicArmorBonus = 0;
  private relicProjSpeedBonus = 0;

  // Orbit angle for Orbital Grimoire / Unholy Vespers
  private orbitAngle = 0;
  private orbitHitCooldown = new Map<number, number>();
  private eventState: VsEventState = createVsEventState();

  // Director timers
  private minionSpawnAccum = 0;
  private miniBossTimer = 25;
  private majorBossTimer = 60;
  private lastSurgeMinute = 0;
  private pendingSwarmTimer = 0;
  private pendingSwarmCount = 0;
  private threatLevel = 1;
  private brazierTimer = 2;
  private reaperSpawned = false;
  private freezeAllTimer = 0;
  private rosaryFlashTimer = 0;
  private screenShake = 0;
  private reducedFlashing = false;

  // HUD banner & unlocks
  private banner: { title: string; subtitle: string; color: string; ttl: number } | null = null;
  private newlyUnlockedBosses: string[] = [];
  private summary: VsSummaryPayload | null = null;
  private hudPushAccum = 0;
  private resultPersisted = false;

  // Input state
  private keys = new Set<string>();
  private keyBindings: KeyBindings = loadKeyBindings();
  private unsubKeyBindings: (() => void) | null = null;
  private pointerActive = false;
  private pointerOriginX = 0;
  private pointerOriginY = 0;
  private pointerVecX = 0;
  private pointerVecY = 0;

  constructor(options: {
    canvas: HTMLCanvasElement;
    floorCanvas?: HTMLCanvasElement | null;
    webglCanvas?: HTMLCanvasElement | null;
    renderMode?: VsRenderMode;
    character: VsCharacterDef;
    stage: VsStageDef;
    audio: AudioEngine | null;
    onHudUpdate: (hud: VsHudSnapshot) => void;
    onBossCompendiumUnlock?: () => void;
  }) {
    this.canvas = options.canvas;
    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context for Vampire Survivors mode.');
    }
    this.ctx = context;
    this.floorCanvas = options.floorCanvas ?? null;
    this.floorCtx = this.floorCanvas ? this.floorCanvas.getContext('2d') : null;
    this.webglCanvas = options.webglCanvas ?? null;
    this.renderMode = options.renderMode ?? loadVsRenderMode();
    this.character = options.character;
    this.bossAvatarId =
      options.character.category === 'unlocked_boss'
        ? options.character.id.replace(/^boss_/, '')
        : null;
    const rawSpId =
      options.character.category === 'south_park'
        ? options.character.id.replace(/^sp_/, '')
        : undefined;
    this.southParkBoyId = isMainSouthParkBoyId(rawSpId) ? rawSpId : null;
    this.bossShoutTimer = 1.6 + Math.random() * 1.4;
    this.stage = options.stage;
    this.durationSeconds = Math.min(VS_MAX_RUN_SECONDS, options.stage.durationMinutes * 60);
    this.audio = options.audio;
    this.onHudUpdate = options.onHudUpdate;
    this.onBossCompendiumUnlock = options.onBossCompendiumUnlock;
    this.saveState = loadVsSave();

    this.minionPool = buildAllModesMinionPool();
    this.miniBossPool = buildAllModesMiniBossPool();
    this.bossPool = this.shuffleCopy(buildAllModesBossPool());

    // Starting equipment
    this.weapons.push({
      id: this.character.startingWeapon,
      level: 1,
      evolved: false,
      cooldownTimer: 0.05,
      totalDamage: 0,
    });

    const stats = this.computeStats();
    this.maxHp = stats.maxHp;
    this.hp = this.maxHp;
    this.revivalsLeft = this.saveState.metaRanks.revival ?? 0;
    // Bring the first Major Boss slightly sooner so momentum kicks in quickly after minute 1.
    this.majorBossTimer = Math.max(28, Math.round(this.stage.bossFrequencySec * 0.65));
    this.miniBossTimer = this.stage.id === 'boss_pantheon' ? 18 : 22;

    // Bind & measure canvas viewport first so initial enemy ring spawns at the furthest visible screen edges
    this.bindInputs();
    this.handleResize();

    // Seed initial nearby torches + unique stage relics + far-screen initial wave
    this.initStageRelics();
    for (let i = 0; i < 6; i++) {
      this.spawnBrazierNearPlayer();
    }
    this.spawnWaveRing(7);

    this.pushHud(true);

    // Start gothic Vampire Survivors soundtrack
    if (this.audio) {
      this.audio.unlock();
      this.audio.setBossThemeOverride(null);
      this.audio.setMusicTheme('vampire_survivors', 1);
    }

    if (this.renderMode === 'webgl_pixi') {
      this.ensureWebGLHordeLayer();
    }

    this.lastTimestamp = performance.now();
    this.simClock.reset(true);
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public getRenderMode(): VsRenderMode {
    return this.renderMode;
  }

  public isWebGLHordeActive(): boolean {
    return this.renderMode === 'webgl_pixi' && Boolean(this.webglLayer?.isReady()) && Boolean(this.floorCtx);
  }

  public setRenderMode(mode: VsRenderMode): void {
    this.renderMode = mode;
    saveVsRenderMode(mode);
    if (mode === 'webgl_pixi') {
      this.ensureWebGLHordeLayer();
    } else if (this.floorCtx) {
      const { w, h } = this.getViewSize();
      this.floorCtx.clearRect(0, 0, w, h);
    }
  }

  private ensureWebGLHordeLayer(): void {
    if (
      this.destroyed ||
      this.webglLayer?.isReady() ||
      this.webglInitPending ||
      this.webglFailed ||
      !this.webglCanvas ||
      !this.floorCtx
    ) {
      return;
    }
    if (!isWebGLAvailable()) {
      this.webglFailed = true;
      return;
    }
    this.webglInitPending = true;
    const targetCanvas = this.webglCanvas;
    void import('../rendering/VsWebGLHordeLayer')
      .then(async ({ VsWebGLHordeLayer: LayerClass }) => {
        if (this.destroyed) return;
        const layer = new LayerClass();
        const { w, h } = this.getViewSize();
        const ok = await layer.init(targetCanvas, w, h);
        if (this.destroyed) {
          layer.destroy();
          return;
        }
        if (ok) {
          this.webglLayer = layer;
        } else {
          layer.destroy();
          this.webglFailed = true;
        }
      })
      .catch(() => {
        this.webglFailed = true;
      })
      .finally(() => {
        this.webglInitPending = false;
      });
  }

  private shuffleCopy<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  private bindInputs(): void {
    this.keyBindings = loadKeyBindings();
    this.unsubKeyBindings = subscribeKeyBindings((next) => {
      this.keyBindings = next;
    });
    window.addEventListener('keydown', this.onKeyDown, { capture: true });
    window.addEventListener('keyup', this.onKeyUp, { capture: true });
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  public destroy(): void {
    this.destroyed = true;
    this.unsubKeyBindings?.();
    this.unsubKeyBindings = null;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown, { capture: true });
    window.removeEventListener('keyup', this.onKeyUp, { capture: true });
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.audio?.setBossThemeOverride(null);
    this.webglLayer?.destroy();
    this.webglLayer = null;
    this.hordeEnemyBuffer.length = 0;
    this.hordeGemBuffer.length = 0;
  }

  private handleResize = (): void => {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.floorCanvas && this.floorCtx) {
      this.floorCanvas.width = Math.floor(w * dpr);
      this.floorCanvas.height = Math.floor(h * dpr);
      this.floorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.webglLayer?.resize(w, h);
  };

  private getViewSize(): { w: number; h: number } {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    return {
      w: this.canvas.width / dpr,
      h: this.canvas.height / dpr,
    };
  }

  private getWorldViewSize(): { w: number; h: number } {
    const view = this.getViewSize();
    return {
      w: view.w / WORLD_ZOOM,
      h: view.h / WORLD_ZOOM,
    };
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const kb = this.keyBindings;
    const isGameKey =
      matchesKeyAction(code, 'p1_jump', kb) ||
      matchesKeyAction(code, 'p1_block', kb) ||
      matchesKeyAction(code, 'p1_left', kb) ||
      matchesKeyAction(code, 'p1_right', kb) ||
      matchesKeyAction(code, 'p2_jump', kb) ||
      matchesKeyAction(code, 'p2_block', kb) ||
      matchesKeyAction(code, 'p2_left', kb) ||
      matchesKeyAction(code, 'p2_right', kb) ||
      matchesKeyAction(code, 'pause', kb, { includeAlts: false }) ||
      code === 'Escape' ||
      code === 'Space' ||
      code === 'Enter' ||
      code === 'Digit1' ||
      code === 'Digit2' ||
      code === 'Digit3' ||
      code === 'Digit4';

    if (isGameKey) {
      e.stopImmediatePropagation();
    }
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    this.audio?.unlock();

    if (code === 'Escape' || matchesKeyAction(code, 'pause', kb, { includeAlts: false })) {
      if (this.state === 'RUNNING' || this.state === 'PAUSED') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.state === 'LEVEL_UP') {
      const idx =
        code === 'Digit1' ? 0 : code === 'Digit2' ? 1 : code === 'Digit3' ? 2 : code === 'Digit4' ? 3 : -1;
      if (idx >= 0 && idx < this.draftOptions.length) {
        this.pickDraftOption(idx);
      }
    } else if (this.state === 'CHEST_OPENING' && (code === 'Space' || code === 'Enter')) {
      this.closeChestModal();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio?.unlock();
    this.pointerActive = true;
    this.pointerOriginX = e.clientX;
    this.pointerOriginY = e.clientY;
    this.pointerVecX = 0;
    this.pointerVecY = 0;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive) return;
    const dx = e.clientX - this.pointerOriginX;
    const dy = e.clientY - this.pointerOriginY;
    const len = Math.hypot(dx, dy);
    if (len < 6) {
      this.pointerVecX = 0;
      this.pointerVecY = 0;
    } else {
      const clamped = Math.min(1, len / 46);
      this.pointerVecX = (dx / len) * clamped;
      this.pointerVecY = (dy / len) * clamped;
    }
  };

  private onPointerUp = (): void => {
    this.pointerActive = false;
    this.pointerVecX = 0;
    this.pointerVecY = 0;
  };

  public setCpuControl(v: boolean): void {
    this.cpuControl = v;
    this.cpuAutoTimer = 0;
  }

  public getCpuControl(): boolean {
    return this.cpuControl;
  }

  public setTimeScale(scale: number): void {
    const safe = Number.isFinite(scale) && scale > 0 ? Math.min(2, Math.max(0.5, scale)) : 1;
    this.timeScale = safe;
  }

  public setReducedFlashing(enabled: boolean): void {
    this.reducedFlashing = Boolean(enabled);
    if (this.reducedFlashing) {
      this.screenShake = 0;
    }
  }

  public getTimeScale(): number {
    return this.timeScale;
  }

  public setPaused(paused: boolean): void {
    if (paused && this.state === 'RUNNING') {
      this.state = 'PAUSED';
      this.keys.clear();
      this.pushHud(true);
    } else if (!paused && this.state === 'PAUSED') {
      this.state = 'RUNNING';
      this.lastTimestamp = performance.now();
      this.simClock.reset();
      this.pushHud(true);
    }
  }

  public togglePause(): void {
    if (this.state === 'RUNNING') {
      this.setPaused(true);
    } else if (this.state === 'PAUSED') {
      this.setPaused(false);
    }
  }

  public quitRunToSummary(): void {
    if (this.state === 'GAME_OVER' || this.state === 'VICTORY') return;
    this.finishRun(false);
  }

  public pickDraftOption(index: number): void {
    if (this.state !== 'LEVEL_UP') return;
    const opt = this.draftOptions[index];
    if (!opt) return;

    if (opt.kind === 'weapon_new' && opt.weaponId) {
      if (this.weapons.length < MAX_WEAPON_SLOTS) {
        this.weapons.push({
          id: opt.weaponId,
          level: 1,
          evolved: false,
          cooldownTimer: 0.1,
          totalDamage: 0,
        });
      }
    } else if (opt.kind === 'weapon_up' && opt.weaponId) {
      const existing = this.weapons.find((w) => w.id === opt.weaponId);
      if (existing && existing.level < VS_WEAPONS[opt.weaponId].maxLevel) {
        existing.level += 1;
      }
    } else if (opt.kind === 'passive_new' && opt.passiveId) {
      if (this.passives.length < MAX_PASSIVE_SLOTS) {
        this.passives.push({ id: opt.passiveId, level: 1 });
      }
    } else if (opt.kind === 'passive_up' && opt.passiveId) {
      const existing = this.passives.find((p) => p.id === opt.passiveId);
      if (existing && existing.level < VS_PASSIVES[opt.passiveId].maxLevel) {
        existing.level += 1;
      }
    } else if (opt.kind === 'heal_chicken') {
      this.hp = Math.min(this.maxHp, this.hp + 30);
    } else if (opt.kind === 'gold_bag') {
      const stats = this.computeStats();
      this.goldEarned += Math.round(35 * stats.greed);
    }

    // Recompute MaxHP if Crimson Heart or Armor changed
    const nextStats = this.computeStats();
    const hpDiff = nextStats.maxHp - this.maxHp;
    this.maxHp = nextStats.maxHp;
    if (hpDiff > 0) {
      this.hp = Math.min(this.maxHp, this.hp + hpDiff);
    }

    this.audio?.playPickup('xp');
    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      this.buildDraftOptions();
      this.pushHud(true);
    } else {
      this.draftOptions = [];
      this.state = 'RUNNING';
      this.lastTimestamp = performance.now();
      this.simClock.reset();
      this.pushHud(true);
    }
  }

  public rerollDraft(): void {
    if (this.state !== 'LEVEL_UP' || this.rerollsLeft <= 0) return;
    this.rerollsLeft -= 1;
    this.buildDraftOptions();
    this.audio?.playSlotTick();
    this.pushHud(true);
  }

  public skipDraft(): void {
    if (this.state !== 'LEVEL_UP' || this.skipsLeft <= 0) return;
    this.skipsLeft -= 1;
    this.xp += Math.round(this.xpToNext * 0.25);
    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      this.buildDraftOptions();
      this.pushHud(true);
    } else {
      this.draftOptions = [];
      this.state = 'RUNNING';
      this.lastTimestamp = performance.now();
      this.simClock.reset();
      this.pushHud(true);
    }
  }

  public closeChestModal(): void {
    if (this.state !== 'CHEST_OPENING') return;
    this.chestRewards = [];
    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      this.state = 'LEVEL_UP';
      this.buildDraftOptions();
    } else {
      this.state = 'RUNNING';
      this.lastTimestamp = performance.now();
      this.simClock.reset();
    }
    this.pushHud(true);
  }

  public computeStats(): VsComputedStats {
    let passiveSig = 2166136261;
    for (let i = 0; i < this.passives.length; i += 1) {
      const p = this.passives[i]!;
      for (let c = 0; c < p.id.length; c += 1) {
        passiveSig = Math.imul(passiveSig ^ p.id.charCodeAt(c), 16777619);
      }
      passiveSig = Math.imul(passiveSig ^ p.level, 16777619);
    }
    const sig = `${this.passives.length}:${passiveSig >>> 0}:${this.transformTier}:${this.relicMightBonus}:${this.relicAreaBonus}:${this.relicLuckBonus}:${this.relicGrowthBonus}:${this.relicGreedBonus}:${this.relicMaxHpBonus}:${this.relicRegenBonus}:${this.relicMoveSpeedBonus}:${this.relicCooldownBonus}:${this.relicAmountBonus}:${this.relicDurationBonus}:${this.relicMagnetBonus}:${this.relicArmorBonus}:${this.relicProjSpeedBonus}`;
    if (this.cachedStats && this.cachedStatsSig === sig) {
      return this.cachedStats;
    }

    const meta = this.saveState.metaRanks;
    const pLevel = (id: VsPassiveId) => this.passives.find((p) => p.id === id)?.level ?? 0;

    const tierBonus = Math.max(0, this.transformTier - 1);

    const might =
      1 +
      (this.character.bonusMight ?? 0) +
      (meta.might ?? 0) * 0.05 +
      pLevel('spinach') * VS_PASSIVES.spinach.perLevel +
      this.relicMightBonus +
      tierBonus * 0.03;

    const maxHp = Math.round(
      (100 + (this.character.bonusMaxHp ?? 0) + this.relicMaxHpBonus) *
        (1 + (meta.max_hp ?? 0) * 0.2 + pLevel('crimson_heart') * VS_PASSIVES.crimson_heart.perLevel),
    );

    const recovery =
      (meta.recovery ?? 0) * 0.2 +
      pLevel('pummarola') * VS_PASSIVES.pummarola.perLevel +
      this.relicRegenBonus;

    const armor =
      (this.character.bonusArmor ?? 0) +
      (meta.armor ?? 0) +
      pLevel('armor_plate') * VS_PASSIVES.armor_plate.perLevel +
      this.relicArmorBonus;

    const moveSpeed =
      178 *
      (1 +
        (this.character.bonusSpeed ?? 0) +
        (meta.move_speed ?? 0) * 0.06 +
        pLevel('wings') * VS_PASSIVES.wings.perLevel +
        this.relicMoveSpeedBonus +
        tierBonus * 0.025);

    const area =
      1 +
      (this.character.bonusArea ?? 0) +
      (meta.area ?? 0) * 0.08 +
      pLevel('candelabrador') * VS_PASSIVES.candelabrador.perLevel +
      this.relicAreaBonus +
      tierBonus * 0.02;

    const cooldown = Math.max(
      0.3,
      1 -
        (this.character.bonusCooldown ?? 0) -
        (meta.cooldown ?? 0) * 0.03 -
        pLevel('empty_tome') * VS_PASSIVES.empty_tome.perLevel -
        this.relicCooldownBonus,
    );

    const projSpeed = 1 + pLevel('bracer') * VS_PASSIVES.bracer.perLevel + this.relicProjSpeedBonus;
    const duration = 1 + pLevel('spellbinder') * VS_PASSIVES.spellbinder.perLevel + this.relicDurationBonus;
    const amount =
      (this.character.bonusAmount ?? 0) +
      (meta.amount ?? 0) +
      pLevel('duplicator') * VS_PASSIVES.duplicator.perLevel +
      this.relicAmountBonus;

    const magnet =
      215 *
      (1 +
        (this.character.bonusMagnet ?? 0) +
        (meta.magnet ?? 0) * 0.25 +
        pLevel('attractorb') * VS_PASSIVES.attractorb.perLevel +
        this.relicMagnetBonus);

    const luck =
      1 +
      (this.character.bonusLuck ?? 0) +
      (meta.luck ?? 0) * 0.1 +
      pLevel('clover') * VS_PASSIVES.clover.perLevel +
      this.relicLuckBonus;

    const curse = 1 + pLevel('skull_curse') * VS_PASSIVES.skull_curse.perLevel;

    const growth =
      1 +
      (meta.growth ?? 0) * 0.06 +
      this.stage.xpBonusPct / 100 +
      pLevel('clover') * 0.05 +
      pLevel('skull_curse') * 0.08 +
      this.relicGrowthBonus;

    const greed =
      1 +
      (meta.greed ?? 0) * 0.12 +
      this.stage.goldBonusPct / 100 +
      pLevel('skull_curse') * 0.1 +
      this.relicGreedBonus;

    const computed: VsComputedStats = {
      might,
      armor,
      maxHp,
      recovery,
      moveSpeed,
      area,
      cooldown,
      projSpeed,
      duration,
      amount,
      magnet,
      luck,
      growth,
      greed,
      curse,
    };
    this.cachedStats = computed;
    this.cachedStatsSig = sig;
    return computed;
  }

  private loop = (timestamp: number): void => {
    if (this.destroyed) return;
    const rawDt = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    const scaledDt = rawDt * this.timeScale;
    const frameDt = Math.min(this.simClock.maxFrameDt, scaledDt);

    if (this.state === 'RUNNING') {
      const steps = this.simClock.step(scaledDt);
      const fixedDt = this.simClock.fixedDt;
      for (let i = 0; i < steps; i += 1) {
        if (this.state !== 'RUNNING') break;
        this.update(fixedDt);
      }
    } else if (this.cpuControl && this.state === 'LEVEL_UP') {
      this.cpuAutoTimer += frameDt;
      if (this.cpuAutoTimer >= 0.65 && this.draftOptions.length > 0) {
        this.cpuAutoTimer = 0;
        const bestIdx = Math.max(
          0,
          this.draftOptions.findIndex(
            (o) => o.kind === 'weapon_up' || o.kind === 'weapon_new' || (this.hp < this.maxHp * 0.6 && o.kind === 'heal_chicken'),
          ),
        );
        this.pickDraftOption(bestIdx);
      }
    } else if (this.cpuControl && this.state === 'CHEST_OPENING') {
      this.cpuAutoTimer += frameDt;
      if (this.cpuAutoTimer >= 1.1) {
        this.cpuAutoTimer = 0;
        this.closeChestModal();
      }
    }
    this.render();

    this.hudPushAccum += frameDt;
    if (this.hudPushAccum >= 0.1) {
      this.hudPushAccum = 0;
      this.pushHud(false);
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private getMovementVector(): { dx: number; dy: number } {
    if (this.cpuControl) {
      return this.getCpuMovementVector();
    }
    const kb = this.keyBindings;
    let dx = 0;
    let dy = 0;
    if (isKeySetDown(this.keys, 'p1_left', kb) || isKeySetDown(this.keys, 'p2_left', kb)) {
      dx -= 1;
    }
    if (isKeySetDown(this.keys, 'p1_right', kb) || isKeySetDown(this.keys, 'p2_right', kb)) {
      dx += 1;
    }
    if (isKeySetDown(this.keys, 'p1_jump', kb) || isKeySetDown(this.keys, 'p2_jump', kb)) {
      dy -= 1;
    }
    if (isKeySetDown(this.keys, 'p1_block', kb) || isKeySetDown(this.keys, 'p2_block', kb)) {
      dy += 1;
    }

    if (dx === 0 && dy === 0 && (Math.abs(this.pointerVecX) > 0.05 || Math.abs(this.pointerVecY) > 0.05)) {
      dx = this.pointerVecX;
      dy = this.pointerVecY;
    }

    // Poll standard gamepad left stick
    if (dx === 0 && dy === 0 && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        if (Math.abs(ax) > 0.2 || Math.abs(ay) > 0.2) {
          dx = ax;
          dy = ay;
          break;
        }
      }
    }

    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    } else if (mag > 0.01 && (Math.abs(dx) === 1 || Math.abs(dy) === 1)) {
      dx /= mag;
      dy /= mag;
    }
    return { dx, dy };
  }

  private getCpuMovementVector(): { dx: number; dy: number } {
    let fx = 0;
    let fy = 0;
    let nearestEnemyDist = Infinity;

    // Repel away from nearby enemies smoothly (strongest when close)
    const nearby = this.enemyGrid.queryRadius(this.px, this.py, 260, this.gridQueryBuf);
    for (const e of nearby) {
      if (e.hp <= 0) continue;
      const ex = this.px - e.x;
      const ey = this.py - e.y;
      const d = Math.hypot(ex, ey) || 1;
      if (d < nearestEnemyDist) nearestEnemyDist = d;
      const weight = d < 120 ? 3.2 : d < 190 ? 1.5 : 0.65;
      fx += (ex / d) * weight;
      fy += (ey / d) * weight;
    }

    // Attract toward nearest XP gem / heal / chest when reasonably safe
    let bestPickup: PickupEntity | null = null;
    let bestScore = Infinity;
    for (const p of this.pickups) {
      const d = Math.hypot(p.x - this.px, p.y - this.py);
      if (d > 520) continue;
      const priority = p.kind === 'chest' || p.kind === 'chicken' || p.kind === 'magnet' ? 0.35 : 1.0;
      const score = d * priority;
      if (score < bestScore) {
        bestScore = score;
        bestPickup = p;
      }
    }
    if (bestPickup && nearestEnemyDist > 75) {
      const gx = bestPickup.x - this.px;
      const gy = bestPickup.y - this.py;
      const gd = Math.hypot(gx, gy) || 1;
      const pull = nearestEnemyDist > 165 ? 1.8 : 0.75;
      fx += (gx / gd) * pull;
      fy += (gy / gd) * pull;
    }

    // Gentle roaming circle if arena is quiet
    if (Math.hypot(fx, fy) < 0.08) {
      const a = this.elapsedSeconds * 0.6;
      fx = Math.cos(a);
      fy = Math.sin(a);
    }

    const mag = Math.hypot(fx, fy) || 1;
    return { dx: fx / mag, dy: fy / mag };
  }

  private update(dt: number): void {
    this.elapsedSeconds += dt;
    const stats = this.computeStats();

    if (this.banner) {
      this.banner.ttl -= dt;
      if (this.banner.ttl <= 0) this.banner = null;
    }

    if (this.freezeAllTimer > 0) this.freezeAllTimer = Math.max(0, this.freezeAllTimer - dt);
    if (this.rosaryFlashTimer > 0) this.rosaryFlashTimer = Math.max(0, this.rosaryFlashTimer - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.transformBeamTimer > 0) this.transformBeamTimer = Math.max(0, this.transformBeamTimer - dt);

    // Passive regeneration
    if (stats.recovery > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + stats.recovery * dt);
    }

    // Player movement with obstacle sliding collision
    const { dx, dy } = this.getMovementVector();
    const moving = Math.hypot(dx, dy) > 0.05;
    this.isPlayerMoving = moving;
    if (moving) {
      this.px += dx * stats.moveSpeed * dt;
      this.py += dy * stats.moveSpeed * dt;
      const resolved = this.resolveWorldCollision(this.px, this.py, 13);
      this.px = resolved.x;
      this.py = resolved.y;
      const fLen = Math.hypot(dx, dy);
      this.facingX = dx / fLen;
      this.facingY = dy / fLen;
      this.walkAnim += dt * 11;
    }
    if (this.stage.isCorridor) {
      this.py = Math.max(-192, Math.min(192, this.py));
    }

    // Director spawning
    this.updateDirector(dt, stats);

    // Rebuild spatial hash grid once per frame for fast local weapon/projectile/blast queries
    this.enemyGrid.rebuild(this.enemies);

    // Weapons firing + continuous weapons (Orbital Grimoire, Laurel Shield)
    this.updateWeapons(dt, stats);

    // Projectiles & FX
    this.updateProjectiles(dt);
    this.updateEffects(dt);

    // Enemies movement & contact damage
    this.updateEnemies(dt, stats);

    // Pickups, Stage Relics & magnet
    this.updatePickups(dt, stats);
    this.updateStageRelics(dt);
    this.updateVsEvents(dt, stats);

    // Scaled DBZ-style Ascension Transformations
    this.evaluateTransformations();

    // Periodic random catchphrase shouts when playing as an unlocked boss avatar
    if (this.bossAvatarId) {
      this.bossShoutTimer -= dt;
      if (this.bossShoutTimer <= 0) {
        const shout = pickRandomBossShoutLine(this.bossAvatarId, {
          lastText: this.lastBossShout,
        });
        if (shout && this.floatingTexts.length < 70) {
          this.lastBossShout = shout.text;
          this.floatingTexts.push({
            x: this.px,
            y: this.py - 46,
            vy: -20,
            text: shout.text,
            color: shout.accentHex,
            life: 1.65,
            maxLife: 1.65,
            scale: 1.0,
          });
        }
        this.bossShoutTimer = 7.5 + Math.random() * 5.5;
      }
    }

    // Stage Completion Check (Survival goal reached -> Spawn Death or award Victory)
    if (!this.reaperSpawned && this.elapsedSeconds >= this.durationSeconds) {
      this.reaperSpawned = true;
      this.spawnRedReaper();
    }
  }

  private updateDirector(dt: number, stats: VsComputedStats): void {
    const director = computeVsSpawnDirector({
      elapsedSeconds: this.elapsedSeconds,
      durationSeconds: this.durationSeconds,
      baseBossFrequencySec: this.stage.bossFrequencySec,
      isBossPantheon: this.stage.id === 'boss_pantheon',
      curse: stats.curse,
    });
    this.threatLevel = director.threatLevel;

    // Continuously ramping minion waves + multi-enemy bursts so power-ups stay impactful up to 15:00
    this.minionSpawnAccum += director.spawnRatePerSec * dt;
    while (this.minionSpawnAccum >= 1) {
      this.minionSpawnAccum -= 1;
      if (this.enemies.length >= director.maxEnemies) break;
      const room = director.maxEnemies - this.enemies.length;
      const batch = Math.min(director.burstCount, room);
      for (let i = 0; i < batch; i++) {
        this.spawnSingleEnemy('minion', stats);
      }
    }

    // Periodic Horde Surge ring every full minute after minute 1
    const currentMinute = Math.floor(this.elapsedSeconds / 60);
    if (currentMinute > this.lastSurgeMinute && this.elapsedSeconds < this.durationSeconds) {
      this.lastSurgeMinute = currentMinute;
      const room = Math.max(0, director.maxEnemies - this.enemies.length);
      const surgeCount = Math.min(room, director.hordeSurgeSize);
      if (surgeCount > 0) {
        this.spawnWaveRing(surgeCount);
      }
      if (currentMinute >= 2) {
        this.banner = {
          title: `HORDE SURGE · TIER ${director.threatLevel}`,
          subtitle: `Swarm intensity rising — ${director.majorBossBatchCount > 1 ? 'Multi-Boss' : 'Boss'} pressure increasing!`,
          color: currentMinute >= 10 ? '#f43f5e' : '#f59e0b',
          ttl: 2.8,
        };
        if (this.pendingSwarmTimer <= 0) {
          const swarmRoll = rollVsSwarmEvent(currentMinute, Math.random(), Math.random());
          if (swarmRoll.trigger) {
            this.pendingSwarmTimer = swarmRoll.delaySec;
            this.pendingSwarmCount = swarmRoll.bonusCount;
          }
        }
      }
    }

    // Rare surprise "SWARM!" wave just after an enemy increase point
    if (this.pendingSwarmTimer > 0) {
      this.pendingSwarmTimer -= dt;
      if (this.pendingSwarmTimer <= 0 && this.elapsedSeconds < this.durationSeconds) {
        const count = this.pendingSwarmCount;
        this.pendingSwarmCount = 0;
        if (count > 0) {
          this.spawnWaveRing(count);
          this.screenShake = Math.max(this.screenShake, 8);
          this.banner = {
            title: 'SWARM!',
            subtitle: `Sudden encirclement — ${count} Slimes closing in!`,
            color: '#ff2e63',
            ttl: 3.8,
          };
          this.audio?.playWaveTransition(true);
        }
      }
    }

    // Escalating Mini-Boss waves (shorter interval + larger batches over time; drop Treasure Chests)
    this.miniBossTimer -= dt;
    if (this.miniBossTimer <= 0) {
      this.miniBossTimer = director.miniBossIntervalSec;
      for (let i = 0; i < director.miniBossBatchCount; i++) {
        if (this.enemies.length < director.maxEnemies + 12) {
          this.spawnSingleEnemy('miniboss', stats);
        }
      }
    }

    // Escalating Major Boss waves from all 203 BOSS_CATALOG (faster intervals + multi-boss rushes late game)
    this.majorBossTimer -= dt;
    if (this.majorBossTimer <= 0) {
      this.majorBossTimer = director.majorBossIntervalSec;
      const currentBosses = this.enemies.filter(
        (e) => e.template.kind === 'boss' && e.template.id !== 'death_red_reaper',
      ).length;
      const toSpawn = Math.max(
        0,
        Math.min(director.majorBossBatchCount, director.maxConcurrentBosses - currentBosses),
      );
      let leadBoss: EnemyEntity | null = null;
      for (let i = 0; i < toSpawn; i++) {
        const spawned = this.spawnSingleEnemy('boss', stats);
        if (spawned && !leadBoss) leadBoss = spawned;
      }
      if (leadBoss) {
        this.banner = {
          title:
            toSpawn > 1
              ? `${toSpawn}x BOSS RUSH · ${leadBoss.template.name.toUpperCase()}`
              : `BOSS INBOUND · ${leadBoss.template.name.toUpperCase()}`,
          subtitle:
            toSpawn > 1
              ? `${leadBoss.template.sourceLabel} + ${toSpawn - 1} more · Tier ${director.threatLevel}`
              : `${leadBoss.template.sourceLabel} · Next wave in ${Math.round(director.majorBossIntervalSec)}s`,
          color: leadBoss.template.glowColor,
          ttl: 4.5,
        };
        this.audio?.playWaveTransition(true);
        const bossTheme = leadBoss.template.catalogId
          ? getBossThemeTrack(
              leadBoss.template.catalogId,
              leadBoss.template.sourceMode ?? 'story',
              leadBoss.template.name,
            )
          : null;
        if (bossTheme) {
          this.audio?.setBossThemeOverride(bossTheme);
        }
      }
    }

    // Braziers / Torches
    this.brazierTimer -= dt;
    if (this.brazierTimer <= 0) {
      this.brazierTimer = 4.2;
      if (this.braziers.length < 14) {
        this.spawnBrazierNearPlayer();
      }
      // Trim very far braziers
      this.braziers = this.braziers.filter((b) => Math.hypot(b.x - this.px, b.y - this.py) < 1200);
    }
  }

  private getSpawnPositionAroundScreen(margin = 60): { x: number; y: number } {
    const { w, h } = this.getWorldViewSize();
    const halfW = w / 2 + margin;
    const halfH = h / 2 + margin;
    if (this.stage.isCorridor) {
      const side = Math.random() < 0.5 ? -1 : 1;
      return {
        x: this.px + side * halfW,
        y: this.py + (Math.random() - 0.5) * Math.min(390, h * 0.8),
      };
    }
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) {
      return { x: this.px + (Math.random() - 0.5) * w * 1.15, y: this.py - halfH };
    }
    if (edge === 1) {
      return { x: this.px + (Math.random() - 0.5) * w * 1.15, y: this.py + halfH };
    }
    if (edge === 2) {
      return { x: this.px - halfW, y: this.py + (Math.random() - 0.5) * h * 1.15 };
    }
    return { x: this.px + halfW, y: this.py + (Math.random() - 0.5) * h * 1.15 };
  }

  private spawnWaveRing(count: number): void {
    const stats = this.computeStats();
    const { w: worldW, h: worldH } = this.getWorldViewSize();
    for (let i = 0; i < count; i++) {
      const enemy = this.spawnSingleEnemy('minion', stats);
      if (enemy) {
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const pos = computeFurthestOnScreenSpawn({
          px: this.px,
          py: this.py,
          angle,
          worldViewWidth: worldW,
          worldViewHeight: worldH,
          enemyRadius: enemy.radius,
          isCorridor: Boolean(this.stage.isCorridor),
        });
        enemy.x = pos.x;
        enemy.y = pos.y;
      }
    }
  }

  private spawnSingleEnemy(
    kind: 'minion' | 'miniboss' | 'boss',
    stats: VsComputedStats,
  ): EnemyEntity | null {
    const minute = this.elapsedSeconds / 60;
    const hpScale = (1 + minute * 0.28 + Math.pow(minute, 1.55) * 0.14) * this.stage.enemyHpMult * (0.9 + 0.1 * stats.curse);
    const speedScale = (1 + Math.min(0.45, minute * 0.03)) * this.stage.enemySpeedMult * (0.92 + 0.08 * stats.curse);

    let tpl: VsEnemyTemplate;
    if (kind === 'minion') {
      const unlockFraction = Math.min(1, 0.22 + (this.elapsedSeconds / Math.max(120, this.durationSeconds)) * 0.85);
      const maxPoolIdx = Math.max(3, Math.floor(this.minionPool.length * unlockFraction));
      tpl = this.minionPool[Math.floor(Math.random() * maxPoolIdx)];
    } else if (kind === 'miniboss') {
      tpl = this.miniBossPool[Math.floor(Math.random() * this.miniBossPool.length)];
    } else {
      tpl = this.bossPool[this.nextBossPoolIdx % this.bossPool.length];
      this.nextBossPoolIdx += 1;
    }

    const pos = this.getSpawnPositionAroundScreen(kind === 'boss' ? 110 : 60);
    const hp = Math.round(
      tpl.baseHp * hpScale * (kind === 'boss' ? 1 + Math.min(3.5, this.bossesSlain * 0.11) : 1),
    );
    const enemy: EnemyEntity = {
      uid: this.nextUid++,
      template: tpl,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      speed: tpl.baseSpeed * speedScale,
      damage: Math.round(tpl.baseDamage * (1 + minute * 0.12)),
      radius: tpl.radius,
      hitFlash: 0,
      freezeTimer: 0,
      knockVx: 0,
      knockVy: 0,
      wobblePhase: Math.random() * Math.PI * 2,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  private spawnRedReaper(): void {
    const pos = this.getSpawnPositionAroundScreen(120);
    const reaperTemplate: VsEnemyTemplate = {
      id: 'death_red_reaper',
      name: 'DEATH, THE RED REAPER',
      sourceLabel: 'Final Stage Judgment',
      color: '#dc2626',
      glowColor: '#f87171',
      baseHp: 8500,
      baseSpeed: 190,
      baseDamage: 48,
      radius: 38,
      xpValue: 250,
      kind: 'boss',
    };
    this.enemies.push({
      uid: this.nextUid++,
      template: reaperTemplate,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      hp: 8500,
      maxHp: 8500,
      speed: 185,
      damage: 48,
      radius: 38,
      hitFlash: 0,
      freezeTimer: 0,
      knockVx: 0,
      knockVy: 0,
      wobblePhase: 0,
    });
    this.banner = {
      title: 'STAGE GOAL REACHED · THE RED REAPER AWAKENS!',
      subtitle: 'Defeat Death to claim Total Stage Victory!',
      color: '#f87171',
      ttl: 6,
    };
    this.audio?.playWaveTransition(true);
  }

  private spawnBrazierNearPlayer(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 280 + Math.random() * 340;
    const y = this.stage.isCorridor
      ? Math.max(-200, Math.min(200, this.py + Math.sin(angle) * dist))
      : this.py + Math.sin(angle) * dist;
    this.braziers.push({
      uid: this.nextUid++,
      x: this.px + Math.cos(angle) * dist,
      y,
      hp: 15,
      flicker: Math.random() * 6.28,
    });
  }

  private updateWeapons(dt: number, stats: VsComputedStats): void {
    // Laurel recharge
    const laurel = this.weapons.find((w) => w.id === 'laurel_shield');
    if (laurel) {
      const def = VS_WEAPONS.laurel_shield;
      const maxCharges = laurel.evolved ? 2 : laurel.level >= 8 ? 2 : 1;
      const rechargeTime = Math.max(
        1.6,
        def.baseCooldown * Math.pow(0.88, Math.min(3, Math.floor(laurel.level / 2))) * stats.cooldown,
      );
      if (this.laurelCharges < maxCharges) {
        this.laurelRechargeTimer += dt;
        if (this.laurelRechargeTimer >= rechargeTime) {
          this.laurelRechargeTimer = 0;
          this.laurelCharges += 1;
        }
      }
    }

    // Orbital Grimoire continuous orbit
    const orbitWep = this.weapons.find((w) => w.id === 'king_shuriken');
    if (orbitWep) {
      const def = VS_WEAPONS.king_shuriken;
      const lv = orbitWep.level;
      const speedMult = (lv >= 3 ? 1.2 : 1) * (orbitWep.evolved ? 1.35 : 1) * stats.projSpeed;
      this.orbitAngle += def.baseSpeed * speedMult * dt;

      // Decay per-enemy orbit cooldown
      for (const [uid, rem] of this.orbitHitCooldown.entries()) {
        if (rem - dt <= 0) this.orbitHitCooldown.delete(uid);
        else this.orbitHitCooldown.set(uid, rem - dt);
      }

      const cycleLen = def.baseCooldown * stats.cooldown;
      const activeDur = (def.baseDuration + (lv >= 6 ? 0.5 : 0)) * stats.duration;
      const orbitIsUp = orbitWep.evolved || (this.elapsedSeconds % cycleLen) <= activeDur;

      if (orbitIsUp) {
        const count =
          def.baseAmount +
          (lv >= 2 ? 1 : 0) +
          (lv >= 5 ? 1 : 0) +
          (lv >= 7 ? 1 : 0) +
          (orbitWep.evolved ? 2 : 0) +
          stats.amount;
        const radius = def.baseArea * (lv >= 3 ? 1.15 : 1) * stats.area;
        const dmg =
          (def.baseDamage + (lv >= 4 ? 8 : 0) + (lv >= 8 ? 10 : 0) + (orbitWep.evolved ? 14 : 0)) *
          stats.might;

        for (let i = 0; i < count; i++) {
          const a = this.orbitAngle + (i * Math.PI * 2) / count;
          const ox = this.px + Math.cos(a) * radius;
          const oy = this.py + Math.sin(a) * radius;
          this.hitBraziersAt(ox, oy, 22, dmg);
          for (const e of this.enemies) {
            if (this.orbitHitCooldown.has(e.uid)) continue;
            if (Math.hypot(e.x - ox, e.y - oy) <= e.radius + 20) {
              this.orbitHitCooldown.set(e.uid, 0.32);
              this.damageEnemy(e, dmg, orbitWep, stats.luck, true);
            }
          }
        }
      }
    }

    // Active trigger weapons
    for (const wep of this.weapons) {
      if (wep.id === 'king_shuriken' || wep.id === 'laurel_shield') continue;
      wep.cooldownTimer -= dt;
      if (wep.cooldownTimer <= 0) {
        const cd = this.fireWeapon(wep, stats);
        wep.cooldownTimer = cd;
      }
    }
  }

  private fireWeapon(wep: ActiveWeapon, stats: VsComputedStats): number {
    const def = VS_WEAPONS[wep.id];
    const lv = wep.level;
    const evolved = wep.evolved;

    if (wep.id === 'crimson_whip') {
      const baseDmg =
        def.baseDamage +
        (lv >= 3 ? 8 : 0) +
        (lv >= 5 ? 8 : 0) +
        (lv >= 7 ? 10 : 0) +
        (evolved ? 22 : 0);
      const areaScale = (lv >= 4 ? 1.2 : 1) * (lv >= 8 ? 1.25 : 1) * (evolved ? 1.25 : 1) * stats.area;
      const w = def.baseArea * areaScale;
      const h = 36 * areaScale;
      const lashes = 1 + (lv >= 2 ? 1 : 0) + (lv >= 6 ? 1 : 0) + (evolved ? 1 : 0) + stats.amount;
      const dirSign = this.facingX >= 0 ? 1 : -1;
      for (let i = 0; i < lashes; i++) {
        const side = i % 2 === 0 ? dirSign : -dirSign;
        const row = Math.floor(i / 2);
        const cx = this.px + side * (w * 0.56);
        const cy = this.py - row * 28;
        this.slashes.push({
          weaponId: 'crimson_whip',
          x: cx,
          y: cy,
          width: w,
          height: h,
          angle: 0,
          color: evolved ? def.evolvedColor : def.color,
          life: def.baseDuration,
          maxLife: def.baseDuration,
        });
        this.damageRect(cx - w / 2, cy - h / 2, w, h, baseDmg * stats.might, wep, stats.luck, evolved);
      }
      return def.baseCooldown * (lv >= 8 ? 0.85 : 1) * stats.cooldown;
    }

    if (wep.id === 'vector_wand') {
      const count =
        def.baseAmount +
        (lv >= 2 ? 1 : 0) +
        (lv >= 4 ? 1 : 0) +
        (lv >= 7 ? 1 : 0) +
        (evolved ? 2 : 0) +
        stats.amount;
      const dmg = (def.baseDamage + (lv >= 5 ? 8 : 0) + (lv >= 8 ? 10 : 0) + (evolved ? 12 : 0)) * stats.might;
      const pierce = def.pierce + (lv >= 6 ? 1 : 0) + (evolved ? 2 : 0);
      const spd = def.baseSpeed * (lv >= 8 ? 1.2 : 1) * (evolved ? 1.25 : 1) * stats.projSpeed;
      const sorted = this.getNearestEnemies(count);
      for (let i = 0; i < count; i++) {
        const target = sorted[i % Math.max(1, sorted.length)];
        const angle = target
          ? Math.atan2(target.y - this.py, target.x - this.px)
          : Math.atan2(this.facingY, this.facingX) + (i - (count - 1) / 2) * 0.14;
        this.projectiles.push({
          weaponId: 'vector_wand',
          evolved,
          kind: 'bolt',
          x: this.px,
          y: this.py,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: 9 * stats.area,
          damage: dmg,
          pierce,
          life: def.baseDuration * stats.duration,
          maxLife: def.baseDuration * stats.duration,
          color: evolved ? def.evolvedColor : def.color,
          angle,
          spin: 0,
          hitSet: new Set(),
        });
      }
      const cd = evolved ? 0.34 : def.baseCooldown * (lv >= 3 ? 0.85 : 1);
      return cd * stats.cooldown;
    }

    if (wep.id === 'mysterion_kunai') {
      const count =
        def.baseAmount +
        (lv >= 2 ? 1 : 0) +
        (lv >= 4 ? 1 : 0) +
        (lv >= 6 ? 1 : 0) +
        (lv >= 8 ? 2 : 0) +
        stats.amount;
      const dmg = (def.baseDamage + (lv >= 3 ? 5 : 0) + (lv >= 7 ? 7 : 0) + (evolved ? 10 : 0)) * stats.might;
      const pierce = def.pierce + (lv >= 3 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (evolved ? 2 : 0);
      const baseAngle = Math.atan2(this.facingY, this.facingX);
      const spd = def.baseSpeed * (evolved ? 1.25 : 1) * stats.projSpeed;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.085;
        const a = baseAngle + spread;
        this.projectiles.push({
          weaponId: 'mysterion_kunai',
          evolved,
          kind: 'kunai',
          x: this.px + (Math.random() - 0.5) * 14,
          y: this.py + (Math.random() - 0.5) * 14,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 8 * stats.area,
          damage: dmg,
          pierce,
          life: def.baseDuration * stats.duration,
          maxLife: def.baseDuration * stats.duration,
          color: evolved ? def.evolvedColor : def.color,
          angle: a,
          spin: 0,
          hitSet: new Set(),
        });
      }
      const cd = evolved ? 0.28 : def.baseCooldown * (lv >= 5 ? 0.85 : 1);
      return cd * stats.cooldown;
    }

    if (wep.id === 'spin_greatsword') {
      const dmg = (def.baseDamage + (lv >= 3 ? 12 : 0) + (lv >= 7 ? 14 : 0) + (evolved ? 22 : 0)) * stats.might;
      const pierce = def.pierce + (lv >= 4 ? 2 : 0) + (lv >= 8 ? 2 : 0) + (evolved ? 99 : 0);
      const areaScale = (lv >= 6 ? 1.15 : 1) * (evolved ? 1.2 : 1) * stats.area;
      if (evolved) {
        const ringCount = 10 + stats.amount;
        for (let i = 0; i < ringCount; i++) {
          const a = (i * Math.PI * 2) / ringCount;
          this.projectiles.push({
            weaponId: 'spin_greatsword',
            evolved: true,
            kind: 'cleaver',
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 340 * stats.projSpeed,
            vy: Math.sin(a) * 340 * stats.projSpeed,
            radius: 26 * areaScale,
            damage: dmg,
            pierce,
            life: 2.1 * stats.duration,
            maxLife: 2.1 * stats.duration,
            color: def.evolvedColor,
            angle: a,
            spin: 12,
            hitSet: new Set(),
          });
        }
      } else {
        const count = def.baseAmount + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 1 : 0) + (lv >= 8 ? 1 : 0) + stats.amount;
        for (let i = 0; i < count; i++) {
          const spreadX = (i - (count - 1) / 2) * 110 + (Math.random() - 0.5) * 40;
          this.projectiles.push({
            weaponId: 'spin_greatsword',
            evolved: false,
            kind: 'cleaver',
            x: this.px,
            y: this.py - 12,
            vx: spreadX * stats.projSpeed,
            vy: -390 * stats.projSpeed,
            radius: 22 * areaScale,
            damage: dmg,
            pierce,
            life: def.baseDuration * stats.duration,
            maxLife: def.baseDuration * stats.duration,
            color: def.color,
            angle: 0,
            spin: 10,
            gravity: 560,
            hitSet: new Set(),
          });
        }
      }
      return def.baseCooldown * stats.cooldown;
    }

    if (wep.id === 'boom_cross') {
      const count = def.baseAmount + (lv >= 4 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (evolved ? 1 : 0) + stats.amount;
      const dmg = (def.baseDamage + (lv >= 3 ? 10 : 0) + (lv >= 6 ? 12 : 0) + (evolved ? 26 : 0)) * stats.might;
      const areaScale = (lv >= 2 ? 1.1 : 1) * (lv >= 8 ? 1.2 : 1) * (evolved ? 1.35 : 1) * stats.area;
      const spd = def.baseSpeed * (lv >= 5 ? 1.15 : 1) * (evolved ? 1.2 : 1) * stats.projSpeed;
      const sorted = this.getNearestEnemies(count);
      for (let i = 0; i < count; i++) {
        const target = sorted[i % Math.max(1, sorted.length)];
        const angle = target
          ? Math.atan2(target.y - this.py, target.x - this.px)
          : Math.random() * Math.PI * 2;
        const vx = Math.cos(angle) * spd;
        const vy = Math.sin(angle) * spd;
        this.projectiles.push({
          weaponId: 'boom_cross',
          evolved,
          kind: 'cross',
          x: this.px,
          y: this.py,
          vx,
          vy,
          originVx: vx,
          originVy: vy,
          boomerangTime: 0,
          radius: def.baseArea * areaScale,
          damage: dmg,
          pierce: 99,
          life: def.baseDuration * stats.duration,
          maxLife: def.baseDuration * stats.duration,
          color: evolved ? def.evolvedColor : def.color,
          angle,
          spin: evolved ? 15 : 10,
          hitSet: new Set(),
        });
      }
      return def.baseCooldown * stats.cooldown;
    }

    if (wep.id === 'hellfire_wand') {
      const count =
        def.baseAmount + (lv >= 3 ? 1 : 0) + (lv >= 6 ? 1 : 0) + (lv >= 8 ? 1 : 0) + (evolved ? 1 : 0) + stats.amount;
      const dmg = (def.baseDamage + (lv >= 2 ? 12 : 0) + (lv >= 5 ? 14 : 0) + (lv >= 8 ? 16 : 0) + (evolved ? 28 : 0)) * stats.might;
      const areaScale = (lv >= 4 ? 1.2 : 1) * (evolved ? 1.3 : 1) * stats.area;
      const spd = def.baseSpeed * stats.projSpeed;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        this.projectiles.push({
          weaponId: 'hellfire_wand',
          evolved,
          kind: 'fireball',
          x: this.px,
          y: this.py,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: def.baseArea * areaScale,
          damage: dmg,
          pierce: evolved ? 99 : 1,
          life: def.baseDuration * stats.duration,
          maxLife: def.baseDuration * stats.duration,
          color: evolved ? def.evolvedColor : def.color,
          angle,
          spin: 0,
          hitSet: new Set(),
        });
      }
      return def.baseCooldown * (lv >= 7 ? 0.85 : 1) * stats.cooldown;
    }

    if (wep.id === 'city_garlic') {
      const radius =
        def.baseArea *
        (lv >= 2 ? 1.15 : 1) *
        (lv >= 5 ? 1.15 : 1) *
        (lv >= 7 ? 1.15 : 1) *
        (evolved ? 1.25 : 1) *
        stats.area;
      const dmg =
        (def.baseDamage + (lv >= 3 ? 4 : 0) + (lv >= 6 ? 5 : 0) + (lv >= 8 ? 6 : 0) + (evolved ? 14 : 0)) *
        stats.might;
      this.strikes.push({
        kind: 'garlic',
        x: this.px,
        y: this.py,
        radius,
        color: evolved ? def.evolvedColor : def.color,
        life: 0.25,
        maxLife: 0.25,
      });
      this.hitBraziersAt(this.px, this.py, radius, dmg);
      for (const e of this.enemies) {
        if (Math.hypot(e.x - this.px, e.y - this.py) <= radius + e.radius) {
          const killed = this.damageEnemy(e, dmg, wep, stats.luck, lv >= 8 || evolved);
          if (killed && evolved && Math.random() < 0.14) {
            this.hp = Math.min(this.maxHp, this.hp + 1);
          }
        }
      }
      return def.baseCooldown * (lv >= 4 ? 0.85 : 1) * stats.cooldown;
    }

    if (wep.id === 'lightning_fork') {
      const count =
        def.baseAmount +
        (lv >= 2 ? 1 : 0) +
        (lv >= 4 ? 1 : 0) +
        (lv >= 7 ? 1 : 0) +
        (lv >= 8 ? 1 : 0) +
        stats.amount;
      const blastRadius = def.baseArea * (lv >= 3 ? 1.15 : 1) * (lv >= 8 ? 1.2 : 1) * (evolved ? 1.25 : 1) * stats.area;
      const dmg = (def.baseDamage + (lv >= 6 ? 12 : 0) + (evolved ? 26 : 0)) * stats.might;
      const visible = this.getVisibleEnemies();
      const loops = evolved ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const pick = visible.length > 0 ? visible[Math.floor(Math.random() * visible.length)] : null;
        const tx = pick ? pick.x : this.px + (Math.random() - 0.5) * 460;
        const ty = pick ? pick.y : this.py + (Math.random() - 0.5) * 320;
        for (let r = 0; r < loops; r++) {
          this.strikes.push({
            kind: 'lightning',
            x: tx + (r === 1 ? 14 : 0),
            y: ty,
            radius: blastRadius,
            color: evolved ? def.evolvedColor : def.color,
            life: 0.28,
            maxLife: 0.28,
          });
          this.hitBraziersAt(tx, ty, blastRadius, dmg);
          for (const e of this.enemies) {
            if (Math.hypot(e.x - tx, e.y - ty) <= blastRadius + e.radius) {
              this.damageEnemy(e, dmg, wep, stats.luck, false);
            }
          }
        }
      }
      return def.baseCooldown * (lv >= 5 ? 0.85 : 1) * stats.cooldown;
    }

    if (wep.id === 'runetracer_rail') {
      const count = def.baseAmount + (lv >= 2 ? 1 : 0) + (lv >= 6 ? 1 : 0) + (lv >= 8 ? 1 : 0) + (evolved ? 1 : 0) + stats.amount;
      const dmg = (def.baseDamage + (lv >= 4 ? 8 : 0) + (lv >= 7 ? 10 : 0) + (evolved ? 18 : 0)) * stats.might;
      const dur = (def.baseDuration + (lv >= 5 ? 0.5 : 0) + (lv >= 8 ? 0.5 : 0) + (evolved ? 0.6 : 0)) * stats.duration;
      const spd = def.baseSpeed * (lv >= 3 ? 1.2 : 1) * stats.projSpeed;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        this.projectiles.push({
          weaponId: 'runetracer_rail',
          evolved,
          kind: 'rail',
          x: this.px,
          y: this.py,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: def.baseArea * stats.area,
          damage: dmg,
          pierce: 99,
          life: dur,
          maxLife: dur,
          color: evolved ? def.evolvedColor : def.color,
          angle,
          spin: 0,
          hitSet: new Set(),
        });
      }
      return def.baseCooldown * stats.cooldown;
    }

    if (wep.id === 'sandevistan_wire') {
      const count = evolved ? 4 : 1 + (lv >= 2 ? 1 : 0) + (lv >= 6 ? 1 : 0) + stats.amount;
      const dmg = (def.baseDamage + (lv >= 5 ? 10 : 0) + (lv >= 8 ? 14 : 0) + (evolved ? 22 : 0)) * stats.might;
      const reach = def.baseArea * (lv >= 4 ? 1.2 : 1) * (evolved ? 1.25 : 1) * stats.area;
      const baseAngle = Math.atan2(this.facingY, this.facingX);
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (i * Math.PI * 2) / count + 0.35;
        const cx = this.px + Math.cos(a) * (reach * 0.55);
        const cy = this.py + Math.sin(a) * (reach * 0.55);
        this.slashes.push({
          weaponId: 'sandevistan_wire',
          x: cx,
          y: cy,
          width: reach,
          height: 38 * stats.area,
          angle: a,
          color: evolved ? def.evolvedColor : def.color,
          life: def.baseDuration,
          maxLife: def.baseDuration,
        });
        this.hitBraziersAt(cx, cy, reach * 0.55, dmg);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - cx, e.y - cy) <= reach * 0.58 + e.radius) {
            this.damageEnemy(e, dmg, wep, stats.luck + (lv >= 7 ? 0.2 : 0), true);
          }
        }
      }
      return def.baseCooldown * (lv >= 3 ? 0.85 : 1) * (evolved ? 0.72 : 1) * stats.cooldown;
    }

    return def.baseCooldown * stats.cooldown;
  }

  private updateProjectiles(dt: number): void {
    const { w, h } = this.getWorldViewSize();
    const halfW = w / 2 - 10;
    const halfH = h / 2 - 10;
    const stats = this.computeStats();
    const kept: ProjectileEntity[] = [];

    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;

      if (p.gravity) {
        p.vy += p.gravity * dt;
      }

      if (p.kind === 'cross' && p.originVx !== undefined && p.originVy !== undefined) {
        p.boomerangTime = (p.boomerangTime ?? 0) + dt;
        const reverseFactor = 1 - Math.min(2.2, p.boomerangTime * 1.45);
        p.vx = p.originVx * reverseFactor;
        p.vy = p.originVy * reverseFactor;
      }

      const prevX = p.x;
      const prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;

      // Ricochet Runetracer / NO FUTURE off viewport edges
      if (p.kind === 'rail') {
        let bounced = false;
        if (p.x < this.px - halfW && p.vx < 0) {
          p.x = this.px - halfW;
          p.vx *= -1;
          bounced = true;
        } else if (p.x > this.px + halfW && p.vx > 0) {
          p.x = this.px + halfW;
          p.vx *= -1;
          bounced = true;
        }
        if (p.y < this.py - halfH && p.vy < 0) {
          p.y = this.py - halfH;
          p.vy *= -1;
          bounced = true;
        } else if (p.y > this.py + halfH && p.vy > 0) {
          p.y = this.py + halfH;
          p.vy *= -1;
          bounced = true;
        }
        if (bounced) {
          p.hitSet.clear();
          p.angle = Math.atan2(p.vy, p.vx);
          if (p.evolved) {
            const wep = this.weapons.find((wp) => wp.id === p.weaponId);
            const blastR = 64 * stats.area;
            this.strikes.push({
              kind: 'explosion',
              x: p.x,
              y: p.y,
              radius: blastR,
              color: p.color,
              life: 0.24,
              maxLife: 0.24,
            });
            const blastCandidates = this.enemyGrid.queryRadius(
              p.x,
              p.y,
              blastR + 48,
              this.gridBlastBuf,
            );
            for (const e of blastCandidates) {
              if (Math.hypot(e.x - p.x, e.y - p.y) <= blastR + e.radius) {
                if (wep) this.damageEnemy(e, p.damage * 0.8, wep, stats.luck, false);
              }
            }
          }
        }
      }

      const wep = this.weapons.find((wp) => wp.id === p.weaponId);
      this.hitBraziersAt(p.x, p.y, p.radius + 10, p.damage);

      const segMidX = (prevX + p.x) * 0.5;
      const segMidY = (prevY + p.y) * 0.5;
      const segHalf = Math.hypot(p.x - prevX, p.y - prevY) * 0.5;
      const candidates = this.enemyGrid.queryRadius(
        segMidX,
        segMidY,
        segHalf + p.radius + 48,
        this.gridQueryBuf,
      );
      for (const e of candidates) {
        if (e.hp <= 0 || p.hitSet.has(e.uid)) continue;
        if (sweptSegmentCircleT(prevX, prevY, p.x, p.y, e.x, e.y, e.radius + p.radius) >= 0) {
          p.hitSet.add(e.uid);
          if (p.kind === 'fireball') {
            const blastR = 66 * stats.area * (p.evolved ? 1.35 : 1);
            this.strikes.push({
              kind: 'explosion',
              x: p.x,
              y: p.y,
              radius: blastR,
              color: p.color,
              life: 0.26,
              maxLife: 0.26,
            });
            const blastTargets = this.enemyGrid.queryRadius(
              p.x,
              p.y,
              blastR + 48,
              this.gridBlastBuf,
            );
            for (const target of blastTargets) {
              if (Math.hypot(target.x - p.x, target.y - p.y) <= blastR + target.radius) {
                if (wep) this.damageEnemy(target, p.damage, wep, stats.luck, true);
              }
            }
          } else if (wep) {
            this.damageEnemy(e, p.damage, wep, stats.luck, p.kind === 'cleaver' || p.kind === 'cross');
          }
          p.pierce -= 1;
          if (p.pierce <= 0) break;
        }
      }

      if (p.pierce > 0) {
        kept.push(p);
      }
    }
    this.projectiles = kept;
  }

  private updateEffects(dt: number): void {
    let wIdx = 0;
    for (let i = 0; i < this.slashes.length; i += 1) {
      const s = this.slashes[i]!;
      s.life -= dt;
      if (s.life > 0) this.slashes[wIdx++] = s;
    }
    this.slashes.length = wIdx;

    wIdx = 0;
    for (let i = 0; i < this.strikes.length; i += 1) {
      const s = this.strikes[i]!;
      s.life -= dt;
      if (s.life > 0) this.strikes[wIdx++] = s;
    }
    this.strikes.length = wIdx;

    wIdx = 0;
    for (let i = 0; i < this.floatingTexts.length; i += 1) {
      const f = this.floatingTexts[i]!;
      f.life -= dt;
      f.y += f.vy * dt;
      if (f.life > 0) this.floatingTexts[wIdx++] = f;
    }
    this.floatingTexts.length = wIdx;
  }

  private damageRect(
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    dmg: number,
    wep: ActiveWeapon,
    luck: number,
    allowLifesteal: boolean,
  ): void {
    const cx = rx + rw / 2;
    const cy = ry + rh / 2;
    this.hitBraziersAt(cx, cy, Math.max(rw, rh) * 0.55, dmg);
    const searchR = Math.hypot(rw / 2, rh / 2) + 48;
    const candidates = this.enemyGrid.queryRadius(cx, cy, searchR, this.gridQueryBuf);
    let healed = false;
    for (const e of candidates) {
      if (e.hp <= 0) continue;
      if (
        e.x + e.radius >= rx &&
        e.x - e.radius <= rx + rw &&
        e.y + e.radius >= ry &&
        e.y - e.radius <= ry + rh
      ) {
        this.damageEnemy(e, dmg, wep, luck, true);
        if (allowLifesteal && !healed && Math.random() < 0.28) {
          this.hp = Math.min(this.maxHp, this.hp + 3);
          healed = true;
        }
      }
    }
  }

  private hitBraziersAt(x: number, y: number, radius: number, dmg: number): void {
    const alive: BrazierProp[] = [];
    for (const b of this.braziers) {
      if (Math.hypot(b.x - x, b.y - y) <= radius + 18) {
        b.hp -= dmg;
        if (b.hp <= 0) {
          this.spawnBrazierDrop(b.x, b.y);
          continue;
        }
      }
      alive.push(b);
    }
    this.braziers = alive;
  }

  private spawnBrazierDrop(x: number, y: number): void {
    const luck = this.computeStats().luck;
    const roll = Math.random() * 100;
    let kind: PickupEntity['kind'] = 'coin';
    let value = 1;
    if (roll < 7 + luck * 2.5) {
      kind = 'chicken';
      value = 30;
    } else if (roll < 11 + luck * 3) {
      kind = 'magnet';
      value = 1;
    } else if (roll < 14 + luck * 3.2) {
      kind = 'freeze';
      value = 8;
    } else if (roll < 16 + luck * 3.4) {
      kind = 'rosary';
      value = 1;
    } else if (roll < 28) {
      kind = 'bag_gold';
      value = 12;
    } else {
      kind = 'coin';
      value = 2;
    }
    this.pickups.push({
      uid: this.nextUid++,
      kind,
      x,
      y,
      value,
      magnetized: false,
      bobPhase: Math.random() * 6.28,
    });
  }

  private damageEnemy(
    e: EnemyEntity,
    rawDmg: number,
    wep: ActiveWeapon | null,
    luck: number,
    knockback: boolean,
  ): boolean {
    if (e.hp <= 0) return false;
    const critChance = (wep?.id === 'boom_cross' && wep.evolved ? 0.35 : 0.08) + Math.max(0, luck - 1) * 0.14;
    const isCrit = Math.random() < critChance;
    const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? (wep?.evolved ? 2.4 : 2.0) : 1)));

    e.hp -= finalDmg;
    e.hitFlash = 0.12;
    if (wep) {
      wep.totalDamage += finalDmg;
    }

    if (knockback) {
      const dist = Math.max(1, Math.hypot(e.x - this.px, e.y - this.py));
      const force = e.template.kind === 'boss' ? 40 : 120;
      e.knockVx = ((e.x - this.px) / dist) * force;
      e.knockVy = ((e.y - this.py) / dist) * force;
    }

    if (this.floatingTexts.length < 70) {
      this.floatingTexts.push({
        x: e.x + (Math.random() - 0.5) * 14,
        y: e.y - e.radius - 4,
        vy: -36,
        text: isCrit ? `${finalDmg}!` : `${finalDmg}`,
        color: isCrit ? '#fde047' : '#f8fafc',
        life: 0.55,
        maxLife: 0.55,
        scale: isCrit ? 1.25 : 0.95,
      });
    }

    if (e.hp <= 0) {
      this.onEnemyKilled(e);
      return true;
    }
    return false;
  }

  private onEnemyKilled(e: EnemyEntity): void {
    this.kills += 1;

    if (e.template.id === 'death_red_reaper') {
      this.goldEarned += 1000;
      this.audio?.playJackpotFanfare('jackpot');
      this.finishRun(true);
      return;
    }

    if (e.template.kind === 'boss') {
      this.bossesSlain += 1;
      this.goldEarned += Math.round(120 * this.computeStats().greed);
      this.audio?.playStageClear();
      const otherBossAlive = this.enemies.some(
        (other) => other.uid !== e.uid && other.hp > 0 && other.template.kind === 'boss',
      );
      if (!otherBossAlive) {
        this.audio?.setBossThemeOverride(null);
      }
      if (e.template.catalogId) {
        const { newlyUnlocked } = recordBossDefeat(
          e.template.catalogId,
          e.template.sourceMode ?? 'story',
        );
        if (newlyUnlocked) {
          this.newlyUnlockedBosses = [...this.newlyUnlockedBosses, e.template.name];
          this.onBossCompendiumUnlock?.();
        }
      }
      this.pickups.push({
        uid: this.nextUid++,
        kind: 'chest',
        x: e.x,
        y: e.y,
        value: 1,
        magnetized: false,
        bobPhase: 0,
        chestTier: Math.random() < 0.25 ? 5 : 3,
      });
      this.spawnGemWithConsolidation(e.x + 22, e.y, 'gem_red', Math.round(e.template.xpValue * 1.75));
    } else if (e.template.kind === 'miniboss') {
      this.goldEarned += Math.round(35 * this.computeStats().greed);
      this.pickups.push({
        uid: this.nextUid++,
        kind: 'chest',
        x: e.x,
        y: e.y,
        value: 1,
        magnetized: false,
        bobPhase: 0,
        chestTier: Math.random() < 0.22 * this.computeStats().luck ? 3 : 1,
      });
      this.spawnGemWithConsolidation(e.x + 18, e.y, 'gem_red', Math.round(e.template.xpValue * 1.75));
    } else {
      const xpVal = Math.max(2, Math.round(e.template.xpValue * 2.25));
      const gemKind: PickupEntity['kind'] =
        xpVal >= 12 ? 'gem_red' : xpVal >= 5 ? 'gem_green' : 'gem_blue';
      this.spawnGemWithConsolidation(e.x, e.y, gemKind, xpVal);
    }
  }

  private spawnGemWithConsolidation(
    x: number,
    y: number,
    kind: PickupEntity['kind'],
    value: number,
  ): void {
    const gemCount = this.pickups.filter(
      (p) => p.kind === 'gem_blue' || p.kind === 'gem_green' || p.kind === 'gem_red',
    ).length;

    if (gemCount >= 220) {
      // Consolidate into nearest/oldest non-magnetized red gem so performance never degrades
      const redGem = this.pickups.find(
        (p) => p.kind === 'gem_red' && !p.magnetized && Math.hypot(p.x - this.px, p.y - this.py) > 220,
      );
      if (redGem) {
        redGem.value += value;
        return;
      }
      const anyFarGem = this.pickups.find(
        (p) =>
          (p.kind === 'gem_blue' || p.kind === 'gem_green') &&
          !p.magnetized &&
          Math.hypot(p.x - this.px, p.y - this.py) > 240,
      );
      if (anyFarGem) {
        anyFarGem.kind = 'gem_red';
        anyFarGem.value += value;
        return;
      }
    }

    this.pickups.push({
      uid: this.nextUid++,
      kind,
      x,
      y,
      value,
      magnetized: false,
      bobPhase: Math.random() * 6.28,
    });
  }

  private updateEnemies(dt: number, stats: VsComputedStats): void {
    const alive: EnemyEntity[] = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      // Despawn very distant regular minions to recycle into fresh waves
      const dist = Math.hypot(this.px - e.x, this.py - e.y);
      if (e.template.kind === 'minion' && dist > 920) {
        continue;
      }

      if (this.freezeAllTimer <= 0 && e.freezeTimer <= 0) {
        const dirX = (this.px - e.x) / Math.max(1, dist);
        const dirY = (this.py - e.y) / Math.max(1, dist);
        // Hop cadence boosts speed slightly mid-leap and slows on landing for lively slime bounce!
        const hopPhase = Math.sin(e.wobblePhase * 1.15);
        const strideMult = 0.72 + Math.abs(hopPhase) * 0.56;
        e.vx = dirX * e.speed * strideMult;
        e.vy = dirY * e.speed * strideMult;
        e.x += (e.vx + e.knockVx) * dt;
        e.y += (e.vy + e.knockVy) * dt;
      } else {
        e.x += e.knockVx * dt;
        e.y += e.knockVy * dt;
      }

      // Slimes slide around map trees/rocks/fences so navigation & kiting feel physical
      if (e.template.kind !== 'boss') {
        const res = this.resolveWorldCollision(e.x, e.y, e.radius * 0.72);
        e.x = res.x;
        e.y = res.y;
      }
      if (this.stage.isCorridor) {
        e.y = Math.max(-195, Math.min(195, e.y));
      }

      e.knockVx *= Math.max(0, 1 - dt * 9);
      e.knockVy *= Math.max(0, 1 - dt * 9);
      e.wobblePhase += dt * (e.template.kind === 'boss' ? 4.8 : 6.4);

      // Player contact collision
      if (dist <= e.radius + 14 && this.invulnTimer <= 0) {
        this.handlePlayerHit(e.damage, stats);
      }

      alive.push(e);
    }
    this.enemies = alive;
  }

  private handlePlayerHit(rawDmg: number, stats: VsComputedStats): void {
    const laurel = this.weapons.find((w) => w.id === 'laurel_shield');
    if (laurel && this.laurelCharges > 0) {
      this.laurelCharges -= 1;
      this.invulnTimer = 0.65;
      this.audio?.playParry();
      const novaRadius = 145 * stats.area;
      this.strikes.push({
        kind: 'nova',
        x: this.px,
        y: this.py,
        radius: novaRadius,
        color: laurel.evolved ? '#f43f5e' : '#60a5fa',
        life: 0.4,
        maxLife: 0.4,
      });
      if (laurel.evolved) {
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= novaRadius + e.radius) {
            this.damageEnemy(e, (35 + laurel.level * 10) * stats.might, laurel, stats.luck, true);
          }
        }
      }
      return;
    }

    let dmg = computeArmorDamageTaken(rawDmg, stats.armor);
    if (laurel?.evolved) {
      dmg = Math.min(10, dmg);
    }

    this.hp -= dmg;
    this.invulnTimer = 0.24;
    this.hurtFlashTimer = 0.16;
    this.screenShake = 5;
    this.audio?.playImpact(dmg >= 15, false);

    if (this.hp <= 0) {
      if (this.revivalsLeft > 0) {
        this.revivalsLeft -= 1;
        this.revivalsUsed += 1;
        this.hp = Math.round(this.maxHp * 0.5);
        this.invulnTimer = 2.0;
        this.strikes.push({
          kind: 'nova',
          x: this.px,
          y: this.py,
          radius: 340,
          color: '#c084fc',
          life: 0.6,
          maxLife: 0.6,
        });
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.px, e.y - this.py) < 340) {
            e.knockVx = (e.x - this.px) * 4;
            e.knockVy = (e.y - this.py) * 4;
            this.damageEnemy(e, 180, null, stats.luck, true);
          }
        }
        this.banner = {
          title: 'REVIVAL TRIGGERED!',
          subtitle: 'Restored 50% HP and unleashed Soul Revival Blast!',
          color: '#c084fc',
          ttl: 3.5,
        };
        this.audio?.playStageClear();
      } else {
        this.hp = 0;
        this.finishRun(false);
      }
    }
  }

  private updatePickups(dt: number, stats: VsComputedStats): void {
    const kept: PickupEntity[] = [];
    for (const p of this.pickups) {
      p.bobPhase += dt * 4;
      const res = stepMagnetPickup({
        px: this.px,
        py: this.py,
        x: p.x,
        y: p.y,
        magnetized: p.magnetized || Boolean(this.eventState.magnetStorm),
        magnetRadius: this.eventState.magnetStorm ? 9999 : stats.magnet,
        isChest: p.kind === 'chest',
        dt,
      });

      p.x = res.x;
      p.y = res.y;
      p.magnetized = res.magnetized;
      p.pullStrength = res.pullStrength;

      if (res.dist <= 24) {
        this.collectPickup(p, stats);
        continue;
      }

      kept.push(p);
    }
    this.pickups = kept;
    if (this.pickups.length > XP_GEM_MERGE_THRESHOLD) {
      mergeExcessXpGems(this.pickups, XP_GEM_MERGE_THRESHOLD, this.px, this.py);
    }
  }

  private collectPickup(p: PickupEntity, stats: VsComputedStats): void {
    if (p.kind === 'gem_blue' || p.kind === 'gem_green' || p.kind === 'gem_red') {
      this.xp += p.value * stats.growth;
      this.audio?.playPickup('xp');
      while (this.xp >= this.xpToNext) {
        this.xp -= this.xpToNext;
        this.level += 1;
        this.xpToNext = Math.round(5 + this.level * 10 + Math.pow(this.level, 1.38) * 1.4);
        if (this.state === 'RUNNING') {
          this.state = 'LEVEL_UP';
          this.buildDraftOptions();
          this.audio?.playLevelUp();
          this.pushHud(true);
        } else {
          this.pendingLevelUps += 1;
        }
      }
    } else if (p.kind === 'coin' || p.kind === 'bag_gold') {
      const gained = Math.max(1, Math.round(p.value * stats.greed));
      this.goldEarned += gained;
      this.audio?.playPickup('dmg');
      this.floatingTexts.push({
        x: this.px,
        y: this.py - 28,
        vy: -32,
        text: `+${gained}G`,
        color: '#fbbf24',
        life: 0.7,
        maxLife: 0.7,
        scale: 1.05,
      });
    } else if (p.kind === 'chicken') {
      this.hp = Math.min(this.maxHp, this.hp + p.value);
      this.audio?.playPickup('heal');
      this.floatingTexts.push({
        x: this.px,
        y: this.py - 28,
        vy: -32,
        text: '+30 HP',
        color: '#4ade80',
        life: 0.75,
        maxLife: 0.75,
        scale: 1.1,
      });
    } else if (p.kind === 'magnet') {
      for (const gem of this.pickups) {
        if (gem.kind === 'gem_blue' || gem.kind === 'gem_green' || gem.kind === 'gem_red' || gem.kind === 'coin') {
          gem.magnetized = true;
        }
      }
      this.audio?.playWaveTransition(false);
      this.banner = { title: 'ATTRACTORB VACUUM!', subtitle: 'Pulling all XP gems across the realm', color: '#2dd4bf', ttl: 2.2 };
    } else if (p.kind === 'freeze') {
      this.freezeAllTimer = p.value;
      this.audio?.playParry();
      this.banner = { title: 'CLOCK LANCET FREEZE!', subtitle: 'All swarms frozen for 8 seconds', color: '#38bdf8', ttl: 2.2 };
    } else if (p.kind === 'rosary') {
      this.rosaryFlashTimer = 0.5;
      this.audio?.playStageClear();
      for (const e of this.enemies) {
        if (e.template.kind !== 'boss') {
          this.damageEnemy(e, e.hp + 999, null, stats.luck, false);
        } else {
          this.damageEnemy(e, 260, null, stats.luck, false);
        }
      }
      this.banner = { title: 'HOLY ROSARY NOVA!', subtitle: 'Obliterated all non-boss threats in sight', color: '#fef08a', ttl: 2.4 };
    } else if (p.kind === 'chest') {
      this.openTreasureChest(p.chestTier ?? 1, stats);
    }
  }

  private openTreasureChest(tier: 1 | 3 | 5, stats: VsComputedStats): void {
    const rewards: VsChestReward[] = [];
    for (let i = 0; i < tier; i++) {
      // 1. Check Weapon Evolution eligibility (weapon at Lv8 + catalyst passive owned)
      const evolvable = this.weapons.find(
        (w) =>
          !w.evolved &&
          w.level >= VS_WEAPONS[w.id].maxLevel &&
          this.passives.some((p) => p.id === VS_WEAPONS[w.id].catalystPassive),
      );
      if (evolvable) {
        evolvable.evolved = true;
        const def = VS_WEAPONS[evolvable.id];
        spawnVsPulseWave(this.eventState, this.px, this.py, 380, def.evolvedColor, 0.95, `EVOLVED: ${def.evolvedName.toUpperCase()}!`);
        rewards.push({
          kind: 'evolution',
          title: def.evolvedName,
          subtitle: `EVOLVED FROM ${def.name.toUpperCase()}!`,
          color: def.evolvedColor,
          iconText: def.iconText,
        });
        continue;
      }

      // 2. Check upgradable weapons
      const upWep = this.weapons.filter((w) => w.level < VS_WEAPONS[w.id].maxLevel);
      if (upWep.length > 0 && (Math.random() < 0.72 || this.passives.every((p) => p.level >= VS_PASSIVES[p.id].maxLevel))) {
        const pick = upWep[Math.floor(Math.random() * upWep.length)];
        pick.level += 1;
        const def = VS_WEAPONS[pick.id];
        rewards.push({
          kind: 'weapon',
          title: `${def.name} Lv.${pick.level}`,
          subtitle: def.levelNotes[pick.level - 1] ?? 'Weapon Upgraded',
          color: def.color,
          iconText: def.iconText,
        });
        continue;
      }

      // 3. Check upgradable passives
      const upPas = this.passives.filter((p) => p.level < VS_PASSIVES[p.id].maxLevel);
      if (upPas.length > 0) {
        const pick = upPas[Math.floor(Math.random() * upPas.length)];
        pick.level += 1;
        const def = VS_PASSIVES[pick.id];
        rewards.push({
          kind: 'passive',
          title: `${def.name} Lv.${pick.level}`,
          subtitle: def.description,
          color: def.color,
          iconText: def.iconText,
        });
        continue;
      }

      // 4. Overflow Gold
      const goldBonus = Math.round((45 + Math.random() * 55) * stats.greed);
      this.goldEarned += goldBonus;
      rewards.push({
        kind: 'gold',
        title: `+${goldBonus} Gold Coins`,
        subtitle: 'Treasury overflow bonus',
        color: '#fbbf24',
        iconText: 'GOLD',
        goldAmount: goldBonus,
      });
    }

    const jackpot = computeChestJackpotPulse(tier);
    if (jackpot.bonusGold > 0) {
      const scaledGold = Math.round(jackpot.bonusGold * stats.greed);
      this.goldEarned += scaledGold;
      rewards.push({
        kind: 'gold',
        title: `JACKPOT +${scaledGold} Gold`,
        subtitle: tier === 5 ? 'Penta Jackpot Fever!' : 'Triple Chest Bonus!',
        color: tier === 5 ? '#f472b6' : '#fbbf24',
        iconText: 'JACK',
        goldAmount: scaledGold,
      });
    }
    if (jackpot.healPct > 0) {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * jackpot.healPct));
    }
    spawnVsPulseWave(
      this.eventState,
      this.px,
      this.py,
      jackpot.maxRadius,
      tier === 5 ? '#f472b6' : '#fbbf24',
      0.88,
      tier === 5 ? 'JACKPOT NOVA!' : tier === 3 ? 'ARCANA NOVA!' : undefined,
    );
    for (const e of this.enemies) {
      if (Math.hypot(e.x - this.px, e.y - this.py) <= jackpot.maxRadius) {
        this.damageEnemy(e, jackpot.damage * stats.might, null, stats.luck, tier >= 3);
      }
    }

    this.chestTier = tier;
    this.chestRewards = rewards;
    this.state = 'CHEST_OPENING';
    this.audio?.playJackpotFanfare(tier === 5 ? 'jackpot' : tier === 3 ? 'mega' : 'bonus');
    this.pushHud(true);
  }

  private updateVsEvents(dt: number, stats: VsComputedStats): void {
    const ev = stepVsEvents(this.eventState, {
      dt,
      elapsedSeconds: this.elapsedSeconds,
      px: this.px,
      py: this.py,
      hazardKind: this.stage.hazardKind,
      isSouthPark: this.stage.isSouthPark,
    });
    if (ev.banner) {
      this.banner = { ...ev.banner, ttl: 3.4 };
    }
    if (ev.magnetStormStarted) {
      this.audio?.playPickup('xp');
    }
    if (ev.shrineCompleted) {
      const sc = ev.shrineCompleted;
      const gold = Math.round(sc.bonusGold * stats.greed);
      this.goldEarned += gold;
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * sc.healPct));
      this.audio?.playStageClear();
      for (const e of this.enemies) {
        if (Math.hypot(e.x - sc.x, e.y - sc.y) <= 320) {
          this.damageEnemy(e, 140 * stats.might, null, stats.luck, true);
        }
      }
      for (let i = 0; i < sc.xpOrbs; i++) {
        const a = (i / sc.xpOrbs) * Math.PI * 2;
        this.pickups.push({
          uid: this.nextUid++,
          kind: 'gem_blue',
          x: sc.x + Math.cos(a) * 44,
          y: sc.y + Math.sin(a) * 44,
          value: 4,
          magnetized: true,
          pullStrength: 1.4,
          bobPhase: Math.random() * 6,
        });
      }
    }
    if (ev.hazardDamage > 0 && this.invulnTimer <= 0) {
      this.handlePlayerHit(Math.max(1, Math.round(ev.hazardDamage)), stats);
    }
  }

  private renderVsEvents(ctx: CanvasRenderingContext2D): void {
    const isSp = Boolean(this.stage.isSouthPark);
    // Capture-Circle Shrine
    if (this.eventState.shrine) {
      const sh = this.eventState.shrine;
      ctx.save();
      ctx.strokeStyle = sh.color;
      ctx.lineWidth = isSp ? 3 : 3.5;
      ctx.globalAlpha = 0.72;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (sh.progress > 0) {
        ctx.fillStyle = sh.color;
        ctx.globalAlpha = isSp ? 0.14 : 0.22;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.radius * sh.progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.radius + 5, -Math.PI / 2, -Math.PI / 2 + sh.progress * Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`SHRINE ${Math.round(sh.progress * 100)}%`, sh.x, sh.y - sh.radius - 10);
      ctx.restore();
    }

    // Moving Biome Hazards
    for (const h of this.eventState.hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.fillStyle = h.color;
      ctx.globalAlpha = isSp ? 0.72 : 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = isSp ? '#1e293b' : h.color;
      ctx.lineWidth = h.kind === 'saw' ? 3 : 2.5;
      if (h.kind === 'saw') {
        ctx.rotate(this.elapsedSeconds * 7);
        for (let t = 0; t < 8; t++) {
          const a = (t / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (h.radius - 8), Math.sin(a) * (h.radius - 8));
          ctx.lineTo(Math.cos(a) * (h.radius + 6), Math.sin(a) * (h.radius + 6));
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Radial Evolution / Jackpot / Shrine Pulse Waves
    for (const p of this.eventState.pulses) {
      const alpha = Math.max(0, p.life / Math.max(0.01, p.duration));
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = isSp ? 3 : 5 * alpha + 2;
      ctx.globalAlpha = alpha * (isSp ? 0.65 : 0.9);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      if (p.label) {
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = p.color;
        ctx.fillText(p.label, p.x, p.y - Math.min(86, p.radius * 0.4));
      }
      ctx.restore();
    }
  }

  private buildDraftOptions(): void {
    const candidates: VsDraftOption[] = [];

    // Owned weapon upgrades
    for (const w of this.weapons) {
      const def = VS_WEAPONS[w.id];
      if (w.level < def.maxLevel) {
        const nextLv = w.level + 1;
        const cat = VS_PASSIVES[def.catalystPassive];
        candidates.push({
          kind: 'weapon_up',
          weaponId: w.id,
          title: def.name,
          subtitle: `Weapon · Lv.${w.level} -> Lv.${nextLv}`,
          description: def.levelNotes[nextLv - 1] ?? def.description,
          badge: `LV ${nextLv}`,
          color: def.color,
          iconText: def.iconText,
          nextLevel: nextLv,
          catalystName: cat.name,
        });
      }
    }

    // Owned passive upgrades
    for (const p of this.passives) {
      const def = VS_PASSIVES[p.id];
      if (p.level < def.maxLevel) {
        const nextLv = p.level + 1;
        candidates.push({
          kind: 'passive_up',
          passiveId: p.id,
          title: def.name,
          subtitle: `Passive (${def.perkOrigin}) · Lv.${p.level} -> Lv.${nextLv}`,
          description: def.description,
          badge: `LV ${nextLv}`,
          color: def.color,
          iconText: def.iconText,
          nextLevel: nextLv,
        });
      }
    }

    // New weapons if slots open
    if (this.weapons.length < MAX_WEAPON_SLOTS) {
      for (const def of Object.values(VS_WEAPONS)) {
        if (this.weapons.some((w) => w.id === def.id)) continue;
        const cat = VS_PASSIVES[def.catalystPassive];
        candidates.push({
          kind: 'weapon_new',
          weaponId: def.id,
          title: def.name,
          subtitle: 'New Auto-Weapon',
          description: def.description,
          badge: 'NEW!',
          color: def.color,
          iconText: def.iconText,
          nextLevel: 1,
          catalystName: cat.name,
        });
      }
    }

    // New passives if slots open
    if (this.passives.length < MAX_PASSIVE_SLOTS) {
      for (const def of Object.values(VS_PASSIVES)) {
        if (this.passives.some((p) => p.id === def.id)) continue;
        candidates.push({
          kind: 'passive_new',
          passiveId: def.id,
          title: def.name,
          subtitle: `New Passive · ${def.perkOrigin}`,
          description: def.description,
          badge: 'NEW!',
          color: def.color,
          iconText: def.iconText,
          nextLevel: 1,
        });
      }
    }

    const shuffled = this.shuffleCopy(candidates);
    const chosenCount = this.computeStats().luck >= 1.25 && Math.random() < 0.5 ? 4 : 3;
    const picked = shuffled.slice(0, chosenCount);

    if (picked.length === 0) {
      picked.push(
        {
          kind: 'heal_chicken',
          title: 'Floor Roast Chicken',
          subtitle: 'Consumable',
          description: 'Immediately restores +30 HP to stay alive against the endgame swarm.',
          badge: '+30 HP',
          color: '#4ade80',
          iconText: 'HEAL',
        },
        {
          kind: 'gold_bag',
          title: 'Big Bag of Gold',
          subtitle: 'Meta Treasury',
          description: 'Adds +35 Gold Coins (scaled by Greed) toward permanent PowerUps & Characters.',
          badge: 'GOLD',
          color: '#fbbf24',
          iconText: 'GOLD',
        },
      );
    }

    this.draftOptions = picked;
  }

  private finishRun(victory: boolean): void {
    if (this.resultPersisted) return;
    this.resultPersisted = true;
    this.state = victory ? 'VICTORY' : 'GAME_OVER';
    this.audio?.setBossThemeOverride(null);

    const elapsedRounded = Math.floor(this.elapsedSeconds);
    const prevSave = loadVsSave();
    const isNewBestTime = elapsedRounded > prevSave.bestSurvivalSeconds;
    const isNewBestKills = this.kills > prevSave.bestKills;

    const nextSave: VsSaveState = {
      ...prevSave,
      gold: prevSave.gold + this.goldEarned,
      bestSurvivalSeconds: Math.max(prevSave.bestSurvivalSeconds, elapsedRounded),
      bestKills: Math.max(prevSave.bestKills, this.kills),
      totalRuns: prevSave.totalRuns + 1,
      totalKills: prevSave.totalKills + this.kills,
      victories: prevSave.victories + (victory ? 1 : 0),
    };
    saveVsSave(nextSave);
    this.saveState = nextSave;

    // Also record in STRIKEVECTOR local records & run summary
    const finalStats = this.computeStats();
    const vsSummaryPayload = {
      mode: 'vampire_survivors' as const,
      score: this.kills * 10 + elapsedRounded * 5 + this.goldEarned,
      waveOrStage: Math.max(1, Math.floor(elapsedRounded / 60) + 1),
      stageTitle: this.stage.name,
      kills: this.kills,
      maxCombo: this.bossesSlain,
      elapsedSeconds: elapsedRounded,
      victory,
      finalDamage: Math.round(finalStats.might * 100),
      finalMaxHp: this.maxHp,
      finalArmorPct: Math.min(80, finalStats.armor * 8),
      finalLevel: this.level,
    };
    commitRunRecords(vsSummaryPayload);
    recordLocalRun({
      ...vsSummaryPayload,
      isNewBestScore: isNewBestKills,
      isNewBestProgress: isNewBestTime,
    });

    const dur = Math.max(1, this.elapsedSeconds);
    const breakdown: VsWeaponSlotHud[] = this.weapons.map((w) => ({
      def: VS_WEAPONS[w.id],
      level: w.level,
      evolved: w.evolved,
      totalDamage: w.totalDamage,
      dps: Math.round(w.totalDamage / dur),
    }));

    this.summary = {
      victory,
      elapsedSeconds: elapsedRounded,
      kills: this.kills,
      goldEarned: this.goldEarned,
      finalLevel: this.level,
      bossesSlain: this.bossesSlain,
      isNewBestTime,
      isNewBestKills,
      weaponBreakdown: breakdown,
    };
    this.pushHud(true);
  }

  private getNearestEnemies(limit: number): EnemyEntity[] {
    if (this.enemies.length === 0) return [];
    return [...this.enemies]
      .sort(
        (a, b) =>
          (a.x - this.px) ** 2 + (a.y - this.py) ** 2 - ((b.x - this.px) ** 2 + (b.y - this.py) ** 2),
      )
      .slice(0, limit);
  }

  private getVisibleEnemies(): EnemyEntity[] {
    const { w, h } = this.getWorldViewSize();
    const hw = w / 2 + 20;
    const hh = h / 2 + 20;
    return this.enemies.filter((e) => Math.abs(e.x - this.px) <= hw && Math.abs(e.y - this.py) <= hh);
  }

  private getActiveBossHud(): VsHudSnapshot['activeBoss'] {
    const boss = this.enemies.find((e) => e.template.kind === 'boss');
    if (!boss) return null;
    return {
      name: boss.template.name,
      sourceLabel: boss.template.sourceLabel,
      hp: Math.max(0, boss.hp),
      maxHp: boss.maxHp,
      color: boss.template.color,
      glowColor: boss.template.glowColor,
    };
  }

  private pushHud(force: boolean): void {
    void force;
    const stats = this.computeStats();
    const dur = Math.max(1, this.elapsedSeconds);
    const weaponsHud: VsWeaponSlotHud[] = this.weapons.map((w) => ({
      def: VS_WEAPONS[w.id],
      level: w.level,
      evolved: w.evolved,
      totalDamage: w.totalDamage,
      dps: Math.round(w.totalDamage / dur),
    }));
    const passivesHud: VsPassiveSlotHud[] = this.passives.map((p) => ({
      def: VS_PASSIVES[p.id],
      level: p.level,
    }));

    const minimapRange = 1450;
    const xpGems: VsMinimapSnapshot['xpGems'] = [];
    const healthItems: VsMinimapSnapshot['healthItems'] = [];
    const powerUps: VsMinimapSnapshot['powerUps'] = [];

    for (const p of this.pickups) {
      if (Math.abs(p.x - this.px) > minimapRange || Math.abs(p.y - this.py) > minimapRange) continue;
      if (p.kind === 'gem_blue' || p.kind === 'gem_green' || p.kind === 'gem_red') {
        if (xpGems.length < 140) {
          xpGems.push({
            x: p.x,
            y: p.y,
            tier: p.kind === 'gem_red' ? 3 : p.kind === 'gem_green' ? 2 : 1,
          });
        }
      } else if (p.kind === 'chicken') {
        healthItems.push({ x: p.x, y: p.y });
      } else if (p.kind === 'magnet' || p.kind === 'freeze' || p.kind === 'rosary' || p.kind === 'chest') {
        powerUps.push({ x: p.x, y: p.y, kind: p.kind });
      } else if (p.kind === 'bag_gold') {
        powerUps.push({ x: p.x, y: p.y, kind: 'gold' });
      }
    }

    const minimapObstacles: VsMinimapSnapshot['obstacles'] = [];
    const minCx = Math.floor((this.px - 950) / WORLD_TILE);
    const maxCx = Math.ceil((this.px + 950) / WORLD_TILE);
    const minCy = Math.floor((this.py - 950) / WORLD_TILE);
    const maxCy = Math.ceil((this.py + 950) / WORLD_TILE);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const obs = this.getObstacleInCell(cx, cy);
        if (obs && Math.hypot(obs.x - this.px, obs.y - this.py) <= 980) {
          minimapObstacles.push({ x: obs.x, y: obs.y, shape: obs.shape });
        }
      }
    }

    const bossesMap = this.enemies
      .filter((e) => e.template.kind === 'boss')
      .map((e) => ({ name: e.template.name, x: e.x, y: e.y, color: e.template.glowColor }));

    const minimap: VsMinimapSnapshot = {
      px: this.px,
      py: this.py,
      range: minimapRange,
      isCorridor: Boolean(this.stage.isCorridor),
      xpGems,
      healthItems,
      powerUps,
      uniqueItems: this.stageRelics.map((r) => ({
        id: r.id,
        name: r.name,
        bonusLabel: r.bonusLabel,
        description: r.description,
        color: r.color,
        x: r.x,
        y: r.y,
        collected: r.collected,
      })),
      bosses: bossesMap,
      obstacles: minimapObstacles,
    };

    const tSpec = getTransformSpecByTier(this.transformTier);

    this.onHudUpdate({
      state: this.state,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      durationSeconds: this.durationSeconds,
      stage: this.stage,
      character: this.character,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      kills: this.kills,
      goldEarned: this.goldEarned,
      bossesSlain: this.bossesSlain,
      revivalsLeft: this.revivalsLeft,
      revivalsUsed: this.revivalsUsed,
      laurelShieldCharges: this.laurelCharges,
      weapons: weaponsHud,
      passives: passivesHud,
      stats,
      activeBoss: this.getActiveBossHud(),
      draftOptions: this.draftOptions,
      rerollsLeft: this.rerollsLeft,
      skipsLeft: this.skipsLeft,
      chestRewards: this.chestRewards,
      chestTier: this.chestTier,
      banner: this.banner
        ? { title: this.banner.title, subtitle: this.banner.subtitle, color: this.banner.color }
        : null,
      newlyUnlockedBosses: this.newlyUnlockedBosses,
      transformTier: this.transformTier,
      transformName: `Mode ${tSpec.roman} · ${tSpec.name}`,
      threatLevel: this.threatLevel,
      activeBossCount: this.enemies.filter((e) => e.template.kind === 'boss').length,
      enemyCount: this.enemies.length,
      activeEventBadge: getActiveVsEventBadge(this.eventState),
      minimap,
      summary: this.summary,
    });
  }

  private shiftHexHueCss(hex: string, cycle: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    const l = (max + min) / 2;
    const d = max - min;
    let s = 0;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        default:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    const nextHue = (((h + cycle) % 1) + 1) % 1;
    const sat = Math.round(Math.max(0.75, s) * 100);
    const lit = Math.round(Math.min(72, Math.max(54, l * 100)));
    return `hsl(${Math.round(nextHue * 360)}, ${sat}%, ${lit}%)`;
  }

  private evaluateTransformations(): void {
    const weaponLevelSum = this.weapons.reduce((acc, w) => acc + w.level, 0);
    const passiveLevelSum = this.passives.reduce((acc, p) => acc + p.level, 0);
    const evolvedCount = this.weapons.filter((w) => w.evolved).length;
    const relicsCollected = this.stageRelics.filter((r) => r.collected).length;

    const power = computeVsPlayerPowerScore({
      level: this.level,
      elapsedSeconds: this.elapsedSeconds,
      kills: this.kills,
      weaponLevelSum,
      passiveLevelSum,
      evolvedCount,
      relicsCollected,
      bossesSlain: this.bossesSlain,
    });
    const spec = resolveTransformTierFromPower(power);
    if (spec.tier > this.transformTier) {
      this.transformTier = spec.tier;
      this.transformBeamTimer = 1.1;
      this.invulnTimer = Math.max(this.invulnTimer, 0.9);
      this.screenShake = Math.max(this.screenShake, 7);
      this.audio?.playTransformationAwaken(spec.tier);
      this.strikes.push({
        kind: 'nova',
        x: this.px,
        y: this.py,
        radius: 135 + spec.tier * 8,
        color: this.character.accentColor,
        life: 0.45,
        maxLife: 0.45,
      });
      this.floatingTexts.push({
        x: this.px,
        y: this.py - 32,
        vy: -36,
        text: `MODE ${spec.roman}: ${spec.name.toUpperCase()}!`,
        color: spec.whiteTipHighlight ? '#f8fafc' : this.character.accentColor,
        life: 1.5,
        maxLife: 1.5,
        scale: 1.18,
      });
      this.banner = {
        title: `ASCENSION MODE ${spec.roman} · ${spec.name.toUpperCase()}`,
        subtitle: `${spec.subtitle} (+${(spec.tier - 1) * 3}% Might · +${(spec.tier - 1) * 2}% Area)`,
        color: spec.whiteTipHighlight ? '#f8fafc' : this.character.accentColor,
        ttl: 3.8,
      };
      this.pushHud(true);
    }
  }

  private cellHash(cx: number, cy: number, salt: number): number {
    let h =
      Math.imul(cx + 374761393, 668265263) ^
      Math.imul(cy + 1274126177, 2246822519) ^
      Math.imul(salt + 17, 3266489917);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  private getObstacleInCell(cx: number, cy: number): WorldObstacle | null {
    const gx = cx * WORLD_TILE;
    const gy = cy * WORLD_TILE;
    if (Math.abs(gx) < 160 && Math.abs(gy) < 160) return null;

    if (this.stage.id === 'mad_forest') {
      const h1 = this.cellHash(cx, cy, 1);
      const h2 = this.cellHash(cx, cy, 2);
      const onRoad = Math.abs(cy - Math.sin(cx * 0.35) * 2.2) < 1.15;

      if (h1 % 17 === 0 && !onRoad) {
        return {
          cx,
          cy,
          shape: 'rock',
          kind: 'circle',
          x: gx + 42,
          y: gy + 44,
          radius: 17,
          halfW: 17,
          halfH: 13,
          scale: 1,
          variant: h2 % 2,
          drawX: gx + 42,
          drawY: gy + 44,
        };
      }
      if (h1 % 13 === 0 && !onRoad) {
        return {
          cx,
          cy,
          shape: 'fence',
          kind: 'rect',
          x: gx + 42,
          y: gy + 37,
          radius: 26,
          halfW: 32,
          halfH: 10,
          scale: 1,
          variant: 0,
          drawX: gx,
          drawY: gy,
        };
      }
      if (!onRoad && h1 % 7 === 0) {
        const tx = gx + 24 + (h2 % 36);
        const ty = gy + 28 + ((h2 >> 6) % 30);
        const scale = 0.85 + ((h1 >> 4) % 40) / 100;
        return {
          cx,
          cy,
          shape: h2 % 2 === 0 ? 'tree' : 'pine',
          kind: 'circle',
          x: tx,
          y: ty + 6 * scale,
          radius: 13 * scale,
          halfW: 13 * scale,
          halfH: 13 * scale,
          scale,
          variant: h2 % 3,
          drawX: tx,
          drawY: ty,
        };
      }
      return null;
    }

    if (this.stage.id === 'inlaid_library') {
      if (Math.abs(cy) === 2 && ((cx % 7) + 7) % 7 === 3) {
        return {
          cx,
          cy,
          shape: 'fence',
          kind: 'rect',
          x: gx + 42,
          y: gy + 42,
          radius: 26,
          halfW: 30,
          halfH: 14,
          scale: 1,
          variant: 1,
          drawX: gx + 42,
          drawY: gy + 42,
        };
      }
      return null;
    }

    const hash = this.cellHash(cx, cy, 4);
    if (this.stage.id === 'night_city' && hash % 15 === 0) {
      return {
        cx,
        cy,
        shape: 'kiosk',
        kind: 'rect',
        x: gx + 42,
        y: gy + 42,
        radius: 22,
        halfW: 20,
        halfH: 18,
        scale: 1,
        variant: hash % 3,
        drawX: gx + 42,
        drawY: gy + 42,
      };
    }
    if (this.stage.id === 'abyss_kiln' && hash % 15 === 0) {
      return {
        cx,
        cy,
        shape: 'pillar',
        kind: 'circle',
        x: gx + 42,
        y: gy + 44,
        radius: 16,
        halfW: 16,
        halfH: 16,
        scale: 1,
        variant: hash % 2,
        drawX: gx + 42,
        drawY: gy + 42,
      };
    }
    if (this.stage.id === 'boss_pantheon' && hash % 12 === 0) {
      return {
        cx,
        cy,
        shape: 'pillar',
        kind: 'circle',
        x: gx + 42,
        y: gy + 44,
        radius: 16,
        halfW: 16,
        halfH: 16,
        scale: 1.05,
        variant: 1,
        drawX: gx + 42,
        drawY: gy + 42,
      };
    }
    if (this.stage.id === 'neon_foundry' && hash % 16 === 0) {
      return {
        cx,
        cy,
        shape: 'pillar',
        kind: 'circle',
        x: gx + 42,
        y: gy + 44,
        radius: 15,
        halfW: 15,
        halfH: 15,
        scale: 1,
        variant: hash % 2,
        drawX: gx + 42,
        drawY: gy + 42,
      };
    }
    if (this.stage.id === 'south_park_basin' && hash % 10 === 0) {
      const scale = 0.88 + ((hash >> 3) % 28) / 100;
      return {
        cx,
        cy,
        shape: 'pine',
        kind: 'circle',
        x: gx + 42,
        y: gy + 48,
        radius: 12 * scale,
        halfW: 12 * scale,
        halfH: 12 * scale,
        scale,
        variant: 0,
        drawX: gx + 42,
        drawY: gy + 36,
      };
    }
    if (this.stage.id === 'clockwork_spire' && hash % 14 === 0) {
      return {
        cx,
        cy,
        shape: 'pillar',
        kind: 'circle',
        x: gx + 42,
        y: gy + 44,
        radius: 16,
        halfW: 16,
        halfH: 16,
        scale: 1.05,
        variant: hash % 2,
        drawX: gx + 42,
        drawY: gy + 42,
      };
    }
    return null;
  }

  private resolveWorldCollision(x: number, y: number, r: number): { x: number; y: number } {
    let rx = x;
    let ry = y;
    const baseCx = Math.floor(rx / WORLD_TILE);
    const baseCy = Math.floor(ry / WORLD_TILE);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const obs = this.getObstacleInCell(baseCx + dx, baseCy + dy);
        if (!obs) continue;

        if (obs.kind === 'circle') {
          const ox = rx - obs.x;
          const oy = ry - obs.y;
          const dist = Math.hypot(ox, oy);
          const minDist = r + obs.radius;
          if (dist < minDist) {
            if (dist > 0.001) {
              const push = minDist - dist;
              rx += (ox / dist) * push;
              ry += (oy / dist) * push;
            } else {
              rx += minDist;
            }
          }
        } else {
          const closestX = Math.max(obs.x - obs.halfW, Math.min(rx, obs.x + obs.halfW));
          const closestY = Math.max(obs.y - obs.halfH, Math.min(ry, obs.y + obs.halfH));
          const ox = rx - closestX;
          const oy = ry - closestY;
          const distSq = ox * ox + oy * oy;
          if (distSq < r * r) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.001) {
              const push = r - dist;
              rx += (ox / dist) * push;
              ry += (oy / dist) * push;
            } else {
              // Inside rectangle center: push out along nearest edge
              const penX = obs.halfW + r - Math.abs(rx - obs.x);
              const penY = obs.halfH + r - Math.abs(ry - obs.y);
              if (penX < penY) {
                rx += rx >= obs.x ? penX : -penX;
              } else {
                ry += ry >= obs.y ? penY : -penY;
              }
            }
          }
        }
      }
    }
    return { x: rx, y: ry };
  }

  private initStageRelics(): void {
    const pushClear = (rawX: number, rawY: number): { x: number; y: number } => {
      const clampedY = this.stage.isCorridor ? Math.max(-160, Math.min(160, rawY)) : rawY;
      return this.resolveWorldCollision(rawX, clampedY, 34);
    };

    const specsByStage: Record<
      VsStageDef['id'],
      Array<{
        id: string;
        name: string;
        bonusLabel: string;
        description: string;
        color: string;
        x: number;
        y: number;
        applyEffect: () => void;
      }>
    > = {
      mad_forest: [
        {
          id: 'mf_crown',
          name: 'Ancient Forest Crown',
          bonusLabel: '+25% Might · +25% Area',
          description: 'Majorly increases all weapon damage and attack size.',
          color: '#4ade80',
          x: 680,
          y: -520,
          applyEffect: () => {
            this.relicMightBonus += 0.25;
            this.relicAreaBonus += 0.25;
          },
        },
        {
          id: 'mf_clover',
          name: 'Silversong Clover',
          bonusLabel: '+35% Luck · +35% XP Growth',
          description: 'Supercharges crit odds, chest rolls, and leveling speed.',
          color: '#fde047',
          x: -740,
          y: -460,
          applyEffect: () => {
            this.relicLuckBonus += 0.35;
            this.relicGrowthBonus += 0.35;
          },
        },
        {
          id: 'mf_heart',
          name: 'Elderwood Heart',
          bonusLabel: '+50 Max HP · Full Heal · +1.5/s Regen',
          description: 'Expands max vitality, restores full HP, and boosts regen.',
          color: '#fb7185',
          x: -640,
          y: 660,
          applyEffect: () => {
            this.relicMaxHpBonus += 50;
            this.relicRegenBonus += 1.5;
            const st = this.computeStats();
            this.maxHp = st.maxHp;
            this.hp = this.maxHp;
          },
        },
        {
          id: 'mf_boots',
          name: 'Galewing Boots',
          bonusLabel: '+25% Move Speed · -15% Cooldown',
          description: 'Rapidly weaves past hordes and accelerates weapon cadence.',
          color: '#38bdf8',
          x: 820,
          y: 620,
          applyEffect: () => {
            this.relicMoveSpeedBonus += 0.25;
            this.relicCooldownBonus += 0.15;
          },
        },
      ],
      inlaid_library: [
        {
          id: 'il_grimoire',
          name: 'Forbidden Empty Grimoire',
          bonusLabel: '-20% Cooldown · +1 Amount',
          description: 'Triggers extra projectiles at dramatically faster intervals.',
          color: '#38bdf8',
          x: 860,
          y: -100,
          applyEffect: () => {
            this.relicCooldownBonus += 0.2;
            this.relicAmountBonus += 1;
          },
        },
        {
          id: 'il_echo',
          name: 'Twin-Echo Tome',
          bonusLabel: '+1 Projectiles · +30% Duration',
          description: 'Doubles wave persistence and fires +1 extra projectile everywhere.',
          color: '#c084fc',
          x: -880,
          y: 90,
          applyEffect: () => {
            this.relicAmountBonus += 1;
            this.relicDurationBonus += 0.3;
          },
        },
        {
          id: 'il_magnet',
          name: 'Astral Magnet Seal',
          bonusLabel: '+90% Magnet · Instant Vacuum',
          description: 'Massively widens pickup aura and pulls all XP on the floor.',
          color: '#2dd4bf',
          x: 1450,
          y: 80,
          applyEffect: () => {
            this.relicMagnetBonus += 0.9;
            for (const p of this.pickups) {
              if (p.kind !== 'chest') p.magnetized = true;
            }
          },
        },
        {
          id: 'il_chalice',
          name: "Scholar's Crimson Chalice",
          bonusLabel: '+30% Might · +35% XP Growth',
          description: 'Turns library ink into ferocious weapon power and XP gain.',
          color: '#f43f5e',
          x: -1450,
          y: -85,
          applyEffect: () => {
            this.relicMightBonus += 0.3;
            this.relicGrowthBonus += 0.35;
          },
        },
      ],
      night_city: [
        {
          id: 'nc_sandy',
          name: 'Militech Sandevistan Core',
          bonusLabel: '-22% Cooldown · +30% Speed',
          description: 'Hyper-accelerates movement and auto-weapon firing rate.',
          color: '#facc15',
          x: 780,
          y: -580,
          applyEffect: () => {
            this.relicCooldownBonus += 0.22;
            this.relicMoveSpeedBonus += 0.3;
          },
        },
        {
          id: 'nc_arms',
          name: 'Gorilla Cyber-Arm Mod',
          bonusLabel: '+40% Might · +2 Armor',
          description: 'Heavy chrome reinforcement for lethal damage & plating.',
          color: '#ef4444',
          x: -760,
          y: -520,
          applyEffect: () => {
            this.relicMightBonus += 0.4;
            this.relicArmorBonus += 2;
          },
        },
        {
          id: 'nc_optics',
          name: 'Kiroshi Crit Optics',
          bonusLabel: '+45% Luck · +30% Proj Speed',
          description: 'Locks weakspots for constant critical hits & fast bolts.',
          color: '#22d3ee',
          x: -700,
          y: 720,
          applyEffect: () => {
            this.relicLuckBonus += 0.45;
            this.relicProjSpeedBonus += 0.3;
          },
        },
        {
          id: 'nc_vault',
          name: 'Arasaka Gold Vault Key',
          bonusLabel: '+250 Gold · +45% Greed',
          description: 'Unlocks immediate corporate cred and boosts all gold drops.',
          color: '#fbbf24',
          x: 880,
          y: 660,
          applyEffect: () => {
            this.goldEarned += 250;
            this.relicGreedBonus += 0.45;
          },
        },
      ],
      abyss_kiln: [
        {
          id: 'ak_ember',
          name: 'First Flame Ember',
          bonusLabel: '+40% Might · +25% Area · +40 HP',
          description: 'Kindles massive weapon damage, blast area, and vitality.',
          color: '#f97316',
          x: 740,
          y: -600,
          applyEffect: () => {
            this.relicMightBonus += 0.4;
            this.relicAreaBonus += 0.25;
            this.relicMaxHpBonus += 40;
            const st = this.computeStats();
            this.maxHp = st.maxHp;
            this.hp = Math.min(this.maxHp, this.hp + 40);
          },
        },
        {
          id: 'ak_havel',
          name: "Havel's Abyssal Ring",
          bonusLabel: '+4 Armor · +60 Max HP',
          description: 'Rock-solid defense shrugs off swarming Abyss slimes.',
          color: '#94a3b8',
          x: -780,
          y: -540,
          applyEffect: () => {
            this.relicArmorBonus += 4;
            this.relicMaxHpBonus += 60;
            const st = this.computeStats();
            this.maxHp = st.maxHp;
            this.hp = Math.min(this.maxHp, this.hp + 60);
          },
        },
        {
          id: 'ak_estus',
          name: "Sunbro's Estus Flask",
          bonusLabel: 'Full Heal · +2/s Regen · +1 Revival',
          description: 'Jolly golden warmth grants a spare life and strong regeneration.',
          color: '#fde047',
          x: -690,
          y: 720,
          applyEffect: () => {
            this.relicRegenBonus += 2;
            this.revivalsLeft += 1;
            this.hp = this.maxHp;
          },
        },
        {
          id: 'ak_soul',
          name: 'Lord Soul Fragment',
          bonusLabel: '+25% Might · +1 Amount',
          description: 'Fires +1 extra projectile across your full arsenal.',
          color: '#ef4444',
          x: 840,
          y: 680,
          applyEffect: () => {
            this.relicMightBonus += 0.25;
            this.relicAmountBonus += 1;
          },
        },
      ],
      boss_pantheon: [
        {
          id: 'bp_emerald',
          name: 'Chaos Emerald Heart',
          bonusLabel: '+35% Speed · -18% Cooldown',
          description: 'Super-charged velocity and rapid weapon trigger loops.',
          color: '#4ade80',
          x: 720,
          y: -620,
          applyEffect: () => {
            this.relicMoveSpeedBonus += 0.35;
            this.relicCooldownBonus += 0.18;
          },
        },
        {
          id: 'bp_ui',
          name: 'Ultra Instinct Sigil',
          bonusLabel: '+45% Might · +35% Area',
          description: 'Unleashes transcendent divine damage and blast radius.',
          color: '#e2e8f0',
          x: -760,
          y: -600,
          applyEffect: () => {
            this.relicMightBonus += 0.45;
            this.relicAreaBonus += 0.35;
          },
        },
        {
          id: 'bp_jolly',
          name: 'Straw Hat Jolly Roger',
          bonusLabel: '+1 Revival · +50 HP · +40% Greed',
          description: 'Grants an extra life, durability, and pirate treasure bonus.',
          color: '#fbbf24',
          x: -720,
          y: 680,
          applyEffect: () => {
            this.revivalsLeft += 1;
            this.relicMaxHpBonus += 50;
            this.relicGreedBonus += 0.4;
            const st = this.computeStats();
            this.maxHp = st.maxHp;
            this.hp = Math.min(this.maxHp, this.hp + 50);
          },
        },
        {
          id: 'bp_matrix',
          name: 'Omega Matrix Core',
          bonusLabel: '+2 Projectiles · +35% Speed',
          description: 'Bends the arena code to fire +2 bonus projectiles everywhere.',
          color: '#22d3ee',
          x: 820,
          y: 700,
          applyEffect: () => {
            this.relicAmountBonus += 2;
            this.relicProjSpeedBonus += 0.35;
          },
        },
      ],
      neon_foundry: [
        {
          id: 'nf_capacitor',
          name: 'Foundry Arc Capacitor',
          bonusLabel: '-18% Cooldown · +25% Might',
          description: 'Overclocks weapons with high-voltage industrial output.',
          color: '#38bdf8',
          x: 740,
          y: -520,
          applyEffect: () => {
            this.relicCooldownBonus += 0.18;
            this.relicMightBonus += 0.25;
          },
        },
        {
          id: 'nf_slag_plate',
          name: 'Molten Slag Plating',
          bonusLabel: '+3 Armor · +45 Max HP',
          description: 'Reinforces chassis against sweeping foundry lasers.',
          color: '#fb923c',
          x: -740,
          y: -480,
          applyEffect: () => {
            this.relicArmorBonus += 3;
            this.relicMaxHpBonus += 45;
            const st = this.computeStats();
            this.maxHp = st.maxHp;
            this.hp = Math.min(this.maxHp, this.hp + 45);
          },
        },
        {
          id: 'nf_prism',
          name: 'Laser Prism Array',
          bonusLabel: '+1 Projectiles · +20% Area',
          description: 'Splits every shot into wider industrial volley patterns.',
          color: '#f43f5e',
          x: 760,
          y: 620,
          applyEffect: () => {
            this.relicAmountBonus += 1;
            this.relicAreaBonus += 0.2;
          },
        },
      ],
      south_park_basin: [
        {
          id: 'sp_parka',
          name: 'Orange Thermal Parka',
          bonusLabel: '+45 Max HP · +1 Revival',
          description: 'Thick matte winter lining keeps you standing after a hit.',
          color: '#ea580c',
          x: 680,
          y: -480,
          applyEffect: () => {
            this.relicMaxHpBonus += 45;
            this.revivalsLeft += 1;
            const st = this.computeStats();
            this.maxHp = st.maxHp;
            this.hp = Math.min(this.maxHp, this.hp + 45);
          },
        },
        {
          id: 'sp_beanie',
          name: 'Blue Pom-Pom Beanie',
          bonusLabel: '+25% Move Speed · +30% Luck',
          description: 'Paper-cut winter gear built for dodging rolling snowdrifts.',
          color: '#2563eb',
          x: -690,
          y: -460,
          applyEffect: () => {
            this.relicMoveSpeedBonus += 0.25;
            this.relicLuckBonus += 0.3;
          },
        },
        {
          id: 'sp_snack',
          name: 'Cafeteria Snack Tray',
          bonusLabel: 'Full Heal · +2/s Regen',
          description: 'Warm lunch tray restores vitality across the snowy basin.',
          color: '#cbd5e1',
          x: 620,
          y: 620,
          applyEffect: () => {
            this.relicRegenBonus += 2;
            this.hp = this.maxHp;
          },
        },
      ],
      clockwork_spire: [
        {
          id: 'cs_pendulum',
          name: 'Grand Pendulum Spring',
          bonusLabel: '-20% Cooldown · +30% Duration',
          description: 'Synchronizes every strike with relentless tower precision.',
          color: '#fbbf24',
          x: 780,
          y: -560,
          applyEffect: () => {
            this.relicCooldownBonus += 0.2;
            this.relicDurationBonus += 0.3;
          },
        },
        {
          id: 'cs_gear_heart',
          name: 'Brass Chronometer Heart',
          bonusLabel: '+1 Amount · +30% Projectile Speed',
          description: 'Accelerated brass gears drive faster, denser volleys.',
          color: '#eab308',
          x: -780,
          y: -520,
          applyEffect: () => {
            this.relicAmountBonus += 1;
            this.relicProjSpeedBonus += 0.3;
          },
        },
        {
          id: 'cs_mainspring',
          name: 'Sovereign Mainspring',
          bonusLabel: '+30% Might · +35% Greed',
          description: 'Winds maximum power and bonus coin payouts from every raid.',
          color: '#94a3b8',
          x: 800,
          y: 640,
          applyEffect: () => {
            this.relicMightBonus += 0.3;
            this.relicGreedBonus += 0.35;
          },
        },
      ],
    };

    const list = specsByStage[this.stage.id] ?? specsByStage.mad_forest;
    this.stageRelics = list.map((item) => {
      const pos = pushClear(item.x, item.y);
      return {
        ...item,
        x: pos.x,
        y: pos.y,
        collected: false,
        bobPhase: Math.random() * 6.28,
      };
    });
  }

  private updateStageRelics(dt: number): void {
    for (const relic of this.stageRelics) {
      if (relic.collected) continue;
      relic.bobPhase += dt * 3.5;
      if (Math.hypot(this.px - relic.x, this.py - relic.y) <= 32) {
        relic.collected = true;
        relic.applyEffect();
        const nextStats = this.computeStats();
        this.maxHp = nextStats.maxHp;
        this.hp = Math.min(this.maxHp, this.hp);
        this.audio?.playJackpotFanfare('mega');
        this.strikes.push({
          kind: 'nova',
          x: relic.x,
          y: relic.y,
          radius: 210,
          color: relic.color,
          life: 0.55,
          maxLife: 0.55,
        });
        this.banner = {
          title: `RELIC FOUND · ${relic.name.toUpperCase()}!`,
          subtitle: `${relic.bonusLabel} — ${relic.description}`,
          color: relic.color,
          ttl: 4.5,
        };
        this.floatingTexts.push({
          x: relic.x,
          y: relic.y - 24,
          vy: -34,
          text: relic.bonusLabel,
          color: relic.color,
          life: 1.4,
          maxLife: 1.4,
          scale: 1.25,
        });
        this.pushHud(true);
      }
    }
  }

  private renderStageFloorAndProps(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
  ): Array<{ kind: 'tree' | 'pine' | 'pillar' | 'kiosk'; x: number; y: number; scale: number; variant: number }> {
    const tile = WORLD_TILE;
    const lighting = getStageLightingProfile(this.stage.id);
    const startX = Math.floor((this.px - w / 2 - 140) / tile) * tile;
    const endX = this.px + w / 2 + 140;
    const startY = Math.floor((this.py - h / 2 - 140) / tile) * tile;
    const endY = this.py + h / 2 + 140;

    const canopies: Array<{ kind: 'tree' | 'pine' | 'pillar' | 'kiosk'; x: number; y: number; scale: number; variant: number }> = [];

    if (this.stage.id === 'mad_forest') {
      ctx.fillStyle = '#15291a';
      ctx.fillRect(startX, startY, endX - startX + tile, endY - startY + tile);

      // Pass 1: Ground tiles, worn cobblestone paths, grass blades & wildflower specks
      for (let gx = startX; gx <= endX; gx += tile) {
        for (let gy = startY; gy <= endY; gy += tile) {
          const cx = Math.round(gx / tile);
          const cy = Math.round(gy / tile);
          const h1 = this.cellHash(cx, cy, 1);
          const h2 = this.cellHash(cx, cy, 2);

          ctx.fillStyle = h1 % 3 === 0 ? '#1b3820' : h1 % 3 === 1 ? '#142b18' : '#204025';
          ctx.fillRect(gx, gy, tile, tile);

          const pathCurve = Math.sin(cx * 0.35) * 2.2;
          if (Math.abs(cy - pathCurve) < 0.72) {
            ctx.fillStyle = '#3f4c41';
            ctx.fillRect(gx + 2, gy + 7, tile - 4, tile - 14);
            ctx.fillStyle = '#566458';
            ctx.fillRect(gx + 8 + (h1 % 16), gy + 13, 24, 17);
            ctx.fillRect(gx + 40, gy + 36 + (h2 % 14), 25, 19);
            // Subtle worn pebble edges
            ctx.fillStyle = '#2d392f';
            ctx.fillRect(gx + 6, gy + 5, tile - 12, 3);
            ctx.fillRect(gx + 6, gy + tile - 8, tile - 12, 3);
          }

          // Grass blades
          ctx.strokeStyle = h1 % 2 === 0 ? '#2b6135' : '#35743f';
          ctx.lineWidth = 1.8;
          for (let b = 0; b < 3; b++) {
            const bx = gx + 10 + ((h1 >> (b * 5)) % 60);
            const by = gy + 12 + ((h2 >> (b * 5)) % 60);
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx - 3, by - 7);
            ctx.moveTo(bx + 2, by);
            ctx.lineTo(bx + 3, by - 8);
            ctx.moveTo(bx + 4, by);
            ctx.lineTo(bx + 7, by - 6);
            ctx.stroke();
          }

          if (h2 % 5 === 0) {
            const fx = gx + 16 + (h1 % 48);
            const fy = gy + 16 + (h2 % 48);
            ctx.fillStyle = h1 % 2 === 0 ? '#fde047' : '#e2e8f0';
            ctx.beginPath();
            ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
            ctx.arc(fx + 6, fy - 3, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Pass 2: Soft directional shadows + non-blocking bushes + solid rocks/fences/trunks
      for (let gx = startX; gx <= endX; gx += tile) {
        for (let gy = startY; gy <= endY; gy += tile) {
          const cx = Math.round(gx / tile);
          const cy = Math.round(gy / tile);
          const h1 = this.cellHash(cx, cy, 1);
          const h2 = this.cellHash(cx, cy, 2);
          const pathCurve = Math.sin(cx * 0.35) * 2.2;
          const onRoad = Math.abs(cy - pathCurve) < 1.05;
          const obs = this.getObstacleInCell(cx, cy);

          // Decorative non-blocking woodland bushes / berry clusters (never snag movement)
          if (!obs && !onRoad && (h1 % 9 === 2 || h2 % 11 === 4)) {
            const bushX = gx + 20 + (h2 % 42);
            const bushY = gy + 24 + ((h1 >> 3) % 36);
            const bushScale = 0.78 + ((h2 >> 5) % 36) / 100;
            drawForestBush(
              ctx,
              bushX,
              bushY,
              bushScale,
              (h1 + h2) % 3,
              lighting,
              this.elapsedSeconds,
              this.reducedFlashing,
            );
          }

          if (obs) {
            if (obs.shape === 'rock') {
              drawForestRockCluster(ctx, obs.x, obs.y, obs.scale, obs.variant, lighting);
            } else if (obs.shape === 'fence') {
              drawForestFence(ctx, obs.drawX, obs.drawY, obs.variant, lighting);
            } else if (obs.shape === 'tree' || obs.shape === 'pine') {
              drawForestTrunk(ctx, obs.drawX, obs.drawY, obs.scale, lighting);
              canopies.push({
                kind: obs.shape,
                x: obs.drawX,
                y: obs.drawY - 26 * obs.scale,
                scale: obs.scale,
                variant: obs.variant,
              });
            }
          }
        }
      }
      return canopies;
    }

    if (this.stage.id === 'inlaid_library') {
      ctx.fillStyle = '#241820';
      ctx.fillRect(startX, -245, endX - startX + tile, 490);
      ctx.strokeStyle = '#3a2632';
      ctx.lineWidth = 1;
      for (let gx = startX; gx <= endX; gx += tile) {
        const cx = Math.round(gx / tile);
        ctx.beginPath();
        ctx.moveTo(gx, -245);
        ctx.lineTo(gx, 245);
        ctx.stroke();
        if (cx % 2 === 0) {
          drawSoftRectShadow(ctx, gx + 6, -242, tile - 12, 34, lighting, 18, 0.85);
          ctx.fillStyle = '#3d251e';
          ctx.fillRect(gx + 6, -242, tile - 12, 34);
          ctx.fillRect(gx + 6, 208, tile - 12, 34);
          const spineColors = ['#dc2626', '#2563eb', '#d97706', '#16a34a', '#9333ea'];
          for (let k = 0; k < 7; k++) {
            ctx.fillStyle = spineColors[(Math.abs(cx) + k) % spineColors.length];
            ctx.fillRect(gx + 10 + k * 9, -236, 7, 22);
            ctx.fillRect(gx + 10 + k * 9, 214, 7, 22);
          }
        }
      }
      ctx.fillStyle = '#5c1424';
      ctx.fillRect(startX, -64, endX - startX + tile, 128);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.strokeRect(startX, -62, endX - startX + tile, 124);

      for (let gx = startX; gx <= endX; gx += tile) {
        const cx = Math.round(gx / tile);
        for (const cy of [-2, 2]) {
          const obs = this.getObstacleInCell(cx, cy);
          if (obs) {
            drawSoftRectShadow(
              ctx,
              obs.x - obs.halfW,
              obs.y - obs.halfH,
              obs.halfW * 2,
              obs.halfH * 2,
              lighting,
              15,
              0.92,
            );
            ctx.fillStyle = '#5b3421';
            ctx.fillRect(obs.x - obs.halfW, obs.y - obs.halfH, obs.halfW * 2, obs.halfH * 2);
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 2;
            ctx.strokeRect(obs.x - obs.halfW, obs.y - obs.halfH, obs.halfW * 2, obs.halfH * 2);
          }
        }
      }

      ctx.fillStyle = '#100912';
      ctx.fillRect(startX - 200, startY - 400, endX - startX + 400, Math.max(0, -245 - (startY - 400)));
      ctx.fillRect(startX - 200, 245, endX - startX + 400, 900);
      return canopies;
    }

    ctx.strokeStyle = this.stage.gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += tile) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += tile) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    for (let gx = startX; gx <= endX; gx += tile) {
      for (let gy = startY; gy <= endY; gy += tile) {
        const cx = Math.round(gx / tile);
        const cy = Math.round(gy / tile);
        const hash = this.cellHash(cx, cy, 4);
        if (this.stage.id === 'night_city') {
          if (cy % 4 === 0) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
            ctx.fillRect(gx + 14, gy + 38, 42, 5);
          }
          if (hash % 6 === 0) {
            ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
            ctx.fillRect(gx + 26, gy + 14, 4, 34);
          }
        } else if (this.stage.id === 'abyss_kiln') {
          if (hash % 5 === 0) {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gx + 12, gy + 20);
            ctx.lineTo(gx + 36, gy + 48);
            ctx.lineTo(gx + 60, gy + 34);
            ctx.stroke();
          }
        } else if (this.stage.id === 'boss_pantheon') {
          if ((cx + cy) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
            ctx.fillRect(gx + 2, gy + 2, tile - 4, tile - 4);
          }
        } else if (this.stage.id === 'south_park_basin' && hash % 8 === 3) {
          // Non-blocking matte construction-paper snowbank
          drawSoftDirectionalShadow(ctx, gx + 42, gy + 46, 22, 9, lighting, 8, 0.72);
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.ellipse(gx + 42, gy + 42, 20, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f1f5f9';
          ctx.beginPath();
          ctx.ellipse(gx + 38, gy + 39, 13, 5, -0.1, 0, Math.PI * 2);
          ctx.fill();
        }

        const obs = this.getObstacleInCell(cx, cy);
        if (obs && (obs.shape === 'pillar' || obs.shape === 'kiosk' || obs.shape === 'pine')) {
          if (obs.shape === 'kiosk') {
            drawSoftRectShadow(ctx, obs.x - obs.halfW, obs.y - obs.halfH, obs.halfW * 2, obs.halfH * 2, lighting, 20, 0.95);
          } else {
            drawSoftDirectionalShadow(ctx, obs.x, obs.y + 8, obs.halfW * 1.15, obs.halfH * 0.58, lighting, 24, 0.95);
          }
          canopies.push({
            kind: obs.shape,
            x: obs.drawX,
            y: obs.drawY,
            scale: obs.scale,
            variant: obs.variant,
          });
        }
      }
    }
    return canopies;
  }

  private renderStageCanopies(
    ctx: CanvasRenderingContext2D,
    canopies: Array<{ kind: 'tree' | 'pine' | 'pillar' | 'kiosk'; x: number; y: number; scale: number; variant: number }>,
  ): void {
    for (const c of canopies) {
      const distPlayer = Math.hypot(c.x - this.px, c.y - this.py);
      const alpha = distPlayer < 72 ? 0.48 : 0.94;
      if (this.stage.id === 'mad_forest' && (c.kind === 'tree' || c.kind === 'pine')) {
        drawForestCanopy(
          ctx,
          c.kind,
          c.x,
          c.y,
          c.scale,
          c.variant,
          this.elapsedSeconds,
          this.reducedFlashing,
          alpha,
        );
      } else {
        drawStagePillarOrKiosk(
          ctx,
          this.stage.id,
          c.kind,
          c.x,
          c.y,
          c.scale,
          c.variant,
          this.elapsedSeconds,
          this.reducedFlashing,
          alpha,
        );
      }
    }

    if (this.stage.id === 'mad_forest') {
      const t = this.elapsedSeconds;
      const lit = this.reducedFlashing ? 0.35 : 0.65;
      for (let i = 0; i < 18; i++) {
        const fx = this.px + Math.sin(t * 0.65 + i * 1.9) * 440 + Math.cos(i * 4.3) * 200;
        const fy = this.py + Math.cos(t * 0.72 + i * 2.3) * 280 + Math.sin(i * 3.1) * 140;
        ctx.fillStyle = `rgba(217, 249, 157, ${lit})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const { w, h } = this.getViewSize();
    const { w: worldW, h: worldH } = this.getWorldViewSize();
    const shakeX = !this.reducedFlashing && this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = !this.reducedFlashing && this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;

    const useWebGL = this.isWebGLHordeActive();
    const bgCtx = useWebGL && this.floorCtx ? this.floorCtx : ctx;

    // 1. Floor background & lush procedural stage scenery (zoomed 1.25x for crisp visibility)
    bgCtx.fillStyle = this.stage.floorColor;
    bgCtx.fillRect(0, 0, w, h);

    bgCtx.save();
    bgCtx.translate(w / 2 + shakeX, h / 2 + shakeY);
    bgCtx.scale(WORLD_ZOOM, WORLD_ZOOM);
    bgCtx.translate(-this.px, -this.py);

    const canopies = this.renderStageFloorAndProps(bgCtx, worldW, worldH);

    // 2. Garlic / Aura rings
    for (const s of this.strikes) {
      if (s.kind === 'garlic') {
        const alpha = (s.life / s.maxLife) * 0.28;
        bgCtx.strokeStyle = s.color;
        bgCtx.lineWidth = 2.5;
        bgCtx.globalAlpha = alpha + 0.14;
        bgCtx.beginPath();
        bgCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        bgCtx.stroke();
        bgCtx.fillStyle = s.color;
        bgCtx.globalAlpha = alpha * 0.32;
        bgCtx.fill();
        bgCtx.globalAlpha = 1;
      }
    }

    // 3. Destructible Braziers (with unified SE soft shadow)
    const lighting = getStageLightingProfile(this.stage.id);
    for (const b of this.braziers) {
      drawSoftDirectionalShadow(bgCtx, b.x, b.y + 7, 13, 6.2, lighting, 10, 0.9);
      bgCtx.fillStyle = '#475569';
      bgCtx.beginPath();
      bgCtx.arc(b.x, b.y, 11, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.strokeStyle = '#94a3b8';
      bgCtx.lineWidth = 2;
      bgCtx.stroke();
      const flameR = 6 + Math.sin(this.elapsedSeconds * 14 + b.flicker) * 2;
      bgCtx.fillStyle = '#f59e0b';
      bgCtx.beginPath();
      bgCtx.arc(b.x, b.y - 3, flameR, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.fillStyle = '#fef08a';
      bgCtx.beginPath();
      bgCtx.arc(b.x, b.y - 4, flameR * 0.5, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 4. Magnetic Pickup Aura & Pickups (Gems, Coins, Chicken, Chests)
    const magnetRadiusNow = this.computeStats().magnet;
    bgCtx.save();
    bgCtx.strokeStyle = 'rgba(45, 212, 191, 0.14)';
    bgCtx.lineWidth = 1.5;
    bgCtx.setLineDash([7, 9]);
    bgCtx.beginPath();
    bgCtx.arc(this.px, this.py, magnetRadiusNow, 0, Math.PI * 2);
    bgCtx.stroke();
    bgCtx.setLineDash([]);
    bgCtx.restore();

    if (useWebGL) {
      bgCtx.restore();
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
      ctx.scale(WORLD_ZOOM, WORLD_ZOOM);
      ctx.translate(-this.px, -this.py);
    }

    const gemBuf = this.hordeGemBuffer;
    let gemCount = 0;

    for (const p of this.pickups) {
      const bob = Math.sin(p.bobPhase) * 2.5;
      const pull = p.pullStrength ?? 0;
      const isXp = p.kind === 'gem_blue' || p.kind === 'gem_green' || p.kind === 'gem_red';
      if (pull > 0.08 && p.kind !== 'chest') {
        const beamCol = isXp
          ? p.kind === 'gem_red'
            ? 'rgba(248, 113, 113, 0.42)'
            : p.kind === 'gem_green'
              ? 'rgba(74, 222, 128, 0.42)'
              : 'rgba(56, 189, 248, 0.46)'
          : 'rgba(45, 212, 191, 0.48)';
        ctx.save();
        ctx.strokeStyle = beamCol;
        ctx.lineWidth = p.magnetized ? 2.2 : 1.2;
        ctx.globalAlpha = Math.min(0.75, 0.2 + pull * 0.3);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + bob);
        const mx = (p.x + this.px) * 0.5 + Math.sin(p.bobPhase * 2) * 8;
        const my = (p.y + bob + this.py) * 0.5 + Math.cos(p.bobPhase * 2) * 8;
        ctx.quadraticCurveTo(mx, my, this.px, this.py);
        ctx.stroke();
        ctx.restore();
      }
      if (isXp) {
        const gemCol =
          p.kind === 'gem_red' ? '#ef4444' : p.kind === 'gem_green' ? '#4ade80' : '#38bdf8';
        if (useWebGL) {
          let slot = gemBuf[gemCount];
          if (!slot) {
            slot = { x: p.x, y: p.y, color: gemCol, scale: 0.68, bob };
            gemBuf.push(slot);
          } else {
            slot.x = p.x;
            slot.y = p.y;
            slot.color = gemCol;
            slot.scale = 0.68;
            slot.bob = bob;
          }
          gemCount += 1;
        } else {
          ctx.fillStyle = gemCol;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 6 + bob);
          ctx.lineTo(p.x + 5, p.y + bob);
          ctx.lineTo(p.x, p.y + 6 + bob);
          ctx.lineTo(p.x - 5, p.y + bob);
          ctx.closePath();
          ctx.fill();
        }
      } else if (p.kind === 'coin' || p.kind === 'bag_gold') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, p.kind === 'bag_gold' ? 8 : 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'chest') {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(p.x - 13, p.y - 10 + bob, 26, 20);
        ctx.strokeStyle = p.chestTier === 5 ? '#f472b6' : '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(p.x - 13, p.y - 10 + bob, 26, 20);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(p.x - 3, p.y - 2 + bob, 6, 5);
      } else {
        ctx.fillStyle =
          p.kind === 'chicken'
            ? '#f97316'
            : p.kind === 'magnet'
              ? '#2dd4bf'
              : p.kind === 'freeze'
                ? '#38bdf8'
                : '#fef08a';
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    gemBuf.length = gemCount;

    // 4B. Unique Map Relics (glowing pedestals)
    for (const relic of this.stageRelics) {
      if (relic.collected) continue;
      const pulse = 1 + Math.sin(relic.bobPhase * 1.8) * 0.14;
      const bob = Math.sin(relic.bobPhase) * 4;
      ctx.save();
      ctx.strokeStyle = relic.color;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(relic.x, relic.y, 24 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.25;
      ctx.fillStyle = relic.color;
      ctx.beginPath();
      ctx.arc(relic.x, relic.y, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Gleaming Relic Diamond Emblem
      ctx.fillStyle = relic.color;
      ctx.beginPath();
      ctx.moveTo(relic.x, relic.y - 14 + bob);
      ctx.lineTo(relic.x + 12, relic.y + bob);
      ctx.lineTo(relic.x, relic.y + 14 + bob);
      ctx.lineTo(relic.x - 12, relic.y + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(relic.name, relic.x + 1, relic.y - 22 + bob + 1);
      ctx.fillStyle = relic.color;
      ctx.fillText(relic.name, relic.x, relic.y - 22 + bob);
      ctx.restore();
    }

    // 5. Hybrid Enemy Render: WebGL2 Archetype Silhouettes + Bespoke 1:1 Pixel Bosses/Elites
    if (useWebGL && this.webglLayer) {
      const enemyBuf = this.hordeEnemyBuffer;
      let eCount = 0;
      const bespokeBosses: typeof this.enemies = [];
      for (const e of this.enemies) {
        const frozen = this.freezeAllTimer > 0 || e.freezeTimer > 0;
        const rawSin = Math.sin(e.wobblePhase * 1.15);
        const bounce = frozen ? 0 : Math.abs(rawSin);
        const squash = frozen ? 0 : Math.cos(e.wobblePhase * 2.3) * 0.1;
        const archetype = e.template.archetype ?? classifySwarmArchetype(e.template);
        const hopY = bounce * (e.template.kind === 'boss' ? 9 : e.template.kind === 'miniboss' ? 7 : archetype === 'flyer' ? 8 : 5);
        const isBoss = e.template.kind === 'boss';
        const isMiniBoss = e.template.kind === 'miniboss';
        const hasSprite =
          (isBoss || isMiniBoss) &&
          Boolean(e.template.catalogId) &&
          hasBespokeBossSprite(e.template.catalogId);
        if (hasSprite) {
          bespokeBosses.push(e);
          continue;
        }

        const translucent =
          archetype === 'caster' ||
          archetype === 'flyer' ||
          (archetype !== 'cutout' && e.uid % 2 === 0);

        let slot = enemyBuf[eCount];
        if (!slot) {
          slot = {
            x: e.x,
            y: e.y,
            radius: e.radius,
            color: e.template.color,
            archetype,
            facing: e.vx >= 0 ? 1 : -1,
            translucent,
            isBoss,
            isMiniBoss,
            hitFlash: e.hitFlash > 0,
            frozen,
            hop: hopY,
            squashX: 1.04 + squash,
            squashY: 0.96 - squash,
          };
          enemyBuf.push(slot);
        } else {
          slot.x = e.x;
          slot.y = e.y;
          slot.radius = e.radius;
          slot.color = e.template.color;
          slot.archetype = archetype;
          slot.facing = e.vx >= 0 ? 1 : -1;
          slot.translucent = translucent;
          slot.isBoss = isBoss;
          slot.isMiniBoss = isMiniBoss;
          slot.hitFlash = e.hitFlash > 0;
          slot.frozen = frozen;
          slot.hop = hopY;
          slot.squashX = 1.04 + squash;
          slot.squashY = 0.96 - squash;
        }
        eCount += 1;

        // Keep crisp boss/miniboss halo & HP bars on the foreground 2D layer
        if (e.template.kind !== 'minion' && e.hp < e.maxHp) {
          const bw = e.radius * 2.1;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(e.x - bw / 2, e.y + e.radius + 9, bw, 4);
          ctx.fillStyle = e.template.glowColor;
          ctx.fillRect(e.x - bw / 2, e.y + e.radius + 9, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
      }
      enemyBuf.length = eCount;
      this.webglLayer.syncAndRender({
        viewW: w,
        viewH: h,
        zoom: WORLD_ZOOM,
        camX: this.px,
        camY: this.py,
        shakeX,
        shakeY,
        mattePaper: lighting.matteFlat,
        enemies: enemyBuf,
        gems: gemBuf,
      });
      // Render bespoke pixel sprites for active bosses & catalog elites above the WebGL horde
      for (const e of bespokeBosses) {
        const frozen = this.freezeAllTimer > 0 || e.freezeTimer > 0;
        const bounce = frozen ? 0 : Math.abs(Math.sin(e.wobblePhase * 1.15));
        drawSoftDirectionalShadow(
          ctx,
          e.x,
          e.y + e.radius * 0.48,
          e.radius * (1.12 - bounce * 0.2),
          e.radius * 0.38,
          lighting,
          e.template.kind === 'boss' ? 14 : 10,
          0.98,
        );
        ctx.strokeStyle = e.template.glowColor;
        ctx.lineWidth = e.template.kind === 'boss' ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.arc(e.x, e.y - 4, e.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        drawBespokeBossSprite(ctx, {
          bossId: e.template.catalogId!,
          x: e.x,
          y: e.y + e.radius * 0.42 - bounce * 5,
          facing: e.vx >= 0 ? 1 : -1,
          scale: Math.max(0.76, e.radius / 25),
          time: this.elapsedSeconds,
          action: e.hitFlash > 0 ? 'hitstun' : 'run',
          runPhase: e.wobblePhase,
          flashWhite: e.hitFlash > 0,
          reducedFlashing: this.reducedFlashing,
          glowColorHex: e.template.glowColor,
        });
        if (e.hp < e.maxHp) {
          const bw = e.radius * 2.1;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(e.x - bw / 2, e.y + e.radius + 9, bw, 4);
          ctx.fillStyle = e.template.glowColor;
          ctx.fillRect(e.x - bw / 2, e.y + e.radius + 9, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
      }
    } else {
      for (const e of this.enemies) {
        const frozen = this.freezeAllTimer > 0 || e.freezeTimer > 0;
        const bounce = frozen ? 0 : Math.abs(Math.sin(e.wobblePhase * 1.15));

        if (
          (e.template.kind === 'boss' || e.template.kind === 'miniboss') &&
          e.template.catalogId &&
          hasBespokeBossSprite(e.template.catalogId)
        ) {
          drawSoftDirectionalShadow(
            ctx,
            e.x,
            e.y + e.radius * 0.48,
            e.radius * (1.12 - bounce * 0.2),
            e.radius * 0.38,
            lighting,
            e.template.kind === 'boss' ? 14 : 10,
            0.98,
          );
          ctx.strokeStyle = e.template.glowColor;
          ctx.lineWidth = e.template.kind === 'boss' ? 2.4 : 1.8;
          ctx.beginPath();
          ctx.arc(e.x, e.y - 4, e.radius + 8, 0, Math.PI * 2);
          ctx.stroke();
          drawBespokeBossSprite(ctx, {
            bossId: e.template.catalogId,
            x: e.x,
            y: e.y + e.radius * 0.42 - bounce * 5,
            facing: e.vx >= 0 ? 1 : -1,
            scale: Math.max(0.76, e.radius / 25),
            time: this.elapsedSeconds,
            action: e.hitFlash > 0 ? 'hitstun' : 'run',
            runPhase: e.wobblePhase,
            flashWhite: e.hitFlash > 0,
            reducedFlashing: this.reducedFlashing,
            glowColorHex: e.template.glowColor,
          });
        } else {
          const archetype = e.template.archetype ?? classifySwarmArchetype(e.template);
          const translucent =
            archetype === 'caster' ||
            archetype === 'flyer' ||
            (archetype !== 'cutout' && e.uid % 2 === 0);
          drawSwarmArchetype2D(
            ctx,
            archetype,
            e.x,
            e.y,
            e.radius,
            e.vx >= 0 ? 1 : -1,
            e.template.color,
            e.template.glowColor,
            e.template.kind,
            e.wobblePhase,
            frozen,
            e.hitFlash > 0,
            lighting,
            translucent,
          );
        }

        // Mini HP bar on mini-bosses/bosses
        if (e.template.kind !== 'minion' && e.hp < e.maxHp) {
          const bw = e.radius * 2.1;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(e.x - bw / 2, e.y + e.radius + 9, bw, 4);
          ctx.fillStyle = e.template.glowColor;
          ctx.fillRect(e.x - bw / 2, e.y + e.radius + 9, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
      }
    }

    // 6. Player character + Orbital Grimoire + Laurel Shield
    const stats = this.computeStats();
    const orbitWep = this.weapons.find((wp) => wp.id === 'king_shuriken');
    if (orbitWep) {
      const def = VS_WEAPONS.king_shuriken;
      const lv = orbitWep.level;
      const cycleLen = def.baseCooldown * stats.cooldown;
      const activeDur = (def.baseDuration + (lv >= 6 ? 0.5 : 0)) * stats.duration;
      if (orbitWep.evolved || (this.elapsedSeconds % cycleLen) <= activeDur) {
        const count =
          def.baseAmount +
          (lv >= 2 ? 1 : 0) +
          (lv >= 5 ? 1 : 0) +
          (lv >= 7 ? 1 : 0) +
          (orbitWep.evolved ? 2 : 0) +
          stats.amount;
        const radius = def.baseArea * (lv >= 3 ? 1.15 : 1) * stats.area;
        for (let i = 0; i < count; i++) {
          const a = this.orbitAngle + (i * Math.PI * 2) / count;
          const ox = this.px + Math.cos(a) * radius;
          const oy = this.py + Math.sin(a) * radius;
          ctx.fillStyle = orbitWep.evolved ? def.evolvedColor : def.color;
          ctx.fillRect(ox - 8, oy - 10, 16, 20);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ox - 8, oy - 10, 16, 20);
        }
      }
    }

    // Laurel barrier orb
    if (this.laurelCharges > 0) {
      ctx.strokeStyle = this.weapons.some((wp) => wp.id === 'laurel_shield' && wp.evolved)
        ? '#f43f5e'
        : '#60a5fa';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.px, this.py, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player DBZ-style Transformation Aura & Growing Hair (scaled cleanly for top-down VS horde combat)
    const bobP = Math.sin(this.walkAnim) * 2.2;
    const headY = this.py - 8 + bobP * 0.4;
    const chestY = this.py + 6 + bobP * 0.3;
    const footY = this.py + 23;
    const dir = this.facingX >= 0 ? 1 : -1;
    const transformSpec = getTransformSpecByTier(this.transformTier);
    const tTime = this.elapsedSeconds;
    const baseGlow = this.character.accentColor || this.character.primaryColor;
    const activeAuraColor = transformSpec.shiftAuraColors
      ? this.shiftHexHueCss(baseGlow, tTime * transformSpec.shiftSpeed)
      : baseGlow;
    const auraCoreColor = transformSpec.whiteTipHighlight ? '#f8fafc' : activeAuraColor;

    // Awakening sky beam on transformation tier up
    if (this.transformBeamTimer > 0 && !this.reducedFlashing) {
      const bAlpha = Math.min(1, this.transformBeamTimer / 1.1);
      ctx.save();
      ctx.globalAlpha = 0.32 * bAlpha;
      ctx.fillStyle = auraCoreColor;
      const bw = 24 + (1 - bAlpha) * 14;
      ctx.fillRect(this.px - bw / 2, this.py - 420, bw, 445);
      ctx.globalAlpha = 0.65 * bAlpha;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(this.px - 4, this.py - 420, 8, 445);
      ctx.restore();
    }

    if (transformSpec.tier >= 2) {
      const pulse = 1 + Math.sin(tTime * 9.5) * 0.1;
      const auraAlpha = Math.min(0.65, transformSpec.auraIntensity * 0.44);
      ctx.save();

      // Ground ki ring halo (Mode 3+)
      if (transformSpec.tier >= 3) {
        ctx.strokeStyle = activeAuraColor;
        ctx.globalAlpha = Math.min(0.85, auraAlpha * 1.3);
        ctx.lineWidth = 1.6 + transformSpec.tier * 0.15;
        ctx.beginPath();
        ctx.ellipse(this.px, footY, (16 + transformSpec.tier * 1.1) * pulse, 5.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Tapered flame ki pillar silhouette scaled around the VS survivor
      const flameH = (26 + transformSpec.tier * 2.8) * pulse;
      const flameW = (11 + transformSpec.tier * 1.35) * pulse;
      const sway = Math.sin(tTime * 13) * 2.5;
      ctx.fillStyle = activeAuraColor;
      ctx.globalAlpha = Math.min(0.48, auraAlpha * 0.72);
      ctx.beginPath();
      ctx.moveTo(this.px - flameW, footY);
      ctx.lineTo(this.px - flameW * 0.8 + sway * 0.4, chestY - 4);
      ctx.lineTo(this.px + sway, headY - flameH * 0.56);
      ctx.lineTo(this.px + flameW * 0.8 - sway * 0.4, chestY - 4);
      ctx.lineTo(this.px + flameW, footY);
      ctx.closePath();
      ctx.fill();

      // Inner superheated core flame (Mode 6+)
      if (transformSpec.tier >= 6) {
        ctx.fillStyle = auraCoreColor;
        ctx.globalAlpha = Math.min(0.42, auraAlpha * 0.58);
        ctx.beginPath();
        ctx.moveTo(this.px - flameW * 0.5, footY - 2);
        ctx.lineTo(this.px - sway * 0.45, headY - flameH * 0.4);
        ctx.lineTo(this.px + flameW * 0.5, footY - 2);
        ctx.closePath();
        ctx.fill();
      }

      // Mode 10 Cosmic Halo Wings & Overhead Halo
      if (transformSpec.haloWings) {
        ctx.globalAlpha = 0.52;
        for (const side of [-1, 1] as const) {
          ctx.fillStyle = this.shiftHexHueCss(baseGlow, tTime * transformSpec.shiftSpeed + side * 0.14);
          ctx.beginPath();
          ctx.moveTo(this.px, chestY);
          ctx.lineTo(this.px + side * 25, chestY - 19 + Math.sin(tTime * 5) * 2.5);
          ctx.lineTo(this.px + side * 19, chestY + 5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = '#fef9c3';
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(this.px, headY - 18, 8.5, 2.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Compact Orbiting Ki Orbs (Modes 6..10)
      if (transformSpec.orbitOrbs > 0) {
        ctx.globalAlpha = 0.88;
        for (let oi = 0; oi < transformSpec.orbitOrbs; oi++) {
          const ang = tTime * 3.8 + (oi * Math.PI * 2) / transformSpec.orbitOrbs;
          const ox = this.px + Math.cos(ang) * (15 + transformSpec.tier * 0.75);
          const oy = chestY - 2 + Math.sin(ang * 1.4) * 11;
          ctx.fillStyle = transformSpec.shiftAuraColors
            ? this.shiftHexHueCss(baseGlow, tTime * transformSpec.shiftSpeed + oi * 0.12)
            : activeAuraColor;
          ctx.beginPath();
          ctx.arc(ox, oy, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bio-electric ki lightning sparks (Modes 4..10)
      if (transformSpec.lightningCount > 0) {
        ctx.globalAlpha = 0.84;
        ctx.strokeStyle = transformSpec.whiteTipHighlight ? '#ffffff' : activeAuraColor;
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        for (let li = 0; li < transformSpec.lightningCount; li++) {
          const seed = Math.floor(tTime * 22 + li * 7);
          const a0 = (seed * 1.7) % (Math.PI * 2);
          const r0 = 11 + (seed % 9);
          const lx0 = this.px + Math.cos(a0) * r0;
          const ly0 = chestY - 4 + Math.sin(a0) * r0 * 1.2;
          const lx1 = lx0 + Math.cos(a0 + 0.6) * 7;
          const ly1 = ly0 + Math.sin(a0 - 0.5) * 7;
          const lx2 = lx1 + Math.cos(a0 - 0.8) * 6;
          const ly2 = ly1 + Math.sin(a0 + 0.7) * 6;
          ctx.beginPath();
          ctx.moveTo(lx0, ly0);
          ctx.lineTo(lx1, ly1);
          ctx.lineTo(lx2, ly2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Soft grounded player shadow
    drawSoftDirectionalShadow(ctx, this.px, footY + 1, 16, 6.2, lighting, 10, 0.95);

    // Player bespoke boss sprite when playing an unlocked Boss Avatar with custom sprite art
    const usePlayerBespokeSprite =
      Boolean(this.bossAvatarId) && hasBespokeBossSprite(this.bossAvatarId);
    if (usePlayerBespokeSprite) {
      drawBespokeBossSprite(ctx, {
        bossId: this.bossAvatarId!,
        x: this.px,
        y: footY,
        facing: dir,
        scale: 0.68,
        time: this.elapsedSeconds,
        action: 'run',
        runPhase: this.walkAnim,
        flashWhite: this.hurtFlashTimer > 0,
        reducedFlashing: this.reducedFlashing,
        glowColorHex: activeAuraColor,
      });
    } else if (this.southParkBoyId) {
      const boyDef = SOUTH_PARK_BOYS[this.southParkBoyId];
      const sig = SOUTH_PARK_BOY_SIGNATURE_LOADOUTS[this.southParkBoyId];
      const isHurt = this.hurtFlashTimer > 0;
      const isMoving = this.isPlayerMoving;
      drawRigToCanvas(ctx, {
        rig: this.playerRigState,
        x: this.px,
        y: footY,
        facing: dir,
        action: isHurt ? 'hitstun' : isMoving ? 'run' : 'idle',
        runPhase: this.walkAnim,
        time: this.elapsedSeconds,
        dt: 1 / 60,
        appearance: {
          primaryColor: boyDef.coatColor,
          glowColor: boyDef.accentColor,
          lineWidth: 2,
          scale: 0.56,
          archetype: 'player',
          southParkSpec: boyDef,
          southParkMelee: sig.melee,
          reducedFlashing: this.reducedFlashing,
        },
        flashWhite: isHurt,
        preferRig: true,
        glowAlpha: 0,
      });
    } else {
      // Overhauled anime hero rig for Blue (core_cyan) & core starter characters
      drawVsHeroSprite(ctx, {
        x: this.px,
        footY,
        facing: dir,
        characterId: this.character.id,
        primaryColor: this.character.primaryColor,
        accentColor: this.character.accentColor,
        auraColor: activeAuraColor,
        transformTier: transformSpec.tier,
        hasTransformHair: transformSpec.hairStyle !== 'none',
        isMoving: this.isPlayerMoving,
        walkAnim: this.walkAnim,
        time: this.elapsedSeconds,
        hurt: this.hurtFlashTimer > 0,
        reducedFlashing: this.reducedFlashing,
        matteFlat: lighting.matteFlat,
      });
    }

    // Scaled DBZ-style Growing Glowing Hair (Modes 2..10; skip over South Park boys' hats)
    if (transformSpec.hairStyle !== 'none' && !this.southParkBoyId) {
      const hr = 10;
      const hairCol = transformSpec.whiteTipHighlight ? '#f1f5f9' : activeAuraColor;
      const pts: Array<[number, number]> = [];
      if (transformSpec.hairStyle === 'spark_tuft') {
        pts.push(
          [this.px - dir * 1.5, headY - hr * 0.82],
          [this.px - dir * 3, headY - hr * 1.72],
          [this.px + dir * 2.5, headY - hr * 0.9],
        );
      } else if (transformSpec.hairStyle === 'kaioken_swept') {
        pts.push(
          [this.px - dir * 4, headY - hr * 0.45],
          [this.px - dir * 9.5, headY - hr * 1.45],
          [this.px - dir * 2, headY - hr * 1.05],
          [this.px - dir * 4.5, headY - hr * 1.95],
          [this.px + dir * 1.5, headY - hr * 1.0],
          [this.px + dir * 4.5, headY - hr * 1.38],
          [this.px + dir * 4, headY - hr * 0.7],
        );
      } else if (transformSpec.hairStyle === 'ssj3_mane' || transformSpec.hairStyle === 'omni_ascendant') {
        const maneLen = transformSpec.hairStyle === 'omni_ascendant' ? 20 : 16;
        pts.push(
          [this.px + dir * 3.5, headY - hr * 0.75],
          [this.px + dir * 5, headY - hr * 2.1],
          [this.px - dir * 0.8, headY - hr * 1.3],
          [this.px - dir * 4.5, headY - hr * 2.35],
          [this.px - dir * 6, headY - hr * 1.2],
          [this.px - dir * maneLen, chestY + 4],
          [this.px - dir * (maneLen * 0.68), chestY - 1],
          [this.px - dir * (maneLen * 0.85), this.py + 12],
          [this.px - dir * 4, headY + 2],
        );
      } else {
        const spikeTall =
          transformSpec.hairStyle === 'ssj_spikes'
            ? 1.9
            : transformSpec.hairStyle === 'ssj2_tall'
              ? 2.25
              : transformSpec.hairStyle === 'mystic_crown'
                ? 2.15
                : 2.35;
        pts.push(
          [this.px - dir * 5, headY - hr * 0.45],
          [this.px - dir * 10.5, headY - hr * (spikeTall * 0.85)],
          [this.px - dir * 4, headY - hr * 1.08],
          [this.px - dir * 6.5, headY - hr * spikeTall],
          [this.px - dir * 0.8, headY - hr * 1.18],
          [this.px + dir * 1.5, headY - hr * (spikeTall * 1.03)],
          [this.px + dir * 3.8, headY - hr * 1.12],
          [this.px + dir * 6.5, headY - hr * (spikeTall * 0.72)],
          [this.px + dir * 4.5, headY - hr * 0.65],
        );
      }
      if (pts.length >= 3) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.fillStyle = hairCol;
        ctx.fill();
        ctx.restore();
      }
    }

    // Player HP bar directly beneath feet (stickfighter fallback lines replaced by drawVsHeroSprite)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(this.px - 22, this.py + 27, 44, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(this.px - 21, this.py + 28, 42 * Math.max(0, this.hp / Math.max(1, this.maxHp)), 3);

    // 7. Weapon Slashes, Strikes & Projectiles
    for (const s of this.slashes) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.width / 2, s.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const st of this.strikes) {
      if (st.kind === 'garlic') continue;
      const alpha = st.life / st.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (st.kind === 'lightning') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(st.x + 8, st.y - 380);
        ctx.lineTo(st.x - 10, st.y - 180);
        ctx.lineTo(st.x + 12, st.y - 70);
        ctx.lineTo(st.x, st.y);
        ctx.stroke();
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius * (1.2 - alpha * 0.4), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.kind === 'kunai' || p.kind === 'bolt') {
        ctx.beginPath();
        ctx.moveTo(p.radius + 6, 0);
        ctx.lineTo(-p.radius, -4);
        ctx.lineTo(-p.radius, 4);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'cleaver' || p.kind === 'cross') {
        ctx.fillRect(-p.radius, -5, p.radius * 2, 10);
        ctx.fillRect(-5, -p.radius, 10, p.radius * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-p.radius * 0.5, -p.radius * 0.5, p.radius, p.radius);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7B. Mini-Events: Shrines, Moving Hazards & Evolution/Jackpot Pulse Waves
    this.renderVsEvents(ctx);

    // 8. Layered Tree Canopies & Ambient Fireflies
    this.renderStageCanopies(ctx, canopies);

    // 9. Floating damage numbers
    ctx.textAlign = 'center';
    for (const f of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `700 ${Math.round(13 * f.scale)}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillStyle = '#000000';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 9. Rosary flash overlay (calmed to a subtle warm wash under Reduced Flashing)
    if (this.rosaryFlashTimer > 0) {
      ctx.fillStyle = this.reducedFlashing
        ? `rgba(254, 243, 199, ${Math.min(0.18, this.rosaryFlashTimer * 0.35)})`
        : `rgba(255, 255, 255, ${this.rosaryFlashTimer * 1.4})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 10. Touch / pointer drag indicator
    if (this.pointerActive && Math.hypot(this.pointerVecX, this.pointerVecY) > 0.05) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.pointerOriginX, this.pointerOriginY, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.beginPath();
      ctx.arc(
        this.pointerOriginX + this.pointerVecX * 36,
        this.pointerOriginY + this.pointerVecY * 36,
        14,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}
