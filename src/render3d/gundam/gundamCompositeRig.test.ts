import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import {
  canSwapSocketBetweenUnits,
  computeBuilderMountTransform,
  computeCompositeScaleFactor,
  computeHangarCameraPose,
  computeHangarStageScale,
  isMsChassisClass,
  isValidHexColor,
  sanitizeGunplaPalette,
  sanitizeHexColor,
} from './gundamCompositeMath.ts';
import { buildCompositeGundamRig } from './gundamCompositeRig.ts';
import { computeUnitRigMetrics } from './gundamRigTypes.ts';

function measureSolidBounds(root: THREE.Group, ignored: ReadonlySet<THREE.Object3D>): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || ignored.has(mesh)) return;
    if (mesh.userData?.isBuilderPart) return;
    tmp.setFromObject(mesh);
    if (!tmp.isEmpty()) box.union(tmp);
  });
  return box;
}

test('hex color validation & Gunpla palette sanitization', () => {
  assert.equal(isValidHexColor('#eef2f6'), true);
  assert.equal(isValidHexColor('#f0a'), true);
  assert.equal(isValidHexColor('not-a-hex'), false);
  assert.equal(sanitizeHexColor('#F0A', '#000000'), '#ff00aa');
  assert.equal(sanitizeHexColor('bad', '#1d4ed8'), '#1d4ed8');

  const fallback = GUNDAM_UNITS.eff_rx78_2!.palette;
  const cleaned = sanitizeGunplaPalette(
    { primary: '#111', secondary: 'oops', accent: '#E11D48', visor: '' },
    fallback,
  );
  assert.equal(cleaned.primary, '#111111');
  assert.equal(cleaned.secondary, fallback.secondary);
  assert.equal(cleaned.accent, '#e11d48');
  assert.equal(cleaned.visor, fallback.visor);
});

test('socket compatibility restricts body/weapon swaps strictly to compatible Mobile Suits', () => {
  const rx = GUNDAM_UNITS.eff_rx78_2!;
  const zaku = GUNDAM_UNITS.zeon_zaku_ii!;
  const wb = GUNDAM_UNITS.eff_white_base!;
  const ball = GUNDAM_UNITS.eff_ball!;

  assert.equal(isMsChassisClass(rx.unitClass), true);
  assert.equal(isMsChassisClass(wb.unitClass), false);

  assert.equal(canSwapSocketBetweenUnits(rx, zaku, 'head'), true);
  assert.equal(canSwapSocketBetweenUnits(rx, zaku, 'left_arm'), true);
  assert.equal(canSwapSocketBetweenUnits(rx, zaku, 'backpack'), true);
  assert.equal(canSwapSocketBetweenUnits(rx, rx, 'head'), false, 'same-unit swap is a no-op');
  assert.equal(canSwapSocketBetweenUnits(rx, wb, 'torso'), false, 'skip carrier-to-MS graft');
  assert.equal(canSwapSocketBetweenUnits(ball, zaku, 'legs'), false, 'skip MS-to-worker graft');
});

test('builder mount transforms seat flush against backpack plate, shoulders, and front waist skirt', () => {
  const metrics = computeUnitRigMetrics(18.0, 0.86, 'standard');
  const bp0 = computeBuilderMountTransform('backpack', metrics, 0);
  const bp1 = computeBuilderMountTransform('backpack', metrics, 1);
  assert.ok(bp0.position.z >= 1.2, 'backpack clears rear brushed-metal plate (~1.2–1.36m)');
  assert.ok(bp1.position.y > bp0.position.y, 'stacked backpack parts nudge apart vertically');

  const ls = computeBuilderMountTransform('left_shoulder', metrics, 0);
  const rs = computeBuilderMountTransform('right_shoulder', metrics, 0);
  assert.ok(ls.position.x < 0, 'left shoulder sits on -X');
  assert.ok(rs.position.x > 0, 'right shoulder sits on +X');
  assert.equal(Math.abs(ls.position.x), Math.abs(rs.position.x));

  const w = computeBuilderMountTransform('waist', metrics, 0);
  assert.equal(w.position.x, 0);
  assert.ok(w.position.z < 0, 'front waist crest clears pelvis skirt forward (-Z)');
  assert.ok(w.scale > 0);
});

test('composite donor scale clamping prevents extreme proportion mismatch', () => {
  assert.equal(computeCompositeScaleFactor(18, 18), 1);
  assert.equal(computeCompositeScaleFactor(42, 12), 1.22);
  assert.equal(computeCompositeScaleFactor(10, 30), 0.82);
});

