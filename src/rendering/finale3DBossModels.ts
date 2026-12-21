import * as THREE from 'three';
import type { Finale3DBossId, Finale3DClipName } from './finale3DBossManifest';
import {
  createBrushedArmorTextures,
  createCausticRippleTextures,
  createContactShadowMesh,
  createGloveWeaveTextures,
  createOrbitalParticleHalo,
} from './finale3DTextures';
import {
  buildAdamSmasherRig,
  buildArtoriasRig,
  buildBowserRig,
  buildCyberdemonRig,
} from './finale3DBossModelsExtra';
import {
  buildHollowKnightRig,
  buildMetalSonicRig,
  buildSukunaRig,
} from './finale3DBossModelsFinale';
import {
  buildEggmanRig,
  buildFriezaRig,
  buildHadesRig,
  buildMuzanRig,
} from './finale3DBossModelsBatch2';
import {
  buildDioRig,
  buildMahoragaRig,
  buildUlquiorraRig,
} from './finale3DBossModelsBatch3';
import { buildAsmongoldRig } from './finale3DBossModelsAsmongold';
import { buildFilianRig } from './finale3DBossModelsFilian';

export interface ProceduralBossRig {
  id: Finale3DBossId;
  root: THREE.Group;
  /** Natural height in local units (normalized so pivot sits at bottom-center y=0). */
  naturalHeight: number;
  /** Collects meshes that should pulse briefly during hit flash. */
  flashMaterials: THREE.MeshStandardMaterial[];
  /** Stores original emissive color/intensity for hit-flash restoration. */
  baseEmissive: Array<{ color: number; intensity: number }>;
  /** Frame-rate independent procedural pose updater. */
  updatePose: (
    dt: number,
    elapsed: number,
    clip: Finale3DClipName,
    facing: 1 | -1,
    hitFlash: boolean,
    hpRatio: number,
  ) => void;
  /** Releases all geometries and materials owned by this procedural rig. */
  dispose: () => void;
}

const _colorTmp = new THREE.Color();

export function trackMaterial(
  list: THREE.MeshStandardMaterial[],
  base: Array<{ color: number; intensity: number }>,
  mat: THREE.MeshStandardMaterial,
): THREE.MeshStandardMaterial {
  list.push(mat);
  base.push({ color: mat.emissive.getHex(), intensity: mat.emissiveIntensity });
  return mat;
}

export function applyFlashAndDamage(
  rig: Pick<ProceduralBossRig, 'flashMaterials' | 'baseEmissive'>,
  hitFlash: boolean,
  hpRatio: number,
  elapsed: number,
): void {
  const rageBoost = hpRatio < 0.35 ? 1 + (0.35 - hpRatio) * 1.4 + Math.sin(elapsed * 7) * 0.12 : 1;
  for (let i = 0; i < rig.flashMaterials.length; i++) {
    const mat = rig.flashMaterials[i];
    const base = rig.baseEmissive[i];
    if (hitFlash) {
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = Math.max(base.intensity, 1.35);
    } else {
      _colorTmp.setHex(base.color);
      mat.emissive.copy(_colorTmp);
      mat.emissiveIntensity = base.intensity * rageBoost;
    }
  }
}

export function disposeObject3DTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) disposeSingleMaterial(m);
    } else if (mat) {
      disposeSingleMaterial(mat);
    }
  });
}

function disposeSingleMaterial(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  const texKeys: Array<keyof THREE.MeshStandardMaterial> = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'emissiveMap',
    'aoMap',
    'alphaMap',
  ];
  for (const k of texKeys) {
    const tex = std[k] as THREE.Texture | null | undefined;
    if (tex && typeof tex.dispose === 'function') {
      tex.dispose();
    }
  }
  mat.dispose();
}

/**
 * MASTER HAND — Sculpted ivory-porcelain gloved palm with articulated 5-finger
 * hierarchy, flared violet-trimmed cuff, and floating knuckle sigil ring.
 */
