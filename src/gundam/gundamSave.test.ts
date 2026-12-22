import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  computePartStats,
  computeScenarioRank,
  createDefaultGundamSave,
  GUNDAM_SAVE_SCHEMA_VERSION,
  GUNDAM_SAVE_STORAGE_KEY,
  type GundamStorageLike,
  loadGundamSave,
  recordScenarioResult,
  saveGundamSave,
  synthesizeParts,
} from './gundamSave.ts';

function createMemoryStorage(): GundamStorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

test('Default Gundam save seeds UC 1979 starter roster, pilots, and RX-78-2 Gunpla loadout', () => {
  const save = createDefaultGundamSave(1000);
  assert.equal(save.schemaVersion, GUNDAM_SAVE_SCHEMA_VERSION);
  assert.deepEqual(save.unlockedTimelines, ['uc']);
  assert.ok(save.unlockedUnits.includes('eff_rx78_2'));
  assert.ok(save.pilots.amuro_ray);
  assert.ok(save.partsInventory.length >= 6);
  const active = save.loadouts.find((l) => l.loadoutId === save.activeLoadoutId);
  assert.ok(active);
  assert.equal(active.baseUnitId, 'eff_rx78_2');
});

test('Save/load round-trips cleanly and recovers gracefully from corrupt JSON', () => {
  const storage = createMemoryStorage();
  const save = createDefaultGundamSave(2000);
  save.credits = 1450;
  save.unlockedTimelines.push('fc');
  assert.equal(saveGundamSave(save, storage), true);

  const loaded = loadGundamSave(storage);
  assert.equal(loaded.credits, 1450);
  assert.deepEqual(loaded.unlockedTimelines, ['uc', 'fc']);

  // Corrupt JSON must fall back cleanly without throwing
  storage.setItem(GUNDAM_SAVE_STORAGE_KEY, '{not-valid-json');
  const recovered = loadGundamSave(storage);
  assert.equal(recovered.schemaVersion, 1);
  assert.ok(recovered.partsInventory.length >= 6);

  // Unknown timelines/units & bad hex colors are stripped
  storage.setItem(
    GUNDAM_SAVE_STORAGE_KEY,
    JSON.stringify({
      schemaVersion: 1,
      credits: -999,
      unlockedTimelines: ['uc', 'fake_era'],
      unlockedUnits: ['eff_gm', 'nonexistent_unit'],
      partsInventory: [],
      loadouts: [],
    }),
  );
  const sanitized = loadGundamSave(storage);
  assert.equal(sanitized.credits, 0);
  assert.deepEqual(sanitized.unlockedTimelines, ['uc']);
  assert.deepEqual(sanitized.unlockedUnits, ['eff_gm']);
  assert.ok(sanitized.partsInventory.length >= 6);
  assert.ok(sanitized.loadouts.length >= 1);
});

test('Scenario rank grading and recordScenarioResult update PBs and pilot XP', () => {
  assert.equal(computeScenarioRank(200, 240, 92), 'S');
  assert.equal(computeScenarioRank(290, 240, 70), 'A');
  assert.equal(computeScenarioRank(400, 240, 45), 'B');
  assert.equal(computeScenarioRank(500, 240, 20), 'C');

  const save = createDefaultGundamSave(3000);
  const startCredits = save.credits;
  const rank = recordScenarioResult(
    save,
    {
      scenarioId: 'uc_side_7',
      victory: true,
      elapsedSec: 190,
      parTimeSec: 240,
      colonyIntegrityPct: 95,
      kills: 8,
      fpsHeroKills: 3,
      salvageEarned: 420,
      pilotId: 'amuro_ray',
    },
    3500,
  );
  assert.equal(rank, 'S');
  assert.equal(save.totalVictories, 1);
  assert.equal(save.alloyBank, 420);
  assert.ok(save.credits > startCredits);
  assert.equal(save.completedScenarios.uc_side_7?.bestRank, 'S');
  assert.ok(save.pilots.amuro_ray!.level >= 2, 'Victory XP should level up Amuro Ray');
});

test('Gunpla Part Synthesis merges matching-slot fodder, bumps rarity/level, and rejects bad inputs', () => {
  const save = createDefaultGundamSave(4000);
  const target = save.partsInventory.find((p) => p.slot === 'legs')!;
  const beforeStats = computePartStats(target);
  const startCredits = save.credits;

  save.partsInventory.push({
    instanceId: 'fodder_legs_epic',
    partId: 'zaku_legs',
    sourceUnitId: 'zeon_zaku_ii',
    slot: 'legs',
    rarity: 'epic',
    level: 3,
    xp: 0,
    affixes: [],
    exSkillId: null,
    customPaintHex: null,
  });

  // Reject self-synthesis and slot mismatch
  assert.equal(synthesizeParts(save, target.instanceId, [target.instanceId]).ok, false);
  const headPart = save.partsInventory.find((p) => p.slot === 'head')!;
  assert.equal(synthesizeParts(save, target.instanceId, [headPart.instanceId]).ok, false);

  const res = synthesizeParts(save, target.instanceId, ['fodder_legs_epic']);
  assert.equal(res.ok, true);
  assert.equal(res.rarityUpgraded, true);
  assert.ok(res.levelsGained >= 1);
  assert.equal(target.rarity, 'epic');
  assert.ok(save.credits < startCredits);
  assert.equal(save.partsInventory.some((p) => p.instanceId === 'fodder_legs_epic'), false);
  assert.ok(computePartStats(target).powerScore > beforeStats.powerScore);
});

test('gundamSave.ts stays strictly headless (zero DOM/Three/React/Pixi imports)', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, 'gundamSave.ts'), 'utf8');
  const forbidden = /(?:from|import\s*\()\s*['"](?:three|pixi\.js|react|react-dom)/;
  assert.equal(forbidden.test(src), false);
  assert.equal(/\b(?:window|document)\./.test(src), false);
});
