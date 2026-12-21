import * as THREE from 'three';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createHexScaleTextures,
  createOrbitalParticleHalo,
} from './finale3DTextures';
import { createSkullReliefGroup, createTaperedTube } from './finale3DGeometry';

/**
 * KNIGHT ARTORIAS — Cobalt-silver wolf-knight greathelm with billowing abyssal plume,
 * sloped weathered pauldrons, void-tattered mantle, colossal Abyss greatsword, and
 * swirling violet-black particle wisps.
 */
export function buildArtoriasRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'ArtoriasRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const steelTex = createBrushedArmorTextures(256, {
    baseHex: '#4f648a',
    streakAlpha: 0.2,
    repeatX: 2,
    repeatY: 3,
    seed: 201,
  });
  const voidClothTex = createBrushedArmorTextures(256, {
    baseHex: '#1b2645',
    streakAlpha: 0.14,
    repeatX: 2,
    repeatY: 4,
    seed: 202,
  });

  const armorMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: steelTex.map,
      roughnessMap: steelTex.roughnessMap,
      normalMap: steelTex.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.44,
      metalness: 0.86,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.18,
    }),
  );
  const clothMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: voidClothTex.map,
      roughnessMap: voidClothTex.roughnessMap,
      normalMap: voidClothTex.normalMap,
      roughness: 0.85,
      metalness: 0.08,
      emissive: 0x2e1065,
      emissiveIntensity: 0.16,
      side: THREE.DoubleSide,
    }),
  );
  const abyssMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xc4b5fd,
      roughness: 0.24,
      metalness: 0.35,
      emissive: 0x7c3aed,
      emissiveIntensity: 1.5,
    }),
  );

  root.add(createContactShadowMesh(1.12, 0.5));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'ChestCuirass';
  bodyPivot.position.set(0, 1.38, 0);
  root.add(bodyPivot);

  // Tapered gothic cuirass
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.28, -0.44);
  chestShape.lineTo(-0.5, 0.22);
  chestShape.lineTo(-0.36, 0.54);
  chestShape.lineTo(0.36, 0.54);
  chestShape.lineTo(0.5, 0.22);
  chestShape.lineTo(0.28, -0.44);
  chestShape.closePath();
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  chestGeo.center();
  bodyPivot.add(new THREE.Mesh(chestGeo, armorMat));

  // Diagonal indigo surcoat sash
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.48), clothMat);
  sash.rotation.z = 0.45;
  sash.position.set(-0.04, 0.05, 0.02);
  bodyPivot.add(sash);

  // Grounded greaves with armored knee guards
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.085, 1.0, 10), armorMat);
    leg.position.set(side * 0.22, -0.88, side === -1 ? 0.06 : -0.06);
    bodyPivot.add(leg);
    const knee = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), armorMat);
    knee.position.set(side * 0.22, -0.78, 0.12);
    knee.rotation.x = Math.PI * 0.42;
    bodyPivot.add(knee);
  }

  // Layered wolf-knight pauldrons (right intact, left cracked/draped)
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(side === 1 ? 0.34 : 0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      armorMat,
    );
    pauldron.position.set(side * 0.56, 0.4, 0);
    pauldron.rotation.z = side * -0.5;
    bodyPivot.add(pauldron);
    const flange = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 6), armorMat);
    flange.position.set(side * 0.66, 0.62, 0);
    flange.rotation.z = side * -0.35;
    bodyPivot.add(flange);
  }

  // Iconic pointed helm + billowing azure-violet plume
  const helmGroup = new THREE.Group();
  helmGroup.name = 'HelmPlume';
  helmGroup.position.set(0, 0.84, 0.04);
  const helmShell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.42, 10), armorMat);
  helmGroup.add(helmShell);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 6), armorMat);
  beak.rotation.x = Math.PI * 0.42;
  beak.position.set(0, 0.02, 0.24);
  helmGroup.add(beak);
  const slitGlow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), abyssMat);
  slitGlow.position.set(0, 0.06, 0.21);
  helmGroup.add(slitGlow);

  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.26, -0.02),
    new THREE.Vector3(0, 0.52, -0.26),
    new THREE.Vector3(0.08, 0.36, -0.68),
    new THREE.Vector3(-0.06, 0.02, -0.98),
  ]);
  const plume = new THREE.Mesh(new THREE.TubeGeometry(plumeCurve, 16, 0.095, 8, false), clothMat);
  helmGroup.add(plume);
  bodyPivot.add(helmGroup);

  // Tattered Abyss cloak
  const capeGroup = new THREE.Group();
  capeGroup.name = 'CapeRoot';
  capeGroup.position.set(0, 0.44, -0.24);
  for (let i = -1; i <= 1; i++) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 1.54 - Math.abs(i) * 0.2),
      clothMat,
    );
    strip.position.set(i * 0.28, -0.76, -0.08);
    strip.rotation.x = 0.25;
    capeGroup.add(strip);
  }
  bodyPivot.add(capeGroup);

  // Colossal Abyss Greatsword
  const swordPivot = new THREE.Group();
  swordPivot.name = 'AbyssGreatsword';
  swordPivot.position.set(0.66, 0.22, 0.14);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.62, 8), armorMat);
  swordPivot.add(hilt);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.11), armorMat);
  guard.position.y = 0.28;
  swordPivot.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.92, 0.045), armorMat);
  blade.position.y = 1.28;
  swordPivot.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.36, 4), armorMat);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 2.4;
  swordPivot.add(tip);
  const abyssEdge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.95, 0.068), abyssMat);
  abyssEdge.position.set(0, 1.26, 0);
  swordPivot.add(abyssEdge);
  bodyPivot.add(swordPivot);

  const halo = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0xa78bfa,
    radius: 1.05,
    height: 2.75,
    size: 0.16,
    riseSpeed: 0.48,
    seed: 205,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'ds_artorias',
    root,
    naturalHeight: 3.15,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.36 : -0.36, 7.5, dt);
      root.rotation.y = curYaw;

      const crouch = clip === 'windup' ? -0.14 : clip === 'stagger' ? -0.24 : 0;
      bodyPivot.position.y = THREE.MathUtils.damp(
        bodyPivot.position.y,
        1.38 + Math.sin(elapsed * 2.2) * 0.04 + crouch,
        8,
        dt,
      );
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' || clip === 'slam' ? 0.34 : clip === 'hitstun' ? -0.24 : 0.16,
        9,
        dt,
      );

      let sz = -0.52 + Math.sin(elapsed * 2.2) * 0.06;
      let sx = 0.25;
      if (clip === 'windup') {
        sz = -1.45;
        sx = -0.65;
      } else if (clip === 'attack') {
        sz = 0.92;
        sx = 1.18;
      } else if (clip === 'slam') {
        sz = 0.05;
        sx = 1.62;
      } else if (clip === 'stagger') {
        sz = -0.25;
        sx = 0.85;
      }
      swordPivot.rotation.z = THREE.MathUtils.damp(swordPivot.rotation.z, sz, 11, dt);
      swordPivot.rotation.x = THREE.MathUtils.damp(swordPivot.rotation.x, sx, 11, dt);
      capeGroup.rotation.x = 0.18 + Math.sin(elapsed * (3.6 + rage * 3)) * (0.14 + rage * 0.08);
      plume.rotation.z = Math.sin(elapsed * 4.2) * 0.08;
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * BOWSER — Sculpted emerald hex-scaled spiked carapace, brass-studded iron collar
 * & cuffs, horned snout, fiery crimson mane crest, and rising furnace sparks.
 */
