import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import { GUNDAM_SOCKET_SLOTS } from './gundamRigTypes.ts';
import { buildCharZakuRig, buildGoufRig, buildZakuIIRig } from './gundamZeonRigs.ts';

function countMeshes(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) count += 1;
  });
  return count;
}

describe('gundamZeonRigs — MS-06F Zaku II, MS-06S Char Zaku II & MS-07B Gouf', () => {
  it('constructs grounded MS-06F Zaku II with articulated mono-eye track, conduits & drum MG', () => {
    const def = GUNDAM_UNITS.zeon_zaku_ii;
    const rig = buildZakuIIRig(def);

    assert.equal(rig.modelCode, 'MS-06F');
    for (const slot of GUNDAM_SOCKET_SLOTS) {
      assert.ok(rig.socketGroups[slot], `Missing socket ${slot}`);
    }
    assert.ok(rig.monoEyeTrack, 'Zaku II must expose monoEyeTrack pivot');
    assert.equal(rig.thrusterPlumes.length, 2);
    assert.ok(rig.socketGroups.right_weapon.children.some((c) => c.name === 'zaku_machine_gun'));
    assert.ok(rig.socketGroups.left_weapon.children.some((c) => c.name === 'heat_hawk'));
    assert.ok(countMeshes(rig.root) >= 65, `Expected high-detail Zaku II (>=65 meshes), got ${countMeshes(rig.root)}`);

    for (const p of rig.thrusterPlumes) p.visible = false;
    rig.root.updateMatrixWorld(true);
    const footBoxL = new THREE.Box3().setFromObject(rig.leftAnkle);
    const footBoxR = new THREE.Box3().setFromObject(rig.rightAnkle);
    assert.ok(Math.abs(footBoxL.min.y) < 0.08, `Left sole off ground: ${footBoxL.min.y}`);
    assert.ok(Math.abs(footBoxR.min.y) < 0.08, `Right sole off ground: ${footBoxR.min.y}`);

    assert.doesNotThrow(() => rig.dispose());
  });

  it("constructs Char's MS-06S Zaku II with upgraded 4-nozzle high-mobility pack & bazooka", () => {
    const def = GUNDAM_UNITS.zeon_char_zaku;
    const rig = buildCharZakuRig(def);

    assert.equal(rig.modelCode, 'MS-06S');
    assert.ok(rig.monoEyeTrack);
    assert.equal(rig.thrusterPlumes.length, 4, "Char's Zaku II should sport 4 high-mobility vernier plumes");
    assert.ok(rig.socketGroups.right_weapon.children.some((c) => c.name === 'zaku_bazooka'));
    assert.ok(countMeshes(rig.root) >= 70);

    assert.doesNotThrow(() => rig.dispose());
  });

  it('constructs MS-07B Gouf with twin spiked pauldrons, shield & Heat Sword', () => {
    const def = GUNDAM_UNITS.zeon_gouf;
    const rig = buildGoufRig(def);

    assert.equal(rig.modelCode, 'MS-07B');
    assert.ok(rig.monoEyeTrack);
    assert.ok(rig.socketGroups.shield.children.some((c) => c.name === 'gouf_shield'));
    assert.ok(rig.socketGroups.left_weapon.children.some((c) => c.name === 'gouf_heat_sword'));
    assert.ok(countMeshes(rig.root) >= 75, `Expected detailed Gouf (>=75 meshes), got ${countMeshes(rig.root)}`);

    for (const p of rig.thrusterPlumes) p.visible = false;
    rig.root.updateMatrixWorld(true);
    const footBoxL = new THREE.Box3().setFromObject(rig.leftAnkle);
    const footBoxR = new THREE.Box3().setFromObject(rig.rightAnkle);
    assert.ok(Math.abs(footBoxL.min.y) < 0.08, `Gouf left sole off ground: ${footBoxL.min.y}`);
    assert.ok(Math.abs(footBoxR.min.y) < 0.08, `Gouf right sole off ground: ${footBoxR.min.y}`);

    assert.doesNotThrow(() => rig.dispose());
  });
});
