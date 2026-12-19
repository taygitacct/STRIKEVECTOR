import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  commitRunOutcomeToMeta,
  completeRunWave,
  createMetaVault,
  purchaseMetaUpgrade,
  purchaseShopOffer,
  rollInterWaveOffers,
  startRunFromMeta,
  type ShopOfferDef,
} from './metaRunBoundary.ts';
import {
  advanceTurnStart,
  createTacticalUnit,
  evaluateTimedHit,
  executeTacticalSkill,
  MAX_CHARGE_PIPS,
} from './tacticalCombat.ts';
import { createSimRngStreams } from './simClock.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('metaRunBoundary.ts and tacticalCombat.ts stay strictly pure headless TypeScript', () => {
  const mSrc = stripComments(fs.readFileSync(path.join(import.meta.dirname, 'metaRunBoundary.ts'), 'utf8'));
  const tSrc = stripComments(fs.readFileSync(path.join(import.meta.dirname, 'tacticalCombat.ts'), 'utf8'));
  assert.equal(FORBIDDEN_IMPORTS.test(mSrc), false);
  assert.equal(FORBIDDEN_IMPORTS.test(tSrc), false);
});

test('tactical RPG combat supports BP (+1/turn, max 5, spend 3), Guard Break, and Timed Hits', () => {
  const hero = createTacticalUnit({
    id: 'hero',
    name: 'Vanguard',
    team: 'player',
    maxHp: 120,
    atk: 30,
    def: 10,
    chargePips: 3,
  });
  const boss = createTacticalUnit({
    id: 'boss',
    name: 'Iron Warden',
    team: 'enemy',
    maxHp: 300,
    atk: 25,
    def: 15,
    maxGuard: 3,
    weaknesses: ['VOLT'],
  });

  // Charge pip caps at 5.
  advanceTurnStart(hero, true);
  advanceTurnStart(hero, true);
  advanceTurnStart(hero, true);
  assert.equal(hero.chargePips, MAX_CHARGE_PIPS);

  // Timed Hit respects accessibility toggle.
  assert.equal(evaluateTimedHit(10, true).grade, 'perfect');
  assert.equal(evaluateTimedHit(110, true).grade, 'good');
  assert.equal(evaluateTimedHit(10, false).attackMult, 1.0);

  // Spending 3 BP on a weakness multi-hit breaks all 3 Guard pips in one turn!
  const result = executeTacticalSkill(
    hero,
    boss,
    {
      id: 'volt_slash',
      name: 'Volt Flurry',
      element: 'VOLT',
      basePower: 10,
      baseHits: 1,
      boostAddsHits: true,
    },
    { boostSpend: 3, timedHitsEnabled: true, timingOffsetMs: 25 },
  );
  assert.equal(result.boostSpent, 3);
  assert.equal(result.hits, 4);
  assert.equal(result.hitWeakness, true);
  assert.equal(result.triggeredBreak, true);
  assert.equal(boss.broken, true);
  assert.ok(result.totalDamage > 0);

  // Next boss turn is skipped while broken, then recovers guard.
  assert.equal(advanceTurnStart(boss, true), false);
  assert.equal(boss.broken, false);
  assert.equal(boss.guard, 3);
});

test('Phase 4 Exit Gate: full playable loop (hub -> route -> wave/battle -> shop/draft -> meta save)', () => {
  const { simRng } = createSimRngStreams('phase4-e2e-loop');
  const catalog: ShopOfferDef[] = [
    { id: 'blade', name: 'Arc Blade', kind: 'weapon', targetId: 'arc_blade', costGold: 25 },
    { id: 'glass_idol', name: 'Glass Idol', kind: 'tradeoff_item', costGold: 20, statDelta: { might: 0.25, armor: -3, harvesting: 10 } },
    { id: 'tonic', name: 'Field Tonic', kind: 'heal', costGold: 15, healAmount: 35 },
  ];

  // 1. Hub: start from initial PermanentMetaVault.
  const meta0 = createMetaVault({ gold: 50, unlockedCharacterIds: ['striker'] });
  const meta1 = purchaseMetaUpgrade(meta0, 'max_hp', 30, 20, 5);
  assert.ok(meta1 !== null);
  assert.equal(meta1.gold, 20);
  assert.equal(meta1.metaRanks.max_hp, 1);

  // 2. Start ephemeral run (meta max_hp rank increases starting HP to 120 without leaking).
  const run = startRunFromMeta(meta1, {
    runId: 'run-01',
    seed: 12345,
    characterId: 'striker',
    startingWeaponId: 'whip',
    mapId: 'route_1',
    baseMaxHp: 100,
    startingGold: 60,
  });
  assert.equal(run.maxHp, 120);
  assert.equal(run.weapons.length, 1);

  // 3. Wave + Tactical encounter victory.
  run.kills += 42;
  run.elapsedSeconds += 120;
  run.hp = 85;
  const hero = createTacticalUnit({ id: 'hero', name: 'Striker', team: 'player', maxHp: run.maxHp, atk: 28, def: 8, chargePips: 2 });
  const elite = createTacticalUnit({ id: 'elite', name: 'Route Captain', team: 'enemy', maxHp: 60, atk: 16, def: 5, maxGuard: 2, weaknesses: ['STRIKE'] });
  const turn = executeTacticalSkill(
    hero,
    elite,
    { id: 'strike', name: 'Strike Combo', element: 'STRIKE', basePower: 14, baseHits: 1, boostAddsHits: true },
    { boostSpend: 2, timingOffsetMs: 20 },
  );
  assert.equal(turn.triggeredBreak, true);
  assert.equal(turn.targetDefeated, true);

  // 4. Reward draft / inter-wave shop purchase + Harvesting payout.
  const offers = rollInterWaveOffers(simRng, catalog, 3, run.waveNumber);
  assert.equal(offers.length, 3);
  const idolOffer = offers.find((o) => o.id === 'glass_idol')!;
  assert.equal(purchaseShopOffer(run, idolOffer), true);
  assert.equal(run.harvesting, 10);
  const payout = completeRunWave(run, 30);
  assert.equal(payout, 40);
  assert.equal(run.harvesting, 11); // ceil(10 * 1.05)

  // 5. Commit run outcome to immutable meta vault; verify zero ephemeral leakage.
  const meta2 = commitRunOutcomeToMeta(meta1, run, {
    victory: true,
    newlyDiscoveredBossIds: ['route_captain_01'],
    newlyDefeatedTrainerIds: ['trainer_route_1'],
  });
  assert.equal(run.active, false);
  assert.equal(meta2.victories, 1);
  assert.equal(meta2.bestKills, 42);
  assert.equal(meta2.gold, meta1.gold + run.runGold);
  assert.equal(meta2.discoveredBossIds.includes('route_captain_01'), true);
  assert.equal(meta2.defeatedTrainerIds.includes('trainer_route_1'), true);
  assert.equal('weapons' in meta2, false);
  assert.equal('tempBonuses' in meta2, false);
});
