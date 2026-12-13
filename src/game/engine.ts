import { Application, BlurFilter, Container, Graphics, Text } from 'pixi.js';
import { AudioEngine } from './audio';
import { getFighterColor } from './colors';
import { PLAYER_MOVES, isAttackAction } from './combat';
import {
  PERK_DATABASE,
  rollDraftChoices,
  type DraftOption,
  type TriggerEffect,
  type TriggerEvent,
} from './perks';
import {
  VerletRagdoll,
  createInitialRigState,
  updateRigAndDraw,
  type RigState,
  type StickAppearance,
} from './rig';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  buildPvpStage,
  buildStoryStage,
  buildSurvivalStage,
} from './stages';
import { StatsManager } from './stats';
import { commitRunRecords } from './storage';
import type {
  NetEnemySnapshot,
  NetPlayerSnapshot,
  OnlineActionTap,
  OnlineMatchEvent,
  OnlineMatchSnapshot,
  OnlinePlayerInputPayload,
} from '../shared/multiplayer-types';
import type {
  DraftPromptState,
  EnemyArchetype,
  FighterAction,
  FighterColorId,
  FighterColorOption,
  GameMode,
  GameState,
  HudSnapshot,
  MoveSpec,
  PickupType,
  RunOptions,
  RunSummary,
  StageConfig,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'dust' | 'ink' | 'ring';
  ringMaxRadius?: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  color: number;
  life: number;
  maxLife: number;
}

interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  color: number;
}

interface Pickup {
  id: number;
  type: PickupType;
  value: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: number;
  life: number;
  radius: number;
}

interface PlayerSlashProjectile {
  ownerSlot: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: number;
  life: number;
  radius: number;
  bouncesLeft: number;
  hitIds: Set<number>;
}

interface FloatingLabel {
  node: Text;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface PlayerInputBuffer {
  jumpBuffer: number;
  dashBuffer: number;
  lightBuffer: number;
  heavyBuffer: number;
  specialBuffer: number;
}

interface PlayerEntity {
  slot: 1 | 2;
  id: number;
  colorOption: FighterColorOption;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  jumpsLeft: number;
  hp: number;
  shield: number;
  timeSinceDamage: number;
  energy: number;
  maxEnergy: number;
  stats: StatsManager;
  ownedPerks: Record<string, number>;
  triggers: TriggerEffect[];
  triggerCooldowns: Map<string, number>;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  currentMove: MoveSpec | null;
  moveHitIds: Set<number>;
  comboQueue: 'light2' | 'light3' | null;
  dashTimer: number;
  dashCooldown: number;
  invulnTimer: number;
  parryWindowTimer: number;
  parryFlashTimer: number;
  hitstunTimer: number;
  flashWhiteTimer: number;
  dropThroughTimer: number;
  runPhase: number;
  blockHeld: boolean;
  downed: boolean;
  bleedoutTimer: number;
  reviveProgress: number;
  pvpWins: number;
  lastPickupLabel: string | null;
  lastPickupTimer: number;
  input: PlayerInputBuffer;
  rig: RigState;
}

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  poise: number;
  scale: number;
  color: number;
  glowColor: number;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  windupTimer: number;
  windupDuration: number;
  pendingAttack: 'melee' | 'heavy' | 'lunge' | 'bolt' | 'bossSlam' | 'bossCombo' | null;
  attackCooldown: number;
  hitstunTimer: number;
  flashWhiteTimer: number;
  didHitPlayerThisSwing: boolean;
  runPhase: number;
  rig: RigState;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
  onStateChange: (state: GameState) => void;
}

const BOSS_NAMES = [
  'Kurogane the Iron Fang',
  'Vexis of the Storm',
  'Crimson Sovereign',
  'Obsidian Executioner',
];

