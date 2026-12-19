import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  BRAWL_BLAST_RIGHT,
  BRAWL_STAGES,
  computeCpuBrawlInput,
  computeSmashKnockback,
  createBrawlState,
  createDefaultBrawlConfig,
  stepBrawlState,
} from './brawlLogic';

describe('Vector Brawl Smash-Style Logic', () => {
  test('scales knockback upward with damage percent and inversely with fighter weight', () => {
    const low = computeSmashKnockback(10, 260, 4.5, 1, 1);
    const high = computeSmashKnockback(140, 260, 4.5, 1, 1);
    const heavy = computeSmashKnockback(100, 260, 4.5, 1, 1.3);
    const light = computeSmashKnockback(100, 260, 4.5, 1, 0.85);
    assert.ok(high > low * 1.8);
    assert.ok(light > heavy);
  });

  test('triggers ring-out KO, resets percent, decrements stock, and ends match at last survivor', () => {
    const cfg = createDefaultBrawlConfig();
    cfg.stocks = 1;
    cfg.slots[2].kind = 'off';
    cfg.slots[3].kind = 'off';
    const state = createBrawlState(cfg);
    state.phase = 'playing';
    state.fighters[1].x = BRAWL_BLAST_RIGHT + 20;
    state.fighters[1].lastHitBy = state.fighters[0].slot;
    state.fighters[1].lastHitTimer = 3.0;
    state.fighters[1].percent = 132;

    stepBrawlState(state, {}, 1 / 60);

    assert.equal(state.fighters[1].eliminated, true);
    assert.equal(state.fighters[1].stocks, 0);
    assert.equal(state.fighters[0].kos, 1);
    assert.equal(state.phase, 'finished');
    assert.equal(state.winnerSlot, 0);
  });

  test('provides valid recovery inputs for off-stage CPU fighters across all stages', () => {
    for (const stage of BRAWL_STAGES) {
      const cfg = createDefaultBrawlConfig();
      cfg.stageId = stage.id;
      const state = createBrawlState(cfg);
      state.phase = 'playing';
      const cpu = state.fighters[1];
      cpu.x = -120;
      cpu.y = 620;
      cpu.vy = 200;
      cpu.grounded = false;
      cpu.airJumpsLeft = 1;
      const inp = computeCpuBrawlInput(state, cpu);
      assert.equal(inp.moveX, 1);
      assert.equal(inp.jumpPressed, true);
    }
  });
});
