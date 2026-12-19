import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  clampDodgeChance,
  computeArmorDamageMultiplier,
  computeArmorDamageTaken,
  computeEffectiveHp,
  computeHarvestingNextWave,
  computeReaperHp,
  DODGE_HARD_CAP,
  findEligibleEvolution,
  mergeExcessXpGems,
  REAPER_BASE_HP,
  reduceArenaStats,
  XP_GEM_MERGE_THRESHOLD,
  type EvolutionRecipe,
} from './arenaProgression.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('arenaProgression.ts stays strictly pure headless TypeScript', () => {
  const src = stripComments(fs.readFileSync(path.join(import.meta.dirname, 'arenaProgression.ts'), 'utf8'));
  assert.equal(FORBIDDEN_IMPORTS.test(src), false);
});

test('armor follows 1 / (1 + Armor / 15) EHP curve and dodge hard-caps at 60%', () => {
  assert.equal(computeArmorDamageMultiplier(0), 1);
  assert.ok(Math.abs(computeArmorDamageMultiplier(15) - 0.5) < 1e-9);
  assert.equal(computeArmorDamageTaken(20, 15), 10);
  assert.equal(computeArmorDamageTaken(1, 300), 1);

  assert.equal(clampDodgeChance(0.95), DODGE_HARD_CAP);
  assert.equal(clampDodgeChance(-0.2), 0);

  // At 15 armor + 0.5 dodge, EHP = 100 * 2 * 2 = 400.
  assert.equal(computeEffectiveHp(100, 15, 0.5), 400);
});

test('harvesting growth/decay and Reaper HP match verified research formulas', () => {
  assert.equal(computeHarvestingNextWave(100, 10, false), 105);
  assert.equal(computeHarvestingNextWave(21, 5, false), 23); // ceil(22.05)
  assert.equal(computeHarvestingNextWave(100, 21, true), 80);

  assert.equal(REAPER_BASE_HP, 655350);
  assert.equal(computeReaperHp(10), 6553500);
});

test('reduceArenaStats combines sources deterministically and enforces caps', () => {
  const stats = reduceArenaStats({
    playerLevel: 12,
    baseMaxHp: 100,
    transformTier: 2,
    stageXpBonusPct: 10,
    stageGoldBonusPct: 20,
    sources: [
      { might: 0.2, armor: 15, dodge: 0.45, maxHpFlat: 20, cooldownReduction: 0.2 },
      { might: 0.1, dodge: 0.5, cooldownReduction: 0.8, harvesting: 25 },
    ],
  });
  assert.equal(stats.dodgeChance, 0.6);
  assert.equal(stats.cooldown, 0.3);
  assert.ok(Math.abs(stats.armorDamageMult - 0.5) < 1e-9);
  assert.equal(stats.reaperHp, 12 * 655350);
  assert.equal(stats.harvesting, 25);
});

test('6+6 evolution engine handles standard, requireMax, and union recipes', () => {
  const recipes: EvolutionRecipe[] = [
    {
      kind: 'evolution',
      resultId: 'bloody_whip',
      resultName: 'Crimson Tear',
      primaryWeaponId: 'whip',
      primaryMaxLevel: 8,
      catalysts: [{ passiveId: 'heart', requireMax: false }],
      gateSec: 600,
    },
    {
      kind: 'evolution',
      resultId: 'thunder_loop',
      resultName: 'Thunder Loop',
      primaryWeaponId: 'ring',
      primaryMaxLevel: 8,
      catalysts: [{ passiveId: 'duplicator', requireMax: true, maxLevel: 2 }],
    },
  ];

  // Blocked by time gate when enforceTimeGate=true.
  assert.equal(
    findEligibleEvolution(
      [{ id: 'whip', level: 8, evolved: false }],
      [{ id: 'heart', level: 1 }],
      recipes,
      300,
      true,
    ),
    null,
  );

  // Allowed once gate elapsed.
  const ev = findEligibleEvolution(
    [{ id: 'whip', level: 8, evolved: false }],
    [{ id: 'heart', level: 1 }],
    recipes,
    600,
    true,
  );
  assert.equal(ev?.recipe.resultId, 'bloody_whip');

  // requireMax blocks Lv.1 catalyst, allows Lv.2.
  assert.equal(
    findEligibleEvolution(
      [{ id: 'ring', level: 8, evolved: false }],
      [{ id: 'duplicator', level: 1, maxLevel: 2 }],
      recipes,
    ),
    null,
  );
  assert.equal(
    findEligibleEvolution(
      [{ id: 'ring', level: 8, evolved: false }],
      [{ id: 'duplicator', level: 2, maxLevel: 2 }],
      recipes,
    )?.recipe.resultId,
    'thunder_loop',
  );
});

test('mergeExcessXpGems caps active pickups at 250 while conserving 100% of XP value', () => {
  const pickups: Array<{ kind: string; x: number; y: number; value: number }> = [];
  let sumBefore = 0;
  for (let i = 0; i < 340; i += 1) {
    const val = i % 3 === 0 ? 5 : 1;
    sumBefore += val;
    pickups.push({ kind: val >= 5 ? 'gem_green' : 'gem_blue', x: i * 2, y: 0, value: val });
  }
  // Mix in a non-XP chest to ensure it is never deleted.
  pickups.push({ kind: 'chest', x: 1000, y: 0, value: 1 });

  const res = mergeExcessXpGems(pickups, XP_GEM_MERGE_THRESHOLD, 0, 0);
  assert.equal(pickups.length, XP_GEM_MERGE_THRESHOLD);
  assert.equal(res.mergedCount, 91);

  const sumAfter = pickups
    .filter((p) => p.kind.startsWith('gem_'))
    .reduce((acc, p) => acc + p.value, 0);
  assert.equal(sumAfter, sumBefore);
  assert.equal(pickups.some((p) => p.kind === 'chest'), true);
});
