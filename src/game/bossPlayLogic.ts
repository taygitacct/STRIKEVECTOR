import {
  getBossCatalogEntry,
  getUnlockedBossEntries,
  type BossCatalogEntry,
} from './bossCatalog';

export type BossSpecialStyle =
  | 'sonic_nova'
  | 'blitz_slash'
  | 'tidal_wave'
  | 'greatsword_quake'
  | 'heist_burst'
  | 'laser_sweep'
  | 'goober_bombs'
  | 'abyss_hellfire';

export interface PlayableBossSpec {
  id: string;
  name: string;
  subtitle: string;
  modeCategory: string;
  accentHex: string;
  primaryColor: number;
  glowColor: number;
  scale: number;
  specialStyle: BossSpecialStyle;
  specialCallout: string;
  spawnQuote: string;
  maxHp: number;
  moveSpeed: number;
  primaryDamage: number;
  specialDamage: number;
  isPrototype: boolean;
}

export const PROTOTYPE_PLAYABLE_BOSS: PlayableBossSpec = {
  id: 'vector_overlord_proto',
  name: 'VECTOR OVERLORD',
  subtitle: 'House Prototype · Sovereign Boss Frame',
  modeCategory: 'story',
  accentHex: '#38bdf8',
  primaryColor: 0x0f172a,
  glowColor: 0x38bdf8,
  scale: 1.32,
  specialStyle: 'laser_sweep',
  specialCallout: 'SOVEREIGN HYPER BEAM!',
  spawnQuote: 'ALL CHALLENGERS WILL FALL.',
  maxHp: 900,
  moveSpeed: 330,
  primaryDamage: 48,
  specialDamage: 92,
  isPrototype: true,
};

const ALL_SPECIAL_STYLES: BossSpecialStyle[] = [
  'sonic_nova',
  'blitz_slash',
  'tidal_wave',
  'greatsword_quake',
  'heist_burst',
  'laser_sweep',
  'goober_bombs',
  'abyss_hellfire',
];

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function derivePlayableBossSpec(entry: BossCatalogEntry): PlayableBossSpec {
  const h = hashStr(entry.id);
  const cp = entry.creatorProfile;
  const style: BossSpecialStyle = cp?.specialStyle ?? ALL_SPECIAL_STYLES[h % ALL_SPECIAL_STYLES.length];
  const isHeavy = style === 'greatsword_quake' || style === 'abyss_hellfire' || style === 'tidal_wave';
  const isFast = style === 'blitz_slash' || style === 'heist_burst';

  const specialCallout =
    cp?.specialCallout ??
    (style === 'sonic_nova'
      ? 'SONIC NOVA!'
      : style === 'blitz_slash'
        ? 'BLITZ SLASH!'
        : style === 'tidal_wave'
          ? 'TIDAL SURGE!'
          : style === 'greatsword_quake'
            ? 'EARTHSHAKER SLAM!'
            : style === 'heist_burst'
              ? 'SCATTER BURST!'
              : style === 'laser_sweep'
                ? 'HYPER BEAM SWEEP!'
                : style === 'goober_bombs'
                  ? 'BARRAGE DROP!'
                  : 'ABYSSAL HELLFIRE!');

  return {
    id: entry.id,
    name: entry.name,
    subtitle: entry.subtitle,
    modeCategory: entry.modes[0] ?? 'story',
    accentHex: entry.accentHex,
    primaryColor: entry.primaryColor,
    glowColor: entry.glowColor,
    scale: cp?.scale ?? 1.28,
    specialStyle: style,
    specialCallout,
    spawnQuote: cp?.spawnQuote ?? `${entry.name.toUpperCase()} TAKES THE ARENA!`,
    maxHp: isHeavy ? 1050 : isFast ? 820 : 920,
    moveSpeed: isFast ? 375 : isHeavy ? 295 : 335,
    primaryDamage: isHeavy ? 56 : isFast ? 42 : 48,
    specialDamage: isHeavy ? 108 : isFast ? 84 : 94,
    isPrototype: false,
  };
}

export function getPlayableBossRoster(): PlayableBossSpec[] {
  const unlocked = getUnlockedBossEntries().map(derivePlayableBossSpec);
  return [PROTOTYPE_PLAYABLE_BOSS, ...unlocked];
}

