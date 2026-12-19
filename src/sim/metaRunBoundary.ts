/**
 * HD-2D Overhaul — Phase 4 Meta Vault vs. Ephemeral Run Snapshot Boundary
 * (`src/sim/metaRunBoundary.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Enforces an airtight separation between:
 * - `PermanentMetaVault`: gold, unlocks, meta ranks, best records, discovered
 *   bosses, defeated trainer flags (persisted across runs)
 * - `EphemeralRunSnapshot`: seed, wave/map, HP, level, XP, weapons, passives,
 *   temp buffs, run gold (discarded cleanly at end of run)
 *
 * Includes deterministic inter-wave shop/reward draft rolling with dual-stat
 * trade-off items (inspired by Brotato's inter-wave economy).
 */

import {
  MAX_PASSIVE_SLOTS,
  MAX_WEAPON_SLOTS,
  computeHarvestingNextWave,
  type ArenaStatBonuses,
  type PassiveSlotState,
  type WeaponSlotState,
} from './arenaProgression.ts';

export interface PermanentMetaVault {
  readonly gold: number;
  readonly unlockedCharacterIds: readonly string[];
  readonly metaRanks: Readonly<Record<string, number>>;
  readonly bestSurvivalSeconds: number;
  readonly bestKills: number;
  readonly totalRuns: number;
  readonly totalKills: number;
  readonly victories: number;
  readonly discoveredBossIds: readonly string[];
  readonly defeatedTrainerIds: readonly string[];
}

export interface EphemeralRunSnapshot {
  runId: string;
  seed: number;
  characterId: string;
  mapId: string;
  waveNumber: number;
  isEndless: boolean;
  elapsedSeconds: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  kills: number;
  runGold: number;
  harvesting: number;
  weapons: WeaponSlotState[];
  passives: PassiveSlotState[];
  tempBonuses: ArenaStatBonuses[];
  active: boolean;
}

export interface RunOutcome {
  victory: boolean;
  newlyDiscoveredBossIds?: readonly string[];
  newlyDefeatedTrainerIds?: readonly string[];
  goldKeepMultiplier?: number;
}

export function createMetaVault(partial: Partial<PermanentMetaVault> = {}): PermanentMetaVault {
  return {
    gold: Math.max(0, Math.floor(partial.gold ?? 0)),
    unlockedCharacterIds: [...new Set(partial.unlockedCharacterIds ?? [])],
    metaRanks: { ...(partial.metaRanks ?? {}) },
    bestSurvivalSeconds: Math.max(0, partial.bestSurvivalSeconds ?? 0),
    bestKills: Math.max(0, Math.floor(partial.bestKills ?? 0)),
    totalRuns: Math.max(0, Math.floor(partial.totalRuns ?? 0)),
    totalKills: Math.max(0, Math.floor(partial.totalKills ?? 0)),
    victories: Math.max(0, Math.floor(partial.victories ?? 0)),
    discoveredBossIds: [...new Set(partial.discoveredBossIds ?? [])],
    defeatedTrainerIds: [...new Set(partial.defeatedTrainerIds ?? [])],
  };
}

/**
 * Create a brand-new ephemeral run snapshot from permanent meta state.
 * Never mutates `meta`, and never copies mutable meta arrays by reference.
 */
export function startRunFromMeta(
  meta: PermanentMetaVault,
  config: {
    runId: string;
    seed: number;
    characterId: string;
    startingWeaponId: string;
    mapId: string;
    baseMaxHp?: number;
    startingGold?: number;
  },
): EphemeralRunSnapshot {
  const maxHp = Math.max(1, Math.round(config.baseMaxHp ?? 100));
  const extraHpPct = (meta.metaRanks.max_hp ?? 0) * 0.2;
  const computedMaxHp = Math.round(maxHp * (1 + extraHpPct));

  return {
    runId: config.runId,
    seed: config.seed >>> 0,
    characterId: config.characterId,
    mapId: config.mapId,
    waveNumber: 1,
    isEndless: false,
    elapsedSeconds: 0,
    hp: computedMaxHp,
    maxHp: computedMaxHp,
    level: 1,
    xp: 0,
    kills: 0,
    runGold: Math.max(0, Math.floor(config.startingGold ?? 0)),
    harvesting: 0,
    weapons: [{ id: config.startingWeaponId, level: 1, evolved: false }],
    passives: [],
    tempBonuses: [],
    active: true,
  };
}

/**
 * Commit permanent rewards (gold, records, victories, discovered bosses,
 * defeated trainer flags) into a NEW immutable `PermanentMetaVault`.
 * Ephemeral run state (weapons, passives, tempBonuses, hp, xp) is NEVER leaked.
 */
