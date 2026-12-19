import * as THREE from 'three';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createOrbitalParticleHalo,
} from './finale3DTextures';

/**
 * RYOMEN SUKUNA — Four-armed King of Curses with pale tattooed torso, crimson hakama,
 * floating spiked Malevolent Shrine halo ring, and blazing Cleave slash aura.
 */
export function buildSukunaRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'SukunaRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const skinTex = createBrushedArmorTextures(256, {
    baseHex: '#f1c6b8',
    streakAlpha: 0.14,
    moltenVeins: true,
    veinHex: '#1e1b24',
    repeatX: 2,
    repeatY: 2,
    seed: 601,
  });
  const robeTex = createBrushedArmorTextures(256, {
    baseHex: '#f8fafc',
    streakAlpha: 0.16,
    repeatX: 2,
    repeatY: 3,
    seed: 602,
  });

  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: skinTex.map,
      roughnessMap: skinTex.roughnessMap,
      normalMap: skinTex.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.62,
      metalness: 0.08,
      emissive: 0x450a0a,
      emissiveIntensity: 0.12,
    }),
  );
  const kimonoMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: robeTex.map,
      roughnessMap: robeTex.roughnessMap,
      roughness: 0.84,
      metalness: 0.06,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.08,
    }),
  );
  const sashMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.72,
      metalness: 0.18,
      emissive: 0x450a0a,
      emissiveIntensity: 0.16,
    }),
  );
  const hairMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.56,
      metalness: 0.1,
      emissive: 0x9d174d,
      emissiveIntensity: 0.18,
    }),
  );
  const curseMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfecaca,
      roughness: 0.18,
      metalness: 0.25,
      emissive: 0xdc2626,
      emissiveIntensity: 1.75,
    }),
  );
  const shrineMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.42,
      metalness: 0.65,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
    }),
  );

  root.add(createContactShadowMesh(1.16, 0.5));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CursedTorso';
  bodyPivot.position.set(0, 1.38, 0);
  root.add(bodyPivot);

  // Muscular torso with beveled contour
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.28, -0.44);
  chestShape.lineTo(-0.46, 0.22);
  chestShape.lineTo(-0.34, 0.52);
  chestShape.lineTo(0.34, 0.52);
  chestShape.lineTo(0.46, 0.22);
  chestShape.lineTo(0.28, -0.44);
  chestShape.closePath();
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  chestGeo.center();
  bodyPivot.add(new THREE.Mesh(chestGeo, skinMat));

  // Open kimono lapels draped over shoulders
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, 0.38), kimonoMat);
    lapel.position.set(side * 0.34, 0.06, 0.04);
    lapel.rotation.z = side * -0.14;
    bodyPivot.add(lapel);
  }
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.22, 12), sashMat);
  obi.position.set(0, -0.44, 0);
  bodyPivot.add(obi);

  // Dark flowing hakama pants
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.94, 10), sashMat);
    leg.position.set(side * 0.22, -0.92, 0);
    bodyPivot.add(leg);
  }

  // Head with spiked salmon hair & four glowing crimson eyes
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadMask';
  headGroup.position.set(0, 0.78, 0.04);
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat));
  // Four eyes (two primary + two lower)
  for (const side of [-1, 1]) {
    const eyeTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.04), curseMat);
    eyeTop.position.set(side * 0.095, 0.05, 0.23);
    headGroup.add(eyeTop);
    const eyeLow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.026, 0.04), curseMat);
    eyeLow.position.set(side * 0.11, -0.02, 0.225);
    headGroup.add(eyeLow);
  }
  // Spiky crown hair tufts
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 5), hairMat);
    spike.position.set(Math.sin(a) * 0.16, 0.2, Math.cos(a) * 0.12 - 0.04);
    spike.rotation.z = -Math.sin(a) * 0.55;
    spike.rotation.x = Math.cos(a) * 0.35 - 0.22;
    headGroup.add(spike);
  }
  bodyPivot.add(headGroup);

  // Signature 4-arm hierarchy
  const upperArms: THREE.Group[] = [];
  const lowerArms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const up = new THREE.Group();
    up.position.set(side * 0.54, 0.34, 0.04);
    const upMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.5, 6, 8), skinMat);
    upMesh.position.y = -0.26;
    up.add(upMesh);
    const cuffUp = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 12), sashMat);
    cuffUp.rotation.x = Math.PI / 2;
    cuffUp.position.y = -0.46;
    up.add(cuffUp);
    bodyPivot.add(up);
    upperArms.push(up);

    const low = new THREE.Group();
    low.position.set(side * 0.48, -0.08, 0.08);
    const lowMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.44, 6, 8), skinMat);
    lowMesh.position.y = -0.22;
    low.add(lowMesh);
    const clawGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), curseMat);
    clawGlow.position.set(0, -0.5, 0.05);
    low.add(clawGlow);
    bodyPivot.add(low);
    lowerArms.push(low);
  }

  // Floating Malevolent Shrine Torii ring behind Sukuna
  const shrineRing = new THREE.Group();
  shrineRing.name = 'ShrineRing';
  shrineRing.position.set(0, 0.42, -0.56);
  shrineRing.add(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 8, 36), shrineMat));
  const toriiTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.12), shrineMat);
  toriiTop.position.y = 0.88;
  shrineRing.add(toriiTop);
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.35, 8), shrineMat);
    pillar.position.set(side * 0.72, 0.18, 0);
    shrineRing.add(pillar);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), curseMat);
    rune.position.set(Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0);
    shrineRing.add(rune);
  }
  bodyPivot.add(shrineRing);

  // Floating crimson Cleave slash blade
  const cleaveArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.032, 6, 20, Math.PI * 0.65),
    curseMat,
  );
  cleaveArc.name = 'CleaveArc';
  cleaveArc.position.set(0.32, 0.25, 0.42);
  cleaveArc.rotation.z = -0.6;
  bodyPivot.add(cleaveArc);

  const halo = createOrbitalParticleHalo({
    count: 48,
    colorHex: 0xef4444,
    radius: 1.24,
    height: 2.85,
    size: 0.15,
    riseSpeed: 0.56,
    seed: 609,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'jjk_boss_sukuna',
    root,
    naturalHeight: 3.1,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.28 : -0.28, 8, dt);
      root.rotation.y = curYaw;

      const hover = clip === 'windup' ? 0.14 : clip === 'stagger' ? -0.2 : Math.sin(elapsed * 2.3) * 0.05;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.38 + hover, 8, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' ? 0.22 : clip === 'slam' ? 0.4 : clip === 'hitstun' ? -0.2 : 0.04,
        9,
        dt,
      );

      const upTarget = clip === 'windup' ? -1.1 : clip === 'attack' ? 0.55 : clip === 'slam' ? 1.15 : Math.sin(elapsed * 2.2) * 0.12;
      const lowTarget = clip === 'windup' ? -0.75 : clip === 'attack' ? 0.85 : Math.cos(elapsed * 2.6) * 0.15;
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1;
        upperArms[i].rotation.x = THREE.MathUtils.damp(upperArms[i].rotation.x, upTarget, 10, dt);
        upperArms[i].rotation.z = THREE.MathUtils.damp(upperArms[i].rotation.z, s * (clip === 'windup' ? 0.35 : 0.14), 9, dt);
        lowerArms[i].rotation.x = THREE.MathUtils.damp(lowerArms[i].rotation.x, lowTarget, 10, dt);
      }

      shrineRing.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 1.45 : 0.22 + rage * 0.5);
      cleaveArc.visible = clip === 'attack' || clip === 'slam' || clip === 'windup' || rage > 0.35;
      cleaveArc.rotation.z += dt * (clip === 'attack' ? 11 : 4.2);
      cleaveArc.scale.setScalar(clip === 'slam' ? 1.35 : clip === 'attack' ? 1.15 : 0.85);
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * THE HOLLOW KNIGHT — Towering cracked porcelain vessel with twin curved horns,
 * tattered slate cloak, long slender Nailblade, and orange Infection pustule core.
 */
