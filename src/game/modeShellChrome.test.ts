import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MODE_GAME_SPEEDS,
  clampSpeedToAllowed,
  formatModeSpeed,
  parseModeSpeedMap,
  resolveBodyGameState,
  resolveModeEscapeAction,
  resolveModeExitLabel,
  runScaledSubsteps,
  sanitizeModeSpeed,
  shouldAutoPauseOnUnfocus,
  shouldConfirmModeExit,
  stepModeSpeed,
} from './modeShellChrome';

describe('modeShellChrome helpers', () => {
  it('enforces universal Escape peeling precedence', () => {
    assert.equal(
      resolveModeEscapeAction({
        hasNestedOverlay: true,
        exitConfirmOpen: true,
        paused: true,
        isRunActive: true,
      }),
      'close_nested',
    );
    assert.equal(
      resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: true,
        paused: true,
        isRunActive: true,
      }),
      'cancel_exit_confirm',
    );
    assert.equal(
      resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: false,
        paused: true,
        isRunActive: true,
      }),
      'resume',
    );
    assert.equal(
      resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: false,
        paused: false,
        isRunActive: true,
      }),
      'pause',
    );
    assert.equal(
      resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: false,
        paused: false,
        isRunActive: false,
      }),
      'exit',
    );
    assert.equal(
      resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: false,
        paused: false,
        isRunActive: true,
        demoMode: true,
      }),
      'exit',
    );
  });

  it('confirms exit only when abandoning an active non-demo run', () => {
    assert.equal(shouldConfirmModeExit(true, false), true);
    assert.equal(shouldConfirmModeExit(true, undefined), true);
    assert.equal(shouldConfirmModeExit(true, true), false);
    assert.equal(shouldConfirmModeExit(false, false), false);
    assert.equal(shouldConfirmModeExit(false, true), false);
  });

  it('auto-pauses on unfocus strictly during active non-demo unpaused play', () => {
    assert.equal(shouldAutoPauseOnUnfocus({ isRunActive: true, paused: false, demoMode: false }), true);
    assert.equal(shouldAutoPauseOnUnfocus({ isRunActive: true, paused: false }), true);
    assert.equal(shouldAutoPauseOnUnfocus({ isRunActive: true, paused: true, demoMode: false }), false);
    assert.equal(shouldAutoPauseOnUnfocus({ isRunActive: true, paused: false, demoMode: true }), false);
    assert.equal(shouldAutoPauseOnUnfocus({ isRunActive: false, paused: false, demoMode: false }), false);
  });

  it('sanitizes, formats, clamps, and cycles discrete game speeds safely', () => {
    assert.deepEqual([...MODE_GAME_SPEEDS], [0.5, 0.75, 1, 1.5, 2]);
    assert.equal(sanitizeModeSpeed(1.5), 1.5);
    assert.equal(sanitizeModeSpeed('0.75'), 0.75);
    assert.equal(sanitizeModeSpeed(99), 1);
    assert.equal(sanitizeModeSpeed('bad'), 1);
    assert.equal(sanitizeModeSpeed(null), 1);
    assert.equal(formatModeSpeed(0.5), '0.5×');
    assert.equal(formatModeSpeed(2), '2×');

    assert.equal(clampSpeedToAllowed(2, [1]), 1);
    assert.equal(clampSpeedToAllowed(0.5, [1]), 1);
    assert.equal(clampSpeedToAllowed(1.5, [1, 2]), 1);
    assert.equal(clampSpeedToAllowed(2, [1, 2]), 2);

    assert.equal(stepModeSpeed(1), 1.5);
    assert.equal(stepModeSpeed(2), 0.5);
    assert.equal(stepModeSpeed(1, [1]), 1);
    assert.equal(stepModeSpeed(1, [1, 2]), 2);
    assert.equal(stepModeSpeed(2, [1, 2]), 1);
  });

  it('parses and sanitizes per-mode speed dictionaries independently', () => {
    assert.deepEqual(parseModeSpeedMap(null), {});
    assert.deepEqual(parseModeSpeedMap('not-json'), {});
    assert.deepEqual(parseModeSpeedMap('[1,2]'), {});
    assert.deepEqual(
      parseModeSpeedMap(
        JSON.stringify({
          vector_chess: 2,
          training_lab: '0.5',
          core_siege: 99,
          rhythm_boss: 1.5,
        }),
      ),
      {
        vector_chess: 2,
        training_lab: 0.5,
        core_siege: 1,
        rhythm_boss: 1.5,
      },
    );
  });

  it('runs safe sub-steps across slow-mo, 2× fast-forward, and large frame spikes', () => {
    // 0.5× slow-mo
    const slowSteps: number[] = [];
    const slowTotal = runScaledSubsteps(0.016, 0.5, 0.025, (dt) => slowSteps.push(dt));
    assert.equal(slowSteps.length, 1);
    assert.ok(Math.abs(slowTotal - 0.008) < 1e-6);

    // 2× fast-forward splits 0.04s raw (0.08s scaled) into safe slices ≤ 0.025s
    const fastSteps: number[] = [];
    const fastTotal = runScaledSubsteps(0.04, 2, 0.025, (dt) => fastSteps.push(dt));
    assert.ok(fastSteps.length >= 4);
    assert.ok(fastSteps.every((s) => s <= 0.025 + 1e-9));
    assert.ok(Math.abs(fastTotal - 0.08) < 1e-6);

    // Huge post-pause spike (10s) is clamped by maxRawDt (0.05s) so scaled = 0.1s at 2×
    const spikeSteps: number[] = [];
    const spikeTotal = runScaledSubsteps(10, 2, 0.025, (dt) => spikeSteps.push(dt), {
      maxRawDt: 0.05,
      maxSteps: 8,
    });
    assert.equal(spikeSteps.length, 4);
    assert.ok(Math.abs(spikeTotal - 0.1) < 1e-6);

    // Non-positive or NaN frame deltas do nothing
    assert.equal(runScaledSubsteps(0, 2, 0.025, () => assert.fail('should not step')), 0);
    assert.equal(runScaledSubsteps(-0.1, 2, 0.025, () => assert.fail('should not step')), 0);
    assert.equal(runScaledSubsteps(NaN, 2, 0.025, () => assert.fail('should not step')), 0);
  });

  it('resolves accurate document body state and exit labels', () => {
    assert.equal(resolveBodyGameState({ paused: true, isGameOver: true, isRunActive: true }), 'gameover');
    assert.equal(resolveBodyGameState({ paused: true, isRunActive: true }), 'paused');
    assert.equal(resolveBodyGameState({ paused: false, isRunActive: true }), 'playing');
    assert.equal(resolveBodyGameState({ paused: false, isRunActive: false }), 'title');

    assert.equal(resolveModeExitLabel({ demoMode: true }), 'Exit Demo');
    assert.equal(resolveModeExitLabel({ demoMode: true, exitLabel: 'Gallery' }), 'Exit Demo');
    assert.equal(resolveModeExitLabel({ exitLabel: 'Gallery' }), 'Gallery');
    assert.equal(resolveModeExitLabel({}), 'Menu');
  });
});

