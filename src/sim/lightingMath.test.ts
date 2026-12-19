import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CANONICAL_TOD_MIN_SPRITE_AMBIENT } from './contracts.ts';
import {
  classifyTimeOfDayBand,
  computeDynamicBloomAttenuation,
  getHd2dPostFxTierBudget,
  hexToLinearRgb,
  inferBiomeIdFromMapPalette,
  lerpHexLinear,
  linearRgbToHex,
  resolveLightingForClock,
  shouldUpdateShadowDirection,
  type LightingPresetLibrary,
} from './lightingMath.ts';

const LIBRARY: LightingPresetLibrary = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/data/lighting-presets.json'), 'utf8'),
);

describe('Phase 2 Lighting Math (headless pure TS)', () => {
  it('contains zero Three.js, PixiJS, React, or DOM imports', () => {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/sim/lightingMath.ts'), 'utf8');
    assert.equal(/from ['"](three|pixi\.js|react)/.test(src), false);
    assert.equal(/\b(window|document|localStorage)\b/.test(src), false);
  });

  it('round-trips sRGB hex colors through linear RGB accurately', () => {
    for (const hex of ['#000000', '#ffffff', '#ff9452', '#89a8e8', '#1a243b', '#38bdf8']) {
      const roundTripped = linearRgbToHex(hexToLinearRgb(hex));
      assert.equal(roundTripped, hex);
    }
  });

  it('interpolates colors in linear RGB brighter than naive sRGB midpoint', () => {
    // Blending pure red & pure green at t=0.5 in linear RGB yields ~#bcbb00, not muddy #808000
    const mid = lerpHexLinear('#ff0000', '#00ff00', 0.5);
    const r = Number.parseInt(mid.slice(1, 3), 16);
    const g = Number.parseInt(mid.slice(3, 5), 16);
    assert.ok(r > 170 && g > 170, `Expected bright linear blend, got ${mid}`);
  });

  it('enforces readabilityFloor (>= 0.40) and HDR bloom threshold (>= 1.0) across all 24 hours & overrides', () => {
    const biomes = Object.keys(LIBRARY.biomes);
    for (const biome of biomes) {
      for (const storm of [null, 'storm_default']) {
        for (let h = 0; h < 24; h += 1.5) {
          const resolved = resolveLightingForClock(h, LIBRARY, biome, storm);
          assert.ok(
            resolved.preset.readabilityFloor.minSpriteAmbient >= CANONICAL_TOD_MIN_SPRITE_AMBIENT,
            `Ambient floor dipped at h=${h}, biome=${biome}, storm=${storm}`,
          );
          assert.ok(
            resolved.preset.bloom.luminanceThreshold >= 1.0,
            `Bloom threshold dropped below 1.0 at h=${h}`,
          );
        }
      }
    }
  });

  it('wraps midnight interpolation smoothly without jumps', () => {
    const late = resolveLightingForClock(23.9, LIBRARY, 'default', null);
    const early = resolveLightingForClock(0.1, LIBRARY, 'default', null);
    assert.equal(late.band, 'night');
    assert.equal(early.band, 'night');
    assert.ok(Math.abs(late.preset.sun.intensity - early.preset.sun.intensity) < 0.05);
  });

  it('applies storm override (reduced sun, higher fog & wind sway)', () => {
    const clear = resolveLightingForClock(13.5, LIBRARY, 'woodland', null);
    const storm = resolveLightingForClock(13.5, LIBRARY, 'woodland', 'storm_default');
    assert.ok(storm.preset.sun.intensity < clear.preset.sun.intensity * 0.7);
    assert.ok(storm.preset.fog.density > clear.preset.fog.density * 1.3);
    assert.ok(storm.windSwayMultiplier > 2.5);
  });

  it('gates shadow angle updates using the 0.5 degree delta threshold', () => {
    assert.equal(shouldUpdateShadowDirection(34, 225, 34.2, 225.3), false);
    assert.equal(shouldUpdateShadowDirection(34, 225, 34.6, 225), true);
    assert.equal(shouldUpdateShadowDirection(34, 359.8, 34, 0.2), false);
    assert.equal(shouldUpdateShadowDirection(34, 359.5, 34, 0.3), true);
  });

  it('classifies canonical TOD bands and infers biomes', () => {
    assert.equal(classifyTimeOfDayBand(7), 'morning');
    assert.equal(classifyTimeOfDayBand(12), 'day');
    assert.equal(classifyTimeOfDayBand(18), 'dusk');
    assert.equal(classifyTimeOfDayBand(22), 'night');
    assert.equal(classifyTimeOfDayBand(2), 'night');
    assert.equal(inferBiomeIdFromMapPalette('town_5', 'Frostveil', 'town'), 'snow');
    assert.equal(inferBiomeIdFromMapPalette('town_2', 'Neon Harbor', 'town'), 'coastal');
    assert.equal(inferBiomeIdFromMapPalette('gym_1', 'Gym', 'gym'), 'dungeon');
  });

  it('maps post-FX tiers and reduced-flashing bloom clamps correctly', () => {
    const cine = getHd2dPostFxTierBudget('cinematic', false, false);
    const cineCalm = getHd2dPostFxTierBudget('cinematic', false, true);
    const perf = getHd2dPostFxTierBudget('performance', false, false);
    const soft = getHd2dPostFxTierBudget('cinematic', true, false);
    assert.equal(cine.shadowMapSize, 2048);
    assert.ok(cineCalm.bloomStrengthMultiplier < cine.bloomStrengthMultiplier);
    assert.equal(perf.useComposer, false);
    assert.equal(soft.useComposer, false);
    assert.equal(computeDynamicBloomAttenuation(20), 1.0);
    assert.ok(computeDynamicBloomAttenuation(100) < 0.7);
  });
});
