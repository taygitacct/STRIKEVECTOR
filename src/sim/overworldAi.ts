/**
 * HD-2D Overhaul — Phase 3 Overworld NPC, Trainer LoS & 3-Radius Aggro AI
 * (`src/sim/overworldAi.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Aligned with `/docs/Upgrade-Docs/07-enemy-ai-swarm-steering-and-boss-telegraphs.md`:
 * - Idle behaviors: `static_face`, `look_around`, `patrol_loop` (0.8s corner pause)
 * - Freeze cleanly during dialog, battle, or menu states
 * - Tile-raycast trainer line-of-sight (`3–6` tiles cardinal) with `!` alert & persistent defeat flag
 * - Optional 3-radius aggro / attack / leash FSM (`leash >= 1.6 * aggro`)
 */

export type CardinalFacing = 'up' | 'down' | 'left' | 'right';
export type OverworldNpcBehavior = 'static_face' | 'look_around' | 'patrol_loop';
export type TrainerAlertState = 'idle' | 'alerted' | 'engaging' | 'defeated';
export type AggroFsmState = 'idle' | 'chase' | 'attack' | 'return_home';

export interface GridWaypoint {
  x: number;
  z: number;
}

export interface OverworldNpcState {
  id: string;
  behavior: OverworldNpcBehavior;
  x: number;
  z: number;
  facing: CardinalFacing;
  moveSpeedTilesPerSec: number;
  waypoints: GridWaypoint[];
  waypointIndex: number;
  pauseDurationSec: number;
  pauseTimerSec: number;
  lookIntervalSec: number;
  lookTimerSec: number;
}

export interface TrainerSightState {
  id: string;
  x: number;
  z: number;
  facing: CardinalFacing;
  /** Typically `3..6` tiles. */
  sightRangeTiles: number;
  /** Persistent defeat flag — defeated trainers never re-trigger LoS. */
  defeated: boolean;
  alertState: TrainerAlertState;
  /** Alert `!` telegraph duration before engaging (default `0.45 s`). */
  alertDurationSec: number;
  alertTimerSec: number;
  /** Distance along ray where player was spotted (`-1` if not seen). */
  spottedDistance: number;
}

export interface TrainerSightHit {
  seen: boolean;
  distanceTiles: number;
  blockedAtX: number;
  blockedAtZ: number;
}

export interface AggroLeashConfig {
  aggroRadius: number;
  attackRadius: number;
  leashRadius: number;
  chaseSpeed: number;
  returnSpeed: number;
  attackCooldownSec: number;
}

export interface AggroLeashState {
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  state: AggroFsmState;
  attackTimerSec: number;
  /** True on the exact tick an attack executes. */
  attackTriggered: boolean;
  radii: AggroLeashConfig;
}

const FACING_DELTAS: Readonly<Record<CardinalFacing, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const LOOK_ORDER: readonly CardinalFacing[] = ['down', 'left', 'up', 'right'];

export function getFacingVector(facing: CardinalFacing): readonly [number, number] {
  return FACING_DELTAS[facing];
}

export function vectorToCardinalFacing(dx: number, dz: number, fallback: CardinalFacing = 'down'): CardinalFacing {
  if (Math.abs(dx) < 1e-5 && Math.abs(dz) < 1e-5) return fallback;
  if (Math.abs(dx) >= Math.abs(dz)) return dx > 0 ? 'right' : 'left';
  return dz > 0 ? 'down' : 'up';
}

export function createOverworldNpcState(
  partial: Partial<OverworldNpcState> & Pick<OverworldNpcState, 'id' | 'x' | 'z'>,
): OverworldNpcState {
  return {
    id: partial.id,
    behavior: partial.behavior ?? 'static_face',
    x: partial.x,
    z: partial.z,
    facing: partial.facing ?? 'down',
    moveSpeedTilesPerSec: partial.moveSpeedTilesPerSec ?? 2.2,
    waypoints: partial.waypoints ? partial.waypoints.map((w) => ({ x: w.x, z: w.z })) : [],
    waypointIndex: partial.waypointIndex ?? 0,
    pauseDurationSec: partial.pauseDurationSec ?? 0.8,
    pauseTimerSec: partial.pauseTimerSec ?? 0,
    lookIntervalSec: partial.lookIntervalSec ?? 1.8,
    lookTimerSec: partial.lookTimerSec ?? (partial.lookIntervalSec ?? 1.8),
  };
}

/**
 * Step an overworld NPC's idle / look / patrol loop.
 * Completely frozen when `worldBlocked` is true (dialog, battle, or menu open).
 */
