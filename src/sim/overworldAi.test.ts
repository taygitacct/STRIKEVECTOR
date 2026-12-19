import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  castTrainerSightRay,
  createAggroLeashState,
  createOverworldNpcState,
  createTrainerSightState,
  markTrainerDefeated,
  sanitizeAggroRadii,
  stepAggroLeashFsm,
  stepOverworldNpc,
  stepTrainerSight,
} from './overworldAi.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;

test('overworldAi.ts remains strictly pure headless TypeScript', () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, 'overworldAi.ts'), 'utf8');
  assert.equal(FORBIDDEN_IMPORTS.test(src), false);
});

test('patrol_loop pauses at corners and freezes during dialog/battle', () => {
  const npc = createOverworldNpcState({
    id: 'patrol_guard',
    behavior: 'patrol_loop',
    x: 0,
    z: 0,
    moveSpeedTilesPerSec: 2,
    pauseDurationSec: 0.8,
    waypoints: [
      { x: 2, z: 0 },
      { x: 0, z: 0 },
    ],
  });

  // Frozen when worldBlocked is true.
  stepOverworldNpc(npc, 0.5, true);
  assert.equal(npc.x, 0);

  // Move to waypoint (2, 0).
  for (let i = 0; i < 60; i += 1) {
    stepOverworldNpc(npc, 1 / 60, false);
  }
  assert.ok(Math.abs(npc.x - 2) < 0.05);
  assert.ok(npc.pauseTimerSec > 0.7);
});

test('trainer LoS raycast respects walls, ! alert delay, and persistent defeat flag', () => {
  const isWall = (tx: number, tz: number) => tx === 2 && tz === 5;
  const blockedHit = castTrainerSightRay(0, 5, 'right', 5, 4, 5, isWall);
  assert.equal(blockedHit.seen, false);
  assert.equal(blockedHit.blockedAtX, 2);

  const openHit = castTrainerSightRay(0, 5, 'right', 5, 4, 5, () => false);
  assert.equal(openHit.seen, true);
  assert.equal(openHit.distanceTiles, 4);

  const trainer = createTrainerSightState({
    id: 'trainer_01',
    x: 0,
    z: 5,
    facing: 'right',
    sightRangeTiles: 5,
    alertDurationSec: 0.45,
  });

  // First sight triggers `!` alert, not instant battle.
  assert.equal(stepTrainerSight(trainer, 3, 5, 1 / 60, false, () => false), 'alerted');
  assert.equal(trainer.spottedDistance, 3);

  // After 0.45s transitions to engaging.
  for (let i = 0; i < 30; i += 1) {
    stepTrainerSight(trainer, 3, 5, 1 / 60, false, () => false);
  }
  assert.equal(trainer.alertState, 'engaging');

  // Once defeated, trainer never re-triggers.
  markTrainerDefeated(trainer);
  assert.equal(stepTrainerSight(trainer, 1, 5, 1 / 60, false, () => false), 'defeated');
  assert.equal(trainer.spottedDistance, -1);
});

test('3-radius aggro/attack/leash FSM enforces leash > 1.6x aggro and resets home', () => {
  const radii = sanitizeAggroRadii({
    aggroRadius: 5,
    attackRadius: 1.5,
    leashRadius: 6, // intentionally too small
    chaseSpeed: 4,
    returnSpeed: 5,
    attackCooldownSec: 1.0,
  });
  assert.ok(radii.leashRadius >= radii.aggroRadius * 1.6);

  const state = createAggroLeashState(0, 0, radii);
  assert.equal(stepAggroLeashFsm(state, 4, 0, 1 / 60), 'chase');

  // Move into attack range and trigger hit.
  for (let i = 0; i < 60; i += 1) {
    stepAggroLeashFsm(state, 1.0, 0, 1 / 60);
  }
  assert.equal(state.state, 'attack');

  // Drag player beyond leash radius -> chases out, then returns home.
  for (let i = 0; i < 180; i += 1) {
    if (stepAggroLeashFsm(state, 20, 0, 1 / 60) === 'return_home') break;
  }
  assert.equal(state.state, 'return_home');

  for (let i = 0; i < 240; i += 1) {
    stepAggroLeashFsm(state, 20, 0, 1 / 60);
  }
  assert.equal(state.state, 'idle');
  assert.ok(Math.hypot(state.x, state.z) < 0.1);
});
