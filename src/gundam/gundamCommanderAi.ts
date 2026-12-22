/**
 * Project G-COMMAND (Mobile Suit Command) — Autonomous Commander AI & Rival Ace (M0.4)
 * (`src/gundam/gundamCommanderAi.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Drives SC2-style macro economy, dynamic unit production (works automatically
 * for UC 1979 and all 10 future Gundam timelines), relay skirmishing, wave
 * attacks, base defense, and Rival Ace ambush triggers — all deterministically
 * through `sim.rng.simRng`.
 */

import { GUNDAM_STRUCTURES, GUNDAM_UNITS } from './gundamCatalog.ts';
import type { GundamSim, GundamStructureEntity, GundamUnitEntity } from './gundamSim.ts';
import type { GundamCamp, GundamStructureKind, GundamUnitDef } from './gundamTypes.ts';

export type GundamAiDifficulty = 'recruit' | 'regular' | 'ace' | 'newtype';

export interface GundamAiProfile {
  readonly difficulty: GundamAiDifficulty;
  /** Seconds between macro commander decisions (lower = faster reactions). */
  readonly decisionIntervalSec: number;
  /** Desired active worker count per camp. */
  readonly targetWorkers: number;
  /** Desired built extractors on nearby nodes. */
  readonly targetExtractors: number;
  /** Idle combat units needed to launch a coordinated attack wave. */
  readonly attackWaveSize: number;
  /** Max enemy distance from own HQ that triggers base-defense recall. */
  readonly defenseRadiusM: number;
  /** Camp A kill count that triggers an early Rival Ace momentum ambush. */
  readonly rivalAceKillThreshold: number;
  /** Maximum active combat squad size before stopping extra production. */
  readonly armySoftCap: number;
  /** Whether AI may build defense turrets near its base. */
  readonly buildsTurrets: boolean;
}

export const GUNDAM_AI_PROFILES: Readonly<Record<GundamAiDifficulty, GundamAiProfile>> = {
  recruit: {
    difficulty: 'recruit',
    decisionIntervalSec: 2.0,
    targetWorkers: 2,
    targetExtractors: 1,
    attackWaveSize: 4,
    defenseRadiusM: 145,
    rivalAceKillThreshold: 7,
    armySoftCap: 10,
    buildsTurrets: false,
  },
  regular: {
    difficulty: 'regular',
    decisionIntervalSec: 1.3,
    targetWorkers: 3,
    targetExtractors: 2,
    attackWaveSize: 3,
    defenseRadiusM: 175,
    rivalAceKillThreshold: 5,
    armySoftCap: 16,
    buildsTurrets: true,
  },
  ace: {
    difficulty: 'ace',
    decisionIntervalSec: 0.85,
    targetWorkers: 4,
    targetExtractors: 2,
    attackWaveSize: 3,
    defenseRadiusM: 210,
    rivalAceKillThreshold: 4,
    armySoftCap: 22,
    buildsTurrets: true,
  },
  newtype: {
    difficulty: 'newtype',
    decisionIntervalSec: 0.55,
    targetWorkers: 5,
    targetExtractors: 3,
    attackWaveSize: 2,
    defenseRadiusM: 240,
    rivalAceKillThreshold: 3,
    armySoftCap: 28,
    buildsTurrets: true,
  },
};

export interface GundamAiStatusSnapshot {
  readonly camp: GundamCamp;
  readonly difficulty: GundamAiDifficulty;
  readonly workers: number;
  readonly combatUnits: number;
  readonly idleCombatUnits: number;
  readonly waveCount: number;
  readonly state: 'opening' | 'expanding' | 'defending' | 'attacking';
}

export interface GundamCommanderAiConfig {
  readonly difficulty?: GundamAiDifficulty;
  /** Camps controlled by this commander (default: `['camp_b']`). */
  readonly controlledCamps?: readonly GundamCamp[];
  /** Enable Rival Ace ambush trigger (default: `true`). */
  readonly enableRivalAce?: boolean;
}

interface CampAiState {
  readonly camp: GundamCamp;
  decisionCooldown: number;
  waveCount: number;
  state: GundamAiStatusSnapshot['state'];
}

