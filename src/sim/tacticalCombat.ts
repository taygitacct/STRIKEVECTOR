/**
 * HD-2D Overhaul — Phase 4 Optional Tactical RPG Combat Slice
 * (`src/sim/tacticalCombat.ts`)
 *
 * STRICT INVARIANT: Pure headless TypeScript — ZERO imports from `three`,
 * `pixi.js`, `react`, or browser DOM globals.
 *
 * Inspired by verified mechanics from:
 * - `games/octopath-traveler-ii/data/octopath-traveler-ii-dataset.json`:
 *   BP / Charge Pips (`+1/turn`, max `5`, spend up to `3`), visible Guard/Shield Break
 * - `games/sea-of-stars/data/sea-of-stars-dataset.json`:
 *   Optional Timed Hit window (attack bonus / block mitigation) + live charge bonus
 */

export type TacticalElement =
  | 'STRIKE'
  | 'BLAZE'
  | 'VOLT'
  | 'FROST'
  | 'CYBER'
  | 'SHADOW'
  | 'STEEL'
  | 'SPIRIT'
  | 'WILD';

export const MAX_CHARGE_PIPS = 5;
export const MAX_CHARGE_SPEND_PER_TURN = 3;
export const CHARGE_GAIN_PER_TURN = 1;
export const BROKEN_DAMAGE_MULTIPLIER = 2.0;

export type TimedHitGrade = 'perfect' | 'good' | 'miss';

export interface TimedHitResult {
  grade: TimedHitGrade;
  attackMult: number;
  damageTakenMult: number;
  bonusCharge: number;
}

/**
 * Evaluate optional Timed Hit accuracy from input offset in milliseconds (`0` = exact frame).
 * When `timedHitsEnabled` is false (accessibility toggle), always returns neutral `1.0×`.
 */
export function evaluateTimedHit(
  timingOffsetMs: number | null | undefined,
  timedHitsEnabled = true,
): TimedHitResult {
  if (!timedHitsEnabled || timingOffsetMs === null || timingOffsetMs === undefined || !Number.isFinite(timingOffsetMs)) {
    return { grade: 'miss', attackMult: 1.0, damageTakenMult: 1.0, bonusCharge: 0 };
  }
  const absMs = Math.abs(timingOffsetMs);
  if (absMs <= 65) {
    return { grade: 'perfect', attackMult: 1.35, damageTakenMult: 0.65, bonusCharge: 1 };
  }
  if (absMs <= 140) {
    return { grade: 'good', attackMult: 1.15, damageTakenMult: 0.85, bonusCharge: 0 };
  }
  return { grade: 'miss', attackMult: 1.0, damageTakenMult: 1.0, bonusCharge: 0 };
}

export interface TacticalSkillDef {
  id: string;
  name: string;
  element: TacticalElement;
  basePower: number;
  /** Number of discrete hits before Charge/BP boost. */
  baseHits: number;
  /** If true, spending BP adds extra hits instead of flat power multiplier. */
  boostAddsHits: boolean;
  /** Optional bonus Guard pip damage on weakness hit. */
  extraGuardBreak?: number;
}

export interface TacticalUnitState {
  id: string;
  name: string;
  team: 'player' | 'enemy';
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  /** BP / Charge pips (`0..5`). */
  chargePips: number;
  /** Visible Guard / Lock pips protecting the unit (enemies primarily). */
  guard: number;
  maxGuard: number;
  weaknesses: TacticalElement[];
  broken: boolean;
  breakSkipTurns: number;
  defending: boolean;
}

export interface TacticalTurnResult {
  actorId: string;
  targetId: string;
  skillId: string;
  hits: number;
  boostSpent: number;
  hitWeakness: boolean;
  guardRemoved: number;
  triggeredBreak: boolean;
  timedHit: TimedHitResult;
  totalDamage: number;
  targetRemainingHp: number;
  targetDefeated: boolean;
}

