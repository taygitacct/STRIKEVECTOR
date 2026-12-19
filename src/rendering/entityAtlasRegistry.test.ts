import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  FLAGSHIP_ENTITY_ATLASES,
  getEntityAtlasSpec,
  matchFlagshipAtlasIdForBoss,
  summarizeFlagshipAtlases,
} from './entityAtlasManifest';

describe('Flagship Tier 3/4 Entity Atlas Registry (Section 3.5)', () => {
  test('registers all 15 flagship entries including every Section 3.5 showcase boss', () => {
    assert.equal(FLAGSHIP_ENTITY_ATLASES.length, 15);
    const required = [
      'ironmouse',
      'shoe0nhead',
      'artorias',
      'bowser',
      'cyberdemon',
      'sukuna',
      'trogdor',
      'adam_smasher',
      'malakor_soul_of_cinder',
      'master_hand',
      'chaos_zero',
    ];
    for (const id of required) {
      const spec = getEntityAtlasSpec(id);
      assert.ok(spec, `Missing flagship atlas spec for "${id}"`);
      assert.ok(spec.assetPath.startsWith('./assets/entities/'), `Expected relative assetPath on ${id}`);
      assert.ok(spec.frameSize >= 128 && spec.frameSize <= 512);
      assert.equal(spec.fallbackTier, 'vector25d');
    }

    const summary = summarizeFlagshipAtlases();
    assert.equal(summary.bosses, 12);
    assert.equal(summary.heroes, 1);
    assert.equal(summary.props, 2);
  });

  test('matches catalog boss IDs and names to flagship atlas slugs cleanly', () => {
    assert.equal(matchFlagshipAtlasIdForBoss('creator_shoe0nhead', 'Shoe0nHead'), 'shoe0nhead');
    assert.equal(matchFlagshipAtlasIdForBoss('ds_artorias', 'Knight Artorias'), 'artorias');
    assert.equal(matchFlagshipAtlasIdForBoss('ds_finale', 'Malakor, Soul of Cinder'), 'malakor_soul_of_cinder');
    assert.equal(matchFlagshipAtlasIdForBoss('nintendo_bowser', 'Bowser'), 'bowser');
    assert.equal(matchFlagshipAtlasIdForBoss('random_minion_99', 'Vector Grunt'), null);
  });
});
