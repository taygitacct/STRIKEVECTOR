import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AUDIO_MASTER_GAIN_SCALE,
  BGM_SPLASH_MENU_GAIN,
  VOICE_BLIP_SPECS,
  clampVolume01,
  computeStemState,
  getStemMix,
  inferVoiceArchetypeFromSpeaker,
  lerpStemMix,
  resolveBgmElementVolume,
  resolveBgmStemGain,
  resolveCrossfadeGains,
  resolveEffectiveStemState,
  resolveScaledSfxGain,
  resolveSoftClipSample,
  sampleVoiceBlipNote,
  shouldTriggerBgmFadeIn,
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

test('clampVolume01 safely bounds out-of-range and non-finite inputs', () => {
  assert.equal(clampVolume01(0.42), 0.42);
  assert.equal(clampVolume01(0), 0);
  assert.equal(clampVolume01(1), 1);
  assert.equal(clampVolume01(-0.5), 0);
  assert.equal(clampVolume01(2.3), 1);
  assert.equal(clampVolume01(Number.NaN, 0.7), 0.7);
  assert.equal(clampVolume01(Number.POSITIVE_INFINITY, 0.6), 0.6);
  assert.equal(clampVolume01(undefined, 0.8), 0.8);
});

test('resolveScaledSfxGain combines global master, SFX, local gain, ducking, and mute', () => {
  assert.equal(
    resolveScaledSfxGain({ masterVolume: 1, sfxVolume: 1, localVolume: 1, muted: true }),
    0,
  );
  assert.ok(
    Math.abs(
      resolveScaledSfxGain({ masterVolume: 0.5, sfxVolume: 0.8, localVolume: 0.5 }) - 0.2,
    ) < 1e-6,
  );
  assert.ok(
    Math.abs(
      resolveScaledSfxGain({ masterVolume: 0.8, sfxVolume: 0.5, localVolume: 1, duck: 0.5 }) - 0.2,
    ) < 1e-6,
  );
  assert.equal(
    resolveScaledSfxGain({ masterVolume: 5, sfxVolume: 5, localVolume: 5, duck: 5 }),
    1.2,
  );
  assert.ok(
    Math.abs(
      resolveScaledSfxGain({
        masterVolume: Number.NaN,
        sfxVolume: Number.NaN,
        localVolume: 0.5,
      }) - 0.5,
    ) < 1e-6,
  );
});

test('stem transition lifecycle and equal-power crossfade stay continuous across modes', () => {
  const states = [
    computeStemState({ gameState: 'TITLE_MENU' }),
    computeStemState({ gameState: 'PLAYING', enemiesRemaining: 6, playerHpRatio: 0.95 }),
    computeStemState({ gameState: 'PLAYING', bossActive: true, bossEnraged: true, playerHpRatio: 0.4 }),
    computeStemState({ gameState: 'STAGE_CLEAR' }),
    computeStemState({ gameState: 'TITLE_MENU' }),
  ];
  assert.deepEqual(states, ['calm', 'combat', 'tension', 'victory', 'calm']);

  for (let i = 0; i <= 20; i += 1) {
    const p = i / 20;
    const { fadeOut, fadeIn } = resolveCrossfadeGains(p);
    assert.ok(fadeOut >= 0 && fadeOut <= 1);
    assert.ok(fadeIn >= 0 && fadeIn <= 1);
    assert.ok(Math.abs(fadeOut * fadeOut + fadeIn * fadeIn - 1) < 1e-6);
  }
});