function buildMasterHandRig(): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'MasterHandRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const gloveTex = createGloveWeaveTextures(256);
  const gloveMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: gloveTex.map,
      roughnessMap: gloveTex.roughnessMap,
      normalMap: gloveTex.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.44,
      metalness: 0.04,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42,
      emissive: 0x312e81,
      emissiveIntensity: 0.08,
    }),
  );
  const seamMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.72,
      metalness: 0.15,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.1,
    }),
  );
  const cuffTrimMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.85,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.22,
    }),
  );
  const sigilMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      roughness: 0.2,
      metalness: 0.65,
      emissive: 0xc084fc,
      emissiveIntensity: 1.15,
    }),
  );

  const palmPivot = new THREE.Group();
  palmPivot.name = 'PalmRoot';
  palmPivot.position.set(0, 1.35, 0);
  root.add(palmPivot);

  // Beveled extruded gloved palm silhouette
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.56, -0.58);
  palmShape.quadraticCurveTo(-0.74, -0.1, -0.68, 0.48);
  palmShape.quadraticCurveTo(-0.52, 0.72, 0, 0.74);
  palmShape.quadraticCurveTo(0.56, 0.72, 0.66, 0.44);
  palmShape.quadraticCurveTo(0.76, -0.14, 0.56, -0.58);
  palmShape.quadraticCurveTo(0, -0.72, -0.56, -0.58);

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 16,
  });
  palmGeo.center();
  const palmMesh = new THREE.Mesh(palmGeo, gloveMat);
  palmPivot.add(palmMesh);

  // Three classic glove dorsal crease ribs
  for (let i = -1; i <= 1; i++) {
    const rib = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.46, 4, 8),
      seamMat,
    );
    rib.position.set(i * 0.22, 0.05, 0.31);
    rib.rotation.z = i * -0.09;
    palmPivot.add(rib);
  }

  // Sculpted flared wrist cuff (LatheGeometry)
  const cuffGroup = new THREE.Group();
  cuffGroup.name = 'WristCuff';
  cuffGroup.position.set(0, -0.82, 0);
  const cuffPts = [
    new THREE.Vector2(0.42, 0.28),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.62, -0.22),
    new THREE.Vector2(0.66, -0.34),
    new THREE.Vector2(0.54, -0.36),
    new THREE.Vector2(0.38, 0.24),
  ];
  const cuffGeo = new THREE.LatheGeometry(cuffPts, 24);
  const cuffMesh = new THREE.Mesh(cuffGeo, gloveMat);
  cuffGroup.add(cuffMesh);

  const cuffBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.49, 0.055, 10, 28),
    cuffTrimMat,
  );
  cuffBand.rotation.x = Math.PI / 2;
  cuffBand.position.y = 0.04;
  cuffGroup.add(cuffBand);
  palmPivot.add(cuffGroup);

  // Articulated 5-finger rig (proximal + distal joints)
  interface FingerRef {
    base: THREE.Group;
    tip: THREE.Group;
    restSpread: number;
    restBend: number;
  }
  const fingers: FingerRef[] = [];
  const fingerDefs = [
    { x: -0.5, y: 0.54, spread: 0.3, len1: 0.42, len2: 0.34, r: 0.125, name: 'IndexFinger' },
    { x: -0.17, y: 0.66, spread: 0.08, len1: 0.48, len2: 0.38, r: 0.13, name: 'MiddleFinger' },
    { x: 0.18, y: 0.62, spread: -0.12, len1: 0.44, len2: 0.35, r: 0.122, name: 'RingFinger' },
    { x: 0.49, y: 0.46, spread: -0.34, len1: 0.34, len2: 0.28, r: 0.105, name: 'PinkyFinger' },
  ];

  for (const def of fingerDefs) {
    const base = new THREE.Group();
    base.name = def.name;
    base.position.set(def.x, def.y, 0.02);
    base.rotation.z = def.spread;

    const seg1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(def.r, def.len1, 6, 12),
      gloveMat,
    );
    seg1.position.y = def.len1 * 0.55;
    base.add(seg1);

    const tip = new THREE.Group();
    tip.position.set(0, def.len1 + 0.08, 0);
    if (def.name === 'IndexFinger') tip.name = 'IndexTip';

    const seg2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(def.r * 0.84, def.len2, 6, 12),
      gloveMat,
    );
    seg2.position.y = def.len2 * 0.5;
    tip.add(seg2);

    const knuckleRing = new THREE.Mesh(
      new THREE.TorusGeometry(def.r * 0.92, 0.018, 8, 16),
      cuffTrimMat,
    );
    knuckleRing.rotation.x = Math.PI / 2;
    tip.add(knuckleRing);

    const tipPip = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), sigilMat);
    tipPip.position.set(0, def.len2 + 0.12, 0);
    tip.add(tipPip);

    base.add(tip);
    palmPivot.add(base);
    fingers.push({ base, tip, restSpread: def.spread, restBend: 0.22 });
  }

  // Opposable thumb on -X side
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-0.68, -0.1, 0.12);
  thumbBase.rotation.set(0.25, 0.2, 0.95);
  const thumbSeg1 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.145, 0.34, 6, 12),
    gloveMat,
  );
  thumbSeg1.position.y = 0.2;
  thumbBase.add(thumbSeg1);

  const thumbTip = new THREE.Group();
  thumbTip.position.set(0, 0.42, 0);
  const thumbSeg2 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.12, 0.28, 6, 12),
    gloveMat,
  );
  thumbSeg2.position.y = 0.15;
  thumbTip.add(thumbSeg2);
  thumbBase.add(thumbTip);
  palmPivot.add(thumbBase);

  // Floating arcane knuckle halo
  const sigilRing = new THREE.Group();
  sigilRing.name = 'SigilRing';
  sigilRing.position.set(0, 0.2, -0.46);
  const outerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.032, 10, 48),
    sigilMat,
  );
  sigilRing.add(outerHalo);
  const innerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.018, 8, 36),
    cuffTrimMat,
  );
  sigilRing.add(innerHalo);
  palmPivot.add(sigilRing);

  const mhHalo = createOrbitalParticleHalo({
    count: 34,
    colorHex: 0xc084fc,
    radius: 1.25,
    height: 2.8,
    size: 0.14,
    riseSpeed: 0.36,
    seed: 109,
  });
  root.add(mhHalo.points);

  let targetPitch = 0;
  let targetRoll = 0;
  let targetLift = 0;
  let targetCurl = 0.22;
  let curYaw = 0;

  return {
    id: 'master_hand',
    root,
    naturalHeight: 2.95,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      const yawTarget = facing === 1 ? 0.34 : -0.34;
      curYaw = THREE.MathUtils.damp(curYaw, yawTarget, 7.5, dt);
      root.rotation.y = curYaw;

      if (clip === 'windup') {
        targetPitch = -0.32;
        targetRoll = -0.25 * facing;
        targetLift = 0.26;
        targetCurl = 0.85;
      } else if (clip === 'slam') {
        targetPitch = 1.2;
        targetRoll = 0.05;
        targetLift = -0.36;
        targetCurl = 1.15;
      } else if (clip === 'attack') {
        targetPitch = 0.42;
        targetRoll = -0.42 * facing;
        targetLift = 0.08;
        targetCurl = 0.14;
      } else if (clip === 'hitstun') {
        targetPitch = -0.48;
        targetRoll = 0.32 * facing;
        targetLift = 0.1;
        targetCurl = -0.15;
      } else if (clip === 'stagger') {
        targetPitch = 0.25;
        targetRoll = Math.sin(elapsed * 8) * 0.24;
        targetLift = -0.16;
        targetCurl = 0.55;
      } else {
        targetPitch = Math.sin(elapsed * 1.9) * 0.12;
        targetRoll = Math.cos(elapsed * 1.4) * 0.08;
        targetLift = Math.sin(elapsed * 2.2) * 0.1;
        targetCurl = 0.22 + Math.sin(elapsed * 2.6) * 0.08;
      }

      palmPivot.rotation.x = THREE.MathUtils.damp(palmPivot.rotation.x, targetPitch, 9, dt);
      palmPivot.rotation.z = THREE.MathUtils.damp(palmPivot.rotation.z, targetRoll, 9, dt);
      palmPivot.position.y = THREE.MathUtils.damp(palmPivot.position.y, 1.35 + targetLift, 9, dt);

      for (let i = 0; i < fingers.length; i++) {
        const f = fingers[i];
        const pointOverride = clip === 'attack' && i === 0 ? -0.12 : targetCurl;
        const phaseWave = clip === 'idle' ? Math.sin(elapsed * 3.1 + i * 0.65) * 0.09 : 0;
        f.base.rotation.x = THREE.MathUtils.damp(
          f.base.rotation.x,
          pointOverride + phaseWave,
          11,
          dt,
        );
        f.tip.rotation.x = THREE.MathUtils.damp(
          f.tip.rotation.x,
          pointOverride * 0.9 + phaseWave * 0.6,
          11,
          dt,
        );
      }
      thumbBase.rotation.x = THREE.MathUtils.damp(
        thumbBase.rotation.x,
        0.25 + targetCurl * 0.45,
        10,
        dt,
      );
      sigilRing.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 2.4 : 0.7);
      mhHalo.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeObject3DTree(root);
    },
  };
}