export function commitRunOutcomeToMeta(
  meta: PermanentMetaVault,
  run: EphemeralRunSnapshot,
  outcome: RunOutcome,
): PermanentMetaVault {
  const goldMult = Math.max(0, outcome.goldKeepMultiplier ?? 1);
  const bankedGold = Math.round(Math.max(0, run.runGold) * goldMult);

  const discovered = new Set(meta.discoveredBossIds);
  for (const id of outcome.newlyDiscoveredBossIds ?? []) {
    discovered.add(id);
  }

  const defeated = new Set(meta.defeatedTrainerIds);
  for (const id of outcome.newlyDefeatedTrainerIds ?? []) {
    defeated.add(id);
  }

  // Mark run inactive after commit without touching meta.
  run.active = false;

  return {
    gold: meta.gold + bankedGold,
    unlockedCharacterIds: [...meta.unlockedCharacterIds],
    metaRanks: { ...meta.metaRanks },
    bestSurvivalSeconds: Math.max(meta.bestSurvivalSeconds, run.elapsedSeconds),
    bestKills: Math.max(meta.bestKills, run.kills),
    totalRuns: meta.totalRuns + 1,
    totalKills: meta.totalKills + Math.max(0, Math.floor(run.kills)),
    victories: meta.victories + (outcome.victory ? 1 : 0),
    discoveredBossIds: [...discovered],
    defeatedTrainerIds: [...defeated],
  };
}

/** Purchase a permanent meta rank upgrade using vaulted gold (returns null if unaffordable or maxed). */
export function purchaseMetaUpgrade(
  meta: PermanentMetaVault,
  upgradeId: string,
  baseCost: number,
  costStep: number,
  maxRank: number,
): PermanentMetaVault | null {
  const currentRank = meta.metaRanks[upgradeId] ?? 0;
  if (currentRank >= maxRank) return null;
  const price = Math.max(1, Math.round(baseCost + currentRank * costStep));
  if (meta.gold < price) return null;
  return {
    ...meta,
    gold: meta.gold - price,
    unlockedCharacterIds: [...meta.unlockedCharacterIds],
    metaRanks: { ...meta.metaRanks, [upgradeId]: currentRank + 1 },
    discoveredBossIds: [...meta.discoveredBossIds],
    defeatedTrainerIds: [...meta.defeatedTrainerIds],
  };
}

// ---------------------------------------------------------------------------
// Inter-Wave Shop / Reward Draft (Dual-Stat Trade-Offs Supported)
// ---------------------------------------------------------------------------

export interface ShopOfferDef {
  id: string;
  name: string;
  kind: 'weapon' | 'passive' | 'tradeoff_item' | 'heal';
  costGold: number;
  targetId?: string;
  statDelta?: ArenaStatBonuses;
  healAmount?: number;
  tradeoffSummary?: string;
}

/** Deterministically roll `count` shop/reward offers scaled gently by wave number. */
export function rollInterWaveOffers(
  rng: () => number,
  catalog: readonly ShopOfferDef[],
  count: number,
  waveNumber: number,
): ShopOfferDef[] {
  if (catalog.length === 0 || count <= 0) return [];
  const priceScale = 1 + Math.max(0, waveNumber - 1) * 0.08;
  const picked: ShopOfferDef[] = [];
  const used = new Set<number>();
  const target = Math.min(count, catalog.length);

  for (let i = 0; i < target; i += 1) {
    let idx = Math.floor(rng() * catalog.length) % catalog.length;
    let guard = 0;
    while (used.has(idx) && guard < catalog.length) {
      idx = (idx + 1) % catalog.length;
      guard += 1;
    }
    used.add(idx);
    const base = catalog[idx]!;
    picked.push({
      ...base,
      costGold: Math.max(0, Math.round(base.costGold * priceScale)),
    });
  }
  return picked;
}

/** Apply a shop/draft offer to an active ephemeral run snapshot. */
export function purchaseShopOffer(
  run: EphemeralRunSnapshot,
  offer: ShopOfferDef,
): boolean {
  if (!run.active || run.runGold < offer.costGold) return false;

  if (offer.kind === 'weapon' && offer.targetId) {
    const existing = run.weapons.find((w) => w.id === offer.targetId);
    if (existing) {
      existing.level += 1;
    } else {
      if (run.weapons.length >= MAX_WEAPON_SLOTS) return false;
      run.weapons.push({ id: offer.targetId, level: 1, evolved: false });
    }
  } else if (offer.kind === 'passive' && offer.targetId) {
    const existing = run.passives.find((p) => p.id === offer.targetId);
    if (existing) {
      existing.level += 1;
    } else {
      if (run.passives.length >= MAX_PASSIVE_SLOTS) return false;
      run.passives.push({ id: offer.targetId, level: 1 });
    }
    if (offer.statDelta) run.tempBonuses.push({ ...offer.statDelta });
  } else if (offer.kind === 'tradeoff_item' && offer.statDelta) {
    run.tempBonuses.push({ ...offer.statDelta });
    if (offer.statDelta.harvesting) {
      run.harvesting = Math.max(0, run.harvesting + offer.statDelta.harvesting);
    }
  } else if (offer.kind === 'heal') {
    run.hp = Math.min(run.maxHp, run.hp + Math.max(1, offer.healAmount ?? 30));
  } else {
    return false;
  }

  run.runGold -= offer.costGold;
  return true;
}

/** Advance wave number, pay out Harvesting gold, and update Harvesting growth/decay. */
export function completeRunWave(run: EphemeralRunSnapshot, bonusGold = 0): number {
  const payout = Math.max(0, Math.floor(run.harvesting)) + Math.max(0, Math.floor(bonusGold));
  run.runGold += payout;
  run.harvesting = computeHarvestingNextWave(run.harvesting, run.waveNumber, run.isEndless);
  run.waveNumber += 1;
  if (run.waveNumber > 20) run.isEndless = true;
  return payout;
}
