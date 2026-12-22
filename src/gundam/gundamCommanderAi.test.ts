import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { GUNDAM_SCENARIO_MAP } from './gundamCatalog.ts';
import { GUNDAM_AI_PROFILES, GundamCommanderAi } from './gundamCommanderAi.ts';
import { GundamSim } from './gundamSim.ts';

test('GundamCommanderAi drives full SC2 macro loop without hijacking player unit', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, { seed: 'ai-macro-side7' });
  const playerHero = sim.units.find((u) => u.camp === 'camp_a' && u.defId === 'eff_rx78_2')!;
  playerHero.possessedByPlayer = true;

  const ai = new GundamCommanderAi({
    difficulty: 'ace',
    controlledCamps: ['camp_a', 'camp_b'],
  });

  // Simulate 55 seconds of autonomous macro play
  for (let i = 0; i < 55 * 60; i += 1) {
    sim.stepFixed(1 / 60);
    ai.step(sim, 1 / 60);
  }

  // Both camps must have expanded with extractors and MS factories
  const campAFactories = sim.structures.filter((s) => s.camp === 'camp_a' && s.kind === 'ms_factory');
  const campBFactories = sim.structures.filter((s) => s.camp === 'camp_b' && s.kind === 'ms_factory');
  const campAExtractors = sim.structures.filter((s) => s.camp === 'camp_a' && s.kind === 'resource_extractor');
  const campBExtractors = sim.structures.filter((s) => s.camp === 'camp_b' && s.kind === 'resource_extractor');

  assert.ok(campAFactories.length >= 1, 'Camp A AI should build an MS Factory');
  assert.ok(campBFactories.length >= 1, 'Camp B AI should build an MS Factory');
  assert.ok(campAExtractors.length >= 1, 'Camp A AI should build a Resource Extractor');
  assert.ok(campBExtractors.length >= 1, 'Camp B AI should build a Resource Extractor');

  // Player-possessed unit must remain completely untouched by AI orders
  assert.equal(playerHero.orderKind, 'idle');
  assert.equal(playerHero.possessedByPlayer, true);

  const statusB = ai.getStatus(sim, 'camp_b');
  const queuedB = sim.structures
    .filter((s) => s.camp === 'camp_b')
    .reduce((sum, s) => sum + s.queue.length, 0);
  assert.ok(statusB);
  assert.ok(statusB.waveCount >= 1, 'Camp B AI should launch at least one attack wave');
  assert.ok(
    statusB.combatUnits + queuedB >= 1,
    'Camp B AI should have active or queued combat units',
  );
});

test('Dual-AI skirmish is 100% deterministic for identical seeds', () => {
  const runOnce = () => {
    const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, { seed: 'loum-det-0079' });
    const ai = new GundamCommanderAi({
      difficulty: 'regular',
      controlledCamps: ['camp_a', 'camp_b'],
    });
    for (let i = 0; i < 45 * 60; i += 1) {
      sim.stepFixed(1 / 60);
      ai.step(sim, 1 / 60);
    }
    return {
      units: sim.units.length,
      structures: sim.structures.length,
      alloyA: Math.round(sim.economy.camp_a.alloy * 100),
      alloyB: Math.round(sim.economy.camp_b.alloy * 100),
      killsA: sim.economy.camp_a.kills,
      killsB: sim.economy.camp_b.kills,
      aceSpawned: ai.hasRivalAceSpawned(),
    };
  };

  assert.deepEqual(runOnce(), runOnce());
});

test('Rival Ace triggers cleanly once on momentum kills and once on elapsed time', () => {
  // 1. Momentum trigger
  const simMom = new GundamSim(GUNDAM_SCENARIO_MAP.uc_side_7!, { seed: 'rival-mom' });
  const aiMom = new GundamCommanderAi({ difficulty: 'regular', controlledCamps: ['camp_b'] });
  const threshold = GUNDAM_AI_PROFILES.regular.rivalAceKillThreshold;
  simMom.economy.camp_a.kills = threshold;

  aiMom.step(simMom, 1 / 60);
  aiMom.step(simMom, 1 / 60); // second tick must NOT spawn a duplicate!

  assert.equal(aiMom.hasRivalAceSpawned(), true);
  assert.equal(aiMom.getRivalAceTriggerReason(), 'momentum');
  const aceEventsMom = simMom.drainEvents().filter((e) => e.kind === 'rival_ace_arrival');
  assert.equal(aceEventsMom.length, 1);
  assert.equal(aceEventsMom[0]!.defId, 'zeon_char_zaku');
  const aceUnit = simMom.units.find((u) => u.id === aiMom.getRivalAceUnitId());
  assert.ok(aceUnit);
  assert.equal(simMom.navGrid.isWorldWalkable(aceUnit.x, aceUnit.z), true);

  // 2. Time threshold trigger
  const simTime = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, { seed: 'rival-time' });
  const aiTime = new GundamCommanderAi({ difficulty: 'regular', controlledCamps: ['camp_b'] });
  simTime.elapsedSec = simTime.scenario.rivalAceTriggerSec + 0.5;
  aiTime.step(simTime, 1 / 60);
  assert.equal(aiTime.hasRivalAceSpawned(), true);
  assert.equal(aiTime.getRivalAceTriggerReason(), 'time');
});

test('100-unit combat + dual Commander AI stays fast (< 4 ms/tick) and strictly headless', () => {
  const sim = new GundamSim(GUNDAM_SCENARIO_MAP.uc_battle_of_loum!, {
    autoSpawnInitialArmies: false,
    seed: 'bench-ai-100',
  });
  for (let i = 0; i < 50; i += 1) {
    sim.spawnUnit('eff_gm', 'camp_a', -160 + (i % 10) * 18, -140 + Math.floor(i / 10) * 28, Math.PI * 0.5);
    sim.spawnUnit('zeon_zaku_ii', 'camp_b', 40 + (i % 10) * 18, -140 + Math.floor(i / 10) * 28, -Math.PI * 0.5);
  }
  const ai = new GundamCommanderAi({
    difficulty: 'ace',
    controlledCamps: ['camp_a', 'camp_b'],
    enableRivalAce: false,
  });

  const ticks = 120;
  const t0 = performance.now();
  for (let i = 0; i < ticks; i += 1) {
    sim.stepFixed(1 / 60);
    ai.step(sim, 1 / 60);
  }
  const avgMs = (performance.now() - t0) / ticks;
  assert.ok(avgMs < 4.0, `100-unit + dual-AI tick exceeded budget: ${avgMs.toFixed(3)}ms/tick`);

  const src = fs.readFileSync(path.join(import.meta.dirname, 'gundamCommanderAi.ts'), 'utf8');
  const forbidden = /(?:from|import\s*\()\s*['"](?:three|pixi\.js|react|react-dom)/;
  assert.equal(forbidden.test(src), false);
  assert.equal(/\b(?:window|document)\./.test(src), false);
});
