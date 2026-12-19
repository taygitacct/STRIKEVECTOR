import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  NEON_RONIN_BLUEPRINT_PACK,
  getContentPackById,
  getRegisteredContentPacks,
  registerContentPack,
  resolveContentPackBossIds,
  validateContentPack,
  type ContentPackSpec,
} from './contentPacks';

describe('Data-Driven Content Pack Registry', () => {
  test('validates the built-in Neon Ronin blueprint pack and resolves boss IDs', () => {
    const res = validateContentPack(NEON_RONIN_BLUEPRINT_PACK);
    assert.equal(res.valid, true);
    assert.deepEqual(res.errors, []);
    assert.ok(getRegisteredContentPacks().length >= 1);
    assert.equal(getContentPackById('neon_ronin_blueprint')?.meta.weatherPreset, 'rain');
    assert.deepEqual(resolveContentPackBossIds('neon_ronin_blueprint'), [
      'kuro_shogun',
      'ember_miko',
    ]);
  });

  test('rejects packs with duplicate boss IDs, bad hex colors, or out-of-range BPM', () => {
    const broken: ContentPackSpec = {
      meta: {
        id: 'Bad-Pack!',
        name: 'Broken',
        version: '0.1',
        author: 'Test',
        universeTag: 'Test',
        accentHex: 'blue',
        weatherPreset: 'none',
      },
      bosses: [
        {
          id: 'dup_boss',
          name: 'One',
          title: 'First',
          accentHex: '#ffffff',
          primaryColor: 0,
          glowColor: 0,
          catchphrase: 'Hi',
          taunt: 'Bye',
          musicBpm: 999,
          vectormonElement: 'Volt',
        },
        {
          id: 'dup_boss',
          name: '',
          title: 'Second',
          accentHex: '#xyz',
          primaryColor: 0,
          glowColor: 0,
          catchphrase: '',
          taunt: '',
          musicBpm: 120,
          vectormonElement: 'Volt',
        },
      ],
    };

    const res = registerContentPack(broken);
    assert.equal(res.valid, false);
    assert.ok(res.errors.length >= 5);
    assert.equal(getContentPackById('Bad-Pack!'), undefined);
  });
});
