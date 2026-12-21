import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cycleSelectOptionIndex,
  findActiveMenuPadIndex,
  pickSpatialFocusCandidate,
  shouldDispatchStartAsEscape,
  type FocusableRect,
} from './gamepadMenuNav';

test('findActiveMenuPadIndex prefers explicit connected pad index', () => {
  const pads = [
    { index: 0, connected: true, anyActive: true },
    { index: 1, connected: true, anyActive: false },
  ];
  assert.equal(findActiveMenuPadIndex(pads, 1), 1);
  assert.equal(findActiveMenuPadIndex(pads, 2), 0); // falls back to active pad
  assert.equal(findActiveMenuPadIndex([], 0), null);
});

test('findActiveMenuPadIndex picks active pad then first connected', () => {
  const idlePads = [
    { index: 0, connected: true, anyActive: false },
    { index: 2, connected: true, anyActive: false },
  ];
  assert.equal(findActiveMenuPadIndex(idlePads, null), 0);

  const activePads = [
    { index: 0, connected: true, anyActive: false },
    { index: 2, connected: true, anyActive: true },
  ];
  assert.equal(findActiveMenuPadIndex(activePads, null), 2);
});

test('shouldDispatchStartAsEscape avoids double-toggle in core Stickfighter gameplay/pause', () => {
  assert.equal(
    shouldDispatchStartAsEscape({
      anyModalOpen: false,
      inMegaSonic: false,
      inVampireMode: false,
      gameState: 'PLAYING',
    }),
    false,
  );
  assert.equal(
    shouldDispatchStartAsEscape({
      anyModalOpen: false,
      inMegaSonic: false,
      inVampireMode: false,
      gameState: 'PAUSED',
    }),
    false,
  );
  assert.equal(
    shouldDispatchStartAsEscape({
      anyModalOpen: true,
      inMegaSonic: false,
      inVampireMode: false,
      gameState: 'PAUSED',
    }),
    true,
  );
  assert.equal(
    shouldDispatchStartAsEscape({
      anyModalOpen: false,
      inMegaSonic: true,
      inVampireMode: false,
      gameState: 'TITLE_MENU',
    }),
    true,
  );
  assert.equal(
    shouldDispatchStartAsEscape({
      anyModalOpen: false,
      inMegaSonic: false,
      inVampireMode: true,
      gameState: 'TITLE_MENU',
    }),
    true,
  );
  assert.equal(
    shouldDispatchStartAsEscape({
      anyModalOpen: false,
      inMegaSonic: false,
      inVampireMode: false,
      gameState: 'TITLE_MENU',
    }),
    true,
  );
});

test('pickSpatialFocusCandidate navigates a 2x2 grid and wraps cleanly', () => {
  const grid: FocusableRect[] = [
    { id: 'tl', left: 0, top: 0, right: 100, bottom: 40 },
    { id: 'tr', left: 120, top: 0, right: 220, bottom: 40 },
    { id: 'bl', left: 0, top: 60, right: 100, bottom: 100 },
    { id: 'br', left: 120, top: 60, right: 220, bottom: 100 },
  ];

  assert.equal(pickSpatialFocusCandidate(grid, null, 'down'), 'tl');
  assert.equal(pickSpatialFocusCandidate(grid, 'tl', 'right'), 'tr');
  assert.equal(pickSpatialFocusCandidate(grid, 'tl', 'down'), 'bl');
  assert.equal(pickSpatialFocusCandidate(grid, 'bl', 'right'), 'br');
  assert.equal(pickSpatialFocusCandidate(grid, 'br', 'up'), 'tr');
  assert.equal(pickSpatialFocusCandidate(grid, 'br', 'left'), 'bl');
  // Wrap at edge
  assert.equal(pickSpatialFocusCandidate(grid, 'bl', 'down'), 'tl');
  assert.equal(pickSpatialFocusCandidate(grid, 'tr', 'right'), 'tl');
});

test('pickSpatialFocusCandidate locks left/right navigation strictly to the same row', () => {
  const layout: FocusableRect[] = [
    { id: 'card0', left: 0, top: 100, right: 200, bottom: 260 },
    { id: 'card1', left: 220, top: 104, right: 420, bottom: 264 },
    { id: 'dock_closer_dx', left: 210, top: 280, right: 260, bottom: 330 },
    { id: 'lone_top', left: 0, top: 0, right: 160, bottom: 40 },
  ];

  // Must pick card1 instead of closer dock item on a lower row
  assert.equal(pickSpatialFocusCandidate(layout, 'card0', 'right'), 'card1');
  // Must wrap within the same row (card1 -> card0), never jump down to dock or up to lone_top
  assert.equal(pickSpatialFocusCandidate(layout, 'card1', 'right'), 'card0');
  assert.equal(pickSpatialFocusCandidate(layout, 'card0', 'left'), 'card1');
  // Lone element on its own row stays put on left/right
  assert.equal(pickSpatialFocusCandidate(layout, 'lone_top', 'right'), 'lone_top');
  assert.equal(pickSpatialFocusCandidate(layout, 'lone_top', 'left'), 'lone_top');
});

test('pickSpatialFocusCandidate skips same-row siblings on up/down even with -translate-y-1 offset', () => {
  const layout: FocusableRect[] = [
    // Focused card shifted up by 4px (-translate-y-1) relative to its sibling
    { id: 'card0_focused', left: 48, top: 376, right: 308, bottom: 646 },
    { id: 'card1_sibling', left: 324, top: 380, right: 584, bottom: 650 },
    { id: 'dock0', left: 200, top: 680, right: 260, bottom: 740 },
    { id: 'play_now', left: 48, top: 280, right: 210, bottom: 336 },
  ];

  // Down from focused card must go straight to dock0, never sideways to card1_sibling
  assert.equal(pickSpatialFocusCandidate(layout, 'card0_focused', 'down'), 'dock0');
  // Up from focused card must go straight to play_now
  assert.equal(pickSpatialFocusCandidate(layout, 'card0_focused', 'up'), 'play_now');
  // Up from unfocused card1_sibling must never step sideways to card0_focused
  assert.equal(pickSpatialFocusCandidate(layout, 'card1_sibling', 'up'), 'play_now');
  // Down from dock0 wraps to play_now (different row), never sideways
  assert.equal(pickSpatialFocusCandidate(layout, 'dock0', 'down'), 'play_now');
});

test('cycleSelectOptionIndex wraps smoothly in both directions', () => {
  assert.equal(cycleSelectOptionIndex(0, 3, -1), 2);
  assert.equal(cycleSelectOptionIndex(2, 3, 1), 0);
  assert.equal(cycleSelectOptionIndex(1, 3, 1), 2);
  assert.equal(cycleSelectOptionIndex(0, 0, 1), 0);
});
