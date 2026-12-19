import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import type { CrossModeProfile } from './crossModeProfile';
import { buildSummaryCardModel } from './summaryCard';

describe('Shareable PNG Summary Card Model', () => {
  test('builds accurate 6-stat card model with unlocked perks and champion accent', () => {
    const mockProfile: CrossModeProfile = {
      xp: 4800,
      level: 12,
      xpIntoLevel: 300,
      xpForNextLevel: 600,
      rankTitle: 'Vector Legend',
      unlockedBossCount: 42,
      totalBossCount: 324,
      unlockedTrophies: 7,
      totalTrophies: 14,
      rhythmTracksCleared: 9,
      rhythmBestScore: 184500,
      vectormon: {
        caughtDex: 28,
        badges: 6,
        battlesWon: 14,
        partyCount: 6,
        hasChampion: true,
      },
      perks: {
        shinyCharm: true,
        goldenAura: true,
        jukeboxMaster: false,
        creatorLegend: false,
        speedrunnerTrail: true,
        championBanner: true,
      },
      trophies: [],
    };

    const model = buildSummaryCardModel(mockProfile, 1250, 44);
    assert.equal(model.levelLabel, 'LV.12');
    assert.equal(model.stats.length, 6);
    assert.equal(model.accentHex, '#fbbf24');
    assert.ok(model.activePerks.includes('Shiny Charm 3×'));
    assert.ok(model.activePerks.includes('Champion Banner'));
    assert.equal(model.stats[4].value, '1,250');
    assert.equal(model.stats[5].value, '44×');
  });
});
