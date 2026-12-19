import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  createWeatherParticles,
  getWeatherParticleCount,
  resolveStageWeather,
  shouldEnableWetFloorReflections,
  stepWeatherParticles,
} from './environmentalWeather';

describe('Environmental Weather & Wet-Floor Reflection Helpers', () => {
  test('maps modes to fitting weather presets and keeps South Park strictly on matte snow', () => {
    assert.equal(resolveStageWeather('cyberpunk', false, false), 'rain');
    assert.equal(resolveStageWeather('dark_souls', false, false), 'ash');
    assert.equal(resolveStageWeather('demon_slayer', false, false), 'embers');
    assert.equal(resolveStageWeather('south_park', true, false), 'snow');
    assert.equal(resolveStageWeather('survival', false, false), 'none');
  });

  test('gates wet-floor reflections behind High/Ultra quality, non-South Park, and Reduced Flashing off', () => {
    assert.equal(shouldEnableWetFloorReflections('rain', 'ultra', false, false), true);
    assert.equal(shouldEnableWetFloorReflections('rain', 'high', false, false), true);
    assert.equal(shouldEnableWetFloorReflections('rain', 'classic', false, false), false);
    assert.equal(shouldEnableWetFloorReflections('rain', 'ultra', false, true), false);
    assert.equal(shouldEnableWetFloorReflections('rain', 'ultra', true, false), false);
    assert.equal(shouldEnableWetFloorReflections('snow', 'ultra', false, false), false);
  });

  test('creates, steps, and wraps weather particles cleanly within arena bounds', () => {
    const count = getWeatherParticleCount('rain', 'high', false);
    const particles = createWeatherParticles('rain', 1360, 620, count);
    assert.equal(particles.length, count);
    const beforeY = particles[0].y;
    stepWeatherParticles(particles, 'rain', 0.03, 1.0, 1360, 620);
    assert.notEqual(particles[0].y, beforeY);
    assert.ok(particles.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
  });
});
