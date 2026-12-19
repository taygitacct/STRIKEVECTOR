import type { AudioEngine } from './audio';
import { recordBossDefeat } from './bossCatalog';
import type { DifficultyId } from './difficulty';
import {
  isKeySetDown,
  loadKeyBindings,
  matchesKeyAction,
  subscribeKeyBindings,
  type KeyBindings,
} from './keyBindings';
import {
  MAX_WEAPON_UPGRADE_LEVEL,
  MEGA_SONIC_HEROES,
  RING_SHIELD_MAX,
  RING_SHIELD_MIN,
  buildMegaSonicStages,
  computeBossArenaCamera,
  computeRingShieldBonus,
  computeStageClearBonus,
  consumeRingShieldHit,
  deriveStolenWeapon,
  generateStageLayout,
  getMegaSonicTransform,
  getWeaponUpgradeSpec,
  interpolateGhostAtTime,
  loadStageGhost,
  recordGhostSample,
  rollMegaSonicDrops,
  saveStageGhostIfFaster,
  stepDropMagnet,
  stepJumpAndFlight,
  type CollectibleRing,
  type CrumbleBridge,
  type GhostKeyframe,
  type MegaSonicHeroSpec,
  type MegaSonicStageDef,
  type StageGhostRecord,
  type StolenWeaponSpec,
  type SideScrollDropKind,
  type StageLayout,
} from './sideScrollLogic';
import {
  commitRunRecords,
  loadRecords,
  recordLocalRun,
  recordMegaSonicBestProgress,
  recordMegaSonicFastestStage,
} from './storage';
import { getTransformSpecByTier } from './transformations';
import type { MegaSonicHeroId } from './types';

export type SideScrollPlayState =
  | 'RUNNING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export interface SideScrollSplitEntry {
  stageNumber: number;
  bossName: string;
  clearTimeSec: number;
  parDeltaSec: number;
  rank: 'S+' | 'S' | 'A' | 'B';
  scoreEarned: number;
}

export interface SideScrollHudSnapshot {
  state: SideScrollPlayState;
  hero: MegaSonicHeroSpec;
  weaponLevel: number;
  weaponTitle: string;
  activeStolenWeapon: StolenWeaponSpec | null;
  stolenWeapons: StolenWeaponSpec[];
  activeStolenIdx: number;
  stolenWeaponCount: number;
  ringBank: number;
  ringShieldMax: number;
  ringShieldActive: boolean;
  onGrindRail: boolean;
  ghostPbSec: number | null;
  ghostDeltaSec: number | null;
  hp: number;
  maxHp: number;
  flightFuel: number;
  maxFlightFuel: number;
  isFlying: boolean;
  chargeRatio: number;
  stageNumber: number;
  totalStages: number;
  stageTitle: string;
  stageSubtitle: string;
  accentHex: string;
  kills: number;
  coinsCollected: number;
  score: number;
  combo: number;
  bossesSlain: number;
  runElapsedSec: number;
  stageElapsedSec: number;
  parTimeSec: number;
  bossActive: boolean;
  bossIntroActive: boolean;
  bossDefeated: boolean;
  bossHud: {
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
    accentHex: string;
  } | null;
  transformTier: number;
  transformName: string;
  banner: { title: string; subtitle: string; color: string } | null;
  lastClear: SideScrollSplitEntry | null;
  recentSplits: SideScrollSplitEntry[];
  bestStage: number;
  bestLevel: number;
  bestScore: number;
  fastestStageSec: number;
  victory: boolean;
  musicTrackTitle: string;
}

interface ActiveSlime {
  uid: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  radius: number;
  kind: 'hopper' | 'giant' | 'spitter';
  color: string;
  glow: string;
  hopTimer: number;
  shootTimer: number;
  wobblePhase: number;
  hitFlash: number;
}

interface ActiveBoss {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  radius: number;
  color: string;
  accentHex: string;
  facing: -1 | 1;
  state: 'idle' | 'jump' | 'dash_windup' | 'dash' | 'volley';
  stateTimer: number;
  actionCooldown: number;
  hitFlash: number;
  wobblePhase: number;
  summonedCount: number;
}

interface ActiveProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  fromPlayer: boolean;
  pierceLeft: number;
  blastRadius: number;
  charged: boolean;
  life: number;
  hitIds: Set<number>;
}

interface ActiveDrop {
  uid: number;
  kind: SideScrollDropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bobPhase: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const GRAVITY = 1650;

export class SideScrollEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: AudioEngine | null;
  private hero: MegaSonicHeroSpec;
  private difficulty: DifficultyId;
  private stages: MegaSonicStageDef[];
  private onHudUpdate: (hud: SideScrollHudSnapshot) => void;
  private onBossCompendiumUpdated?: () => void;

  private destroyed = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudAccum = 0;
  private nextUid = 1;

  private state: SideScrollPlayState = 'RUNNING';
  private stageIdx = 0;
  private currentStage: MegaSonicStageDef;
  private layout: StageLayout;

  // Player state
  private px = 120;
  private py = 560;
  private pvx = 0;
  private pvy = 0;
  private facing: -1 | 1 = 1;
  private grounded = true;
  private coyoteTimer = 0;
  private flightFuel = 1.6;
  private isFlying = false;
  private hp = 120;
  private maxHp = 120;
  private weaponLevel = 1;
  private stolenWeapons: StolenWeaponSpec[] = [];
  private activeStolenIdx = -1; // -1 = default hero buster/shoes
  private ringBank = 0;
  private onGrindRail = false;
  private crumbleStates: Array<{
    bridge: CrumbleBridge;
    state: 'solid' | 'shaking' | 'gone';
    timer: number;
  }> = [];
  private currentGhostFrames: GhostKeyframe[] = [];
  private pbGhost: StageGhostRecord | null = null;
  private invulnTimer = 0;
  private hurtFlashTimer = 0;
  private attackCooldown = 0;
  private chargeTimer = 0;
  private spinDashTimer = 0;
  private dashCooldown = 0;
  private speedBoostTimer = 0;
  private walkCycle = 0;
  private prevJumpHeld = false;
  private prevAttackHeld = false;
  private stageTookDamage = false;

  // Camera
  private camX = 0;
  private screenShake = 0;

  // Entities
  private slimes: ActiveSlime[] = [];
  private rings: CollectibleRing[] = [];
  private projectiles: ActiveProjectile[] = [];
  private drops: ActiveDrop[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];
  private boss: ActiveBoss | null = null;
  private bossGateLocked = false;
  private bossIntroTimer = 0;
  private readonly bossIntroDuration = 1.75;
  private bossArenaGateProgress = 0;
  private bossLandingTriggered = false;
  private bossDefeated = false;
  private bossDropVacuumDelay = 0;
  private stageClearDelay = 0;

  // Run & Speedrun stats
  private kills = 0;
  private coinsCollected = 0;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private bossesSlain = 0;
  private runElapsedSec = 0;
  private stageElapsedSec = 0;
  private transformTier = 1;
  private transformBeamTimer = 0;
  private banner: { title: string; subtitle: string; color: string; ttl: number } | null = null;
  private lastClear: SideScrollSplitEntry | null = null;
  private recentSplits: SideScrollSplitEntry[] = [];
  private resultCommitted = false;

  // Input state
  private keys = new Set<string>();
  private keyBindings: KeyBindings = loadKeyBindings();
  private unsubKeyBindings: (() => void) | null = null;

  constructor(options: {
    canvas: HTMLCanvasElement;
    heroId: MegaSonicHeroId;
    difficulty: DifficultyId;
    startStage?: number;
    audio: AudioEngine | null;
    onHudUpdate: (hud: SideScrollHudSnapshot) => void;
    onBossCompendiumUpdated?: () => void;
  }) {
    this.canvas = options.canvas;
    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context for Mega & Sonic Boss Rush.');
    }
    this.ctx = context;
    this.audio = options.audio;
    this.hero = MEGA_SONIC_HEROES[options.heroId];
    this.difficulty = options.difficulty;
    this.stages = buildMegaSonicStages();
    this.onHudUpdate = options.onHudUpdate;
    this.onBossCompendiumUpdated = options.onBossCompendiumUpdated;

    const startIdx = Math.max(
      0,
      Math.min(this.stages.length - 1, Math.floor((options.startStage ?? 1) - 1)),
    );
    this.stageIdx = startIdx;
    this.maxHp = this.hero.baseHp;
    this.hp = this.maxHp;
    this.flightFuel = this.hero.flightMaxFuel;

    this.currentStage = this.stages[this.stageIdx];
    this.layout = generateStageLayout(this.currentStage, this.difficulty);