/**
 * CHAOS ZERO — Translucent liquid-cobalt deity with sculpted tapered torso,
 * glowing floating brain core, sweeping TubeGeometry tendrils, and aqua crest.
 */
function buildChaosZeroRig(): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'ChaosZeroRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const causticTex = createCausticRippleTextures(256);
  const gelMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughnessMap: causticTex.roughnessMap,
      normalMap: causticTex.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      emissive: 0x0369a1,
      emissiveIntensity: 0.45,
    }),
  );

  const coreBrainMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      roughness: 0.25,
      metalness: 0.2,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.45,
    }),
  );

  const darkTrimMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.55,
      emissive: 0x0891b2,
      emissiveIntensity: 0.2,
    }),
  );

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'TorsoGel';
  bodyPivot.position.set(0, 1.38, 0);
  root.add(bodyPivot);

  // Sculpted LatheGeometry liquid-humanoid silhouette
  const torsoPts = [
    new THREE.Vector2(0.08, -1.25),
    new THREE.Vector2(0.32, -0.95),
    new THREE.Vector2(0.24, -0.35),
    new THREE.Vector2(0.46, 0.28),
    new THREE.Vector2(0.56, 0.52),
    new THREE.Vector2(0.28, 0.74),
    new THREE.Vector2(0.34, 0.98),
    new THREE.Vector2(0.18, 1.24),
    new THREE.Vector2(0.02, 1.32),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 24), gelMat);
  torsoMesh.renderOrder = 2;
  bodyPivot.add(torsoMesh);

  // Glowing inner brain core (rendered cleanly behind translucent outer shell)
  const coreGroup = new THREE.Group();
  coreGroup.name = 'CoreBrain';
  coreGroup.position.set(0, 0.48, 0);
  const brainMain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), coreBrainMat);
  brainMain.renderOrder = 1;
  coreGroup.add(brainMain);
  const spineCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.02, 1.35, 10),
    coreBrainMat,
  );
  spineCore.position.y = -0.68;
  spineCore.renderOrder = 1;
  coreGroup.add(spineCore);
  bodyPivot.add(coreGroup);

  // Sweeping head crest fins
  const crestGroup = new THREE.Group();
  crestGroup.name = 'CrownCrest';
  crestGroup.position.set(0, 1.02, 0);
  for (let i = -1; i <= 1; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(i * 0.14, 0.02, 0.05),
      new THREE.Vector3(i * 0.34, 0.22, -0.22),
      new THREE.Vector3(i * 0.48, -0.05, -0.64),
    ]);
    const fin = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.085, 8, false), gelMat);
    fin.renderOrder = 2;
    crestGroup.add(fin);
  }
  bodyPivot.add(crestGroup);

  // Glowing cyan visor eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), coreBrainMat);
    eye.position.set(side * 0.12, 0.96, 0.32);
    eye.rotation.z = side * -0.18;
    bodyPivot.add(eye);
  }

  // Articulated aquatic claw arms (TubeGeometry + armored wrist cuffs)
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.56, 0.46, 0);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.36, -0.12, 0.18),
      new THREE.Vector3(side * 0.52, -0.45, 0.32),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.125, 10, false), gelMat);
    armMesh.renderOrder = 2;
    armPivot.add(armMesh);

    const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 8, 18), darkTrimMat);
    wristRing.position.set(side * 0.5, -0.4, 0.3);
    wristRing.rotation.set(0.6, side * 0.4, 0);
    armPivot.add(wristRing);

    for (let c = 0; c < 3; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 6), coreBrainMat);
      claw.position.set(side * (0.52 + (c - 1) * 0.07), -0.6, 0.42 + (c === 1 ? 0.06 : 0));
      claw.rotation.set(Math.PI * 0.72, 0, side * -0.18);
      armPivot.add(claw);
    }

    bodyPivot.add(armPivot);
    arms.push(armPivot);
  }

  // Floating aqua aura rings + satellite chaos shards
  const auraRing = new THREE.Group();
  auraRing.name = 'AuraRing';
  auraRing.position.set(0, -0.35, 0);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.028, 8, 42), coreBrainMat);
  ring1.rotation.x = Math.PI * 0.48;
  auraRing.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 8, 36), darkTrimMat);
  ring2.rotation.set(Math.PI * 0.36, 0.4, 0);
  auraRing.add(ring2);
  bodyPivot.add(auraRing);

  const czHalo = createOrbitalParticleHalo({
    count: 44,
    colorHex: 0x67e8f9,
    radius: 1.02,
    height: 2.85,
    size: 0.15,
    riseSpeed: 0.45,
    seed: 119,
  });
  root.add(czHalo.points);

  let curYaw = 0;

  return {
    id: 'chaos_zero',
    root,
    naturalHeight: 2.85,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.28 : -0.28, 7.5, dt);
      root.rotation.y = curYaw;

      const hoverTarget = clip === 'slam' ? -0.22 : clip === 'windup' ? 0.22 : Math.sin(elapsed * 2.4) * 0.09;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 1.38 + hoverTarget, 8, dt);

      const torsoTilt =
        clip === 'attack' ? 0.28 : clip === 'hitstun' ? -0.32 : clip === 'slam' ? 0.44 : 0;
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, torsoTilt, 9, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(
        bodyPivot.rotation.z,
        clip === 'stagger' ? Math.sin(elapsed * 9) * 0.22 : Math.sin(elapsed * 1.4) * 0.05,
        9,
        dt,
      );

      const armRaise =
        clip === 'windup'
          ? -1.25
          : clip === 'slam'
            ? 0.95
            : clip === 'attack'
              ? -0.55
              : Math.sin(elapsed * 2.2) * 0.16;
      for (let i = 0; i < arms.length; i++) {
        const s = i === 0 ? -1 : 1;
        arms[i].rotation.x = THREE.MathUtils.damp(arms[i].rotation.x, armRaise, 10, dt);
        arms[i].rotation.z = THREE.MathUtils.damp(
          arms[i].rotation.z,
          s * (clip === 'windup' ? 0.4 : 0.12 + Math.cos(elapsed * 2 + i) * 0.08),
          10,
          dt,
        );
      }

      const pulse = 1 + Math.sin(elapsed * 5.2) * 0.11;
      coreGroup.scale.setScalar(pulse);
      auraRing.rotation.y += dt * (clip === 'attack' || clip === 'windup' ? 2.8 : 1.0);
      causticTex.normalMap.offset.y = (elapsed * 0.18) % 1;
      causticTex.roughnessMap.offset.y = (elapsed * 0.18) % 1;
      czHalo.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeObject3DTree(root);
    },
  };
}