export function stepOverworldNpc(
  npc: OverworldNpcState,
  dt: number,
  worldBlocked: boolean,
  rng?: () => number,
  isTileBlocked?: (tx: number, tz: number) => boolean,
): void {
  if (worldBlocked || dt <= 0) return;

  if (npc.behavior === 'static_face') {
    return;
  }

  if (npc.behavior === 'look_around') {
    npc.lookTimerSec -= dt;
    if (npc.lookTimerSec <= 0) {
      npc.lookTimerSec = npc.lookIntervalSec;
      if (rng) {
        const idx = Math.floor(rng() * LOOK_ORDER.length) % LOOK_ORDER.length;
        npc.facing = LOOK_ORDER[idx]!;
      } else {
        const currentIdx = LOOK_ORDER.indexOf(npc.facing);
        npc.facing = LOOK_ORDER[(currentIdx + 1) % LOOK_ORDER.length]!;
      }
    }
    return;
  }

  // patrol_loop
  if (npc.waypoints.length === 0) return;
  if (npc.pauseTimerSec > 0) {
    npc.pauseTimerSec = Math.max(0, npc.pauseTimerSec - dt);
    return;
  }

  const target = npc.waypoints[npc.waypointIndex % npc.waypoints.length]!;
  const dx = target.x - npc.x;
  const dz = target.z - npc.z;
  const dist = Math.hypot(dx, dz);

  if (dist <= 0.02) {
    npc.x = target.x;
    npc.z = target.z;
    npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
    npc.pauseTimerSec = npc.pauseDurationSec;
    return;
  }

  npc.facing = vectorToCardinalFacing(dx, dz, npc.facing);
  const stepDist = Math.min(dist, npc.moveSpeedTilesPerSec * dt);
  const nextX = npc.x + (dx / dist) * stepDist;
  const nextZ = npc.z + (dz / dist) * stepDist;

  if (isTileBlocked && isTileBlocked(Math.round(nextX), Math.round(nextZ))) {
    // Pause and let caller unblock or switch corner without walking into solid tile.
    npc.pauseTimerSec = npc.pauseDurationSec;
    return;
  }

  npc.x = nextX;
  npc.z = nextZ;

  if (dist - stepDist <= 0.02) {
    npc.x = target.x;
    npc.z = target.z;
    npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
    npc.pauseTimerSec = npc.pauseDurationSec;
  }
}

/**
 * Tile-raycast trainer line-of-sight along cardinal facing (`3–6` tiles).
 * Solid walls, cliffs, and blocking NPCs terminate the ray before reaching the player.
 */
export function castTrainerSightRay(
  originX: number,
  originZ: number,
  facing: CardinalFacing,
  rangeTiles: number,
  playerTileX: number,
  playerTileZ: number,
  isOpaqueOrSolid: (tileX: number, tileZ: number) => boolean,
): TrainerSightHit {
  const [stepX, stepZ] = FACING_DELTAS[facing];
  const maxSteps = Math.max(0, Math.floor(rangeTiles));
  const startX = Math.round(originX);
  const startZ = Math.round(originZ);
  const pX = Math.round(playerTileX);
  const pZ = Math.round(playerTileZ);

  for (let d = 1; d <= maxSteps; d += 1) {
    const tx = startX + stepX * d;
    const tz = startZ + stepZ * d;
    if (isOpaqueOrSolid(tx, tz)) {
      return {
        seen: false,
        distanceTiles: -1,
        blockedAtX: tx,
        blockedAtZ: tz,
      };
    }
    if (tx === pX && tz === pZ) {
      return {
        seen: true,
        distanceTiles: d,
        blockedAtX: tx,
        blockedAtZ: tz,
      };
    }
  }

  return {
    seen: false,
    distanceTiles: -1,
    blockedAtX: startX + stepX * maxSteps,
    blockedAtZ: startZ + stepZ * maxSteps,
  };
}

export function createTrainerSightState(
  partial: Partial<TrainerSightState> & Pick<TrainerSightState, 'id' | 'x' | 'z'>,
): TrainerSightState {
  const defeated = Boolean(partial.defeated);
  return {
    id: partial.id,
    x: partial.x,
    z: partial.z,
    facing: partial.facing ?? 'down',
    sightRangeTiles: Math.max(1, Math.min(8, Math.floor(partial.sightRangeTiles ?? 4))),
    defeated,
    alertState: defeated ? 'defeated' : (partial.alertState ?? 'idle'),
    alertDurationSec: partial.alertDurationSec ?? 0.45,
    alertTimerSec: partial.alertTimerSec ?? 0,
    spottedDistance: partial.spottedDistance ?? -1,
  };
}

/**
 * Step trainer LoS detection and `!` alert transition (`idle -> alerted -> engaging`).
 * Respects persistent `defeated` flag and freezes when `worldBlocked` is true.
 */
