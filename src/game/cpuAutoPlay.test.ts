import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEMO_PLAYLIST,
  DEMO_SEGMENT_DEFAULT_SEC,
  advanceDemoQueue,
  buildShuffledDemoOrder,
  formatDemoCountdown,
  getNextDemoIndex,
  isCpuAutoPlayEnabled,
  setCpuAutoPlayEnabled,
  subscribeCpuAutoPlay,
  toggleCpuAutoPlay,
} from './cpuAutoPlay';

test('DEMO_PLAYLIST covers distinct modes with 60-120s showcase durations', () => {
  assert.ok(DEMO_PLAYLIST.length >= 10, 'Expected at least 10 modes in demo playlist');
  const seen = new Set<string>();
  for (const seg of DEMO_PLAYLIST) {
    assert.ok(!seen.has(seg.id), `Duplicate demo segment id: ${seg.id}`);
    seen.add(seg.id);
    assert.ok(seg.label.trim().length > 0, `Missing label for ${seg.id}`);
    assert.ok(
      seg.durationSec >= 60 && seg.durationSec <= 120,
      `Segment ${seg.id} durationSec (${seg.durationSec}) should be between 60 and 120 seconds`,
    );
  }
  assert.ok(DEMO_SEGMENT_DEFAULT_SEC >= 60 && DEMO_SEGMENT_DEFAULT_SEC <= 120);
  assert.ok(
    DEMO_PLAYLIST.every((seg) => !seg.id.toLowerCase().includes('bongo')),
    'Bongo Boss must remain excluded from DEMO_PLAYLIST',
  );
});

test('getNextDemoIndex wraps cleanly around playlist length', () => {
  assert.equal(getNextDemoIndex(0, 5), 1);
  assert.equal(getNextDemoIndex(3, 5), 4);
  assert.equal(getNextDemoIndex(4, 5), 0);
  assert.equal(getNextDemoIndex(-2, 5), 1);
  assert.equal(getNextDemoIndex(0, 0), 0);
});

test('buildShuffledDemoOrder produces a full permutation and avoids repeating the previous mode', () => {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const order = buildShuffledDemoOrder(DEMO_PLAYLIST.length, rng, 0);
  assert.equal(order.length, DEMO_PLAYLIST.length);
  assert.equal(new Set(order).size, DEMO_PLAYLIST.length);
  assert.notEqual(order[0], 0);
  assert.deepEqual(buildShuffledDemoOrder(0, rng), []);

  // Even with a deterministic rng that would put avoidFirstIdx at [0], it swaps cleanly
  const forcedOrder = buildShuffledDemoOrder(5, () => 0.99, 0);
  assert.equal(forcedOrder.length, 5);
  assert.equal(new Set(forcedOrder).size, 5);
  assert.notEqual(forcedOrder[0], 0);
});

test('advanceDemoQueue steps through every mode then reshuffles without back-to-back repeat', () => {
  let seed = 7;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const len = 4;
  let state = { order: buildShuffledDemoOrder(len, rng), cursor: 0 };
  const visited: number[] = [state.order[0]!];

  for (let i = 0; i < len - 1; i += 1) {
    const next = advanceDemoQueue(state.order, state.cursor, len, rng);
    state = { order: next.order, cursor: next.cursor };
    visited.push(next.playlistIndex);
  }
  assert.equal(new Set(visited).size, len, 'Expected all modes once before reshuffle');

  const lastOfCycle = visited[visited.length - 1]!;
  const wrapped = advanceDemoQueue(state.order, state.cursor, len, rng);
  assert.equal(wrapped.cursor, 0);
  assert.equal(new Set(wrapped.order).size, len);
  assert.notEqual(wrapped.playlistIndex, lastOfCycle);
});

test('formatDemoCountdown formats mm:ss accurately and clamps negatives', () => {
  assert.equal(formatDemoCountdown(90), '1:30');
  assert.equal(formatDemoCountdown(60), '1:00');
  assert.equal(formatDemoCountdown(59.2), '1:00');
  assert.equal(formatDemoCountdown(5), '0:05');
  assert.equal(formatDemoCountdown(0), '0:00');
  assert.equal(formatDemoCountdown(-12), '0:00');
});

test('CPU Auto-Play global state toggles and notifies subscribers', () => {
  const initial = isCpuAutoPlayEnabled();
  const seen: boolean[] = [];
  const unsub = subscribeCpuAutoPlay((v) => seen.push(v));

  setCpuAutoPlayEnabled(false);
  assert.equal(isCpuAutoPlayEnabled(), false);

  const afterToggle = toggleCpuAutoPlay();
  assert.equal(afterToggle, true);
  assert.equal(isCpuAutoPlayEnabled(), true);

  setCpuAutoPlayEnabled(false);
  assert.deepEqual(seen, [false, true, false]);

  unsub();
  setCpuAutoPlayEnabled(true);
  assert.equal(seen.length, 3, 'Unsubscribed listener should not fire');

  // Restore original value
  setCpuAutoPlayEnabled(initial);
});