export function buildBowserRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'BowserRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const shellTex = createHexScaleTextures(256, '#15803d', '#86efac');
  const ironTex = createBrushedArmorTextures(256, {
    baseHex: '#1f2937',
    streakAlpha: 0.18,
    seed: 301,
  });

  const shellMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: shellTex.map,
      roughnessMap: shellTex.roughnessMap,
      normalMap: shellTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.52,
      metalness: 0.18,
      emissive: 0x052e16,
      emissiveIntensity: 0.12,
    }),
  );
  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.62,
      metalness: 0.05,
      emissive: 0x713f12,
      emissiveIntensity: 0.08,
    }),
  );
  const ivoryMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.36,
      metalness: 0.1,
      emissive: 0x92400e,
      emissiveIntensity: 0.08,
    }),
  );
  const cuffMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ironTex.map,
      roughnessMap: ironTex.roughnessMap,
      normalMap: ironTex.normalMap,
      roughness: 0.42,
      metalness: 0.82,
      emissive: 0x451a03,
      emissiveIntensity: 0.1,
    }),
  );
  const fireMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0xea580c,
      emissiveIntensity: 1.45,
    }),
  );

  root.add(createContactShadowMesh(1.3, 0.54));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'ShellRoot';
  bodyPivot.position.set(0, 1.24, 0);
  root.add(bodyPivot);

  // Broad torso & cream plastron belly
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.66, 18, 14), skinMat);
  torso.scale.set(1.06, 1.0, 0.94);
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.78, 12), ivoryMat);
  belly.position.set(0, -0.08, 0.36);
  belly.scale.set(1.0, 1.0, 0.42);
  bodyPivot.add(belly);

  // Armored hex-scaled spiked shell on back
  const shellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    shellMat,
  );
  shellDome.rotation.x = -Math.PI * 0.55;
  shellDome.position.set(0, 0.08, -0.2);
  bodyPivot.add(shellDome);

  const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.09, 10, 24), ivoryMat);
  shellRim.position.set(0, 0.06, -0.24);
  bodyPivot.add(shellRim);

  // 7 signature dorsal shell spikes
  const spikeOffsets = [
    [0, 0.28, -0.96],
    [0, 0.62, -0.78],
    [0, -0.06, -0.94],
    [-0.44, 0.36, -0.72],
    [0.44, 0.36, -0.72],
    [-0.4, -0.02, -0.76],
    [0.4, -0.02, -0.76],
  ];
  for (const [sx, sy, sz] of spikeOffsets) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), ivoryMat);
    sp.position.set(sx, sy, sz);
    sp.lookAt(sx * 2.5, sy * 2.5, sz * 2.5);
    sp.rotateX(Math.PI / 2);
    bodyPivot.add(sp);
  }

  // Heavy legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.72, 10), skinMat);
    leg.position.set(side * 0.42, -0.84, 0.04);
    bodyPivot.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.46), skinMat);
    foot.position.set(side * 0.42, -1.16, 0.14);
    bodyPivot.add(foot);
  }

  // Spiked collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 10, 20), cuffMat);
  collar.name = 'SpikedCollar';
  collar.rotation.x = Math.PI * 0.48;
  collar.position.set(0, 0.62, 0.14);
  bodyPivot.add(collar);

  // Horned reptilian head & blazing crest mane
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadJaw';
  headGroup.position.set(0, 0.94, 0.22);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), skinMat);
  skull.scale.set(1.08, 0.94, 1.05);
  headGroup.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, 0.44), ivoryMat);
  snout.position.set(0, -0.12, 0.34);
  headGroup.add(snout);

  const flameCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), fireMat);
  flameCore.name = 'FlameCore';
  flameCore.position.set(0, -0.12, 0.56);
  headGroup.add(flameCore);

  // Glowing angry eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), fireMat);
    eye.position.set(side * 0.16, 0.08, 0.34);
    eye.rotation.z = side * -0.22;
    headGroup.add(eye);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 8), ivoryMat);
    horn.position.set(side * 0.28, 0.32, -0.02);
    horn.rotation.set(-0.2, 0, side * -0.58);
    headGroup.add(horn);
  }
  // Fiery crest mane
  for (let i = 0; i < 4; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), fireMat);
    tuft.position.set(0, 0.38 - i * 0.06, -0.04 - i * 0.16);
    tuft.rotation.x = -0.55 - i * 0.22;
    headGroup.add(tuft);
  }
  bodyPivot.add(headGroup);

  // Muscular arms with iron spiked cuffs
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.68, 0.32, 0.14);
    const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.46, 6, 10), skinMat);
    bicep.rotation.z = side * -0.4;
    bicep.position.set(side * 0.16, -0.2, 0.08);
    arm.add(bicep);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), cuffMat);
    cuff.position.set(side * 0.28, -0.42, 0.18);
    cuff.rotation.x = Math.PI * 0.45;
    arm.add(cuff);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skinMat);
    fist.position.set(side * 0.32, -0.58, 0.24);
    arm.add(fist);
    bodyPivot.add(arm);
    arms.push(arm);
  }

  const halo = createOrbitalParticleHalo({
    count: 38,
    colorHex: 0xfb923c,
    radius: 1.15,
    height: 2.55,
    size: 0.16,
    riseSpeed: 0.52,
    seed: 309,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'bowser',
    root,
    naturalHeight: 2.8,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.3 : -0.3, 7.5, dt);
      root.rotation.y = curYaw;

      const stomp = clip === 'slam' ? -0.26 : clip === 'windup' ? 0.18 : Math.sin(elapsed * 2.5) * 0.05;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.24 + stomp, 8, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' ? 0.24 : clip === 'slam' ? 0.48 : clip === 'hitstun' ? -0.22 : 0.06,
        9,
        dt,
      );

      const armSwing = clip === 'windup' ? -1.1 : clip === 'slam' ? 0.95 : clip === 'attack' ? -0.6 : Math.sin(elapsed * 2.4) * 0.14;
      arms[0].rotation.x = THREE.MathUtils.damp(arms[0].rotation.x, armSwing, 10, dt);
      arms[1].rotation.x = THREE.MathUtils.damp(arms[1].rotation.x, clip === 'attack' ? 0.45 : armSwing, 10, dt);

      const flameScale = clip === 'windup' || clip === 'attack' ? 1.55 + Math.sin(elapsed * 18) * 0.25 : 0.72 + Math.sin(elapsed * 7) * 0.15;
      flameCore.scale.setScalar(flameScale);
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * CYBERDEMON — DOOM (2016) / Classic hybrid titan: bruised crimson-beige muscular
 * flesh, UAC aqua-steel cybernetics, iconic broken left horn, exposed orange-cabled
 * Argent Accumulator torso core, right-arm bone-energy blade, 6-barrel UAC rotary
 * missile cannon, and asymmetric organic/hydraulic cybernetic legs.
 */