    this.bindInputs();
    this.handleResize();
    this.setupStage(this.stageIdx, true);

    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  private bindInputs(): void {
    this.keyBindings = loadKeyBindings();
    this.unsubKeyBindings = subscribeKeyBindings((next) => {
      this.keyBindings = next;
    });
    window.addEventListener('keydown', this.onKeyDown, { capture: true });
    window.addEventListener('keyup', this.onKeyUp, { capture: true });
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.handleResize);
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
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    this.audio?.setBossThemeOverride(null);
  }

  private onWindowBlur = (): void => {
    this.keys.clear();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
    }
  };

  private handleResize = (): void => {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private getViewSize(): { w: number; h: number } {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    return {
      w: Math.max(320, this.canvas.width / dpr),
      h: Math.max(240, this.canvas.height / dpr),
    };
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const kb = this.keyBindings;
    const isGameKey =
      matchesKeyAction(code, 'p1_left', kb) ||
      matchesKeyAction(code, 'p1_right', kb) ||
      matchesKeyAction(code, 'p1_jump', kb) ||
      matchesKeyAction(code, 'p1_block', kb) ||
      matchesKeyAction(code, 'p1_light', kb) ||
      matchesKeyAction(code, 'p1_heavy', kb) ||
      matchesKeyAction(code, 'p1_shoot', kb) ||
      matchesKeyAction(code, 'p1_special', kb) ||
      matchesKeyAction(code, 'p1_dash', kb) ||
      matchesKeyAction(code, 'p2_left', kb) ||
      matchesKeyAction(code, 'p2_right', kb) ||
      matchesKeyAction(code, 'p2_jump', kb) ||
      matchesKeyAction(code, 'p2_block', kb) ||
      matchesKeyAction(code, 'pause', kb, { includeAlts: false }) ||
      code === 'KeyR' ||
      code === 'Space' ||
      code === 'Enter' ||
      code === 'Escape';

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

    if (code === 'KeyQ' || code === 'KeyE') {
      if (this.stolenWeapons.length > 0 && this.state === 'RUNNING') {
        e.preventDefault();
        this.cycleStolenWeapon(code === 'KeyE' ? 1 : -1);
      }
      return;
    }

    if (code === 'Escape' || matchesKeyAction(code, 'pause', kb, { includeAlts: false })) {
      if (this.state === 'RUNNING' || this.state === 'PAUSED') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.state === 'STAGE_CLEAR' && (code === 'Space' || code === 'Enter')) {
      e.preventDefault();
      this.advanceToNextStage();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public togglePause(): void {
    if (this.state === 'RUNNING') {
      this.state = 'PAUSED';
      this.pushHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'RUNNING';
      this.lastTimestamp = performance.now();
      this.pushHud();
    }
  }

  public restartRun(): void {
    this.kills = 0;
    this.coinsCollected = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bossesSlain = 0;
    this.runElapsedSec = 0;
    this.weaponLevel = 1;
    this.stolenWeapons = [];
    this.activeStolenIdx = -1;
    this.ringBank = 0;
    this.onGrindRail = false;
    this.transformTier = 1;
    this.maxHp = this.hero.baseHp;
    this.hp = this.maxHp;
    this.recentSplits = [];
    this.lastClear = null;
    this.resultCommitted = false;
    this.state = 'RUNNING';
    this.setupStage(0, false);
  }

  public advanceToNextStage(): void {
    if (this.state !== 'STAGE_CLEAR') return;
    if (this.stageIdx + 1 >= this.stages.length) {
      this.finishRun(true);
      return;
    }
    this.stageIdx += 1;
    this.state = 'RUNNING';
    this.setupStage(this.stageIdx, false);
    this.lastTimestamp = performance.now();
  }

  private setupStage(idx: number, initialStart: boolean): void {
    this.stageIdx = idx;
    this.currentStage = this.stages[idx];
    this.layout = generateStageLayout(this.currentStage, this.difficulty);

    this.px = 120;
    this.py = this.layout.floorY;
    this.pvx = 0;
    this.pvy = 0;
    this.facing = 1;
    this.grounded = true;
    this.coyoteTimer = 0.1;
    this.flightFuel = this.getMaxFlightFuel();
    this.isFlying = false;
    this.invulnTimer = 0.6;
    this.hurtFlashTimer = 0;
    this.attackCooldown = 0;
    this.chargeTimer = 0;
    this.spinDashTimer = 0;
    this.dashCooldown = 0;
    this.speedBoostTimer = 0;
    this.stageTookDamage = false;
    this.stageElapsedSec = 0;

    this.camX = 0;
    this.bossGateLocked = false;
    this.bossIntroTimer = 0;
    this.bossArenaGateProgress = 0;
    this.bossLandingTriggered = false;
    this.bossDefeated = false;
    this.bossDropVacuumDelay = 0;
    this.stageClearDelay = 0;
    this.boss = null;
    this.projectiles = [];
    this.drops = [];
    this.particles = [];
    this.callouts = [];
    this.onGrindRail = false;
    this.crumbleStates = this.layout.crumbleBridges.map((bridge) => ({
      bridge,
      state: 'solid' as const,
      timer: 0,
    }));
    this.currentGhostFrames = [];
    this.pbGhost = loadStageGhost(this.currentStage.stageNumber);
    this.rings = this.layout.rings.map((r) => ({ ...r }));

    this.slimes = this.layout.slimes.map((s) => ({
      uid: this.nextUid++,
      x: s.x,
      y: s.y,
      vx: 0,
      vy: 0,
      hp: s.hp,
      maxHp: s.hp,
      damage: s.damage,
      radius: s.radius,
      kind: s.kind,
      color: s.color,
      glow: s.glow,
      hopTimer: 0.4 + Math.random() * 0.9,
      shootTimer: 1.4 + Math.random() * 1.4,
      wobblePhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
    }));

    this.banner = {
      title: `ACT ${String(this.currentStage.stageNumber).padStart(3, '0')} · READY!`,
      subtitle: `${this.currentStage.boss.name} Awaits (${this.currentStage.boss.subtitle})`,
      color: this.currentStage.accentHex,
      ttl: initialStart ? 3.2 : 2.8,
    };

    if (this.audio) {
      if (initialStart) this.audio.unlock();
      this.audio.setBossThemeOverride(null);
      this.audio.setMusicTheme(this.currentStage.musicTheme, this.currentStage.stageNumber);
    }

    this.pushHud();
  }

  private getMaxFlightFuel(): number {
    return this.hero.flightMaxFuel * (1 + Math.max(0, this.transformTier - 1) * 0.06);
  }

  private getPlayerDamageMult(): number {
    return 1 + Math.max(0, this.transformTier - 1) * 0.06;
  }

  private getInputSnapshot(): {
    moveX: number;
    jumpHeld: boolean;
    attackHeld: boolean;
    dashPressed: boolean;
  } {
    const kb = this.keyBindings;
    let moveX = 0;
    if (isKeySetDown(this.keys, 'p1_left', kb) || isKeySetDown(this.keys, 'p2_left', kb)) {
      moveX -= 1;
    }
    if (isKeySetDown(this.keys, 'p1_right', kb) || isKeySetDown(this.keys, 'p2_right', kb)) {
      moveX += 1;
    }

    let jumpHeld =
      isKeySetDown(this.keys, 'p1_jump', kb) ||
      isKeySetDown(this.keys, 'p2_jump', kb) ||
      this.keys.has('Space');
    let attackHeld =
      isKeySetDown(this.keys, 'p1_light', kb) ||
      isKeySetDown(this.keys, 'p1_shoot', kb) ||
      isKeySetDown(this.keys, 'p1_heavy', kb);
    let dashPressed =
      isKeySetDown(this.keys, 'p1_dash', kb) || isKeySetDown(this.keys, 'p1_special', kb);

    if (navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] ?? 0;
        if (Math.abs(ax) > 0.25) moveX = ax > 0 ? 1 : -1;
        if (pad.buttons[14]?.pressed) moveX = -1;
        if (pad.buttons[15]?.pressed) moveX = 1;
        if (pad.buttons[0]?.pressed) jumpHeld = true;
        if (pad.buttons[2]?.pressed || pad.buttons[5]?.pressed) attackHeld = true;
        if (pad.buttons[1]?.pressed || pad.buttons[7]?.pressed) dashPressed = true;
        break;
      }
    }

    return { moveX, jumpHeld, attackHeld, dashPressed };
  }

  private loop = (timestamp: number): void => {
    if (this.destroyed) return;
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (this.state === 'RUNNING') {
      this.update(dt);
    }
    this.render();

    this.hudAccum += dt;
    if (this.hudAccum >= 0.066) {
      this.hudAccum = 0;
      this.pushHud();
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    if (this.banner) {
      this.banner.ttl -= dt;
      if (this.banner.ttl <= 0) this.banner = null;
    }
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 26);

    // Cinematic pause when entering Boss Section: center camera, close left/right borders, beam boss in
    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
      const elapsed = this.bossIntroDuration - this.bossIntroTimer;
      this.bossArenaGateProgress = Math.min(1, elapsed / 0.45);

      const { w, h } = this.getViewSize();
      const arenaCam = computeBossArenaCamera({
        canvasWidth: w,
        canvasHeight: h,
        arenaLeft: this.layout.arenaLeft,
        arenaRight: this.layout.arenaRight,
      });
      this.camX += (arenaCam.camX - this.camX) * Math.min(1, dt * 6.5);

      // Settle player cleanly onto the left half of the centered boss arena
      this.pvx = 0;
      this.pvy = 0;
      this.isFlying = false;
      this.facing = 1;
      if (this.px < this.layout.arenaLeft + 76) {
        this.px = Math.min(this.layout.arenaLeft + 76, this.px + 260 * dt);
      }
      if (this.py < this.layout.floorY) {
        this.py = Math.min(this.layout.floorY, this.py + 460 * dt);
      }

      // Drop boss visibly from warp beam onto arena floor
      if (this.boss) {
        const dropProgress = Math.max(0, Math.min(1, (elapsed - 0.35) / 0.72));
        const eased = 1 - Math.pow(1 - dropProgress, 3);
        this.boss.y = this.layout.floorY - 360 * (1 - eased);
        this.boss.wobblePhase += dt * 4;
        if (dropProgress >= 1 && !this.bossLandingTriggered) {
          this.bossLandingTriggered = true;
          this.boss.y = this.layout.floorY;
          this.screenShake = 11;
          this.audio?.playLand();
          this.spawnParticles(this.boss.x, this.boss.y, 18, this.boss.accentHex);
        }
      }

      this.updateEffects(dt);
      if (this.bossIntroTimer <= 0) {
        this.pushHud();
      }
      return;
    }

    this.runElapsedSec += dt;
    this.stageElapsedSec += dt;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.spinDashTimer > 0) this.spinDashTimer = Math.max(0, this.spinDashTimer - dt);
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    if (this.transformBeamTimer > 0) this.transformBeamTimer = Math.max(0, this.transformBeamTimer - dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Handle delay after boss defeat so player watches auto-vacuum collect every boss drop before Split Modal
    if (this.bossDefeated) {
      this.bossDropVacuumDelay = Math.max(0, this.bossDropVacuumDelay - dt);
      this.stageClearDelay -= dt;
      if (this.stageClearDelay <= 0) {
        this.completeStage();
        return;
      }
    }

    const input = this.getInputSnapshot();
    const jumpJustPressed = input.jumpHeld && !this.prevJumpHeld;
    this.prevJumpHeld = input.jumpHeld;

    const wepSpec = getWeaponUpgradeSpec(this.hero.id, this.weaponLevel);
    const ringBonus = computeRingShieldBonus(this.ringBank);
    const tierSpeedMult = 1 + Math.max(0, this.transformTier - 1) * 0.025;
    const boostMult = this.speedBoostTimer > 0 ? 1.48 : 1;
    const maxSpeed =
      this.hero.moveSpeed * (1 + wepSpec.speedBonus + ringBonus.speedBonus) * tierSpeedMult * boostMult;

    if (input.moveX !== 0) {
      this.facing = input.moveX > 0 ? 1 : -1;
      const accel = this.grounded ? 2600 : 1850;
      this.pvx += input.moveX * accel * dt;
      if (Math.abs(this.pvx) > maxSpeed && this.spinDashTimer <= 0) {
        this.pvx = Math.sign(this.pvx) * maxSpeed;
      }
      this.walkCycle += dt * (this.hero.id === 'sonic' ? 16 : 12);
    } else if (this.spinDashTimer <= 0) {
      const friction = this.grounded ? 2200 : 650;
      if (Math.abs(this.pvx) <= friction * dt) {
        this.pvx = 0;
      } else {
        this.pvx -= Math.sign(this.pvx) * friction * dt;
      }
    }

    // Sonic Spin-Dash / Mega Slide Dash
    if (input.dashPressed && this.dashCooldown <= 0) {
      this.dashCooldown = this.hero.id === 'sonic' ? 0.52 : 0.7;
      this.spinDashTimer = this.hero.id === 'sonic' ? 0.34 : 0.2;
      this.pvx = this.facing * (this.hero.id === 'sonic' ? 760 : 610);
      if (this.hero.id === 'sonic') {
        this.invulnTimer = Math.max(this.invulnTimer, 0.34);
      }
      this.audio?.playDash();
      this.spawnParticles(this.px, this.py - 18, 8, this.hero.secondaryColor);
    }

    // Jump + Hold-Jump Short Flight / Hover
    const maxFuel = this.getMaxFlightFuel();
    const jf = stepJumpAndFlight({
      grounded: this.grounded,
      vy: this.pvy,
      jumpHeld: input.jumpHeld,
      jumpJustPressed,
      coyoteTimer: this.coyoteTimer,
      flightFuel: this.flightFuel,
      maxFlightFuel: maxFuel,
      jumpVelocity: this.hero.jumpVelocity,
      flightLiftAccel: this.hero.flightLiftAccel,
      flightMaxUpSpeed: this.hero.flightMaxUpSpeed,
      gravity: GRAVITY,
      dt,
    });
    this.pvy = jf.vy;
    this.coyoteTimer = jf.coyoteTimer;
    this.flightFuel = jf.flightFuel;
    this.isFlying = jf.isFlying;
    if (jf.didJump) {
      this.grounded = false;
      this.audio?.playJump(false);
      this.spawnParticles(this.px, this.py, 5, '#e2e8f0');
    }
    if (this.isFlying && Math.random() < 0.65) {
      this.spawnParticles(
        this.px - this.facing * 6,
        this.py - 6,
        1,
        this.hero.id === 'mega' ? '#facc15' : '#38bdf8',
      );
    }

    // Integrate player position + one-way platform & floor resolution
    const prevPy = this.py;
    this.px += this.pvx * dt;
    this.py += this.pvy * dt;

    const leftBound = this.bossGateLocked ? this.layout.arenaLeft + 18 : 22;
    const rightBound = this.bossGateLocked
      ? this.layout.arenaRight - 18
      : this.layout.stageWidth - 22;
    this.px = Math.max(leftBound, Math.min(rightBound, this.px));

    // Update crumbling bridges
    for (const cb of this.crumbleStates) {
      if (cb.state === 'shaking') {
        cb.timer -= dt;
        if (cb.timer <= 0) {
          cb.state = 'gone';
          cb.timer = 2.8;
          this.spawnParticles(cb.bridge.x + cb.bridge.w * 0.5, cb.bridge.y + 8, 8, '#f59e0b');
        }
      } else if (cb.state === 'gone') {
        cb.timer -= dt;
        if (cb.timer <= 0) {
          cb.state = 'solid';
          cb.timer = 0;
        }
      }
    }

    let landed = false;
    let grindingNow = false;
    if (this.py >= this.layout.floorY) {
      this.py = this.layout.floorY;
      if (this.pvy > 120) this.audio?.playLand();
      this.pvy = 0;
      landed = true;
    } else if (this.pvy >= 0) {
      // Check Grind Rails first for blazing high-speed spark rail ride!
      for (const rail of this.layout.grindRails) {
        if (
          this.px >= rail.x - 6 &&
          this.px <= rail.x + rail.w + 6 &&
          prevPy <= rail.y + 10 &&
          this.py >= rail.y - 2
        ) {
          this.py = rail.y;
          this.pvy = 0;
          landed = true;
          grindingNow = true;
          const railDir = this.pvx < -20 ? -1 : 1;
          this.facing = railDir;
          this.pvx = railDir * Math.max(Math.abs(this.pvx), maxSpeed * 1.42);
          if (Math.random() < 0.72) {
            this.spawnParticles(this.px - railDir * 6, this.py, 1, rail.color);
          }
          break;
        }
      }
      if (!landed) {
        for (const cb of this.crumbleStates) {
          if (cb.state === 'gone') continue;
          const br = cb.bridge;
          if (
            this.px >= br.x - 8 &&
            this.px <= br.x + br.w + 8 &&
            prevPy <= br.y + 8 &&
            this.py >= br.y
          ) {
            this.py = br.y;
            this.pvy = 0;
            landed = true;
            if (cb.state === 'solid') {
              cb.state = 'shaking';
              cb.timer = 0.62;
            }
            break;
          }
        }
      }
      if (!landed) {
        for (const plat of this.layout.platforms) {
          if (
            this.px >= plat.x - 10 &&
            this.px <= plat.x + plat.w + 10 &&
            prevPy <= plat.y + 6 &&
            this.py >= plat.y
          ) {
            this.py = plat.y;
            this.pvy = 0;
            landed = true;
            break;
          }
        }
      }
    }
    this.onGrindRail = grindingNow;
    this.grounded = landed;

    // Record compact ghost keyframe for speedrun PB racing
    if (!this.bossDefeated) {
      recordGhostSample(this.currentGhostFrames, {
        t: this.stageElapsedSec,
        x: this.px,
        y: this.py,
        facing: this.facing,
      });
    }

    // Springs & Sonic Boost Pads
    for (const sp of this.layout.springs) {
      if (Math.abs(this.px - sp.x) < 26 && Math.abs(this.py - sp.y) < 18 && this.pvy >= -60) {
        this.pvy = sp.vyBoost;
        this.grounded = false;
        this.flightFuel = Math.min(maxFuel, this.flightFuel + maxFuel * 0.55);
        this.audio?.playJump(true);
        this.spawnParticles(sp.x, sp.y - 8, 10, '#facc15');
      }
    }
    for (const pad of this.layout.boostPads) {
      if (this.grounded && this.px >= pad.x && this.px <= pad.x + pad.w && Math.abs(this.py - pad.y) < 10) {
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 0.9);
        this.pvx = this.facing * (maxSpeed + pad.speedBonus);
      }
    }

    // Weapons: Mega Buster shots/charge vs Sonic Spin-Dash attack button
    this.handlePlayerAttack(input.attackHeld, dt, wepSpec);
    this.prevAttackHeld = input.attackHeld;

    // Boss Gate Trigger
    if (!this.bossGateLocked && this.px >= this.layout.gateX) {
      this.triggerBossEncounter();
    }

    // Update entities
    this.updateRings();
    this.updateSlimes(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateDrops(dt);
    this.updateEffects(dt);
    this.evaluateTransformations();

    // Camera follow (centers on Boss Arena cleanly when locked)
    const { w, h } = this.getViewSize();
    const baseScale = Math.max(0.8, Math.min(1.25, h / 680));
    const baseViewW = w / baseScale;
    const targetCamX = this.bossGateLocked
      ? computeBossArenaCamera({
          canvasWidth: w,
          canvasHeight: h,
          arenaLeft: this.layout.arenaLeft,
          arenaRight: this.layout.arenaRight,
        }).camX
      : Math.max(0, Math.min(this.layout.stageWidth - baseViewW, this.px - baseViewW * 0.36));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8.5);
  }

  private handlePlayerAttack(
    attackHeld: boolean,
    dt: number,
    wepSpec: ReturnType<typeof getWeaponUpgradeSpec>,
  ): void {
    if (this.hero.id === 'mega') {
      if (attackHeld) {
        this.chargeTimer += dt;
        if (this.attackCooldown <= 0 && this.chargeTimer < 0.25) {
          this.fireMegaBuster(false, wepSpec);
          this.attackCooldown = wepSpec.cooldown;
        }
      } else {
        if (this.prevAttackHeld && this.chargeTimer >= 0.45) {
          this.fireMegaBuster(true, wepSpec);
          this.attackCooldown = wepSpec.cooldown;
        }
        this.chargeTimer = 0;
      }
    } else {
      // Sonic: Pressing attack launches a rapid Spin-Dash Roll / Air Homing Strike
      if (attackHeld && !this.prevAttackHeld && this.attackCooldown <= 0) {
        this.attackCooldown = wepSpec.cooldown;
        this.spinDashTimer = 0.28;
        this.invulnTimer = Math.max(this.invulnTimer, 0.28);
        // Homing snap if airborne near a slime or boss (Lv.3+ enhanced range)
        let targetX = this.px + this.facing * 200;
        let targetY = this.py;
        let foundTarget = false;
        const snapRange = this.weaponLevel >= 3 ? 280 : 165;
        let bestDist = snapRange;
        for (const s of this.slimes) {
          const d = Math.hypot(s.x - this.px, s.y - 16 - (this.py - 20));
          if (d < bestDist) {
            bestDist = d;
            targetX = s.x;
            targetY = s.y - 14;
            foundTarget = true;
          }
        }
        if (this.boss && this.boss.hp > 0) {
          const bd = Math.hypot(this.boss.x - this.px, this.boss.y - 36 - (this.py - 20));
          if (bd < bestDist + 40) {
            targetX = this.boss.x;
            targetY = this.boss.y - 34;
            foundTarget = true;
          }
        }
        if (!this.grounded && foundTarget) {
          const dx = targetX - this.px;
          const dy = targetY - this.py;
          const len = Math.max(1, Math.hypot(dx, dy));
          this.pvx = (dx / len) * 690;
          this.pvy = (dy / len) * 690;
          this.facing = dx >= 0 ? 1 : -1;
        } else {
          this.pvx = this.facing * 720;
        }
        this.audio?.playDash();
        this.spawnParticles(this.px, this.py - 18, 9, '#38bdf8');
      }
    }
  }

  public cycleStolenWeapon(delta = 1): void {
    const total = this.stolenWeapons.length;
    if (total === 0) return;
    // Slots: -1 (default), 0..total-1 (stolen boss weapons)
    const slotCount = total + 1;
    const shifted = ((this.activeStolenIdx + 1 + delta) % slotCount + slotCount) % slotCount;
    this.activeStolenIdx = shifted - 1;
    const active = this.activeStolenIdx >= 0 ? this.stolenWeapons[this.activeStolenIdx] : null;
    this.callouts.push({
      x: this.px,
      y: this.py - 56,
      vy: -36,
      text: active ? `EQUIP: ${active.name}` : `EQUIP: ${this.hero.name.toUpperCase()}`,
      color: active ? active.color : '#38bdf8',
      life: 1.0,
      maxLife: 1.0,
    });
    this.pushHud();
  }

  public selectStolenWeapon(index: number): void {
    if (index < -1 || index >= this.stolenWeapons.length) return;
    this.activeStolenIdx = index;
    const active = index >= 0 ? this.stolenWeapons[index] : null;
    this.callouts.push({
      x: this.px,
      y: this.py - 56,
      vy: -36,
      text: active ? `EQUIP: ${active.name}` : `EQUIP: ${this.hero.name.toUpperCase()}`,
      color: active ? active.color : '#38bdf8',
      life: 1.0,
      maxLife: 1.0,
    });
    this.pushHud();
  }

  private fireMegaBuster(
    charged: boolean,
    wepSpec: ReturnType<typeof getWeaponUpgradeSpec>,
  ): void {
    const stolen = this.activeStolenIdx >= 0 ? this.stolenWeapons[this.activeStolenIdx] : null;
    const dmgMult = this.getPlayerDamageMult() * (stolen?.damageMult ?? 1);
    const baseDmg = wepSpec.damage * dmgMult * (charged ? 2.4 : 1);
    const count = charged ? 1 : wepSpec.projectileCount + (stolen?.extraProjectiles ?? 0);
    const speed = charged ? 920 : 760;
    const boltColor = stolen ? stolen.color : charged ? '#facc15' : '#38bdf8';

    for (let i = 0; i < count; i++) {
      const spreadIdx = count === 1 ? 0 : i - (count - 1) / 2;
      const vy = spreadIdx * 85;
      this.projectiles.push({
        x: this.px + this.facing * 20,
        y: this.py - 22 + spreadIdx * 4,
        vx: this.facing * speed,
        vy,
        damage: Math.round(baseDmg),
        radius: charged ? 16 : 6 + Math.min(4, this.weaponLevel * 0.5),
        color: boltColor,
        fromPlayer: true,
        pierceLeft: (charged ? wepSpec.pierce + 3 : wepSpec.pierce) + (stolen?.bonusPierce ?? 0),
        blastRadius: (charged ? Math.max(55, wepSpec.blastRadius + 24) : wepSpec.blastRadius) + (stolen?.bonusBlast ?? 0),
        charged,
        life: 1.35,
        hitIds: new Set<number>(),
      });
    }
    this.audio?.playGunshot(charged ? 'plasma_cannon' : 'beam_laser');
  }

  private triggerBossEncounter(): void {
    this.bossGateLocked = true;
    this.bossIntroTimer = this.bossIntroDuration;
    this.bossArenaGateProgress = 0;
    this.bossLandingTriggered = false;
    this.keys.clear();
    this.pvx = 0;
    this.pvy = 0;
    this.spinDashTimer = 0;
    this.chargeTimer = 0;
    this.px = Math.max(this.px, this.layout.arenaLeft + 52);

    // Clear trailing projectiles & non-boss slimes inside boss arena before showdown
    this.projectiles = [];
    this.slimes = this.slimes.filter((s) => s.x < this.layout.arenaLeft - 40);

    const st = this.currentStage;
    this.boss = {
      x: this.layout.arenaRight - 140,
      y: this.layout.floorY - 360,
      vx: 0,
      vy: 0,
      hp: st.bossHp,
      maxHp: st.bossHp,
      damage: st.bossDamage,
      speed: st.bossSpeed,
      radius: 34,
      color: `#${(st.boss.primaryColor & 0xffffff).toString(16).padStart(6, '0')}`,
      accentHex: st.accentHex,
      facing: -1,
      state: 'idle',
      stateTimer: 0.7,
      actionCooldown: 0.9,
      hitFlash: 0,
      wobblePhase: 0,
      summonedCount: 0,
    };

    this.banner = {
      title: `WARNING · ${st.boss.name.toUpperCase()}`,
      subtitle: st.subtitle,
      color: st.accentHex,
      ttl: 3.4,
    };
    this.screenShake = 8;
    this.audio?.playBossEntrance();
    this.audio?.setBossThemeOverride(st.bossTrack);
    this.pushHud();
  }

  private updateRings(): void {
    const vacuumArena = this.bossDefeated && this.bossDropVacuumDelay <= 0;
    for (const r of this.rings) {
      if (r.collected) continue;
      const dist = Math.hypot(this.px - r.x, this.py - 20 - r.y);
      const shouldPull = dist <= 150 || (vacuumArena && r.x >= this.layout.arenaLeft - 40);
      if (shouldPull) {
        const pullSpeed = vacuumArena ? 960 : 500;
        const step = pullSpeed * 0.016;
        r.x += ((this.px - r.x) / Math.max(1, dist)) * step;
        r.y += ((this.py - 20 - r.y) / Math.max(1, dist)) * step;
      }
      if (dist <= 28) {
        r.collected = true;
        this.coinsCollected += 1;
        this.ringBank = Math.min(RING_SHIELD_MAX, this.ringBank + 1);
        this.score += r.value;
        this.audio?.playPickup('xp');
        this.callouts.push({
          x: r.x,
          y: r.y - 10,
          vy: -38,
          text:
            this.ringBank === RING_SHIELD_MIN
              ? 'RING SHIELD ARMED!'
              : `+${r.value}`,
          color: this.ringBank === RING_SHIELD_MIN ? '#fde047' : '#facc15',
          life: 0.65,
          maxLife: 0.65,
        });
      }
    }
  }

  private updateSlimes(dt: number): void {
    const wepSpec = getWeaponUpgradeSpec(this.hero.id, this.weaponLevel);
    const dmgMult = this.getPlayerDamageMult();
    const alive: ActiveSlime[] = [];

    for (const s of this.slimes) {
      if (s.hp <= 0) continue;
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);
      s.wobblePhase += dt * 7.2;

      const distToPlayer = Math.abs(this.px - s.x);
      s.hopTimer -= dt;
      if (s.y >= this.layout.floorY - 1 && s.hopTimer <= 0) {
        s.hopTimer = s.kind === 'giant' ? 1.15 : 0.72 + Math.random() * 0.45;
        const chaseDir = distToPlayer < 620 ? Math.sign(this.px - s.x) || -1 : (Math.random() < 0.5 ? -1 : 1);
        s.vx = chaseDir * (s.kind === 'giant' ? 95 : 135);
        s.vy = -(s.kind === 'giant' ? 490 : 410);
      }

      if (s.kind === 'spitter' && distToPlayer < 520) {
        s.shootTimer -= dt;
        if (s.shootTimer <= 0) {
          s.shootTimer = 2.4;
          const dir = Math.sign(this.px - s.x) || -1;
          this.projectiles.push({
            x: s.x,
            y: s.y - s.radius * 0.7,
            vx: dir * 280,
            vy: -130,
            damage: Math.max(6, Math.round(s.damage * 0.8)),
            radius: 6,
            color: s.glow,
            fromPlayer: false,
            pierceLeft: 0,
            blastRadius: 0,
            charged: false,
            life: 2.2,
            hitIds: new Set(),
          });
        }
      }

      s.vy = Math.min(820, s.vy + GRAVITY * 0.78 * dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.y >= this.layout.floorY) {
        s.y = this.layout.floorY;
        s.vy = 0;
        s.vx *= 0.82;
      }
      s.x = Math.max(40, Math.min(this.layout.stageWidth - 40, s.x));

      // Check Sonic Stomp or Spin-Dash hit against slime!
      const dx = this.px - s.x;
      const dy = this.py - 16 - (s.y - s.radius * 0.55);
      const hitDist = Math.hypot(dx, dy);

      if (hitDist <= s.radius + 18) {
        const isFallingStomp =
          this.pvy > 40 && this.py <= s.y - s.radius * 0.25 && (this.hero.id === 'sonic' || this.pvy > 180);
        const isSonicSpinning = this.hero.id === 'sonic' && this.spinDashTimer > 0;

        if (isFallingStomp || isSonicSpinning) {
          const stompDmg = Math.round(
            wepSpec.damage *
              dmgMult *
              (this.hero.id === 'sonic' ? (isSonicSpinning ? 1.25 : 1.15) : 0.75),
          );
          this.damageSlime(s, stompDmg, true);
          if (isFallingStomp) {
            this.pvy = -560;
            this.grounded = false;
            this.flightFuel = Math.min(
              this.getMaxFlightFuel(),
              this.flightFuel + this.getMaxFlightFuel() * 0.42,
            );
            this.audio?.playJump(true);
          }
          // Sonic shoe shockwave damages adjacent slimes!
          if (this.hero.id === 'sonic' && wepSpec.blastRadius > 0) {
            for (const other of this.slimes) {
              if (other !== s && other.hp > 0 && Math.hypot(other.x - s.x, other.y - s.y) <= wepSpec.blastRadius) {
                this.damageSlime(other, Math.round(stompDmg * 0.65), false);
              }
            }
          }
        } else if (this.invulnTimer <= 0) {
          this.damagePlayer(s.damage);
        }
      }

      if (s.hp > 0) alive.push(s);
    }
    this.slimes = alive;
  }

  private damageSlime(s: ActiveSlime, dmg: number, critStyle: boolean): void {
    s.hp -= dmg;
    s.hitFlash = 0.1;
    s.vy = -190;
    this.audio?.playImpact(critStyle, critStyle);
    this.spawnParticles(s.x, s.y - s.radius * 0.6, 7, s.color);
    this.callouts.push({
      x: s.x,
      y: s.y - s.radius - 10,
      vy: -42,
      text: `${dmg}`,
      color: critStyle ? '#facc15' : '#ffffff',
      life: 0.55,
      maxLife: 0.55,
    });

    if (s.hp <= 0) {
      this.kills += 1;
      this.combo += 1;
      this.comboTimer = 2.8;
      this.score += (s.kind === 'giant' ? 160 : 80) + Math.min(120, this.combo * 8);
      this.spawnParticles(s.x, s.y - s.radius * 0.6, 14, s.glow);

      const drops = rollMegaSonicDrops({
        isBoss: false,
        rngValue: Math.random(),
        playerHpRatio: this.hp / Math.max(1, this.maxHp),
        weaponLevel: this.weaponLevel,
      });
      this.spawnDropList(s.x, s.y - 16, drops);
    }
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b || b.hp <= 0) return;

    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.wobblePhase += dt * 5;
    b.facing = this.px >= b.x ? 1 : -1;
    b.stateTimer -= dt;

    if (b.state === 'idle') {
      const dist = this.px - b.x;
      b.vx = Math.abs(dist) > 85 ? Math.sign(dist) * b.speed * 0.85 : 0;
      b.actionCooldown -= dt;
      if (b.actionCooldown <= 0) {
        const roll = Math.random();
        if (roll < 0.36) {
          b.state = 'jump';
          b.vy = -720;
          b.vx = b.facing * b.speed * 1.45;
          b.stateTimer = 1.25;
        } else if (roll < 0.68) {
          b.state = 'dash_windup';
          b.vx = 0;
          b.stateTimer = 0.42;
        } else {
          b.state = 'volley';
          b.vx = 0;
          b.stateTimer = 0.55;
          this.fireBossVolley(b);
          // Occasionally summon a bouncing slime minion
          if (b.summonedCount < 4 && this.slimes.length < 4 && Math.random() < 0.45) {
            b.summonedCount += 1;
            this.slimes.push({
              uid: this.nextUid++,
              x: (this.layout.arenaLeft + this.layout.arenaRight) * 0.5 + (Math.random() - 0.5) * 180,
              y: this.layout.floorY - 120,
              vx: 0,
              vy: 0,
              hp: Math.round(28 + this.currentStage.stageNumber * 1.5),
              maxHp: Math.round(28 + this.currentStage.stageNumber * 1.5),
              damage: Math.max(8, Math.round(b.damage * 0.65)),
              radius: 15,
              kind: 'hopper',
              color: this.currentStage.slimeColor,
              glow: this.currentStage.slimeGlow,
              hopTimer: 0.3,
              shootTimer: 99,
              wobblePhase: 0,
              hitFlash: 0,
            });
          }
        }
        b.actionCooldown = 1.15;
      }
    } else if (b.state === 'dash_windup' && b.stateTimer <= 0) {
      b.state = 'dash';
      b.vx = b.facing * Math.min(620, b.speed * 3.1);
      b.stateTimer = 0.42;
      this.audio?.playDash();
    } else if (b.state === 'dash' && b.stateTimer <= 0) {
      b.state = 'idle';
      b.vx = 0;
      b.stateTimer = 0.5;
    } else if (b.state === 'jump' && b.y >= this.layout.floorY && b.vy >= 0) {
      b.state = 'idle';
      b.vx = 0;
      this.screenShake = Math.max(this.screenShake, 5);
      this.spawnParticles(b.x, b.y, 12, b.accentHex);
    } else if (b.state === 'volley' && b.stateTimer <= 0) {
      b.state = 'idle';
    }

    b.vy = Math.min(920, b.vy + GRAVITY * 0.85 * dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= this.layout.floorY) {
      b.y = this.layout.floorY;
      b.vy = 0;
    }
    b.x = Math.max(this.layout.arenaLeft + 44, Math.min(this.layout.arenaRight - 44, b.x));

    // Player Stomp / Spin-Dash or Contact Collision with Boss
    const wepSpec = getWeaponUpgradeSpec(this.hero.id, this.weaponLevel);
    const dmgMult = this.getPlayerDamageMult();
    const dx = this.px - b.x;
    const dy = this.py - 18 - (b.y - b.radius * 0.85);
    if (Math.hypot(dx, dy) <= b.radius + 20) {
      const isStomp =
        this.pvy > 20 && this.py <= b.y - b.radius * 0.45 && (this.hero.id === 'sonic' || this.pvy > 180);
      const isSonicDash = this.hero.id === 'sonic' && this.spinDashTimer > 0;
      if (isStomp || isSonicDash) {
        const dmg = Math.round(wepSpec.damage * dmgMult * (this.hero.id === 'sonic' ? 1.25 : 0.85));
        this.damageBoss(dmg, true);
        if (isStomp) {
          this.pvy = -610;
          this.grounded = false;
          this.flightFuel = Math.min(
            this.getMaxFlightFuel(),
            this.flightFuel + this.getMaxFlightFuel() * 0.5,
          );
          this.audio?.playJump(true);
        } else {
          this.pvx = -Math.sign(dx || -1) * 320;
          this.spinDashTimer = 0;
        }
      } else if (this.invulnTimer <= 0) {
        this.damagePlayer(b.damage);
      }
    }
  }

  private fireBossVolley(b: ActiveBoss): void {
    const count = 3 + Math.min(3, Math.floor(this.stageIdx / 25));
    const baseAngle = Math.atan2(this.py - 20 - (b.y - 36), this.px - b.x);
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 0.22;
      const ang = baseAngle + offset;
      const spd = 290 + Math.min(140, this.stageIdx * 1.4);
      this.projectiles.push({
        x: b.x + Math.cos(ang) * 26,
        y: b.y - 36 + Math.sin(ang) * 26,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        damage: b.damage,
        radius: 8,
        color: b.accentHex,
        fromPlayer: false,
        pierceLeft: 0,
        blastRadius: 0,
        charged: false,
        life: 2.6,
        hitIds: new Set(),
      });
    }
  }

  private damageBoss(dmg: number, crit: boolean): void {
    const b = this.boss;
    if (!b || b.hp <= 0) return;

    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 0.12;
    this.audio?.playImpact(true, crit);
    this.spawnParticles(b.x, b.y - 34, 8, b.accentHex);
    this.callouts.push({
      x: b.x + (Math.random() - 0.5) * 26,
      y: b.y - b.radius * 2 - 12,
      vy: -48,
      text: `${dmg}`,
      color: crit ? '#facc15' : '#ffffff',
      life: 0.65,
      maxLife: 0.65,
    });

    if (b.hp <= 0 && !this.bossDefeated) {
      this.bossDefeated = true;
      this.bossDropVacuumDelay = 0.25;
      this.stageClearDelay = 1.55;
      this.bossesSlain += 1;
      this.kills += 1;
      this.score += 550 + this.currentStage.stageNumber * 40;
      this.screenShake = 12;
      this.projectiles = [];
      this.audio?.playStageClear();
      this.spawnParticles(b.x, b.y - 34, 34, b.accentHex);

      // Unlock / record boss defeat in Boss Vault
      const nativeMode = this.currentStage.boss.modes[0] ?? 'story';
      const { newlyUnlocked } = recordBossDefeat(this.currentStage.boss.id, nativeMode);
      this.onBossCompendiumUpdated?.();

      // Mega Man Weapon-Steal: acquire defeated boss's Master Weapon!
      const stolen = deriveStolenWeapon(this.currentStage.boss);
      if (!this.stolenWeapons.some((w) => w.id === stolen.id)) {
        this.stolenWeapons.push(stolen);
        this.activeStolenIdx = this.stolenWeapons.length - 1;
        this.callouts.push({
          x: this.px,
          y: this.py - 68,
          vy: -30,
          text: `GET EQUIPPED: ${stolen.name}!`,
          color: stolen.color,
          life: 1.9,
          maxLife: 1.9,
        });
      }
      this.banner = {
        title: newlyUnlocked
          ? `BOSS VAULT UNLOCKED · ${this.currentStage.boss.name.toUpperCase()}`
          : `${this.currentStage.boss.name.toUpperCase()} DEFEATED!`,
        subtitle: 'Auto-Collecting All Boss Upgrades & Heals...',
        color: '#fbbf24',
        ttl: 3.0,
      };

      // Bosses ALWAYS drop multiple weapon + health upgrades!
      const drops = rollMegaSonicDrops({
        isBoss: true,
        rngValue: Math.random(),
        playerHpRatio: this.hp / Math.max(1, this.maxHp),
        weaponLevel: this.weaponLevel,
      });
      this.spawnDropList(b.x, b.y - 38, drops);
    }
  }

  private spawnDropList(x: number, y: number, kinds: SideScrollDropKind[]): void {
    kinds.forEach((kind, idx) => {
      const spread = kinds.length === 1 ? 0 : (idx - (kinds.length - 1) / 2) * 115;
      this.drops.push({
        uid: this.nextUid++,
        kind,
        x,
        y,
        vx: spread,
        vy: -360 - (idx % 2) * 85,
        bobPhase: Math.random() * Math.PI * 2,
        life: 16,
      });
    });
  }

  private updateProjectiles(dt: number): void {
    const kept: ActiveProjectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.fromPlayer) {
        let consumed = false;
        for (const s of this.slimes) {
          if (s.hp <= 0 || p.hitIds.has(s.uid)) continue;
          if (Math.hypot(p.x - s.x, p.y - (s.y - s.radius * 0.6)) <= p.radius + s.radius) {
            p.hitIds.add(s.uid);
            this.damageSlime(s, p.damage, p.charged);
            if (p.blastRadius > 0) {
              for (const other of this.slimes) {
                if (other !== s && other.hp > 0 && Math.hypot(other.x - p.x, other.y - p.y) <= p.blastRadius) {
                  this.damageSlime(other, Math.round(p.damage * 0.55), false);
                }
              }
            }
            if (p.pierceLeft > 0) {
              p.pierceLeft -= 1;
            } else {
              consumed = true;
              break;
            }
          }
        }
        if (!consumed && this.boss && this.boss.hp > 0 && !p.hitIds.has(-999)) {
          const b = this.boss;
          if (Math.hypot(p.x - b.x, p.y - (b.y - b.radius * 0.8)) <= p.radius + b.radius) {
            p.hitIds.add(-999);
            this.damageBoss(p.damage, p.charged);
            if (p.pierceLeft > 0) {
              p.pierceLeft -= 1;
            } else {
              consumed = true;
            }
          }
        }
        if (consumed) continue;
      } else {
        if (this.invulnTimer <= 0 && Math.hypot(p.x - this.px, p.y - (this.py - 20)) <= p.radius + 14) {
          this.damagePlayer(p.damage);
          continue;
        }
      }

      if (p.x > this.camX - 180 && p.x < this.camX + 2000 && p.y > -100 && p.y < 760) {
        kept.push(p);
      }
    }
    this.projectiles = kept;
  }

  private updateDrops(dt: number): void {
    const forceVacuum = this.bossDefeated && this.bossDropVacuumDelay <= 0;
    const kept: ActiveDrop[] = [];
    for (const d of this.drops) {
      d.life -= dt;
      if (d.life <= 0) continue;
      d.bobPhase += dt * 5;

      if (!forceVacuum) {
        d.vy = Math.min(700, d.vy + GRAVITY * 0.65 * dt);
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        if (d.y >= this.layout.floorY - 10) {
          d.y = this.layout.floorY - 10;
          d.vy = 0;
          d.vx *= 0.82;
        }
        d.x = Math.max(40, Math.min(this.layout.stageWidth - 40, d.x));
      }

      const magnetRes = stepDropMagnet({
        px: this.px,
        py: this.py - 20,
        x: d.x,
        y: d.y,
        magnetRadius: 240,
        forceVacuum,
        dt,
      });
      d.x = magnetRes.x;
      d.y = magnetRes.y;

      if (magnetRes.dist <= 30) {
        this.collectDrop(d);
        continue;
      }
      kept.push(d);
    }
    this.drops = kept;
  }

  private collectDrop(d: ActiveDrop): void {
    if (d.kind === 'weapon_up') {
      if (this.weaponLevel < MAX_WEAPON_UPGRADE_LEVEL) {
        this.weaponLevel += 1;
        recordMegaSonicBestProgress(this.currentStage.stageNumber, this.weaponLevel);
        const spec = getWeaponUpgradeSpec(this.hero.id, this.weaponLevel);
        this.audio?.playLevelUp();
        this.callouts.push({
          x: this.px,
          y: this.py - 46,
          vy: -45,
          text: `${spec.name.toUpperCase()} LV.${this.weaponLevel}!`,
          color: '#38bdf8',
          life: 1.35,
          maxLife: 1.35,
        });
      } else {
        this.score += 250;
        this.audio?.playPickup('dmg');
        this.callouts.push({
          x: this.px,
          y: this.py - 44,
          vy: -40,
          text: '+250 MAX POWER!',
          color: '#38bdf8',
          life: 1.0,
          maxLife: 1.0,
        });
      }
    } else if (d.kind === 'health_pack' || d.kind === 'mega_heal') {
      const heal = d.kind === 'mega_heal' ? Math.round(this.maxHp * 0.5) : 28;
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.audio?.playPickup('heal');
      this.callouts.push({
        x: this.px,
        y: this.py - 44,
        vy: -38,
        text: `+${heal} HP`,
        color: '#4ade80',
        life: 1.0,
        maxLife: 1.0,
      });
    } else {
      this.coinsCollected += 5;
      this.score += 300;
      this.audio?.playPickup('xp');
      this.callouts.push({
        x: this.px,
        y: this.py - 44,
        vy: -38,
        text: '+5 COINS · +300 PTS',
        color: '#facc15',
        life: 0.9,
        maxLife: 0.9,
      });
    }
  }

  private damagePlayer(dmg: number): void {
    const shieldHit = consumeRingShieldHit(this.ringBank);
    if (shieldHit.absorbed) {
      this.ringBank = shieldHit.remainingRings;
      this.invulnTimer = 0.95;
      this.hurtFlashTimer = 0.14;
      this.screenShake = 4;
      this.spawnParticles(this.px, this.py - 22, 16, '#facc15');
      this.callouts.push({
        x: this.px,
        y: this.py - 60,
        vy: -42,
        text: 'RING SHIELD ABSORBED!',
        color: '#fde047',
        life: 1.15,
        maxLife: 1.15,
      });
      this.audio?.playPickup('xp');
      return;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.85;
    this.hurtFlashTimer = 0.25;
    this.stageTookDamage = true;
    this.combo = 0;
    this.screenShake = 6;
    this.audio?.playImpact(true, false);

    if (this.hp <= 0) {
      this.finishRun(false);
    }
  }

  private evaluateTransformations(): void {
    const spec = getMegaSonicTransform({
      kills: this.kills,
      stagesCleared: this.bossesSlain,
      weaponLevel: this.weaponLevel,
      bossesSlain: this.bossesSlain,
    });
    if (spec.tier > this.transformTier) {
      this.transformTier = spec.tier;
      this.transformBeamTimer = 1.15;
      this.maxHp = this.hero.baseHp + (spec.tier - 1) * 10;
      this.hp = Math.min(this.maxHp, this.hp + 20);
      this.flightFuel = this.getMaxFlightFuel();
      this.audio?.playTransformationAwaken(spec.tier);
      this.banner = {
        title: `ASCENSION MODE ${spec.roman} · ${spec.name.toUpperCase()}`,
        subtitle: `${spec.subtitle} (+${(spec.tier - 1) * 6}% DMG · +${(spec.tier - 1) * 6}% Flight)`,
        color: spec.whiteTipHighlight ? '#f8fafc' : this.hero.accentColor,
        ttl: 3.4,
      };
      this.pushHud();
    }
  }

  private completeStage(): void {
    // Auto-collect any remaining boss drops still floating on screen!
    for (const d of this.drops) {
      this.collectDrop(d);
    }
    this.drops = [];

    const bonus = computeStageClearBonus({
      stageNumber: this.currentStage.stageNumber,
      clearTimeSec: this.stageElapsedSec,
      parTimeSec: this.currentStage.parTimeSec,
      tookDamage: this.stageTookDamage,
    });
    const stageScore = bonus.timeBonus + bonus.noHitBonus;
    this.score += stageScore;

    const split: SideScrollSplitEntry = {
      stageNumber: this.currentStage.stageNumber,
      bossName: this.currentStage.boss.name,
      clearTimeSec: Number(this.stageElapsedSec.toFixed(2)),
      parDeltaSec: bonus.parDeltaSec,
      rank: bonus.rank,
      scoreEarned: stageScore,
    };
    this.lastClear = split;
    this.recentSplits = [split, ...this.recentSplits].slice(0, 8);
    recordMegaSonicFastestStage(Number(this.stageElapsedSec.toFixed(2)));
    recordMegaSonicBestProgress(this.currentStage.stageNumber, this.weaponLevel);
    saveStageGhostIfFaster(
      this.currentStage.stageNumber,
      this.hero.id,
      Number(this.stageElapsedSec.toFixed(2)),
      this.currentGhostFrames,
    );

    this.audio?.setBossThemeOverride(null);
    if (this.stageIdx + 1 >= this.stages.length) {
      this.finishRun(true);
      return;
    }

    this.state = 'STAGE_CLEAR';
    this.pushHud();
  }

  private finishRun(victory: boolean): void {
    if (this.resultCommitted) return;
    this.resultCommitted = true;
    this.state = victory ? 'VICTORY' : 'GAME_OVER';
    this.audio?.setBossThemeOverride(null);

    const exactRunSec = Number(Math.max(0.01, this.runElapsedSec).toFixed(2));
    const elapsedRounded = Math.max(1, Math.round(exactRunSec));
    const summaryPayload = {
      mode: 'mega_sonic' as const,
      difficulty: this.difficulty,
      victory,
      kills: this.kills,
      coinsCollected: this.coinsCollected,
      runTimeSec: exactRunSec,
      score: Math.round(this.score),
      maxCombo: this.bossesSlain,
      elapsedSeconds: elapsedRounded,
      waveOrStage: this.currentStage.stageNumber,
      stageTitle: this.currentStage.title,
      finalDamage: getWeaponUpgradeSpec(this.hero.id, this.weaponLevel).damage,
      finalMaxHp: this.maxHp,
      finalArmorPct: 0,
      finalLevel: this.weaponLevel,
      transformTier: this.transformTier,
    };

    const { isNewBestScore, isNewBestProgress } = commitRunRecords(summaryPayload);
    recordLocalRun({
      ...summaryPayload,
      isNewBestScore,
      isNewBestProgress,
    });
    this.pushHud();
  }

  private spawnParticles(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 210;
      const life = 0.25 + Math.random() * 0.25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 2.5 + Math.random() * 3,
        color,
        life,
        maxLife: life,
      });
    }
  }

  private updateEffects(dt: number): void {
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      return p.life > 0;
    });
    this.callouts = this.callouts.filter((c) => {
      c.life -= dt;
      c.y += c.vy * dt;
      return c.life > 0;
    });
  }

  private pushHud(): void {
    const recs = loadRecords();
    const wepSpec = getWeaponUpgradeSpec(this.hero.id, this.weaponLevel);
    const tSpec = getTransformSpecByTier(this.transformTier);

    this.onHudUpdate({
      state: this.state,
      hero: this.hero,
      weaponLevel: this.weaponLevel,
      weaponTitle: `${wepSpec.name} (Lv.${this.weaponLevel})`,
      activeStolenWeapon:
        this.activeStolenIdx >= 0 ? this.stolenWeapons[this.activeStolenIdx] ?? null : null,
      stolenWeapons: [...this.stolenWeapons],
      activeStolenIdx: this.activeStolenIdx,
      stolenWeaponCount: this.stolenWeapons.length,
      ringBank: this.ringBank,
      ringShieldMax: RING_SHIELD_MAX,
      ringShieldActive: this.ringBank >= RING_SHIELD_MIN,
      onGrindRail: this.onGrindRail,
      ghostPbSec: this.pbGhost ? this.pbGhost.clearTimeSec : null,
      ghostDeltaSec: this.pbGhost
        ? Number((this.stageElapsedSec - this.pbGhost.clearTimeSec).toFixed(2))
        : null,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      flightFuel: this.flightFuel,
      maxFlightFuel: this.getMaxFlightFuel(),
      isFlying: this.isFlying,
      chargeRatio: this.hero.id === 'mega' ? Math.min(1, this.chargeTimer / 0.45) : 0,
      stageNumber: this.currentStage.stageNumber,
      totalStages: this.stages.length,
      stageTitle: this.currentStage.title,
      stageSubtitle: this.currentStage.subtitle,
      accentHex: this.currentStage.accentHex,
      kills: this.kills,
      coinsCollected: this.coinsCollected,
      score: Math.round(this.score),
      combo: this.combo,
      bossesSlain: this.bossesSlain,
      runElapsedSec: this.runElapsedSec,
      stageElapsedSec: this.stageElapsedSec,
      parTimeSec: this.currentStage.parTimeSec,
      bossActive: Boolean(this.boss && this.boss.hp > 0),
      bossIntroActive: this.bossIntroTimer > 0,
      bossDefeated: this.bossDefeated,
      bossHud:
        this.boss && this.boss.hp > 0
          ? {
              name: this.currentStage.boss.name,
              subtitle: this.currentStage.boss.subtitle,
              hp: Math.ceil(this.boss.hp),
              maxHp: this.boss.maxHp,
              accentHex: this.currentStage.accentHex,
            }
          : null,
      transformTier: this.transformTier,
      transformName: `Mode ${tSpec.roman} · ${tSpec.name}`,
      banner: this.banner
        ? { title: this.banner.title, subtitle: this.banner.subtitle, color: this.banner.color }
        : null,
      lastClear: this.lastClear,
      recentSplits: this.recentSplits,
      bestStage: recs.megaSonicBestStage ?? 0,
      bestLevel: recs.megaSonicBestLevel ?? 0,
      bestScore: recs.megaSonicBestScore ?? 0,
      fastestStageSec: recs.megaSonicFastestClearSec ?? 0,
      victory: this.state === 'VICTORY',
      musicTrackTitle: this.audio?.getCurrentTrackTitle() ?? 'Mode OST',
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const { w, h } = this.getViewSize();
    const st = this.currentStage;
    const baseScale = Math.max(0.8, Math.min(1.25, h / 680));
    const arenaCam = computeBossArenaCamera({
      canvasWidth: w,
      canvasHeight: h,
      arenaLeft: this.layout.arenaLeft,
      arenaRight: this.layout.arenaRight,
    });
    const worldScale = this.bossGateLocked ? arenaCam.worldScale : baseScale;

    // 1. Boss-Themed Parallax Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, st.skyTop);
    skyGrad.addColorStop(1, st.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant horizon skyline / mountains / gothic towers
    const paraX = -(this.camX * 0.25) % 240;
    ctx.fillStyle = st.horizonColor;
    ctx.globalAlpha = 0.42;
    for (let x = paraX - 240; x < w + 240; x += 120) {
      const barH = 120 + (((Math.round(x / 120) + st.stageNumber) * 37) % 110);
      if (st.motif === 'gothic') {
        ctx.beginPath();
        ctx.moveTo(x, h * 0.82);
        ctx.lineTo(x + 40, h * 0.82 - barH);
        ctx.lineTo(x + 80, h * 0.82);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(x, h * 0.82 - barH, 86, barH);
      }
    }
    ctx.globalAlpha = 1;

    ctx.save();
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    ctx.scale(worldScale, worldScale);
    const viewW = w / worldScale;
    const viewH = h / worldScale;
    const floorOffset = Math.max(0, viewH - 640);
    ctx.translate(-this.camX + shakeX, floorOffset + shakeY);

    // 2. Ground + Sonic Checkered / Mega Tile Trim
    ctx.fillStyle = st.groundColor;
    ctx.fillRect(0, this.layout.floorY, this.layout.stageWidth, 300);
    ctx.fillStyle = st.accentHex;
    ctx.fillRect(0, this.layout.floorY, this.layout.stageWidth, 6);
    for (let tx = 0; tx < this.layout.stageWidth; tx += 48) {
      if ((tx / 48) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(tx, this.layout.floorY + 6, 48, 28);
      }
    }

    // 3. Platforms, Grind Rails, Crumbling Bridges, Springs & Boost Pads
    for (const plat of this.layout.platforms) {
      ctx.fillStyle = st.platformColor;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = st.platformTrim;
      ctx.fillRect(plat.x, plat.y, plat.w, 4);
    }
    for (const rail of this.layout.grindRails) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rail.x, rail.y + 3, rail.w, 6);
      ctx.fillStyle = rail.color;
      ctx.fillRect(rail.x, rail.y, rail.w, 4);
      // Support posts
      ctx.fillStyle = 'rgba(148,163,184,0.35)';
      ctx.fillRect(rail.x + 8, rail.y + 9, 4, Math.max(0, this.layout.floorY - (rail.y + 9)));
      ctx.fillRect(rail.x + rail.w - 12, rail.y + 9, 4, Math.max(0, this.layout.floorY - (rail.y + 9)));
    }
    for (const cb of this.crumbleStates) {
      if (cb.state === 'gone') continue;
      const shakeX = cb.state === 'shaking' ? (Math.random() - 0.5) * 6 : 0;
      const br = cb.bridge;
      ctx.fillStyle = cb.state === 'shaking' ? '#f59e0b' : '#78350f';
      ctx.fillRect(br.x + shakeX, br.y, br.w, br.h);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(br.x + shakeX, br.y, br.w, br.h);
      // Crack lines marking crumbling bridge
      ctx.beginPath();
      ctx.moveTo(br.x + br.w * 0.32 + shakeX, br.y);
      ctx.lineTo(br.x + br.w * 0.4 + shakeX, br.y + br.h);
      ctx.moveTo(br.x + br.w * 0.68 + shakeX, br.y);
      ctx.lineTo(br.x + br.w * 0.6 + shakeX, br.y + br.h);
      ctx.stroke();
    }

    for (const sp of this.layout.springs) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sp.x - 10, sp.y - 8, 20, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sp.x - 16, sp.y - 16, 32, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sp.x - 12, sp.y - 18, 24, 3);
    }

    for (const pad of this.layout.boostPads) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pad.x, pad.y - 6, pad.w, 6);
      ctx.fillStyle = '#22d3ee';
      for (let gx = pad.x + 8; gx < pad.x + pad.w - 10; gx += 18) {
        ctx.beginPath();
        ctx.moveTo(gx, pad.y - 5);
        ctx.lineTo(gx + 10, pad.y - 3);
        ctx.lineTo(gx, pad.y - 1);
        ctx.fill();
      }
    }

    // Boss Arena Framing (Left & Right Mega Man-style Shutters + Cinematic Outer Mask)
    if (this.bossGateLocked) {
      const gateProg = Math.max(0.08, this.bossArenaGateProgress);
      const shutterH = Math.round(480 * gateProg);
      const shutterTop = this.layout.floorY - shutterH;

      // Subtle outer arena wings so centered Boss Arena pops heroically
      ctx.fillStyle = 'rgba(4, 7, 15, 0.72)';
      ctx.fillRect(this.camX - 120, -240, (this.layout.arenaLeft - 18) - (this.camX - 120), 1200);
      ctx.fillRect(this.layout.arenaRight + 18, -240, (this.camX + viewW + 160) - (this.layout.arenaRight + 18), 1200);

      // Left & Right Arena Shutters
      for (const barrierX of [this.layout.arenaLeft - 18, this.layout.arenaRight]) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(barrierX, shutterTop, 18, shutterH);
        ctx.fillStyle = st.accentHex;
        for (let segY = shutterTop + 12; segY < this.layout.floorY - 12; segY += 32) {
          ctx.fillRect(barrierX + 3, segY, 12, 14);
        }
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.strokeRect(barrierX, shutterTop, 18, shutterH);
      }

      // Dramatic Boss Warp Beam during entrance
      if (this.bossIntroTimer > 0 && this.boss) {
        ctx.save();
        ctx.globalAlpha = 0.28 + Math.sin(this.bossIntroTimer * 18) * 0.1;
        ctx.fillStyle = st.accentHex;
        ctx.fillRect(this.boss.x - 24, -120, 48, this.layout.floorY + 120);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.boss.x - 8, -120, 16, this.layout.floorY + 120);
        ctx.restore();
      }
    } else {
      // Approach Boss Gate Marker (open upper shutter waiting to slam shut)
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(this.layout.gateX, 180, 18, 120);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.layout.gateX, 180, 18, 120);
    }

    // 4. Collectible Speedrun Rings
    for (const r of this.rings) {
      if (r.collected) continue;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y + Math.sin(this.runElapsedSec * 5 + r.id) * 3, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. Weapon / Health Drops
    for (const d of this.drops) {
      const bob = Math.sin(d.bobPhase) * 3;
      const col =
        d.kind === 'weapon_up'
          ? '#38bdf8'
          : d.kind === 'health_pack' || d.kind === 'mega_heal'
            ? '#4ade80'
            : '#facc15';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(d.x, d.y + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090b';
      ctx.fillText(d.kind === 'weapon_up' ? 'W+' : d.kind === 'speed_ring' ? '★' : '+', d.x, d.y + bob + 3.5);
    }

    // 6. Bouncing Slimes (from Vampire Survivors)
    for (const s of this.slimes) {
      const squash = Math.sin(s.wobblePhase) * 0.14;
      const rx = s.radius * (1.08 + squash);
      const ry = s.radius * (0.94 - squash);
      ctx.fillStyle = s.hitFlash > 0 ? '#ffffff' : s.color;
      ctx.beginPath();
      ctx.moveTo(s.x - rx, s.y);
      ctx.bezierCurveTo(s.x - rx, s.y - ry * 1.4, s.x + rx, s.y - ry * 1.4, s.x + rx, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(s.x - rx * 0.28, s.y - ry * 0.45, 2.5, 0, Math.PI * 2);
      ctx.arc(s.x + rx * 0.28, s.y - ry * 0.45, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Boss Rig
    if (this.boss && this.boss.hp > 0) {
      const b = this.boss;
      const bob = Math.sin(b.wobblePhase) * 3;
      if (b.state === 'dash_windup') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y - 34, b.radius + 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.color;
      ctx.fillRect(b.x - 20, b.y - 52 + bob, 40, 44);
      ctx.strokeStyle = b.accentHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x - 20, b.y - 52 + bob, 40, 44);

      ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.accentHex;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 68 + bob, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(b.x + b.facing * 7, b.y - 70 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7.5 PB Ghost Replay Silhouette (translucent speedrun ghost)
    if (this.pbGhost && !this.bossDefeated) {
      const gf = interpolateGhostAtTime(this.pbGhost.frames, this.stageElapsedSec);
      if (gf) {
        ctx.save();
        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.fillRect(gf.x - 8, gf.y - 32, 16, 20);
        ctx.beginPath();
        ctx.arc(gf.x, gf.y - 40, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 0.72;
        ctx.font = 'bold 10px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#bae6fd';
        ctx.fillText('PB', gf.x, gf.y - 54);
        ctx.restore();
      }
    }

    // 8. Player (Mega Striker or Sonic Dasher) + DBZ Transformations + Ring Shield Halo
    if (this.ringBank >= RING_SHIELD_MIN) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.globalAlpha = 0.55 + Math.sin(this.runElapsedSec * 8) * 0.2;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.px, this.py - 24, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    this.renderPlayer(ctx);

    // 9. Projectiles, Particles & Floating Callouts
    for (const p of this.projectiles) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const c of this.callouts) {
      ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText(c.text, c.x + 1, c.y + 1);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    void viewW;
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const tSpec = getTransformSpecByTier(this.transformTier);
    const tTime = this.runElapsedSec;
    const auraCol = tSpec.whiteTipHighlight ? '#f8fafc' : this.hero.accentColor;

    if (this.transformBeamTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, this.transformBeamTimer);
      ctx.fillStyle = auraCol;
      ctx.fillRect(this.px - 18, this.py - 480, 36, 480);
      ctx.restore();
    }

    if (tSpec.tier >= 2) {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(tTime * 11) * 0.12;
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py - 22, 22 + tSpec.tier * 1.4, 30 + tSpec.tier * 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const blink = this.invulnTimer > 0 && Math.floor(tTime * 18) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.55;

    // Sonic Spinball visual when spinning
    if (this.hero.id === 'sonic' && this.spinDashTimer > 0) {
      ctx.fillStyle = this.hero.primaryColor;
      ctx.beginPath();
      ctx.arc(this.px, this.py - 18, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    const stride = this.grounded && Math.abs(this.pvx) > 15 ? Math.sin(this.walkCycle) * 5 : 0;
    // Legs + Mega Boots / Sonic Power Shoes
    ctx.strokeStyle = this.hero.secondaryColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(this.px, this.py - 15);
    ctx.lineTo(this.px - 6 + stride, this.py - 4);
    ctx.moveTo(this.px, this.py - 15);
    ctx.lineTo(this.px + 6 - stride, this.py - 4);
    ctx.stroke();

    ctx.fillStyle = this.hero.id === 'sonic' ? '#ef4444' : '#38bdf8';
    ctx.fillRect(this.px - 10 + stride, this.py - 6, 9, 6);
    ctx.fillRect(this.px + 2 - stride, this.py - 6, 9, 6);

    // Hover / Flight Jet Flame
    if (this.isFlying) {
      ctx.fillStyle = this.hero.id === 'mega' ? '#facc15' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(this.px - 7, this.py - 2);
      ctx.lineTo(this.px, this.py + 14 + Math.random() * 6);
      ctx.lineTo(this.px + 7, this.py - 2);
      ctx.fill();
    }

    // Torso
    ctx.fillStyle = this.hurtFlashTimer > 0 ? '#ef4444' : this.hero.primaryColor;
    ctx.fillRect(this.px - 9, this.py - 32, 18, 18);

    // Mega Arm Buster Cannon
    if (this.hero.id === 'mega') {
      ctx.fillStyle = this.chargeTimer >= 0.45 ? '#facc15' : '#38bdf8';
      ctx.fillRect(this.px + this.facing * 7, this.py - 27, this.facing * 13, 8);
    }

    // Head + Sonic Quills / Mega Helmet + DBZ Hair Spikes
    ctx.fillStyle = this.hero.primaryColor;
    ctx.beginPath();
    ctx.arc(this.px, this.py - 41, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.hero.visorColor;
    ctx.fillRect(this.px + this.facing * 3, this.py - 44, this.facing * 6, 4);

    if (tSpec.tier >= 2) {
      ctx.fillStyle = tSpec.whiteTipHighlight ? '#f8fafc' : '#facc15';
      ctx.beginPath();
      ctx.moveTo(this.px - 7, this.py - 48);
      ctx.lineTo(this.px - 2, this.py - 56 - tSpec.tier * 1.4);
      ctx.lineTo(this.px + 4, this.py - 48);
      ctx.lineTo(this.px + 8, this.py - 54 - tSpec.tier);
      ctx.lineTo(this.px + 9, this.py - 44);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
