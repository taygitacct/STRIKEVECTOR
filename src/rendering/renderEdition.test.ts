import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  mapGraphicsQualityToPostFxTier,
  resolveEffectiveRenderEdition,
  toggleRenderEdition,
} from './renderEdition.ts';

describe('Global Render Edition (Classic vs. HD-2D)', () => {
  it('toggles cleanly between classic and hd2d', () => {
    assert.equal(toggleRenderEdition('classic'), 'hd2d');
    assert.equal(toggleRenderEdition('hd2d'), 'classic');
  });

  it('locks South Park mode strictly to classic matte paper regardless of preference', () => {
    assert.equal(resolveEffectiveRenderEdition('hd2d', 'south_park'), 'classic');
    assert.equal(resolveEffectiveRenderEdition('classic', 'south_park'), 'classic');
    assert.equal(resolveEffectiveRenderEdition('hd2d', 'vectormon'), 'hd2d');
    assert.equal(resolveEffectiveRenderEdition('hd2d', 'story'), 'hd2d');
  });

  it('maps GraphicsQualityId presets onto HD-2D Post-FX tiers', () => {
    assert.equal(mapGraphicsQualityToPostFxTier('classic'), 'performance');
    assert.equal(mapGraphicsQualityToPostFxTier('high'), 'balanced');
    assert.equal(mapGraphicsQualityToPostFxTier('ultra'), 'cinematic');
  });
});
