import * as THREE from 'three';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createOrbitalParticleHalo,
} from './finale3DTextures';

/**
 * FRIEZA (100% FINAL FORM) — Glossy alabaster bio-armor with clearcoat violet
 * carapace domes, articulated segmented whip-tail, hovering stance, and death-beam halo.
 */
export function buildFriezaRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'FriezaRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const bioTex = createBrushedArmorTextures(256, {
    baseHex: '#f1f5f9',
    streakAlpha: 0.12,
    repeatX: 2,
    repeatY: 2,
    seed: 701,
  });

  const whiteArmorMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: bioTex.map,
      roughnessMap: bioTex.roughnessMap,
      normalMap: bioTex.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.34,
      metalness: 0.12,
      clearcoat: 0.48,
      clearcoatRoughness: 0.22,
      emissive: 0x3b0764,
      emissiveIntensity: 0.1,
    }),
  );

  const violetDomeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x6d28d9,
      roughness: 0.16,
      metalness: 0.28,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      emissive: 0x581c87,
      emissiveIntensity: 0.35,
    }),
  );

  const kiMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xf5d0fe,
      roughness: 0.15,
      metalness: 0.2,
      emissive: 0xd946ef,
      emissiveIntensity: 1.7,
    }),
  );

  const eyeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfecaca,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0xef4444,
      emissiveIntensity: 1.4,
    }),
  );

  root.add(createContactShadowMesh(0.95, 0.42));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'BioArmorTorso';
  bodyPivot.position.set(0, 1.46, 0);
  root.add(bodyPivot);

  // Broad muscular 100% form sculpted chest
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.24, -0.38);
  chestShape.lineTo(-0.48, 0.22);
  chestShape.lineTo(-0.36, 0.48);
  chestShape.lineTo(0.36, 0.48);
  chestShape.lineTo(0.48, 0.22);
  chestShape.lineTo(0.24, -0.38);
  chestShape.closePath();
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  chestGeo.center();
  bodyPivot.add(new THREE.Mesh(chestGeo, whiteArmorMat));

  // Glossy violet chest dome core
  const chestDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
    violetDomeMat,
  );
  chestDome.rotation.x = Math.PI * 0.5;
  chestDome.scale.set(1.12, 0.92, 0.72);
  chestDome.position.set(0, 0.12, 0.16);
  bodyPivot.add(chestDome);

  // Sculpted purple hip/waist band + hovering legs
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.2, 12), violetDomeMat);
  pelvis.position.set(0, -0.38, 0);
  bodyPivot.add(pelvis);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.54, 6, 10), whiteArmorMat);
    leg.position.set(side * 0.21, -0.78, side === 1 ? 0.08 : -0.05);
    leg.rotation.x = side === 1 ? 0.24 : -0.14;
    leg.rotation.z = side * -0.08;
    bodyPivot.add(leg);

    const shinGem = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 4, 8), violetDomeMat);
    shinGem.position.set(side * 0.21, -0.96, 0.12);
    bodyPivot.add(shinGem);
  }

  // Head + glossy violet cranium dome + fierce red eyes + ear ridges
  const headGroup = new THREE.Group();
  headGroup.name = 'CranialDome';
  headGroup.position.set(0, 0.76, 0.02);
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), whiteArmorMat));

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    violetDomeMat,
  );
  crown.position.set(0, 0.04, -0.02);
  crown.scale.set(0.95, 1.05, 1.08);
  headGroup.add(crown);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.036, 0.04), eyeMat);
    eye.position.set(side * 0.095, 0.01, 0.215);
    eye.rotation.z = side * -0.22;
    headGroup.add(eye);

    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 10), violetDomeMat);
    ear.rotation.z = Math.PI * 0.5;
    ear.position.set(side * 0.24, 0, 0);
    headGroup.add(ear);
  }
  bodyPivot.add(headGroup);

  // Articulated shoulders & arms with violet bracers
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.52, 0.34, 0);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), violetDomeMat);
    pauldron.scale.set(1.05, 0.85, 0.95);
    armPivot.add(pauldron);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.32, 6, 10), whiteArmorMat);
    upper.position.set(side * 0.14, -0.24, 0.05);
    upper.rotation.z = side * -0.24;
    armPivot.add(upper);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 6, 10), violetDomeMat);
    forearm.position.set(side * 0.2, -0.52, 0.22);
    forearm.rotation.x = 0.65;
    armPivot.add(forearm);

    bodyPivot.add(armPivot);
    arms.push(armPivot);
  }

  // Signature blazing Death Ball orb held near right hand during windup/attack/slam
  const orbGroup = new THREE.Group();
  orbGroup.name = 'DeathBallOrb';
  orbGroup.position.set(0.68, 0.62, 0.42);
  const orbCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), kiMat);
  orbGroup.add(orbCore);
  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 28), eyeMat);
  orbRing.rotation.x = Math.PI * 0.38;
  orbGroup.add(orbRing);
  bodyPivot.add(orbGroup);

  // Articulated curved whip-tail
  const tailPivot = new THREE.Group();
  tailPivot.name = 'TailRoot';
  tailPivot.position.set(0, -0.34, -0.2);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.22, -0.58),
    new THREE.Vector3(0.45, -0.08, -1.04),
    new THREE.Vector3(0.76, 0.28, -0.82),
    new THREE.Vector3(0.62, 0.56, -0.45),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 22, 0.078, 10, false), whiteArmorMat);
  tailPivot.add(tailMesh);
  bodyPivot.add(tailPivot);

  const auraHalo = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.024, 8, 42), kiMat);
  auraHalo.position.set(0, 0.14, -0.36);
  bodyPivot.add(auraHalo);

  const friezaParticles = createOrbitalParticleHalo({
    count: 42,
    colorHex: 0xe879f9,
    radius: 1.05,
    height: 2.95,
    size: 0.15,
    riseSpeed: 0.56,
    seed: 709,
  });
  root.add(friezaParticles.points);

  let curYaw = 0;

  return {
    id: 'db_boss_frieza',
    root,
    naturalHeight: 2.95,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.34 : -0.34, 7.5, dt);
      root.rotation.y = curYaw;

      const hover =
        clip === 'slam' ? -0.26 : clip === 'windup' ? 0.26 : Math.sin(elapsed * 2.6) * 0.1;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.46 + hover, 8, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' ? 0.22 : clip === 'slam' ? 0.42 : clip === 'hitstun' ? -0.28 : 0.05,
        9,
        dt,
      );

      for (let i = 0; i < arms.length; i++) {
        const s = i === 0 ? -1 : 1;
        const raise =
          clip === 'windup'
            ? -1.45
            : clip === 'slam'
              ? 0.85
              : clip === 'attack'
                ? -0.62
                : Math.sin(elapsed * 2.2 + i) * 0.1;
        arms[i].rotation.x = THREE.MathUtils.damp(arms[i].rotation.x, raise, 10, dt);
        arms[i].rotation.z = THREE.MathUtils.damp(arms[i].rotation.z, s * (clip === 'windup' ? 0.35 : 0.12), 9, dt);
      }

      const orbScale =
        clip === 'windup' ? 1.48 + Math.sin(elapsed * 18) * 0.12 : clip === 'attack' || clip === 'slam' ? 1.25 : 0.48;
      const curScale = THREE.MathUtils.damp(orbGroup.scale.x, orbScale, 10, dt);
      orbGroup.scale.setScalar(curScale);
      orbRing.rotation.z += dt * 3.8;

      tailPivot.rotation.y = Math.sin(elapsed * 2.8) * 0.22;
      tailPivot.rotation.x = Math.cos(elapsed * 2.1) * 0.12;
      auraHalo.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 2.6 : 0.7);
      friezaParticles.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * DR. IVO EGGMAN — Iconic Egg Mobile hovering fortress with glossy crimson dome hull,
 * hazard-striped trim band, twin cannon pods, brass thruster, and spectacled Eggman bust.
 */
