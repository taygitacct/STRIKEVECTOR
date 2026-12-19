/**
 * HD-2D Overhaul — Phase 4 Arena Stat Reducer, Evolution Triggers & Gem Consolidation
 * (`src/sim/arenaProgression.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Grounded in verified quantitative datasets:
 * - `games/brotato/data/brotato-dataset.json`: `1 / (1 + Armor / 15)` EHP curve,
 *   `60%` Dodge hard cap, Harvesting `+5%` (waves 1–20) / `-20%` (endless)
 * - `games/vampire-survivors/data/vampire-survivors-dataset.json`: 6+6 slots,
 *   Reaper HP `playerLevel * 655350`, XP gem consolidation above `250` pickups
 */

export const MAX_WEAPON_SLOTS = 6;
export const MAX_PASSIVE_SLOTS = 6;
export const XP_GEM_MERGE_THRESHOLD = 250;
export const DODGE_HARD_CAP = 0.6;
export const ARMOR_EHP_DIVISOR = 15;
export const REAPER_BASE_HP = 655350; // 0xFFFF * 10 (verified correction)
export const STANDARD_EVOLUTION_GATE_SEC = 600;

/**
 * Brotato-verified armor damage-taken multiplier: `1 / (1 + Armor / 15)`.
 * Every +1 armor adds ~6.67% Effective HP with zero hard cap or sudden cliff.
 * Negative armor increases incoming damage smoothly (`1 + |armor| / 15`).
 */
export function computeArmorDamageMultiplier(armor: number): number {
  const safe = Number.isFinite(armor) ? armor : 0;
  if (safe >= 0) {
    return 1 / (1 + safe / ARMOR_EHP_DIVISOR);
  }
  return 1 + Math.min(20, Math.abs(safe)) / ARMOR_EHP_DIVISOR;
}

/** Compute incoming damage after applying the `1 / (1 + Armor / 15)` curve (minimum 1). */
export function computeArmorDamageTaken(rawDamage: number, armor: number): number {
  const safeRaw = Math.max(0, Number.isFinite(rawDamage) ? rawDamage : 0);
  if (safeRaw === 0) return 0;
  return Math.max(1, Math.round(safeRaw * computeArmorDamageMultiplier(armor)));
}

/** Hard-cap dodge chance to `<= 0.60` (60%). */
export function clampDodgeChance(rawDodge: number): number {
  if (!Number.isFinite(rawDodge)) return 0;
  return Math.max(0, Math.min(DODGE_HARD_CAP, rawDodge));
}

/** Compute Effective HP accounting for Armor EHP curve and capped Dodge. */
export function computeEffectiveHp(maxHp: number, armor: number, dodgeChance = 0): number {
  const safeHp = Math.max(1, maxHp);
  const armorFactor = 1 / computeArmorDamageMultiplier(armor);
  const dodgeFactor = 1 / Math.max(0.4, 1 - clampDodgeChance(dodgeChance));
  return Math.round(safeHp * armorFactor * dodgeFactor);
}

/**
 * Harvesting progression per wave:
 * - Waves 1..20: `+5%` per wave rounded up
 * - Endless (> 20): `-20%` per wave rounded down (min 0)
 */
export function computeHarvestingNextWave(
  currentHarvesting: number,
  waveNumber: number,
  isEndless = waveNumber > 20,
): number {
  const safe = Math.max(0, Math.floor(currentHarvesting));
  if (safe === 0) return 0;
  if (isEndless) {
    return Math.max(0, Math.floor(safe * 0.8));
  }
  return Math.ceil(safe * 1.05);
}

/** Verified Vampire Survivors Reaper base HP formula (`0xFFFF * 10 = 655,350`). */
export function computeReaperHp(playerLevel: number): number {
  return Math.max(1, Math.floor(playerLevel)) * REAPER_BASE_HP;
}

export interface ArenaStatBonuses {
  might?: number;
  maxHpFlat?: number;
  maxHpPct?: number;
  recovery?: number;
  armor?: number;
  dodge?: number;
  moveSpeedPct?: number;
  area?: number;
  cooldownReduction?: number;
  projSpeed?: number;
  duration?: number;
  amount?: number;
  magnetPct?: number;
  luck?: number;
  curse?: number;
  growth?: number;
  greed?: number;
  harvesting?: number;
}

export interface ArenaStatReduceInput {
  playerLevel: number;
  baseMaxHp?: number;
  baseMoveSpeed?: number;
  baseMagnet?: number;
  transformTier?: number;
  stageXpBonusPct?: number;
  stageGoldBonusPct?: number;
  sources: readonly ArenaStatBonuses[];
}

export interface ArenaReducedStats {
  might: number;
  maxHp: number;
  recovery: number;
  armor: number;
  armorDamageMult: number;
  dodgeChance: number;
  effectiveHp: number;
  moveSpeed: number;
  area: number;
  cooldown: number;
  projSpeed: number;
  duration: number;
  amount: number;
  magnet: number;
  luck: number;
  curse: number;
  growth: number;
  greed: number;
  harvesting: number;
  reaperHp: number;
}