const BUILD_OFFSETS: ReadonlyArray<{ readonly dx: number; readonly dz: number }> = [
  { dx: 52, dz: 34 },
  { dx: 52, dz: -34 },
  { dx: 82, dz: 0 },
  { dx: 18, dz: 62 },
  { dx: 18, dz: -62 },
  { dx: -44, dz: 48 },
  { dx: -44, dz: -48 },
  { dx: 96, dz: 56 },
  { dx: 96, dz: -56 },
  { dx: 40, dz: 90 },
  { dx: 40, dz: -90 },
];

const WORKER_CACHE_EMPTY: readonly GundamUnitDef[] = [];

/** Cache timeline-compatible producible unit definitions without hardcoding unit IDs. */
function getProducibleUnits(
  timelineId: string,
  camp: GundamCamp,
  structureKind: GundamStructureKind,
): readonly GundamUnitDef[] {
  const result: GundamUnitDef[] = [];
  for (const def of Object.values(GUNDAM_UNITS)) {
    if (
      def.timelineId === timelineId &&
      def.camp === camp &&
      def.producedAt === structureKind &&
      def.unitClass !== 'pilot'
    ) {
      result.push(def);
    }
  }
  return result.length > 0 ? result : WORKER_CACHE_EMPTY;
}

export class GundamCommanderAi {
  public readonly profile: GundamAiProfile;
  public readonly controlledCamps: readonly GundamCamp[];
  public readonly enableRivalAce: boolean;

  private readonly campStates = new Map<GundamCamp, CampAiState>();
  private readonly unitPoolCache = new Map<string, readonly GundamUnitDef[]>();
  private rivalAceSpawned = false;
  private rivalAceUnitId: number | null = null;
  private rivalAceTriggerReason: 'time' | 'momentum' | null = null;

  constructor(config: GundamCommanderAiConfig = {}) {
    this.profile = GUNDAM_AI_PROFILES[config.difficulty ?? 'regular'];
    this.controlledCamps = config.controlledCamps ?? ['camp_b'];
    this.enableRivalAce = config.enableRivalAce ?? true;

    for (let i = 0; i < this.controlledCamps.length; i += 1) {
      const camp = this.controlledCamps[i]!;
      this.campStates.set(camp, {
        camp,
        // Stagger camp_b slightly if both camps are AI so decisions interleave cleanly
        decisionCooldown: i === 0 ? 0.05 : 0.05 + this.profile.decisionIntervalSec * 0.5,
        waveCount: 0,
        state: 'opening',
      });
    }
  }

  public hasRivalAceSpawned(): boolean {
    return this.rivalAceSpawned;
  }

  public getRivalAceUnitId(): number | null {
    return this.rivalAceUnitId;
  }

  public getRivalAceTriggerReason(): 'time' | 'momentum' | null {
    return this.rivalAceTriggerReason;
  }

  /** Advance commander macro AI and Rival Ace ambush checks by `dt` seconds. */
  public step(sim: GundamSim, dt: number): void {
    if (sim.winner !== null || dt <= 0) return;

    if (this.enableRivalAce && !this.rivalAceSpawned) {
      this.stepRivalAce(sim);
    }

    for (const camp of this.controlledCamps) {
      const state = this.campStates.get(camp);
      if (!state) continue;
      state.decisionCooldown -= dt;
      if (state.decisionCooldown <= 0) {
        state.decisionCooldown = this.profile.decisionIntervalSec;
        this.runCampDecision(sim, state);
      }
    }
  }

  /** Read-only status snapshot for HUD telemetry or automated tests. */
  public getStatus(sim: GundamSim, camp: GundamCamp): GundamAiStatusSnapshot | null {
    const state = this.campStates.get(camp);
    if (!state) return null;
    let workers = 0;
    let combatUnits = 0;
    let idleCombatUnits = 0;
    for (const u of sim.units) {
      if (!u.alive || u.camp !== camp || u.possessedByPlayer) continue;
      const def = GUNDAM_UNITS[u.defId];
      if (!def || def.unitClass === 'pilot') continue;
      if (def.unitClass === 'worker') {
        workers += 1;
      } else {
        combatUnits += 1;
        if (u.orderKind === 'idle') idleCombatUnits += 1;
      }
    }
    return {
      camp,
      difficulty: this.profile.difficulty,
      workers,
      combatUnits,
      idleCombatUnits,
      waveCount: state.waveCount,
      state: state.state,
    };
  }

  private getPool(timelineId: string, camp: GundamCamp, kind: GundamStructureKind): readonly GundamUnitDef[] {
    const key = `${timelineId}|${camp}|${kind}`;
    let pool = this.unitPoolCache.get(key);
    if (!pool) {
      pool = getProducibleUnits(timelineId, camp, kind);
      this.unitPoolCache.set(key, pool);
    }
    return pool;
  }

