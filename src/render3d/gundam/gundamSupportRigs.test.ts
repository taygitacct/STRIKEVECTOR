import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import { buildGundamUnitRig } from './gundamRigFactory.ts';
import { GUNDAM_SOCKET_SLOTS } from './gundamRigTypes.ts';

function countMeshes(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) count += 1;
  });
  return count;
}

describe('gundamSupportRigs & unified factory — complete UC 1979 roster', () => {
  it('builds every single unit in GUNDAM_UNITS with all 9 Breaker sockets & clean disposal', () => {
    const allUnits = Object.values(GUNDAM_UNITS);
    assert.ok(allUnits.length >= 12, `Expected >=12 UC units, got ${allUnits.length}`);

    for (const def of allUnits) {
      const rig = buildGundamUnitRig(def);
      assert.equal(rig.unitId, def.id);
      assert.equal(rig.modelCode, def.modelCode);
      for (const slot of GUNDAM_SOCKET_SLOTS) {
        assert.ok(rig.socketGroups[slot], `${def.id} missing socket ${slot}`);
      }
      assert.ok(countMeshes(rig.root) >= 12, `${def.id} should be composite (>=12 meshes), got ${countMeshes(rig.root)}`);
      assert.ok(rig.thrusterPlumes.length >= 2, `${def.id} should expose thruster plumes`);
      assert.doesNotThrow(() => rig.dispose(), `${def.id} dispose failed`);
    }
  });

  it('grounds White Base, Musai, Ball, Zaku I, and Pilots cleanly at y = 0', () => {
    const groundedIds = ['eff_white_base', 'zeon_musai', 'eff_ball', 'zeon_zaku_i', 'eff_pilot', 'zeon_pilot'];
    for (const id of groundedIds) {
      const rig = buildGundamUnitRig(GUNDAM_UNITS[id]);
      for (const p of rig.thrusterPlumes) p.visible = false;
      rig.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rig.root);
      assert.ok(Math.abs(box.min.y) < 0.25, `${id} should sit near y=0, got min.y=${box.min.y}`);
      rig.dispose();
    }
  });

  it('gives White Base 4 engine plumes and Zaku I a mono-eye track without external cables', () => {
    const wb = buildGundamUnitRig(GUNDAM_UNITS.eff_white_base);
    assert.equal(wb.thrusterPlumes.length, 4);
    wb.dispose();

    const z1 = buildGundamUnitRig(GUNDAM_UNITS.zeon_zaku_i);
    assert.ok(z1.monoEyeTrack);
    z1.dispose();
  });

  it('gives White Base and Musai tactical carrier length (>=115m) and hollow MS launch bays', () => {
    const measure = (id: string) => {
      const rig = buildGundamUnitRig(GUNDAM_UNITS[id]);
      for (const p of rig.thrusterPlumes) p.visible = false;
      rig.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rig.root);
      const size = new THREE.Vector3();
      box.getSize(size);
      return { rig, size, box };
    };

    const rx = measure('eff_rx78_2');
    const gm = measure('eff_gm');
    const cf = measure('eff_core_fighter');
    const zaku2 = measure('zeon_zaku_ii');
    const charZ = measure('zeon_char_zaku');
    const gouf = measure('zeon_gouf');
    const wb = measure('eff_white_base');
    const musai = measure('zeon_musai');

    // Core Fighter must match ~1:1 anime scale (narrower than RX-78-2's 9.9m width)
    assert.ok(cf.size.x < rx.size.x, `Core Fighter wingspan (${cf.size.x.toFixed(2)}m) should be < RX-78-2 width (${rx.size.x.toFixed(2)}m)`);
    assert.ok(cf.size.z >= 7.8 && cf.size.z <= 9.6, `Core Fighter length (${cf.size.z.toFixed(2)}m) should be ~8.6m`);

    // Carriers must command RTS overview (>= 115m length)
    assert.ok(wb.size.z >= 115, `White Base length (${wb.size.z.toFixed(1)}m) should be >= 115m`);
    assert.ok(musai.size.z >= 115, `Musai length (${musai.size.z.toFixed(1)}m) should be >= 115m`);

    // White Base: 2 hollow forward catapult bays clearing RX-78-2, GM, and Core Fighter
    assert.equal(wb.rig.launchBayAnchors?.length, 2);
    assert.ok(wb.rig.launchBayClearance);
    for (const ms of [rx, gm, cf]) {
      assert.ok(wb.rig.launchBayClearance.widthM > ms.size.x, `WB bay width must clear ${ms.rig.unitId}`);
      assert.ok(wb.rig.launchBayClearance.heightM > ms.size.y, `WB bay height must clear ${ms.rig.unitId}`);
      assert.ok(wb.rig.launchBayClearance.lengthM > ms.size.z * 2, `WB bay length must fit catapult run for ${ms.rig.unitId}`);
    }

    // Musai: hollow ventral bay clearing Zaku II, Char's Zaku II (20.2m w/ horn), and Gouf (14.2m wide)
    assert.ok((musai.rig.launchBayAnchors?.length ?? 0) >= 1);
    assert.ok(musai.rig.launchBayClearance);
    for (const ms of [zaku2, charZ, gouf]) {
      assert.ok(musai.rig.launchBayClearance.widthM > ms.size.x, `Musai bay width must clear ${ms.rig.unitId} (${ms.size.x.toFixed(1)}m)`);
      assert.ok(musai.rig.launchBayClearance.heightM > ms.size.y, `Musai bay height must clear ${ms.rig.unitId} (${ms.size.y.toFixed(1)}m)`);
    }

    for (const m of [rx, gm, cf, zaku2, charZ, gouf, wb, musai]) m.rig.dispose();
  });
});
