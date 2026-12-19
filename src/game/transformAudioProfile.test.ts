import assert from 'node:assert/strict';
import test from 'node:test';
import { getTransformAudioProfile } from './transformAudioProfile.ts';

test('getTransformAudioProfile clamps tier bounds and assigns iconic anime families', () => {
  assert.equal(getTransformAudioProfile(0).tier, 1);
  assert.equal(getTransformAudioProfile(99).tier, 10);

  assert.equal(getTransformAudioProfile(2).family, 'latent');
  assert.equal(getTransformAudioProfile(3).family, 'kaioken');
  assert.equal(getTransformAudioProfile(4).family, 'super_saiyan');
  assert.equal(getTransformAudioProfile(5).family, 'super_saiyan');
  assert.equal(getTransformAudioProfile(6).family, 'super_saiyan');
  assert.equal(getTransformAudioProfile(7).family, 'god');
  assert.equal(getTransformAudioProfile(8).family, 'god');
  assert.equal(getTransformAudioProfile(9).family, 'ultra_instinct');
  assert.equal(getTransformAudioProfile(10).family, 'omni');
});

test('SSJ tiers escalate lightning crackles, duration, and intensity cleanly', () => {
  const ssj1 = getTransformAudioProfile(4);
  const ssj2 = getTransformAudioProfile(5);
  const ssj3 = getTransformAudioProfile(6);

  assert.ok(ssj2.lightningBursts > ssj1.lightningBursts);
  assert.ok(ssj3.lightningBursts > ssj2.lightningBursts);
  assert.ok(ssj3.totalDurationSec > ssj2.totalDurationSec);
  assert.ok(ssj2.totalDurationSec > ssj1.totalDurationSec);
  assert.ok(ssj3.intensity > ssj1.intensity);
});

test('Kaioken carries jet-scream whistle and Ultra Instinct carries glassy bell overtones', () => {
  const kaioken = getTransformAudioProfile(3);
  assert.ok(kaioken.screamHz !== null && kaioken.screamHz[1] > kaioken.screamHz[0]);

  const ui = getTransformAudioProfile(9);
  assert.ok(ui.bellHz.length >= 4);
  assert.ok(ui.bellHz[0] >= 1000);
});

test('all 10 profiles stay within safe finite timing and frequency ranges', () => {
  for (let tier = 1; tier <= 10; tier += 1) {
    const p = getTransformAudioProfile(tier);
    assert.ok(p.ignitionSec > 0.1 && p.ignitionSec < p.totalDurationSec);
    assert.ok(p.totalDurationSec <= 3.0);
    assert.ok(p.subStartHz > p.subEndHz && p.subEndHz >= 20);
    assert.ok(p.auraFlutterHz >= 10 && p.auraFlutterHz <= 40);
    assert.ok(p.intensity >= 0.5 && p.intensity <= 1.3);
    assert.ok(p.chordHz.length >= 3);
  }
});
