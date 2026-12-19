import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  createMulberry32,
  createSfc32,
  createSimRngStreams,
  FixedTimestepAccumulator,
  hashSimSeed,
  lerpPrevCurr,
  snapshotPrevPositions,
} from './simClock.ts';
import { createEntitySoA } from './contracts.ts';
import { createSeededRng, hashSeedCode } from '../game/seededChallenges.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;

test('simClock.ts remains strictly pure headless TypeScript', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, 'simClock.ts'), 'utf8');
  assert.equal(FORBIDDEN_IMPORTS.test(src), false);
});

test('FixedTimestepAccumulator steps deterministically at 1/60s and clamps dt spikes', () => {
  const clock = new FixedTimestepAccumulator();
  const r1 = clock.advance(1 / 120);
  assert.equal(r1.steps, 0);
  assert.ok(Math.abs(r1.alpha - 0.5) < 1e-6);

  const r2 = clock.advance(1 / 120);
  assert.equal(r2.steps, 1);
  assert.ok(r2.alpha < 1e-5);

  // Large frame spike clamped to 0.1s and max 5 steps per frame.
  const spike = clock.advance(5.0);
  assert.equal(spike.clampedDt, 0.1);
  assert.equal(spike.steps, 5);
  assert.ok(spike.droppedTime >= 0);

  // Negative/NaN dt treated safely as 0.
  assert.equal(clock.step(-0.5), 0);
  assert.equal(clock.step(Number.NaN), 0);

  // Reset clears accumulator.
  clock.reset(true);
  assert.equal(clock.pendingTime, 0);
  assert.equal(clock.stepsExecuted, 0);
});

test('simClock hash & Mulberry32 match seededChallenges.ts byte-for-byte', () => {
  const seedA = hashSimSeed('STRIKEVECTOR-TEST');
  const seedB = hashSeedCode('STRIKEVECTOR-TEST');
  assert.equal(seedA, seedB);

  const rngA = createMulberry32(seedA);
  const rngB = createSeededRng(seedB);
  for (let i = 0; i < 64; i += 1) {
    assert.equal(rngA(), rngB());
  }
});

test('simRng and fxRng streams are deterministic and isolated', () => {
  const a = createSimRngStreams('daily-01');
  const b = createSimRngStreams('daily-01');

  // Consume fxRng heavily on `a` only; `simRng` must stay identical.
  for (let i = 0; i < 100; i += 1) {
    const v = a.fxRng();
    assert.ok(v >= 0 && v < 1);
  }
  for (let i = 0; i < 32; i += 1) {
    assert.equal(a.simRng(), b.simRng());
  }

  const sfcA = createSfc32(42);
  const sfcB = createSfc32(42);
  for (let i = 0; i < 32; i += 1) {
    assert.equal(sfcA(), sfcB());
  }
});

test('lerpPrevCurr and snapshotPrevPositions interpolate cleanly', () => {
  const soa = createEntitySoA(4);
  soa.alive[0] = 1;
  soa.posX[0] = 10;
  soa.posZ[0] = -4;
  snapshotPrevPositions(soa);
  assert.equal(soa.prevX[0], 10);
  assert.equal(soa.prevZ[0], -4);

  soa.posX[0] = 14;
  assert.equal(lerpPrevCurr(soa.prevX[0]!, soa.posX[0]!, 0.25), 11);
});