  private stepRivalAce(sim: GundamSim): void {
    const aceId = sim.scenario.rivalAceUnitId;
    if (!aceId || !GUNDAM_UNITS[aceId]) return;

    let reason: 'time' | 'momentum' | null = null;
    if (sim.elapsedSec >= sim.scenario.rivalAceTriggerSec) {
      reason = 'time';
    } else if (sim.economy.camp_a.kills >= this.profile.rivalAceKillThreshold) {
      reason = 'momentum';
    }
    if (!reason) return;

    const aceDef = GUNDAM_UNITS[aceId]!;
    const aceCamp = aceDef.camp;
    const spawnAnchor = aceCamp === 'camp_b' ? sim.scenario.campBSpawn.rallyPos : sim.scenario.campASpawn.rallyPos;
    const safePos = this.findWalkableNear(sim, spawnAnchor.x, spawnAnchor.z);
    const facing = aceCamp === 'camp_b' ? -Math.PI * 0.5 : Math.PI * 0.5;
    const spawned = sim.spawnUnit(aceId, aceCamp, safePos.x, safePos.z, facing, spawnAnchor.y);

    this.rivalAceSpawned = true;
    this.rivalAceUnitId = spawned.id;
    this.rivalAceTriggerReason = reason;

    // Immediately push toward opposing hero or base HQ
    const enemyCamp: GundamCamp = aceCamp === 'camp_a' ? 'camp_b' : 'camp_a';
    const playerHero = sim.units.find((u) => u.alive && u.camp === enemyCamp && u.possessedByPlayer);
    const enemyAnchor =
      enemyCamp === 'camp_a' ? sim.scenario.campASpawn.basePos : sim.scenario.campBSpawn.basePos;
    const goalX = playerHero ? playerHero.x : enemyAnchor.x;
    const goalZ = playerHero ? playerHero.z : enemyAnchor.z;
    sim.issueMoveOrder(spawned.id, goalX, goalZ, true);

    sim.emitEvent({
      kind: 'rival_ace_arrival',
      unitId: spawned.id,
      defId: aceId,
      camp: aceCamp,
      triggerReason: reason,
    });
  }