export class StickFighterEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public audio: AudioEngine;

  private app: Application | null = null;
  private destroyed = false;

  // Scene graph layers
  private worldContainer = new Container();
  private bgGraphics = new Graphics();
  private platformGraphics = new Graphics();
  private hazardGraphics = new Graphics();
  private glowBlurContainer = new Container();
  private glowBlurGraphics = new Graphics();
  private trailGraphics = new Graphics();
  private fighterGraphics = new Graphics();
  private pickupGraphics = new Graphics();
  private fxGraphics = new Graphics();
  private worldTextContainer = new Container();

  private floatingLabels: FloatingLabel[] = [];

  // Simulation state
  private gameState: GameState = 'TITLE_MENU';
  private mode: GameMode = 'survival';
  private lastRunOptions: RunOptions = {
    mode: 'survival',
    p1Color: 'cyan',
    p2Color: 'red',
    pvpRoundsToWin: 2,
    pvpThemeIndex: 0,
  };
  private stage: StageConfig = buildSurvivalStage();
  private elapsedSeconds = 0;
  private worldTime = 0;
  private kills = 0;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private readonly maxComboDuration = 2.8;
  private maxCombo = 0;

  // Roguelike XP & Draft state
  private xp = 0;
  private xpToNext = 60;
  private level = 1;
  private draftQueue: DraftPromptState[] = [];

  // Wave / Stage / PvP progression
  private waveNumber = 1;
  private waveSpawnQueue: EnemyArchetype[] = [];
  private waveSpawnTimer = 0;
  private stageClearTimer = 0;
  private hazardPhase = 0;
  private pvpRound = 1;
  private pvpRoundsToWin = 2;
  private roundOverTimer = 0;
  private roundWinnerSlot: 1 | 2 | null = null;

  // Juice timers & shared-screen camera
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private timeScale = 1;
  private shakeX = 0;
  private shakeY = 0;
  private shakeMag = 0;
  private camOffsetX = 0;
  private camOffsetY = 0;
  private camZoom = 1;

  // Entities
  private players: PlayerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private ragdolls: VerletRagdoll[] = [];
  private particles: Particle[] = [];
  private lightningBolts: LightningBolt[] = [];
  private afterimages: Afterimage[] = [];
  private pickups: Pickup[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private playerProjectiles: PlayerSlashProjectile[] = [];
  private nextEntityId = 1;
  private hudSyncAccumulator = 0;

  // Input state
  private keysDown = new Set<string>();

  // Online multiplayer playback state
  private isOnlineMode = false;
  private onlineInputCallback: ((payload: OnlinePlayerInputPayload) => void) | null = null;
  private onlineDraftPickCallback: ((choiceIndex: number) => void) | null = null;
  private onlineLastSnapshot: OnlineMatchSnapshot | null = null;
  private onlinePlayers = new Map<
    number,
    {
      snap: NetPlayerSnapshot;
      renderX: number;
      renderY: number;
      rig: RigState;
      runPhase: number;
      colorOption: FighterColorOption;
    }
  >();
  private onlineEnemies = new Map<
    number,
    {
      snap: NetEnemySnapshot;
      renderX: number;
      renderY: number;
      rig: RigState;
      runPhase: number;
    }
  >();
  private onlinePrevHeld = { left: false, right: false, down: false };
  private onlinePendingActions: OnlineActionTap[] = [];
  private onlineInputSendTimer = 0;
  private onlinePrevGameState: GameState = 'TITLE_MENU';
  private onlineSummaryEmitted = false;
  private onlineLocalPaused = false;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    initialMuted = false,
    initialP1Color: FighterColorId = 'cyan',
    initialP2Color: FighterColorId = 'red',
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = new AudioEngine(initialMuted);
    this.lastRunOptions.p1Color = initialP1Color;
    this.lastRunOptions.p2Color = initialP2Color;
    this.players = [this.createPlayer(1, initialP1Color, ARENA_WIDTH * 0.5, 1)];
  }

  public async init(): Promise<void> {
    const app = new Application();
    const baseInitOptions = {
      resizeTo: this.container,
      backgroundAlpha: 1,
      backgroundColor: 0x0b0d12,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    };

    try {
      await app.init({
        ...baseInitOptions,
        preference: 'webgl',
      });
    } catch {
      await app.init(baseInitOptions);
    }

    if (this.destroyed) {
      app.destroy(true, { children: true });
      return;
    }

    this.app = app;
    app.canvas.style.display = 'block';
    app.canvas.style.width = '100%';
    app.canvas.style.height = '100%';
    this.container.appendChild(app.canvas);

    this.glowBlurContainer.blendMode = 'add';
    this.glowBlurContainer.filters = [new BlurFilter({ strength: 9, quality: 3 })];
    this.glowBlurContainer.addChild(this.glowBlurGraphics);

    this.trailGraphics.blendMode = 'add';
    this.fxGraphics.blendMode = 'add';

    this.worldContainer.addChild(
      this.bgGraphics,
      this.platformGraphics,
      this.hazardGraphics,
      this.glowBlurContainer,
      this.trailGraphics,
      this.fighterGraphics,
      this.pickupGraphics,
      this.fxGraphics,
      this.worldTextContainer,
    );
    app.stage.addChild(this.worldContainer);

    for (let i = 0; i < 44; i++) {
      const node = new Text({
        text: '',
        style: {
          fontFamily: 'Barlow Condensed, sans-serif',
          fontSize: 26,
          fontWeight: '800',
          fill: 0xffffff,
          stroke: { color: 0x090b10, width: 4 },
        },
      });
      node.anchor.set(0.5);
      node.visible = false;
      this.worldTextContainer.addChild(node);
      this.floatingLabels.push({
        node,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.7,
      });
    }

    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x: Math.random() * ARENA_WIDTH,
        y: Math.random() * ARENA_HEIGHT,
        vx: (Math.random() - 0.5) * 18,
        vy: -15 - Math.random() * 25,
        size: 1.5 + Math.random() * 2,
        color: this.stage.palette.accent,
        life: Math.random() * 3,
        maxLife: 3,
        gravity: 0,
        kind: 'spark',
      });
    }

    this.bindEvents();
    this.drawStaticArena();

    app.ticker.add((ticker) => {
      const rawDt = Math.min(0.05, ticker.deltaMS / 1000);
      this.tick(rawDt);
    });

    this.pushHudSnapshot();
  }

  public destroy(): void {
    this.destroyed = true;
    this.unbindEvents();
    this.audio.destroy();
    if (this.app) {
      this.app.destroy(true, { children: true });
      this.app = null;
    }
  }

  private isRoguelikeMode(): boolean {
    return this.mode === 'roguelike' || this.mode === 'coop_roguelike';
  }

  public setPreviewAppearance(
    p1Color: FighterColorId,
    p2Color: FighterColorId,
    isTwoPlayer: boolean,
    themeIndex = 0,
  ): void {
    this.lastRunOptions.p1Color = p1Color;
    this.lastRunOptions.p2Color = p2Color;
    this.lastRunOptions.pvpThemeIndex = themeIndex;

    if (this.gameState !== 'TITLE_MENU') return;

    this.stage = buildPvpStage(themeIndex);
    this.drawStaticArena();

    if (isTwoPlayer) {
      this.players = [
        this.createPlayer(1, p1Color, ARENA_WIDTH * 0.25, 1),
        this.createPlayer(2, p2Color, ARENA_WIDTH * 0.75, -1),
      ];
    } else {
      this.players = [this.createPlayer(1, p1Color, ARENA_WIDTH * 0.5, 1)];
    }
  }

  public startRun(options: RunOptions): void {
    this.audio.unlock();
    this.lastRunOptions = { ...options };
    this.mode = options.mode;
    this.gameState = 'PLAYING';
    this.elapsedSeconds = 0;
    this.kills = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.xp = 0;
    this.xpToNext = 60;
    this.level = 1;
    this.draftQueue = [];
    this.waveNumber = 1;
    this.pvpRound = 1;
    this.pvpRoundsToWin = options.pvpRoundsToWin;
    this.roundWinnerSlot = null;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.timeScale = 1;
    this.shakeMag = 0;
    this.camZoom = 1;

    this.enemies = [];
    this.ragdolls = [];
    this.particles = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.pickups = [];
    this.enemyProjectiles = [];
    this.playerProjectiles = [];
    this.keysDown.clear();
    for (const fl of this.floatingLabels) {
      fl.active = false;
      fl.node.visible = false;
    }

    const isTwoPlayer =
      options.mode === 'coop_survival' ||
      options.mode === 'coop_story' ||
      options.mode === 'coop_roguelike' ||
      options.mode === 'pvp';

    if (options.mode === 'pvp') {
      this.stage = buildPvpStage(options.pvpThemeIndex);
      this.players = [
        this.createPlayer(1, options.p1Color, ARENA_WIDTH * 0.24, 1),
        this.createPlayer(2, options.p2Color, ARENA_WIDTH * 0.76, -1),
      ];
      this.drawStaticArena();
      this.spawnFloatingText(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.34, 'ROUND 1 · FIGHT', this.stage.palette.accent, 38);
    } else if (options.mode === 'survival' || options.mode === 'coop_survival') {
      this.stage = buildSurvivalStage();
      this.players = isTwoPlayer
        ? [
            this.createPlayer(1, options.p1Color, ARENA_WIDTH * 0.42, 1),
            this.createPlayer(2, options.p2Color, ARENA_WIDTH * 0.58, -1),
          ]
        : [this.createPlayer(1, options.p1Color, ARENA_WIDTH * 0.5, 1)];
      this.drawStaticArena();
      this.setupSurvivalWave(1);
    } else {
      // Story or Roguelike (1P or Co-Op)
      this.stage = buildStoryStage(1);
      this.players = isTwoPlayer
        ? [
            this.createPlayer(1, options.p1Color, ARENA_WIDTH * 0.22, 1),
            this.createPlayer(2, options.p2Color, ARENA_WIDTH * 0.32, 1),
          ]
        : [this.createPlayer(1, options.p1Color, ARENA_WIDTH * 0.25, 1)];
      this.drawStaticArena();
      this.setupStoryStage(1);
    }

    this.callbacks.onStateChange('PLAYING');
    this.pushHudSnapshot();
  }

  public restartLastRun(): void {
    this.startRun(this.lastRunOptions);
  }

  public startOnlineMatch(
    mode: GameMode,
    themeIndex: number,
    onInput: (payload: OnlinePlayerInputPayload) => void,
    onDraftPick: (choiceIndex: number) => void,
  ): void {
    this.audio.unlock();
    this.isOnlineMode = true;
    this.onlineInputCallback = onInput;
    this.onlineDraftPickCallback = onDraftPick;
    this.onlineLastSnapshot = null;
    this.onlinePlayers.clear();
    this.onlineEnemies.clear();
    this.onlinePrevHeld = { left: false, right: false, down: false };
    this.onlinePendingActions = [];
    this.onlineInputSendTimer = 0;
    this.onlinePrevGameState = 'PLAYING';
    this.onlineSummaryEmitted = false;
    this.onlineLocalPaused = false;

    this.mode = mode;
    this.gameState = 'PLAYING';
    this.elapsedSeconds = 0;
    this.kills = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.xp = 0;
    this.xpToNext = 60;
    this.level = 1;
    this.waveNumber = 1;
    this.pvpRound = 1;
    this.roundWinnerSlot = null;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.timeScale = 1;
    this.shakeMag = 0;
    this.camZoom = 1;

    this.enemies = [];
    this.ragdolls = [];
    this.particles = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.pickups = [];
    this.enemyProjectiles = [];
    this.playerProjectiles = [];
    this.keysDown.clear();
    for (const fl of this.floatingLabels) {
      fl.active = false;
      fl.node.visible = false;
    }

    this.stage =
      mode === 'pvp'
        ? buildPvpStage(themeIndex)
        : mode === 'coop_survival' || mode === 'survival'
          ? buildSurvivalStage()
          : buildStoryStage(1);
    this.drawStaticArena();

    this.callbacks.onStateChange('PLAYING');
    this.pushHudSnapshot();
  }

  public stopOnlineMatch(): void {
    this.isOnlineMode = false;
    this.onlineInputCallback = null;
    this.onlineDraftPickCallback = null;
    this.onlineLastSnapshot = null;
    this.onlinePlayers.clear();
    this.onlineEnemies.clear();
    this.onlinePendingActions = [];
    this.onlineLocalPaused = false;
    this.returnToTitle();
  }

  public applyOnlineSnapshot(snapshot: OnlineMatchSnapshot): void {
    if (!this.isOnlineMode) return;

    const prevSnap = this.onlineLastSnapshot;
    const stageChanged =
      !prevSnap ||
      prevSnap.mode !== snapshot.mode ||
      prevSnap.waveOrStage !== snapshot.waveOrStage ||
      prevSnap.themeIndex !== snapshot.themeIndex;

    if (stageChanged) {
      if (snapshot.mode === 'pvp') {
        this.stage = buildPvpStage(snapshot.themeIndex);
      } else if (snapshot.mode === 'survival' || snapshot.mode === 'coop_survival') {
        this.stage = buildSurvivalStage();
      } else {
        this.stage = buildStoryStage(snapshot.waveOrStage);
      }
      this.drawStaticArena();
    }

    this.onlineLastSnapshot = snapshot;
    this.mode = snapshot.mode;
    this.gameState = snapshot.gameState;
    this.waveNumber = snapshot.waveOrStage;
    this.elapsedSeconds = snapshot.elapsedSeconds;
    this.kills = snapshot.kills;
    this.score = snapshot.score;
    this.combo = snapshot.combo;
    this.maxCombo = snapshot.maxCombo;
    this.hazardPhase = snapshot.hazardPhase;
    this.pvpRound = snapshot.pvpRound;
    this.pvpRoundsToWin = snapshot.pvpRoundsToWin;
    this.roundWinnerSlot = snapshot.roundWinnerSlot;
    this.xp = snapshot.xp;
    this.xpToNext = snapshot.xpToNext;
    this.level = snapshot.level;

    const activeSlots = new Set<number>();
    for (const ps of snapshot.players) {
      activeSlots.add(ps.slot);
      const existing = this.onlinePlayers.get(ps.slot);
      const col = getFighterColor(ps.colorId);
      if (existing) {
        const jumpDist = Math.hypot(ps.x - existing.renderX, ps.y - existing.renderY);
        existing.snap = ps;
        existing.colorOption = col;
        if (jumpDist > 180) {
          existing.renderX = ps.x;
          existing.renderY = ps.y;
          existing.rig = createInitialRigState(ps.x, ps.y);
        }
      } else {
        this.onlinePlayers.set(ps.slot, {
          snap: ps,
          renderX: ps.x,
          renderY: ps.y,
          rig: createInitialRigState(ps.x, ps.y),
          runPhase: 0,
          colorOption: col,
        });
      }
    }
    for (const slot of [...this.onlinePlayers.keys()]) {
      if (!activeSlots.has(slot)) {
        this.onlinePlayers.delete(slot);
      }
    }

    const activeEnemyIds = new Set<number>();
    for (const es of snapshot.enemies) {
      activeEnemyIds.add(es.id);
      const existing = this.onlineEnemies.get(es.id);
      if (existing) {
        existing.snap = es;
      } else {
        this.onlineEnemies.set(es.id, {
          snap: es,
          renderX: es.x,
          renderY: es.y,
          rig: createInitialRigState(es.x, es.y),
          runPhase: Math.random() * Math.PI * 2,
        });
      }
    }
    for (const eid of [...this.onlineEnemies.keys()]) {
      if (!activeEnemyIds.has(eid)) {
        this.onlineEnemies.delete(eid);
      }
    }

    if (snapshot.gameState !== 'GAME_OVER') {
      this.onlineSummaryEmitted = false;
    }

    if (snapshot.gameState !== this.onlinePrevGameState) {
      this.onlinePrevGameState = snapshot.gameState;
      this.onlineLocalPaused = false;
      this.callbacks.onStateChange(snapshot.gameState);
    }

    if (snapshot.gameState === 'GAME_OVER' && snapshot.summary && !this.onlineSummaryEmitted) {
      this.onlineSummaryEmitted = true;
      this.callbacks.onGameOver(snapshot.summary);
    }

    this.pushOnlineHudSnapshot(snapshot);
  }

  public applyOnlineEvents(events: OnlineMatchEvent[]): void {
    if (!this.isOnlineMode) return;
    for (const ev of events) {
      if (ev.kind === 'sfx') {
        switch (ev.sound) {
          case 'whoosh':
            this.audio.playWhoosh(ev.pitch ?? 1, 0.25);
            break;
          case 'impact':
            this.audio.playImpact(Boolean(ev.heavy), Boolean(ev.crit));
            break;
          case 'parry':
            this.audio.playParry();
            break;
          case 'block':
            this.audio.playBlock();
            break;
          case 'jump':
            this.audio.playJump(Boolean(ev.isDouble));
            break;
          case 'dash':
            this.audio.playDash();
            break;
          case 'land':
            this.audio.playLand();
            break;
          case 'special':
            this.audio.playSpecial();
            break;
          case 'pickup':
            this.audio.playPickup(ev.pickupType ?? 'heal');
            break;
          case 'stageClear':
            this.audio.playStageClear();
            break;
          case 'levelUp':
            this.audio.playLevelUp();
            break;
          case 'zap':
            this.audio.playZap();
            break;
        }
      } else if (ev.kind === 'ring') {
        this.emitRing(ev.x, ev.y, ev.color, ev.radius);
      } else if (ev.kind === 'sparks') {
        this.emitSparks(ev.x, ev.y, ev.color, ev.count, ev.speed);
      } else if (ev.kind === 'ink') {
        this.emitInk(ev.x, ev.y, ev.color, ev.count);
      } else if (ev.kind === 'dust') {
        this.emitDust(ev.x, ev.y, ev.dir);
      } else if (ev.kind === 'lightning') {
        this.lightningBolts.push({
          points: ev.points,
          color: ev.color,
          life: 0.16,
          maxLife: 0.16,
        });
      } else if (ev.kind === 'afterimage') {
        this.afterimages.push({
          x: ev.x,
          y: ev.y,
          facing: ev.facing,
          life: 0.18,
          maxLife: 0.18,
          color: ev.color,
        });
      } else if (ev.kind === 'text') {
        this.spawnFloatingText(ev.x, ev.y, ev.text, ev.color, ev.size);
      } else if (ev.kind === 'shake') {
        this.addCameraShake(ev.dx, ev.dy);
      } else if (ev.kind === 'ragdoll') {
        this.ragdolls.push(
          new VerletRagdoll(
            createInitialRigState(ev.x, ev.y),
            ev.vx,
            ev.vy,
            ev.color,
            ev.lineWidth,
            ev.scale,
          ),
        );
      }
    }
  }

  public selectDraftChoice(index: number): void {
    if (this.isOnlineMode) {
      if (this.gameState === 'DRAFT_PICK' && this.onlineLastSnapshot?.draftPrompt) {
        this.onlineDraftPickCallback?.(index);
      }
      return;
    }

    if (this.gameState !== 'DRAFT_PICK' || this.draftQueue.length === 0) return;
    const current = this.draftQueue[0];
    const chosen = current.options[index];
    if (!chosen) return;

    const player = this.players.find((p) => p.slot === current.playerSlot);
    if (player) {
      const prevMaxHp = player.stats.getStat('maxHp');
      const prevShield = player.stats.getStat('shield');

      player.ownedPerks[chosen.perk.id] = chosen.nextLevel;
      player.stats.addModifiers(chosen.perk.modifiers, chosen.rarity);
      if (chosen.perk.triggers) {
        for (const trig of chosen.perk.triggers) {
          player.triggers.push(trig);
        }
      }

      const newMaxHp = player.stats.getStat('maxHp');
      const newShield = player.stats.getStat('shield');
      if (newMaxHp > prevMaxHp) {
        player.hp = Math.min(newMaxHp, player.hp + (newMaxHp - prevMaxHp));
      }
      if (newShield > prevShield) {
        player.shield = Math.min(newShield, player.shield + (newShield - prevShield));
      }

      player.lastPickupLabel = chosen.perk.name;
      player.lastPickupTimer = 2.4;
      this.emitRing(player.x, player.y - 36, player.colorOption.neonHex, 95);
      this.spawnFloatingText(
        player.x,
        player.y - 84,
        `${chosen.perk.name.toUpperCase()} LV.${chosen.nextLevel}`,
        player.colorOption.neonHex,
        26,
      );
      this.audio.playPickup('maxhp');
    }

    this.draftQueue.shift();
    if (this.draftQueue.length === 0) {
      this.gameState = 'PLAYING';
      this.callbacks.onStateChange('PLAYING');
    }
    this.pushHudSnapshot();
  }

  public togglePause(): void {
    if (this.isOnlineMode) {
      if (this.gameState === 'PLAYING' || this.onlineLocalPaused) {
        this.onlineLocalPaused = !this.onlineLocalPaused;
        this.keysDown.clear();
        this.callbacks.onStateChange(this.onlineLocalPaused ? 'PAUSED' : this.gameState);
      }
      return;
    }

    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.keysDown.clear();
      for (const p of this.players) p.blockHeld = false;
      this.callbacks.onStateChange('PAUSED');
      this.pushHudSnapshot();
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.callbacks.onStateChange('PLAYING');
      this.pushHudSnapshot();
    }
  }

  public returnToTitle(): void {
    this.isOnlineMode = false;
    this.onlineLocalPaused = false;
    this.onlineLastSnapshot = null;
    this.onlinePlayers.clear();
    this.onlineEnemies.clear();
    this.gameState = 'TITLE_MENU';
    this.enemies = [];
    this.ragdolls = [];
    this.pickups = [];
    this.enemyProjectiles = [];
    this.playerProjectiles = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.draftQueue = [];
    this.keysDown.clear();
    const isTwoPlayer =
      this.lastRunOptions.mode === 'coop_survival' ||
      this.lastRunOptions.mode === 'coop_story' ||
      this.lastRunOptions.mode === 'coop_roguelike' ||
      this.lastRunOptions.mode === 'pvp';
    this.setPreviewAppearance(
      this.lastRunOptions.p1Color,
      this.lastRunOptions.p2Color,
      isTwoPlayer,
      this.lastRunOptions.pvpThemeIndex,
    );
    this.callbacks.onStateChange('TITLE_MENU');
    this.pushHudSnapshot();
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  private createPlayer(
    slot: 1 | 2,
    colorId: FighterColorId,
    startX: number,
    facing: 1 | -1,
  ): PlayerEntity {
    const startY = this.stage.floorY;
    const isPvp = this.mode === 'pvp';
    const stats = new StatsManager(isPvp);
    const maxHp = stats.getStat('maxHp');
    return {
      slot,
      id: -slot,
      colorOption: getFighterColor(colorId),
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facing,
      grounded: true,
      jumpsLeft: 1 + Math.floor(stats.getStat('extraJumps')),
      hp: maxHp,
      shield: stats.getStat('shield'),
      timeSinceDamage: 5,
      energy: isPvp ? 0 : 35,
      maxEnergy: 100,
      stats,
      ownedPerks: {},
      triggers: [],
      triggerCooldowns: new Map<string, number>(),
      action: 'idle',
      actionTimer: 0,
      actionDuration: 0,
      currentMove: null,
      moveHitIds: new Set<number>(),
      comboQueue: null,
      dashTimer: 0,
      dashCooldown: 0,
      invulnTimer: 0,
      parryWindowTimer: 0,
      parryFlashTimer: 0,
      hitstunTimer: 0,
      flashWhiteTimer: 0,
      dropThroughTimer: 0,
      runPhase: 0,
      blockHeld: false,
      downed: false,
      bleedoutTimer: 12,
      reviveProgress: 0,
      pvpWins: 0,
      lastPickupLabel: null,
      lastPickupTimer: 0,
      input: {
        jumpBuffer: 0,
        dashBuffer: 0,
        lightBuffer: 0,
        heavyBuffer: 0,
        specialBuffer: 0,
      },
      rig: createInitialRigState(startX, startY),
    };
  }

  private resetPlayerForPvpRound(p: PlayerEntity, startX: number, facing: 1 | -1): void {
    const startY = this.stage.floorY;
    p.x = startX;
    p.y = startY;
    p.vx = 0;
    p.vy = 0;
    p.facing = facing;
    p.grounded = true;
    p.jumpsLeft = 1 + Math.floor(p.stats.getStat('extraJumps'));
    p.hp = p.stats.getStat('maxHp');
    p.shield = p.stats.getStat('shield');
    p.energy = 0;
    p.action = 'idle';
    p.actionTimer = 0;
    p.actionDuration = 0;
    p.currentMove = null;
    p.moveHitIds.clear();
    p.comboQueue = null;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.invulnTimer = 0.5;
    p.parryWindowTimer = 0;
    p.parryFlashTimer = 0;
    p.hitstunTimer = 0;
    p.flashWhiteTimer = 0;
    p.blockHeld = false;
    p.downed = false;
    p.input = {
      jumpBuffer: 0,
      dashBuffer: 0,
      lightBuffer: 0,
      heavyBuffer: 0,
      specialBuffer: 0,
    };
    p.rig = createInitialRigState(startX, startY);
  }

  private getTeamCurse(): number {
    return this.players.reduce((acc, p) => acc + p.stats.getStat('curse'), 0);
  }

  private setupSurvivalWave(wave: number): void {
    this.waveNumber = wave;
    const isCoop = this.players.length > 1;
    const curseMult = 1 + this.getTeamCurse();
    const queue: EnemyArchetype[] = [];
    const total = Math.round(((isCoop ? 6 : 4) + Math.floor(wave * (isCoop ? 2.4 : 1.8))) * curseMult);

    for (let i = 0; i < total; i++) {
      const r = Math.random();
      if (wave >= 3 && r < 0.22) {
        queue.push('striker');
      } else if (wave >= 2 && r < 0.44) {
        queue.push('brute');
      } else {
        queue.push('rusher');
      }
    }

    if (wave % 5 === 0) {
      queue.push('boss');
    }

    this.waveSpawnQueue = queue;
    this.waveSpawnTimer = 0.4;
    this.reviveDownedAllies(0.4);
    this.spawnFloatingText(
      ARENA_WIDTH * 0.5,
      ARENA_HEIGHT * 0.34,
      wave % 5 === 0 ? `WAVE ${wave} · BOSS` : `WAVE ${wave}`,
      wave % 5 === 0 ? 0xf43f5e : 0x38bdf8,
      38,
    );
  }

  private setupStoryStage(stageNum: number): void {
    this.waveNumber = stageNum;
    this.stage = buildStoryStage(stageNum);
    this.drawStaticArena();

    const isCoop = this.players.length > 1;
    const curseMult = 1 + this.getTeamCurse() * 0.6;
    const count = Math.round((isCoop ? this.stage.enemyCount * 1.4 : this.stage.enemyCount) * curseMult);

    const queue: EnemyArchetype[] = [];
    for (let i = 0; i < count; i++) {
      const r = Math.random();
      if (stageNum >= 2 && r < 0.26) {
        queue.push('striker');
      } else if (r < 0.48) {
        queue.push('brute');
      } else {
        queue.push('rusher');
      }
    }
    if (this.stage.hasBoss) {
      queue.push('boss');
    }

    this.waveSpawnQueue = queue;
    this.waveSpawnTimer = 0.45;
    this.reviveDownedAllies(0.45);

    this.players.forEach((p, idx) => {
      p.x = ARENA_WIDTH * (isCoop ? (idx === 0 ? 0.2 : 0.3) : 0.25);
      p.y = this.stage.floorY;
      p.vx = 0;
      p.vy = 0;
      p.facing = 1;
      p.rig = createInitialRigState(p.x, p.y);
    });

    this.spawnFloatingText(
      ARENA_WIDTH * 0.5,
      ARENA_HEIGHT * 0.32,
      `STAGE ${stageNum} · ${this.stage.title.toUpperCase()}`,
      this.stage.palette.accent,
      34,
    );
  }

  private reviveDownedAllies(hpRatio: number): void {
    for (const p of this.players) {
      if (p.downed) {
        p.downed = false;
        p.reviveProgress = 0;
        p.bleedoutTimer = 12;
        p.hp = Math.max(1, Math.round(p.stats.getStat('maxHp') * hpRatio));
        p.action = 'idle';
        p.invulnTimer = 1.0;
        this.emitRing(p.x, p.y - 30, p.colorOption.neonHex, 60);
      }
    }
  }

  private spawnEnemy(archetype: EnemyArchetype): void {
    const coopScale = this.players.length > 1 ? 1.25 : 1;
    const curse = this.getTeamCurse();
    const scaleFactor = (1 + (this.waveNumber - 1) * 0.14) * coopScale * (1 + curse * 0.5);
    const speedCurse = 1 + Math.min(0.45, curse * 0.25);

    const side = Math.random() < 0.5 ? -1 : 1;
    const spawnX = side < 0 ? 70 + Math.random() * 140 : ARENA_WIDTH - 70 - Math.random() * 140;
    const spawnY = this.stage.floorY - (Math.random() < 0.3 ? 190 : 0);

    let maxHp = 48;
    let damage = 10;
    let speed = 250;
    let poise = 0;
    let scale = 1;
    let color = 0xf87171;
    let glowColor = 0xef4444;
    let name = 'Rusher';

    if (archetype === 'rusher') {
      maxHp = Math.round(44 * scaleFactor);
      damage = Math.round(9 * (1 + (this.waveNumber - 1) * 0.08));
      speed = (295 + Math.min(90, this.waveNumber * 5)) * speedCurse;
      color = 0xfb7185;
      glowColor = 0xf43f5e;
      name = 'Rusher';
    } else if (archetype === 'brute') {
      maxHp = Math.round(105 * scaleFactor);
      damage = Math.round(18 * (1 + (this.waveNumber - 1) * 0.09));
      speed = 165 * speedCurse;
      poise = 1;
      scale = 1.24;
      color = 0xfbbf24;
      glowColor = 0xf59e0b;
      name = 'Brute';
    } else if (archetype === 'striker') {
      maxHp = Math.round(58 * scaleFactor);
      damage = Math.round(13 * (1 + (this.waveNumber - 1) * 0.08));
      speed = 240 * speedCurse;
      scale = 1.02;
      color = 0xc084fc;
      glowColor = 0xa855f7;
      name = 'Striker';
    } else if (archetype === 'boss') {
      maxHp = Math.round(360 * scaleFactor);
      damage = Math.round(24 * (1 + (this.waveNumber - 1) * 0.09));
      speed = 225 * speedCurse;
      poise = 2;
      scale = 1.42;
      color = 0xffffff;
      glowColor = 0xef4444;
      const bossIdx = Math.floor((this.waveNumber - 1) / 3) % BOSS_NAMES.length;
      name = BOSS_NAMES[bossIdx];
    }

    const target = this.getNearestActivePlayer(spawnX, spawnY) ?? this.players[0];
    const enemy: EnemyEntity = {
      id: this.nextEntityId++,
      archetype,
      name,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      facing: spawnX < target.x ? 1 : -1,
      grounded: false,
      hp: maxHp,
      maxHp,
      damage,
      speed,
      poise,
      scale,
      color,
      glowColor,
      action: 'idle',
      actionTimer: 0,
      actionDuration: 0,
      windupTimer: 0,
      windupDuration: 0,
      pendingAttack: null,
      attackCooldown: 0.5 + Math.random() * 0.4,
      hitstunTimer: 0,
      flashWhiteTimer: 0,
      didHitPlayerThisSwing: false,
      runPhase: Math.random() * Math.PI * 2,
      rig: createInitialRigState(spawnX, spawnY),
    };

    this.enemies.push(enemy);
    this.emitSparks(spawnX, spawnY - 30, glowColor, 8, 160);
  }

  private getNearestActivePlayer(x: number, y: number): PlayerEntity | null {
    let best: PlayerEntity | null = null;
    let bestDist = Infinity;
    for (const p of this.players) {
      if (p.downed || p.hp <= 0) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleWindowPointerDown);
    window.addEventListener('blur', this.handleWindowBlur);
    this.app?.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.app?.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleWindowPointerDown);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.app?.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.app?.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private handleWindowPointerDown = (): void => {
    this.audio.unlock();
  };

  private handleWindowBlur = (): void => {
    this.keysDown.clear();
    for (const p of this.players) p.blockHeld = false;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleMouseDown = (e: MouseEvent): void => {
    this.audio.unlock();
    if (this.isOnlineMode) {
      if (this.gameState !== 'PLAYING' || this.onlineLocalPaused) return;
      if (e.button === 0) {
        this.onlinePendingActions.push('light');
        this.flushOnlineInput(true);
      } else if (e.button === 2) {
        this.onlinePendingActions.push('heavy');
        this.flushOnlineInput(true);
      }
      return;
    }

    if (this.gameState !== 'PLAYING' || this.players.length > 1) return;
    const p1 = this.players[0];
    if (!p1) return;
    if (e.button === 0) {
      p1.input.lightBuffer = 0.16;
    } else if (e.button === 2) {
      p1.input.heavyBuffer = 0.16;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    const code = e.code;

    if (this.gameState === 'DRAFT_PICK') {
      if (code === 'Digit1' || code === 'Numpad1') {
        this.selectDraftChoice(0);
      } else if (code === 'Digit2' || code === 'Numpad2') {
        this.selectDraftChoice(1);
      } else if (code === 'Digit3' || code === 'Numpad3') {
        this.selectDraftChoice(2);
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED' || this.onlineLocalPaused) {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }

    if (this.gameState !== 'PLAYING') return;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    const wasDown = this.keysDown.has(code);
    this.keysDown.add(code);
    if (wasDown) return;

    if (this.isOnlineMode) {
      if (this.onlineLocalPaused) return;
      if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') this.onlinePendingActions.push('jump');
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.onlinePendingActions.push('dash');
      if (code === 'KeyJ' || code === 'KeyZ') this.onlinePendingActions.push('light');
      if (code === 'KeyK' || code === 'KeyX') this.onlinePendingActions.push('heavy');
      if (code === 'KeyL' || code === 'KeyC' || code === 'KeyE') this.onlinePendingActions.push('special');
      this.flushOnlineInput(true);
      return;
    }

    const isTwoPlayer = this.players.length > 1;
    const p1 = this.players[0];
    const p2 = this.players[1];

    if (!isTwoPlayer && p1) {
      // Single Player: Full normal controls
      if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') p1.input.jumpBuffer = 0.14;
      if (code === 'ShiftLeft' || code === 'ShiftRight') p1.input.dashBuffer = 0.14;
      if (code === 'KeyJ' || code === 'KeyZ') p1.input.lightBuffer = 0.16;
      if (code === 'KeyK' || code === 'KeyX') p1.input.heavyBuffer = 0.16;
      if (code === 'KeyL' || code === 'KeyC' || code === 'KeyE') p1.input.specialBuffer = 0.16;
      if (code === 'KeyS' || code === 'ArrowDown') p1.parryWindowTimer = 0.19;
    } else if (isTwoPlayer && p1 && p2) {
      // Player 1 stays normal: WASD + Space + LeftShift + J/K/L (plus Z/X/C)
      if (code === 'KeyW' || code === 'Space') p1.input.jumpBuffer = 0.14;
      if (code === 'ShiftLeft') p1.input.dashBuffer = 0.14;
      if (code === 'KeyJ' || code === 'KeyZ') p1.input.lightBuffer = 0.16;
      if (code === 'KeyK' || code === 'KeyX') p1.input.heavyBuffer = 0.16;
      if (code === 'KeyL' || code === 'KeyC') p1.input.specialBuffer = 0.16;
      if (code === 'KeyS') p1.parryWindowTimer = 0.19;

      // Player 2: Arrow keys for move/jump/block + Keypad 1-2-3 for attacks (+ Numpad0 / R-Shift for dash)
      if (code === 'ArrowUp') p2.input.jumpBuffer = 0.14;
      if (code === 'Numpad0' || code === 'ShiftRight' || code === 'NumpadDecimal') {
        p2.input.dashBuffer = 0.14;
      }
      if (code === 'Numpad1' || code === 'NumpadEnd') p2.input.lightBuffer = 0.16;
      if (code === 'Numpad2' || code === 'NumpadArrowDown') p2.input.heavyBuffer = 0.16;
      if (code === 'Numpad3' || code === 'NumpadPageDown') p2.input.specialBuffer = 0.16;
      if (code === 'ArrowDown') p2.parryWindowTimer = 0.19;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
    if (this.isOnlineMode && this.gameState === 'PLAYING') {
      this.flushOnlineInput(false);
    }
  };

  private getPlayerMoveKeys(slot: 1 | 2): { left: boolean; right: boolean; down: boolean } {
    if (this.players.length === 1 || this.isOnlineMode) {
      return {
        left: this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft'),
        right: this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight'),
        down: this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown'),
      };
    }
    if (slot === 1) {
      return {
        left: this.keysDown.has('KeyA'),
        right: this.keysDown.has('KeyD'),
        down: this.keysDown.has('KeyS'),
      };
    }
    return {
      left: this.keysDown.has('ArrowLeft'),
      right: this.keysDown.has('ArrowRight'),
      down: this.keysDown.has('ArrowDown'),
    };
  }

  private tick(rawDt: number): void {
    this.worldTime += rawDt;

    if (this.isOnlineMode) {
      this.tickOnline(rawDt);
      return;
    }

    if (this.gameState === 'TITLE_MENU') {
      this.tickTitleBackdrop(rawDt);
      this.renderFrame(rawDt);
      return;
    }

    if (
      this.gameState === 'PAUSED' ||
      this.gameState === 'GAME_OVER' ||
      this.gameState === 'DRAFT_PICK'
    ) {
      this.renderFrame(0);
      return;
    }

    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      this.timeScale = 0.26;
    } else {
      this.timeScale += (1 - this.timeScale) * Math.min(1, rawDt * 12);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.updateCamera(rawDt);
      this.renderFrame(0);
      return;
    }

    const dt = rawDt * this.timeScale;
    this.elapsedSeconds += dt;
    this.hazardPhase += dt;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    if (this.gameState === 'ROUND_OVER') {
      this.roundOverTimer -= rawDt;
      this.updateRagdolls(dt);
      this.updateParticles(dt);
      this.updateLightningBolts(dt);
      this.updateFloatingLabels(dt);
      this.updateCamera(rawDt);
      this.renderFrame(dt);

      if (this.roundOverTimer <= 0) {
        const p1 = this.players[0];
        const p2 = this.players[1];
        if (p1.pvpWins >= this.pvpRoundsToWin || p2.pvpWins >= this.pvpRoundsToWin) {
          this.finishPvpMatch();
        } else {
          this.pvpRound += 1;
          this.roundWinnerSlot = null;
          this.gameState = 'PLAYING';
          this.ragdolls = [];
          this.enemyProjectiles = [];
          this.playerProjectiles = [];
          this.resetPlayerForPvpRound(p1, ARENA_WIDTH * 0.24, 1);
          this.resetPlayerForPvpRound(p2, ARENA_WIDTH * 0.76, -1);
          this.callbacks.onStateChange('PLAYING');
          this.spawnFloatingText(
            ARENA_WIDTH * 0.5,
            ARENA_HEIGHT * 0.34,
            `ROUND ${this.pvpRound} · FIGHT`,
            this.stage.palette.accent,
            38,
          );
          this.pushHudSnapshot();
        }
      }
      return;
    }

    if (this.gameState === 'STAGE_CLEAR') {
      this.stageClearTimer -= rawDt;
      this.updateParticles(dt);
      this.updateLightningBolts(dt);
      this.updateRagdolls(dt);
      this.updateFloatingLabels(dt);
      this.updateCamera(rawDt);
      this.renderFrame(dt);
      if (this.stageClearTimer <= 0) {
        this.gameState = 'PLAYING';
        this.callbacks.onStateChange('PLAYING');
        this.setupStoryStage(this.waveNumber + 1);
      }
      this.hudSyncAccumulator += rawDt;
      if (this.hudSyncAccumulator >= 0.05) {
        this.hudSyncAccumulator = 0;
        this.pushHudSnapshot();
      }
      return;
    }

    if (this.mode !== 'pvp') {
      this.updateSpawning(dt);
    }
    for (const p of this.players) {
      this.updatePlayer(p, dt);
    }
    if (this.players.length > 1 && this.mode !== 'pvp') {
      this.updateCoopRevive(dt);
    }
    this.updateEnemies(dt);
    this.updateEnemyProjectiles(dt);
    this.updatePlayerProjectiles(dt);
    this.updateHazards(dt);
    this.updatePickups(dt);
    this.updateRagdolls(dt);
    this.updateParticles(dt);
    this.updateLightningBolts(dt);
    this.updateAfterimages(dt);
    this.updateFloatingLabels(dt);
    this.updateCamera(rawDt);

    this.renderFrame(dt);

    this.hudSyncAccumulator += rawDt;
    if (this.hudSyncAccumulator >= 0.05) {
      this.hudSyncAccumulator = 0;
      this.pushHudSnapshot();
    }
  }

  private tickTitleBackdrop(dt: number): void {
    if (Math.random() < dt * 7) {
      this.particles.push({
        x: Math.random() * ARENA_WIDTH,
        y: ARENA_HEIGHT - 60,
        vx: (Math.random() - 0.5) * 24,
        vy: -25 - Math.random() * 40,
        size: 1.5 + Math.random() * 2,
        color: this.stage.palette.accent,
        life: 2.5,
        maxLife: 2.5,
        gravity: 0,
        kind: 'spark',
      });
    }
    this.updateParticles(dt);
    this.updateCamera(dt);
  }

  private updateSpawning(dt: number): void {
    if (this.waveSpawnQueue.length > 0) {
      this.waveSpawnTimer -= dt;
      const curse = this.getTeamCurse();
      const maxActive = Math.min(12, (this.players.length > 1 ? 4 : 3) + Math.floor(this.waveNumber * 0.65 + curse * 2));
      if (this.waveSpawnTimer <= 0 && this.enemies.length < maxActive) {
        const nextType = this.waveSpawnQueue.shift()!;
        this.spawnEnemy(nextType);
        this.waveSpawnTimer = nextType === 'boss' ? 1.2 : Math.max(0.38, 1.0 - this.waveNumber * 0.03);
      }
      return;
    }

    if (this.enemies.length === 0) {
      if (this.mode === 'survival' || this.mode === 'coop_survival') {
        this.setupSurvivalWave(this.waveNumber + 1);
      } else if (this.gameState === 'PLAYING') {
        this.gameState = 'STAGE_CLEAR';
        this.stageClearTimer = 1.9;
        this.audio.playStageClear();
        this.callbacks.onStateChange('STAGE_CLEAR');
        this.reviveDownedAllies(0.45);
        for (const p of this.players) {
          const maxHp = p.stats.getStat('maxHp');
          const healAmt = Math.round(maxHp * 0.2);
          p.hp = Math.min(maxHp, p.hp + healAmt);
          this.fireTriggers(p, 'onStageClear', p.x, p.y - 34);
        }
        this.spawnFloatingText(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.42, 'STAGE CLEAR +20% HP', 0x10b981, 30);
        this.pushHudSnapshot();
      }
    }
  }

  private updateCoopRevive(dt: number): void {
    const p1 = this.players[0];
    const p2 = this.players[1];
    if (!p1 || !p2) return;

    const pairs: [PlayerEntity, PlayerEntity][] = [
      [p1, p2],
      [p2, p1],
    ];

    for (const [downedP, helper] of pairs) {
      if (!downedP.downed) continue;

      downedP.bleedoutTimer -= dt;
      if (!helper.downed && Math.hypot(helper.x - downedP.x, helper.y - downedP.y) < 82) {
        downedP.reviveProgress += dt / 1.5;
        if (downedP.reviveProgress >= 1) {
          downedP.downed = false;
          downedP.reviveProgress = 0;
          downedP.bleedoutTimer = 12;
          downedP.hp = Math.round(downedP.stats.getStat('maxHp') * 0.45);
          downedP.action = 'idle';
          downedP.invulnTimer = 1.2;
          this.audio.playPickup('maxhp');
          this.emitRing(downedP.x, downedP.y - 26, downedP.colorOption.neonHex, 78);
          this.spawnFloatingText(downedP.x, downedP.y - 72, `P${downedP.slot} REVIVED!`, downedP.colorOption.neonHex, 28);
        }
      } else {
        downedP.reviveProgress = Math.max(0, downedP.reviveProgress - dt * 0.4);
      }

      if (downedP.bleedoutTimer <= 0) {
        this.triggerGameOver();
        return;
      }
    }
  }

  private updatePlayer(p: PlayerEntity, dt: number): void {
    if (p.lastPickupTimer > 0) {
      p.lastPickupTimer -= dt;
      if (p.lastPickupTimer <= 0) p.lastPickupLabel = null;
    }

    if (p.downed) {
      p.action = 'downed';
      p.vx *= Math.pow(0.01, dt);
      p.blockHeld = false;
      this.applyPhysics(p, dt, false);
      return;
    }

    // Passive HP Regen & Shield Buffer Recharge
    const maxHp = p.stats.getStat('maxHp');
    const regen = p.stats.getStat('hpRegen');
    if (regen > 0 && p.hp < maxHp) {
      p.hp = Math.min(maxHp, p.hp + regen * dt);
    }

    p.timeSinceDamage += dt;
    const maxShield = p.stats.getStat('shield');
    if (maxShield > 0 && p.timeSinceDamage >= 3.2 && p.shield < maxShield) {
      p.shield = Math.min(maxShield, p.shield + Math.max(8, maxShield * 0.25) * dt);
    }

    if (p.input.jumpBuffer > 0) p.input.jumpBuffer -= dt;
    if (p.input.dashBuffer > 0) p.input.dashBuffer -= dt;
    if (p.input.lightBuffer > 0) p.input.lightBuffer -= dt;
    if (p.input.heavyBuffer > 0) p.input.heavyBuffer -= dt;
    if (p.input.specialBuffer > 0) p.input.specialBuffer -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.parryWindowTimer > 0) p.parryWindowTimer -= dt;
    if (p.parryFlashTimer > 0) p.parryFlashTimer -= dt;
    if (p.flashWhiteTimer > 0) p.flashWhiteTimer -= dt;
    if (p.dropThroughTimer > 0) p.dropThroughTimer -= dt;

    const moveKeys = this.getPlayerMoveKeys(p.slot);
    const moveDir = (moveKeys.right ? 1 : 0) - (moveKeys.left ? 1 : 0);
    const downHeld = moveKeys.down;

    if (p.hitstunTimer > 0) {
      p.hitstunTimer -= dt;
      p.action = 'hitstun';
      p.blockHeld = false;
      this.applyPhysics(p, dt, false);
      return;
    }

    const moveSpeed = p.stats.getStat('moveSpeed');
    const atkSpeed = Math.max(0.5, p.stats.getStat('attackSpeed'));

    // Dash
    if (
      p.input.dashBuffer > 0 &&
      p.dashCooldown <= 0 &&
      p.action !== 'dash' &&
      p.action !== 'special'
    ) {
      p.input.dashBuffer = 0;
      const dir = moveDir !== 0 ? (moveDir as 1 | -1) : p.facing;
      p.facing = dir;
      p.action = 'dash';
      p.actionTimer = 0;
      p.actionDuration = 0.19;
      p.dashTimer = 0.19;
      p.dashCooldown = 0.42;
      p.invulnTimer = 0.21;
      p.currentMove = null;
      p.comboQueue = null;
      p.blockHeld = false;
      p.vx = dir * (moveSpeed * 2.13);
      p.vy = 0;
      this.audio.playDash();
      this.emitDust(p.x, p.y, -dir);
      this.fireTriggers(p, 'onDash', p.x, p.y - 32);
    }

    if (p.action === 'dash') {
      p.actionTimer += dt;
      if (Math.random() < 0.75) {
        this.afterimages.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          life: 0.18,
          maxLife: 0.18,
          color: p.colorOption.neonHex,
        });
      }
      if (p.actionTimer >= p.actionDuration) {
        p.action = p.grounded ? 'idle' : 'fall';
        p.vx *= 0.45;
      }
      this.applyPhysics(p, dt, false);
      return;
    }

    // Special Attack
    if (p.input.specialBuffer > 0 && p.energy >= p.maxEnergy && p.action !== 'special') {
      p.input.specialBuffer = 0;
      p.energy = 0;
      p.blockHeld = false;
      this.startPlayerAttack(p, 'special');
      p.invulnTimer = 0.45;
      p.vx = 0;
      p.vy = Math.min(0, p.vy);
      this.audio.playSpecial();
      const sizeScale = p.stats.getStat('size');
      this.emitRing(p.x, p.y - 36, p.colorOption.neonHex, 255 * sizeScale);
      this.emitSparks(p.x, p.y - 36, p.colorOption.softHex, 24, 420);
      this.addCameraShake(0, 12);
      this.spawnPlayerProjectiles(p, 1.5);
    }

    // Air Slam
    const wantAirSlam =
      !p.grounded &&
      p.action !== 'airSlam' &&
      p.action !== 'special' &&
      (p.input.heavyBuffer > 0 || (downHeld && p.input.lightBuffer > 0));

    if (wantAirSlam) {
      p.input.heavyBuffer = 0;
      p.input.lightBuffer = 0;
      p.blockHeld = false;
      this.startPlayerAttack(p, 'airSlam');
      p.vx *= 0.35;
      p.vy = 940;
      this.audio.playWhoosh(0.85, 0.32);
    }

    // Heavy Launcher
    if (
      p.input.heavyBuffer > 0 &&
      p.grounded &&
      p.action !== 'heavy' &&
      p.action !== 'special'
    ) {
      p.input.heavyBuffer = 0;
      p.blockHeld = false;
      if (moveDir !== 0) p.facing = moveDir as 1 | -1;
      this.startPlayerAttack(p, 'heavy');
      this.audio.playWhoosh(0.8, 0.3);
      this.spawnPlayerProjectiles(p, 1.0);
    }

    // Light 3-hit Combo
    if (p.input.lightBuffer > 0 && p.action !== 'special' && p.action !== 'airSlam') {
      const startupScaled = (p.currentMove?.startup ?? 0.06) / atkSpeed;
      if (!isAttackAction(p.action)) {
        p.input.lightBuffer = 0;
        p.blockHeld = false;
        if (moveDir !== 0) p.facing = moveDir as 1 | -1;
        this.startPlayerAttack(p, 'light1');
        this.audio.playWhoosh(1.2, 0.24);
      } else if (p.action === 'light1' && p.actionTimer > startupScaled) {
        p.input.lightBuffer = 0;
        p.comboQueue = 'light2';
      } else if (p.action === 'light2' && p.actionTimer > startupScaled) {
        p.input.lightBuffer = 0;
        p.comboQueue = 'light3';
      }
    }

    // Active attack execution
    if (isAttackAction(p.action) && p.currentMove) {
      const m = p.currentMove;
      p.actionTimer += dt;

      if (p.action === 'airSlam') {
        p.vy = 960;
        this.afterimages.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          life: 0.12,
          maxLife: 0.12,
          color: p.colorOption.neonHex,
        });
        if (p.grounded) {
          this.performMoveHitbox(p, m, true);
          this.emitRing(p.x, p.y - 6, p.colorOption.neonHex, 175 * p.stats.getStat('size'));
          this.emitDust(p.x, p.y, 1);
          this.emitDust(p.x, p.y, -1);
          this.addCameraShake(0, 10);
          this.audio.playImpact(true, false);
          this.spawnPlayerProjectiles(p, 1.1);
          p.action = 'idle';
          p.currentMove = null;
        } else {
          this.applyPhysics(p, dt, false);
          return;
        }
      } else {
        const activeStart = m.startup / atkSpeed;
        const activeEnd = (m.startup + m.active) / atkSpeed;

        if (p.actionTimer >= activeStart && p.actionTimer <= activeEnd) {
          this.performMoveHitbox(p, m, false);
        }

        if (p.actionTimer < activeStart + 0.04) {
          p.vx = p.facing * m.lungeVx;
        } else {
          p.vx *= Math.pow(0.02, dt);
        }

        if (p.actionTimer >= activeEnd && p.comboQueue) {
          const next = p.comboQueue;
          p.comboQueue = null;
          if (moveDir !== 0) p.facing = moveDir as 1 | -1;
          this.startPlayerAttack(p, next);
          this.audio.playWhoosh(next === 'light3' ? 0.92 : 1.15, 0.28);
          if (next === 'light3') {
            this.spawnPlayerProjectiles(p, 0.9);
          }
          this.applyPhysics(p, dt, false);
          return;
        }

        if (p.actionTimer >= p.actionDuration) {
          p.action = p.grounded ? 'idle' : 'fall';
          p.currentMove = null;
          p.comboQueue = null;
        } else {
          this.applyPhysics(p, dt, false);
          return;
        }
      }
    }

    // Block / Parry
    p.blockHeld = downHeld && p.grounded;
    if (p.blockHeld) {
      p.action = 'block';
      p.vx *= Math.pow(0.005, dt);
      if (p.input.jumpBuffer > 0 && p.y < this.stage.floorY - 8) {
        p.input.jumpBuffer = 0;
        p.dropThroughTimer = 0.22;
        p.grounded = false;
        p.y += 4;
      }
      this.applyPhysics(p, dt, true);
      return;
    }

    // Horizontal Movement
    const targetVx = moveDir * moveSpeed;
    const accel = p.grounded ? 26 : 16;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
    if (moveDir !== 0) {
      p.facing = moveDir as 1 | -1;
    }

    // Jump / Double-Jump / Extra Jumps
    if (p.input.jumpBuffer > 0 && p.jumpsLeft > 0) {
      const isAirJump = !p.grounded;
      p.input.jumpBuffer = 0;
      p.vy = isAirJump ? -620 : -670;
      p.grounded = false;
      p.jumpsLeft -= 1;
      this.audio.playJump(isAirJump);
      this.emitDust(p.x, p.y, 1);
      this.emitDust(p.x, p.y, -1);
      if (isAirJump) {
        this.emitRing(p.x, p.y, p.colorOption.neonHex, 42);
      }
    }

    const wasGrounded = p.grounded;
    this.applyPhysics(p, dt, downHeld);
    if (!wasGrounded && p.grounded) {
      this.audio.playLand();
      this.emitDust(p.x, p.y, 1);
      this.emitDust(p.x, p.y, -1);
    }

    if (!p.grounded) {
      p.action = p.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(p.vx) > 35 && moveDir !== 0) {
      p.action = 'run';
      p.runPhase += dt * (Math.abs(p.vx) / 36);
    } else {
      p.action = 'idle';
    }
  }

  private startPlayerAttack(
    p: PlayerEntity,
    id: 'light1' | 'light2' | 'light3' | 'heavy' | 'airSlam' | 'special',
  ): void {
    const move = PLAYER_MOVES[id];
    const atkSpeed = Math.max(0.5, p.stats.getStat('attackSpeed'));
    p.action = id;
    p.actionTimer = 0;
    p.actionDuration = (move.startup + move.active + move.recovery) / atkSpeed;
    p.currentMove = move;
    p.moveHitIds.clear();
    p.comboQueue = null;
  }

  private spawnPlayerProjectiles(p: PlayerEntity, dmgMult: number): void {
    const count = Math.floor(p.stats.getStat('projectileCount'));
    if (count <= 0) return;

    const speed = p.stats.getStat('projectileSpeed');
    const bounces = Math.floor(p.stats.getStat('projectileBounces'));
    const sizeMult = p.stats.getStat('size');
    const baseDmg = Math.max(4, Math.round(p.stats.getStat('damage') * 0.72 * dmgMult));

    for (let i = 0; i < count; i++) {
      const spreadAngle = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * 0.36;
      const dir = p.facing;
      this.playerProjectiles.push({
        ownerSlot: p.slot,
        x: p.x + dir * 26,
        y: p.y - 36,
        vx: Math.cos(spreadAngle) * speed * dir,
        vy: Math.sin(spreadAngle) * speed,
        damage: baseDmg,
        color: p.colorOption.neonHex,
        life: 1.5 * p.stats.getStat('duration'),
        radius: 14 * sizeMult,
        bouncesLeft: bounces,
        hitIds: new Set<number>(),
      });
    }
  }

  private performMoveHitbox(attacker: PlayerEntity, move: MoveSpec, forceArea: boolean): void {
    const sizeScale = attacker.stats.getStat('size');
    const hitCenterX = attacker.x + (move.isArea || forceArea ? 0 : attacker.facing * move.offsetX * sizeScale);
    const hitCenterY = attacker.y + move.offsetY;
    const rx = move.rangeX * sizeScale;
    const ry = move.rangeY * sizeScale;

    if (this.mode === 'pvp') {
      for (const defender of this.players) {
        if (defender.id === attacker.id || attacker.moveHitIds.has(defender.id)) continue;
        const dx = Math.abs(defender.x - hitCenterX);
        const dy = Math.abs((defender.y - 34) - hitCenterY);
        if (dx <= rx + 20 && dy <= ry + 26) {
          attacker.moveHitIds.add(defender.id);
          this.applyHitToPvpPlayer(attacker, defender, move);
        }
      }
      return;
    }

    for (const e of [...this.enemies]) {
      if (e.hp <= 0 || attacker.moveHitIds.has(e.id)) continue;
      const dx = Math.abs(e.x - hitCenterX);
      const dy = Math.abs((e.y - 34 * e.scale) - hitCenterY);
      if (dx <= rx + 20 * e.scale && dy <= ry + 26 * e.scale) {
        attacker.moveHitIds.add(e.id);
        this.applyHitToEnemy(attacker, e, move);
      }
    }
  }

  private applyHitToPvpPlayer(attacker: PlayerEntity, defender: PlayerEntity, move: MoveSpec): void {
    if (defender.invulnTimer > 0 || this.gameState !== 'PLAYING') return;

    const dir = defender.x >= attacker.x ? 1 : -1;

    if (defender.parryWindowTimer > 0) {
      defender.parryWindowTimer = 0;
      defender.parryFlashTimer = 0.35;
      defender.invulnTimer = 0.32;
      defender.energy = Math.min(defender.maxEnergy, defender.energy + 35);

      attacker.hitstunTimer = 0.72;
      attacker.action = 'hitstun';
      attacker.currentMove = null;
      attacker.vx = -dir * 260;

      this.hitstopTimer = 0.085;
      this.audio.playParry();
      this.emitRing(defender.x + defender.facing * 18, defender.y - 36, 0xfbbf24, 95);
      this.emitSparks(defender.x + defender.facing * 18, defender.y - 36, 0xfef08a, 18, 360);
      this.spawnFloatingText(defender.x, defender.y - 84, 'PARRY!', 0xfbbf24, 32);
      return;
    }

    const { damage, isCrit, isOvercrit } = attacker.stats.rollCrit(move.damageMult);
    const blocked = defender.blockHeld;
    const dr = defender.stats.getDamageReduction();
    let finalDmg = damage * (1 - dr);
    if (blocked) finalDmg *= 0.25;
    finalDmg = Math.max(1, Math.round(finalDmg));

    defender.hp = Math.max(0, defender.hp - finalDmg);
    defender.flashWhiteTimer = 0.095;
    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + move.energyGain);
    defender.energy = Math.min(defender.maxEnergy, defender.energy + 6);

    const impactX = (attacker.x + defender.x) * 0.5;
    const impactY = defender.y - 36;

    if (blocked) {
      this.audio.playBlock();
      defender.vx = dir * move.knockbackX * 0.45;
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
      this.emitSparks(impactX, impactY, defender.colorOption.neonHex, 8, 210);
      this.spawnFloatingText(defender.x, defender.y - 76, `BLOCK -${finalDmg}`, defender.colorOption.softHex, 22);
    } else {
      const isHeavy = move.damageMult >= 1.4 || isCrit;
      this.hitstopTimer = Math.max(this.hitstopTimer, isCrit ? move.hitstop * 1.2 : move.hitstop);
      this.audio.playImpact(isHeavy, isCrit);
      this.addCameraShake(dir * (isHeavy ? 9 : 4.5), isHeavy ? 5 : 2.5);

      const kbMult = attacker.stats.getStat('knockback');
      defender.vx = dir * move.knockbackX * 0.85 * kbMult;
      defender.vy = move.knockbackY * 0.85;
      if (defender.vy < -80) defender.grounded = false;
      defender.hitstunTimer = move.launches ? 0.4 : 0.24;
      defender.action = 'hitstun';
      defender.currentMove = null;

      this.emitSparks(impactX, impactY, isCrit ? 0xfbbf24 : attacker.colorOption.neonHex, isHeavy ? 14 : 8, isHeavy ? 340 : 220);
      this.emitInk(impactX, impactY, defender.colorOption.neonHex, isHeavy ? 9 : 5);
      if (isHeavy) {
        this.emitRing(impactX, impactY, isCrit ? 0xfbbf24 : attacker.colorOption.neonHex, 56);
      }
      this.spawnFloatingText(
        defender.x,
        defender.y - 74,
        isOvercrit ? `${finalDmg}!!` : isCrit ? `${finalDmg}!` : `${finalDmg}`,
        isCrit ? 0xfbbf24 : attacker.colorOption.softHex,
        isCrit ? 30 : 24,
      );
    }

    if (defender.hp <= 0) {
      this.handlePvpRoundKO(attacker, defender, dir * move.knockbackX * 1.15, move.knockbackY - 140);
    }
  }

  private handlePvpRoundKO(
    winner: PlayerEntity,
    loser: PlayerEntity,
    impulseVx: number,
    impulseVy: number,
  ): void {
    winner.pvpWins += 1;
    this.roundWinnerSlot = winner.slot;
    this.gameState = 'ROUND_OVER';
    this.roundOverTimer = 2.2;
    this.slowMoTimer = 0.65;
    this.addCameraShake(impulseVx > 0 ? 14 : -14, 9);

    this.ragdolls.push(
      new VerletRagdoll(loser.rig, impulseVx, impulseVy, loser.colorOption.neonHex, 3.4, 1),
    );
    this.emitRing(loser.x, loser.y - 34, winner.colorOption.neonHex, 145);
    this.emitInk(loser.x, loser.y - 34, loser.colorOption.neonHex, 18);
    this.audio.playStageClear();

    this.callbacks.onStateChange('ROUND_OVER');
    this.pushHudSnapshot();
  }

  private finishPvpMatch(): void {
    this.gameState = 'GAME_OVER';
    const p1 = this.players[0];
    const p2 = this.players[1];
    const winnerSlot: 1 | 2 = p1.pvpWins >= p2.pvpWins ? 1 : 2;
    this.callbacks.onStateChange('GAME_OVER');
    this.pushHudSnapshot();
    this.callbacks.onGameOver({
      mode: 'pvp',
      kills: 0,
      score: Math.max(p1.pvpWins, p2.pvpWins),
      maxCombo: 0,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      waveOrStage: this.pvpRound,
      stageTitle: this.stage.title,
      finalDamage: Math.round(p1.stats.getStat('damage')),
      finalMaxHp: Math.round(p1.stats.getStat('maxHp')),
      finalArmorPct: Math.round(p1.stats.getDamageReduction() * 100),
      isNewBestScore: false,
      isNewBestProgress: false,
      pvpWinnerSlot: winnerSlot,
      pvpWins: [p1.pvpWins, p2.pvpWins],
      p1ColorName: p1.colorOption.name,
      p2ColorName: p2.colorOption.name,
    });
  }

  private applyHitToEnemy(attacker: PlayerEntity, e: EnemyEntity, move: MoveSpec): void {
    const { damage: rawDmg, isCrit, isOvercrit } = attacker.stats.rollCrit(move.damageMult);
    const isElite = e.archetype === 'brute' || e.archetype === 'boss';
    const eliteMult = isElite ? attacker.stats.getStat('eliteDamage') : 1;
    const damage = Math.max(1, Math.round(rawDmg * eliteMult));

    e.hp -= damage;
    e.flashWhiteTimer = 0.085;

    // Lifesteal roll
    const lsHeal = attacker.stats.rollLifestealHeal();
    if (lsHeal > 0) {
      attacker.hp = Math.min(attacker.stats.getStat('maxHp'), attacker.hp + lsHeal);
    }

    const dir = e.x >= attacker.x ? 1 : -1;
    const kbMult = attacker.stats.getStat('knockback');
    const kbScale = (e.archetype === 'boss' ? 0.35 : e.archetype === 'brute' ? 0.55 : 1) * kbMult;
    e.vx = dir * move.knockbackX * kbScale;

    if (move.launches || e.poise === 0) {
      e.vy = move.knockbackY * (e.archetype === 'boss' ? 0.45 : 1);
      if (e.vy < -100) e.grounded = false;
      e.hitstunTimer = (move.launches ? 0.42 : 0.28) * attacker.stats.getStat('duration');
      e.windupTimer = 0;
      e.pendingAttack = null;
      e.action = 'hitstun';
    }

    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + move.energyGain);
    this.combo += 1;
    this.comboTimer = this.maxComboDuration;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.score += Math.round(damage * (1 + this.combo * 0.08));

    const isHeavy = move.damageMult >= 1.4 || isCrit;
    this.hitstopTimer = Math.max(this.hitstopTimer, isCrit ? move.hitstop * 1.25 : move.hitstop);
    this.audio.playImpact(isHeavy, isCrit);
    this.addCameraShake(dir * (isHeavy ? 9 : 4.5), isHeavy ? 5 : 2.5);

    const impactX = (attacker.x + e.x) * 0.5;
    const impactY = e.y - 36 * e.scale;
    this.emitSparks(impactX, impactY, isCrit ? 0xfbbf24 : attacker.colorOption.neonHex, isHeavy ? 14 : 8, isHeavy ? 340 : 220);
    this.emitInk(impactX, impactY, e.color, isHeavy ? 9 : 5);
    if (isHeavy) {
      this.emitRing(impactX, impactY, isCrit ? 0xfbbf24 : 0xffffff, 52 * attacker.stats.getStat('size'));
    }

    this.spawnFloatingText(
      e.x + (Math.random() - 0.5) * 18,
      e.y - 68 * e.scale,
      isOvercrit ? `${damage}!!` : isCrit ? `${damage}!` : `${damage}`,
      isCrit ? 0xfbbf24 : 0xffffff,
      isOvercrit ? 34 : isCrit ? 30 : 23,
    );

    this.fireTriggers(attacker, 'onHit', e.x, e.y - 36, e);
    if (isCrit) {
      this.fireTriggers(attacker, 'onCrit', e.x, e.y - 36, e);
    }

    if (e.hp <= 0) {
      this.killEnemy(attacker, e, dir * move.knockbackX * 1.1, move.knockbackY - 120);
    }
  }

  private fireTriggers(
    p: PlayerEntity,
    event: TriggerEvent,
    originX: number,
    originY: number,
    primaryTarget?: EnemyEntity,
  ): void {
    if (p.triggers.length === 0 || this.mode === 'pvp') return;
    const luck = p.stats.getStat('luck');
    const sizeScale = p.stats.getStat('size');

    for (let i = 0; i < p.triggers.length; i++) {
      const trig = p.triggers[i];
      if (trig.event !== event) continue;

      const key = `${event}_${trig.actionId}_${i}`;
      const readyAt = p.triggerCooldowns.get(key) ?? 0;
      if (this.worldTime * 1000 < readyAt) continue;

      const effectiveChance = trig.luckyProc
        ? Math.min(1, trig.chance * (1 + luck * 0.5))
        : trig.chance;
      if (Math.random() > effectiveChance) continue;

      p.triggerCooldowns.set(key, this.worldTime * 1000 + (trig.cooldownMs ?? 120));

      if (trig.actionId === 'spawn_shockwave') {
        const radius = (trig.params.radius ?? 140) * sizeScale;
        const dmg = Math.max(4, Math.round(p.stats.getStat('damage') * (trig.params.damageRatio ?? 1.0)));
        this.emitRing(originX, originY, p.colorOption.neonHex, radius);
        this.audio.playImpact(true, false);
        for (const e of [...this.enemies]) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - originX, (e.y - 32) - originY) <= radius) {
            e.hp -= dmg;
            e.flashWhiteTimer = 0.08;
            e.vx = (e.x >= originX ? 1 : -1) * 260;
            this.spawnFloatingText(e.x, e.y - 70, `${dmg}`, p.colorOption.softHex, 22);
            if (e.hp <= 0) {
              this.killEnemy(p, e, e.vx, -180);
            }
          }
        }
      } else if (trig.actionId === 'chain_lightning') {
        const bounces = Math.floor(trig.params.bounces ?? 3);
        const dmg = Math.max(4, Math.round(p.stats.getStat('damage') * (trig.params.damageRatio ?? 0.65)));
        this.audio.playZap();
        const hitSet = new Set<number>();
        if (primaryTarget) hitSet.add(primaryTarget.id);
        let curX = originX;
        let curY = originY;

        for (let b = 0; b < bounces; b++) {
          let nearest: EnemyEntity | null = null;
          let bestD = 340 * sizeScale;
          for (const e of this.enemies) {
            if (hitSet.has(e.id) || e.hp <= 0) continue;
            const d = Math.hypot(e.x - curX, (e.y - 34) - curY);
            if (d < bestD) {
              bestD = d;
              nearest = e;
            }
          }
          if (!nearest) break;

          hitSet.add(nearest.id);
          const nx = nearest.x;
          const ny = nearest.y - 34;
          this.emitLightningBolt(curX, curY, nx, ny, 0x38bdf8);
          nearest.hp -= dmg;
          nearest.flashWhiteTimer = 0.08;
          this.emitSparks(nx, ny, 0x38bdf8, 6, 200);
          this.spawnFloatingText(nx, ny - 34, `${dmg}`, 0x7dd3fc, 22);
          if (nearest.hp <= 0) {
            this.killEnemy(p, nearest, (nx >= curX ? 1 : -1) * 220, -140);
          }
          curX = nx;
          curY = ny;
        }
      } else if (trig.actionId === 'burst_nova') {
        const radius = (trig.params.radius ?? 115) * sizeScale;
        const dmg = Math.max(4, Math.round(p.stats.getStat('damage') * (trig.params.damageRatio ?? 0.8)));
        const eg = trig.params.energyGain ?? 10;
        p.energy = Math.min(p.maxEnergy, p.energy + eg);
        this.emitRing(originX, originY, 0xf43f5e, radius);
        this.emitSparks(originX, originY, 0xf43f5e, 12, 260);
        for (const e of [...this.enemies]) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - originX, (e.y - 32) - originY) <= radius) {
            e.hp -= dmg;
            e.flashWhiteTimer = 0.08;
            this.spawnFloatingText(e.x, e.y - 68, `${dmg}`, 0xfda4af, 22);
            if (e.hp <= 0) {
              this.killEnemy(p, e, 160, -160);
            }
          }
        }
      }
    }
  }

  private emitLightningBolt(x1: number, y1: number, x2: number, y2: number, color: number): void {
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    const steps = 5;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningBolts.push({ points: pts, color, life: 0.16, maxLife: 0.16 });
  }

  private killEnemy(killer: PlayerEntity, e: EnemyEntity, impulseVx: number, impulseVy: number): void {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    this.kills += 1;
    const killBonus =
      e.archetype === 'boss' ? 1200 : e.archetype === 'brute' ? 280 : e.archetype === 'striker' ? 200 : 120;
    this.score += Math.round(killBonus * (1 + this.getTeamCurse() * 0.4));

    this.ragdolls.push(
      new VerletRagdoll(e.rig, impulseVx, impulseVy, e.color, e.archetype === 'brute' ? 4.5 : 3.2, e.scale),
    );

    this.emitInk(e.x, e.y - 32 * e.scale, e.glowColor, e.archetype === 'boss' ? 22 : 12);
    this.emitRing(e.x, e.y - 32 * e.scale, e.glowColor, e.archetype === 'boss' ? 145 : 64);

    this.fireTriggers(killer, 'onKill', e.x, e.y - 32 * e.scale);

    const isFinalStoryKill =
      (this.mode === 'story' || this.mode === 'coop_story' || this.isRoguelikeMode()) &&
      this.enemies.length === 0 &&
      this.waveSpawnQueue.length === 0;
    if (e.archetype === 'boss' || isFinalStoryKill) {
      this.slowMoTimer = 0.48;
      this.addCameraShake(impulseVx > 0 ? 12 : -12, 8);
    }

    this.maybeSpawnDrop(e);
  }

  private maybeSpawnDrop(e: EnemyEntity): void {
    // In Roguelike mode, every enemy drops XP orbs!
    if (this.isRoguelikeMode()) {
      const xpOrbCount = e.archetype === 'boss' ? 5 : e.archetype === 'brute' ? 2 : 1;
      const xpPerOrb = e.archetype === 'boss' ? 35 : e.archetype === 'brute' ? 22 : 16;
      for (let i = 0; i < xpOrbCount; i++) {
        this.spawnPickup('xp', e.x + (Math.random() - 0.5) * 32, e.y - 24, xpPerOrb);
      }
    }

    if (e.archetype === 'boss') {
      this.spawnPickup('maxhp', e.x - 24, e.y - 26, 15);
      this.spawnPickup('dmg', e.x + 24, e.y - 26, 3);
      this.spawnPickup('heal', e.x, e.y - 42, 0.28);
      return;
    }

    const dropChance = e.archetype === 'brute' ? 0.85 : e.archetype === 'striker' ? 0.45 : 0.32;
    if (Math.random() > dropChance) return;

    const anyLowHp = this.players.some((p) => !p.downed && p.hp < p.stats.getStat('maxHp') * 0.45);
    const lowHpBias = anyLowHp ? 0.46 : 0.28;
    const roll = Math.random();
    let type: PickupType = 'heal';
    if (roll < lowHpBias) {
      type = 'heal';
    } else if (roll < lowHpBias + 0.24) {
      type = 'dmg';
    } else if (roll < lowHpBias + 0.48) {
      type = 'armor';
    } else {
      type = 'maxhp';
    }

    this.spawnPickup(type, e.x, e.y - 26, 0);
  }

  private spawnPickup(type: PickupType, x: number, y: number, value = 0): void {
    this.pickups.push({
      id: this.nextEntityId++,
      type,
      value,
      x,
      y,
      vx: (Math.random() - 0.5) * 120,
      vy: -240 - Math.random() * 80,
      age: 0,
      life: 16,
    });
  }

  private updateEnemies(dt: number): void {
    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      if (e.flashWhiteTimer > 0) e.flashWhiteTimer -= dt;
      if (e.attackCooldown > 0) e.attackCooldown -= dt;

      if (e.hitstunTimer > 0) {
        e.hitstunTimer -= dt;
        e.action = 'hitstun';
        this.applyPhysics(e, dt, false);
        continue;
      }

      const target = this.getNearestActivePlayer(e.x, e.y);
      if (!target) {
        e.action = 'idle';
        e.vx *= Math.pow(0.05, dt);
        this.applyPhysics(e, dt, false);
        continue;
      }

      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const absDx = Math.abs(dx);
      const dirToPlayer: 1 | -1 = dx >= 0 ? 1 : -1;

      if (e.windupTimer > 0 && e.pendingAttack) {
        e.windupTimer -= dt;
        e.action = 'windup';
        e.vx *= Math.pow(0.02, dt);

        if (e.windupTimer <= 0) {
          const atk = e.pendingAttack;
          e.pendingAttack = null;
          e.didHitPlayerThisSwing = false;

          if (atk === 'bolt') {
            this.enemyProjectiles.push({
              x: e.x + e.facing * 26,
              y: e.y - 36,
              vx: e.facing * 560,
              vy: 0,
              damage: e.damage,
              color: e.glowColor,
              life: 2.0,
              radius: 7,
            });
            this.audio.playWhoosh(1.5, 0.2);
            e.action = 'light2';
            e.actionTimer = 0;
            e.actionDuration = 0.28;
            e.attackCooldown = 1.45;
          } else if (atk === 'lunge') {
            e.vx = e.facing * 620;
            e.action = 'light2';
            e.actionTimer = 0;
            e.actionDuration = 0.32;
            e.attackCooldown = 1.3;
            this.audio.playDash();
          } else if (atk === 'bossSlam') {
            e.vy = -260;
            e.vx = e.facing * 240;
            e.action = 'heavy';
            e.actionTimer = 0;
            e.actionDuration = 0.45;
            e.attackCooldown = 1.35;
            this.emitRing(e.x, e.y - 8, 0xf43f5e, 155);
            this.addCameraShake(0, 8);
            this.audio.playImpact(true, false);
            for (const p of this.players) {
              if (!p.downed && Math.hypot(p.x - e.x, p.y - e.y) < 155) {
                this.damagePlayer(p, e.damage * 1.25, e, dirToPlayer * 420);
              }
            }
          } else {
            e.vx = e.facing * (atk === 'heavy' ? 190 : 140);
            e.action = atk === 'heavy' ? 'heavy' : 'light1';
            e.actionTimer = 0;
            e.actionDuration = atk === 'heavy' ? 0.42 : 0.3;
            e.attackCooldown = atk === 'heavy' ? 1.4 : 0.95;
            this.audio.playWhoosh(atk === 'heavy' ? 0.75 : 1.1, 0.22);
          }
        }

        this.applyPhysics(e, dt, false);
        continue;
      }

      if (
        (e.action === 'light1' || e.action === 'light2' || e.action === 'heavy') &&
        e.actionTimer < e.actionDuration
      ) {
        e.actionTimer += dt;
        const activeWindow = e.actionTimer > 0.04 && e.actionTimer < e.actionDuration * 0.7;
        if (activeWindow && !e.didHitPlayerThisSwing) {
          const reachX = e.action === 'heavy' ? 92 * e.scale : 74 * e.scale;
          const reachY = 66 * e.scale;
          for (const p of this.players) {
            if (p.downed) continue;
            if (Math.abs(p.x - (e.x + e.facing * 32)) <= reachX && Math.abs(p.y - e.y) <= reachY) {
              e.didHitPlayerThisSwing = true;
              this.damagePlayer(
                p,
                e.action === 'heavy' ? Math.round(e.damage * 1.3) : e.damage,
                e,
                e.facing * (e.action === 'heavy' ? 420 : 240),
              );
              break;
            }
          }
        }
        if (e.actionTimer >= e.actionDuration) {
          e.action = 'idle';
        }
        e.vx *= Math.pow(0.05, dt);
        this.applyPhysics(e, dt, false);
        continue;
      }

      e.facing = dirToPlayer;
      if (e.archetype === 'striker') {
        if (absDx < 150) {
          e.vx += (-dirToPlayer * e.speed * 0.9 - e.vx) * Math.min(1, dt * 10);
        } else if (absDx > 360) {
          e.vx += (dirToPlayer * e.speed - e.vx) * Math.min(1, dt * 10);
        } else {
          e.vx *= Math.pow(0.02, dt);
          if (e.attackCooldown <= 0 && Math.abs(dy) < 90) {
            e.pendingAttack = Math.random() < 0.65 ? 'bolt' : 'lunge';
            e.windupDuration = 0.42;
            e.windupTimer = 0.42;
          }
        }
      } else {
        const engageRange = e.archetype === 'boss' ? 110 : e.archetype === 'brute' ? 88 : 68;
        if (absDx > engageRange) {
          e.vx += (dirToPlayer * e.speed - e.vx) * Math.min(1, dt * 10);
          if (dy < -95 && e.grounded && Math.random() < dt * 2.4) {
            e.vy = -660;
            e.grounded = false;
          }
        } else {
          e.vx *= Math.pow(0.02, dt);
          if (e.attackCooldown <= 0 && Math.abs(dy) < 75) {
            if (e.archetype === 'boss') {
              e.pendingAttack = Math.random() < 0.4 ? 'bossSlam' : 'heavy';
              e.windupDuration = 0.44;
              e.windupTimer = 0.44;
            } else if (e.archetype === 'brute') {
              e.pendingAttack = 'heavy';
              e.windupDuration = 0.52;
              e.windupTimer = 0.52;
            } else {
              e.pendingAttack = 'melee';
              e.windupDuration = 0.34;
              e.windupTimer = 0.34;
            }
          }
        }
      }

      this.applyPhysics(e, dt, false);

      if (!e.grounded) {
        e.action = e.vy < 0 ? 'jump' : 'fall';
      } else if (Math.abs(e.vx) > 35) {
        e.action = 'run';
        e.runPhase += dt * (Math.abs(e.vx) / 36);
      } else {
        e.action = 'idle';
      }
    }
  }

  private damagePlayer(
    p: PlayerEntity,
    rawDamage: number,
    attacker: EnemyEntity | null,
    knockbackX: number,
  ): void {
    if (p.invulnTimer > 0 || p.downed || this.gameState !== 'PLAYING') return;

    // Perfect Parry
    if (p.parryWindowTimer > 0) {
      p.parryWindowTimer = 0;
      p.parryFlashTimer = 0.35;
      p.invulnTimer = 0.3;
      p.energy = Math.min(p.maxEnergy, p.energy + 35);
      this.score += 250;
      this.hitstopTimer = 0.085;
      this.audio.playParry();
      this.emitRing(p.x + p.facing * 20, p.y - 36, 0xfbbf24, 95);
      this.emitSparks(p.x + p.facing * 20, p.y - 36, 0xfef08a, 18, 360);
      this.spawnFloatingText(p.x, p.y - 84, 'PARRY!', 0xfbbf24, 32);

      if (attacker) {
        attacker.hitstunTimer = 1.1;
        attacker.windupTimer = 0;
        attacker.pendingAttack = null;
        attacker.vx = -p.facing * 280;
        attacker.action = 'hitstun';
      }
      this.fireTriggers(p, 'onParry', p.x, p.y - 34);
      return;
    }

    // Evasion Dodge Roll
    if (Math.random() < p.stats.getDodgeChance()) {
      p.invulnTimer = 0.28;
      this.audio.playWhoosh(1.6, 0.2);
      this.spawnFloatingText(p.x, p.y - 78, 'DODGE!', 0x38bdf8, 24);
      return;
    }

    const blocked = p.blockHeld;
    const dr = p.stats.getDamageReduction();
    let dmg = rawDamage * (1 - dr);
    if (blocked) dmg *= 0.25;
    dmg = Math.max(1, Math.round(dmg));

    p.timeSinceDamage = 0;

    // Thorns reflection onto melee attacker
    const thorns = Math.round(p.stats.getStat('thorns'));
    if (thorns > 0 && attacker) {
      attacker.hp -= thorns;
      attacker.flashWhiteTimer = 0.08;
      this.spawnFloatingText(attacker.x, attacker.y - 68, `${thorns}`, 0xfbbf24, 20);
      if (attacker.hp <= 0) {
        this.killEnemy(p, attacker, -p.facing * 220, -140);
      }
    }

    // Shield absorbs first!
    let remainingDmg = dmg;
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, remainingDmg);
      p.shield -= absorbed;
      remainingDmg -= absorbed;
    }

    p.hp = Math.max(0, p.hp - remainingDmg);
    p.flashWhiteTimer = 0.1;

    if (blocked) {
      this.audio.playBlock();
      p.vx = knockbackX * 0.45;
      p.energy = Math.min(p.maxEnergy, p.energy + 10);
      this.emitSparks(p.x + p.facing * 18, p.y - 34, p.colorOption.neonHex, 8, 210);
      this.spawnFloatingText(p.x, p.y - 76, `BLOCK -${dmg}`, p.colorOption.softHex, 22);
    } else {
      this.audio.playImpact(false, false);
      p.invulnTimer = 0.32;
      p.hitstunTimer = 0.18;
      p.vx = knockbackX;
      p.vy = -160;
      p.grounded = false;
      this.combo = 0;
      this.comboTimer = 0;
      this.addCameraShake(knockbackX > 0 ? 8 : -8, 6);
      this.emitInk(p.x, p.y - 34, 0xef4444, 9);
      this.spawnFloatingText(p.x, p.y - 76, `-${dmg}`, 0xef4444, 26);
      this.fireTriggers(p, 'onTakeDamage', p.x, p.y - 34);
    }

    if (p.hp <= 0) {
      if (this.players.length > 1) {
        const partner = this.players.find((other) => other.id !== p.id);
        if (partner && !partner.downed && partner.hp > 0) {
          p.downed = true;
          p.bleedoutTimer = 12;
          p.reviveProgress = 0;
          p.action = 'downed';
          this.spawnFloatingText(p.x, p.y - 72, `P${p.slot} DOWNED!`, 0xf43f5e, 28);
          return;
        }
      }
      this.triggerGameOver();
    }
  }

  private triggerGameOver(): void {
    this.gameState = 'GAME_OVER';
    for (const p of this.players) {
      this.ragdolls.push(new VerletRagdoll(p.rig, p.vx, -240, p.colorOption.neonHex, 3.4, 1));
      this.emitInk(p.x, p.y - 36, p.colorOption.neonHex, 14);
    }
    this.audio.playImpact(true, false);

    const p1 = this.players[0];
    const baseSummary = {
      mode: this.mode,
      kills: this.kills,
      score: this.score,
      maxCombo: this.maxCombo,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      waveOrStage: this.waveNumber,
      stageTitle: this.stage.title,
      finalDamage: Math.round(p1.stats.getStat('damage')),
      finalMaxHp: Math.round(p1.stats.getStat('maxHp')),
      finalArmorPct: Math.round(p1.stats.getDamageReduction() * 100),
      finalLevel: this.level,
    };

    const { isNewBestScore, isNewBestProgress } = commitRunRecords(baseSummary);
    this.callbacks.onStateChange('GAME_OVER');
    this.pushHudSnapshot();
    this.callbacks.onGameOver({
      ...baseSummary,
      isNewBestScore,
      isNewBestProgress,
    });
  }

  private updateEnemyProjectiles(dt: number): void {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const proj = this.enemyProjectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;

      if (proj.life <= 0 || proj.x < 0 || proj.x > ARENA_WIDTH) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      for (const p of this.players) {
        if (p.downed) continue;
        if (Math.abs(proj.x - p.x) < 22 && Math.abs(proj.y - (p.y - 34)) < 34) {
          this.damagePlayer(p, proj.damage, null, proj.vx > 0 ? 220 : -220);
          this.emitSparks(proj.x, proj.y, proj.color, 8, 180);
          this.enemyProjectiles.splice(i, 1);
          break;
        }
      }
    }
  }

  private updatePlayerProjectiles(dt: number): void {
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const proj = this.playerProjectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;

      // Ricochet off walls & floor
      let bounced = false;
      if (proj.x < 24 || proj.x > ARENA_WIDTH - 24) {
        if (proj.bouncesLeft > 0) {
          proj.vx = -proj.vx;
          proj.x = Math.max(24, Math.min(ARENA_WIDTH - 24, proj.x));
          proj.bouncesLeft -= 1;
          proj.hitIds.clear();
          bounced = true;
        }
      }
      if (proj.y > this.stage.floorY - 12 || proj.y < 30) {
        if (proj.bouncesLeft > 0) {
          proj.vy = -proj.vy;
          proj.y = Math.max(30, Math.min(this.stage.floorY - 12, proj.y));
          proj.bouncesLeft -= 1;
          proj.hitIds.clear();
          bounced = true;
        }
      }

      if (proj.life <= 0 || (!bounced && (proj.x < 0 || proj.x > ARENA_WIDTH || proj.y > this.stage.floorY + 20))) {
        this.playerProjectiles.splice(i, 1);
        continue;
      }

      const owner = this.players.find((pl) => pl.slot === proj.ownerSlot) ?? this.players[0];

      if (this.mode === 'pvp') {
        const opp = this.players.find((pl) => pl.slot !== proj.ownerSlot);
        if (opp && !proj.hitIds.has(opp.id) && Math.hypot(opp.x - proj.x, (opp.y - 34) - proj.y) < proj.radius + 22) {
          proj.hitIds.add(opp.id);
          this.applyHitToPvpPlayer(owner, opp, PLAYER_MOVES.light2);
          this.emitSparks(proj.x, proj.y, proj.color, 8, 220);
        }
      } else {
        for (const e of [...this.enemies]) {
          if (e.hp <= 0 || proj.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - proj.x, (e.y - 34 * e.scale) - proj.y) < proj.radius + 24 * e.scale) {
            proj.hitIds.add(e.id);
            e.hp -= proj.damage;
            e.flashWhiteTimer = 0.08;
            e.vx = (proj.vx >= 0 ? 1 : -1) * 140;
            this.emitSparks(proj.x, proj.y, proj.color, 7, 210);
            this.spawnFloatingText(e.x, e.y - 68 * e.scale, `${proj.damage}`, proj.color, 22);
            if (e.hp <= 0) {
              this.killEnemy(owner, e, e.vx * 1.4, -150);
            }
          }
        }
      }
    }
  }

  private updateHazards(dt: number): void {
    if (this.stage.hazards.length === 0) return;

    for (const h of this.stage.hazards) {
      const cycle = this.hazardPhase % h.interval;
      const active = cycle > h.interval - 0.9;
      if (!active) continue;
      for (const p of this.players) {
        if (
          !p.downed &&
          p.grounded &&
          p.invulnTimer <= 0 &&
          p.x >= h.x &&
          p.x <= h.x + h.w &&
          Math.abs(p.y - h.y) < 12
        ) {
          this.damagePlayer(p, h.damage, null, (Math.random() < 0.5 ? -1 : 1) * 200);
          p.vy = -340;
          p.grounded = false;
        }
      }
    }
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      pk.life -= dt;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      pk.vy += 980 * dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= Math.pow(0.15, dt);

      if (pk.y >= this.stage.floorY - 14) {
        pk.y = this.stage.floorY - 14;
        if (Math.abs(pk.vy) > 60) {
          pk.vy = -pk.vy * 0.42;
        } else {
          pk.vy = 0;
        }
      }

      const target = this.getNearestActivePlayer(pk.x, pk.y);
      if (!target) continue;

      const magnetRange = target.stats.getStat('pickupRange');
      const dx = target.x - pk.x;
      const dy = (target.y - 30) - pk.y;
      const dist = Math.hypot(dx, dy);
      if (dist < magnetRange) {
        const pull = (1 - dist / magnetRange) * 740;
        pk.x += (dx / Math.max(1, dist)) * pull * dt;
        pk.y += (dy / Math.max(1, dist)) * pull * dt;
      }

      if (dist < 34) {
        this.applyPickup(target, pk);
        this.pickups.splice(i, 1);
      }
    }
  }

  private applyPickup(p: PlayerEntity, pk: Pickup): void {
    if (pk.type === 'xp') {
      const xpGain = p.stats.getStat('xpGain');
      const gained = Math.max(1, Math.round((pk.value || 15) * xpGain));
      this.xp += gained;
      this.audio.playPickup('xp');
      this.emitSparks(pk.x, pk.y, 0x38bdf8, 6, 150);

      if (this.xp >= this.xpToNext) {
        this.triggerLevelUpDraft();
      }
      return;
    }

    this.audio.playPickup(pk.type);

    let label = '';
    let color = 0x10b981;
    const maxHp = p.stats.getStat('maxHp');

    if (pk.type === 'heal') {
      const heal = Math.round(maxHp * 0.28);
      p.hp = Math.min(maxHp, p.hp + heal);
      label = `+${heal} HP`;
      color = 0x10b981;
    } else if (pk.type === 'maxhp') {
      const perk = PERK_DATABASE.find((d) => d.id === 'drop_maxhp_core');
      if (perk) p.stats.addModifiers(perk.modifiers, 'common');
      p.hp = Math.min(p.stats.getStat('maxHp'), p.hp + 15);
      label = '+15 MAX HP';
      color = 0xf43f5e;
    } else if (pk.type === 'dmg') {
      const perk = PERK_DATABASE.find((d) => d.id === 'drop_power_shard');
      if (perk) p.stats.addModifiers(perk.modifiers, 'common');
      label = '+3 DMG';
      color = 0xf59e0b;
    } else if (pk.type === 'armor') {
      const perk = PERK_DATABASE.find((d) => d.id === 'drop_shield_plating');
      if (perk) p.stats.addModifiers(perk.modifiers, 'common');
      label = '+ARMOR';
      color = 0x38bdf8;
    }

    this.score += 75;
    p.lastPickupLabel = label;
    p.lastPickupTimer = 2.0;

    this.emitRing(pk.x, pk.y, color, 46);
    this.emitSparks(pk.x, pk.y, color, 10, 200);
    this.spawnFloatingText(p.x, p.y - 84, label, color, 26);
  }

  private triggerLevelUpDraft(): void {
    this.xp -= this.xpToNext;
    this.level += 1;
    this.xpToNext = Math.round(this.xpToNext * 1.32 + 24);
    this.audio.playLevelUp();

    this.draftQueue = [];
    for (const p of this.players) {
      const options = rollDraftChoices(p.ownedPerks, p.stats.getStat('luck'), 3);
      if (options.length > 0) {
        this.draftQueue.push({
          playerSlot: p.slot,
          playerColorHex: p.colorOption.hex,
          playerColorName: p.colorOption.name,
          level: this.level,
          options,
        });
      }
    }

    if (this.draftQueue.length > 0) {
      this.gameState = 'DRAFT_PICK';
      this.keysDown.clear();
      for (const p of this.players) p.blockHeld = false;
      this.callbacks.onStateChange('DRAFT_PICK');
      this.pushHudSnapshot();
    }
  }

  private applyPhysics(
    ent: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      grounded: boolean;
      jumpsLeft?: number;
      dropThroughTimer?: number;
      stats?: StatsManager;
    },
    dt: number,
    downHeld: boolean,
  ): void {
    const prevY = ent.y;
    const gravity = 1750;
    ent.vy += gravity * dt;
    ent.x += ent.vx * dt;
    ent.y += ent.vy * dt;

    if (ent.x < 30) {
      ent.x = 30;
      if (ent.vx < 0) ent.vx = 0;
    } else if (ent.x > ARENA_WIDTH - 30) {
      ent.x = ARENA_WIDTH - 30;
      if (ent.vx > 0) ent.vx = 0;
    }

    let landed = false;
    const skipDrop = (ent.dropThroughTimer ?? 0) > 0 || (downHeld && ent.vy >= 0 && ent.jumpsLeft !== undefined);
    if (!skipDrop && ent.vy >= 0) {
      for (const plat of this.stage.platforms) {
        if (
          ent.x >= plat.x - 10 &&
          ent.x <= plat.x + plat.w + 10 &&
          prevY <= plat.y + 4 &&
          ent.y >= plat.y
        ) {
          ent.y = plat.y;
          ent.vy = 0;
          landed = true;
          break;
        }
      }
    }

    if (ent.y >= this.stage.floorY) {
      ent.y = this.stage.floorY;
      ent.vy = 0;
      landed = true;
    }

    ent.grounded = landed;
    if (landed && ent.jumpsLeft !== undefined) {
      const extra = ent.stats ? Math.floor(ent.stats.getStat('extraJumps')) : 1;
      ent.jumpsLeft = 1 + extra;
    }
  }

  private updateRagdolls(dt: number): void {
    for (let i = this.ragdolls.length - 1; i >= 0; i--) {
      const alive = this.ragdolls[i].update(dt, this.stage.floorY, ARENA_WIDTH);
      if (!alive) this.ragdolls.splice(i, 1);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'ink' && pt.y > this.stage.floorY) {
        pt.y = this.stage.floorY;
        pt.vx *= 0.4;
        pt.vy = 0;
      }
    }
  }

  private updateLightningBolts(dt: number): void {
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) {
        this.lightningBolts.splice(i, 1);
      }
    }
  }

  private updateAfterimages(dt: number): void {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) {
        this.afterimages.splice(i, 1);
      }
    }
  }

  private updateFloatingLabels(dt: number): void {
    for (const fl of this.floatingLabels) {
      if (!fl.active) continue;
      fl.life -= dt;
      if (fl.life <= 0) {
        fl.active = false;
        fl.node.visible = false;
        continue;
      }
      fl.x += fl.vx * dt;
      fl.y += fl.vy * dt;
      fl.vy *= Math.pow(0.18, dt);
      fl.node.x = fl.x;
      fl.node.y = fl.y;
      fl.node.alpha = Math.min(1, fl.life / (fl.maxLife * 0.45));
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: number, size = 26): void {
    const slot = this.floatingLabels.find((f) => !f.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = (Math.random() - 0.5) * 28;
    slot.vy = -85;
    slot.life = 0.78;
    slot.maxLife = 0.78;
    slot.node.text = text;
    slot.node.style.fill = color;
    slot.node.style.fontSize = size;
    slot.node.x = x;
    slot.node.y = y;
    slot.node.alpha = 1;
    slot.node.visible = true;
  }

  private emitSparks(x: number, y: number, color: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 2.5,
        color,
        life: 0.22 + Math.random() * 0.24,
        maxLife: 0.46,
        gravity: 520,
        kind: 'spark',
      });
    }
  }

  private emitInk(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = 120 + Math.random() * 260;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 3 + Math.random() * 4,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        gravity: 980,
        kind: 'ink',
      });
    }
  }

  private emitDust(x: number, y: number, dir: number): void {
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y - 3,
        vx: dir * (35 + Math.random() * 70),
        vy: -20 - Math.random() * 45,
        size: 3 + Math.random() * 4,
        color: 0x94a3b8,
        life: 0.24 + Math.random() * 0.16,
        maxLife: 0.4,
        gravity: -40,
        kind: 'dust',
      });
    }
  }

  private emitRing(x: number, y: number, color: number, maxRadius: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6,
      color,
      life: 0.28,
      maxLife: 0.28,
      gravity: 0,
      kind: 'ring',
      ringMaxRadius: maxRadius,
    });
  }

  private addCameraShake(dx: number, dy: number): void {
    this.shakeX += dx;
    this.shakeY += dy;
    this.shakeMag = Math.min(20, this.shakeMag + Math.hypot(dx, dy) * 0.65);
  }

  private updateCamera(dt: number): void {
    if (!this.app) return;
    const vw = this.app.screen.width;
    const vh = this.app.screen.height;
    const baseFit = Math.min(vw / ARENA_WIDTH, vh / ARENA_HEIGHT);

    let minX = ARENA_WIDTH * 0.5;
    let maxX = ARENA_WIDTH * 0.5;
    let avgY = this.stage.floorY;

    const trackedEntities = this.isOnlineMode
      ? [...this.onlinePlayers.values()].map((p) => ({ x: p.renderX, y: p.renderY }))
      : this.players;

    if (trackedEntities.length > 0) {
      minX = Math.min(...trackedEntities.map((p) => p.x));
      maxX = Math.max(...trackedEntities.map((p) => p.x));
      avgY = trackedEntities.reduce((sum, p) => sum + p.y, 0) / trackedEntities.length;
    }

    const midX = (minX + maxX) * 0.5;
    const spanX = maxX - minX;
    const targetZoom =
      trackedEntities.length > 1 && this.gameState !== 'TITLE_MENU'
        ? Math.max(0.84, Math.min(1.06, 1.08 - (spanX / ARENA_WIDTH) * 0.28))
        : 1;
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 5);

    const effectiveScale = baseFit * this.camZoom;
    const targetOffsetX = (ARENA_WIDTH * 0.5 - midX) * (trackedEntities.length > 1 ? 0.14 : 0.06);
    const targetOffsetY = (this.stage.floorY - avgY) * 0.04;
    this.camOffsetX += (targetOffsetX - this.camOffsetX) * Math.min(1, dt * 6);
    this.camOffsetY += (targetOffsetY - this.camOffsetY) * Math.min(1, dt * 6);

    this.shakeX *= Math.pow(0.001, dt);
    this.shakeY *= Math.pow(0.001, dt);
    this.shakeMag *= Math.pow(0.001, dt);
    const jx = (Math.random() - 0.5) * this.shakeMag;
    const jy = (Math.random() - 0.5) * this.shakeMag;

    this.worldContainer.scale.set(effectiveScale);
    this.worldContainer.x =
      (vw - ARENA_WIDTH * effectiveScale) * 0.5 + (this.camOffsetX + this.shakeX + jx) * effectiveScale;
    this.worldContainer.y =
      (vh - ARENA_HEIGHT * effectiveScale) * 0.5 + (this.camOffsetY + this.shakeY + jy) * effectiveScale;
  }

  private drawStaticArena(): void {
    const pal = this.stage.palette;
    const bg = this.bgGraphics;
    bg.clear();

    bg.rect(-300, -300, ARENA_WIDTH + 600, ARENA_HEIGHT + 600).fill({ color: pal.bgTop });
    bg.rect(-300, ARENA_HEIGHT * 0.42, ARENA_WIDTH + 600, ARENA_HEIGHT).fill({
      color: pal.bgBottom,
      alpha: 0.72,
    });

    for (let x = 80; x < ARENA_WIDTH; x += 120) {
      bg.moveTo(x, 0).lineTo(x, this.stage.floorY);
    }
    for (let y = 120; y < this.stage.floorY; y += 120) {
      bg.moveTo(0, y).lineTo(ARENA_WIDTH, y);
    }
    bg.stroke({ width: 1, color: pal.gridColor, alpha: 0.38 });

    const pillarXs = [150, 440, 920, 1210];
    for (const px of pillarXs) {
      bg.rect(px - 22, 40, 44, this.stage.floorY - 40).fill({ color: pal.pillarColor, alpha: 0.65 });
      bg.moveTo(px - 22, 40).lineTo(px - 22, this.stage.floorY);
      bg.moveTo(px + 22, 40).lineTo(px + 22, this.stage.floorY);
      bg.stroke({ width: 1.5, color: pal.gridColor, alpha: 0.6 });
    }

    bg.moveTo(0, this.stage.floorY - 120).lineTo(ARENA_WIDTH, this.stage.floorY - 120);
    bg.stroke({ width: 1, color: pal.accent, alpha: 0.18 });

    const pg = this.platformGraphics;
    pg.clear();
    pg.rect(-300, this.stage.floorY, ARENA_WIDTH + 600, 320).fill({ color: pal.floorColor });
    pg.moveTo(0, this.stage.floorY).lineTo(ARENA_WIDTH, this.stage.floorY);
    pg.stroke({ width: 2.5, color: pal.platformStroke, alpha: 0.9 });

    for (const plat of this.stage.platforms) {
      pg.roundRect(plat.x, plat.y, plat.w, plat.h, 3).fill({ color: pal.platformFill });
      pg.moveTo(plat.x, plat.y).lineTo(plat.x + plat.w, plat.y);
      pg.stroke({ width: 2.5, color: pal.platformStroke, alpha: 0.9 });
    }
  }

  private renderFrame(dt: number): void {
    const g = this.fighterGraphics;
    const glow = this.glowBlurGraphics;
    const trail = this.trailGraphics;
    const pkG = this.pickupGraphics;
    const fx = this.fxGraphics;
    const hz = this.hazardGraphics;

    g.clear();
    glow.clear();
    trail.clear();
    pkG.clear();
    fx.clear();
    hz.clear();

    for (const h of this.stage.hazards) {
      const cycle = this.hazardPhase % h.interval;
      const telegraph = cycle > h.interval - 1.8 && cycle <= h.interval - 0.9;
      const active = cycle > h.interval - 0.9;

      hz.rect(h.x, h.y - 3, h.w, 6).fill({
        color: this.stage.palette.hazardColor,
        alpha: active ? 0.95 : telegraph ? 0.45 + Math.sin(this.worldTime * 28) * 0.3 : 0.22,
      });

      if (active) {
        glow.rect(h.x, h.y - 38, h.w, 38).fill({ color: this.stage.palette.hazardColor, alpha: 0.55 });
        fx.rect(h.x + 6, h.y - 28, h.w - 12, 28).fill({ color: 0xffffff, alpha: 0.25 });
      }
    }

    for (const img of this.afterimages) {
      const alpha = (img.life / img.maxLife) * 0.42;
      trail.circle(img.x, img.y - 62, 7.5).fill({ color: img.color, alpha });
      trail.moveTo(img.x, img.y - 54).lineTo(img.x - img.facing * 12, img.y - 28);
      trail.stroke({ width: 3.5, color: img.color, alpha, cap: 'round' });
    }

    const drawShadow = (x: number, y: number, scale: number) => {
      const dist = Math.max(0, this.stage.floorY - y);
      const shrink = Math.max(0.35, 1 - dist / 420);
      g.ellipse(x, this.stage.floorY + 3, 18 * scale * shrink, 4 * shrink).fill({
        color: 0x000000,
        alpha: 0.45 * shrink,
      });
    };

    for (const rag of this.ragdolls) {
      rag.draw(g);
    }

    for (const pk of this.pickups) {
      const bob = Math.sin(pk.age * 5) * 4;
      const py = pk.y + bob;
      const rot = pk.age * 2.2;
      const col =
        pk.type === 'xp'
          ? 0x38bdf8
          : pk.type === 'heal'
            ? 0x10b981
            : pk.type === 'maxhp'
              ? 0xf43f5e
              : pk.type === 'dmg'
                ? 0xf59e0b
                : 0x38bdf8;

      if (pk.type === 'xp') {
        glow.circle(pk.x, py, 10).fill({ color: 0x38bdf8, alpha: 0.55 });
        pkG.circle(pk.x, py, 4.5).fill({ color: 0xe0f2fe });
        continue;
      }

      glow.circle(pk.x, py, 16).fill({ color: col, alpha: 0.45 });
      pkG.circle(pk.x, py, 11).stroke({ width: 2, color: col, alpha: 0.95 });

      if (pk.type === 'heal') {
        pkG.moveTo(pk.x - 5, py).lineTo(pk.x + 5, py);
        pkG.moveTo(pk.x, py - 5).lineTo(pk.x, py + 5);
        pkG.stroke({ width: 2.8, color: 0xffffff, cap: 'round' });
      } else if (pk.type === 'maxhp') {
        const r = 6;
        pkG.poly([pk.x, py - r, pk.x + r, py, pk.x, py + r, pk.x - r, py]).fill({ color: col });
      } else if (pk.type === 'dmg') {
        const r = 7;
        pkG
          .poly([
            pk.x + Math.cos(rot) * r,
            py + Math.sin(rot) * r,
            pk.x + Math.cos(rot + 2.1) * r,
            py + Math.sin(rot + 2.1) * r,
            pk.x + Math.cos(rot + 4.2) * r,
            py + Math.sin(rot + 4.2) * r,
          ])
          .fill({ color: 0xfef3c7 });
      } else {
        pkG
          .poly([
            pk.x - 5,
            py - 5,
            pk.x + 5,
            py - 5,
            pk.x + 6,
            py + 1,
            pk.x,
            py + 7,
            pk.x - 6,
            py + 1,
          ])
          .stroke({ width: 2.2, color: 0xe0f2fe });
      }
    }

    for (const e of this.enemies) {
      drawShadow(e.x, e.y, e.scale);

      if (e.windupTimer > 0 && (e.pendingAttack === 'bolt' || e.pendingAttack === 'lunge')) {
        const alpha = 0.25 + (1 - e.windupTimer / Math.max(0.01, e.windupDuration)) * 0.65;
        trail.moveTo(e.x + e.facing * 20, e.y - 36);
        trail.lineTo(e.x + e.facing * 420, e.y - 36);
        trail.stroke({ width: 1.8, color: e.glowColor, alpha });
      }

      const progress = e.actionDuration > 0 ? Math.min(1, e.actionTimer / e.actionDuration) : 0;
      const app: StickAppearance = {
        primaryColor: e.color,
        glowColor: e.glowColor,
        lineWidth: e.archetype === 'brute' ? 4.3 : 3.2,
        scale: e.scale,
        archetype: e.archetype,
      };

      updateRigAndDraw(
        g,
        trail,
        e.rig,
        e.x,
        e.y,
        e.facing,
        e.action,
        progress,
        e.runPhase,
        e.vy,
        this.worldTime,
        dt,
        app,
        e.flashWhiteTimer > 0,
        false,
        e.windupTimer > 0,
      );

      if (e.hp < e.maxHp && e.archetype !== 'boss') {
        const bw = 38 * e.scale;
        const bx = e.x - bw * 0.5;
        const by = e.y - 84 * e.scale;
        g.rect(bx, by, bw, 4).fill({ color: 0x0f172a, alpha: 0.85 });
        g.rect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4).fill({ color: e.glowColor });
      }
    }

    for (const p of this.players) {
      if (p.hp <= 0 && !p.downed && this.gameState !== 'TITLE_MENU') continue;
      drawShadow(p.x, p.y, 1);

      if (p.downed) {
        const pulse = 0.45 + Math.sin(this.worldTime * 8) * 0.25;
        glow.circle(p.x, p.y - 16, 46).stroke({ width: 4, color: p.colorOption.neonHex, alpha: pulse });
        if (p.reviveProgress > 0) {
          fx.arc(p.x, p.y - 16, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.reviveProgress);
          fx.stroke({ width: 4, color: 0x10b981, alpha: 0.95, cap: 'round' });
        }
      }

      const progress = p.actionDuration > 0 ? Math.min(1, p.actionTimer / p.actionDuration) : 0;
      const playerApp: StickAppearance = {
        primaryColor: p.colorOption.primaryHex,
        glowColor: p.parryFlashTimer > 0 ? 0xfbbf24 : p.colorOption.neonHex,
        lineWidth: 3.4,
        scale: 1,
        archetype: 'player',
      };

      updateRigAndDraw(
        g,
        trail,
        p.rig,
        p.x,
        p.y,
        p.facing,
        p.action,
        progress,
        p.runPhase,
        p.vy,
        this.worldTime,
        dt,
        playerApp,
        p.flashWhiteTimer > 0,
        p.blockHeld || p.parryFlashTimer > 0,
        false,
      );

      glow.circle(p.x, p.y - 38, 18).fill({ color: p.colorOption.neonHex, alpha: 0.14 });
      if (p.action === 'special' || p.action === 'heavy' || p.action === 'light3') {
        glow.circle(p.x, p.y - 34, 26).fill({ color: p.colorOption.neonHex, alpha: 0.34 });
      }

      if (this.players.length > 1) {
        const my = p.rig.worldJoints.head.y - 20;
        const mx = p.rig.worldJoints.head.x;
        g.poly([mx - 5, my - 5, mx + 5, my - 5, mx, my + 2]).fill({
          color: p.colorOption.neonHex,
          alpha: 0.92,
        });
      }
    }

    // Player energy slash projectiles
    for (const proj of this.playerProjectiles) {
      const ang = Math.atan2(proj.vy, proj.vx);
      glow.circle(proj.x, proj.y, proj.radius * 1.4).fill({ color: proj.color, alpha: 0.45 });
      fx.arc(proj.x, proj.y, proj.radius, ang - 0.9, ang + 0.9);
      fx.stroke({ width: 3.5, color: 0xffffff, alpha: 0.95, cap: 'round' });
    }

    // Enemy projectiles
    for (const proj of this.enemyProjectiles) {
      glow.circle(proj.x, proj.y, proj.radius * 2.2).fill({ color: proj.color, alpha: 0.65 });
      fx.moveTo(proj.x - proj.vx * 0.03, proj.y).lineTo(proj.x + proj.vx * 0.01, proj.y);
      fx.stroke({ width: 4, color: 0xffffff, cap: 'round' });
    }

    // Chain lightning bolts
    for (const bolt of this.lightningBolts) {
      const alpha = bolt.life / bolt.maxLife;
      glow.moveTo(bolt.points[0].x, bolt.points[0].y);
      fx.moveTo(bolt.points[0].x, bolt.points[0].y);
      for (let i = 1; i < bolt.points.length; i++) {
        glow.lineTo(bolt.points[i].x, bolt.points[i].y);
        fx.lineTo(bolt.points[i].x, bolt.points[i].y);
      }
      glow.stroke({ width: 7, color: bolt.color, alpha: alpha * 0.7, cap: 'round' });
      fx.stroke({ width: 2.5, color: 0xffffff, alpha, cap: 'round' });
    }

    for (const pt of this.particles) {
      const t = pt.life / pt.maxLife;
      if (pt.kind === 'ring') {
        const progress = 1 - t;
        const r = Math.max(2, (pt.ringMaxRadius ?? 60) * progress);
        glow.circle(pt.x, pt.y, r).stroke({ width: 6 * t, color: pt.color, alpha: t * 0.7 });
        fx.circle(pt.x, pt.y, r).stroke({ width: 2.2 * t, color: 0xffffff, alpha: t * 0.9 });
      } else if (pt.kind === 'spark') {
        glow.circle(pt.x, pt.y, pt.size * 2.2).fill({ color: pt.color, alpha: t * 0.55 });
        fx.moveTo(pt.x, pt.y).lineTo(pt.x - pt.vx * 0.025, pt.y - pt.vy * 0.025);
        fx.stroke({ width: pt.size, color: 0xffffff, alpha: t, cap: 'round' });
      } else if (pt.kind === 'ink') {
        g.circle(pt.x, pt.y, pt.size * (0.4 + t * 0.6)).fill({ color: pt.color, alpha: t * 0.9 });
      } else {
        g.circle(pt.x, pt.y, pt.size * (1.2 - t * 0.4)).fill({ color: pt.color, alpha: t * 0.4 });
      }
    }
  }

  private pushHudSnapshot(): void {
    const bossEntity = this.enemies.find((e) => e.archetype === 'boss') ?? null;

    this.callbacks.onHudUpdate({
      gameState: this.gameState,
      mode: this.mode,
      players: this.players.map((p) => ({
        slot: p.slot,
        colorHex: p.colorOption.hex,
        colorName: p.colorOption.name,
        hp: Math.ceil(p.hp),
        maxHp: Math.round(p.stats.getStat('maxHp')),
        shield: Math.ceil(p.shield),
        maxShield: Math.round(p.stats.getStat('shield')),
        energy: Math.floor(p.energy),
        maxEnergy: p.maxEnergy,
        baseDamage: Math.round(p.stats.getStat('damage')),
        armorPct: Math.round(p.stats.getDamageReduction() * 100),
        evasionPct: Math.round(p.stats.getDodgeChance() * 100),
        critChancePct: Math.round(p.stats.getStat('critChance') * 100),
        cursePct: Math.round(p.stats.getStat('curse') * 100),
        downed: p.downed,
        bleedoutRemaining: Math.max(0, Math.ceil(p.bleedoutTimer)),
        reviveProgress: p.reviveProgress,
        pvpWins: p.pvpWins,
        lastPickupLabel: p.lastPickupLabel,
        perkCount: Object.values(p.ownedPerks).reduce((a, b) => a + b, 0),
      })),
      combo: this.combo,
      comboTimerRatio: Math.max(0, this.comboTimer / this.maxComboDuration),
      maxCombo: this.maxCombo,
      kills: this.kills,
      score: this.score,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      waveOrStage: this.waveNumber,
      stageTitle: this.stage.title,
      enemiesRemaining: this.enemies.length + this.waveSpawnQueue.length,
      boss: bossEntity
        ? {
            name: bossEntity.name,
            hp: Math.max(0, Math.ceil(bossEntity.hp)),
            maxHp: bossEntity.maxHp,
          }
        : null,
      pvpRound: this.pvpRound,
      pvpRoundsToWin: this.pvpRoundsToWin,
      roundWinnerSlot: this.roundWinnerSlot,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      draftPrompt: this.draftQueue[0] ?? null,
    });
  }

  private flushOnlineInput(forceImmediate: boolean): void {
    if (!this.isOnlineMode || !this.onlineInputCallback) return;
    if (this.gameState !== 'PLAYING' || this.onlineLocalPaused) {
      if (this.onlinePrevHeld.left || this.onlinePrevHeld.right || this.onlinePrevHeld.down) {
        this.onlinePrevHeld = { left: false, right: false, down: false };
        this.onlineInputCallback({ left: false, right: false, down: false, actions: [] });
      }
      this.onlinePendingActions = [];
      return;
    }

    const held = this.getPlayerMoveKeys(1);
    const heldChanged =
      held.left !== this.onlinePrevHeld.left ||
      held.right !== this.onlinePrevHeld.right ||
      held.down !== this.onlinePrevHeld.down;

    if (!forceImmediate && !heldChanged && this.onlinePendingActions.length === 0) {
      return;
    }

    this.onlinePrevHeld = held;
    const actions = this.onlinePendingActions.splice(0, this.onlinePendingActions.length);
    this.onlineInputCallback({
      left: held.left,
      right: held.right,
      down: held.down,
      actions,
    });
  }

  private tickOnline(rawDt: number): void {
    this.onlineInputSendTimer += rawDt;
    if (this.onlineInputSendTimer >= 1 / 30) {
      this.onlineInputSendTimer = 0;
      const held = this.getPlayerMoveKeys(1);
      if (
        this.gameState === 'PLAYING' &&
        !this.onlineLocalPaused &&
        (held.left !== this.onlinePrevHeld.left ||
          held.right !== this.onlinePrevHeld.right ||
          held.down !== this.onlinePrevHeld.down ||
          this.onlinePendingActions.length > 0 ||
          held.left ||
          held.right ||
          held.down)
      ) {
        this.onlinePrevHeld = held;
        const actions = this.onlinePendingActions.splice(0, this.onlinePendingActions.length);
        this.onlineInputCallback?.({
          left: held.left,
          right: held.right,
          down: held.down,
          actions,
        });
      }
    }

    const smoothAlpha = 1 - Math.exp(-26 * rawDt);
    for (const p of this.onlinePlayers.values()) {
      p.renderX += (p.snap.x - p.renderX) * smoothAlpha;
      p.renderY += (p.snap.y - p.renderY) * smoothAlpha;
      if (p.snap.action === 'run') {
        p.runPhase += rawDt * (Math.max(120, Math.abs(p.snap.vx)) / 36);
      }
    }
    for (const e of this.onlineEnemies.values()) {
      e.renderX += (e.snap.x - e.renderX) * smoothAlpha;
      e.renderY += (e.snap.y - e.renderY) * smoothAlpha;
      if (e.snap.action === 'run') {
        e.runPhase += rawDt * (Math.max(110, Math.abs(e.snap.vx)) / 36);
      }
    }

    this.updateRagdolls(rawDt);
    this.updateParticles(rawDt);
    this.updateLightningBolts(rawDt);
    this.updateAfterimages(rawDt);
    this.updateFloatingLabels(rawDt);
    this.updateCamera(rawDt);
    this.renderOnlineFrame(rawDt);
  }

  private renderOnlineFrame(dt: number): void {
    const g = this.fighterGraphics;
    const glow = this.glowBlurGraphics;
    const trail = this.trailGraphics;
    const pkG = this.pickupGraphics;
    const fx = this.fxGraphics;
    const hz = this.hazardGraphics;

    g.clear();
    glow.clear();
    trail.clear();
    pkG.clear();
    fx.clear();
    hz.clear();

    for (const h of this.stage.hazards) {
      const cycle = this.hazardPhase % h.interval;
      const telegraph = cycle > h.interval - 1.8 && cycle <= h.interval - 0.9;
      const active = cycle > h.interval - 0.9;

      hz.rect(h.x, h.y - 3, h.w, 6).fill({
        color: this.stage.palette.hazardColor,
        alpha: active ? 0.95 : telegraph ? 0.45 + Math.sin(this.worldTime * 28) * 0.3 : 0.22,
      });

      if (active) {
        glow.rect(h.x, h.y - 38, h.w, 38).fill({ color: this.stage.palette.hazardColor, alpha: 0.55 });
        fx.rect(h.x + 6, h.y - 28, h.w - 12, 28).fill({ color: 0xffffff, alpha: 0.25 });
      }
    }

    for (const img of this.afterimages) {
      const alpha = (img.life / img.maxLife) * 0.42;
      trail.circle(img.x, img.y - 62, 7.5).fill({ color: img.color, alpha });
      trail.moveTo(img.x, img.y - 54).lineTo(img.x - img.facing * 12, img.y - 28);
      trail.stroke({ width: 3.5, color: img.color, alpha, cap: 'round' });
    }

    const drawShadow = (x: number, y: number, scale: number) => {
      const dist = Math.max(0, this.stage.floorY - y);
      const shrink = Math.max(0.35, 1 - dist / 420);
      g.ellipse(x, this.stage.floorY + 3, 18 * scale * shrink, 4 * shrink).fill({
        color: 0x000000,
        alpha: 0.45 * shrink,
      });
    };

    for (const rag of this.ragdolls) {
      rag.draw(g);
    }

    const snap = this.onlineLastSnapshot;
    if (snap) {
      for (const pk of snap.pickups) {
        const bob = Math.sin(pk.age * 5) * 4;
        const py = pk.y + bob;
        const rot = pk.age * 2.2;
        const col =
          pk.type === 'xp'
            ? 0x38bdf8
            : pk.type === 'heal'
              ? 0x10b981
              : pk.type === 'maxhp'
                ? 0xf43f5e
                : pk.type === 'dmg'
                  ? 0xf59e0b
                  : 0x38bdf8;

        if (pk.type === 'xp') {
          glow.circle(pk.x, py, 10).fill({ color: 0x38bdf8, alpha: 0.55 });
          pkG.circle(pk.x, py, 4.5).fill({ color: 0xe0f2fe });
          continue;
        }

        glow.circle(pk.x, py, 16).fill({ color: col, alpha: 0.45 });
        pkG.circle(pk.x, py, 11).stroke({ width: 2, color: col, alpha: 0.95 });

        if (pk.type === 'heal') {
          pkG.moveTo(pk.x - 5, py).lineTo(pk.x + 5, py);
          pkG.moveTo(pk.x, py - 5).lineTo(pk.x, py + 5);
          pkG.stroke({ width: 2.8, color: 0xffffff, cap: 'round' });
        } else if (pk.type === 'maxhp') {
          const r = 6;
          pkG.poly([pk.x, py - r, pk.x + r, py, pk.x, py + r, pk.x - r, py]).fill({ color: col });
        } else if (pk.type === 'dmg') {
          const r = 7;
          pkG
            .poly([
              pk.x + Math.cos(rot) * r,
              py + Math.sin(rot) * r,
              pk.x + Math.cos(rot + 2.1) * r,
              py + Math.sin(rot + 2.1) * r,
              pk.x + Math.cos(rot + 4.2) * r,
              py + Math.sin(rot + 4.2) * r,
            ])
            .fill({ color: 0xfef3c7 });
        } else {
          pkG
            .poly([
              pk.x - 5,
              py - 5,
              pk.x + 5,
              py - 5,
              pk.x + 6,
              py + 1,
              pk.x,
              py + 7,
              pk.x - 6,
              py + 1,
            ])
            .stroke({ width: 2.2, color: 0xe0f2fe });
        }
      }
    }

    for (const eWrap of this.onlineEnemies.values()) {
      const e = eWrap.snap;
      drawShadow(eWrap.renderX, eWrap.renderY, e.scale);

      if (e.windupTimer > 0 && (e.pendingAttack === 'bolt' || e.pendingAttack === 'lunge')) {
        const alpha = 0.25 + (1 - e.windupTimer / Math.max(0.01, e.windupDuration)) * 0.65;
        trail.moveTo(eWrap.renderX + e.facing * 20, eWrap.renderY - 36);
        trail.lineTo(eWrap.renderX + e.facing * 420, eWrap.renderY - 36);
        trail.stroke({ width: 1.8, color: e.glowColor, alpha });
      }

      const progress = e.actionDuration > 0 ? Math.min(1, e.actionTimer / e.actionDuration) : 0;
      const app: StickAppearance = {
        primaryColor: e.color,
        glowColor: e.glowColor,
        lineWidth: e.archetype === 'brute' ? 4.3 : 3.2,
        scale: e.scale,
        archetype: e.archetype,
      };

      updateRigAndDraw(
        g,
        trail,
        eWrap.rig,
        eWrap.renderX,
        eWrap.renderY,
        e.facing,
        e.action,
        progress,
        eWrap.runPhase,
        e.vy,
        this.worldTime,
        dt,
        app,
        e.flashWhite,
        false,
        e.windupTimer > 0,
      );

      if (e.hp < e.maxHp && e.archetype !== 'boss') {
        const bw = 38 * e.scale;
        const bx = eWrap.renderX - bw * 0.5;
        const by = eWrap.renderY - 84 * e.scale;
        g.rect(bx, by, bw, 4).fill({ color: 0x0f172a, alpha: 0.85 });
        g.rect(bx, by, bw * Math.max(0, e.hp / Math.max(1, e.maxHp)), 4).fill({ color: e.glowColor });
      }
    }

    for (const pWrap of this.onlinePlayers.values()) {
      const p = pWrap.snap;
      if (p.hp <= 0 && !p.downed) continue;
      drawShadow(pWrap.renderX, pWrap.renderY, 1);

      if (p.downed) {
        const pulse = 0.45 + Math.sin(this.worldTime * 8) * 0.25;
        glow.circle(pWrap.renderX, pWrap.renderY - 16, 46).stroke({
          width: 4,
          color: pWrap.colorOption.neonHex,
          alpha: pulse,
        });
        if (p.reviveProgress > 0) {
          fx.arc(
            pWrap.renderX,
            pWrap.renderY - 16,
            46,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * p.reviveProgress,
          );
          fx.stroke({ width: 4, color: 0x10b981, alpha: 0.95, cap: 'round' });
        }
      }

      const progress = p.actionDuration > 0 ? Math.min(1, p.actionTimer / p.actionDuration) : 0;
      const playerApp: StickAppearance = {
        primaryColor: pWrap.colorOption.primaryHex,
        glowColor: p.parryFlash ? 0xfbbf24 : pWrap.colorOption.neonHex,
        lineWidth: 3.4,
        scale: 1,
        archetype: 'player',
      };

      updateRigAndDraw(
        g,
        trail,
        pWrap.rig,
        pWrap.renderX,
        pWrap.renderY,
        p.facing,
        p.action,
        progress,
        pWrap.runPhase,
        p.vy,
        this.worldTime,
        dt,
        playerApp,
        p.flashWhite,
        p.blockHeld || p.parryFlash,
        false,
      );

      glow.circle(pWrap.renderX, pWrap.renderY - 38, 18).fill({ color: pWrap.colorOption.neonHex, alpha: 0.14 });
      if (p.action === 'special' || p.action === 'heavy' || p.action === 'light3') {
        glow.circle(pWrap.renderX, pWrap.renderY - 34, 26).fill({ color: pWrap.colorOption.neonHex, alpha: 0.34 });
      }

      if (this.onlinePlayers.size > 1) {
        const my = pWrap.rig.worldJoints.head.y - 20;
        const mx = pWrap.rig.worldJoints.head.x;
        g.poly([mx - 5, my - 5, mx + 5, my - 5, mx, my + 2]).fill({
          color: pWrap.colorOption.neonHex,
          alpha: 0.92,
        });
      }
    }

    if (snap) {
      for (const proj of snap.playerProjectiles) {
        const ang = Math.atan2(proj.vy, proj.vx);
        glow.circle(proj.x, proj.y, proj.radius * 1.4).fill({ color: proj.color, alpha: 0.45 });
        fx.arc(proj.x, proj.y, proj.radius, ang - 0.9, ang + 0.9);
        fx.stroke({ width: 3.5, color: 0xffffff, alpha: 0.95, cap: 'round' });
      }

      for (const proj of snap.enemyProjectiles) {
        glow.circle(proj.x, proj.y, proj.radius * 2.2).fill({ color: proj.color, alpha: 0.65 });
        fx.moveTo(proj.x - proj.vx * 0.03, proj.y).lineTo(proj.x + proj.vx * 0.01, proj.y);
        fx.stroke({ width: 4, color: 0xffffff, cap: 'round' });
      }
    }

    for (const bolt of this.lightningBolts) {
      const alpha = bolt.life / bolt.maxLife;
      glow.moveTo(bolt.points[0].x, bolt.points[0].y);
      fx.moveTo(bolt.points[0].x, bolt.points[0].y);
      for (let i = 1; i < bolt.points.length; i++) {
        glow.lineTo(bolt.points[i].x, bolt.points[i].y);
        fx.lineTo(bolt.points[i].x, bolt.points[i].y);
      }
      glow.stroke({ width: 7, color: bolt.color, alpha: alpha * 0.7, cap: 'round' });
      fx.stroke({ width: 2.5, color: 0xffffff, alpha, cap: 'round' });
    }

    for (const pt of this.particles) {
      const t = pt.life / pt.maxLife;
      if (pt.kind === 'ring') {
        const progress = 1 - t;
        const r = Math.max(2, (pt.ringMaxRadius ?? 60) * progress);
        glow.circle(pt.x, pt.y, r).stroke({ width: 6 * t, color: pt.color, alpha: t * 0.7 });
        fx.circle(pt.x, pt.y, r).stroke({ width: 2.2 * t, color: 0xffffff, alpha: t * 0.9 });
      } else if (pt.kind === 'spark') {
        glow.circle(pt.x, pt.y, pt.size * 2.2).fill({ color: pt.color, alpha: t * 0.55 });
        fx.moveTo(pt.x, pt.y).lineTo(pt.x - pt.vx * 0.025, pt.y - pt.vy * 0.025);
        fx.stroke({ width: pt.size, color: 0xffffff, alpha: t, cap: 'round' });
      } else if (pt.kind === 'ink') {
        g.circle(pt.x, pt.y, pt.size * (0.4 + t * 0.6)).fill({ color: pt.color, alpha: t * 0.9 });
      } else {
        g.circle(pt.x, pt.y, pt.size * (1.2 - t * 0.4)).fill({ color: pt.color, alpha: t * 0.4 });
      }
    }
  }

  private pushOnlineHudSnapshot(snap: OnlineMatchSnapshot): void {
    const bossEntity = snap.enemies.find((e) => e.archetype === 'boss') ?? null;

    this.callbacks.onHudUpdate({
      gameState: this.onlineLocalPaused ? 'PAUSED' : snap.gameState,
      mode: snap.mode,
      players: snap.players.map((p) => {
        const col = getFighterColor(p.colorId);
        return {
          slot: p.slot,
          nickname: p.nickname,
          colorHex: col.hex,
          colorName: col.name,
          hp: p.hp,
          maxHp: p.maxHp,
          shield: p.shield,
          maxShield: p.maxShield,
          energy: p.energy,
          maxEnergy: p.maxEnergy,
          baseDamage: p.baseDamage,
          armorPct: p.armorPct,
          evasionPct: p.evasionPct,
          critChancePct: p.critChancePct,
          cursePct: p.cursePct,
          downed: p.downed,
          bleedoutRemaining: p.bleedoutRemaining,
          reviveProgress: p.reviveProgress,
          pvpWins: p.pvpWins,
          lastPickupLabel: p.lastPickupLabel,
          perkCount: p.perkCount,
        };
      }),
      combo: snap.combo,
      comboTimerRatio: snap.comboTimerRatio,
      maxCombo: snap.maxCombo,
      kills: snap.kills,
      score: snap.score,
      elapsedSeconds: snap.elapsedSeconds,
      waveOrStage: snap.waveOrStage,
      stageTitle: snap.stageTitle,
      enemiesRemaining: snap.enemiesRemaining,
      boss: bossEntity
        ? {
            name: bossEntity.name,
            hp: bossEntity.hp,
            maxHp: bossEntity.maxHp,
          }
        : null,
      pvpRound: snap.pvpRound,
      pvpRoundsToWin: snap.pvpRoundsToWin,
      roundWinnerSlot: snap.roundWinnerSlot,
      xp: snap.xp,
      xpToNext: snap.xpToNext,
      level: snap.level,
      draftPrompt: snap.draftPrompt,
      draftWaitingSlot: snap.draftWaitingSlot,
    });
  }
}
