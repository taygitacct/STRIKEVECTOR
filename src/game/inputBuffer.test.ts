import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOSS_PLAY_BUFFER_SEC,
  BRAWL_INPUT_BUFFER_SEC,
  CORE_INPUT_BUFFER_SEC,
  COYOTE_TIME_SEC,
  LOCKED_BUFFER_DECAY_SCALE,
  STAMINA_RETRY_BUFFER_SEC,
  canPerformJump,
  capBufferForStaminaWait,
  createBossPlayBufferedQueue,
  createBrawlBufferedQueue,
  decayBossPlayBufferedQueue,
  decayBrawlBufferedQueue,
  decayInputTimer,
  isEditableKeyboardTarget,
  resetBossPlayBufferedQueue,
  resetBrawlBufferedQueue,
  resolveNextComboQueue,
  stepCoyoteTimer,
} from './inputBuffer';

test('decayInputTimer slows decay during locked states and clamps at zero', () => {
  const free = decayInputTimer(0.16, 0.05, false);
  const locked = decayInputTimer(0.16, 0.05, true);
  assert.ok(Math.abs(free - 0.11) < 1e-6);
  assert.ok(Math.abs(locked - (0.16 - 0.05 * LOCKED_BUFFER_DECAY_SCALE)) < 1e-6);
  assert.ok(locked > free, 'locked decay should preserve buffered presses longer');
  assert.equal(decayInputTimer(0.02, 0.1, false), 0);
  assert.equal(decayInputTimer(0, 0.05, true), 0);
});

test('capBufferForStaminaWait retains a short retry window instead of wiping to zero', () => {
  assert.equal(capBufferForStaminaWait(CORE_INPUT_BUFFER_SEC.heavy), STAMINA_RETRY_BUFFER_SEC);
  assert.equal(capBufferForStaminaWait(0.04), 0.04);
  assert.equal(capBufferForStaminaWait(0), 0);
});

test('stepCoyoteTimer and canPerformJump honor ledge grace without granting double ground jumps', () => {
  let coyote = stepCoyoteTimer(0, true, false, 1 / 60);
  assert.equal(coyote, COYOTE_TIME_SEC);

  // Leave ledge for 0.05s -> still allowed as grounded jump
  coyote = stepCoyoteTimer(coyote, false, false, 0.05);
  assert.ok(coyote > 0);
  assert.deepEqual(canPerformJump(false, coyote, 2), { allowed: true, isAirJump: false });

  // Jump consumes coyote immediately
  coyote = stepCoyoteTimer(coyote, false, true, 1 / 60);
  assert.equal(coyote, 0);
  assert.deepEqual(canPerformJump(false, coyote, 1), { allowed: true, isAirJump: true });

  // No jumps left -> denied regardless of coyote
  assert.deepEqual(canPerformJump(false, COYOTE_TIME_SEC, 0), { allowed: false, isAirJump: false });
});

test('resolveNextComboQueue supports light1->light2->light3 and loops light3/heavy->light1', () => {
  assert.equal(resolveNextComboQueue('light1'), 'light2');
  assert.equal(resolveNextComboQueue('light2'), 'light3');
  assert.equal(resolveNextComboQueue('light3'), 'light1');
  assert.equal(resolveNextComboQueue('heavy'), 'light1');
  assert.equal(resolveNextComboQueue('special'), null);
  assert.equal(resolveNextComboQueue('idle'), null);
});

test('BossPlayBufferedQueue pauses decay during hitstop/pause and resets cleanly', () => {
  const q = createBossPlayBufferedQueue();
  q.jump = BOSS_PLAY_BUFFER_SEC.jump;
  q.dash = BOSS_PLAY_BUFFER_SEC.dash;

  decayBossPlayBufferedQueue(q, 0.05, true);
  assert.equal(q.jump, BOSS_PLAY_BUFFER_SEC.jump);
  assert.equal(q.dash, BOSS_PLAY_BUFFER_SEC.dash);

  decayBossPlayBufferedQueue(q, 0.05, false);
  assert.ok(Math.abs(q.jump - (BOSS_PLAY_BUFFER_SEC.jump - 0.05)) < 1e-6);

  resetBossPlayBufferedQueue(q);
  assert.equal(q.jump, 0);
  assert.equal(q.dash, 0);
});

test('BrawlBufferedQueue pauses when frozen and slows decay during hitstun/attacks', () => {
  const q = createBrawlBufferedQueue();
  q.jump = BRAWL_INPUT_BUFFER_SEC.jump;
  q.special = BRAWL_INPUT_BUFFER_SEC.special;

  decayBrawlBufferedQueue(q, 0.05, true, true);
  assert.equal(q.jump, BRAWL_INPUT_BUFFER_SEC.jump);

  decayBrawlBufferedQueue(q, 0.05, true, false);
  assert.ok(q.jump > BRAWL_INPUT_BUFFER_SEC.jump - 0.05);
  assert.ok(q.special > BRAWL_INPUT_BUFFER_SEC.special - 0.05);

  resetBrawlBufferedQueue(q);
  assert.equal(q.jump, 0);
  assert.equal(q.special, 0);
});

test('isEditableKeyboardTarget recognizes inputs, textareas, selects, and contentEditable', () => {
  assert.equal(isEditableKeyboardTarget({ tagName: 'INPUT' } as unknown as EventTarget), true);
  assert.equal(isEditableKeyboardTarget({ tagName: 'textarea' } as unknown as EventTarget), true);
  assert.equal(isEditableKeyboardTarget({ tagName: 'SELECT' } as unknown as EventTarget), true);
  assert.equal(isEditableKeyboardTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget), true);
  assert.equal(isEditableKeyboardTarget({ tagName: 'CANVAS' } as unknown as EventTarget), false);
  assert.equal(isEditableKeyboardTarget(null), false);
});