/**
 * Pure deterministic stat reducer combining character, meta ranks, passives,
 * relics, and shop items into final combat & economy metrics.
 */
export function reduceArenaStats(input: ArenaStatReduceInput): ArenaReducedStats {
  let mightAdd = 0;
  let maxHpFlat = 0;
  let maxHpPct = 0;
  let recovery = 0;
  let armor = 0;
  let dodge = 0;
  let moveSpeedPct = 0;
  let areaAdd = 0;
  let cdr = 0;
  let projSpeedAdd = 0;
  let durationAdd = 0;
  let amount = 0;
  let magnetPct = 0;
  let luckAdd = 0;
  let curseAdd = 0;
  let growthAdd = 0;
  let greedAdd = 0;
  let harvesting = 0;

  for (let i = 0; i < input.sources.length; i += 1) {
    const s = input.sources[i]!;
    mightAdd += s.might ?? 0;
    maxHpFlat += s.maxHpFlat ?? 0;
    maxHpPct += s.maxHpPct ?? 0;
    recovery += s.recovery ?? 0;
    armor += s.armor ?? 0;
    dodge += s.dodge ?? 0;
    moveSpeedPct += s.moveSpeedPct ?? 0;
    areaAdd += s.area ?? 0;
    cdr += s.cooldownReduction ?? 0;
    projSpeedAdd += s.projSpeed ?? 0;
    durationAdd += s.duration ?? 0;
    amount += s.amount ?? 0;
    magnetPct += s.magnetPct ?? 0;
    luckAdd += s.luck ?? 0;
    curseAdd += s.curse ?? 0;
    growthAdd += s.growth ?? 0;
    greedAdd += s.greed ?? 0;
    harvesting += s.harvesting ?? 0;
  }

  const tierBonus = Math.max(0, (input.transformTier ?? 1) - 1);
  const maxHp = Math.max(1, Math.round(((input.baseMaxHp ?? 100) + maxHpFlat) * Math.max(0.25, 1 + maxHpPct)));
  const dodgeChance = clampDodgeChance(dodge);
  const armorDamageMult = computeArmorDamageMultiplier(armor);

  return {
    might: Math.max(0.2, 1 + mightAdd + tierBonus * 0.03),
    maxHp,
    recovery: Math.max(0, recovery),
    armor,
    armorDamageMult,
    dodgeChance,
    effectiveHp: computeEffectiveHp(maxHp, armor, dodgeChance),
    moveSpeed: Math.max(40, (input.baseMoveSpeed ?? 178) * Math.max(0.4, 1 + moveSpeedPct + tierBonus * 0.025)),
    area: Math.max(0.3, 1 + areaAdd + tierBonus * 0.02),
    cooldown: Math.max(0.3, 1 - cdr),
    projSpeed: Math.max(0.3, 1 + projSpeedAdd),
    duration: Math.max(0.3, 1 + durationAdd),
    amount: Math.max(0, Math.floor(amount)),
    magnet: Math.max(40, (input.baseMagnet ?? 215) * Math.max(0.3, 1 + magnetPct)),
    luck: Math.max(0.2, 1 + luckAdd),
    curse: Math.max(0.5, 1 + curseAdd),
    growth: Math.max(0.2, 1 + (input.stageXpBonusPct ?? 0) / 100 + growthAdd),
    greed: Math.max(0.2, 1 + (input.stageGoldBonusPct ?? 0) / 100 + greedAdd),
    harvesting: Math.max(0, Math.floor(harvesting)),
    reaperHp: computeReaperHp(input.playerLevel),
  };
}

// ---------------------------------------------------------------------------
// 6+6 Weapon Evolution Trigger Engine
// ---------------------------------------------------------------------------

export interface WeaponSlotState {
  id: string;
  level: number;
  evolved: boolean;
}

export interface PassiveSlotState {
  id: string;
  level: number;
  maxLevel?: number;
}

export interface EvolutionRecipe {
  kind: 'evolution' | 'union' | 'dual_catalyst';
  resultId: string;
  resultName: string;
  primaryWeaponId: string;
  primaryMaxLevel: number;
  /** Optional second weapon required for `union` evolutions. */
  secondaryWeaponId?: string;
  secondaryMaxLevel?: number;
  catalysts: ReadonlyArray<{
    passiveId: string;
    requireMax: boolean;
    maxLevel?: number;
  }>;
  /** Optional earliest run timestamp (seconds) when evolution unlocks (e.g. `600`). */
  gateSec?: number;
}

export interface EvolutionCheckResult {
  recipe: EvolutionRecipe;
  primaryWeapon: WeaponSlotState;
  secondaryWeapon?: WeaponSlotState;
}

/**
 * Evaluate 6+6 weapon evolution recipes deterministically.
 * Supports standard (`weaponMaxLv` + catalyst owned), `requireMax` catalyst checks,
 * dual-catalyst recipes, and weapon unions.
 */
