import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { BOSS_CATALOG } from './bossCatalog';
import { getBossThemeTrack } from './musicTracks';
import { NON_STANDARD_MODE_OPTIONS, isThemedUniverseMode } from './themedUniverses';
import { VECTORMON_DEX } from './vectormonData';

describe('Automated Boss & Universe Pack Validator', () => {
  test('ensures every boss in BOSS_CATALOG has unique ID, valid accent hex, and non-empty labels', () => {
    const seenIds = new Set<string>();
    const hexRe = /^#[0-9a-fA-F]{6}$/;

    assert.ok(BOSS_CATALOG.length >= 324, `Expected >= 324 bosses, got ${BOSS_CATALOG.length}`);
    for (const boss of BOSS_CATALOG) {
      assert.ok(boss.id && boss.id.trim().length > 0, `Empty boss id found`);
      assert.ok(!seenIds.has(boss.id), `Duplicate boss id: ${boss.id}`);
      seenIds.add(boss.id);

      assert.ok(boss.name.trim().length > 0, `Empty boss name for ${boss.id}`);
      assert.ok(boss.sourceLabel.trim().length > 0, `Empty sourceLabel for ${boss.id}`);
      assert.ok(hexRe.test(boss.accentHex), `Invalid accentHex "${boss.accentHex}" on ${boss.id}`);
      assert.ok(boss.modes.length > 0, `No modes listed for ${boss.id}`);
    }
  });

  test('ensures every non-easter-egg boss resolves a valid music track', () => {
    for (const boss of BOSS_CATALOG) {
      if (boss.kind === 'easter_egg') continue;
      const track = getBossThemeTrack(boss.id, boss.name);
      assert.ok(track, `Missing music track for boss ${boss.id}`);
      assert.ok(track.title.trim().length > 0, `Empty track title for ${boss.id}`);
      assert.ok(Number.isFinite(track.bpm) && track.bpm >= 50 && track.bpm <= 260, `Invalid BPM ${track.bpm} on ${boss.id}`);
      if (track.melodyNotes) {
        assert.ok(track.melodyNotes.length > 0, `Empty melody notes for ${boss.id}`);
      }
    }
  });

  test('ensures every Vectormon species has valid unique ID and stats', () => {
    const seen = new Set<string>();
    for (const sp of VECTORMON_DEX) {
      assert.ok(!seen.has(sp.id), `Duplicate Vectormon id: ${sp.id}`);
      seen.add(sp.id);
      assert.ok(sp.name.trim().length > 0, `Empty Vectormon name for ${sp.id}`);
      assert.ok(sp.baseHp > 0 && sp.baseAtk > 0 && sp.baseSpd > 0);
    }
    assert.ok(VECTORMON_DEX.length >= 324);
  });

  test('ensures all themed universe options have unique IDs and valid metadata', () => {
    const themed = NON_STANDARD_MODE_OPTIONS.filter((o) => isThemedUniverseMode(o.id));
    assert.equal(themed.length, 19);
    const seen = new Set<string>();
    for (const opt of themed) {
      assert.ok(!seen.has(opt.id), `Duplicate universe id: ${opt.id}`);
      seen.add(opt.id);
      assert.ok(opt.label.trim().length > 0);
      assert.ok(opt.accentHex.startsWith('#'));
    }
  });
});