export function resolvePlayableBossById(bossId: string | null | undefined): PlayableBossSpec {
  if (!bossId || bossId === PROTOTYPE_PLAYABLE_BOSS.id) return PROTOTYPE_PLAYABLE_BOSS;
  const entry = getBossCatalogEntry(bossId);
  if (!entry) return PROTOTYPE_PLAYABLE_BOSS;
  return derivePlayableBossSpec(entry);
}

// ============================================================================
// ARENA SIMULATION (RUNNABLE HEADLESS IN NODE TESTS & AT 60FPS ON CANVAS)
// ============================================================================

export type HeroArchetype = 'striker' | 'knight' | 'archer' | 'assassin' | 'champion';

export interface BossPlayHero {
  id: number;
  archetype: HeroArchetype;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  range: number;
  atkTimer: number;
  hitFlash: number;
  stunTimer: number;
  color: string;
  scale: number;
  facing: 1 | -1;
}

export interface BossPlayProjectile {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  age: number;
  ttl: number;
  pierce: boolean;
  gravity: number;
  hitIds: Set<number>;
}

export interface BossPlayShockwave {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  age: number;
  ttl: number;
}

export interface BossPlayPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  ttl: number;
  big: boolean;
}

export interface BossPlayOrb {
  id: number;
  x: number;
  y: number;
  vy: number;
  healAmount: number;
  rageAmount: number;
  age: number;
}

export interface BossPlayInput {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  primaryPressed: boolean;
  specialPressed: boolean;
  dashPressed: boolean;
  phase2Pressed: boolean;
}

export interface BossPlayState {
  arenaW: number;
  arenaH: number;
  groundY: number;
  boss: PlayableBossSpec;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  hp: number;
  maxHp: number;
  rage: number; // 0..100
  phase2Timer: number;
  phase2Count: number;
  primaryCd: number;
  primaryAnim: number;
  specialCd: number;
  dashCd: number;
  dashTimer: number;
  invulnTimer: number;
  hitFlash: number;
  wave: number;
  wavePauseTimer: number;
  kills: number;
  score: number;
  combo: number;
  comboTimer: number;
  elapsed: number;
  gameOver: boolean;
  hitstop: number;
  shake: number;
  calloutText: string;
  calloutTimer: number;
  nextId: number;
  heroes: BossPlayHero[];
  projectiles: BossPlayProjectile[];
  shockwaves: BossPlayShockwave[];
  popups: BossPlayPopup[];
  orbs: BossPlayOrb[];
}

export const BOSS_PLAY_STORAGE_KEY = 'strikevector_boss_play_v1';

export interface BossPlayRecords {
  bestWave: number;
  bestKills: number;
  bestScore: number;
  totalRuns: number;
  perBossBestWave: Record<string, number>;
}

const HERO_NAMES = ['Aegis', 'Kira', 'Blaze', 'Vex', 'Soren', 'Nova', 'Lyra', 'Riven', 'Dash', 'Taro'];

export function computeWaveSpawnSpecs(wave: number): HeroArchetype[] {
  const count = Math.min(10, 3 + Math.floor(wave * 0.9));
  const list: HeroArchetype[] = [];
  for (let i = 0; i < count; i++) {
    if (wave >= 3 && wave % 3 === 0 && i === count - 1) {
      list.push('champion');
    } else if (i % 4 === 1) {
      list.push('archer');
    } else if (i % 4 === 2 && wave >= 2) {
      list.push('knight');
    } else if (i % 4 === 3 && wave >= 2) {
      list.push('assassin');
    } else {
      list.push('striker');
    }
  }
  return list;
}

