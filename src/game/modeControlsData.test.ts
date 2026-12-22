import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MODE_CONTROLS_GUIDES, getModeControlsGuide } from './modeControlsData';
import type { ModeSpeedId } from './modeShellChrome';

const ALL_MODE_IDS: readonly ModeSpeedId[] = [
  'vampire_survivors',
  'mega_sonic',
  'vectormon',
  'vectormon_pvp',
  'vector_chess',
  'boss_play',
  'vector_brawl',
  'core_siege',
  'draft_arena',
  'rhythm_boss',
  'training_lab',
  'latent_drift',
  'gundam_command',
  'ova_showcase',
];

describe('modeControlsData', () => {
  it('defines a concise goal and keyboard bindings for every standalone mode shell', () => {
    for (const id of ALL_MODE_IDS) {
      const guide = getModeControlsGuide(id);
      assert.equal(guide.id, id);
      assert.ok(guide.title.trim().length > 0, `${id} missing title`);
      assert.ok(guide.goal.trim().length > 10, `${id} goal too short`);
      assert.ok(guide.keyboard.length >= 2, `${id} needs at least 2 control rows`);
      for (const row of guide.keyboard) {
        assert.ok(row.action.trim().length > 0, `${id} has blank action`);
        assert.ok(row.binding.trim().length > 0, `${id} has blank binding`);
      }
    }
    assert.equal(Object.keys(MODE_CONTROLS_GUIDES).length, ALL_MODE_IDS.length);
  });
});