export function buildEggmanRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'EggmanRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const hullTex = createBrushedArmorTextures(256, {
    baseHex: '#dc2626',
    streakAlpha: 0.2,
    repeatX: 2,
    repeatY: 2,
    seed: 711,
  });

  const hullMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: hullTex.map,
      roughnessMap: hullTex.roughnessMap,
      normalMap: hullTex.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.26,
      metalness: 0.68,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      emissive: 0x450a0a,
      emissiveIntensity: 0.18,
    }),
  );

  const darkSteelMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.54,
      metalness: 0.85,
      emissive: 0x0f172a,
      emissiveIntensity: 0.08,
    }),
  );

  const brassMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.34,
      metalness: 0.8,
      emissive: 0x713f12,
      emissiveIntensity: 0.14,
    }),
  );

  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfcd5b5,
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0x451a03,
      emissiveIntensity: 0.05,
    }),
  );

  const mustacheMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.82,
      metalness: 0.04,
      emissive: 0x451a03,
      emissiveIntensity: 0.06,
    }),
  );

  const glassMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
    }),
  );

  const thrusterMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.2,
      metalness: 0.2,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.75,
    }),
  );

  root.add(createContactShadowMesh(1.32, 0.48));

  const podPivot = new THREE.Group();
  podPivot.name = 'EggMobileHull';
  podPivot.position.set(0, 1.38, 0);
  root.add(podPivot);

  // Lower crimson armored Egg-bowl
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 24, 14, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56),
    hullMat,
  );
  bowl.scale.set(1.06, 0.92, 1.0);
  podPivot.add(bowl);

  // Brass-yellow Equatorial rim collar
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.075, 10, 32), brassMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.12;
  podPivot.add(rim);

  // Dark steel inner cockpit base
  const seatDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.72, 0.16, 20), darkSteelMat);
  seatDeck.position.y = 0.08;
  podPivot.add(seatDeck);

  // Bottom glowing turbine thruster
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.26, 16), darkSteelMat);
  nozzle.position.y = -0.86;
  podPivot.add(nozzle);
  const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 12), thrusterMat);
  flameCone.rotation.x = Math.PI;
  flameCone.position.y = -1.16;
  podPivot.add(flameCone);

  // Eggman bust inside cockpit
  const pilotGroup = new THREE.Group();
  pilotGroup.name = 'EggmanPilot';
  pilotGroup.position.set(0, 0.42, -0.02);

  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.52, 14), hullMat);
  pilotGroup.add(jacket);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), brassMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 0.24;
  pilotGroup.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), skinMat);
  head.position.set(0, 0.52, 0.04);
  pilotGroup.add(head);

  // Signature pince-nez glowing cyan-white spectacles
  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12), glassMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(side * 0.095, 0.55, 0.27);
    pilotGroup.add(lens);

    // Sweeping handlebar mustache halves
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.02, 0.44, 0.28),
      new THREE.Vector3(side * 0.24, 0.42, 0.34),
      new THREE.Vector3(side * 0.48, 0.47, 0.22),
      new THREE.Vector3(side * 0.58, 0.38, 0.08),
    ]);
    const stache = new THREE.Mesh(new THREE.TubeGeometry(mCurve, 12, 0.068, 8, false), mustacheMat);
    pilotGroup.add(stache);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), hullMat);
  nose.position.set(0, 0.49, 0.31);
  pilotGroup.add(nose);
  podPivot.add(pilotGroup);

  // Translucent cyan forward windshield dome
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 18, 12, Math.PI * 0.1, Math.PI * 0.8, 0, Math.PI * 0.5),
    glassMat,
  );
  canopy.position.set(0, 0.18, 0.12);
  canopy.rotation.y = Math.PI * 0.05;
  podPivot.add(canopy);

  // Twin articulated side laser/wrecking cannon arms
  const cannons: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const cPivot = new THREE.Group();
    cPivot.name = side === -1 ? 'LeftCannon' : 'RightCannon';
    cPivot.position.set(side * 1.04, -0.02, 0.08);

    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.38), darkSteelMat);
    cPivot.add(mount);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 12), darkSteelMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(side * 0.04, 0, 0.48);
    cPivot.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 8, 16), thrusterMat);
    muzzle.position.set(side * 0.04, 0, 0.84);
    cPivot.add(muzzle);

    podPivot.add(cPivot);
    cannons.push(cPivot);
  }

  const sparks = createOrbitalParticleHalo({
    count: 34,
    colorHex: 0xfbbf24,
    radius: 1.32,
    height: 2.55,
    size: 0.14,
    riseSpeed: 0.42,
    seed: 719,
  });
  root.add(sparks.points);

  let curYaw = 0;

  return {
    id: 'sg_boss_eggman',
    root,
    naturalHeight: 2.65,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.32 : -0.32, 7, dt);
      root.rotation.y = curYaw;

      const hover =
        clip === 'slam' ? -0.34 : clip === 'windup' ? 0.24 : Math.sin(elapsed * 2.5) * 0.1;
      podPivot.position.y = THREE.MathUtils.damp(podPivot.position.y, 1.38 + hover, 8, dt);
      podPivot.rotation.x = THREE.MathUtils.damp(
        podPivot.rotation.x,
        clip === 'attack' ? 0.18 : clip === 'slam' ? 0.38 : clip === 'hitstun' ? -0.22 : 0.02,
        8,
        dt,
      );
      podPivot.rotation.z = THREE.MathUtils.damp(
        podPivot.rotation.z,
        clip === 'stagger' ? Math.sin(elapsed * 10) * 0.18 : Math.sin(elapsed * 1.6) * 0.04,
        8,
        dt,
      );

      for (let i = 0; i < cannons.length; i++) {
        const pitch =
          clip === 'windup' ? -0.46 : clip === 'attack' ? 0.08 + Math.sin(elapsed * 20 + i) * 0.08 : clip === 'slam' ? 0.56 : 0;
        cannons[i].rotation.x = THREE.MathUtils.damp(cannons[i].rotation.x, pitch, 11, dt);
      }

      flameCone.scale.set(
        1 + Math.sin(elapsed * 26) * 0.08,
        0.92 + Math.cos(elapsed * 32) * 0.24,
        1 + Math.sin(elapsed * 26) * 0.08,
      );
      sparks.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * LORD HADES — Underworld Sovereign with layered crimson-obsidian mantle, gold laurel crown,
 * blazing spectral beard, and towering skull-tipped Bident spear (Gident).
 */
