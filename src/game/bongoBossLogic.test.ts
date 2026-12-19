import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BONGO_DESKS,
  BONGO_HATS,
  BONGO_PROPS,
  BONGO_EFFECTS,
  DEFAULT_BONGO_SETTINGS,
  DEFAULT_BONGO_STATS,
  buildBongoBossRoster,
  countUnlockedBongoCosmetics,
  getNewlyUnlockedCosmetics,
  getNextClickMilestone,
  isBongoCosmeticUnlocked,
  pickRandomBongoAction,
  sanitizeBongoSave,
  shouldTriggerBongoShout,
} from './bongoBossLogic';
import type { BossCompendiumState } from './bossCatalog';

test('Bongo Boss cosmetics unlock accurately from clicks, CPS, combo, and bosses', () => {
  const starterStats = { ...DEFAULT_BONGO_STATS, milestonesReached: [] };
  const starterCounts = countUnlockedBongoCosmetics(starterStats, 0);
  assert.ok(starterCounts.unlocked >= 4, 'Starter cosmetics should include at least 1 per category');
  assert.equal(starterCounts.total, BONGO_DESKS.length + BONGO_PROPS.length + BONGO_HATS.length + BONGO_EFFECTS.length);

  const woodDesk = BONGO_DESKS.find((d) => d.id === 'classic_wood')!;
  assert.equal(isBongoCosmeticUnlocked(woodDesk, starterStats, 0), false);
  assert.equal(
    isBongoCosmeticUnlocked(woodDesk, { ...starterStats, totalClicks: 25 }, 0),
    true,
  );

  const newly = getNewlyUnlockedCosmetics(
    starterStats,
    { ...starterStats, totalClicks: 50, bestCps: 6 },
    0,
  );
  const newlyIds = new Set(newly.map((n) => n.id));
  assert.ok(newlyIds.has('classic_wood'));
  assert.ok(newlyIds.has('rgb_keyboard'));
  assert.ok(newlyIds.has('party_hat'));
  assert.ok(newlyIds.has('neon_grid'));

  const crystalOrb = BONGO_PROPS.find((p) => p.id === 'crystal_orb')!;
  assert.equal(isBongoCosmeticUnlocked(crystalOrb, starterStats, 4), false);
  assert.equal(isBongoCosmeticUnlocked(crystalOrb, starterStats, 5), true);
});

test('sanitizeBongoSave clamps out-of-range settings and recovers from malformed input', () => {
  const clean = sanitizeBongoSave(null);
  assert.deepEqual(clean.settings, DEFAULT_BONGO_SETTINGS);
  assert.equal(clean.stats.totalClicks, 0);

  const clamped = sanitizeBongoSave({
    settings: {
      deskId: 'invalid_desk',
      opacity: 0.02,
      scale: 99,
      volume: -5,
      soundPack: 'nope',
      shoutFrequency: 'always',
    },
    stats: {
      totalClicks: 42.9,
      bestCps: 8.34,
      bestCombo: -3,
      milestonesReached: [50, 10, 50, -2, 'bad'],
    },
  });
  assert.equal(clamped.settings.deskId, 'arcade_glass');
  assert.equal(clamped.settings.opacity, 0.3);
  assert.equal(clamped.settings.scale, 1.6);
  assert.equal(clamped.settings.volume, 0);
  assert.equal(clamped.settings.soundPack, 'bongo');
  assert.equal(clamped.settings.shoutFrequency, 'always');
  assert.equal(clamped.stats.totalClicks, 42);
  assert.equal(clamped.stats.bestCps, 8.3);
  assert.equal(clamped.stats.bestCombo, 0);
  assert.deepEqual(clamped.stats.milestonesReached, [10, 50]);
});

test('zero-spoiler buildBongoBossRoster masks undefeated bosses as ???', () => {
  const emptyComp: BossCompendiumState = {
    defeated: {},
    selectedAvatarBossId: null,
    menuEasterEggs: [],
  };
  const roster = buildBongoBossRoster(emptyComp);
  assert.equal(roster[0]?.id, 'vector_overlord_proto');
  assert.equal(roster[0]?.unlocked, true);
  assert.ok(roster.slice(1).every((r) => !r.unlocked && r.name === '???'));

  const oneUnlock: BossCompendiumState = {
    defeated: {
      ironmouse: {
        kills: 2,
        modes: { story: 2 },
        firstDefeatedAt: '2026-12-19T00:00:00.000Z',
        lastDefeatedAt: '2026-12-19T01:00:00.000Z',
      },
    },
    selectedAvatarBossId: null,
    menuEasterEggs: [],
  };
  const unlockedRoster = buildBongoBossRoster(oneUnlock);
  assert.equal(unlockedRoster[1]?.id, 'ironmouse');
  assert.equal(unlockedRoster[1]?.unlocked, true);
  assert.notEqual(unlockedRoster[1]?.name, '???');
});

test('click helpers pick non-repeating actions, milestones, and shout triggers cleanly', () => {
  assert.equal(getNextClickMilestone(0), 10);
  assert.equal(getNextClickMilestone(25), 50);
  assert.equal(getNextClickMilestone(10000), 15000);
  assert.equal(getNextClickMilestone(50000), 75000);
  assert.equal(getNextClickMilestone(1000000), 1250000);

  const nextAct = pickRandomBongoAction('light1', () => 0);
  assert.notEqual(nextAct, 'light1');

  assert.equal(shouldTriggerBongoShout('off', true, () => 0), false);
  assert.equal(shouldTriggerBongoShout('always', false, () => 0.99), true);
  assert.equal(shouldTriggerBongoShout('sometimes', true, () => 0.99), true);
  assert.equal(shouldTriggerBongoShout('often', false, () => 0.1), true);
  assert.equal(shouldTriggerBongoShout('often', false, () => 0.9), false);
});

test('every cosmetic category has at least 50 unique items with high-click milestone coverage', () => {
  for (const [label, list] of [
    ['desk', BONGO_DESKS],
    ['prop', BONGO_PROPS],
    ['hat', BONGO_HATS],
    ['effect', BONGO_EFFECTS],
  ] as const) {
    assert.ok(list.length >= 50, `Expected >= 50 ${label} cosmetics, got ${list.length}`);
    const ids = new Set(list.map((x) => x.id));
    assert.equal(ids.size, list.length, `Duplicate IDs detected in ${label} cosmetics`);
    assert.ok(
      list.some((x) => x.unlock.kind === 'total_clicks' && x.unlock.threshold >= 500000),
      `Expected ${label} cosmetics to include 500k+ click milestone rewards`,
    );
    assert.ok(
      list.some((x) => x.unlock.kind === 'total_clicks' && x.unlock.threshold >= 1000000),
      `Expected ${label} cosmetics to include 1M click milestone reward`,
    );
  }
});