export function stepTrainerSight(
  trainer: TrainerSightState,
  playerTileX: number,
  playerTileZ: number,
  dt: number,
  worldBlocked: boolean,
  isOpaqueOrSolid: (tileX: number, tileZ: number) => boolean,
): TrainerAlertState {
  if (trainer.defeated) {
    trainer.alertState = 'defeated';
    trainer.spottedDistance = -1;
    return 'defeated';
  }
  if (worldBlocked || dt <= 0) {
    return trainer.alertState;
  }

  if (trainer.alertState === 'alerted') {
    trainer.alertTimerSec -= dt;
    if (trainer.alertTimerSec <= 0) {
      trainer.alertTimerSec = 0;
      trainer.alertState = 'engaging';
    }
    return trainer.alertState;
  }

  if (trainer.alertState === 'idle') {
    const hit = castTrainerSightRay(
      trainer.x,
      trainer.z,
      trainer.facing,
      trainer.sightRangeTiles,
      playerTileX,
      playerTileZ,
      isOpaqueOrSolid,
    );
    if (hit.seen) {
      trainer.alertState = 'alerted';
      trainer.alertTimerSec = trainer.alertDurationSec;
      trainer.spottedDistance = hit.distanceTiles;
    }
  }

  return trainer.alertState;
}

/** Mark trainer defeated permanently so they never re-trigger LoS. */
export function markTrainerDefeated(trainer: TrainerSightState): void {
  trainer.defeated = true;
  trainer.alertState = 'defeated';
  trainer.alertTimerSec = 0;
  trainer.spottedDistance = -1;
}

/**
 * Guide 07 invariant: `leashRadius` must be strictly larger than `1.6 * aggroRadius`
 * to prevent edge ping-ponging between chase and reset.
 */
export function sanitizeAggroRadii(config: AggroLeashConfig): AggroLeashConfig {
  const aggroRadius = Math.max(0.5, config.aggroRadius);
  const attackRadius = Math.max(0.25, Math.min(config.attackRadius, aggroRadius));
  const minLeash = aggroRadius * 1.65;
  const leashRadius = Math.max(minLeash, config.leashRadius);
  return {
    ...config,
    aggroRadius,
    attackRadius,
    leashRadius,
  };
}

export function createAggroLeashState(
  homeX: number,
  homeZ: number,
  config: AggroLeashConfig,
): AggroLeashState {
  return {
    homeX,
    homeZ,
    x: homeX,
    z: homeZ,
    state: 'idle',
    attackTimerSec: 0,
    attackTriggered: false,
    radii: sanitizeAggroRadii(config),
  };
}

/**
 * Step the optional 3-radius aggro / attack / leash FSM for overworld field monsters.
 */
export function stepAggroLeashFsm(
  entity: AggroLeashState,
  playerX: number,
  playerZ: number,
  dt: number,
  worldBlocked = false,
): AggroFsmState {
  entity.attackTriggered = false;
  if (worldBlocked || dt <= 0) return entity.state;

  const { aggroRadius, attackRadius, leashRadius, chaseSpeed, returnSpeed, attackCooldownSec } =
    entity.radii;

  if (entity.attackTimerSec > 0) {
    entity.attackTimerSec = Math.max(0, entity.attackTimerSec - dt);
  }

  const distToPlayer = Math.hypot(playerX - entity.x, playerZ - entity.z);
  const distFromHome = Math.hypot(entity.x - entity.homeX, entity.z - entity.homeZ);

  if (entity.state === 'idle') {
    if (distToPlayer <= aggroRadius) {
      entity.state = 'chase';
    }
    return entity.state;
  }

  if (entity.state === 'return_home') {
    const dx = entity.homeX - entity.x;
    const dz = entity.homeZ - entity.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.08) {
      entity.x = entity.homeX;
      entity.z = entity.homeZ;
      entity.state = 'idle';
      return entity.state;
    }
    const move = Math.min(dist, returnSpeed * dt);
    entity.x += (dx / dist) * move;
    entity.z += (dz / dist) * move;
    return entity.state;
  }

  // Chase or attack: leash out if pulled too far from home anchor.
  if (distFromHome > leashRadius) {
    entity.state = 'return_home';
    return entity.state;
  }

  if (entity.state === 'chase') {
    if (distToPlayer <= attackRadius) {
      entity.state = 'attack';
      if (entity.attackTimerSec <= 0) {
        entity.attackTriggered = true;
        entity.attackTimerSec = attackCooldownSec;
      }
      return entity.state;
    }
    if (distToPlayer > 1e-5) {
      const move = Math.min(distToPlayer - attackRadius * 0.5, chaseSpeed * dt);
      if (move > 0) {
        entity.x += ((playerX - entity.x) / distToPlayer) * move;
        entity.z += ((playerZ - entity.z) / distToPlayer) * move;
      }
    }
    return entity.state;
  }

  // attack state
  if (distToPlayer > attackRadius * 1.15) {
    entity.state = 'chase';
    return entity.state;
  }
  if (entity.attackTimerSec <= 0) {
    entity.attackTriggered = true;
    entity.attackTimerSec = attackCooldownSec;
  }
  return entity.state;
}