export function createTacticalUnit(
  partial: Pick<TacticalUnitState, 'id' | 'name' | 'team' | 'maxHp' | 'atk' | 'def'> &
    Partial<Omit<TacticalUnitState, 'id' | 'name' | 'team' | 'maxHp' | 'atk' | 'def'>>,
): TacticalUnitState {
  const maxHp = Math.max(1, Math.round(partial.maxHp));
  const maxGuard = Math.max(0, Math.floor(partial.maxGuard ?? (partial.team === 'enemy' ? 3 : 0)));
  return {
    id: partial.id,
    name: partial.name,
    team: partial.team,
    hp: Math.max(0, Math.min(maxHp, Math.round(partial.hp ?? maxHp))),
    maxHp,
    atk: Math.max(1, partial.atk),
    def: Math.max(0, partial.def),
    chargePips: Math.max(0, Math.min(MAX_CHARGE_PIPS, Math.floor(partial.chargePips ?? 1))),
    guard: Math.max(0, Math.min(maxGuard, Math.floor(partial.guard ?? maxGuard))),
    maxGuard,
    weaknesses: partial.weaknesses ? [...partial.weaknesses] : [],
    broken: Boolean(partial.broken),
    breakSkipTurns: Math.max(0, Math.floor(partial.breakSkipTurns ?? 0)),
    defending: Boolean(partial.defending),
  };
}

/**
 * Begin a unit's turn: restores defending flag, recovers from Guard Break after
 * skipping turn, or grants `+1` Charge/BP pip (capped at `5`).
 * Returns `false` when the turn is skipped due to Shield Break.
 */
export function advanceTurnStart(unit: TacticalUnitState, grantCharge = true): boolean {
  unit.defending = false;
  if (unit.broken && unit.breakSkipTurns > 0) {
    unit.breakSkipTurns -= 1;
    if (unit.breakSkipTurns <= 0) {
      unit.broken = false;
      unit.guard = unit.maxGuard;
    }
    return false;
  }
  if (grantCharge) {
    unit.chargePips = Math.min(MAX_CHARGE_PIPS, unit.chargePips + CHARGE_GAIN_PER_TURN);
  }
  return true;
}

/**
 * Execute a deterministic tactical action supporting:
 * - Spending `0..3` Charge/BP pips (capped at available pips and `MAX_CHARGE_SPEND_PER_TURN`)
 * - Weakness Guard/Lock pip stripping & Shield Break (`2.0×` damage + skip next turn)
 * - Optional Timed Hit window bonus
 */
export function executeTacticalSkill(
  actor: TacticalUnitState,
  target: TacticalUnitState,
  skill: TacticalSkillDef,
  options: {
    boostSpend?: number;
    timedHitsEnabled?: boolean;
    timingOffsetMs?: number | null;
  } = {},
): TacticalTurnResult {
  const requestedBoost = Math.max(0, Math.floor(options.boostSpend ?? 0));
  const boostSpent = Math.min(MAX_CHARGE_SPEND_PER_TURN, actor.chargePips, requestedBoost);
  actor.chargePips -= boostSpent;

  const timedHit = evaluateTimedHit(options.timingOffsetMs, options.timedHitsEnabled ?? true);
  if (timedHit.bonusCharge > 0) {
    actor.chargePips = Math.min(MAX_CHARGE_PIPS, actor.chargePips + timedHit.bonusCharge);
  }

  const hits = skill.boostAddsHits ? Math.max(1, skill.baseHits + boostSpent) : Math.max(1, skill.baseHits);
  const powerBoostMult = skill.boostAddsHits ? 1.0 : 1 + boostSpent * 0.45;
  const hitWeakness = target.weaknesses.includes(skill.element);

  let guardRemoved = 0;
  let triggeredBreak = false;
  if (hitWeakness && !target.broken && target.guard > 0) {
    const breakDamage = hits + (skill.extraGuardBreak ?? 0);
    guardRemoved = Math.min(target.guard, breakDamage);
    target.guard -= guardRemoved;
    if (target.guard === 0) {
      target.broken = true;
      target.breakSkipTurns = 1;
      triggeredBreak = true;
    }
  }

  const defenseMitigation = 1 / (1 + target.def / 15);
  const weaknessMult = hitWeakness ? 1.3 : 1.0;
  const breakMult = target.broken ? BROKEN_DAMAGE_MULTIPLIER : 1.0;
  const defendMult = target.defending ? 0.55 : 1.0;

  const perHitRaw =
    actor.atk *
    (skill.basePower / 10) *
    powerBoostMult *
    defenseMitigation *
    weaknessMult *
    breakMult *
    defendMult *
    timedHit.attackMult;

  const totalDamage = Math.max(1, Math.round(perHitRaw) * hits);
  target.hp = Math.max(0, target.hp - totalDamage);

  return {
    actorId: actor.id,
    targetId: target.id,
    skillId: skill.id,
    hits,
    boostSpent,
    hitWeakness,
    guardRemoved,
    triggeredBreak,
    timedHit,
    totalDamage,
    targetRemainingHp: target.hp,
    targetDefeated: target.hp <= 0,
  };
}