export function buildHollowKnightRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'HollowKnightRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const cloakTex = createBrushedArmorTextures(256, {
    baseHex: '#1e293b',
    streakAlpha: 0.18,
    repeatX: 2,
    repeatY: 3,
    seed: 701,
  });
  const maskTex = createBrushedArmorTextures(256, {
    baseHex: '#f1f5f9',
    streakAlpha: 0.12,
    seed: 702,
  });

  const maskMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: maskTex.map,
      roughnessMap: maskTex.roughnessMap,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      emissive: 0x1e293b,
      emissiveIntensity: 0.08,
    }),
  );
  const cloakMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cloakTex.map,
      roughnessMap: cloakTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.06,
      emissive: 0x0f172a,
      emissiveIntensity: 0.1,
      side: THREE.DoubleSide,
    }),
  );
  const nailMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.92,
      emissive: 0x334155,
      emissiveIntensity: 0.1,
    }),
  );
  const voidMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.92,
      metalness: 0.05,
      emissive: 0x09090b,
      emissiveIntensity: 0.05,
    }),
  );
  const infectionMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.18,
      metalness: 0.12,
      emissive: 0xf97316,
      emissiveIntensity: 1.8,
    }),
  );

  root.add(createContactShadowMesh(1.06, 0.5));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CloakShell';
  bodyPivot.position.set(0, 1.48, 0);
  root.add(bodyPivot);

  // Tall draped bell-cloak silhouette
  const cloakCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.9, 10, 1, true), cloakMat);
  cloakCone.position.set(0, -0.46, 0);
  bodyPivot.add(cloakCone);

  // Inner dark void core + slender legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.9, 8), voidMat);
    leg.position.set(side * 0.14, -1.04, 0.04);
    bodyPivot.add(leg);
  }

  // Infection Heart Core (pulses brightly in Phase II)
  const coreGroup = new THREE.Group();
  coreGroup.name = 'InfectionCore';
  coreGroup.position.set(0, 0.06, 0.2);
  coreGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), infectionMat));
  for (let i = 0; i < 4; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), infectionMat);
    orb.position.set(Math.cos(i * 1.57) * 0.22, Math.sin(i * 1.57) * 0.2, 0.06);
    coreGroup.add(orb);
  }
  bodyPivot.add(coreGroup);

  // Iconic horned porcelain vessel mask
  const maskGroup = new THREE.Group();
  maskGroup.name = 'VesselMask';
  maskGroup.position.set(0, 0.72, 0.06);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), maskMat);
  face.scale.set(0.92, 1.18, 0.78);
  maskGroup.add(face);
  for (const side of [-1, 1]) {
    // Deep empty eye sockets glowing faintly with orange infection
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), voidMat);
    eye.scale.set(0.8, 1.15, 0.5);
    eye.position.set(side * 0.11, -0.02, 0.2);
    maskGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), infectionMat);
    pupil.position.set(side * 0.11, -0.02, 0.225);
    maskGroup.add(pupil);

    // Tall curved insectoid horns
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.24, -0.02),
      new THREE.Vector3(side * 0.28, 0.62, 0.04),
      new THREE.Vector3(side * 0.16, 0.98, 0.08),
    ]);
    maskGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.055, 8, false), maskMat));
  }
  bodyPivot.add(maskGroup);

  // Slender right arm wielding the monumental Nailblade
  const nailPivot = new THREE.Group();
  nailPivot.name = 'NailBlade';
  nailPivot.position.set(0.56, 0.24, 0.14);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.5, 8), voidMat);
  nailPivot.add(hilt);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.09), nailMat);
  guard.position.y = 0.24;
  nailPivot.add(guard);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 2.25, 4), nailMat);
  blade.scale.set(1.0, 1.0, 0.34);
  blade.position.y = 1.36;
  nailPivot.add(blade);
  bodyPivot.add(nailPivot);

  const halo = createOrbitalParticleHalo({
    count: 42,
    colorHex: 0xfb923c,
    radius: 1.08,
    height: 3.1,
    size: 0.14,
    riseSpeed: 0.42,
    seed: 709,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'hk_boss_hollow_knight',
    root,
    naturalHeight: 3.45,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.34 : -0.34, 7.5, dt);
      root.rotation.y = curYaw;

      const hover = clip === 'stagger' ? -0.26 : Math.sin(elapsed * 2.0) * 0.05;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.48 + hover, 8, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' ? 0.3 : clip === 'slam' ? 0.52 : clip === 'hitstun' ? -0.22 : 0.06,
        9,
        dt,
      );

      let nz = -0.45 + Math.sin(elapsed * 1.9) * 0.06;
      let nx = 0.25;
      if (clip === 'windup') {
        nz = -1.35;
        nx = -0.5;
      } else if (clip === 'attack') {
        nz = 0.95;
        nx = 1.25;
      } else if (clip === 'slam') {
        nz = 0.05;
        nx = 1.6;
      } else if (clip === 'stagger') {
        nz = -0.15;
        nx = 0.72;
      }
      nailPivot.rotation.z = THREE.MathUtils.damp(nailPivot.rotation.z, nz, 11, dt);
      nailPivot.rotation.x = THREE.MathUtils.damp(nailPivot.rotation.x, nx, 11, dt);

      // Infection core flares up drastically below 50% HP
      coreGroup.scale.setScalar(0.65 + rage * 0.95 + Math.sin(elapsed * (4.5 + rage * 5)) * 0.12);
      coreGroup.visible = rage > 0.02 || clip === 'windup' || clip === 'stagger';
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * METAL SONIC — Aerodynamic cobalt-chrome android hedgehog with glowing amber visor,
 * jet-turbine chest intake, swept triangular tail fins, and overdrive exhaust plume.
 */
