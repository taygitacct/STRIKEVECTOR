import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  FocusGraphController,
  RARITY_BADGES,
  STATUS_BADGES,
  TypewriterController,
  computeContrastRatio,
  computeVirtualUiScale,
  parseRichTokens,
  wrapTextToWidth,
} from './dialogAndHudMath.ts';

test('dialogAndHudMath stays pure headless TS without Pixi/Three/DOM imports', () => {
  const src = fs.readFileSync(new URL('./dialogAndHudMath.ts', import.meta.url), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\bfrom\s+['"](three|pixi\.js|react)['"]/);
  assert.doesNotMatch(code, /\b(window|document)\b/);
});

test('integer virtual UI scale maps viewport heights cleanly', () => {
  assert.equal(computeVirtualUiScale(480), 1);
  assert.equal(computeVirtualUiScale(720), 2);
  assert.equal(computeVirtualUiScale(1080), 3);
  assert.equal(computeVirtualUiScale(1440), 4);
});

test('parseRichTokens strips tags and wrapTextToWidth prevents mid-reveal reflow', () => {
  const parsed = parseRichTokens('Watch out for {color:#ff5555}{shake}Storm!{/shake}{/color}');
  assert.equal(parsed.plainText, 'Watch out for Storm!');
  const bang = parsed.spans[parsed.spans.length - 1]!;
  assert.equal(bang.color, '#ff5555');
  assert.equal(bang.shake, true);

  const lines = wrapTextToWidth('The swift crimson striker crosses the lantern bridge', 20);
  assert.ok(lines.length >= 3);
  for (const line of lines) {
    assert.ok(line.length <= 20, `Line exceeded width: "${line}"`);
  }
});

test('TypewriterController honors punctuation pauses and confirm reveal-then-advance flow', () => {
  const tw = new TypewriterController('normal');
  tw.load('Wait... hello! Next page follows here.', 18, 1);

  const initialLines = tw.getState().wrappedLines;
  // Advance slightly — pauses inside punctuation prevent instant completion
  tw.step(180);
  assert.equal(tw.getState().isComplete, false);
  // Pre-wrapped lines stay locked mid-reveal
  assert.deepEqual(tw.getState().wrappedLines, initialLines);

  // First confirm finishes revealing current page without skipping
  assert.equal(tw.confirm(), 'revealed');
  assert.equal(tw.getState().isComplete, true);
  assert.equal(tw.getState().pageIndex, 0);

  // Second confirm advances to page 1
  assert.equal(tw.confirm(), 'page');
  assert.equal(tw.getState().pageIndex, 1);

  // Skip remaining pages to completion
  while (tw.confirm() !== 'done') {
    // loop until finished
  }
  assert.equal(tw.isFinished(), true);
});

test('FocusGraphController enforces 0.25 deadzone, 320ms+85ms repeat, and 180ms modal confirm lock', () => {
  const fg = new FocusGraphController();
  fg.setGraph(
    [
      { id: 'a', right: 'b' },
      { id: 'b', left: 'a', right: 'c' },
      { id: 'c', left: 'b' },
    ],
    'a',
  );
  fg.openModal(180);
  assert.equal(fg.canConfirm(), false);

  // Deadzone ignores slight stick drift
  assert.equal(fg.stepAnalog(0.18, 0, 100), null);
  assert.equal(fg.getActiveId(), 'a');
  assert.equal(fg.canConfirm(), false);

  // Crossing deadzone fires immediate move and expires modal lock after >= 180ms total
  assert.equal(fg.stepAnalog(0.8, 0, 100, 'gamepad'), 'b');
  assert.equal(fg.canConfirm(), true);
  assert.equal(fg.getInputDevice(), 'gamepad');

  // Holding before 320ms does not repeat yet
  assert.equal(fg.stepAnalog(0.8, 0, 200), null);
  assert.equal(fg.getActiveId(), 'b');

  // Crossing 320ms hold triggers repeat
  assert.equal(fg.stepAnalog(0.8, 0, 130), 'c');
  assert.equal(fg.getActiveId(), 'c');

  // Pointer hover updates active device
  assert.equal(fg.setPointerFocus('a'), true);
  assert.equal(fg.getInputDevice(), 'pointer');
});

test('all rarity and status accessibility badges exceed WCAG AA 4.5:1 contrast with unique cues', () => {
  const rarityShapes = new Set<string>();
  for (const badge of Object.values(RARITY_BADGES)) {
    const ratio = computeContrastRatio(badge.fgHex, badge.bgHex);
    assert.ok(ratio >= 4.5, `${badge.label} contrast too low: ${ratio.toFixed(2)}`);
    assert.ok(!rarityShapes.has(badge.shape), `Duplicate rarity shape: ${badge.shape}`);
    rarityShapes.add(badge.shape);
  }
  for (const badge of Object.values(STATUS_BADGES)) {
    const ratio = computeContrastRatio(badge.fgHex, badge.bgHex);
    assert.ok(ratio >= 4.5, `${badge.label} contrast too low: ${ratio.toFixed(2)}`);
  }
});
