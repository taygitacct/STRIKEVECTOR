import assert from 'node:assert/strict';
import test from 'node:test';
import {
  VOICE_BLIP_SPECS,
  computeStemState,
  getStemMix,
  inferVoiceArchetypeFromSpeaker,
  lerpStemMix,
  resolveCrossfadeGains,
  sampleVoiceBlipNote,
} from './audioDynamic';

test('computeStemState maps game state, HP ratio, and boss enrage accurately', () => {
  assert.equal(computeStemState({ gameState: 'TITLE_MENU' }), 'calm');
  assert.equal(computeStemState({ gameState: 'PAUSED' }), 'calm');
  assert.equal(computeStemState({ gameState: 'LEVEL_UP_DRAFT' }), 'calm');
  assert.equal(computeStemState({ gameState: 'STAGE_CLEAR' }), 'victory');
  assert.equal(computeStemState({ gameState: 'GAME_OVER', isVictory: true }), 'victory');
  assert.equal(computeStemState({ gameState: 'GAME_OVER', isVictory: false }), 'calm');
  assert.equal(
    computeStemState({ gameState: 'PLAYING', enemiesRemaining: 0, hasPendingSpawns: false, playerHpRatio: 0.9 }),
    'calm',
  );
  assert.equal(
    computeStemState({ gameState: 'PLAYING', enemiesRemaining: 4, playerHpRatio: 0.85 }),
    'combat',
  );
  assert.equal(
    computeStemState({ gameState: 'PLAYING', enemiesRemaining: 3, playerHpRatio: 0.25 }),
    'tension',
  );
  assert.equal(
    computeStemState({ gameState: 'PLAYING', bossActive: true, bossEnraged: true, playerHpRatio: 0.9 }),
    'tension',
  );
});

test('stem mix table preserves combat baseline and differentiates calm/tension/victory', () => {
  const calm = getStemMix('calm');
  const combat = getStemMix('combat');
  const tension = getStemMix('tension');
  const victory = getStemMix('victory');

  assert.equal(combat.drumGain, 1);
  assert.equal(combat.leadGain, 1);
  assert.ok(calm.drumGain < combat.drumGain);
  assert.ok(calm.lowpassHz < combat.lowpassHz);
  assert.ok(tension.drumGain > combat.drumGain);
  assert.ok(tension.tensionPulseGain > 0);
  assert.equal(calm.tensionPulseGain, 0);
  assert.ok(victory.padGain > combat.padGain);

  const mid = lerpStemMix(calm, combat, 0.5);
  assert.ok(mid.drumGain > calm.drumGain && mid.drumGain < combat.drumGain);
});

test('resolveCrossfadeGains follows equal-power curve', () => {
  const start = resolveCrossfadeGains(0);
  const mid = resolveCrossfadeGains(0.5);
  const end = resolveCrossfadeGains(1);

  assert.ok(Math.abs(start.fadeOut - 1) < 1e-6);
  assert.ok(Math.abs(start.fadeIn - 0) < 1e-6);
  assert.ok(Math.abs(end.fadeOut - 0) < 1e-6);
  assert.ok(Math.abs(end.fadeIn - 1) < 1e-6);
  const power = mid.fadeOut * mid.fadeOut + mid.fadeIn * mid.fadeIn;
  assert.ok(Math.abs(power - 1) < 1e-6);
});

test('inferVoiceArchetypeFromSpeaker matches key NPCs, bosses, and category hints', () => {
  assert.equal(inferVoiceArchetypeFromSpeaker('BAG'), 'narrator');
  assert.equal(inferVoiceArchetypeFromSpeaker('MOM'), 'cheerful');
  assert.equal(inferVoiceArchetypeFromSpeaker('PROF. MON'), 'elder');
  assert.equal(inferVoiceArchetypeFromSpeaker('RIVAL KAI'), 'rival');
  assert.equal(inferVoiceArchetypeFromSpeaker('Ironmouse'), 'opera');
  assert.equal(inferVoiceArchetypeFromSpeaker('Eric Cartman'), 'goblin');
  assert.equal(inferVoiceArchetypeFromSpeaker('Adam Smasher'), 'cyber');
  assert.equal(inferVoiceArchetypeFromSpeaker('Bowser'), 'heavy');
  assert.equal(inferVoiceArchetypeFromSpeaker('Artorias'), 'abyssal');
  assert.equal(inferVoiceArchetypeFromSpeaker('Unknown Fighter', 'dark_souls'), 'abyssal');
  assert.equal(inferVoiceArchetypeFromSpeaker('Unknown Kid', 'south_park'), 'goblin');
});

test('sampleVoiceBlipNote skips punctuation and emits bounded frequencies', () => {
  const spec = VOICE_BLIP_SPECS.hero;
  const space = sampleVoiceBlipNote(spec, ' ', 0);
  const punct = sampleVoiceBlipNote(spec, '!', 1);
  assert.equal(space.skip, true);
  assert.equal(punct.skip, true);

  const a = sampleVoiceBlipNote(spec, 'A', 2);
  const z = sampleVoiceBlipNote(spec, 'z', 3);
  assert.equal(a.skip, false);
  assert.equal(z.skip, false);
  assert.ok(a.freq >= 70 && a.freq <= 2400);
  assert.ok(z.endFreq >= 60 && z.endFreq <= 2600);
  assert.ok(a.gain > 0);
});