export function buildHadesRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'HadesRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const mantleTex = createBrushedArmorTextures(256, {
    baseHex: '#7f1d1d',
    streakAlpha: 0.22,
    moltenVeins: true,
    veinHex: '#f59e0b',
    repeatX: 2,
    repeatY: 3,
    seed: 721,
  });

  const mantleMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mantleTex.map,
      roughnessMap: mantleTex.roughnessMap,
      normalMap: mantleTex.normalMap,
      emissiveMap: mantleTex.emissiveMap,
      roughness: 0.72,
      metalness: 0.24,
      emissive: 0x450a0a,
      emissiveIntensity: 0.22,
    }),
  );

  const obsidianMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x1e1b24,
      roughness: 0.36,
      metalness: 0.86,
      emissive: 0x3b0764,
      emissiveIntensity: 0.14,
    }),
  );

  const goldMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.26,
      metalness: 0.88,
      emissive: 0xb45309,
      emissiveIntensity: 0.32,
    }),
  );

  const emberMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.18,
      metalness: 0.25,
      emissive: 0xef4444,
      emissiveIntensity: 1.65,
    }),
  );

  root.add(createContactShadowMesh(1.26, 0.56));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'SovereignTorso';
  bodyPivot.position.set(0, 1.48, 0);
  root.add(bodyPivot);

  // Towering flared crimson-obsidian robe skirt grounded at y = 0
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 1.48, 14), mantleMat);
  robe.position.y = -0.74;
  bodyPivot.add(robe);

  // Broad armored chest & gold pauldrons with skull reliefs
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.4, 0.86, 10), obsidianMat);
  chest.position.y = 0.2;
  bodyPivot.add(chest);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.62), goldMat);
  sash.position.set(-0.08, 0.18, 0.04);
  sash.rotation.z = -0.45;
  bodyPivot.add(sash);

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), goldMat);
    pauldron.position.set(side * 0.64, 0.5, 0);
    pauldron.scale.set(1.1, 0.88, 0.96);
    bodyPivot.add(pauldron);
  }

  // Head + blazing amber beard + golden spiked laurel crown
  const headGroup = new THREE.Group();
  headGroup.name = 'LaurelCrown';
  headGroup.position.set(0, 0.88, 0.04);
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), obsidianMat));

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 8), emberMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.22, 0.14);
  headGroup.add(beard);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.05), emberMat);
    eye.position.set(side * 0.09, 0.04, 0.24);
    eye.rotation.z = side * -0.18;
    headGroup.add(eye);
  }

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.34 + (i % 2) * 0.14, 5), goldMat);
    spike.position.set(Math.cos(a) * 0.24, 0.28, Math.sin(a) * 0.24);
    spike.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
    headGroup.add(spike);
  }
  bodyPivot.add(headGroup);

  // Flowing cloak behind shoulders
  const cloak = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.72), mantleMat);
  (cloak.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  cloak.position.set(0, -0.2, -0.44);
  cloak.rotation.x = 0.2;
  bodyPivot.add(cloak);

  // Towering dual-prong Bident spear (Gident)
  const spearPivot = new THREE.Group();
  spearPivot.name = 'BidentSpear';
  spearPivot.position.set(0.76, 0.24, 0.18);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 2.38, 10), obsidianMat);
  shaft.position.y = 0.56;
  spearPivot.add(shaft);

  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.12), goldMat);
  crossbar.position.y = 1.62;
  spearPivot.add(crossbar);

  for (const side of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.62, 6), emberMat);
    prong.position.set(side * 0.22, 1.94, 0);
    prong.rotation.z = side * -0.14;
    spearPivot.add(prong);
  }
  bodyPivot.add(spearPivot);

  // Underworld burning ring behind throne lord
  const sigilHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 8, 42), emberMat);
  sigilHalo.position.set(0, 0.68, -0.42);
  bodyPivot.add(sigilHalo);

  const embers = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0xf97316,
    radius: 1.18,
    height: 3.15,
    size: 0.16,
    riseSpeed: 0.54,
    seed: 729,
  });
  root.add(embers.points);

  let curYaw = 0;

  return {
    id: 'hd_boss_hades',
    root,
    naturalHeight: 3.25,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.3 : -0.3, 7.5, dt);
      root.rotation.y = curYaw;

      const breath = Math.sin(elapsed * 1.9) * 0.04;
      bodyPivot.position.y = THREE.MathUtils.damp(
        bodyPivot.position.y,
        1.48 + breath + (clip === 'stagger' ? -0.2 : 0),
        8,
        dt,
      );
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' || clip === 'slam' ? 0.26 : clip === 'hitstun' ? -0.22 : 0.03,
        9,
        dt,
      );

      let zAng = -0.32 + Math.sin(elapsed * 1.9) * 0.05;
      let xAng = 0.2;
      if (clip === 'windup') {
        zAng = -1.1;
        xAng = -0.62;
      } else if (clip === 'attack') {
        zAng = 0.38;
        xAng = 1.25;
      } else if (clip === 'slam') {
        zAng = 0.08;
        xAng = 1.52;
      } else if (clip === 'stagger') {
        zAng = -0.15;
        xAng = 0.7;
      }
      spearPivot.rotation.z = THREE.MathUtils.damp(spearPivot.rotation.z, zAng, 10, dt);
      spearPivot.rotation.x = THREE.MathUtils.damp(spearPivot.rotation.x, xAng, 10, dt);

      cloak.rotation.x = 0.14 + Math.sin(elapsed * 2.8) * 0.12;
      sigilHalo.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 2.4 : 0.6);
      embers.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * MUZAN KIBUTSUJI — Demon King final-battle form with pale crimson-veined torso,
 * bone-silver swept hair, dark billowing trousers, and 4 articulated bladed spine whips.
 */