  private runCampDecision(sim: GundamSim, state: CampAiState): void {
    const camp = state.camp;
    const spawn = camp === 'camp_a' ? sim.scenario.campASpawn : sim.scenario.campBSpawn;
    const enemyCamp: GundamCamp = camp === 'camp_a' ? 'camp_b' : 'camp_a';

    // Partition active, non-player-possessed units & structures for this camp
    const workers: GundamUnitEntity[] = [];
    const idleWorkers: GundamUnitEntity[] = [];
    const combatUnits: GundamUnitEntity[] = [];
    const idleCombat: GundamUnitEntity[] = [];

    for (const u of sim.units) {
      if (!u.alive || u.camp !== camp || u.possessedByPlayer) continue;
      const def = GUNDAM_UNITS[u.defId];
      if (!def || def.unitClass === 'pilot') continue;
      if (def.unitClass === 'worker') {
        workers.push(u);
        if (u.orderKind === 'idle') idleWorkers.push(u);
      } else {
        combatUnits.push(u);
        if (u.orderKind === 'idle') idleCombat.push(u);
      }
    }

    let commandBase: GundamStructureEntity | null = null;
    let extractorCount = 0;
    let factoryCount = 0;
    let hangarCount = 0;
    let turretCount = 0;
    let armoryCount = 0;

    for (const s of sim.structures) {
      if (!s.alive || s.camp !== camp) continue;
      if (s.kind === 'command_base') commandBase = s;
      else if (s.kind === 'resource_extractor') extractorCount += 1;
      else if (s.kind === 'ms_factory') factoryCount += 1;
      else if (s.kind === 'flight_hangar') hangarCount += 1;
      else if (s.kind === 'defense_turret') turretCount += 1;
      else if (s.kind === 'tech_armory') armoryCount += 1;
    }

    const baseX = commandBase ? commandBase.x : spawn.basePos.x;
    const baseZ = commandBase ? commandBase.z : spawn.basePos.z;

    // 1. Keep idle workers harvesting nearest remaining resource node
    for (const w of idleWorkers) {
      const node = this.pickBestNode(sim, baseX, baseZ, camp);
      if (node) sim.issueHarvestOrder(w.id, node.id);
    }

    // 2. Macro construction progression (Extractor -> MS Factory -> Defense Turret -> Flight Hangar -> Tech Armory)
    const econ = sim.economy[camp];
    if (extractorCount < this.profile.targetExtractors) {
      const node = this.pickNearestUnclaimedNode(sim, baseX, baseZ);
      const extDef = GUNDAM_STRUCTURES.resource_extractor;
      if (node && econ.alloy >= extDef.alloyCost && econ.fuel >= extDef.fuelCost) {
        sim.placeStructure(camp, 'resource_extractor', node.x, node.z, node.id);
      }
    }

    if (factoryCount === 0) {
      this.tryBuildStructure(sim, camp, 'ms_factory', baseX, baseZ);
      state.state = 'opening';
    } else {
      if (this.profile.buildsTurrets && turretCount < 1 && sim.elapsedSec > 18) {
        this.tryBuildStructure(sim, camp, 'defense_turret', baseX, baseZ);
      }
      if (hangarCount === 0 && (econ.alloy >= 220 || sim.elapsedSec > 35)) {
        this.tryBuildStructure(sim, camp, 'flight_hangar', baseX, baseZ);
      }
      if (armoryCount === 0 && econ.supplyCap - econ.supplyUsed <= 4 && econ.alloy >= 180) {
        this.tryBuildStructure(sim, camp, 'tech_armory', baseX, baseZ);
      }
      state.state = 'expanding';
    }

    // 3. Train workers up to targetWorkers
    if (commandBase && commandBase.built && commandBase.queue.length < 2 && workers.length < this.profile.targetWorkers) {
      const workerPool = this.getPool(sim.scenario.timelineId, camp, 'command_base');
      const workerDef = workerPool.find((d) => d.unitClass === 'worker');
      if (workerDef) {
        sim.enqueueUnit(camp, commandBase.id, workerDef.id);
      }
    }

    // 4. Train combat units from built factories & hangars
    if (combatUnits.length < this.profile.armySoftCap) {
      for (const s of sim.structures) {
        if (!s.alive || !s.built || s.camp !== camp || s.queue.length >= 2) continue;
        if (s.kind !== 'ms_factory' && s.kind !== 'flight_hangar') continue;
        const pool = this.getPool(sim.scenario.timelineId, camp, s.kind);
        if (pool.length === 0) continue;

        // Filter affordable non-ace units first; allow ace once economy is strong
        const affordable = pool.filter(
          (d) =>
            econ.alloy >= d.cost.alloy &&
            econ.fuel >= d.cost.fuel &&
            econ.supplyUsed + d.cost.supply <= econ.supplyCap &&
            (!d.isAce || econ.alloy >= d.cost.alloy + 90),
        );
        if (affordable.length === 0) continue;
        const pickIdx = Math.floor(sim.rng.simRng() * affordable.length);
        const choice = affordable[Math.min(affordable.length - 1, pickIdx)]!;
        sim.enqueueUnit(camp, s.id, choice.id);
      }
    }

    // 5. Base Defense: recall nearby idle units if an enemy breaches defenseRadiusM
    const threat = this.findNearestEnemyToPoint(sim, enemyCamp, baseX, baseZ, this.profile.defenseRadiusM);
    if (threat) {
      state.state = 'defending';
      for (const u of idleCombat) {
        sim.issueFocusUnitOrder(u.id, threat.id);
      }
      return;
    }

    // 6. Relay Contest: send up to 2 idle units to claim an unowned/enemy relay
    const targetRelay = this.pickContestRelay(sim, camp, baseX, baseZ);
    if (targetRelay && idleCombat.length >= 1 && idleCombat.length < this.profile.attackWaveSize) {
      const scoutCount = Math.min(2, idleCombat.length);
      for (let i = 0; i < scoutCount; i += 1) {
        sim.issueMoveOrder(idleCombat[i]!.id, targetRelay.x, targetRelay.z, true);
      }
      return;
    }

    // 7. Coordinated Attack Wave toward enemy structure or HQ (shared goal = O(1) flow-field cache hit!)
    if (idleCombat.length >= this.profile.attackWaveSize) {
      const targetPos = this.pickAttackGoal(sim, enemyCamp, baseX, baseZ);
      for (const u of idleCombat) {
        sim.issueMoveOrder(u.id, targetPos.x, targetPos.z, true);
      }
      state.waveCount += 1;
      state.state = 'attacking';
    }
  }

