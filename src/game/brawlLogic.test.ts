import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  BRAWL_BLAST_RIGHT,
  BRAWL_HEIGHT,
  BRAWL_STAGES,
  BRAWL_WIDTH,
  EMPTY_BRAWL_INPUT,
  computeCpuBrawlInput,
  computeSmashKnockback,
  createBrawlState,
  createDefaultBrawlConfig,
  damageProp,
  loadBrawlRecords,
  saveBrawlRecords,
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

  test('uses enlarged 1920x1080 arena bounds with decor and destructibles on every stage', () => {
    assert.equal(BRAWL_WIDTH, 1920);
    assert.equal(BRAWL_HEIGHT, 1080);
    for (const stage of BRAWL_STAGES) {
      const cfg = createDefaultBrawlConfig();
      cfg.stageId = stage.id;
      const state = createBrawlState(cfg);
      assert.ok(stage.decor.length >= 5, `${stage.id} should have rich decor`);
      assert.ok(state.destructibles.length >= 5, `${stage.id} should have destructible props`);
      assert.ok(state.destructibles.every((d) => !d.broken && d.hp === d.maxHp));
    }
  });

  test('breaking a crate spawns a pickup and increments attacker propsBroken', () => {
    const cfg = createDefaultBrawlConfig();
    const state = createBrawlState(cfg);
    state.phase = 'playing';
    const crate = state.destructibles.find((d) => d.kind === 'crate');
    assert.ok(crate);
    damageProp(state, crate, crate.maxHp + 10, state.fighters[0]);
    assert.equal(crate.broken, true);
    assert.equal(state.fighters[0].propsBroken, 1);
    assert.ok(state.pickups.length >= 1);
    assert.ok(state.events.includes('prop_break'));
  });

  test('explosive barrel detonates with AoE launch and chain-damages adjacent props', () => {
    const cfg = createDefaultBrawlConfig();
    cfg.slots[2].kind = 'off';
    cfg.slots[3].kind = 'off';
    const state = createBrawlState(cfg);
    state.phase = 'playing';
    const barrel = state.destructibles.find((d) => d.kind === 'barrel');
    assert.ok(barrel);
    const nearbyCrate = state.destructibles.find((d) => d.id !== barrel.id);
    assert.ok(nearbyCrate);
    // Place crate and enemy fighter inside barrel blast radius.
    nearbyCrate.x = barrel.x + 60;
    nearbyCrate.y = barrel.y;
    state.fighters[1].x = barrel.x + 50;
    state.fighters[1].y = barrel.y + barrel.h;
    state.fighters[1].invulnTimer = 0;

    const crateHpBefore = nearbyCrate.hp;
    damageProp(state, barrel, barrel.maxHp + 5, state.fighters[0]);

    assert.equal(barrel.broken, true);
    assert.ok(state.events.includes('barrel_explode'));
    assert.ok(state.fighters[1].percent > 0);
    assert.ok(nearbyCrate.hp < crateHpBefore || nearbyCrate.broken);
    assert.ok(state.camera.trauma > 0.5);
  });

  test('preserves bossSkinId and transitions Smash animState cleanly', () => {
    const cfg = createDefaultBrawlConfig();
    cfg.slots[0].bossSkinId = 'vector_overlord_proto';
    cfg.slots[2].kind = 'off';
    cfg.slots[3].kind = 'off';
    const state = createBrawlState(cfg);
    state.phase = 'playing';
    const p1 = state.fighters[0];
    assert.equal(p1.bossSkinId, 'vector_overlord_proto');

    p1.x = 700;
    p1.y = state.stage.platforms[0].y;
    p1.grounded = true;
    p1.respawnPlatformTimer = 0;
    p1.invulnTimer = 0;
    for (let i = 0; i < 6; i++) {
      stepBrawlState(state, { 0: { ...EMPTY_BRAWL_INPUT, moveX: 1 } }, 1 / 60);
    }
    assert.equal(p1.animState, 'run');

    stepBrawlState(state, { 0: { ...EMPTY_BRAWL_INPUT, moveX: 1, heavyPressed: true } }, 1 / 60);
    assert.equal(p1.animState, 'attack');
    assert.equal(p1.attack?.kind, 'smash_side');
  });

  test('dynamic Smash camera zooms in when fighters close distance and zooms out when spread', () => {
    const cfg = createDefaultBrawlConfig();
    cfg.slots[1].kind = 'human';
    cfg.slots[2].kind = 'off';
    cfg.slots[3].kind = 'off';
    const state = createBrawlState(cfg);
    state.phase = 'playing';
    const deckY = state.stage.platforms[0].y;

    // Close duel
    state.fighters[0].x = 900;
    state.fighters[0].y = deckY;
    state.fighters[0].grounded = true;
    state.fighters[1].x = 1020;
    state.fighters[1].y = deckY;
    state.fighters[1].grounded = true;
    for (let i = 0; i < 90; i++) stepBrawlState(state, {}, 1 / 60);
    const closeZoom = state.camera.zoom;

    // Wide separation on deck edges
    state.fighters[0].x = 340;
    state.fighters[0].y = deckY;
    state.fighters[0].grounded = true;
    state.fighters[1].x = 1580;
    state.fighters[1].y = deckY;
    state.fighters[1].grounded = true;
    for (let i = 0; i < 90; i++) stepBrawlState(state, {}, 1 / 60);
    const wideZoom = state.camera.zoom;

    assert.ok(closeZoom > wideZoom + 0.15, `expected closeZoom (${closeZoom}) > wideZoom (${wideZoom})`);
  });

  test('melee detonating a barrel mid-loop cancels attacker attack without crashing', () => {
    const cfg = createDefaultBrawlConfig();
    cfg.slots[1].kind = 'human';
    cfg.slots[2].kind = 'off';
    cfg.slots[3].kind = 'off';
    const state = createBrawlState(cfg);
    state.phase = 'playing';

    const barrel = state.destructibles.find((d) => d.kind === 'barrel');
    assert.ok(barrel);
    barrel.hp = 1;

    // Ensure there is at least one non-broken prop AFTER the barrel in iteration order.
    const extraProp = state.destructibles.find((d) => d.id !== barrel.id);
    assert.ok(extraProp);
    extraProp.x = barrel.x + 40;
    extraProp.y = barrel.y;
    const barrelIdx = state.destructibles.indexOf(barrel);
    state.destructibles.splice(barrelIdx, 1);
    state.destructibles.unshift(barrel);

    const p1 = state.fighters[0];
    p1.x = barrel.x - 16;
    p1.y = barrel.y + barrel.h;
    p1.facing = 1;
    p1.grounded = true;
    p1.invulnTimer = 0;
    p1.respawnPlatformTimer = 0;
    p1.attack = { kind: 'smash_side', timer: 0.16, hitSlots: [], hitPropIds: [], spawnedProj: false };

    assert.doesNotThrow(() => stepBrawlState(state, {}, 1 / 60));
    assert.equal(barrel.broken, true);
    assert.equal(p1.attack, null);
    assert.ok(p1.hitstunTimer > 0);
  });

  test('loadBrawlRecords and saveBrawlRecords handle headless environment gracefully', () => {
    const rec = loadBrawlRecords();
    assert.equal(typeof rec.matchesPlayed, 'number');
    assert.doesNotThrow(() => saveBrawlRecords({ ...rec, matchesPlayed: rec.matchesPlayed + 1 }));
  });
});
