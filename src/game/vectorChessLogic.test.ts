import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BOSS_CATALOG } from './bossCatalog';
import {
  CHESS_UNIT_POOL,
  computeActiveSynergies,
  computeRoundIncome,
  createBattleState,
  generateEnemyWave,
  getCreatorBonusGold,
  getUnitSellValue,
  mergeTriples,
  rollShopOffers,
  stepBattle,
  type ChessRosterUnit,
} from './vectorChessLogic';

function makeRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('Vector Chess Auto-Battler Logic', () => {
  it('indexes all 324 bosses into the draft pool with valid traits and stats', () => {
    assert.equal(CHESS_UNIT_POOL.length, BOSS_CATALOG.length);
    for (const unit of CHESS_UNIT_POOL) {
      assert.ok(unit.traits.length >= 1, `${unit.bossId} should have at least 1 trait`);
      assert.ok(unit.cost >= 1 && unit.cost <= 4, `${unit.bossId} cost out of bounds`);
      assert.ok(unit.baseHp > 0 && unit.baseAtk > 0, `${unit.bossId} invalid combat stats`);
    }
  });

  it('activates 2-tier and 4-tier synergy bonuses and Creator gold dividends', () => {
    const creators = CHESS_UNIT_POOL.filter((u) => u.traits.includes('creators')).slice(0, 4);
    assert.equal(creators.length, 4);

    const twoUnits: ChessRosterUnit[] = creators.slice(0, 2).map((u, i) => ({
      uid: `u${i}`,
      bossId: u.bossId,
      star: 1,
      col: 0,
      row: i,
      benchSlot: -1,
    }));
    const syn2 = computeActiveSynergies(twoUnits);
    assert.equal(syn2.find((s) => s.trait.id === 'creators')?.tier, 1);
    assert.equal(getCreatorBonusGold(syn2), 2);

    const fourUnits: ChessRosterUnit[] = creators.map((u, i) => ({
      uid: `u${i}`,
      bossId: u.bossId,
      star: 1,
      col: 0,
      row: i,
      benchSlot: -1,
    }));
    const syn4 = computeActiveSynergies(fourUnits);
    assert.equal(syn4.find((s) => s.trait.id === 'creators')?.tier, 2);
    assert.equal(getCreatorBonusGold(syn4), 5);
  });

  it('merges 3 identical units into ★2 and cascades 9 copies into ★3', () => {
    const sampleId = CHESS_UNIT_POOL[0].bossId;
    const nineCopies: ChessRosterUnit[] = Array.from({ length: 9 }).map((_, i) => ({
      uid: `c${i}`,
      bossId: sampleId,
      star: 1,
      col: i === 0 ? 1 : -1,
      row: i === 0 ? 2 : -1,
      benchSlot: i === 0 ? -1 : i - 1,
    }));

    const result = mergeTriples(nineCopies);
    assert.equal(result.roster.length, 1);
    assert.equal(result.roster[0].star, 3);
    assert.equal(result.roster[0].col, 1, 'keeper should stay on board');
    assert.equal(result.merges.length, 4);
    assert.ok(getUnitSellValue(sampleId, 3) > getUnitSellValue(sampleId, 2));
  });

  it('rolls 5 valid shop offers and calculates round income with interest and streaks', () => {
    const rng = makeRng(100);
    const early = rollShopOffers(1, rng, 't1');
    const late = rollShopOffers(8, rng, 't8');
    assert.equal(early.length, 5);
    assert.equal(late.length, 5);

    const income = computeRoundIncome(true, 3, 25, 2);
    assert.equal(income.base, 5);
    assert.equal(income.winBonus, 1);
    assert.equal(income.streakBonus, 2);
    assert.equal(income.interest, 2);
    assert.equal(income.creatorBonus, 2);
    assert.equal(income.total, 12);
  });

  it('resolves complete 3v3 and 5v5 headless battles deterministically', () => {
    const rng = makeRng(2026);
    for (const mode of ['3v3', '5v5'] as const) {
      const cap = mode === '3v3' ? 3 : 5;
      const playerUnits: ChessRosterUnit[] = CHESS_UNIT_POOL.slice(0, cap).map((u, i) => ({
        uid: `p_${i}`,
        bossId: u.bossId,
        star: i === 0 ? 2 : 1,
        col: i % 3,
        row: i % 4,
        benchSlot: -1,
      }));
      const enemyUnits = generateEnemyWave(3, mode, rng);
      const state = createBattleState(playerUnits, enemyUnits, 3, 999);

      let steps = 0;
      while (state.outcome === 'ongoing' && steps < 1200) {
        stepBattle(state, 0.05);
        steps++;
      }
      assert.notEqual(state.outcome, 'ongoing', `${mode} battle should terminate`);
      assert.ok(
        state.units.some((u) => u.totalDamageDealt > 0),
        `${mode} battle should deal damage`,
      );
    }

    assert.equal(generateEnemyWave(2, '3v3', makeRng(7)).length, 2);
    assert.equal(generateEnemyWave(3, '3v3', makeRng(7)).length, 3);
  });
});
