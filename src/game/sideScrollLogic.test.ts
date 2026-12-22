import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_CATALOG } from './bossCatalog.ts';
import {
  buildMegaSonicStages,
  computeBossArenaCamera,
  computeCameraTopY,
  computeRingShieldBonus,
  computeRunCameraScale,
  computeStageClearBonus,
  consumeRingShieldHit,
  formatSpeedrunTime,
  generateStageLayout,
  GENESIS_PHYSICS,
  getMegaSonicTransform,
  getWeaponUpgradeSpec,
  GHOST_STORAGE_KEY,
  interpolateGhostAtTime,
  loadStageGhost,
  MEGA_SONIC_HEROES,
  recordGhostSample,
  RING_SHIELD_MIN,
  rollMegaSonicDrops,
  saveStageGhostIfFaster,
  stepDropMagnet,
  stepGenesisGroundVelocity,
  stepJumpAndFlight,
  type GhostKeyframe,
} from './sideScrollLogic.ts';

describe('Mega & Sonic Boss Rush Side-Scrolling Logic', () => {
  it('generates one uniquely themed stage and boss OST for all 324 custom bosses', () => {
    const stages = buildMegaSonicStages();
    assert.equal(stages.length, BOSS_CATALOG.length);
    assert.equal(stages.length, 324);

    const seenIds = new Set<string>();
    for (let i = 0; i < stages.length; i++) {
      const s = stages[i];
      assert.equal(s.stageNumber, i + 1);
      assert.ok(s.boss.id);
      assert.ok(!seenIds.has(s.boss.id), `duplicate boss stage ${s.boss.id}`);
      seenIds.add(s.boss.id);
      assert.ok(s.bossTrack.title.length > 0);
      assert.ok(s.bossHp > 200);
    }
  });

  it('builds longer procedurally varied side-scrolling layouts with bounce springs, speed zones, rings, and bouncing slimes', () => {
    const stages = buildMegaSonicStages();
    const layoutA = generateStageLayout(stages[0], 'medium');
    const layoutB = generateStageLayout(stages[1], 'medium');
    const layoutC = generateStageLayout(stages[2], 'medium');

    for (const layout of [layoutA, layoutB, layoutC]) {
      assert.ok(layout.gateX >= 4200, `expected longer course, got gateX=${layout.gateX}`);
      assert.ok(layout.platforms.length >= 14);
      assert.ok(layout.springs.length >= 4);
      assert.ok(layout.boostPads.length >= 3);
      assert.ok(layout.rings.length >= 20);
      assert.ok(layout.slimes.length >= 12);
      assert.ok(layout.gateX < layout.arenaLeft);
      assert.ok(layout.arenaLeft < layout.arenaRight);
    }

    // Distinct acts must produce genuinely different procedural geometry
    const sig = (l: typeof layoutA) =>
      `${l.gateX}|${l.platforms.slice(0, 6).map((p) => `${p.x}:${p.y}`).join(',')}|${l.springs.map((s) => `${s.x}:${s.y}`).join(',')}`;
    assert.notEqual(sig(layoutA), sig(layoutB));
    assert.notEqual(sig(layoutB), sig(layoutC));
  });

  it('supports jump and hold-jump short flight with fuel drain and ground recharge', () => {
    const hero = MEGA_SONIC_HEROES.mega;

    // Initial jump from ground
    const jumpOut = stepJumpAndFlight({
      grounded: true,
      vy: 0,
      jumpHeld: true,
      jumpJustPressed: true,
      coyoteTimer: 0.1,
      flightFuel: hero.flightMaxFuel,
      maxFlightFuel: hero.flightMaxFuel,
      jumpVelocity: hero.jumpVelocity,
      flightLiftAccel: hero.flightLiftAccel,
      flightMaxUpSpeed: hero.flightMaxUpSpeed,
      gravity: 1650,
      dt: 0.016,
    });
    assert.equal(jumpOut.didJump, true);
    assert.ok(jumpOut.vy < -500);

    // Holding jump while airborne and descending engages flight and burns fuel
    const flyOut = stepJumpAndFlight({
      grounded: false,
      vy: 80,
      jumpHeld: true,
      jumpJustPressed: false,
      coyoteTimer: 0,
      flightFuel: 1.0,
      maxFlightFuel: hero.flightMaxFuel,
      jumpVelocity: hero.jumpVelocity,
      flightLiftAccel: hero.flightLiftAccel,
      flightMaxUpSpeed: hero.flightMaxUpSpeed,
      gravity: 1650,
      dt: 0.1,
    });
    assert.equal(flyOut.isFlying, true);
    assert.ok(flyOut.vy < 80, 'hold-jump flight should lift player upward');
    assert.ok(flyOut.flightFuel < 1.0, 'flight should consume fuel');

    // Landing recharges fuel
    const landOut = stepJumpAndFlight({
      grounded: true,
      vy: 0,
      jumpHeld: false,
      jumpJustPressed: false,
      coyoteTimer: 0,
      flightFuel: 0.2,
      maxFlightFuel: hero.flightMaxFuel,
      jumpVelocity: hero.jumpVelocity,
      flightLiftAccel: hero.flightLiftAccel,
      flightMaxUpSpeed: hero.flightMaxUpSpeed,
      gravity: 1650,
      dt: 0.2,
    });
    assert.ok(landOut.flightFuel > 0.2);
  });

  it('scales weapon upgrades and DBZ transformations smoothly', () => {
    const lv1Mega = getWeaponUpgradeSpec('mega', 1);
    const lv8Mega = getWeaponUpgradeSpec('mega', 8);
    assert.ok(lv8Mega.damage > lv1Mega.damage * 3);
    assert.ok(lv8Mega.projectileCount > lv1Mega.projectileCount);

    const lv1Sonic = getWeaponUpgradeSpec('sonic', 1);
    const lv8Sonic = getWeaponUpgradeSpec('sonic', 8);
    assert.ok(lv8Sonic.blastRadius > lv1Sonic.blastRadius * 3);

    const baseForm = getMegaSonicTransform({ kills: 0, stagesCleared: 0, weaponLevel: 1, bossesSlain: 0 });
    const highForm = getMegaSonicTransform({ kills: 120, stagesCleared: 14, weaponLevel: 8, bossesSlain: 14 });
    assert.equal(baseForm.tier, 1);
    assert.equal(highForm.tier, 10);
  });

  it('drops items occasionally from minions and always multiples from bosses', () => {
    const noDrop = rollMegaSonicDrops({ isBoss: false, rngValue: 0.75, playerHpRatio: 0.9, weaponLevel: 1 });
    assert.equal(noDrop.length, 0);

    const minionDrop = rollMegaSonicDrops({ isBoss: false, rngValue: 0.08, playerHpRatio: 0.4, weaponLevel: 1 });
    assert.equal(minionDrop.length, 1);

    const bossDrops = rollMegaSonicDrops({ isBoss: true, rngValue: 0.5, playerHpRatio: 0.5, weaponLevel: 3 });
    assert.ok(bossDrops.length >= 4, 'boss must always drop multiple upgrades');
    assert.ok(bossDrops.includes('weapon_up'));
    assert.ok(bossDrops.includes('health_pack') || bossDrops.includes('mega_heal'));
  });

  it('formats speedrun splits cleanly and awards S+ rank under par with no hit', () => {
    assert.equal(formatSpeedrunTime(65.42), '01:05.42');
    const clear = computeStageClearBonus({
      stageNumber: 1,
      clearTimeSec: 18.5,
      parTimeSec: 28,
      tookDamage: false,
    });
    assert.equal(clear.rank, 'S+');
    assert.ok(clear.parDeltaSec < 0);
    assert.ok(clear.timeBonus > 350);
    assert.ok(clear.noHitBonus >= 400);
  });

  it('centers the boss arena with both left/right borders and boss spawn visible on screen', () => {
    const stage = buildMegaSonicStages()[0];
    const layout = generateStageLayout(stage, 'easy');
    for (const [vw, vh] of [
      [1440, 900],
      [1280, 720],
      [1024, 768],
      [390, 844],
    ]) {
      const cam = computeBossArenaCamera({
        canvasWidth: vw,
        canvasHeight: vh,
        arenaLeft: layout.arenaLeft,
        arenaRight: layout.arenaRight,
      });
      const bossSpawnX = layout.arenaRight - 140;
      assert.ok(layout.arenaLeft - 18 >= cam.camX, `left border visible at ${vw}x${vh}`);
      assert.ok(layout.arenaRight + 18 <= cam.camX + cam.viewW, `right border visible at ${vw}x${vh}`);
      assert.ok(bossSpawnX >= cam.camX && bossSpawnX <= cam.camX + cam.viewW, `boss spawn visible at ${vw}x${vh}`);
    }
  });

  it('auto-vacuums boss drops across the full arena when forceVacuum is enabled', () => {
    const normalIdle = stepDropMagnet({
      px: 2550,
      py: 540,
      x: 3100,
      y: 540,
      magnetRadius: 220,
      forceVacuum: false,
      dt: 0.1,
    });
    assert.equal(normalIdle.pulling, false);
    assert.equal(normalIdle.x, 3100);

    const bossVacuum = stepDropMagnet({
      px: 2550,
      py: 540,
      x: 3100,
      y: 540,
      magnetRadius: 220,
      forceVacuum: true,
      dt: 0.25,
    });
    assert.equal(bossVacuum.pulling, true);
    assert.ok(bossVacuum.x < 3100 && bossVacuum.dist < 550);
  });

  it('includes grind rails and crumbling bridges on every generated stage', () => {
    const stages = buildMegaSonicStages();
    for (let i = 0; i < 6; i++) {
      const layout = generateStageLayout(stages[i], 'medium');
      assert.ok(layout.grindRails.length >= 1, `Act ${i + 1} missing grind rail`);
      assert.ok(layout.crumbleBridges.length >= 1, `Act ${i + 1} missing crumble bridge`);
    }
  });

  it('activates Ring Shield speed bonus and absorbs hits cleanly', () => {
    const unarmed = computeRingShieldBonus(RING_SHIELD_MIN - 1);
    assert.equal(unarmed.active, false);
    assert.equal(unarmed.speedBonus, 0);

    const armed = computeRingShieldBonus(20);
    assert.equal(armed.active, true);
    assert.ok(armed.speedBonus > 0.08);

    const miss = consumeRingShieldHit(5);
    assert.equal(miss.absorbed, false);
    assert.equal(miss.remainingRings, 5);

    const blocked = consumeRingShieldHit(18);
    assert.equal(blocked.absorbed, true);
    assert.equal(blocked.remainingRings, 3);
  });

  it('records compact ghost keyframes and interpolates smoothly between samples', () => {
    const frames: GhostKeyframe[] = [];
    recordGhostSample(frames, { t: 0, x: 100, y: 560, facing: 1 });
    recordGhostSample(frames, { t: 0.05, x: 120, y: 560, facing: 1 }); // skipped (< minInterval)
    recordGhostSample(frames, { t: 0.2, x: 200, y: 500, facing: 1 });
    assert.equal(frames.length, 2);

    const mid = interpolateGhostAtTime(frames, 0.1);
    assert.ok(mid);
    assert.equal(mid.x, 150);
    assert.equal(mid.y, 530);
    assert.equal(interpolateGhostAtTime([], 1), null);
  });

  it('populates destructible crates and barrels including boss arena flanks on every stage', () => {
    const stages = buildMegaSonicStages();
    for (let i = 0; i < 6; i++) {
      const layout = generateStageLayout(stages[i], 'medium');
      assert.ok(layout.props.length >= 6, `Act ${i + 1} expected >=6 props, got ${layout.props.length}`);
      assert.ok(layout.props.some((p) => p.kind === 'crate'), `Act ${i + 1} missing crate`);
      assert.ok(layout.props.some((p) => p.kind === 'barrel'), `Act ${i + 1} missing barrel`);
      assert.ok(
        layout.props.some((p) => p.x >= layout.arenaLeft && p.x <= layout.arenaRight),
        `Act ${i + 1} missing boss arena flank prop`,
      );
    }
  });

  it('defines a valid secondaryHex biome accent for all 324 stages', () => {
    const stages = buildMegaSonicStages();
    for (const s of stages) {
      assert.match(s.secondaryHex, /^#[0-9a-fA-F]{6}$/);
      assert.match(s.accentHex, /^#[0-9a-fA-F]{6}$/);
    }
  });

  it('persists and migrates PB ghost records via SaveEnvelope', () => {
    const mem = new Map<string, string>();
    const prevStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => void mem.set(k, v),
        removeItem: (k: string) => void mem.delete(k),
      },
    });
    try {
      const frames: GhostKeyframe[] = [
        { t: 0, x: 100, y: 560, facing: 1 },
        { t: 1.5, x: 640, y: 500, facing: 1 },
      ];
      assert.equal(saveStageGhostIfFaster(1, 'sonic', 19.25, frames), true);
      const raw = mem.get(GHOST_STORAGE_KEY) ?? '';
      assert.ok(raw.includes('"schemaVersion":2'), 'expected SaveEnvelope v2 wrapper');

      // Slower run should not overwrite faster PB
      assert.equal(saveStageGhostIfFaster(1, 'mega', 25.0, frames), false);
      const loaded = loadStageGhost(1);
      assert.ok(loaded);
      assert.equal(loaded.heroId, 'sonic');
      assert.equal(loaded.clearTimeSec, 19.25);

      // Legacy raw-JSON v1 record should still load transparently
      mem.set(
        GHOST_STORAGE_KEY,
        JSON.stringify({ '2': { stageNumber: 2, heroId: 'mega', clearTimeSec: 22.4, frames } }),
      );
      const migrated = loadStageGhost(2);
      assert.ok(migrated);
      assert.equal(migrated.clearTimeSec, 22.4);
    } finally {
      if (prevStorage) Object.defineProperty(globalThis, 'localStorage', prevStorage);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });

  it('matches Sega Genesis Sonic momentum, skid braking, rolling coast, and rising air drag', () => {
    const dt = 1 / 60;
    // Smooth acceleration buildup from standstill (~2.13s to 504 px/s)
    let vx = 0;
    for (let i = 0; i < 60; i++) {
      vx = stepGenesisGroundVelocity({
        vx,
        vy: 0,
        moveX: 1,
        grounded: true,
        rolling: false,
        maxSpeed: GENESIS_PHYSICS.topSpeed,
        isSonic: true,
        dt,
      }).vx;
    }
    assert.ok(vx > 220 && vx < 260, `expected ~236 px/s after 1s, got ${vx}`);

    // Passive coasting preserves momentum gently
    const coast = stepGenesisGroundVelocity({
      vx: 400,
      vy: 0,
      moveX: 0,
      grounded: true,
      rolling: false,
      maxSpeed: GENESIS_PHYSICS.topSpeed,
      isSonic: true,
      dt,
    });
    assert.ok(coast.vx > 390 && coast.vx < 400);

    // Opposite-direction input triggers skid braking
    const skid = stepGenesisGroundVelocity({
      vx: 400,
      vy: 0,
      moveX: -1,
      grounded: true,
      rolling: false,
      maxSpeed: GENESIS_PHYSICS.topSpeed,
      isSonic: true,
      dt,
    });
    assert.equal(skid.skidding, true);
    assert.ok(skid.vx < 370);

    // Rolling coasts at half normal friction
    const roll = stepGenesisGroundVelocity({
      vx: 700,
      vy: 0,
      moveX: 0,
      grounded: true,
      rolling: true,
      maxSpeed: GENESIS_PHYSICS.topSpeed,
      isSonic: true,
      dt,
    });
    assert.ok(700 - roll.vx < (400 - coast.vx) * 0.6);

    // Rising high-speed jump triggers 0.96875 air drag
    const drag = stepGenesisGroundVelocity({
      vx: 1000,
      vy: -200,
      moveX: 0,
      grounded: false,
      rolling: false,
      maxSpeed: GENESIS_PHYSICS.topSpeed,
      isSonic: true,
      dt,
    });
    assert.ok(drag.vx < 1000 && Math.abs(drag.vx - 1000 * GENESIS_PHYSICS.airDragFactor) < 0.01);
  });

  it('applies Genesis variable short-hop jump release cutoff', () => {
    const hero = MEGA_SONIC_HEROES.sonic;
    const cut = stepJumpAndFlight({
      grounded: false,
      vy: -520,
      jumpHeld: false,
      jumpJustPressed: false,
      coyoteTimer: 0,
      flightFuel: hero.flightMaxFuel,
      maxFlightFuel: hero.flightMaxFuel,
      jumpVelocity: hero.jumpVelocity,
      flightLiftAccel: hero.flightLiftAccel,
      flightMaxUpSpeed: hero.flightMaxUpSpeed,
      gravity: GENESIS_PHYSICS.gravity,
      jumpReleaseCutoff: GENESIS_PHYSICS.jumpReleaseCutoff,
      dt: 1 / 60,
    });
    assert.equal(cut.vy, GENESIS_PHYSICS.jumpReleaseCutoff);
  });

  it('scales run camera to Genesis viewport proportions and tracks vertically on high jumps', () => {
    const scale720 = computeRunCameraScale(720);
    assert.equal(scale720, 2.0);
    const viewH = 720 / scale720; // 360px
    const groundCamY = computeCameraTopY({ floorY: 560, viewH, playerY: 560, bossGateLocked: false });
    const highCamY = computeCameraTopY({ floorY: 560, viewH, playerY: 280, bossGateLocked: false });
    assert.ok(560 - groundCamY > viewH * 0.7 && 560 - groundCamY < viewH * 0.85, 'ground sits near lower ~78%');
    assert.ok(highCamY < groundCamY, 'camera rises smoothly when climbing high routes');
  });
});
