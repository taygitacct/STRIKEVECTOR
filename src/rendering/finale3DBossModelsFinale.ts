import * as THREE from 'three';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createOrbitalParticleHalo,
} from './finale3DTextures';
import { createTaperedTube, createTatteredPanelGeometry } from './finale3DGeometry';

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
 * THE HOLLOW KNIGHT — Towering cracked porcelain vessel with jagged Infection
 * forehead fissure, tall tapered stag-beetle horns, layered tattered slate cloak,
 * withered/missing left arm stump, bursting amber-orange Infection pustules, and
 * monumental engraved Nailblade.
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
    baseHex: '#f4f6f8',
    streakAlpha: 0.08,
    seed: 702,
  });

  const maskMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: maskTex.map,
      roughnessMap: maskTex.roughnessMap,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      emissive: 0x1e293b,
      emissiveIntensity: 0.06,
    }),
  );
  const cloakMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: cloakTex.map,
      roughnessMap: cloakTex.roughnessMap,
      roughness: 0.9,
      metalness: 0.04,
      emissive: 0x0f172a,
      emissiveIntensity: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  const innerCloakMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.94,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const nailMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe4ee,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.5,
      emissive: 0x334155,
      emissiveIntensity: 0.08,
    }),
  );
  const voidMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.94,
      metalness: 0.04,
    }),
  );
  const infectionMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.16,
      metalness: 0.1,
      emissive: 0xf97316,
      emissiveIntensity: 1.9,
    }),
  );
  const infectionDeepMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    roughness: 0.22,
    emissive: 0xea580c,
    emissiveIntensity: 1.4,
  });

  root.add(createContactShadowMesh(1.16, 0.52));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'CloakShell';
  bodyPivot.position.set(0, 1.54, 0);
  root.add(bodyPivot);

  // --- Slender Void Tendon Legs Grounded at y = 0 ---
  for (const side of [-1, 1] as const) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, -0.36, 0),
      new THREE.Vector3(side * 0.2, -0.92, 0.06),
      new THREE.Vector3(side * 0.14, -1.5, 0.02),
    ]);
    bodyPivot.add(new THREE.Mesh(createTaperedTube(legCurve, 12, 8, 0.088, 0.036), voidMat));
  }

  // --- Layered Tattered Bell-Cloak & Shoulder Mantle ---
  const innerShroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.58, 1.65, 10, 1, true),
    innerCloakMat,
  );
  innerShroud.position.set(0, -0.34, 0);
  bodyPivot.add(innerShroud);

  const tatteredFrontGeo = createTatteredPanelGeometry(0.76, 1.24, 1.46, 6, 0.032);
  const backMantleGeo = createTatteredPanelGeometry(0.92, 1.44, 1.82, 7, 0.036);

  const sidePanelL = new THREE.Mesh(tatteredFrontGeo, cloakMat);
  sidePanelL.position.set(-0.24, 0.36, -0.06);
  sidePanelL.rotation.set(0.08, -0.78, -0.14);
  bodyPivot.add(sidePanelL);

  const sidePanelR = new THREE.Mesh(tatteredFrontGeo, cloakMat);
  sidePanelR.position.set(0.24, 0.36, -0.06);
  sidePanelR.rotation.set(0.08, 0.78, 0.14);
  bodyPivot.add(sidePanelR);

  const backCloak = new THREE.Mesh(backMantleGeo, cloakMat);
  backCloak.position.set(0, 0.42, -0.22);
  backCloak.rotation.x = 0.16;
  backCloak.castShadow = true;
  bodyPivot.add(backCloak);

  // Draped shoulder cowl collar
  const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 8, 18), cloakMat);
  cowl.rotation.x = Math.PI / 2;
  cowl.scale.set(1.18, 0.88, 1);
  cowl.position.set(0, 0.4, 0);
  bodyPivot.add(cowl);

  // Sculpted pale inner carapace ribs visible inside tattered cloak
  const thorax = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.66, 10), voidMat);
  thorax.position.set(0, 0.08, 0.02);
  bodyPivot.add(thorax);
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.21 - r * 0.02, 0.026, 6, 14, Math.PI * 1.15),
      maskMat,
    );
    rib.rotation.set(Math.PI / 2, 0, Math.PI * 0.92);
    rib.position.set(0, 0.24 - r * 0.16, 0.05);
    bodyPivot.add(rib);
  }

  // Withered/severed left shoulder stump leaking Infection (canon lore detail!)
  const stumpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.34, 0.02),
    new THREE.Vector3(-0.48, 0.06, 0.06),
    new THREE.Vector3(-0.46, -0.18, 0.04),
  ]);
  bodyPivot.add(new THREE.Mesh(createTaperedTube(stumpCurve, 10, 8, 0.092, 0.046), voidMat));
  const stumpSacs = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), infectionMat);
  stumpSacs.position.set(-0.46, -0.16, 0.06);
  bodyPivot.add(stumpSacs);

  // --- Asymmetric Bursting Infection Pustules ---
  const coreGroup = new THREE.Group();
  coreGroup.name = 'InfectionCore';
  coreGroup.position.set(-0.04, 0.12, 0.22);
  const mainSac = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), infectionMat);
  coreGroup.add(mainSac);
  const sacOffsets: Array<[number, number, number, number]> = [
    [-0.18, 0.1, 0.04, 0.11],
    [0.16, -0.06, 0.05, 0.095],
    [-0.08, -0.14, 0.08, 0.085],
    [0.12, 0.16, 0.02, 0.07],
    [-0.24, -0.04, 0.0, 0.075],
  ];
  for (let i = 0; i < sacOffsets.length; i++) {
    const [ox, oy, oz, rad] = sacOffsets[i];
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 9, 8),
      i % 2 === 0 ? infectionMat : infectionDeepMat,
    );
    orb.position.set(ox, oy, oz);
    coreGroup.add(orb);
  }
  bodyPivot.add(coreGroup);

  // --- Iconic Cracked Porcelain Vessel Mask & Tall Tapered Stag-Beetle Horns ---
  const maskGroup = new THREE.Group();
  maskGroup.name = 'VesselMask';
  maskGroup.position.set(0, 0.84, 0.08);
  bodyPivot.add(maskGroup);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), maskMat);
  face.scale.set(0.9, 1.2, 0.78);
  face.castShadow = true;
  maskGroup.add(face);

  // Jagged diagonal glowing Infection crack down forehead/brow!
  const crackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.31, 0.2),
    new THREE.Vector3(-0.02, 0.18, 0.24),
    new THREE.Vector3(0.05, 0.09, 0.248),
    new THREE.Vector3(0.01, -0.03, 0.245),
  ]);
  maskGroup.add(new THREE.Mesh(createTaperedTube(crackCurve, 10, 6, 0.016, 0.008), infectionMat));

  // Hollow void eyes + faint blazing amber pupils
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), voidMat);
    eye.scale.set(0.76, 1.28, 0.45);
    eye.position.set(side * 0.115, -0.02, 0.205);
    maskGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), infectionMat);
    pupil.position.set(side * 0.115, -0.02, 0.232);
    maskGroup.add(pupil);

    // Tall sweeping curved Vessel stag horns tapered to sharp tips
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.15, 0.24, -0.02),
      new THREE.Vector3(side * 0.36, 0.56, 0.04),
      new THREE.Vector3(side * 0.32, 0.94, 0.08),
      new THREE.Vector3(side * 0.16, 1.18, 0.12),
    ]);
    maskGroup.add(
      new THREE.Mesh(createTaperedTube(hornCurve, 18, 10, 0.078, 0.014, { tipPinch: true }), maskMat),
    );
  }

  // --- Right Arm & Monumental Engraved Pure/Corrupted Nailblade ---
  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 0.3, 0.08);
  bodyPivot.add(rightArm);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.22, -0.24, 0.08),
    new THREE.Vector3(0.28, -0.52, 0.16),
  ]);
  rightArm.add(new THREE.Mesh(createTaperedTube(armCurve, 10, 8, 0.072, 0.048), voidMat));

  const nailPivot = new THREE.Group();
  nailPivot.name = 'NailBlade';
  nailPivot.position.set(0.28, -0.52, 0.18);
  rightArm.add(nailPivot);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.58, 10), voidMat);
  nailPivot.add(hilt);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), nailMat);
  pommel.position.y = -0.3;
  nailPivot.add(pommel);

  const guardShape = new THREE.Shape();
  guardShape.moveTo(-0.24, 0);
  guardShape.lineTo(0.24, 0);
  guardShape.lineTo(0.18, 0.09);
  guardShape.lineTo(0, 0.14);
  guardShape.lineTo(-0.18, 0.09);
  guardShape.closePath();
  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  guardGeo.center();
  const guard = new THREE.Mesh(guardGeo, nailMat);
  guard.position.y = 0.28;
  nailPivot.add(guard);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.11, 0);
  bladeShape.lineTo(0.11, 0);
  bladeShape.lineTo(0.08, 1.95);
  bladeShape.lineTo(0, 2.38);
  bladeShape.lineTo(-0.08, 1.95);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0.3, -0.018);
  const blade = new THREE.Mesh(bladeGeo, nailMat);
  blade.castShadow = true;
  nailPivot.add(blade);

  // Subtle dark fuller groove running up the Nailblade
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.65, 0.075), voidMat);
  fuller.position.set(0, 1.24, 0);
  nailPivot.add(fuller);

  const halo = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0xfb923c,
    radius: 1.18,
    height: 3.4,
    size: 0.13,
    riseSpeed: 0.42,
    seed: 709,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'hk_boss_hollow_knight',
    root,
    naturalHeight: 3.68,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.34 : -0.34, 7.5, dt);
      root.rotation.y = curYaw;

      const hover = clip === 'stagger' ? -0.26 : Math.sin(elapsed * 2.0) * 0.045;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.54 + hover, 8, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' ? 0.3 : clip === 'slam' ? 0.52 : clip === 'hitstun' ? -0.22 : 0.06,
        9,
        dt,
      );

      let nz = -0.38 + Math.sin(elapsed * 1.9) * 0.06;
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
      rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, nz, 11, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, nx, 11, dt);
      backCloak.rotation.x = 0.16 + Math.sin(elapsed * 2.8) * 0.09;

      coreGroup.scale.setScalar(0.75 + rage * 0.9 + Math.sin(elapsed * (4.5 + rage * 5)) * 0.1);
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
 * METAL SONIC — Glossy royal-blue metallic android hedgehog with dark horizontal
 * visor & glowing crimson optic eyes, 5 aerodynamic rigid head fins/quills,
 * yellow-ringed jet chest turbine with spinning blades, yellow hand plates,
 * red-and-white striped robotic shoes, and twin-plume overdrive thruster pack.
 */
