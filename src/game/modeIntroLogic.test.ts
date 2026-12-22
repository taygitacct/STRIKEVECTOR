import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cycleModeIntroPreference,
  isModeIntroEligible,
  resolveModeIntroPlan,
  sanitizeModeIntroPreference,
} from './modeIntroLogic.ts';

describe('modeIntroLogic', () => {
  it('sanitizes and cycles Mode Intros preferences cleanly', () => {
    assert.equal(sanitizeModeIntroPreference('full'), 'full');
    assert.equal(sanitizeModeIntroPreference('quick'), 'quick');
    assert.equal(sanitizeModeIntroPreference('off'), 'off');
    assert.equal(sanitizeModeIntroPreference('bogus'), 'full');

    assert.equal(cycleModeIntroPreference('full'), 'quick');
    assert.equal(cycleModeIntroPreference('quick'), 'off');
    assert.equal(cycleModeIntroPreference('off'), 'full');
  });

  it('includes gaming modes and strictly excludes tools, companions, demo, retries, and deep links', () => {
    for (const allowed of [
      'survival',
      'story',
      'roguelike',
      'coop',
      'pvp',
      'online',
      'dark_souls',
      'south_park',
      'mega_sonic',
      'vampire_survivors',
      'vectormon',
      'vectormon_pvp',
      'vector_chess',
      'vector_brawl',
      'boss_play',
      'core_siege',
      'draft_arena',
      'rhythm',
      'latent_drift',
      'cyberpunk',
      'dragon_ball',
    ]) {
      assert.equal(isModeIntroEligible(allowed), true, `Expected ${allowed} to be eligible`);
    }

    for (const excluded of ['arena_forge', 'bongo_boss', 'training_lab', 'boss_gallery', 'nonexistent_mode']) {
      assert.equal(isModeIntroEligible(excluded), false, `Expected ${excluded} to be excluded`);
    }

    assert.equal(isModeIntroEligible('mega_sonic', { isDemoMode: true }), false);
    assert.equal(isModeIntroEligible('survival', { isRetry: true }), false);
    assert.equal(isModeIntroEligible('vectormon', { isDeepLink: true }), false);
  });

  it('resolves Mega & Sonic as the flagship HD 3D showcase with zero-spoiler boss masking', () => {
    const lockedPlan = resolveModeIntroPlan({
      modeId: 'mega_sonic',
      preference: 'full',
      defeatedBossIds: {},
    });
    assert.equal(lockedPlan.eligible, true);
    assert.equal(lockedPlan.shouldPlay, true);
    assert.equal(lockedPlan.kind, 'hd3d_mega_sonic');
    assert.equal(lockedPlan.durationSec, 5.8);
    assert.equal(lockedPlan.bosses.length, 3);
    assert.deepEqual(
      lockedPlan.bosses.map((b) => b.displayName),
      ['???', '???', '???'],
    );
    assert.deepEqual(
      lockedPlan.bosses.map((b) => b.isUnlocked),
      [false, false, false],
    );

    const partialPlan = resolveModeIntroPlan({
      modeId: 'mega_sonic',
      preference: 'quick',
      defeatedBossIds: { sg_boss_eggman: { kills: 2 }, sg_boss_chaos_zero: { kills: 1 } },
    });
    assert.equal(partialPlan.durationSec, 2.0);
    assert.equal(partialPlan.bosses[0]?.displayName, 'Dr. Ivo Eggman');
    assert.equal(partialPlan.bosses[0]?.isUnlocked, true);
    assert.equal(partialPlan.bosses[1]?.displayName, 'Chaos Zero');
    assert.equal(partialPlan.bosses[1]?.isUnlocked, true);
    assert.equal(partialPlan.bosses[2]?.displayName, '???');
    assert.equal(partialPlan.bosses[2]?.isUnlocked, false);
  });

  it('enforces Off tier, South Park matte paper override, and Reduced Motion flags', () => {
    const offPlan = resolveModeIntroPlan({
      modeId: 'mega_sonic',
      preference: 'off',
    });
    assert.equal(offPlan.eligible, true);
    assert.equal(offPlan.shouldPlay, false);
    assert.equal(offPlan.durationSec, 0);

    const southParkPlan = resolveModeIntroPlan({
      modeId: 'south_park',
      preference: 'full',
      isReducedFlashing: true,
    });
    assert.equal(southParkPlan.kind, 'placeholder_card');
    assert.equal(southParkPlan.mattePaper, true);
    assert.equal(southParkPlan.reducedMotion, true);
    assert.equal(southParkPlan.accentHex, '#cbd5e1');
    assert.equal(southParkPlan.audioProfile, 'south_park_paper');
    assert.ok(southParkPlan.durationSec >= 2.0 && southParkPlan.durationSec <= 8.0);

    const osReducedPlan = resolveModeIntroPlan({
      modeId: 'latent_drift',
      preference: 'full',
      prefersReducedMotion: true,
    });
    assert.equal(osReducedPlan.reducedMotion, true);
    assert.equal(osReducedPlan.mattePaper, false);
    assert.equal(osReducedPlan.audioProfile, 'latent_drift');
  });
});