export function findEligibleEvolution(
  weapons: readonly WeaponSlotState[],
  passives: readonly PassiveSlotState[],
  recipes: readonly EvolutionRecipe[],
  elapsedSec = STANDARD_EVOLUTION_GATE_SEC,
  enforceTimeGate = false,
): EvolutionCheckResult | null {
  for (let i = 0; i < recipes.length; i += 1) {
    const recipe = recipes[i]!;
    if (enforceTimeGate && recipe.gateSec !== undefined && elapsedSec < recipe.gateSec) {
      continue;
    }

    const primary = weapons.find((w) => w.id === recipe.primaryWeaponId && !w.evolved);
    if (!primary || primary.level < recipe.primaryMaxLevel) continue;

    let secondary: WeaponSlotState | undefined;
    if (recipe.secondaryWeaponId) {
      secondary = weapons.find((w) => w.id === recipe.secondaryWeaponId && !w.evolved);
      if (!secondary || secondary.level < (recipe.secondaryMaxLevel ?? recipe.primaryMaxLevel)) {
        continue;
      }
    }

    let catalystsOk = true;
    for (let c = 0; c < recipe.catalysts.length; c += 1) {
      const req = recipe.catalysts[c]!;
      const owned = passives.find((p) => p.id === req.passiveId);
      if (!owned || owned.level <= 0) {
        catalystsOk = false;
        break;
      }
      if (req.requireMax) {
        const targetMax = req.maxLevel ?? owned.maxLevel ?? 5;
        if (owned.level < targetMax) {
          catalystsOk = false;
          break;
        }
      }
    }

    if (catalystsOk) {
      return { recipe, primaryWeapon: primary, secondaryWeapon: secondary };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// XP Gem Consolidation (> 250 active pickups)
// ---------------------------------------------------------------------------

export interface ConsolidatablePickup {
  kind: string;
  x: number;
  y: number;
  value: number;
}

function isXpGemKind(kind: string): boolean {
  return kind === 'gem_blue' || kind === 'gem_green' || kind === 'gem_red';
}

function upgradeGemKind(value: number): 'gem_blue' | 'gem_green' | 'gem_red' {
  if (value >= 12) return 'gem_red';
  if (value >= 4) return 'gem_green';
  return 'gem_blue';
}

export interface GemMergeResult {
  mergedCount: number;
  totalXpPreserved: number;
  remainingCount: number;
}

/**
 * Consolidate excess XP gems in-place whenever pickup count exceeds `maxPickups`
 * (default `250`). Merges the farthest low-value gems into a single upgraded red/green
 * gem while strictly conserving 100% of total XP value.
 */
export function mergeExcessXpGems<T extends ConsolidatablePickup>(
  pickups: T[],
  maxPickups = XP_GEM_MERGE_THRESHOLD,
  playerX = 0,
  playerY = 0,
): GemMergeResult {
  const cap = Math.max(10, Math.floor(maxPickups));
  if (pickups.length <= cap) {
    return { mergedCount: 0, totalXpPreserved: 0, remainingCount: pickups.length };
  }

  // Collect indices of unmerged XP gems sorted farthest-first from player so nearby
  // gems stay crisp and tactile on screen.
  const gemEntries: Array<{ idx: number; distSq: number; value: number }> = [];
  for (let i = 0; i < pickups.length; i += 1) {
    const p = pickups[i]!;
    if (!isXpGemKind(p.kind)) continue;
    const dx = p.x - playerX;
    const dy = p.y - playerY;
    gemEntries.push({ idx: i, distSq: dx * dx + dy * dy, value: p.value });
  }

  if (gemEntries.length <= 1) {
    return { mergedCount: 0, totalXpPreserved: 0, remainingCount: pickups.length };
  }

  const excess = pickups.length - cap;
  // Merge enough farthest gems (leaving 1 carrier gem) to bring total count <= cap.
  const mergeTake = Math.min(gemEntries.length - 1, excess);
  gemEntries.sort((a, b) => b.distSq - a.distSq);

  const carrierIdx = gemEntries[0]!.idx;
  const carrier = pickups[carrierIdx]!;
  const removeSet = new Set<number>();
  let totalXp = carrier.value;

  for (let i = 1; i <= mergeTake; i += 1) {
    const entry = gemEntries[i]!;
    totalXp += pickups[entry.idx]!.value;
    removeSet.add(entry.idx);
  }

  carrier.value = totalXp;
  carrier.kind = upgradeGemKind(totalXp);

  let writeIdx = 0;
  for (let i = 0; i < pickups.length; i += 1) {
    if (!removeSet.has(i)) {
      pickups[writeIdx++] = pickups[i]!;
    }
  }
  pickups.length = writeIdx;

  return {
    mergedCount: mergeTake,
    totalXpPreserved: totalXp,
    remainingCount: pickups.length,
  };
}
