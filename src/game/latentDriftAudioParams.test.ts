import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBossFeintChord,
  buildBranchOverrideIntervals,
  buildPerplexityCritVoicing,
  computeCathedralDroneTargets,
} from './latentDriftAudioParams.ts';

test('paused drone targets silence gain and fifth pad', () => {
  const res = computeCathedralDroneTargets({
    wCrystal: 1,
    wGravity: 0,
    wMirror: 0,
    wVoid: 0,
    originAperture: 1,
    modeCollapse: false,
    movement: 3,
    paused: true,
  });
  assert.equal(res.gain, 0);
  assert.equal(res.fifthGain, 0);
  assert.equal(res.padDetuneCents, 0);
  assert.equal(res.subDetuneCents, 0);
});

test('per-quadrant cutoff timbre follows Crystal > Mirror > Void > Gravity', () => {
  const base = { originAperture: 0, modeCollapse: false, movement: 1 as const, paused: false };
  const crystal = computeCathedralDroneTargets({ ...base, wCrystal: 1, wGravity: 0, wMirror: 0, wVoid: 0 });
  const mirror = computeCathedralDroneTargets({ ...base, wCrystal: 0, wGravity: 0, wMirror: 1, wVoid: 0 });
  const voidQ = computeCathedralDroneTargets({ ...base, wCrystal: 0, wGravity: 0, wMirror: 0, wVoid: 1 });
  const gravity = computeCathedralDroneTargets({ ...base, wCrystal: 0, wGravity: 1, wMirror: 0, wVoid: 0 });

  assert.ok(crystal.cutoffHz > mirror.cutoffHz, `expected crystal (${crystal.cutoffHz}) > mirror (${mirror.cutoffHz})`);
  assert.ok(mirror.cutoffHz > voidQ.cutoffHz, `expected mirror (${mirror.cutoffHz}) > void (${voidQ.cutoffHz})`);
  assert.ok(voidQ.cutoffHz > gravity.cutoffHz, `expected void (${voidQ.cutoffHz}) > gravity (${gravity.cutoffHz})`);
  assert.ok(mirror.padDetuneCents > crystal.padDetuneCents, 'mirror should add the widest chorus detune');
});

test('Origin Aperture widens cutoff and lifts fifth pad shimmer', () => {
  const edge = computeCathedralDroneTargets({
    wCrystal: 0.25,
    wGravity: 0.25,
    wMirror: 0.25,
    wVoid: 0.25,
    originAperture: 0,
    modeCollapse: false,
    movement: 2,
    paused: false,
  });
  const center = computeCathedralDroneTargets({
    wCrystal: 0.25,
    wGravity: 0.25,
    wMirror: 0.25,
    wVoid: 0.25,
    originAperture: 1,
    modeCollapse: false,
    movement: 2,
    paused: false,
  });

  assert.ok(center.cutoffHz > edge.cutoffHz);
  assert.ok(center.fifthGain > edge.fifthGain);
  assert.ok(center.gain > edge.gain);
});

test('Movement I → IV gently lifts drone gain and cutoff within safe ceiling', () => {
  const m1 = computeCathedralDroneTargets({
    wCrystal: 0.5,
    wGravity: 0.5,
    wMirror: 0,
    wVoid: 0,
    originAperture: 0.4,
    modeCollapse: false,
    movement: 1,
    paused: false,
  });
  const m4 = computeCathedralDroneTargets({
    wCrystal: 0.5,
    wGravity: 0.5,
    wMirror: 0,
    wVoid: 0,
    originAperture: 0.4,
    modeCollapse: false,
    movement: 4,
    paused: false,
  });

  assert.ok(m4.gain > m1.gain);
  assert.ok(m4.cutoffHz > m1.cutoffHz);
  assert.ok(m4.gain <= 0.052, 'drone must stay respectful beneath OST');
});

test('Mode Collapse clamps cutoff <= 260 Hz and detunes downward', () => {
  const res = computeCathedralDroneTargets({
    wCrystal: 1,
    wGravity: 0,
    wMirror: 0,
    wVoid: 0,
    originAperture: 1,
    modeCollapse: true,
    movement: 4,
    paused: false,
  });

  assert.ok(res.cutoffHz <= 260, `expected cutoff <= 260 Hz, got ${res.cutoffHz}`);
  assert.ok(res.padDetuneCents < 0);
  assert.ok(res.subDetuneCents < 0);
});

test('Perplexity Crit voicing produces 6 Lydian Maj9 notes rising monotonically with Temperature', () => {
  const low = buildPerplexityCritVoicing(0.2);
  const mid = buildPerplexityCritVoicing(0.6);
  const high = buildPerplexityCritVoicing(1.1);

  assert.equal(low.length, 6);
  assert.equal(mid.length, 6);
  assert.equal(high.length, 6);
  assert.ok(low[0]! < mid[0]! && mid[0]! < high[0]!);
});

test('Branch override intervals ascend upward and rare leaps higher than standard', () => {
  const std = buildBranchOverrideIntervals(false);
  const rare = buildBranchOverrideIntervals(true);

  assert.ok(std.targetHz > std.baseHz);
  assert.ok(rare.targetHz > std.targetHz);
  assert.ok(rare.overtoneHz > std.overtoneHz);
});

test('Boss feint chord returns 5 ascending resonant frequencies', () => {
  const chord = buildBossFeintChord();
  assert.equal(chord.length, 5);
  for (let i = 1; i < chord.length; i++) {
    assert.ok(chord[i]! > chord[i - 1]!);
  }
});