  private tryBuildStructure(
    sim: GundamSim,
    camp: GundamCamp,
    kind: GundamStructureKind,
    baseX: number,
    baseZ: number,
  ): GundamStructureEntity | null {
    const def = GUNDAM_STRUCTURES[kind];
    const econ = sim.economy[camp];
    if (econ.alloy < def.alloyCost || econ.fuel < def.fuelCost) return null;

    const dirX = camp === 'camp_a' ? 1 : -1;
    for (const off of BUILD_OFFSETS) {
      const candX = baseX + off.dx * dirX;
      const candZ = baseZ + off.dz;
      if (
        Math.abs(candX) + def.radiusM + 8 > sim.scenario.halfWidthM ||
        Math.abs(candZ) + def.radiusM + 8 > sim.scenario.halfDepthM
      ) {
        continue;
      }
      if (!sim.navGrid.isWorldWalkable(candX, candZ)) continue;

      // Avoid overlapping existing structures
      let clear = true;
      for (const s of sim.structures) {
        if (!s.alive) continue;
        const otherDef = GUNDAM_STRUCTURES[s.kind];
        if (Math.hypot(s.x - candX, s.z - candZ) < otherDef.radiusM + def.radiusM + 10) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const placed = sim.placeStructure(camp, kind, candX, candZ);
      if (placed) return placed;
    }
    return null;
  }

  private pickNearestUnclaimedNode(sim: GundamSim, fromX: number, fromZ: number) {
    let best = null;
    let bestD = Infinity;
    for (const n of sim.nodes) {
      if (n.remaining <= 0 || n.claimedByStructureId !== null) continue;
      const d = Math.hypot(n.x - fromX, n.z - fromZ);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  private pickBestNode(sim: GundamSim, fromX: number, fromZ: number, camp: GundamCamp) {
    const econ = sim.economy[camp];
    const preferFuel = econ.alloy > 260 && econ.fuel < 90;
    let best = null;
    let bestScore = Infinity;
    for (const n of sim.nodes) {
      if (n.remaining <= 0) continue;
      let score = Math.hypot(n.x - fromX, n.z - fromZ);
      if (preferFuel && n.kind === 'fuel') score *= 0.65;
      else if (!preferFuel && n.kind === 'alloy') score *= 0.75;
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    return best;
  }

  private pickContestRelay(sim: GundamSim, camp: GundamCamp, fromX: number, fromZ: number) {
    let best = null;
    let bestD = Infinity;
    for (const r of sim.relays) {
      if (r.owner === camp) continue;
      const d = Math.hypot(r.x - fromX, r.z - fromZ);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  }

  private pickAttackGoal(sim: GundamSim, enemyCamp: GundamCamp, fromX: number, fromZ: number): { x: number; z: number } {
    let bestStruct: GundamStructureEntity | null = null;
    let bestD = Infinity;
    for (const s of sim.structures) {
      if (!s.alive || s.camp !== enemyCamp) continue;
      const d = Math.hypot(s.x - fromX, s.z - fromZ);
      if (d < bestD) {
        bestD = d;
        bestStruct = s;
      }
    }
    if (bestStruct) return { x: bestStruct.x, z: bestStruct.z };
    const fallback = enemyCamp === 'camp_a' ? sim.scenario.campASpawn.basePos : sim.scenario.campBSpawn.basePos;
    return { x: fallback.x, z: fallback.z };
  }

  private findNearestEnemyToPoint(
    sim: GundamSim,
    enemyCamp: GundamCamp,
    x: number,
    z: number,
    maxRadius: number,
  ): GundamUnitEntity | null {
    let best: GundamUnitEntity | null = null;
    let bestD = maxRadius;
    for (const u of sim.units) {
      if (!u.alive || u.camp !== enemyCamp) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findWalkableNear(sim: GundamSim, x: number, z: number): { x: number; z: number } {
    if (sim.navGrid.isWorldWalkable(x, z)) return { x, z };
    const snapped = sim.navGrid.findNearestWalkableCell(
      sim.navGrid.worldToCx(x),
      sim.navGrid.worldToCz(z),
    );
    if (!snapped) return { x, z };
    return {
      x: sim.navGrid.cellCenterX(snapped.cx),
      z: sim.navGrid.cellCenterZ(snapped.cz),
    };
  }
}