export function createBossPlayState(
  boss: PlayableBossSpec,
  arenaW = 1120,
  arenaH = 600,
): BossPlayState {
  const groundY = Math.round(arenaH * 0.8);
  const state: BossPlayState = {
    arenaW,
    arenaH,
    groundY,
    boss,
    x: arenaW * 0.5,
    y: groundY,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    hp: boss.maxHp,
    maxHp: boss.maxHp,
    rage: 35,
    phase2Timer: 0,
    phase2Count: 0,
    primaryCd: 0,
    primaryAnim: 0,
    specialCd: 0,
    dashCd: 0,
    dashTimer: 0,
    invulnTimer: 0.5,
    hitFlash: 0,
    wave: 1,
    wavePauseTimer: 0,
    kills: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    elapsed: 0,
    gameOver: false,
    hitstop: 0,
    shake: 0,
    calloutText: boss.spawnQuote,
    calloutTimer: 2.0,
    nextId: 1,
    heroes: [],
    projectiles: [],
    shockwaves: [],
    popups: [],
    orbs: [],
  };
  spawnBossPlayWave(state, 1);
  return state;
}

export function spawnBossPlayWave(state: BossPlayState, wave: number): void {
  const specs = computeWaveSpawnSpecs(wave);
  const scale = 1 + (wave - 1) * 0.14;
  for (let i = 0; i < specs.length; i++) {
    const archetype = specs[i];
    const fromLeft = i % 2 === 0;
    const x = fromLeft ? 48 + i * 24 : state.arenaW - 48 - i * 24;
    const hpBase =
      archetype === 'champion' ? 280 : archetype === 'knight' ? 145 : archetype === 'archer' ? 75 : archetype === 'assassin' ? 88 : 98;
    const atkBase =
      archetype === 'champion' ? 28 : archetype === 'knight' ? 16 : archetype === 'archer' ? 13 : archetype === 'assassin' ? 18 : 14;
    const speed =
      archetype === 'assassin' ? 245 : archetype === 'champion' ? 185 : archetype === 'archer' ? 150 : archetype === 'knight' ? 135 : 178;
    const color =
      archetype === 'champion'
        ? '#f59e0b'
        : archetype === 'knight'
          ? '#60a5fa'
          : archetype === 'archer'
            ? '#34d399'
            : archetype === 'assassin'
              ? '#c084fc'
              : '#e2e8f0';

    state.heroes.push({
      id: state.nextId++,
      archetype,
      name: archetype === 'champion' ? `Hero Champion W${wave}` : HERO_NAMES[(i + wave) % HERO_NAMES.length],
      x: Math.max(40, Math.min(state.arenaW - 40, x)),
      y: state.groundY,
      vx: 0,
      vy: 0,
      hp: Math.round(hpBase * scale),
      maxHp: Math.round(hpBase * scale),
      atk: Math.round(atkBase * (1 + (wave - 1) * 0.08)),
      speed,
      range: archetype === 'archer' ? 360 : archetype === 'champion' ? 92 : 68,
      atkTimer: 0.6 + (i % 3) * 0.25,
      hitFlash: 0,
      stunTimer: 0,
      color,
      scale: archetype === 'champion' ? 1.15 : archetype === 'knight' ? 1.04 : 0.92,
      facing: fromLeft ? 1 : -1,
    });
  }
}

export interface BossPlayStepEvents {
  playerHit: boolean;
  heroHits: number;
  heroKills: number;
  specialUsed: boolean;
  phase2Triggered: boolean;
  waveCleared: boolean;
  dashed: boolean;
}

function hitHero(
  state: BossPlayState,
  hero: BossPlayHero,
  damage: number,
  knockX: number,
  knockY: number,
  events: BossPlayStepEvents,
  isBig = false,
): void {
  if (hero.hp <= 0) return;
  const dmg = Math.max(1, Math.round(damage * (state.phase2Timer > 0 ? 1.4 : 1)));
  hero.hp -= dmg;
  hero.hitFlash = 0.14;
  hero.stunTimer = isBig ? 0.34 : 0.18;
  hero.vx = knockX;
  hero.vy = knockY;
  state.combo++;
  state.comboTimer = 2.6;
  state.rage = Math.min(100, state.rage + (isBig ? 7 : 4));
  events.heroHits++;

  state.popups.push({
    id: state.nextId++,
    x: hero.x,
    y: hero.y - 44,
    text: `${dmg}`,
    color: state.phase2Timer > 0 ? '#fb7185' : isBig ? '#fde047' : '#f8fafc',
    age: 0,
    ttl: isBig ? 0.72 : 0.52,
    big: isBig,
  });

  if (hero.hp <= 0) {
    events.heroKills++;
    state.kills++;
    const mult = 1 + Math.min(2, Math.floor(state.combo / 6) * 0.25);
    state.score += Math.round((hero.archetype === 'champion' ? 400 : 120) * mult);
    state.shockwaves.push({
      id: state.nextId++,
      x: hero.x,
      y: hero.y - 22,
      radius: 10,
      maxRadius: hero.archetype === 'champion' ? 95 : 55,
      color: hero.color,
      age: 0,
      ttl: 0.36,
    });
    state.orbs.push({
      id: state.nextId++,
      x: hero.x,
      y: hero.y - 20,
      vy: -190,
      healAmount: hero.archetype === 'champion' ? 95 : 28,
      rageAmount: hero.archetype === 'champion' ? 22 : 9,
      age: 0,
    });
  }
}

