import { isThemedUniverseMode } from './themedUniverseIds';
import type { EnemyArchetype, GameMode } from './types';

export const AMMO_MAX = 100;
export const AMMO_START = 40;
export const AMMO_DRAIN_PER_SEC = 20;
export const AMMO_LOW_RATIO = 0.25;

export interface AmmoShotResult {
  fired: boolean;
  nextAmmo: number;
  spent: number;
}

export type AmmoReadoutState = 'empty' | 'low' | 'normal';

/**
 * Modes where the scarce Ranged Ammo System applies.
 * Excludes Dark Souls (ranged disabled), PvP (no enemy drops), and standalone non-Stickfighter engines.
 */
export function isAmmoSystemSupportedMode(mode: GameMode): boolean {
  if (
    mode === 'dark_souls' ||
    mode === 'pvp' ||
    mode === 'vampire_survivors' ||
    mode === 'mega_sonic' ||
    mode === 'vectormon'
  ) {
    return false;
  }
  return (
    mode === 'survival' ||
    mode === 'story' ||
    mode === 'roguelike' ||
    mode === 'south_park' ||
    mode === 'coop_survival' ||
    mode === 'coop_story' ||
    mode === 'coop_roguelike' ||
    isThemedUniverseMode(mode)
  );
}

/**
 * Compute per-shot ammo cost so every ranged weapon drains exactly `AMMO_DRAIN_PER_SEC`
 * units per second of continuous firing regardless of cooldown, fire-rate perks, or Overdrive.
 */
export function computeShotAmmoCost(effectiveCooldownSec: number): number {
  const safeCooldown = Math.max(0.001, Number.isFinite(effectiveCooldownSec) ? effectiveCooldownSec : 0.18);
  return AMMO_DRAIN_PER_SEC * safeCooldown;
}

/**
 * Attempt to consume ammo for a single ranged shot. Allows a partial final shot whenever
 * remaining ammo is above zero so players are never stranded with unusable sliver ammo.
 */
export function consumeAmmoForShot(currentAmmo: number, effectiveCooldownSec: number): AmmoShotResult {
  if (!Number.isFinite(currentAmmo) || currentAmmo <= 0) {
    return { fired: false, nextAmmo: 0, spent: 0 };
  }
  const cost = computeShotAmmoCost(effectiveCooldownSec);
  const nextAmmo = Math.max(0, currentAmmo - cost);
  return {
    fired: true,
    nextAmmo,
    spent: Math.min(currentAmmo, cost),
  };
}

function randomIntInclusive(min: number, max: number, rng: () => number): number {
  const t = Math.max(0, Math.min(0.999999, rng()));
  return min + Math.floor(t * (max - min + 1));
}

/**
 * Roll additive ammo pickup values dropped by a defeated enemy.
 * Returns an array of ammo grant amounts (one element per physical pickup spawned).
 */
export function rollEnemyAmmoDrops(
  archetype: EnemyArchetype,
  playerCount = 1,
  rng: () => number = Math.random,
): number[] {
  const clampedPlayers = Math.max(1, Math.min(4, Math.floor(playerCount)));

  if (archetype === 'boss') {
    const crateCount = rng() < 0.5 ? 2 : 3;
    const totalTarget = randomIntInclusive(45, 60, rng);
    const baseAmount = Math.floor(totalTarget / crateCount);
    const remainder = totalTarget - baseAmount * crateCount;
    const drops: number[] = [];
    for (let i = 0; i < crateCount; i++) {
      drops.push(baseAmount + (i < remainder ? 1 : 0));
    }
    for (let p = 1; p < clampedPlayers; p++) {
      drops.push(randomIntInclusive(14, 18, rng));
    }
    return drops;
  }

  if (archetype === 'dread_knight') {
    return [randomIntInclusive(25, 35, rng)];
  }

  if (archetype === 'brute') {
    if (rng() > 0.45) return [];
    return [randomIntInclusive(14, 18, rng)];
  }

  // Standard minions: rusher, striker, hollow, gargoyle
  if (rng() > 0.28) return [];
  return [randomIntInclusive(8, 12, rng)];
}

export function getAmmoReadoutState(ammo: number, maxAmmo = AMMO_MAX): AmmoReadoutState {
  if (ammo <= 0) return 'empty';
  const ratio = maxAmmo > 0 ? ammo / maxAmmo : 0;
  if (ratio <= AMMO_LOW_RATIO) return 'low';
  return 'normal';
}

export function getAmmoReadoutLabel(state: AmmoReadoutState): string {
  if (state === 'empty') return 'EMPTY';
  if (state === 'low') return 'LOW';
  return 'AMMO';
}