export function buildCyberdemonRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'CyberdemonRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const fleshTex = createBrushedArmorTextures(256, {
    baseHex: '#8c3b32',
    streakAlpha: 0.2,
    moltenVeins: true,
    veinHex: '#fb923c',
    repeatX: 2,
    repeatY: 2,
    seed: 401,
  });
  const metalTex = createBrushedArmorTextures(256, {
    baseHex: '#46585e',
    streakAlpha: 0.24,
    repeatX: 2,
    repeatY: 2,
    seed: 402,
  });

  const fleshMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xb96a5d,
      map: fleshTex.map,
      roughnessMap: fleshTex.roughnessMap,
      normalMap: fleshTex.normalMap,
      emissiveMap: fleshTex.emissiveMap,
      roughness: 0.62,
      metalness: 0.08,
      clearcoat: 0.14,
      clearcoatRoughness: 0.55,
      emissive: 0x9a3412,
      emissiveIntensity: 0.36,
    }),
  );
  const darkFleshMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x5c231c,
      roughness: 0.72,
      metalness: 0.06,
      emissive: 0x450a0a,
      emissiveIntensity: 0.14,
    }),
  );
  const uacArmorMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x5b7075,
      map: metalTex.map,
      roughnessMap: metalTex.roughnessMap,
      normalMap: metalTex.normalMap,
      roughness: 0.32,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
      emissive: 0x0f172a,
      emissiveIntensity: 0.08,
    }),
  );
  const steelMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.45,
    }),
  );
  const hornMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 0.54,
      metalness: 0.1,
      emissive: 0x1c1917,
      emissiveIntensity: 0.06,
    }),
  );
  const boneMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xd6cfc2,
      roughness: 0.48,
      metalness: 0.08,
    }),
  );
  const cableOrangeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.46,
      metalness: 0.18,
      emissive: 0xc2410c,
      emissiveIntensity: 0.28,
    }),
  );
  const argentMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.14,
      metalness: 0.15,
      emissive: 0xff4500,
      emissiveIntensity: 2.0,
    }),
  );
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x090504 });

  root.add(createContactShadowMesh(1.42, 0.56));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'ChestReactor';
  bodyPivot.position.set(0, 1.56, 0);
  root.add(bodyPivot);

  // --- Pelvic Cybernetic Harness + Belt Skull ---
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.38, 12), uacArmorMat);
  pelvis.scale.set(1.12, 1, 0.8);
  pelvis.position.set(0, -0.34, 0);
  bodyPivot.add(pelvis);

  const beltSkull = createSkullReliefGroup(boneMat, socketMat, 0.85);
  beltSkull.position.set(0, -0.34, 0.46);
  bodyPivot.add(beltSkull);

  // --- Asymmetric Legs Grounded Flush at y = 0 (pivot.y = 1.56) ---
  // Left biological beast leg + hoof
  const bioLeg = new THREE.Group();
  bioLeg.position.set(-0.4, -0.44, 0);
  const bThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.62, 12), fleshMat);
  bThigh.position.set(0, -0.24, 0.04);
  bThigh.rotation.x = -0.14;
  bioLeg.add(bThigh);
  const kneeSpur = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 6), boneMat);
  kneeSpur.position.set(0, -0.5, 0.22);
  kneeSpur.rotation.x = 0.72;
  bioLeg.add(kneeSpur);
  const bShin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.54, 10), darkFleshMat);
  bShin.position.set(0, -0.78, -0.02);
  bShin.rotation.x = 0.14;
  bioLeg.add(bShin);
  const bFoot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.48), hornMat);
  bFoot.position.set(0, -1.04, 0.08);
  bFoot.castShadow = true;
  bioLeg.add(bFoot);
  for (const t of [-0.1, 0.1]) {
    const hoofClaw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), boneMat);
    hoofClaw.rotation.x = Math.PI / 2;
    hoofClaw.position.set(t, -1.07, 0.36);
    bioLeg.add(hoofClaw);
  }
  bodyPivot.add(bioLeg);

  // Right UAC robotic cybernetic dual-piston leg
  const cyberLeg = new THREE.Group();
  cyberLeg.name = 'CyberLeg';
  cyberLeg.position.set(0.4, -0.44, 0);
  const cThigh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.36), uacArmorMat);
  cThigh.position.set(0, -0.22, 0);
  cyberLeg.add(cThigh);
  const cKneeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 12), steelMat);
  cKneeDrum.rotation.z = Math.PI / 2;
  cKneeDrum.position.set(0, -0.52, 0.04);
  cyberLeg.add(cKneeDrum);
  const cShin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.52, 10), uacArmorMat);
  cShin.position.set(0, -0.8, 0);
  cyberLeg.add(cShin);
  for (const ps of [-1, 1] as const) {
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.56, 8), steelMat);
    piston.position.set(ps * 0.17, -0.68, 0.1);
    cyberLeg.add(piston);
    const pistonCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 8), cableOrangeMat);
    pistonCollar.position.set(ps * 0.17, -0.82, 0.1);
    cyberLeg.add(pistonCollar);
  }
  const cHoof = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.52), uacArmorMat);
  cHoof.position.set(0, -1.03, 0.08);
  cHoof.castShadow = true;
  cyberLeg.add(cHoof);
  for (const ts of [-0.11, 0.11]) {
    const toe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.22), steelMat);
    toe.position.set(ts, -1.06, 0.36);
    cyberLeg.add(toe);
  }
  bodyPivot.add(cyberLeg);

  // --- Exposed Argent Accumulator Midsection & Orange Containment Wiring ---
  const coreCage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.42, 12), uacArmorMat);
  coreCage.position.set(0, -0.02, 0.14);
  bodyPivot.add(coreCage);

  const reactor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 14), argentMat);
  reactor.rotation.x = Math.PI / 2;
  reactor.position.set(0, 0.06, 0.42);
  bodyPivot.add(reactor);

  const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.042, 8, 20), steelMat);
  reactorRing.position.set(0, 0.06, 0.42);
  bodyPivot.add(reactorRing);

  // Sweeping orange-red UAC conduit cables linking torso to lower cybernetics
  for (const s of [-1, 1] as const) {
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.26, 0.22, 0.34),
      new THREE.Vector3(s * 0.54, 0.0, 0.38),
      new THREE.Vector3(s * 0.44, -0.32, 0.28),
    ]);
    bodyPivot.add(new THREE.Mesh(createTaperedTube(cableCurve, 12, 7, 0.048, 0.042), cableOrangeMat));
  }

  // --- Sculpted Massive Organic Chest, Rib Armor & Spine Vents ---
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.54, 0.78, 14), fleshMat);
  chest.scale.set(1.14, 1, 0.78);
  chest.position.set(0, 0.42, 0);
  chest.castShadow = true;
  bodyPivot.add(chest);

  for (const s of [-1, 1] as const) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), fleshMat);
    pec.scale.set(1.1, 0.78, 0.68);
    pec.position.set(s * 0.34, 0.5, 0.36);
    bodyPivot.add(pec);

    const shoulderPlate = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), uacArmorMat);
    shoulderPlate.scale.set(1.08, 0.85, 0.96);
    shoulderPlate.position.set(s * 0.78, 0.66, 0.02);
    bodyPivot.add(shoulderPlate);

    // Chitinous dorsal bone ridge spikes protruding along back
    for (let k = 0; k < 3; k++) {
      const vent = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32 - k * 0.05, 5), boneMat);
      vent.position.set(s * 0.22, 0.66 - k * 0.2, -0.48);
      vent.rotation.x = -0.68;
      bodyPivot.add(vent);
    }
  }

  // --- Sculpted Demonic Head with Broken Left Horn ---
  const headGroup = new THREE.Group();
  headGroup.name = 'HornCrown';
  headGroup.position.set(0, 0.98, 0.18);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), fleshMat);
  cranium.scale.set(1.06, 0.98, 1.14);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.28), darkFleshMat);
  brow.position.set(0, 0.12, 0.24);
  headGroup.add(brow);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.38), fleshMat);
  jaw.position.set(0, -0.16, 0.16);
  headGroup.add(jaw);

  const maw = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.1), socketMat);
  maw.position.set(0, -0.12, 0.33);
  headGroup.add(maw);

  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.052, 0.045), argentMat);
    eye.position.set(s * 0.14, 0.04, 0.31);
    eye.rotation.z = s * -0.18;
    headGroup.add(eye);

    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 5), boneMat);
    tusk.position.set(s * 0.14, -0.11, 0.36);
    tusk.rotation.x = 0.25;
    headGroup.add(tusk);
  }

  // Right horn: full sweeping ridged sickle horn
  const rHornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.18, 0.02),
    new THREE.Vector3(0.68, 0.38, -0.06),
    new THREE.Vector3(0.88, 0.72, 0.18),
    new THREE.Vector3(0.72, 0.94, 0.42),
  ]);
  headGroup.add(
    new THREE.Mesh(
      createTaperedTube(rHornCurve, 20, 10, 0.11, 0.02, {
        tipPinch: true,
        ridgeFreq: 9,
        ridgeAmp: 0.14,
      }),
      hornMat,
    ),
  );

  // Left horn: ICONIC snapped/broken half-horn with bone marrow tip!
  const lHornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.18, 0.02),
    new THREE.Vector3(-0.56, 0.34, -0.04),
    new THREE.Vector3(-0.66, 0.48, 0.06),
  ]);
  headGroup.add(
    new THREE.Mesh(
      createTaperedTube(lHornCurve, 12, 10, 0.11, 0.072, {
        ridgeFreq: 5,
        ridgeAmp: 0.14,
      }),
      hornMat,
    ),
  );
  const brokenCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.08, 7), boneMat);
  brokenCap.position.set(-0.66, 0.49, 0.07);
  brokenCap.rotation.z = 0.72;
  headGroup.add(brokenCap);

  // --- Right Arm: Armored Forearm + Integrated Demonic Bone/Argent Blade ---
  const clawArm = new THREE.Group();
  clawArm.position.set(0.92, 0.56, 0.04);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.56, 10), fleshMat);
  rUpper.position.set(0.06, -0.26, 0.02);
  clawArm.add(rUpper);
  const rFore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.54, 0.34), uacArmorMat);
  rFore.position.set(0.08, -0.72, 0.12);
  rFore.rotation.x = -0.35;
  clawArm.add(rFore);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(0.18, -0.24);
  bladeShape.lineTo(0.14, -1.24);
  bladeShape.lineTo(0, -1.56);
  bladeShape.lineTo(-0.1, -0.96);
  bladeShape.lineTo(-0.12, -0.22);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  bladeGeo.rotateY(Math.PI / 2);
  bladeGeo.translate(-0.028, -0.78, 0.32);
  const wristBlade = new THREE.Mesh(bladeGeo, boneMat);
  wristBlade.castShadow = true;
  clawArm.add(wristBlade);

  const bladeVein = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.18, 0.06), argentMat);
  bladeVein.position.set(0.02, -1.48, 0.34);
  clawArm.add(bladeVein);
  bodyPivot.add(clawArm);

  // --- Left Arm: Massive 6-Barrel UAC Rotary Missile Launcher ---
  const cannonPivot = new THREE.Group();
  cannonPivot.name = 'RocketCannon';
  cannonPivot.position.set(-0.94, 0.56, 0.08);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.86), uacArmorMat);
  housing.position.set(0, -0.14, 0.28);
  housing.castShadow = true;
  cannonPivot.add(housing);
  const ammoDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 12), cableOrangeMat);
  ammoDrum.rotation.z = Math.PI / 2;
  ammoDrum.position.set(-0.28, -0.2, 0.16);
  cannonPivot.add(ammoDrum);

  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(0, -0.14, 0.84);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.82, 8), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0);
    barrelGroup.add(barrel);
  }
  const barrelBand = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.028, 8, 18), uacArmorMat);
  barrelBand.position.z = 0.24;
  barrelGroup.add(barrelBand);
  const muzzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), argentMat);
  muzzleGlow.rotation.x = Math.PI / 2;
  muzzleGlow.position.z = 0.4;
  barrelGroup.add(muzzleGlow);
  cannonPivot.add(barrelGroup);
  bodyPivot.add(cannonPivot);

  const halo = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0xf97316,
    radius: 1.42,
    height: 3.3,
    size: 0.14,
    riseSpeed: 0.62,
    seed: 409,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'cyberdemon',
    root,
    naturalHeight: 3.55,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.28 : -0.28, 7.5, dt);
      root.rotation.y = curYaw;

      bodyPivot.position.y = THREE.MathUtils.damp(
        bodyPivot.position.y,
        1.56 + Math.sin(elapsed * 2.0) * 0.045 + (clip === 'slam' ? -0.22 : 0),
        8,
        dt,
      );
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'slam' ? 0.36 : clip === 'hitstun' ? -0.2 : 0.06,
        9,
        dt,
      );

      cannonPivot.rotation.x = THREE.MathUtils.damp(
        cannonPivot.rotation.x,
        clip === 'attack' ? -0.2 : clip === 'windup' ? -0.58 : 0.1,
        10,
        dt,
      );
      clawArm.rotation.x = THREE.MathUtils.damp(
        clawArm.rotation.x,
        clip === 'slam' ? 1.15 : clip === 'attack' ? -0.45 + Math.sin(elapsed * 14) * 0.3 : clip === 'windup' ? -1.05 : Math.sin(elapsed * 2) * 0.08,
        10,
        dt,
      );
      barrelGroup.rotation.z += dt * (clip === 'attack' || clip === 'windup' ? 16 : 2.6);
      reactor.scale.setScalar(1 + Math.sin(elapsed * (6 + rage * 6)) * 0.12);
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * ADAM SMASHER — Full-borg obsidian ballistic juggernaut with sloped tactical torso,
 * triple crimson optic visor, twin shoulder missile pods, chrome pistons, and autocannon arm.
 */