test('every UC 1979 unit and all 5 camera presets fit strictly inside scaled drydock bay', () => {
  const presets = ['full', 'upper', 'back', 'weapon', 'low_hero'] as const;
  for (const unit of Object.values(GUNDAM_UNITS)) {
    const stage = computeHangarStageScale(unit.unitClass, unit.heightM, unit.radiusM);
    const gantryInnerX = (19.5 - 2.4) * stage.stageScale;
    assert.ok(
      stage.lightRingYM > unit.heightM * 1.15,
      `${unit.id} (${unit.heightM}m) fits under overhead light ring (${stage.lightRingYM.toFixed(1)}m)`,
    );
    assert.ok(
      stage.wallRadiusM > unit.radiusM * 2.0,
      `${unit.id} stays well clear of bulkhead wall (${stage.wallRadiusM.toFixed(1)}m)`,
    );
    if (unit.unitClass !== 'carrier') {
      assert.ok(
        gantryInnerX > unit.radiusM * 1.2,
        `${unit.id} clears gantry towers (${gantryInnerX.toFixed(1)}m)`,
      );
    }

    for (const preset of presets) {
      const pose = computeHangarCameraPose(preset, unit.heightM, unit.radiusM, 16 / 9, unit.unitClass);
      const horizDist = Math.hypot(pose.position.x, pose.position.z);
      assert.ok(pose.position.y > 0.5, `${unit.id}:${preset} camera stays above deck floor`);
      assert.ok(
        horizDist < stage.wallRadiusM * 0.9,
        `${unit.id}:${preset} camera (${horizDist.toFixed(1)}m) stays inside bay wall (${stage.wallRadiusM.toFixed(1)}m)`,
      );
    }
  }
});

test('composite MS kitbash snaps swapped legs flush to y=0, updates partId metadata, and guards monoEyeTrack', () => {
  const effWithZeon = buildCompositeGundamRig({
    baseUnitId: 'eff_rx78_2',
    socketSourceUnitIds: {
      head: 'zeon_char_zaku',
      legs: 'zeon_zaku_ii',
      left_arm: 'zeon_gouf',
      backpack: 'zeon_char_zaku',
    },
    paint: { primary: '#1e293b', secondary: '#0f172a', accent: '#38bdf8', visor: '#facc15' },
    builderPartIds: ['bp_wing_binder', 'bp_shoulder_missile', 'bp_radome_dish', 'bp_vfin_crest'],
  });

  try {
    assert.equal(effWithZeon.meta.swappedSlots.length, 4);
    assert.equal(effWithZeon.meta.attachedBuilderPartIds.length, 4);
    assert.equal(effWithZeon.meta.skippedBuilderPartIds.length, 0);
    assert.equal(effWithZeon.rig.socketGroups.head.userData.partId, 'zeon_char_zaku');
    assert.equal(effWithZeon.rig.socketGroups.legs.userData.partId, 'zeon_zaku_ii');
    assert.ok(effWithZeon.rig.monoEyeTrack, 'grafting Char Zaku head exposes active monoEyeTrack');

    const ignored = new Set<THREE.Object3D>([...effWithZeon.rig.thrusterPlumes, ...effWithZeon.rig.saberBlades]);
    const bounds = measureSolidBounds(effWithZeon.rig.root, ignored);
    assert.ok(
      Math.abs(bounds.min.y) < 0.05,
      `RX-78-2 with Zaku II legs must rest flush at y=0, got minY=${bounds.min.y.toFixed(3)}`,
    );
  } finally {
    effWithZeon.rig.dispose();
  }

  // Reverse swap: EFF head & legs on Zaku II body must clear monoEyeTrack and ground flush
  const zeonWithEff = buildCompositeGundamRig({
    baseUnitId: 'zeon_zaku_ii',
    socketSourceUnitIds: {
      head: 'eff_rx78_2',
      legs: 'eff_rx78_2',
    },
    paint: GUNDAM_UNITS.zeon_zaku_ii!.palette,
    builderPartIds: [],
  });
  try {
    assert.equal(zeonWithEff.rig.monoEyeTrack, null, 'EFF head on Zaku body clears monoEyeTrack');
    const ignored = new Set<THREE.Object3D>([...zeonWithEff.rig.thrusterPlumes, ...zeonWithEff.rig.saberBlades]);
    const bounds = measureSolidBounds(zeonWithEff.rig.root, ignored);
    assert.ok(
      Math.abs(bounds.min.y) < 0.05,
      `Zaku II with RX-78-2 legs must rest flush at y=0, got minY=${bounds.min.y.toFixed(3)}`,
    );
  } finally {
    zeonWithEff.rig.dispose();
  }
});

test('non-MS carriers safely skip MS body swaps and MS-proportioned Builder Parts', () => {
  const wb = buildCompositeGundamRig({
    baseUnitId: 'eff_white_base',
    socketSourceUnitIds: { head: 'zeon_zaku_ii', legs: 'eff_rx78_2' },
    paint: GUNDAM_UNITS.eff_white_base!.palette,
    builderPartIds: ['bp_wing_binder', 'bp_fuel_tank_twin'],
  });
  try {
    assert.equal(wb.meta.swappedSlots.length, 0);
    assert.equal(wb.meta.skippedSlots.length, 2);
    assert.equal(wb.meta.attachedBuilderPartIds.length, 0);
    assert.equal(wb.meta.skippedBuilderPartIds.length, 2);
  } finally {
    wb.rig.dispose();
  }
});