/**
 * MALAKOR, SOUL OF CINDER — Colossal obsidian-armored lord with fluted crown helm,
 * molten-gold ribcage core, coiled greatsword, tattered ash cape, and ember halo.
 */
function buildSoulOfCinderRig(): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'SoulOfCinderRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const cinderTex = createBrushedArmorTextures(256, {
    baseHex: '#334155',
    streakAlpha: 0.22,
    moltenVeins: true,
    veinHex: '#ff6b1a',
    seed: 129,
  });
  const armorMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cinderTex.map,
      roughnessMap: cinderTex.roughnessMap,
      normalMap: cinderTex.normalMap,
      emissiveMap: cinderTex.emissiveMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.46,
      metalness: 0.86,
      emissive: 0xea580c,
      emissiveIntensity: 0.42,
    }),
  );
  root.add(createContactShadowMesh(1.18, 0.52));
  const darkIronMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.45,
      emissive: 0x450a0a,
      emissiveIntensity: 0.12,
    }),
  );
  const emberMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.22,
      metalness: 0.3,
      emissive: 0xf97316,
      emissiveIntensity: 1.55,
    }),
  );

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'ChestCore';
  bodyPivot.position.set(0, 1.38, 0);
  root.add(bodyPivot);

  // Armored fluted cuirass (beveled ExtrudeGeometry)
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.34, -0.45);
  chestShape.lineTo(-0.56, 0.28);
  chestShape.lineTo(-0.42, 0.56);
  chestShape.lineTo(0.42, 0.56);
  chestShape.lineTo(0.56, 0.28);
  chestShape.lineTo(0.34, -0.45);
  chestShape.closePath();

  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  chestGeo.center();
  const chestMesh = new THREE.Mesh(chestGeo, armorMat);
  bodyPivot.add(chestMesh);

  // Molten First Flame core & rib seams
  const coreHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), emberMat);
  coreHeart.position.set(0, 0.14, 0.26);
  bodyPivot.add(coreHeart);
  for (let i = 0; i < 3; i++) {
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.56 - i * 0.08, 0.036, 0.05),
      emberMat,
    );
    seam.position.set(0, -0.02 - i * 0.15, 0.25);
    bodyPivot.add(seam);
  }

  // Greaves / grounded legs down to y = 0
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.98, 10),
      darkIronMat,
    );
    leg.position.set(side * 0.24, -0.88, 0);
    bodyPivot.add(leg);
    const knee = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 6), armorMat);
    knee.position.set(side * 0.24, -0.78, 0.11);
    knee.rotation.x = Math.PI * 0.4;
    bodyPivot.add(knee);
  }

  // Layered spiked shoulder pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      armorMat,
    );
    pauldron.position.set(side * 0.62, 0.42, 0);
    pauldron.rotation.z = side * -0.45;
    bodyPivot.add(pauldron);

    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), armorMat);
    spike.position.set(side * 0.72, 0.72, 0);
    spike.rotation.z = side * -0.35;
    bodyPivot.add(spike);
  }

  // Crowned fluted helm with glowing amber visor slit
  const helmGroup = new THREE.Group();
  helmGroup.name = 'HelmCrown';
  helmGroup.position.set(0, 0.86, 0);
  const helmDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.42, 10),
    armorMat,
  );
  helmGroup.add(helmDome);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.08), emberMat);
  visor.position.set(0, 0.03, 0.21);
  helmGroup.add(visor);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const tine = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28 + (i % 2) * 0.12, 5), armorMat);
    tine.position.set(Math.cos(a) * 0.18, 0.3, Math.sin(a) * 0.18);
    tine.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
    helmGroup.add(tine);
  }
  const eclipseHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.032, 8, 42),
    emberMat,
  );
  eclipseHalo.position.set(0, 0.18, -0.32);
  helmGroup.add(eclipseHalo);
  bodyPivot.add(helmGroup);

  // Tattered ash cape ribbons
  const capeGroup = new THREE.Group();
  capeGroup.name = 'CapeRoot';
  capeGroup.position.set(0, 0.42, -0.26);
  for (let i = -1; i <= 1; i++) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 1.48 - Math.abs(i) * 0.18),
      darkIronMat,
    );
    strip.material.side = THREE.DoubleSide;
    strip.position.set(i * 0.32, -0.74, -0.08);
    strip.rotation.x = 0.22;
    capeGroup.add(strip);
  }
  bodyPivot.add(capeGroup);

  // Colossal Coiled Greatsword pivot
  const swordPivot = new THREE.Group();
  swordPivot.name = 'CoiledSword';
  swordPivot.position.set(0.68, 0.25, 0.16);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.56, 8), darkIronMat);
  swordPivot.add(hilt);
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.12), armorMat);
  crossguard.position.y = 0.26;
  swordPivot.add(crossguard);
  const bladeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.3, 0),
    new THREE.Vector3(0.08, 0.92, 0),
    new THREE.Vector3(-0.07, 1.48, 0),
    new THREE.Vector3(0.02, 2.04, 0),
  ]);
  const blade = new THREE.Mesh(new THREE.TubeGeometry(bladeCurve, 18, 0.068, 6, false), armorMat);
  swordPivot.add(blade);
  const emberEdge = new THREE.Mesh(
    new THREE.TubeGeometry(bladeCurve, 18, 0.028, 6, false),
    emberMat,
  );
  emberEdge.position.z = 0.05;
  swordPivot.add(emberEdge);
  bodyPivot.add(swordPivot);

  const socHalo = createOrbitalParticleHalo({
    count: 48,
    colorHex: 0xfb923c,
    radius: 1.08,
    height: 3.1,
    size: 0.16,
    riseSpeed: 0.58,
    seed: 139,
  });
  root.add(socHalo.points);

  let curYaw = 0;

  return {
    id: 'malakor_soul_of_cinder',
    root,
    naturalHeight: 3.1,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.32 : -0.32, 7.5, dt);
      root.rotation.y = curYaw;

      const breath = Math.sin(elapsed * 2.1) * 0.04;
      bodyPivot.position.y = THREE.MathUtils.damp(
        bodyPivot.position.y,
        1.38 + breath + (clip === 'stagger' ? -0.18 : 0),
        8,
        dt,
      );
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        clip === 'attack' || clip === 'slam' ? 0.26 : clip === 'hitstun' ? -0.22 : 0.04,
        9,
        dt,
      );

      let swordAngleZ = -0.38 + Math.sin(elapsed * 2.1) * 0.06;
      let swordAngleX = 0.22;
      if (clip === 'windup') {
        swordAngleZ = -1.25;
        swordAngleX = -0.58;
      } else if (clip === 'attack') {
        swordAngleZ = 0.72;
        swordAngleX = 1.1;
      } else if (clip === 'slam') {
        swordAngleZ = 0.1;
        swordAngleX = 1.48;
      } else if (clip === 'stagger') {
        swordAngleZ = -0.18;
        swordAngleX = 0.65;
      }
      swordPivot.rotation.z = THREE.MathUtils.damp(swordPivot.rotation.z, swordAngleZ, 11, dt);
      swordPivot.rotation.x = THREE.MathUtils.damp(swordPivot.rotation.x, swordAngleX, 11, dt);

      capeGroup.rotation.x = 0.12 + Math.sin(elapsed * 3.4) * 0.14;
      eclipseHalo.rotation.z += dt * (clip === 'windup' || clip === 'attack' ? 2.1 : 0.65);
      socHalo.update(dt, elapsed, hpRatio < 0.5 ? (0.5 - hpRatio) * 2 : 0);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeObject3DTree(root);
    },
  };
}