export function triggerBossSignatureSpecial(state: BossPlayState, events: BossPlayStepEvents): void {
  const style = state.boss.specialStyle;
  const dmg = state.boss.specialDamage;
  const dir = state.facing;
  events.specialUsed = true;
  state.calloutText = state.boss.specialCallout;
  state.calloutTimer = 1.4;
  state.shake = Math.max(state.shake, 9);

  if (style === 'sonic_nova') {
    state.shockwaves.push({
      id: state.nextId++,
      x: state.x,
      y: state.y - 36,
      radius: 18,
      maxRadius: 230,
      color: state.boss.accentHex,
      age: 0,
      ttl: 0.48,
    });
    for (const h of state.heroes) {
      const dist = Math.hypot(h.x - state.x, h.y - state.y);
      if (dist <= 230) {
        const push = h.x >= state.x ? 1 : -1;
        hitHero(state, h, dmg, push * 340, -240, events, true);
      }
    }
  } else if (style === 'blitz_slash') {
    state.vx = dir * 680;
    state.dashTimer = 0.22;
    state.invulnTimer = Math.max(state.invulnTimer, 0.28);
    for (const h of state.heroes) {
      const dx = (h.x - state.x) * dir;
      if (dx >= -25 && dx <= 290 && Math.abs(h.y - state.y) <= 95) {
        hitHero(state, h, dmg * 1.1, dir * 280, -180, events, true);
      }
    }
  } else if (style === 'tidal_wave') {
    state.projectiles.push({
      id: state.nextId++,
      fromPlayer: true,
      x: state.x + dir * 42,
      y: state.y - 34,
      vx: dir * 560,
      vy: 0,
      radius: 36,
      damage: dmg,
      color: state.boss.accentHex,
      age: 0,
      ttl: 1.4,
      pierce: true,
      gravity: 0,
      hitIds: new Set(),
    });
  } else if (style === 'greatsword_quake') {
    state.shockwaves.push({
      id: state.nextId++,
      x: state.x + dir * 95,
      y: state.groundY,
      radius: 16,
      maxRadius: 185,
      color: '#fbbf24',
      age: 0,
      ttl: 0.44,
    });
    for (const h of state.heroes) {
      if (Math.abs(h.x - (state.x + dir * 95)) <= 185) {
        const push = h.x >= state.x ? 1 : -1;
        hitHero(state, h, dmg * 1.18, push * 260, -320, events, true);
      }
    }
  } else if (style === 'heist_burst') {
    for (let i = -2; i <= 2; i++) {
      state.projectiles.push({
        id: state.nextId++,
        fromPlayer: true,
        x: state.x + dir * 32,
        y: state.y - 44,
        vx: dir * 600,
        vy: i * 95,
        radius: 12,
        damage: Math.round(dmg * 0.62),
        color: state.boss.accentHex,
        age: 0,
        ttl: 1.1,
        pierce: false,
        gravity: 0,
        hitIds: new Set(),
      });
    }
  } else if (style === 'goober_bombs') {
    for (let i = 0; i < 3; i++) {
      state.projectiles.push({
        id: state.nextId++,
        fromPlayer: true,
        x: state.x + dir * 24,
        y: state.y - 62,
        vx: dir * (220 + i * 130),
        vy: -360 - i * 40,
        radius: 16,
        damage: Math.round(dmg * 0.85),
        color: '#fb923c',
        age: 0,
        ttl: 1.8,
        pierce: false,
        gravity: 880,
        hitIds: new Set(),
      });
    }
  } else if (style === 'abyss_hellfire') {
    const targets = [...state.heroes].sort((a, b) => Math.abs(a.x - state.x) - Math.abs(b.x - state.x)).slice(0, 3);
    if (targets.length === 0) {
      state.shockwaves.push({
        id: state.nextId++,
        x: state.x + dir * 130,
        y: state.groundY,
        radius: 14,
        maxRadius: 110,
        color: '#f97316',
        age: 0,
        ttl: 0.45,
      });
    } else {
      for (const h of targets) {
        state.shockwaves.push({
          id: state.nextId++,
          x: h.x,
          y: state.groundY - 12,
          radius: 14,
          maxRadius: 96,
          color: '#f97316',
          age: 0,
          ttl: 0.45,
        });
        hitHero(state, h, dmg, h.x >= state.x ? 160 : -160, -280, events, true);
      }
    }
  } else {
    // laser_sweep
    state.projectiles.push({
      id: state.nextId++,
      fromPlayer: true,
      x: state.x + dir * 48,
      y: state.y - 44,
      vx: dir * 920,
      vy: 0,
      radius: 22,
      damage: dmg,
      color: state.boss.accentHex,
      age: 0,
      ttl: 1.0,
      pierce: true,
      gravity: 0,
      hitIds: new Set(),
    });
  }
}