export function buildMetalSonicRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'MetalSonicRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const cobaltTex = createBrushedArmorTextures(256, {
    baseHex: '#1d4ed8',
    streakAlpha: 0.24,
    seed: 801,
  });

  const cobaltMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: cobaltTex.map,
      roughnessMap: cobaltTex.roughnessMap,
      normalMap: cobaltTex.normalMap,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.18,
    }),
  );
  const chromeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.18,
      metalness: 0.96,
      emissive: 0x1e293b,
      emissiveIntensity: 0.08,
    }),
  );
  const crimsonMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.26,
      metalness: 0.72,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.2,
    }),
  );
  const goldMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x854d0e,
      emissiveIntensity: 0.18,
    }),
  );
  const visorMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.12,
      metalness: 0.25,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.9,
    }),
  );
  const jetMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.14,
      metalness: 0.1,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.9,
    }),
  );

  root.add(createContactShadowMesh(0.95, 0.42));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'JetCore';
  bodyPivot.position.set(0, 1.38, 0);
  root.add(bodyPivot);

  // Sleek tapered chassis torso with golden-trimmed chest turbine
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), cobaltMat);
  torso.scale.set(0.92, 1.08, 0.88);
  bodyPivot.add(torso);
  const turbineRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 18), goldMat);
  turbineRim.position.set(0, 0.05, 0.34);
  bodyPivot.add(turbineRim);
  const turbineCore = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), visorMat);
  turbineCore.rotation.x = Math.PI / 2;
  turbineCore.position.set(0, 0.05, 0.33);
  bodyPivot.add(turbineCore);

  // Back overdrive thruster nozzle + cone flare
  const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.36, 12), chromeMat);
  thruster.rotation.x = Math.PI / 2;
  thruster.position.set(0, 0.08, -0.44);
  bodyPivot.add(thruster);
  const jetFlame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.92, 12), jetMat);
  jetFlame.name = 'OverdriveThruster';
  jetFlame.rotation.x = -Math.PI / 2;
  jetFlame.position.set(0, 0.08, -1.04);
  bodyPivot.add(jetFlame);

  // Robotic head with black visor, red optic eyes, and 3 swept metal quills
  const headGroup = new THREE.Group();
  headGroup.name = 'OpticVisor';
  headGroup.position.set(0, 0.72, 0.06);
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), cobaltMat));
  const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), chromeMat);
  facePlate.position.set(0, -0.02, 0.24);
  headGroup.add(facePlate);
  const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 8), chromeMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.14, 0.36);
  headGroup.add(muzzle);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.06), visorMat);
    eye.position.set(side * 0.12, 0.04, 0.34);
    eye.rotation.z = side * -0.18;
    headGroup.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), cobaltMat);
    ear.position.set(side * 0.22, 0.34, -0.02);
    ear.rotation.z = side * -0.35;
    headGroup.add(ear);
  }
  // 3 swept aerodynamic quills
  for (let i = -1; i <= 1; i++) {
    const quill = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.78, 5), cobaltMat);
    quill.position.set(i * 0.24, 0.14 - Math.abs(i) * 0.06, -0.46);
    quill.rotation.x = -1.25;
    quill.rotation.z = i * -0.22;
    headGroup.add(quill);
  }
  bodyPivot.add(headGroup);

  // Articulated arms & crimson overdrive jets/boots
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.48, 0.18, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 8), chromeMat);
    upper.position.y = -0.22;
    arm.add(upper);
    const gauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), cobaltMat);
    gauntlet.position.y = -0.46;
    arm.add(gauntlet);
    bodyPivot.add(arm);
    arms.push(arm);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.68, 8), chromeMat);
    leg.position.set(side * 0.2, -0.68, 0);
    bodyPivot.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.44), crimsonMat);
    boot.position.set(side * 0.2, -1.04, 0.12);
    bodyPivot.add(boot);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.18), goldMat);
    stripe.position.set(side * 0.2, -1.0, 0.12);
    bodyPivot.add(stripe);
  }

  const halo = createOrbitalParticleHalo({
    count: 42,
    colorHex: 0x38bdf8,
    radius: 0.96,
    height: 2.6,
    size: 0.15,
    riseSpeed: 0.68,
    seed: 809,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'sg_boss_metal_sonic',
    root,
    naturalHeight: 2.8,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.36 : -0.36, 9, dt);
      root.rotation.y = curYaw;

      const hover = clip === 'slam' ? -0.22 : Math.sin(elapsed * 4.2) * 0.12;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.38 + hover, 10, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' ? 0.68 : clip === 'slam' ? 0.95 : clip === 'windup' ? -0.22 : clip === 'hitstun' ? -0.3 : 0.22,
        10,
        dt,
      );

      const armPose = clip === 'attack' ? -0.95 : clip === 'windup' ? 0.65 : Math.sin(elapsed * 3.8) * 0.14;
      arms[0].rotation.x = THREE.MathUtils.damp(arms[0].rotation.x, armPose, 11, dt);
      arms[1].rotation.x = THREE.MathUtils.damp(arms[1].rotation.x, armPose, 11, dt);

      const thrustScale = clip === 'attack' || clip === 'slam' ? 1.55 + Math.sin(elapsed * 28) * 0.22 : 0.72 + rage * 0.45 + Math.sin(elapsed * 16) * 0.12;
      jetFlame.scale.set(1, thrustScale, 1);
      turbineCore.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 14 : 4);
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