export function createProceduralFinale3DBoss(id: Finale3DBossId): ProceduralBossRig {
  switch (id) {
    case 'master_hand':
      return buildMasterHandRig();
    case 'chaos_zero':
      return buildChaosZeroRig();
    case 'malakor_soul_of_cinder':
      return buildSoulOfCinderRig();
    case 'ds_artorias':
      return buildArtoriasRig(disposeObject3DTree);
    case 'bowser':
      return buildBowserRig(disposeObject3DTree);
    case 'cyberdemon':
      return buildCyberdemonRig(disposeObject3DTree);
    case 'adam_smasher':
      return buildAdamSmasherRig(disposeObject3DTree);
    case 'jjk_boss_sukuna':
      return buildSukunaRig(disposeObject3DTree);
    case 'hk_boss_hollow_knight':
      return buildHollowKnightRig(disposeObject3DTree);
    case 'sg_boss_metal_sonic':
      return buildMetalSonicRig(disposeObject3DTree);
    case 'db_boss_frieza':
      return buildFriezaRig(disposeObject3DTree);
    case 'sg_boss_eggman':
      return buildEggmanRig(disposeObject3DTree);
    case 'hd_boss_hades':
      return buildHadesRig(disposeObject3DTree);
    case 'kny_boss_muzan':
      return buildMuzanRig(disposeObject3DTree);
    case 'jjk_boss_mahoraga':
      return buildMahoragaRig(disposeObject3DTree);
    case 'bl_boss_ulquiorra':
      return buildUlquiorraRig(disposeObject3DTree);
    case 'jojo_boss_dio':
      return buildDioRig(disposeObject3DTree);
    case 'asmongold':
      return buildAsmongoldRig(disposeObject3DTree);
    case 'filian':
      return buildFilianRig(disposeObject3DTree);
  }
}