export function buildMetalSonicRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'MetalSonicRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const cobaltTex = createBrushedArmorTextures(256, {
    baseHex: '#1e40af',
    streakAlpha: 0.22,
    seed: 801,
  });

  const cobaltMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      map: cobaltTex.map,
      roughnessMap: cobaltTex.roughnessMap,
      normalMap: cobaltTex.normalMap,
      roughness: 0.16,
      metalness: 0.95,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.2,
    }),
  );
  const chromeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.96,
      clearcoat: 0.65,
    }),
  );
  const blackVisorMat = new THREE.MeshPhysicalMaterial({
    color: 0x090b10,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const crimsonMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.22,
      metalness: 0.72,
      clearcoat: 0.7,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.18,
    }),
  );
  const whiteStripeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const goldMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.2,
      metalness: 0.9,
      clearcoat: 0.6,
      emissive: 0x854d0e,
      emissiveIntensity: 0.16,
    }),
  );
  const redOpticMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      roughness: 0.12,
      emissive: 0xef4444,
      emissiveIntensity: 2.3,
    }),
  );
  const jetMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.12,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.1,
    }),
  );
  const jetCoreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.1,
    emissive: 0x7dd3fc,
    emissiveIntensity: 2.6,
  });

  root.add(createContactShadowMesh(0.98, 0.44));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'JetCore';
  bodyPivot.position.set(0, 1.44, 0);
  root.add(bodyPivot);

  // --- Torso with Signature Yellow-Ringed Jet Intake & Spinning Fan Blades ---
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), cobaltMat);
  torso.scale.set(0.9, 1.1, 0.86);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const turbineRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.048, 10, 22), goldMat);
  turbineRim.position.set(0, 0.04, 0.34);
  bodyPivot.add(turbineRim);

  const turbineWell = new THREE.Mesh(new THREE.CircleGeometry(0.175, 18), blackVisorMat);
  turbineWell.position.set(0, 0.04, 0.335);
  bodyPivot.add(turbineWell);

  const turbineBlades = new THREE.Group();
  turbineBlades.position.set(0, 0.04, 0.342);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.036, 0.018), chromeMat);
    blade.rotation.z = (i * Math.PI) / 6;
    turbineBlades.add(blade);
  }
  const turbineHub = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), goldMat);
  turbineBlades.add(turbineHub);
  bodyPivot.add(turbineBlades);

  // --- Aerodynamic Back Overdrive Jet Pack & Layered Exhaust Plumes ---
  const thrusterHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 0.42, 14), chromeMat);
  thrusterHousing.rotation.x = Math.PI / 2;
  thrusterHousing.position.set(0, 0.08, -0.44);
  bodyPivot.add(thrusterHousing);

  const nozzleRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.036, 8, 18), goldMat);
  nozzleRim.position.set(0, 0.08, -0.64);
  bodyPivot.add(nozzleRim);

  for (const s of [-1, 1] as const) {
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.38, 0.18);
    finShape.lineTo(0.26, -0.22);
    finShape.lineTo(0, -0.2);
    finShape.closePath();
    const fin = new THREE.Mesh(
      new THREE.ExtrudeGeometry(finShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008 }),
      cobaltMat,
    );
    fin.scale.x = s;
    fin.position.set(s * 0.2, 0.18, -0.34);
    fin.rotation.y = s * -0.4;
    bodyPivot.add(fin);
  }

  const jetFlameGroup = new THREE.Group();
  jetFlameGroup.name = 'OverdriveThruster';
  jetFlameGroup.position.set(0, 0.08, -0.66);
  const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.23, 1.05, 12), jetMat);
  outerFlame.rotation.x = -Math.PI / 2;
  outerFlame.position.z = -0.52;
  const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 10), jetCoreMat);
  innerFlame.rotation.x = -Math.PI / 2;
  innerFlame.position.z = -0.34;
  jetFlameGroup.add(outerFlame, innerFlame);
  bodyPivot.add(jetFlameGroup);

  // --- Head: Dark Horizontal Visor, Crimson LED Optics, Pointed Muzzle & 5 Swept Quills ---
  const headGroup = new THREE.Group();
  headGroup.name = 'OpticVisor';
  headGroup.position.set(0, 0.74, 0.06);
  bodyPivot.add(headGroup);

  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.37, 18, 16), cobaltMat));

  // Glossy black horizontal eye visor recess
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.21, 0.2), blackVisorMat);
  visor.position.set(0, 0.02, 0.25);
  headGroup.add(visor);

  // Sculpted stern silver muzzle + sharp nose cone
  const muzzlePlate = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), chromeMat);
  muzzlePlate.scale.set(1.12, 0.68, 0.92);
  muzzlePlate.position.set(0, -0.14, 0.24);
  headGroup.add(muzzlePlate);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 8), blackVisorMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.12, 0.48);
  headGroup.add(nose);

  // Glowing crimson optic eyes behind the visor
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.068, 0.045), redOpticMat);
    eye.position.set(side * 0.125, 0.03, 0.345);
    eye.rotation.z = side * -0.22;
    headGroup.add(eye);

    // Sharp triangular metal ears with silver inner recess
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 4), cobaltMat);
    ear.position.set(side * 0.24, 0.36, -0.02);
    ear.rotation.z = side * -0.34;
    headGroup.add(ear);
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 4), chromeMat);
    earIn.position.set(side * 0.24, 0.34, 0.03);
    earIn.rotation.z = side * -0.34;
    headGroup.add(earIn);
  }

  // 5 Aerodynamic beveled swept metal head-fins/quills
  const quillSpecs: Array<[number, number, number, number]> = [
    [0, 0.26, -0.5, 0.92],
    [-0.24, 0.16, -0.44, 0.82],
    [0.24, 0.16, -0.44, 0.82],
    [-0.34, -0.02, -0.38, 0.68],
    [0.34, -0.02, -0.38, 0.68],
  ];
  for (const [qx, qy, qz, qLen] of quillSpecs) {
    const qCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(qx * 0.5, qy, -0.14),
      new THREE.Vector3(qx * 0.85, qy * 0.85, qz * 0.65),
      new THREE.Vector3(qx * 1.15, qy * 0.55 - 0.12, qz - qLen * 0.48),
    ]);
    headGroup.add(
      new THREE.Mesh(createTaperedTube(qCurve, 12, 6, 0.135, 0.016, { tipPinch: true }), cobaltMat),
    );
  }

  // --- Articulated Arms (Yellow Back-of-Hand Plates + Clawed Fingers) & Red/White Shoes ---
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.46, 0.22, 0.02);

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldMat);
    arm.add(shoulderJoint);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.42, 8), chromeMat);
    upper.position.set(side * 0.05, -0.2, 0);
    upper.rotation.z = side * 0.12;
    arm.add(upper);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), goldMat);
    elbow.position.set(side * 0.08, -0.4, 0.02);
    arm.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, 0.34, 8), cobaltMat);
    forearm.position.set(side * 0.1, -0.54, 0.08);
    forearm.rotation.x = -0.34;
    arm.add(forearm);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), blackVisorMat);
    palm.position.set(side * 0.1, -0.7, 0.16);
    arm.add(palm);

    // Signature square yellow back-of-hand plate!
    const handPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.045), goldMat);
    handPlate.position.set(side * 0.16, -0.68, 0.21);
    arm.add(handPlate);

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.14, 5), chromeMat);
      claw.rotation.x = Math.PI * 0.85;
      claw.position.set(side * 0.1 + c * 0.048, -0.8, 0.22);
      arm.add(claw);
    }

    bodyPivot.add(arm);
    arms.push(arm);

    // Legs & Red Robotic Rocket-Shoes with Iconic White Horizontal Stripe
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.72, 8), chromeMat);
    leg.position.set(side * 0.2, -0.72, 0);
    bodyPivot.add(leg);

    const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.12, 10), goldMat);
    ankleCuff.position.set(side * 0.2, -0.96, 0.02);
    bodyPivot.add(ankleCuff);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.5), crimsonMat);
    boot.position.set(side * 0.2, -1.08, 0.12);
    boot.castShadow = true;
    bodyPivot.add(boot);

    const whiteStripe = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.052, 0.515), whiteStripeMat);
    whiteStripe.position.set(side * 0.2, -1.07, 0.12);
    bodyPivot.add(whiteStripe);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), crimsonMat);
    toeCap.scale.set(1.04, 0.78, 1.1);
    toeCap.position.set(side * 0.2, -1.08, 0.36);
    bodyPivot.add(toeCap);
  }

  const halo = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0x38bdf8,
    radius: 1.05,
    height: 2.75,
    size: 0.14,
    riseSpeed: 0.72,
    seed: 809,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'sg_boss_metal_sonic',
    root,
    naturalHeight: 2.95,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.36 : -0.36, 9, dt);
      root.rotation.y = curYaw;

      const hover = clip === 'slam' ? -0.22 : Math.sin(elapsed * 4.2) * 0.12;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.44 + hover, 10, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack'
          ? 0.68
          : clip === 'slam'
            ? 0.95
            : clip === 'windup'
              ? -0.22
              : clip === 'hitstun'
                ? -0.3
                : 0.22,
        10,
        dt,
      );

      const armPose =
        clip === 'attack'
          ? -0.95
          : clip === 'windup'
            ? 0.65
            : Math.sin(elapsed * 3.8) * 0.14;
      arms[0].rotation.x = THREE.MathUtils.damp(arms[0].rotation.x, armPose, 11, dt);
      arms[1].rotation.x = THREE.MathUtils.damp(arms[1].rotation.x, armPose, 11, dt);

      const thrustScale =
        clip === 'attack' || clip === 'slam'
          ? 1.65 + Math.sin(elapsed * 28) * 0.24
          : 0.78 + rage * 0.45 + Math.sin(elapsed * 16) * 0.12;
      jetFlameGroup.scale.set(1, 1, thrustScale);
      turbineBlades.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 18 : 6);
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