test('splash-to-menu normalization keeps gain, filter state, and HTML5 fallback seamless', () => {
  // TITLE_MENU / Splash normalized calm matches combat baseline (0 dB shift)
  assert.equal(resolveEffectiveStemState('calm', true), 'combat');
  assert.equal(resolveBgmStemGain('calm', true), BGM_SPLASH_MENU_GAIN);
  assert.equal(resolveBgmStemGain('combat', false), BGM_SPLASH_MENU_GAIN);
  assert.equal(getStemMix(resolveEffectiveStemState('calm', true)).lowpassHz, getStemMix('combat').lowpassHz);

  // Outside TITLE_MENU, calm/tension/victory stem levels remain differentiated
  assert.equal(resolveEffectiveStemState('calm', false), 'calm');
  assert.equal(resolveBgmStemGain('calm', false), 0.4);
  assert.equal(resolveBgmStemGain('tension', false), 0.64);
  assert.equal(resolveBgmStemGain('victory', false), 0.5);

  // HTML5 pre-attach volume matches Web Audio effective gain identically
  const master = 0.85;
  const music = 0.8;
  const html5Vol = resolveBgmElementVolume({
    stemGain: resolveBgmStemGain('calm', true),
    masterVolume: master,
    musicVolume: music,
    hasMediaSource: false,
  });
  const webAudioEffective =
    BGM_SPLASH_MENU_GAIN * (master * AUDIO_MASTER_GAIN_SCALE) * music;
  assert.ok(Math.abs(html5Vol - webAudioEffective) < 1e-9);

  // Once MediaElementAudioSourceNode is attached, element volume locks to 1
  assert.equal(
    resolveBgmElementVolume({
      stemGain: BGM_SPLASH_MENU_GAIN,
      masterVolume: master,
      musicVolume: music,
      hasMediaSource: true,
    }),
    1,
  );
});

test('unity-gain soft-clipper prevents small-signal loudness jumps when attaching Web Audio', () => {
  // Small signals pass through at ~1.0x (0 dB), avoiding the old +3.16 dB tanh/tanh(drive) boost
  const tiny = resolveSoftClipSample(0.05, 1.2);
  assert.ok(Math.abs(tiny / 0.05 - 1) < 0.01);
  const nominal = resolveSoftClipSample(0.17, 1.2);
  assert.ok(Math.abs(nominal / 0.17 - 1) < 0.02);

  // Peaks are still smoothly compressed and strictly bounded below 1
  const hot = resolveSoftClipSample(1, 1.2);
  assert.ok(hot > nominal && hot < 1);
  assert.equal(resolveSoftClipSample(-0.5, 1.2), -resolveSoftClipSample(0.5, 1.2));
  assert.equal(resolveSoftClipSample(0, 1.2), 0);
});

test('shouldTriggerBgmFadeIn never dips already-playing BGM or suspended media-source audio', () => {
  // Already playing stably on clicks/keypresses -> never fade or dip
  assert.equal(
    shouldTriggerBgmFadeIn({
      bgmPaused: false,
      bgmEnded: false,
      currentTime: 4.2,
      isFadingOut: false,
      hasMediaSource: false,
      ctxState: null,
    }),
    false,
  );
  assert.equal(
    shouldTriggerBgmFadeIn({
      bgmPaused: false,
      bgmEnded: false,
      currentTime: 4.2,
      isFadingOut: false,
      hasMediaSource: true,
      ctxState: 'running',
    }),
    false,
  );

  // MediaElementAudioSourceNode attached while AudioContext is still resuming -> never drop to 0.01
  assert.equal(
    shouldTriggerBgmFadeIn({
      bgmPaused: true,
      bgmEnded: false,
      currentTime: 0,
      isFadingOut: false,
      hasMediaSource: true,
      ctxState: 'suspended',
    }),
    false,
  );

  // Resuming from paused/ended or cancelling an active fade-out -> allow smooth fade-in
  assert.equal(
    shouldTriggerBgmFadeIn({
      bgmPaused: true,
      bgmEnded: false,
      currentTime: 12.5,
      isFadingOut: false,
      hasMediaSource: true,
      ctxState: 'running',
    }),
    true,
  );
  assert.equal(
    shouldTriggerBgmFadeIn({
      bgmPaused: false,
      bgmEnded: false,
      currentTime: 3.1,
      isFadingOut: true,
      hasMediaSource: true,
      ctxState: 'running',
    }),
    true,
  );
});
