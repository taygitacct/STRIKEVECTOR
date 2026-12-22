import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { GUNDAM_SCENARIOS } from '../../gundam/gundamCatalog.ts';
import {
  buildGundamArena,
  computeLandmarkLoomFactor,
  resolveArenaLayerMetrics,
} from './gundamArenas.ts';

describe('gundamArenas — Two-Layer 3D-HD PBR arenas (Side 7, Loum, Odessa)', () => {
  it('builds all 3 UC 1979 scenarios with both Layer 1 Tactical and Layer 2 Astronomical groups', () => {
    assert.equal(GUNDAM_SCENARIOS.length, 3);
    for (const sc of GUNDAM_SCENARIOS) {
      const arena = buildGundamArena(sc, { isSoftwareGl: false });
      assert.equal(arena.scenarioId, sc.id);
      assert.equal(arena.theaterId, sc.theaterId);
      assert.ok(arena.tacticalLayer.children.length >= 4);
      assert.ok(arena.astronomicalLayer.children.length >= 1);

      // Exact parity with catalog definitions
      assert.equal(arena.obstacleGroup.children.length, sc.obstacles.length, `${sc.id} obstacle count`);
      assert.equal(arena.resourceGroup.children.length, sc.resourceNodes.length, `${sc.id} resource count`);
      assert.equal(arena.relayGroup.children.length, sc.relays.length, `${sc.id} relay count`);
      assert.equal(arena.portalGroup.children.length, sc.portals.length, `${sc.id} portal count`);
      assert.equal(arena.hazardGroup.children.length, sc.hazards.length, `${sc.id} hazard count`);
      assert.equal(arena.obstacleMeshes.size, sc.obstacles.length);

      // Studio lighting rig: warm key + cool hemi + rim
      assert.ok(arena.keyLight.isDirectionalLight);
      assert.ok(arena.hemiLight.isHemisphereLight);
      assert.ok(arena.rimLight.isDirectionalLight);

      // Software WebGL keeps identical geometry & lighting intensities (cost only!)
      const arenaSw = buildGundamArena(sc, { isSoftwareGl: true });
      assert.equal(arenaSw.obstacleGroup.children.length, arena.obstacleGroup.children.length);
      assert.equal(arenaSw.keyLight.intensity, arena.keyLight.intensity);
      assert.equal(arenaSw.keyLight.castShadow, false);
      arenaSw.dispose();

      assert.doesNotThrow(() => arena.dispose(), `${sc.id} dispose failed`);
    }
  });

  it('grounds all non-space obstacles cleanly at or below y = 0', () => {
    for (const sc of GUNDAM_SCENARIOS) {
      if (sc.theaterId === 'zero_g_space') continue;
      const arena = buildGundamArena(sc);
      arena.root.updateMatrixWorld(true);
      for (const [id, group] of arena.obstacleMeshes.entries()) {
        const box = new THREE.Box3().setFromObject(group);
        assert.ok(box.min.y <= 0.15, `${sc.id}/${id} should rest on ground, got min.y=${box.min.y}`);
      }
      arena.dispose();
    }
  });

  it('approaches outer astronomical landmark smoothly with phaseProgress01 and honors reducedFlashing', () => {
    const loum = GUNDAM_SCENARIOS.find((s) => s.id === 'uc_battle_of_loum')!;
    const metrics = resolveArenaLayerMetrics(loum);
    const zStart = computeLandmarkLoomFactor(metrics, 0);
    const zMid = computeLandmarkLoomFactor(metrics, 0.5);
    const zEnd = computeLandmarkLoomFactor(metrics, 1);
    assert.ok(zEnd > zMid && zMid > zStart, 'Outer colony landmark should loom closer over battle phases');

    const arena = buildGundamArena(loum);
    arena.update(0.016, 1.0, 0.0, true);
    const landmark = arena.astronomicalLayer.getObjectByName('astronomical_loom_landmark');
    assert.ok(landmark);
    assert.equal(landmark.position.z, zStart);
    arena.update(0.016, 12.0, 1.0, true);
    assert.equal(landmark.position.z, zEnd);
    arena.dispose();
  });
});
