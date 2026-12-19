import test from 'node:test';
import assert from 'node:assert/strict';
import type { BossCompendiumState } from '../game/bossCatalog';
import type { LocalRecords } from '../game/types';
import type { VectormonSaveData } from '../game/vectormonTypes';
import {
  compactBossCompendium,
  MAX_BOSS_DEFEATED_IDS,
  mergeBossCompendium,
  mergeCloudSavePayloads,
  mergeLocalRecords,
  mergeRhythmScores,
  mergeVectormonSaves,
  stripUndefinedDeep,
  validateCloudSavePayload,
  type CloudSavePayload,
} from './cloudSaveLogic';

function baseRecords(overrides: Partial<LocalRecords> = {}): LocalRecords {
  return {
    survivalBestTime: 120,
    survivalBestKills: 45,
    survivalBestWave: 5,
    survivalBestScore: 10000,
    storyBestStage: 3,
    storyBestKills: 20,
    storyBestScore: 5000,
    roguelikeBestStage: 2,
    roguelikeBestLevel: 4,
    roguelikeBestScore: 4000,
    darkSoulsBestFloor: 1,
    darkSoulsBestScore: 1500,
    darkSoulsClears: 0,
    southParkBestStage: 2,
    southParkBestKills: 15,
    southParkBestScore: 3000,
    bestCombo: 18,
    lifetimeKills: 200,
    muted: false,
    reducedFlashing: false,
    difficulty: 'medium',
    ...overrides,
  } as LocalRecords;
}

