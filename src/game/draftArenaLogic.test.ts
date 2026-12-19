import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDraftSelection,
  computeDraftFighterStats,
  computeEloDelta,
  createInitialDraftBoard,
  DRAFT_SEQUENCE,
  getCurrentDraftStep,
  getRankBadgeForRating,
  isPerkUnavailable,
  pickAiDraftChoice,
} from './draftArenaLogic';

test('Draft Arena runs full 6-step ban/pick sequence without duplicate selections', () => {
  let board = createInitialDraftBoard();
  assert.equal(DRAFT_SEQUENCE.length, 6);

  for (let i = 0; i < 6; i += 1) {
    const step = getCurrentDraftStep(board);
    assert.ok(step);
    const pick = pickAiDraftChoice(board);
    assert.ok(pick);
    assert.equal(isPerkUnavailable(board, pick), false);
    const next = applyDraftSelection(board, pick);
    assert.ok(next);
    // Reject selecting an already banned/picked perk
    assert.equal(applyDraftSelection(next, pick), null);
    board = next;
  }

  assert.equal(board.banned.length, 2);
  assert.equal(board.bluePicks.length, 2);
  assert.equal(board.redPicks.length, 2);
  assert.equal(getCurrentDraftStep(board), null);
});

test('Draft perk stats and Elo rating helpers compute bounded values', () => {
  const stats = computeDraftFighterStats(['iron_ward', 'crit_edge']);
  assert.equal(stats.maxHp, 190);
  assert.ok(stats.critChance > 0.3);
  assert.ok(stats.damageTakenMult < 0.9);

  assert.ok(computeEloDelta(1000, 1000, true) > 0);
  assert.ok(computeEloDelta(1000, 1000, false) < 0);
  assert.equal(getRankBadgeForRating(1550).label, 'GRANDMASTER');
  assert.equal(getRankBadgeForRating(900).label, 'BRONZE');

  const board = createInitialDraftBoard();
  const choiceA = pickAiDraftChoice(board, () => 0.05);
  const choiceB = pickAiDraftChoice(board, () => 0.95);
  assert.ok(choiceA && choiceB);
  assert.notEqual(choiceA, choiceB, 'seeded RNG should vary AI draft choices');
});