export function stepBossPlay(state: BossPlayState, input: BossPlayInput, dt: number): BossPlayStepEvents {
  const events: BossPlayStepEvents = {
    playerHit: false,
    heroHits: 0,
    heroKills: 0,
    specialUsed: false,
    phase2Triggered: false,
    waveCleared: false,
    dashed: false,
  };
  if (state.gameOver) return events;

  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.elapsed += clampedDt;
  state.shake = Math.max(0, state.shake - clampedDt * 28);
  state.calloutTimer = Math.max(0, state.calloutTimer - clampedDt);

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - clampedDt);
    return events;
  }

  state.primaryCd = Math.max(0, state.primaryCd - clampedDt);
  state.primaryAnim = Math.max(0, state.primaryAnim - clampedDt);
  state.specialCd = Math.max(0, state.specialCd - clampedDt);
  state.dashCd = Math.max(0, state.dashCd - clampedDt);
  state.dashTimer = Math.max(0, state.dashTimer - clampedDt);
  state.invulnTimer = Math.max(0, state.invulnTimer - clampedDt);
  state.hitFlash = Math.max(0, state.hitFlash - clampedDt);
  state.phase2Timer = Math.max(0, state.phase2Timer - clampedDt);
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - clampedDt);
    if (state.comboTimer === 0) state.combo = 0;
  }

  // Movement
  const speedMult = state.phase2Timer > 0 ? 1.35 : 1;
  if (state.dashTimer <= 0) {
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    state.vx = move * state.boss.moveSpeed * speedMult;
    if (move !== 0) state.facing = move > 0 ? 1 : -1;
  }

  if (input.jumpPressed && state.grounded) {
    state.vy = -560;
    state.grounded = false;
  }

  if (input.dashPressed && state.dashCd <= 0) {
    state.dashCd = 1.15;
    state.dashTimer = 0.18;
    state.invulnTimer = Math.max(state.invulnTimer, 0.25);
    state.vx = state.facing * 720;
    events.dashed = true;
  }

  if (input.phase2Pressed && state.rage >= 100 && state.phase2Timer <= 0) {
    state.rage = 0;
    state.phase2Timer = 8;
    state.phase2Count++;
    state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.12));
    state.shake = 14;
    state.calloutText = 'PHASE II · ENRAGED!';
    state.calloutTimer = 2.0;
    events.phase2Triggered = true;
    state.shockwaves.push({
      id: state.nextId++,
      x: state.x,
      y: state.y - 36,
      radius: 20,
      maxRadius: 280,
      color: '#f43f5e',
      age: 0,
      ttl: 0.6,
    });
    for (const h of state.heroes) {
      if (Math.hypot(h.x - state.x, h.y - state.y) <= 280) {
        hitHero(state, h, state.boss.specialDamage * 0.85, (h.x >= state.x ? 1 : -1) * 420, -290, events, true);
      }
    }
  }

  if (input.primaryPressed && state.primaryCd <= 0) {
    state.primaryCd = state.phase2Timer > 0 ? 0.26 : 0.34;
    state.primaryAnim = 0.2;
    let connected = false;
    for (const h of state.heroes) {
      const dx = (h.x - state.x) * state.facing;
      if (dx >= -45 && dx <= 155 && Math.abs(h.y - state.y) <= 105) {
        hitHero(state, h, state.boss.primaryDamage, state.facing * 220, -140, events, false);
        connected = true;
      }
    }
    if (connected) {
      state.hitstop = 0.032;
      state.shake = Math.max(state.shake, 4.5);
    }
  }

  if (input.specialPressed && state.specialCd <= 0) {
    state.specialCd = state.phase2Timer > 0 ? 1.8 : 2.6;
    triggerBossSignatureSpecial(state, events);
  }

  // Boss physics
  state.vy += 1380 * clampedDt;
  state.x = Math.max(38, Math.min(state.arenaW - 38, state.x + state.vx * clampedDt));
  state.y += state.vy * clampedDt;
  if (state.y >= state.groundY) {
    state.y = state.groundY;
    state.vy = 0;
    state.grounded = true;
  }

  // Hero AI
  for (const h of state.heroes) {
    if (h.hp <= 0) continue;
    h.hitFlash = Math.max(0, h.hitFlash - clampedDt);
    h.stunTimer = Math.max(0, h.stunTimer - clampedDt);
    h.atkTimer = Math.max(0, h.atkTimer - clampedDt);

    const dx = state.x - h.x;
    const dist = Math.abs(dx);
    h.facing = dx >= 0 ? 1 : -1;

    if (h.stunTimer <= 0) {
      if (dist > h.range) {
        h.vx = h.facing * h.speed;
      } else {
        h.vx *= 0.7;
        if (h.atkTimer <= 0) {
          h.atkTimer = h.archetype === 'assassin' ? 0.9 : h.archetype === 'archer' ? 1.8 : 1.35;
          if (h.archetype === 'archer') {
            state.projectiles.push({
              id: state.nextId++,
              fromPlayer: false,
              x: h.x + h.facing * 20,
              y: h.y - 34,
              vx: h.facing * 390,
              vy: 0,
              radius: 7,
              damage: h.atk,
              color: '#34d399',
              age: 0,
              ttl: 2.2,
              pierce: false,
              gravity: 0,
              hitIds: new Set(),
            });
          } else if (dist <= h.range + 26 && Math.abs(state.y - h.y) <= 85 && state.invulnTimer <= 0) {
            state.hp = Math.max(0, state.hp - h.atk);
            state.hitFlash = 0.16;
            state.invulnTimer = 0.42;
            state.rage = Math.min(100, state.rage + 6);
            state.shake = Math.max(state.shake, 5);
            events.playerHit = true;
            state.popups.push({
              id: state.nextId++,
              x: state.x,
              y: state.y - 84,
              text: `-${h.atk}`,
              color: '#fb7185',
              age: 0,
              ttl: 0.55,
              big: false,
            });
          }
        }
      }
    } else {
      h.vx *= 0.88;
    }

    h.vy += 1280 * clampedDt;
    h.x = Math.max(28, Math.min(state.arenaW - 28, h.x + h.vx * clampedDt));
    h.y += h.vy * clampedDt;
    if (h.y >= state.groundY) {
      h.y = state.groundY;
      h.vy = 0;
    }
  }

  // Update projectiles
  const nextProj: BossPlayProjectile[] = [];
  for (const p of state.projectiles) {
    p.age += clampedDt;
    p.vy += p.gravity * clampedDt;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    if (p.age >= p.ttl || p.x < -60 || p.x > state.arenaW + 60) continue;

    if (p.fromPlayer) {
      let consumed = false;
      for (const h of state.heroes) {
        if (h.hp <= 0 || p.hitIds.has(h.id)) continue;
        if (Math.hypot(h.x - p.x, h.y - 28 - p.y) <= p.radius + 26) {
          p.hitIds.add(h.id);
          hitHero(state, h, p.damage, (p.vx >= 0 ? 1 : -1) * 260, -180, events, true);
          if (!p.pierce) {
            consumed = true;
            break;
          }
        }
      }
      if (!consumed && !(p.gravity > 0 && p.y >= state.groundY)) {
        nextProj.push(p);
      } else if (p.gravity > 0 && p.y >= state.groundY) {
        state.shockwaves.push({
          id: state.nextId++,
          x: p.x,
          y: state.groundY,
          radius: 10,
          maxRadius: 110,
          color: p.color,
          age: 0,
          ttl: 0.35,
        });
        for (const h of state.heroes) {
          if (h.hp > 0 && Math.abs(h.x - p.x) <= 110) {
            hitHero(state, h, p.damage, (h.x >= p.x ? 1 : -1) * 220, -240, events, true);
          }
        }
      }
    } else if (
      state.invulnTimer <= 0 &&
      Math.hypot(state.x - p.x, state.y - 44 - p.y) <= p.radius + 32
    ) {
      state.hp = Math.max(0, state.hp - p.damage);
      state.hitFlash = 0.16;
      state.invulnTimer = 0.38;
      state.rage = Math.min(100, state.rage + 5);
      events.playerHit = true;
    } else {
      nextProj.push(p);
    }
  }
  state.projectiles = nextProj;

  // Orbs pickup
  const nextOrbs: BossPlayOrb[] = [];
  for (const o of state.orbs) {
    o.age += clampedDt;
    o.vy += 680 * clampedDt;
    o.y = Math.min(state.groundY - 10, o.y + o.vy * clampedDt);
    const dx = state.x - o.x;
    const dy = state.y - 34 - o.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 165) {
      o.x += (dx / Math.max(1, dist)) * 380 * clampedDt;
      o.y += (dy / Math.max(1, dist)) * 380 * clampedDt;
    }
    if (dist < 42) {
      state.hp = Math.min(state.maxHp, state.hp + o.healAmount);
      state.rage = Math.min(100, state.rage + o.rageAmount);
    } else if (o.age < 10) {
      nextOrbs.push(o);
    }
  }
  state.orbs = nextOrbs;

  // Clear dead heroes
  state.heroes = state.heroes.filter((h) => h.hp > 0);

  // Wave progression
  if (state.heroes.length === 0) {
    if (state.wavePauseTimer <= 0) {
      state.wavePauseTimer = 1.4;
      events.waveCleared = true;
      state.score += 250 * state.wave;
      state.calloutText = `WAVE ${state.wave} CRUSHED!`;
      state.calloutTimer = 1.3;
    } else {
      state.wavePauseTimer -= clampedDt;
      if (state.wavePauseTimer <= 0) {
        state.wave++;
        spawnBossPlayWave(state, state.wave);
      }
    }
  }

  // Visual FX aging
  state.shockwaves = state.shockwaves
    .map((sw) => {
      const age = sw.age + clampedDt;
      const t = Math.min(1, age / sw.ttl);
      return { ...sw, age, radius: 14 + (sw.maxRadius - 14) * (1 - (1 - t) * (1 - t)) };
    })
    .filter((sw) => sw.age < sw.ttl);
  state.popups = state.popups
    .map((pop) => ({ ...pop, age: pop.age + clampedDt, y: pop.y - clampedDt * 42 }))
    .filter((pop) => pop.age < pop.ttl);

  if (state.hp <= 0) {
    state.gameOver = true;
  }

  return events;
}

export function loadBossPlayRecords(): BossPlayRecords {
  const fallback: BossPlayRecords = {
    bestWave: 0,
    bestKills: 0,
    bestScore: 0,
    totalRuns: 0,
    perBossBestWave: {},
  };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(BOSS_PLAY_STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<BossPlayRecords>;
    return {
      bestWave: Number(p.bestWave) || 0,
      bestKills: Number(p.bestKills) || 0,
      bestScore: Number(p.bestScore) || 0,
      totalRuns: Number(p.totalRuns) || 0,
      perBossBestWave: p.perBossBestWave && typeof p.perBossBestWave === 'object' ? p.perBossBestWave : {},
    };
  } catch {
    return fallback;
  }
}

export function saveBossPlayRecords(records: BossPlayRecords): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(BOSS_PLAY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore quota errors
  }
}