export function buildMuzanRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'MuzanRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const torsoTex = createBrushedArmorTextures(256, {
    baseHex: '#f8fafc',
    streakAlpha: 0.16,
    moltenVeins: true,
    veinHex: '#dc2626',
    repeatX: 2,
    repeatY: 2,
    seed: 731,
  });

  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: torsoTex.map,
      roughnessMap: torsoTex.roughnessMap,
      emissiveMap: torsoTex.emissiveMap,
      roughness: 0.58,
      metalness: 0.12,
      emissive: 0x991b1b,
      emissiveIntensity: 0.42,
    }),
  );

  const trouserMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.84,
      metalness: 0.08,
      emissive: 0x450a0a,
      emissiveIntensity: 0.12,
    }),
  );

  const whipMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.34,
      metalness: 0.42,
      emissive: 0xdc2626,
      emissiveIntensity: 0.55,
    }),
  );

  const bladeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfecaca,
      roughness: 0.16,
      metalness: 0.85,
      emissive: 0xef4444,
      emissiveIntensity: 1.55,
    }),
  );

  root.add(createContactShadowMesh(1.18, 0.52));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'BloodTorso';
  bodyPivot.position.set(0, 1.4, 0);
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.86, 12), skinMat);
  torso.position.y = 0.1;
  bodyPivot.add(torso);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.18, 12), trouserMat);
  sash.position.y = -0.34;
  bodyPivot.add(sash);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.96, 10), trouserMat);
    leg.position.set(side * 0.22, -0.88, 0);
    bodyPivot.add(leg);
  }

  // Head + flowing pale-bone mane + glowing crimson eyes
  const headGroup = new THREE.Group();
  headGroup.name = 'PaleCrown';
  headGroup.position.set(0, 0.78, 0.04);
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat));

  const mane = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 10), skinMat);
  mane.position.set(0, 0.02, -0.2);
  mane.rotation.x = -0.45;
  headGroup.add(mane);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.04), bladeMat);
    eye.position.set(side * 0.09, 0.02, 0.21);
    eye.rotation.z = side * -0.18;
    headGroup.add(eye);
  }
  bodyPivot.add(headGroup);

  // Twin elongated bladed arms
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.44, 0.42, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.56, 6, 10), skinMat);
    upper.position.set(side * 0.16, -0.22, 0.12);
    upper.rotation.z = side * -0.28;
    arm.add(upper);
    const clawBlade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.72, 6), bladeMat);
    clawBlade.position.set(side * 0.28, -0.58, 0.34);
    clawBlade.rotation.x = Math.PI * 0.78;
    arm.add(clawBlade);
    bodyPivot.add(arm);
    arms.push(arm);
  }

  // 4 signature sweeping bladed back whip-tentacles
  const whips: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? -1 : 1;
    const tier = i % 2;
    const wPivot = new THREE.Group();
    wPivot.name = i === 0 ? 'WhipCluster' : `Whip${i}`;
    wPivot.position.set(side * (0.28 + tier * 0.16), 0.36 + tier * 0.22, -0.2);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * (0.58 + tier * 0.22), 0.45 + tier * 0.2, -0.22),
      new THREE.Vector3(side * (1.02 + tier * 0.16), 0.12 + tier * 0.36, 0.25),
      new THREE.Vector3(side * (1.28 - tier * 0.12), -0.34 + tier * 0.25, 0.72),
    ]);
    const tentacle = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.056, 8, false), whipMat);
    wPivot.add(tentacle);

    const tipBlade = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.48, 5), bladeMat);
    tipBlade.position.set(side * (1.28 - tier * 0.12), -0.38 + tier * 0.25, 0.88);
    tipBlade.rotation.x = Math.PI * 0.56;
    wPivot.add(tipBlade);

    bodyPivot.add(wPivot);
    whips.push(wPivot);
  }

  const bloodMist = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0xef4444,
    radius: 1.32,
    height: 2.95,
    size: 0.15,
    riseSpeed: 0.48,
    seed: 739,
  });
  root.add(bloodMist.points);

  let curYaw = 0;

  return {
    id: 'kny_boss_muzan',
    root,
    naturalHeight: 2.95,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.32 : -0.32, 7.5, dt);
      root.rotation.y = curYaw;

      bodyPivot.position.y = THREE.MathUtils.damp(
        bodyPivot.position.y,
        1.4 + Math.sin(elapsed * 2.4) * 0.05 + (clip === 'stagger' ? -0.18 : 0),
        8,
        dt,
      );
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' || clip === 'slam' ? 0.24 : clip === 'hitstun' ? -0.24 : 0.04,
        9,
        dt,
      );

      for (let i = 0; i < arms.length; i++) {
        const pitch =
          clip === 'windup' ? -1.15 : clip === 'attack' ? 0.65 : clip === 'slam' ? 1.1 : Math.sin(elapsed * 2.2 + i) * 0.12;
        arms[i].rotation.x = THREE.MathUtils.damp(arms[i].rotation.x, pitch, 11, dt);
      }

      for (let i = 0; i < whips.length; i++) {
        const s = i < 2 ? -1 : 1;
        const speed = clip === 'windup' || clip === 'attack' || clip === 'slam' ? 7.2 : 2.6;
        const lash =
          clip === 'attack'
            ? 0.55
            : clip === 'windup'
              ? -0.48
              : clip === 'slam'
                ? 0.85
                : Math.sin(elapsed * speed + i * 1.4) * 0.2;
        whips[i].rotation.x = THREE.MathUtils.damp(whips[i].rotation.x, lash, 10, dt);
        whips[i].rotation.z = s * Math.cos(elapsed * speed * 0.8 + i) * 0.18;
      }

      bloodMist.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