export function buildAdamSmasherRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'AdamSmasherRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const carbonTex = createBrushedArmorTextures(256, {
    baseHex: '#18181b',
    streakAlpha: 0.24,
    repeatX: 2,
    repeatY: 2,
    seed: 501,
  });
  const chromeTex = createBrushedArmorTextures(256, {
    baseHex: '#64748b',
    streakAlpha: 0.26,
    seed: 502,
  });

  const armorMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: carbonTex.map,
      roughnessMap: carbonTex.roughnessMap,
      normalMap: carbonTex.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.36,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
      emissive: 0x27080d,
      emissiveIntensity: 0.14,
    }),
  );
  const chromeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: chromeTex.map,
      roughnessMap: chromeTex.roughnessMap,
      normalMap: chromeTex.normalMap,
      roughness: 0.24,
      metalness: 0.96,
      emissive: 0x0f172a,
      emissiveIntensity: 0.08,
    }),
  );
  const opticMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfecdd3,
      roughness: 0.16,
      metalness: 0.2,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.8,
    }),
  );

  root.add(createContactShadowMesh(1.22, 0.56));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'BallisticTorso';
  bodyPivot.position.set(0, 1.4, 0);
  root.add(bodyPivot);

  // Sloped angular ballistic chestplate
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.42, -0.46);
  chestShape.lineTo(-0.68, 0.18);
  chestShape.lineTo(-0.52, 0.56);
  chestShape.lineTo(0.52, 0.56);
  chestShape.lineTo(0.68, 0.18);
  chestShape.lineTo(0.42, -0.46);
  chestShape.closePath();
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  chestGeo.center();
  bodyPivot.add(new THREE.Mesh(chestGeo, armorMat));

  // Brushed chrome hydraulic collarbone & spine rails
  const collarBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.62), chromeMat);
  collarBar.position.set(0, 0.48, 0.02);
  bodyPivot.add(collarBar);
  const chestStrip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.08), opticMat);
  chestStrip.position.set(0, 0.18, 0.3);
  bodyPivot.add(chestStrip);

  // Armored hydraulic legs
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.54, 0.32), armorMat);
    thigh.position.set(side * 0.3, -0.68, 0);
    bodyPivot.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.56, 8), chromeMat);
    shin.position.set(side * 0.3, -1.08, 0.02);
    bodyPivot.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.48), armorMat);
    foot.position.set(side * 0.3, -1.32, 0.08);
    bodyPivot.add(foot);
  }

  // Borg skull head with triple crimson optics
  const headGroup = new THREE.Group();
  headGroup.name = 'OpticHead';
  headGroup.position.set(0, 0.72, 0.1);
  headGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.34, 8), armorMat));
  const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.22), chromeMat);
  visorFrame.position.set(0, 0.04, 0.12);
  headGroup.add(visorFrame);
  for (let i = -1; i <= 1; i++) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), opticMat);
    eye.position.set(i * 0.095, 0.04, 0.235);
    headGroup.add(eye);
  }
  bodyPivot.add(headGroup);

  // Twin shoulder-mounted missile pods
  const podGroup = new THREE.Group();
  podGroup.name = 'MissilePod';
  podGroup.position.set(0, 0.74, -0.18);
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.44), armorMat);
    pod.position.set(side * 0.62, 0.06, 0);
    podGroup.add(pod);
    for (let m = -1; m <= 1; m += 2) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8), opticMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(side * 0.62 + m * 0.075, 0.1, 0.22);
      podGroup.add(tip);
    }
  }
  bodyPivot.add(podGroup);

  // Left heavy pneumatic fist arm
  const fistArm = new THREE.Group();
  fistArm.position.set(-0.78, 0.28, 0);
  fistArm.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), chromeMat));
  const forearmL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.3), armorMat);
  forearmL.position.set(0, -0.4, 0.12);
  fistArm.add(forearmL);
  bodyPivot.add(fistArm);

  // Right arm: heavy borg autocannon + glowing rails
  const cannonArm = new THREE.Group();
  cannonArm.name = 'AutocannonArm';
  cannonArm.position.set(0.8, 0.28, 0.04);
  cannonArm.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), chromeMat));
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.88), armorMat);
  gunBody.position.set(0, -0.22, 0.34);
  cannonArm.add(gunBody);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.66, 8), chromeMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.22, 0.94);
  cannonArm.add(barrel);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.82), opticMat);
  rail.position.set(0, -0.06, 0.42);
  cannonArm.add(rail);
  bodyPivot.add(cannonArm);

  const halo = createOrbitalParticleHalo({
    count: 34,
    colorHex: 0xf43f5e,
    radius: 1.12,
    height: 2.75,
    size: 0.13,
    riseSpeed: 0.44,
    seed: 509,
  });
  root.add(halo.points);

  let curYaw = 0;

  return {
    id: 'adam_smasher',
    root,
    naturalHeight: 3.1,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const rage = hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0;
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.32 : -0.32, 8, dt);
      root.rotation.y = curYaw;

      bodyPivot.position.y = THREE.MathUtils.damp(
        bodyPivot.position.y,
        1.4 + Math.sin(elapsed * 2.4) * 0.03 + (clip === 'slam' ? -0.24 : 0),
        9,
        dt,
      );
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'slam' ? 0.4 : clip === 'attack' ? 0.18 : clip === 'hitstun' ? -0.18 : 0.05,
        10,
        dt,
      );
      cannonArm.rotation.x = THREE.MathUtils.damp(
        cannonArm.rotation.x,
        clip === 'attack' ? -0.24 : clip === 'windup' ? -0.62 : 0.12,
        11,
        dt,
      );
      fistArm.rotation.x = THREE.MathUtils.damp(
        fistArm.rotation.x,
        clip === 'slam' ? 1.2 : clip === 'windup' ? -0.85 : Math.sin(elapsed * 2.4) * 0.08,
        11,
        dt,
      );
      podGroup.rotation.x = THREE.MathUtils.damp(
        podGroup.rotation.x,
        clip === 'windup' || clip === 'attack' ? -0.28 : 0,
        10,
        dt,
      );
      halo.update(dt, elapsed, rage);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
