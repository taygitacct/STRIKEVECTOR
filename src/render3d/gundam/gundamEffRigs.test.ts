import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import { buildGmRig, buildRx782Rig } from './gundamEffRigs.ts';
import { GUNDAM_SOCKET_SLOTS } from './gundamRigTypes.ts';

function countMeshes(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) count += 1;
  });
  return count;
}

describe('gundamEffRigs — RX-78-2 Gundam & RGM-79 GM', () => {
  it('constructs composite RX-78-2 Gundam with all 9 Breaker sockets, grounded soles & thruster plumes', () => {
    const def = GUNDAM_UNITS.eff_rx78_2;
    const rig = buildRx782Rig(def);

    assert.equal(rig.modelCode, 'RX-78-2');
    for (const slot of GUNDAM_SOCKET_SLOTS) {
      assert.ok(rig.socketGroups[slot], `Missing socket ${slot}`);
    }
    assert.ok(countMeshes(rig.root) >= 55, `Expected rich composite RX-78-2 (>=55 meshes), got ${countMeshes(rig.root)}`);
    assert.equal(rig.thrusterPlumes.length, 2);
    assert.equal(rig.saberBlades.length, 1);

    // Measure ground contact of both feet soles (ignoring additive downward plumes)
    for (const p of rig.thrusterPlumes) p.visible = false;
    rig.root.updateMatrixWorld(true);
    const footBoxL = new THREE.Box3().setFromObject(rig.leftAnkle);
    const footBoxR = new THREE.Box3().setFromObject(rig.rightAnkle);
    assert.ok(Math.abs(footBoxL.min.y) < 0.08, `Left sole should sit flush at y=0, got ${footBoxL.min.y}`);
    assert.ok(Math.abs(footBoxR.min.y) < 0.08, `Right sole should sit flush at y=0, got ${footBoxR.min.y}`);

    const headBox = new THREE.Box3().setFromObject(rig.head);
    assert.ok(headBox.max.y >= def.heightM * 0.94, `Head/V-fin top (${headBox.max.y}) should match heightM (${def.heightM})`);

    assert.doesNotThrow(() => rig.dispose());
  });

  it('constructs distinct RGM-79 GM rig with alternate Beam Spray Gun & clean Hyper Bazooka swap', () => {
    const gmDef = GUNDAM_UNITS.eff_gm;
    const gm = buildGmRig(gmDef);
    assert.equal(gm.modelCode, 'RGM-79');
    assert.ok(countMeshes(gm.root) >= 48, `Expected rich composite GM (>=48 meshes), got ${countMeshes(gm.root)}`);
    assert.ok(gm.socketGroups.right_weapon.children.some((c) => c.name === 'gm_beam_spray'));

    const bazookaRx = buildRx782Rig(GUNDAM_UNITS.eff_rx78_2, { primaryWeaponKind: 'hyper_bazooka', includeShield: false });
    assert.ok(bazookaRx.socketGroups.right_weapon.children.some((c) => c.name === 'eff_hyper_bazooka'));
    assert.equal(bazookaRx.socketGroups.shield.children.length, 0);

    assert.doesNotThrow(() => gm.dispose());
    assert.doesNotThrow(() => bazookaRx.dispose());
  });
});