test('Cloud Save Logic (Section 3.4)', async (t) => {
  await t.test('strips undefined recursively and merges boss unlocks monotonically', () => {
    const cleaned = stripUndefinedDeep({ a: 1, b: undefined, c: [1, undefined, { d: undefined, e: 'ok' }] });
    assert.deepEqual(cleaned, { a: 1, c: [1, { e: 'ok' }] });

    const localComp: BossCompendiumState = {
      selectedAvatarBossId: 'artorias',
      defeated: {
        artorias: { kills: 2, modes: {}, firstDefeatedAt: '2026-01-01', lastDefeatedAt: '2026-01-01' },
      },
    };
    const merged = mergeBossCompendium(localComp, {
      selectedAvatarBossId: 'bowser',
      defeatedIds: ['artorias', 'bowser', 'malakor'],
      defeatedKills: { artorias: 5, bowser: 1, malakor: 3 },
      menuEasterEggs: ['about_title'],
    });

    assert.equal(merged.selectedAvatarBossId, 'artorias');
    assert.equal(merged.defeated.artorias.kills, 5);
    assert.equal(merged.defeated.bowser.kills, 1);
    assert.equal(merged.defeated.malakor.kills, 3);
    assert.deepEqual(merged.menuEasterEggs, ['about_title']);
    assert.ok(compactBossCompendium(merged).defeatedIds.length <= MAX_BOSS_DEFEATED_IDS);
  });

  await t.test('merges LocalRecords, Rhythm scores, and Vectormon saves without losing progress', () => {
    const recs = mergeLocalRecords(
      baseRecords({ survivalBestTime: 180, megaSonicFastestClearSec: 95 }),
      { survivalBestTime: 90, survivalBestKills: 110, megaSonicFastestClearSec: 72, lifetimeKills: 450 },
    );
    assert.equal(recs.survivalBestTime, 180);
    assert.equal(recs.survivalBestKills, 110);
    assert.equal(recs.megaSonicFastestClearSec, 72);
    assert.equal(recs.lifetimeKills, 450);

    const rhythm = mergeRhythmScores(
      { track_a: { bestScore: 9000, bestCombo: 40, bestGrade: 'A', plays: 3 } },
      {
        track_a: { bestScore: 12000, bestCombo: 35, bestGrade: 'S', plays: 2 },
        track_b: { bestScore: 5000, bestCombo: 20, bestGrade: 'B', plays: 1 },
      },
    );
    assert.equal(rhythm.track_a.bestScore, 12000);
    assert.equal(rhythm.track_a.bestCombo, 40);
    assert.equal(rhythm.track_a.bestGrade, 'S');
    assert.equal(rhythm.track_a.plays, 3);
    assert.equal(rhythm.track_b.bestGrade, 'B');

    const localVm = {
      version: 1,
      playerName: 'STRIKER',
      mapId: 'pallet_grid',
      playerX: 5,
      playerY: 5,
      facing: 'down',
      lastCenterMap: 'pallet_grid',
      lastCenterX: 5,
      lastCenterY: 5,
      starterIndex: 0,
      party: [],
      box: [],
      bag: { orbs: 5, potions: 2 },
      badges: ['volt', 'frost'],
      visitedTowns: ['pallet_grid'],
      seenDex: ['vm_01', 'vm_02'],
      caughtDex: ['vm_01'],
      defeatedTrainers: ['t1'],
      flags: { metProf: true },
      battlesWon: 12,
      stepsTaken: 500,
      playTimeSec: 600,
      savedAt: '2026-12-01T00:00:00Z',
    } as unknown as VectormonSaveData;

    const mergedVm = mergeVectormonSaves(localVm, {
      version: 1,
      mapId: 'neon_city',
      badges: ['volt', 'flame', 'steel'],
      caughtDex: ['vm_01', 'vm_02', 'vm_03'],
      seenDex: ['vm_01', 'vm_03'],
      battlesWon: 8,
      playTimeSec: 900,
      flags: { gym3: true },
    });
    assert.ok(mergedVm);
    assert.equal(mergedVm.mapId, 'neon_city');
    assert.deepEqual(mergedVm.badges.sort(), ['flame', 'frost', 'steel', 'volt']);
    assert.equal(mergedVm.caughtDex.length, 3);
    assert.equal(mergedVm.battlesWon, 12);
    assert.equal(mergedVm.flags.metProf, true);
    assert.equal(mergedVm.flags.gym3, true);
  });

  await t.test('validates merged CloudSavePayload against firestore.rules bounds', () => {
    const local: CloudSavePayload = {
      uid: 'user_123',
      schemaVersion: 1,
      callsign: '<bad>name!',
      clientUpdatedAtMs: 1000,
      records: baseRecords() as unknown as Record<string, unknown>,
      bossCompendium: {
        selectedAvatarBossId: null,
        defeatedIds: ['artorias'],
        defeatedKills: { artorias: 1 },
        menuEasterEggs: [],
      },
      rhythmScores: {},
      vectormon: {},
      vampireSurvivors: { gold: 500, unlockedCharacterIds: ['hero_1'], metaRanks: { might: 2 } },
      settings: { graphicsQuality: 'high' },
      extraModes: { coreSiege: { bestWave: 4 } },
    };
    const cloud: CloudSavePayload = {
      ...local,
      clientUpdatedAtMs: 2000,
      callsign: 'SkyStriker',
      vampireSurvivors: { gold: 1200, unlockedCharacterIds: ['hero_2'], metaRanks: { might: 4 } },
      settings: { graphicsQuality: 'ultra' },
      extraModes: { coreSiege: { bestWave: 7 } },
    };

    const merged = mergeCloudSavePayloads(local, cloud, 'user_123');
    const validated = validateCloudSavePayload(merged);
    assert.equal(validated.ok, true);
    if (validated.ok) {
      assert.equal(validated.data.callsign, 'VectorFighter');
      assert.equal((validated.data.vampireSurvivors as { gold: number }).gold, 1200);
      assert.equal((validated.data.settings as { graphicsQuality: string }).graphicsQuality, 'ultra');
      assert.equal(
        ((validated.data.extraModes.coreSiege as { bestWave: number }).bestWave),
        7,
      );
    }
  });
});
