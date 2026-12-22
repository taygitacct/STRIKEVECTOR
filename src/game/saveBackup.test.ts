import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_BACKUP_CATEGORY_IDS,
  SAVE_BACKUP_PREFIX,
  applySaveBackupEnvelope,
  buildBackupFilename,
  computeEntriesChecksum,
  createSaveBackupEnvelope,
  encodeSaveBackupCode,
  formatSaveBytes,
  inspectLocalSaveSnapshot,
  parseSaveBackupInput,
  resetSaveCategories,
  serializeSaveBackupJson,
  type StorageLike,
} from './saveBackup.ts';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & { dump: () => Record<string, string> } {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

test('round-trips JSON and SVBK1 backup codes with deterministic checksums', () => {
  const storage = createMemoryStorage({
    strikevector_records_v1: JSON.stringify({ survivalBestKills: 42, lifetimeKills: 120 }),
    strikevector_vectormon_save_v1: JSON.stringify({ version: 1, mapId: 'new_vector_town', badges: ['b1'], caughtDex: ['eggman'], battlesWon: 5, playTimeSec: 300 }),
    strikevector_bongo_boss_v1: JSON.stringify({ totalClicks: 1500, unlockedCosmetics: ['desk_gold'] }),
    strikevector_graphics_quality: 'ultra',
    strikevector_cloud_save_meta_v1: '{"internal":true}', // excluded
    unrelated_site_key: 'keep-me', // excluded
  });

  const env = createSaveBackupEnvelope(storage, ALL_BACKUP_CATEGORY_IDS, '2026-12-21T12:00:00.000Z');
  assert.equal(env.app, 'STRIKEVECTOR');
  assert.equal(env.entries.strikevector_cloud_save_meta_v1, undefined);
  assert.equal(env.entries.unrelated_site_key, undefined);
  assert.equal(Object.keys(env.entries).length, 4);

  const jsonParsed = parseSaveBackupInput(serializeSaveBackupJson(env));
  assert.equal(jsonParsed.ok, true);
  if (jsonParsed.ok) {
    assert.equal(jsonParsed.entryCount, 4);
    assert.equal(jsonParsed.categoryCounts.core, 1);
    assert.equal(jsonParsed.categoryCounts.vectormon, 1);
    assert.equal(jsonParsed.categoryCounts.bongo, 1);
    assert.equal(jsonParsed.categoryCounts.prefs, 1);
  }

  const code = encodeSaveBackupCode(env);
  assert.ok(code.startsWith(SAVE_BACKUP_PREFIX));
  const codeParsed = parseSaveBackupInput(code);
  assert.equal(codeParsed.ok, true);
  if (codeParsed.ok) {
    assert.equal(codeParsed.envelope.checksum, env.checksum);
    assert.deepEqual(codeParsed.envelope.entries, env.entries);
  }
});

test('rejects tampered checksums, unknown keys, wrong formats, and invalid versions', () => {
  const storage = createMemoryStorage({
    strikevector_callsign: 'PilotOne',
  });
  const env = createSaveBackupEnvelope(storage, ['core']);

  // Tampered value without updating checksum
  const tampered = { ...env, entries: { strikevector_callsign: 'Hacked' } };
  const tamperedRes = parseSaveBackupInput(JSON.stringify(tampered));
  assert.equal(tamperedRes.ok, false);
  if (!tamperedRes.ok) {
    assert.match(tamperedRes.error, /checksum/i);
  }

  // Unknown key even with valid checksum
  const foreignEntries = { foreign_key: 'evil' };
  const foreignRes = parseSaveBackupInput(
    JSON.stringify({
      ...env,
      entries: foreignEntries,
      checksum: computeEntriesChecksum(foreignEntries),
    }),
  );
  assert.equal(foreignRes.ok, false);
  if (!foreignRes.ok) {
    assert.match(foreignRes.error, /unrecognized key/i);
  }

  // Wrong format & version & garbage
  assert.equal(parseSaveBackupInput('').ok, false);
  assert.equal(parseSaveBackupInput('SVBK1:').ok, false);
  assert.equal(parseSaveBackupInput('not-json').ok, false);
  assert.equal(parseSaveBackupInput(JSON.stringify({ ...env, format: 'other' })).ok, false);
  assert.equal(parseSaveBackupInput(JSON.stringify({ ...env, version: 99 })).ok, false);
});

test('merge mode keeps best progress and unions unlocks without wiping absent keys', () => {
  const local = createMemoryStorage({
    strikevector_records_v1: JSON.stringify({ survivalBestKills: 80, lifetimeKills: 200, bestCombo: 12 }),
    strikevector_boss_compendium_v1: JSON.stringify({
      selectedAvatarBossId: 'eggman',
      defeated: {
        eggman: { kills: 3, modes: {}, firstDefeatedAt: 'a', lastDefeatedAt: 'a' },
      },
    }),
    strikevector_bongo_boss_v1: JSON.stringify({
      totalClicks: 500,
      unlockedCosmetics: ['hat_a'],
    }),
    strikevector_display_settings_v1: '{"resolution":"1080p","borderless":true}',
  });

  const backupSource = createMemoryStorage({
    strikevector_records_v1: JSON.stringify({ survivalBestKills: 50, lifetimeKills: 350, bestCombo: 25 }),
    strikevector_boss_compendium_v1: JSON.stringify({
      selectedAvatarBossId: 'sukuna',
      defeated: {
        eggman: { kills: 1, modes: {}, firstDefeatedAt: 'b', lastDefeatedAt: 'b' },
        sukuna: { kills: 2, modes: {}, firstDefeatedAt: 'b', lastDefeatedAt: 'b' },
      },
    }),
    strikevector_bongo_boss_v1: JSON.stringify({
      totalClicks: 900,
      unlockedCosmetics: ['hat_b'],
    }),
  });

  const env = createSaveBackupEnvelope(backupSource, ALL_BACKUP_CATEGORY_IDS);
  const res = applySaveBackupEnvelope(local, env, 'merge', ALL_BACKUP_CATEGORY_IDS);
  assert.equal(res.appliedKeys, 3);
  assert.equal(res.removedKeys, 0);

  // Local key absent from backup is untouched
  assert.equal(local.getItem('strikevector_display_settings_v1'), '{"resolution":"1080p","borderless":true}');

  const mergedRec = JSON.parse(local.getItem('strikevector_records_v1')!);
  assert.equal(mergedRec.survivalBestKills, 80);
  assert.equal(mergedRec.lifetimeKills, 350);
  assert.equal(mergedRec.bestCombo, 25);

  const mergedComp = JSON.parse(local.getItem('strikevector_boss_compendium_v1')!);
  assert.equal(mergedComp.defeated.eggman.kills, 3);
  assert.equal(mergedComp.defeated.sukuna.kills, 2);

  const mergedBongo = JSON.parse(local.getItem('strikevector_bongo_boss_v1')!);
  assert.equal(mergedBongo.totalClicks, 900);
  assert.deepEqual(mergedBongo.unlockedCosmetics.sort(), ['hat_a', 'hat_b']);
});

test('replace mode and resetSaveCategories only affect selected categories', () => {
  const local = createMemoryStorage({
    strikevector_callsign: 'OldName',
    strikevector_local_runs_v1: '[{"id":1}]',
    strikevector_graphics_quality: 'high',
    strikevector_bongo_boss_v1: '{"totalClicks":10}',
  });

  const backupSource = createMemoryStorage({
    strikevector_callsign: 'NewName',
  });
  const env = createSaveBackupEnvelope(backupSource, ['core']);

  const replaceRes = applySaveBackupEnvelope(local, env, 'replace', ['core']);
  assert.equal(replaceRes.appliedKeys, 1);
  assert.equal(replaceRes.removedKeys, 1);
  assert.equal(local.getItem('strikevector_callsign'), 'NewName');
  assert.equal(local.getItem('strikevector_local_runs_v1'), null);
  // Unselected categories preserved
  assert.equal(local.getItem('strikevector_graphics_quality'), 'high');
  assert.equal(local.getItem('strikevector_bongo_boss_v1'), '{"totalClicks":10}');

  const removed = resetSaveCategories(local, ['bongo']);
  assert.equal(removed, 1);
  assert.equal(local.getItem('strikevector_bongo_boss_v1'), null);
  assert.equal(local.getItem('strikevector_callsign'), 'NewName');
});

test('inspectLocalSaveSnapshot, formatSaveBytes, and buildBackupFilename report accurately', () => {
  const storage = createMemoryStorage({
    strikevector_callsign: 'Ace',
    strikevector_graphics_quality: 'ultra',
  });
  const snap = inspectLocalSaveSnapshot(storage);
  assert.equal(snap.totalPresentKeys, 2);
  assert.equal(snap.totalBytes, 8);
  assert.equal(snap.categories.find((c) => c.id === 'core')?.presentKeys, 1);
  assert.equal(snap.categories.find((c) => c.id === 'prefs')?.presentKeys, 1);

  assert.equal(formatSaveBytes(512), '512 B');
  assert.equal(formatSaveBytes(2048), '2.0 KB');
  assert.equal(formatSaveBytes(2 * 1024 * 1024), '2.00 MB');
  assert.equal(buildBackupFilename('2026-12-21T19:00:00.000Z'), 'strikevector-backup-2026-12-21.json');
});

test('merges strikevector_latent_drift_v1 stats and deduplicates axioms keeping best runs', () => {
  const local = createMemoryStorage({
    strikevector_latent_drift_v1: JSON.stringify({
      bestScore: 4200,
      bestMovement: 3,
      totalRuns: 4,
      totalClears: 1,
      totalPolygons: 18,
      totalHarmonics: 9,
      axioms: [
        { seedCode: 'LD-AAA111', axiomWords: ['QUIET', 'CHORD', 'ECHO'], score: 4200, movementReached: 3, victory: false, polygonsClosed: 10, harmonicsTriggered: 5, savedAtIso: '2026-12-20T00:00:00.000Z' },
        { seedCode: 'LD-BBB222', axiomWords: ['SOLAR', 'PULSE', 'DAWN'], score: 1500, movementReached: 2, victory: false, polygonsClosed: 4, harmonicsTriggered: 2, savedAtIso: '2026-12-20T01:00:00.000Z' },
      ],
    }),
  });
  const incoming = createMemoryStorage({
    strikevector_latent_drift_v1: JSON.stringify({
      bestScore: 6800,
      bestMovement: 4,
      totalRuns: 6,
      totalClears: 2,
      totalPolygons: 12,
      totalHarmonics: 14,
      axioms: [
        { seedCode: 'LD-AAA111', axiomWords: ['QUIET', 'CHORD', 'ECHO'], score: 6800, movementReached: 4, victory: true, polygonsClosed: 15, harmonicsTriggered: 8, savedAtIso: '2026-12-21T00:00:00.000Z' },
        { seedCode: 'LD-CCC333', axiomWords: ['GLASS', 'THREAD', 'RESOLVE'], score: 3100, movementReached: 3, victory: false, polygonsClosed: 7, harmonicsTriggered: 4, savedAtIso: '2026-12-21T01:00:00.000Z' },
      ],
    }),
  });
  const env = createSaveBackupEnvelope(incoming, ['arcade']);
  applySaveBackupEnvelope(local, env, 'merge', ['arcade']);
  const merged = JSON.parse(local.getItem('strikevector_latent_drift_v1')!);
  assert.equal(merged.bestScore, 6800);
  assert.equal(merged.bestMovement, 4);
  assert.equal(merged.totalRuns, 6);
  assert.equal(merged.totalClears, 2);
  assert.equal(merged.totalPolygons, 18);
  assert.equal(merged.totalHarmonics, 14);
  assert.equal(merged.axioms.length, 3);
  assert.equal(merged.axioms[0].seedCode, 'LD-AAA111');
  assert.equal(merged.axioms[0].score, 6800);
  assert.equal(merged.axioms[0].victory, true);
});

test('merges strikevector_gundam_save_v1 unlocks, GET gauges, scenarios, and Gunpla parts', () => {
  const local = createMemoryStorage({
    strikevector_gundam_save_v1: JSON.stringify({
      schemaVersion: 1,
      credits: 800,
      alloyBank: 400,
      totalVictories: 2,
      totalKills: 15,
      totalFpsHeroKills: 4,
      unlockedTimelines: ['uc'],
      unlockedUnits: ['eff_rx78_2', 'zeon_char_zaku'],
      masteredExSkills: ['ex_head_vulcans'],
      bridgeCrew: { captain: 'bright_noa', helm: 'mirai_yashima', comms: null, navigation: null, maintenance: null, guest: null },
      dispatches: [{ dispatchId: 'dsp_1', missionId: 'dispatch_side7_sweep', unitId: 'eff_gm', pilotId: 'amuro_ray', startedAtMs: 500, durationMs: 900000, claimed: true }],
      getGauges: { eff_white_base: 45, zeon_gouf: 20 },
      completedScenarios: {
        uc_side_7: { scenarioId: 'uc_side_7', bestRank: 'A', bestTimeSec: 250, bestIntegrityPct: 80, highScore: 1800, clears: 1 },
      },
      pilots: {
        amuro_ray: { pilotId: 'amuro_ray', name: 'Amuro Ray', timelineId: 'uc', level: 2, xp: 30, sorties: 2, kills: 15 },
      },
      partsInventory: [{ instanceId: 'p1', partId: 'head_a', slot: 'head', rarity: 'rare', level: 1 }],
      loadouts: [{ loadoutId: 'l1', name: 'RX-78-2', baseUnitId: 'eff_rx78_2', parts: {} }],
      activeLoadoutId: 'l1',
      updatedAtMs: 1000,
    }),
  });
  const incoming = createMemoryStorage({
    strikevector_gundam_save_v1: JSON.stringify({
      schemaVersion: 1,
      credits: 1200,
      alloyBank: 250,
      totalVictories: 3,
      totalKills: 22,
      totalFpsHeroKills: 7,
      unlockedTimelines: ['uc'],
      unlockedUnits: ['eff_rx78_2', 'zeon_gouf'],
      masteredExSkills: ['ex_char_overdrive'],
      bridgeCrew: { captain: 'bright_noa', helm: 'mirai_yashima', comms: 'sayla_mass', navigation: null, maintenance: null, guest: 'fraw_bow' },
      dispatches: [
        { dispatchId: 'dsp_1', missionId: 'dispatch_side7_sweep', unitId: 'eff_gm', pilotId: 'amuro_ray', startedAtMs: 500, durationMs: 900000, claimed: false },
        { dispatchId: 'dsp_2', missionId: 'dispatch_loum_escort', unitId: 'eff_ball', pilotId: 'sayla_mass', startedAtMs: 1500, durationMs: 2700000, claimed: false },
      ],
      getGauges: { eff_white_base: 75, zeon_gouf: 100 },
      completedScenarios: {
        uc_side_7: { scenarioId: 'uc_side_7', bestRank: 'S', bestTimeSec: 210, bestIntegrityPct: 95, highScore: 2400, clears: 2 },
      },
      pilots: {
        amuro_ray: { pilotId: 'amuro_ray', name: 'Amuro Ray', timelineId: 'uc', level: 3, xp: 10, sorties: 3, kills: 22 },
      },
      partsInventory: [
        { instanceId: 'p1', partId: 'head_a', slot: 'head', rarity: 'rare', level: 2 },
        { instanceId: 'p2', partId: 'legs_b', slot: 'legs', rarity: 'epic', level: 1 },
      ],
      loadouts: [{ loadoutId: 'l1', name: 'RX-78-2', baseUnitId: 'eff_rx78_2', parts: {} }],
      activeLoadoutId: 'l1',
      updatedAtMs: 2000,
    }),
  });
  const env = createSaveBackupEnvelope(incoming, ['arcade']);
  applySaveBackupEnvelope(local, env, 'merge', ['arcade']);
  const merged = JSON.parse(local.getItem('strikevector_gundam_save_v1')!);
  assert.equal(merged.credits, 1200);
  assert.equal(merged.alloyBank, 400);
  assert.equal(merged.totalVictories, 3);
  assert.deepEqual(merged.unlockedUnits.sort(), ['eff_rx78_2', 'zeon_char_zaku', 'zeon_gouf']);
  assert.deepEqual(merged.masteredExSkills.sort(), ['ex_char_overdrive', 'ex_head_vulcans']);
  assert.equal(merged.bridgeCrew.comms, 'sayla_mass');
  assert.equal(merged.dispatches.length, 2);
  assert.equal(merged.dispatches.find((d: { dispatchId: string }) => d.dispatchId === 'dsp_1').claimed, true);
  assert.equal(merged.getGauges.eff_white_base, 75);
  assert.equal(merged.getGauges.zeon_gouf, 100);
  assert.equal(merged.completedScenarios.uc_side_7.bestRank, 'S');
  assert.equal(merged.completedScenarios.uc_side_7.bestTimeSec, 210);
  assert.equal(merged.pilots.amuro_ray.level, 3);
  assert.equal(merged.partsInventory.length, 2);
});
