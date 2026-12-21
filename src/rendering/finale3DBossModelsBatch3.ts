import * as THREE from 'three';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createOrbitalParticleHalo,
} from './finale3DTextures';

/** Shared beveled heart shape used for DIO's headband, belt, and knee-pad motifs. */
function createHeartGeometry(scale = 1, depth = 0.045): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.46 * scale);
  s.bezierCurveTo(-0.55 * scale, -0.1 * scale, -0.68 * scale, 0.34 * scale, -0.34 * scale, 0.46 * scale);
  s.bezierCurveTo(-0.12 * scale, 0.54 * scale, -0.02 * scale, 0.36 * scale, 0, 0.24 * scale);
  s.bezierCurveTo(0.02 * scale, 0.36 * scale, 0.12 * scale, 0.54 * scale, 0.34 * scale, 0.46 * scale);
  s.bezierCurveTo(0.68 * scale, 0.34 * scale, 0.55 * scale, -0.1 * scale, 0, -0.46 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: 0.022 * scale,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/** Shared tapered horn or tail curve built with variable radius along a CatmullRomCurve3. */
function createTaperedTube(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number,
  tipPinch = false,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const vertexCount = (segments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, p);
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    const rBase = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.85));
    const r = tipPinch && t > 0.92 ? rBase * Math.max(0.08, (1 - t) / 0.08) : rBase;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const vi = i * (radialSegments + 1) + j;
      positions[vi * 3] = p.x + r * (cos * n.x + sin * b.x);
      positions[vi * 3 + 1] = p.y + r * (cos * n.y + sin * b.y);
      positions[vi * 3 + 2] = p.z + r * (cos * n.z + sin * b.z);
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t;
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const bIdx = a + radialSegments + 1;
      const c = bIdx + 1;
      const d = a + 1;
      indices.push(a, bIdx, d, bIdx, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * MAHORAGA — Eight-Handled Sword Divergent Sila Divine General (Jujutsu Kaisen).
 * Towering chalk-alabaster muscular shikigami with winged eye-sockets, trailing
 * occipital crest tail, dark pleated hakama, strapped Sword of Extermination on
 * the right forearm, and floating mechanical golden Eight-Handled Dharma Wheel.
 */
export function buildMahoragaRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'MahoragaRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const stoneTex = createBrushedArmorTextures(256, {
    baseHex: '#e2e8f0',
    streakAlpha: 0.1,
    repeatX: 2,
    repeatY: 3,
    seed: 910,
  });
  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xeef2f6,
      map: stoneTex.map,
      roughnessMap: stoneTex.roughnessMap,
      normalMap: stoneTex.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.56,
      metalness: 0.04,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      emissive: 0x1e293b,
      emissiveIntensity: 0.08,
    }),
  );

  const skinShadeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xbac3cf,
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0x0f172a,
      emissiveIntensity: 0.08,
    }),
  );

  const goldTex = createBrushedArmorTextures(256, {
    baseHex: '#f4c430',
    streakAlpha: 0.22,
    repeatX: 3,
    repeatY: 1,
    seed: 912,
  });
  const dharmaGoldMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xf6c945,
      map: goldTex.map,
      roughnessMap: goldTex.roughnessMap,
      normalMap: goldTex.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
      emissive: 0xb45309,
      emissiveIntensity: 0.34,
    }),
  );

  const hakamaMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x191c22,
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x090d16,
      emissiveIntensity: 0.06,
      side: THREE.DoubleSide,
    }),
  );

  const sashWhiteMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );

  const strapMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x262932,
      roughness: 0.72,
      metalness: 0.22,
    }),
  );

  const swordSteelMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.14,
      metalness: 0.95,
      clearcoat: 0.7,
      clearcoatRoughness: 0.1,
      emissive: 0xfef08a,
      emissiveIntensity: 0.28,
    }),
  );

  const swordEdgeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.15,
      metalness: 0.15,
      emissive: 0xfacc15,
      emissiveIntensity: 1.55,
    }),
  );

  const darkMouthMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.88,
    metalness: 0.05,
  });

  root.add(createContactShadowMesh(1.38, 0.52));

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'MahoragaTorso';
  bodyPivot.position.set(0, 0, 0);
  root.add(bodyPivot);

  // --- Legs & Clawed Bare Feet (grounded flush at y = 0) ---
  const createLeg = (side: 1 | -1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.44, 1.32, 0);

    // Thigh (under hakama pleats)
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.68, 12), skinMat);
    thigh.position.set(0, -0.34, 0.02);
    leg.add(thigh);

    // Pleated Hakama trouser flare (front, outer, inner panels)
    const flareShape = new THREE.Shape();
    flareShape.moveTo(-0.32, 0);
    flareShape.lineTo(0.32, 0);
    flareShape.lineTo(0.5, -0.96);
    flareShape.lineTo(0.16, -0.88);
    flareShape.lineTo(0, -0.99);
    flareShape.lineTo(-0.18, -0.88);
    flareShape.lineTo(-0.48, -0.97);
    flareShape.closePath();
    const pleatGeo = new THREE.ExtrudeGeometry(flareShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.01,
      bevelSegments: 1,
    });
    pleatGeo.center();

    const frontPleat = new THREE.Mesh(pleatGeo, hakamaMat);
    frontPleat.position.set(0, -0.45, 0.24);
    frontPleat.rotation.x = -0.14;
    leg.add(frontPleat);

    const backPleat = new THREE.Mesh(pleatGeo, hakamaMat);
    backPleat.position.set(0, -0.45, -0.24);
    backPleat.rotation.x = 0.14;
    leg.add(backPleat);

    const outerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.56, 0.94, 8, 1, true), hakamaMat);
    outerCone.position.set(0, -0.46, 0);
    leg.add(outerCone);

    // Calf & Ankle
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.52, 12), skinMat);
    calf.position.set(0, -0.98, 0.02);
    leg.add(calf);

    // Dark shin wrap band above ankle
    const shinBand = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.032, 8, 14), strapMat);
    shinBand.rotation.x = Math.PI / 2;
    shinBand.position.set(0, -0.98, 0.02);
    leg.add(shinBand);

    // Bare titan foot grounded cleanly at y = 0 (since leg.y = 1.32)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.54), skinMat);
    foot.position.set(0, -1.23, 0.12);
    foot.castShadow = true;
    leg.add(foot);

    // 3 clawed toes flush at ground
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.16, 6), skinShadeMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(t * 0.11, -1.28, 0.44);
      leg.add(toe);
    }
    return leg;
  };
  bodyPivot.add(createLeg(-1), createLeg(1));

  // --- Waist Obi Sash & Hanging Sacred Cords ---
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.46, 14), hakamaMat);
  pelvis.position.set(0, 1.38, 0);
  bodyPivot.add(pelvis);

  const obi = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.1, 10, 20), strapMat);
  obi.rotation.x = Math.PI / 2;
  obi.scale.set(1.06, 0.78, 1);
  obi.position.set(0, 1.58, 0);
  bodyPivot.add(obi);

  // Off-white rope belt & knot
  const ropeBelt = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.052, 8, 22), sashWhiteMat);
  ropeBelt.rotation.x = Math.PI / 2;
  ropeBelt.scale.set(1.05, 0.8, 1);
  ropeBelt.position.set(0, 1.58, 0.02);
  bodyPivot.add(ropeBelt);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), sashWhiteMat);
  knot.position.set(0, 1.58, 0.56);
  bodyPivot.add(knot);

  const frontClothShape = new THREE.Shape();
  frontClothShape.moveTo(-0.26, 0);
  frontClothShape.lineTo(0.26, 0);
  frontClothShape.lineTo(0.32, -0.82);
  frontClothShape.lineTo(0, -0.94);
  frontClothShape.lineTo(-0.32, -0.82);
  frontClothShape.closePath();
  const frontClothGeo = new THREE.ExtrudeGeometry(frontClothShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  const frontCloth = new THREE.Mesh(frontClothGeo, hakamaMat);
  frontCloth.position.set(0, 1.54, 0.44);
  frontCloth.rotation.x = -0.14;
  bodyPivot.add(frontCloth);

  // Twin side white tassels
  for (const s of [-1, 1] as const) {
    const tasselCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.14, 1.56, 0.56),
      new THREE.Vector3(s * 0.24, 1.24, 0.58),
      new THREE.Vector3(s * 0.2, 0.92, 0.52),
    ]);
    const tassel = new THREE.Mesh(createTaperedTube(tasselCurve, 10, 7, 0.045, 0.028), sashWhiteMat);
    bodyPivot.add(tassel);
  }

  // --- Towering Muscular Upper Torso ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.66, 0);
  bodyPivot.add(torsoPivot);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.54, 0.56, 14), skinMat);
  waist.scale.set(1.06, 1, 0.72);
  waist.position.set(0, 0.28, 0);
  torsoPivot.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.64, 0.78, 16), skinMat);
  chest.scale.set(1.12, 1, 0.74);
  chest.position.set(0, 0.88, 0.02);
  chest.castShadow = true;
  torsoPivot.add(chest);

  // Sculpted pectoral plates
  for (const s of [-1, 1] as const) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), skinMat);
    pec.scale.set(1.06, 0.78, 0.64);
    pec.position.set(s * 0.36, 1.0, 0.38);
    torsoPivot.add(pec);
  }

  // Ribbed abdominal blocks
  for (let row = 0; row < 3; row++) {
    for (const s of [-1, 1] as const) {
      const ab = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinShadeMat);
      ab.scale.set(1.05, 0.72, 0.55);
      ab.position.set(s * 0.16, 0.64 - row * 0.2, 0.39 - row * 0.03);
      torsoPivot.add(ab);
    }
  }

  // Broad Trapezius yoke
  const traps = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.84, 0.38, 14), skinMat);
  traps.scale.set(1.15, 1, 0.68);
  traps.position.set(0, 1.32, -0.02);
  torsoPivot.add(traps);

  // Subtle gold collar talisman strip across upper sternum
  const collarStrip = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.028, 6, 18, Math.PI * 1.15), dharmaGoldMat);
  collarStrip.rotation.set(Math.PI / 2, 0, Math.PI * 0.92);
  collarStrip.position.set(0, 1.24, 0.18);
  torsoPivot.add(collarStrip);

  // --- Sculpted Pale Helmet-Head, Winged Eye-Sockets & Trailing Occipital Crest Tail ---
  const headGroup = new THREE.Group();
  headGroup.name = 'MahoragaHead';
  headGroup.position.set(0, 1.72, 0.12);
  torsoPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.14, 1.18);
  cranium.position.set(0, 0.1, -0.02);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Prominent brow & jaw helmet ridge
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.42), skinMat);
  jaw.position.set(0, -0.14, 0.16);
  headGroup.add(jaw);

  const mouthRecess = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.12), darkMouthMat);
  mouthRecess.position.set(0, -0.16, 0.34);
  headGroup.add(mouthRecess);

  // Clenched white teeth grid
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.042, 0.06), sashWhiteMat);
  teeth.position.set(0, -0.16, 0.37);
  headGroup.add(teeth);

  // Signature twin swept-back curved winged eye-appendages (4 beveled blades per side!)
  const createEyeWing = (side: 1 | -1) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.25, 0.1, 0.2);

    const bladeLengths = [0.68, 0.56, 0.44, 0.31];
    for (let i = 0; i < bladeLengths.length; i++) {
      const len = bladeLengths[i];
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0.07 - i * 0.01);
      bladeShape.quadraticCurveTo(len * 0.55, 0.18 - i * 0.02, len, 0.06 - i * 0.015);
      bladeShape.quadraticCurveTo(len * 0.48, -0.07, 0, -0.05);
      bladeShape.closePath();
      const geo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 1,
      });
      const blade = new THREE.Mesh(geo, i % 2 === 0 ? skinMat : skinShadeMat);
      blade.scale.x = side;
      blade.position.set(0, 0.08 - i * 0.07, -i * 0.04);
      blade.rotation.y = side * (-0.52 - i * 0.1);
      blade.rotation.z = side * (0.28 - i * 0.16);
      wing.add(blade);
    }
    return wing;
  };
  headGroup.add(createEyeWing(-1), createEyeWing(1));

  // Sweeping bone-like occipital crest tail curving down the back
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, -0.18),
    new THREE.Vector3(0, 0.52, -0.58),
    new THREE.Vector3(0, 0.12, -0.88),
    new THREE.Vector3(0, -0.58, -0.96),
    new THREE.Vector3(0, -1.24, -0.78),
  ]);
  const crestTail = new THREE.Mesh(
    createTaperedTube(crestCurve, 22, 10, 0.22, 0.05, true),
    skinMat,
  );
  crestTail.castShadow = true;
  headGroup.add(crestTail);

  // Subtle dorsal ridge rings along the head-tail
  for (let i = 1; i <= 5; i++) {
    const pt = crestCurve.getPoint(i / 6);
    const seg = new THREE.Mesh(
      new THREE.TorusGeometry(0.18 - i * 0.022, 0.02, 6, 12),
      skinShadeMat,
    );
    seg.position.copy(pt);
    seg.rotation.x = Math.PI * 0.42 + i * 0.08;
    headGroup.add(seg);
  }

  // --- Floating Mechanical Golden Eight-Handled Dharma Wheel ---
  const wheelPivot = new THREE.Group();
  wheelPivot.name = 'DharmaWheel';
  wheelPivot.position.set(0, 2.74, -0.12);
  wheelPivot.rotation.x = Math.PI * 0.18;
  torsoPivot.add(wheelPivot);

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.068, 12, 36), dharmaGoldMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.castShadow = true;
  wheelPivot.add(outerRim);

  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.052, 10, 24), dharmaGoldMat);
  innerRim.rotation.x = Math.PI / 2;
  wheelPivot.add(innerRim);

  const hubBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 12), dharmaGoldMat);
  wheelPivot.add(hubBoss);

  const handleProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.058, 0.03),
    new THREE.Vector2(0.044, 0.16),
    new THREE.Vector2(0.095, 0.24),
    new THREE.Vector2(0.088, 0.3),
    new THREE.Vector2(0, 0.34),
  ];
  const handleGeo = new THREE.LatheGeometry(handleProfile, 12);
  handleGeo.rotateZ(-Math.PI / 2);

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI * 2) / 8;
    const spokeGroup = new THREE.Group();
    spokeGroup.rotation.y = angle;

    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.82, 8), dharmaGoldMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.position.x = 0.5;
    spokeGroup.add(spoke);

    const handle = new THREE.Mesh(handleGeo, dharmaGoldMat);
    handle.position.x = 0.92;
    spokeGroup.add(handle);

    wheelPivot.add(spokeGroup);
  }

  // --- Arms & Right Forearm Sword of Extermination ---
  const createArm = (side: 1 | -1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 1.02, 1.18, 0.02);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), skinMat);
    deltoid.scale.set(1.06, 1.02, 0.92);
    deltoid.castShadow = true;
    armPivot.add(deltoid);

    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.72, 12), skinMat);
    bicep.position.set(side * 0.08, -0.44, 0.04);
    bicep.rotation.z = side * 0.14;
    armPivot.add(bicep);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.16, -0.82, 0.08);
    armPivot.add(forearmPivot);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.74, 12), skinMat);
    forearm.position.set(0, -0.34, 0.1);
    forearm.rotation.x = -0.34;
    forearmPivot.add(forearm);

    // Dark wrist/forearm brace straps
    for (let k = 0; k < 2; k++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.22 - k * 0.02, 0.036, 8, 14), strapMat);
      band.position.set(0, -0.18 - k * 0.24, 0.04 + k * 0.08);
      band.rotation.x = Math.PI / 2 - 0.34;
      forearmPivot.add(band);
    }

    // Clawed Fist
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.32), skinMat);
    fist.position.set(0, -0.7, 0.26);
    forearmPivot.add(fist);

    for (let c = -1.5; c <= 1.5; c += 1) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.15, 6), skinShadeMat);
      claw.rotation.x = Math.PI * 0.85;
      claw.position.set(c * 0.07, -0.84, 0.38);
      forearmPivot.add(claw);
    }

    // Right arm mounts the Sword of Extermination
    if (side === 1) {
      const swordGroup = new THREE.Group();
      swordGroup.name = 'SwordOfExtermination';
      swordGroup.position.set(0.24, -0.22, 0.16);
      swordGroup.rotation.x = -0.26;
      forearmPivot.add(swordGroup);

      // Hilt cradle strapped to forearm
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.22), strapMat);
      swordGroup.add(cradle);

      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.46), dharmaGoldMat);
      guard.position.set(0.02, -0.32, 0.06);
      swordGroup.add(guard);

      // Broad positive-energy sacred blade
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0);
      bladeShape.lineTo(0.14, -0.18);
      bladeShape.lineTo(0.14, -1.68);
      bladeShape.lineTo(0, -2.02);
      bladeShape.lineTo(-0.14, -1.68);
      bladeShape.lineTo(-0.14, -0.18);
      bladeShape.closePath();
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.048,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.018,
        bevelSegments: 2,
      });
      bladeGeo.rotateY(Math.PI / 2);
      bladeGeo.translate(-0.024, -0.32, 0.06);
      const blade = new THREE.Mesh(bladeGeo, swordSteelMat);
      blade.castShadow = true;
      swordGroup.add(blade);

      // Glowing golden-white Reverse Cursed Energy edge strips
      const edgeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.56, 0.055), swordEdgeMat);
      edgeLeft.position.set(0.02, -1.24, 0.2);
      swordGroup.add(edgeLeft);

      const edgeRight = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.56, 0.055), swordEdgeMat);
      edgeRight.position.set(0.02, -1.24, -0.08);
      swordGroup.add(edgeRight);
    }

    return { armPivot, forearmPivot };
  };

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoPivot.add(leftArm.armPivot, rightArm.armPivot);

  const halo = createOrbitalParticleHalo({
    count: 42,
    colorHex: 0xfacc15,
    radius: 1.55,
    height: 4.5,
    size: 0.13,
    riseSpeed: 0.45,
    seed: 915,
  });
  root.add(halo.points);

  let wheelSpinAccum = 0;
  let lastClip = 'idle';

  return {
    id: 'jjk_boss_mahoraga',
    root,
    naturalHeight: 4.68,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      root.scale.x = facing;
      const breathe = Math.sin(elapsed * 2.2) * 0.04;
      bodyPivot.position.y = Math.max(0, breathe * 0.25);

      let torsoPitch = 0.06 + breathe * 0.5;
      let rArmX = -0.22;
      let rArmZ = -0.18;
      let lArmX = -0.12;
      let lArmZ = 0.16;

      if (clip === 'windup') {
        torsoPitch = -0.22;
        rArmX = -1.65;
        rArmZ = -0.45;
        lArmX = -0.7;
        lArmZ = 0.55;
      } else if (clip === 'attack') {
        torsoPitch = 0.34;
        rArmX = -0.55 + Math.sin(elapsed * 16) * 0.38;
        rArmZ = 0.52;
        lArmX = 0.25;
      } else if (clip === 'slam') {
        torsoPitch = 0.52;
        rArmX = -0.18;
        rArmZ = 0.1;
        lArmX = -0.28;
        lArmZ = -0.2;
      } else if (clip === 'hitstun') {
        torsoPitch = -0.28;
        rArmZ = -0.52;
        lArmZ = 0.52;
      } else if (clip === 'stagger') {
        torsoPitch = 0.38;
        rArmX = 0.22;
        lArmX = 0.28;
      }

      // Adaptation wheel click-turn impulse on windup/slam transition
      if (clip !== lastClip && (clip === 'windup' || clip === 'slam')) {
        wheelSpinAccum += Math.PI / 4; // iconic 45° one-handle click!
      }
      lastClip = clip;

      torsoPivot.rotation.x = THREE.MathUtils.damp(torsoPivot.rotation.x, torsoPitch, 9, dt);
      rightArm.armPivot.rotation.x = THREE.MathUtils.damp(rightArm.armPivot.rotation.x, rArmX, 11, dt);
      rightArm.armPivot.rotation.z = THREE.MathUtils.damp(rightArm.armPivot.rotation.z, rArmZ, 11, dt);
      leftArm.armPivot.rotation.x = THREE.MathUtils.damp(leftArm.armPivot.rotation.x, lArmX, 10, dt);
      leftArm.armPivot.rotation.z = THREE.MathUtils.damp(leftArm.armPivot.rotation.z, lArmZ, 10, dt);
      headGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.08;

      const targetWheelRot =
        wheelSpinAccum + elapsed * (clip === 'attack' || clip === 'windup' ? 0.65 : 0.22);
      wheelPivot.rotation.y = THREE.MathUtils.damp(wheelPivot.rotation.y, targetWheelRot, 7, dt);
      wheelPivot.position.y = 2.74 + Math.sin(elapsed * 2.4) * 0.08;

      halo.update(dt, elapsed, hpRatio < 0.35 ? 1 : 0.25);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * ULQUIORRA CIFER (SEGUNDA ETAPA) — Espada #4 (Bleach).
 * Bone-white upper torso with void Hollow hole & dripping black markings, shaggy
 * black hair, vivid green sclera & yellow slit eyes with thick black tear streaks,
 * long snow-white curved horns, colossal jet-black bat wings with thumb claws,
 * black-furred taloned limbs, prehensile arrowhead tail, and glowing emerald
 * Lanza del Relámpago energy javelin.
 */
export function buildUlquiorraRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'UlquiorraRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const skinTex = createBrushedArmorTextures(256, {
    baseHex: '#f1f5f9',
    streakAlpha: 0.06,
    repeatX: 2,
    repeatY: 2,
    seed: 930,
  });

  const boneWhiteMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f4f6,
      map: skinTex.map,
      roughnessMap: skinTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
      emissive: 0x052e16,
      emissiveIntensity: 0.06,
    }),
  );

  const blackFurMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x0b0c10,
      roughness: 0.92,
      metalness: 0.02,
      emissive: 0x020617,
      emissiveIntensity: 0.08,
    }),
  );

  const wingMembraneMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x101218,
      roughness: 0.62,
      metalness: 0.08,
      side: THREE.DoubleSide,
      emissive: 0x052e16,
      emissiveIntensity: 0.14,
    }),
  );

  const wingBoneMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x1f2430,
      roughness: 0.46,
      metalness: 0.18,
    }),
  );

  const scleraGreenMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      roughness: 0.2,
      metalness: 0.05,
      emissive: 0x22c55e,
      emissiveIntensity: 1.25,
    }),
  );

  const irisYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.18,
    emissive: 0xeab308,
    emissiveIntensity: 1.5,
  });

  const voidHoleMat = new THREE.MeshBasicMaterial({ color: 0x020305 });

  const lanzaMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xbbf7d0,
      roughness: 0.12,
      metalness: 0.1,
      emissive: 0x10b981,
      emissiveIntensity: 2.05,
    }),
  );

  const lanzaCoreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.1,
    emissive: 0x4ade80,
    emissiveIntensity: 2.4,
  });

  root.add(createContactShadowMesh(1.32, 0.48));

  const floatPivot = new THREE.Group();
  floatPivot.name = 'UlquiorraFloatPivot';
  floatPivot.position.set(0, 1.54, 0);
  root.add(floatPivot);

  // --- Slender Hovering Black-Furred Legs & Taloned Feet ---
  const createTalonLeg = (side: 1 | -1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.28, -0.05, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.72, 10), blackFurMat);
    thigh.position.set(side * 0.04, -0.34, 0.04);
    thigh.rotation.x = side === 1 ? -0.18 : 0.12;
    thigh.rotation.z = side * 0.06;
    leg.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.68, 10), blackFurMat);
    shin.position.set(side * 0.06, -0.94, side === 1 ? 0.06 : -0.12);
    shin.rotation.x = side === 1 ? 0.2 : 0.34;
    leg.add(shin);

    // Curved raptor-like Hollow talons
    for (let t = -1; t <= 1; t++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.22, 6), boneWhiteMat);
      talon.rotation.x = Math.PI * 0.72;
      talon.position.set(side * 0.06 + t * 0.055, -1.26, (side === 1 ? 0.12 : -0.14) + 0.08);
      leg.add(talon);
    }
    return leg;
  };
  floatPivot.add(createTalonLeg(-1), createTalonLeg(1));

  // Black fur pelvic waist tuft
  const waistFur = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.44, 12), blackFurMat);
  waistFur.scale.set(1.06, 1, 0.78);
  waistFur.position.set(0, 0.02, 0);
  floatPivot.add(waistFur);

  // Jagged black fur transition flares around hips
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), blackFurMat);
    tuft.position.set(Math.cos(a) * 0.32, -0.14, Math.sin(a) * 0.24);
    tuft.rotation.x = Math.PI + Math.sin(a) * 0.22;
    tuft.rotation.z = -Math.cos(a) * 0.22;
    floatPivot.add(tuft);
  }

  // --- Lean Bone-White Upper Torso + Enlarged Hollow Hole + Black Drip Markings ---
  const torsoPivot = new THREE.Group();
  torsoPivot.name = 'UlquiorraTorso';
  torsoPivot.position.set(0, 0.2, 0);
  floatPivot.add(torsoPivot);

  const abs = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.29, 0.56, 12), boneWhiteMat);
  abs.scale.set(1.05, 1, 0.72);
  abs.position.set(0, 0.28, 0);
  torsoPivot.add(abs);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.38, 0.66, 14), boneWhiteMat);
  chest.scale.set(1.08, 1, 0.74);
  chest.position.set(0, 0.84, 0);
  chest.castShadow = true;
  torsoPivot.add(chest);

  // Hollow Hole cavity on sternum
  const holeRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 18), blackFurMat);
  holeRim.position.set(0, 0.9, 0.38);
  torsoPivot.add(holeRim);
  const holeVoid = new THREE.Mesh(new THREE.CircleGeometry(0.112, 16), voidHoleMat);
  holeVoid.position.set(0, 0.9, 0.385);
  torsoPivot.add(holeVoid);

  // Iconic black liquid markings dripping downward from the Hollow Hole
  const dripXs = [-0.08, -0.025, 0.03, 0.085];
  const dripLens = [0.42, 0.62, 0.54, 0.36];
  for (let i = 0; i < dripXs.length; i++) {
    const x0 = dripXs[i];
    const dripCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, 0.82, 0.38),
      new THREE.Vector3(x0 * 1.18, 0.82 - dripLens[i] * 0.5, 0.34),
      new THREE.Vector3(x0 * 0.9, 0.82 - dripLens[i], 0.29),
    ]);
    const drip = new THREE.Mesh(createTaperedTube(dripCurve, 10, 6, 0.028, 0.009), blackFurMat);
    torsoPivot.add(drip);
  }

  // --- Head, Shaggy Jet-Black Hair, Green Sclera Eyes, Thick Tear Streaks & Snow-White Horns ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.04);
  torsoPivot.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.28, 10), boneWhiteMat);
  neck.position.set(0, -0.22, -0.02);
  headGroup.add(neck);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), boneWhiteMat);
  face.scale.set(0.92, 1.12, 0.98);
  face.castShadow = true;
  headGroup.add(face);

  // Vivid green sclera + golden cat-slit iris + thick black tear markings
  for (const s of [-1, 1] as const) {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.056, 0.03), scleraGreenMat);
    sclera.position.set(s * 0.095, 0.03, 0.245);
    sclera.rotation.z = s * -0.14;
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.05, 0.036), irisYellowMat);
    iris.position.set(s * 0.095, 0.03, 0.252);
    headGroup.add(iris);

    // Signature widened black tear streaks cascading down cheeks
    const tearCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.095, 0.0, 0.255),
      new THREE.Vector3(s * 0.1, -0.1, 0.245),
      new THREE.Vector3(s * 0.09, -0.22, 0.2),
    ]);
    const tear = new THREE.Mesh(createTaperedTube(tearCurve, 8, 6, 0.024, 0.011), blackFurMat);
    headGroup.add(tear);
  }

  // Shaggy jet-black hair locks framing face & crown
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), blackFurMat);
  hairCap.scale.set(1.02, 1.08, 1.06);
  hairCap.position.set(0, 0.06, -0.02);
  headGroup.add(hairCap);

  for (let i = -3; i <= 3; i++) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34 + (i % 2 === 0 ? 0.06 : 0), 6), blackFurMat);
    lock.position.set(i * 0.085, 0.16 - Math.abs(i) * 0.03, i === 0 ? 0.22 : -0.16 + Math.abs(i) * 0.04);
    lock.rotation.x = i === 0 ? 2.65 : -2.6;
    lock.rotation.z = i * 0.18;
    headGroup.add(lock);
  }

  // Two long, slender snow-white curved horns sweeping sharply upward & outward
  for (const s of [-1, 1] as const) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.19, 0.16, 0.02),
      new THREE.Vector3(s * 0.56, 0.38, -0.06),
      new THREE.Vector3(s * 0.78, 0.78, -0.14),
      new THREE.Vector3(s * 0.66, 1.24, -0.12),
    ]);
    const horn = new THREE.Mesh(createTaperedTube(hornCurve, 18, 10, 0.092, 0.018, true), boneWhiteMat);
    horn.castShadow = true;
    headGroup.add(horn);
  }

  // --- Colossal Jet-Black Bat Wings (with skeletal arms, thumb claws & scalloped membranes) ---
  const createBatWing = (side: 1 | -1) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.34, 1.02, -0.26);

    // Sculpted membrane silhouette (scalloped concave trailing edges!)
    const m = new THREE.Shape();
    m.moveTo(0, 0);
    m.lineTo(1.22, 1.28);
    m.lineTo(2.48, 1.56);
    m.quadraticCurveTo(2.12, 0.96, 2.38, 0.54);
    m.quadraticCurveTo(1.88, 0.26, 2.02, -0.34);
    m.quadraticCurveTo(1.32, -0.22, 1.24, -0.96);
    m.quadraticCurveTo(0.66, -0.58, 0.18, -0.98);
    m.closePath();

    const membraneGeo = new THREE.ExtrudeGeometry(m, {
      depth: 0.032,
      bevelEnabled: false,
    });
    const membrane = new THREE.Mesh(membraneGeo, wingMembraneMat);
    membrane.scale.x = side;
    membrane.castShadow = true;
    wingPivot.add(membrane);

    // Wing bone frame spars (arm → high elbow → 3 sweeping finger ribs)
    const upperArm = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.02),
      new THREE.Vector3(side * 0.65, 0.66, 0.05),
      new THREE.Vector3(side * 1.22, 1.28, 0.04),
    ]);
    wingPivot.add(new THREE.Mesh(createTaperedTube(upperArm, 10, 7, 0.088, 0.068), wingBoneMat));

    const fingers: Array<[number, number]> = [
      [2.48, 1.56],
      [2.38, 0.54],
      [2.02, -0.34],
      [1.24, -0.96],
    ];
    for (const [fx, fy] of fingers) {
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.22, 1.28, 0.04),
        new THREE.Vector3(side * (1.22 + (fx - 1.22) * 0.52), 1.28 + (fy - 1.28) * 0.45, 0.06),
        new THREE.Vector3(side * fx, fy, 0.02),
      ]);
      wingPivot.add(new THREE.Mesh(createTaperedTube(fCurve, 10, 6, 0.052, 0.016, true), wingBoneMat));
    }

    // Prominent sharp bone claw at upper wing joint
    const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.28, 6), boneWhiteMat);
    thumbClaw.position.set(side * 1.22, 1.44, 0.06);
    thumbClaw.rotation.z = side * 0.25;
    wingPivot.add(thumbClaw);

    wingPivot.rotation.y = side * -0.36;
    return wingPivot;
  };
  const leftWing = createBatWing(-1);
  const rightWing = createBatWing(1);
  torsoPivot.add(leftWing, rightWing);

  // --- Long Prehensile Tail Ending in Bony Arrowhead Blade ---
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.02, -0.24);
  torsoPivot.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, -0.45, -0.68),
    new THREE.Vector3(-0.35, -0.22, -1.28),
    new THREE.Vector3(0.28, 0.52, -1.42),
  ]);
  const tailMesh = new THREE.Mesh(createTaperedTube(tailCurve, 24, 8, 0.072, 0.032), blackFurMat);
  tailPivot.add(tailMesh);

  const tailTipPt = tailCurve.getPoint(1);
  const tipBladeShape = new THREE.Shape();
  tipBladeShape.moveTo(0, 0.24);
  tipBladeShape.lineTo(0.11, -0.06);
  tipBladeShape.lineTo(0, -0.14);
  tipBladeShape.lineTo(-0.11, -0.06);
  tipBladeShape.closePath();
  const tipBlade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tipBladeShape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008 }),
    boneWhiteMat,
  );
  tipBlade.position.copy(tailTipPt);
  tipBlade.rotation.z = -0.35;
  tailPivot.add(tipBlade);

  // --- Arms (Bone-White Upper Arms → Black-Furred Clawed Forearms) & Lanza del Relámpago ---
  const createArm = (side: 1 | -1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.64, 1.06, 0.02);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), boneWhiteMat);
    armPivot.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.52, 10), boneWhiteMat);
    upper.position.set(side * 0.06, -0.28, 0.02);
    upper.rotation.z = side * 0.18;
    armPivot.add(upper);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.58, 10), blackFurMat);
    forearm.position.set(side * 0.16, -0.68, 0.16);
    forearm.rotation.x = -0.46;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), blackFurMat);
    hand.position.set(side * 0.18, -0.92, 0.34);
    armPivot.add(hand);

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.15, 5), boneWhiteMat);
      claw.rotation.x = Math.PI * 0.78;
      claw.position.set(side * 0.18 + c * 0.045, -1.0, 0.42);
      armPivot.add(claw);
    }

    let lanzaPivot: THREE.Group | null = null;
    if (side === 1) {
      lanzaPivot = new THREE.Group();
      lanzaPivot.name = 'LanzaDelRelampago';
      lanzaPivot.position.set(0.22, -0.88, 0.36);
      lanzaPivot.rotation.set(Math.PI * 0.36, 0.06, -0.14);
      armPivot.add(lanzaPivot);

      // Condensed glowing emerald Reishi shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 3.6, 10), lanzaMat);
      shaft.position.y = 0.45;
      lanzaPivot.add(shaft);

      // Inner white-hot spiritual core
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 3.4, 8), lanzaCoreMat);
      core.position.y = 0.45;
      lanzaPivot.add(core);

      // Spearhead flare
      const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.86, 6), lanzaMat);
      spearTip.position.y = 2.52;
      lanzaPivot.add(spearTip);

      // Iconic jagged cross-guard energy flares near the grip
      for (const gs of [-1, 1] as const) {
        const flare = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.62, 5), lanzaMat);
        flare.position.set(gs * 0.24, 0.28, 0);
        flare.rotation.z = gs * -1.08;
        lanzaPivot.add(flare);
      }

      const tailSpike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.52, 6), lanzaMat);
      tailSpike.rotation.x = Math.PI;
      tailSpike.position.y = -1.48;
      lanzaPivot.add(tailSpike);
    }

    return { armPivot, lanzaPivot };
  };

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoPivot.add(leftArm.armPivot, rightArm.armPivot);

  const halo = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0x22c55e,
    radius: 1.75,
    height: 4.5,
    size: 0.12,
    riseSpeed: 0.52,
    seed: 938,
  });
  root.add(halo.points);

  return {
    id: 'bl_boss_ulquiorra',
    root,
    naturalHeight: 4.62,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      root.scale.x = facing;
      const hover = Math.sin(elapsed * 2.5) * 0.14;
      floatPivot.position.y = 1.54 + hover;

      let wingSweep = -0.36 + Math.sin(elapsed * 3.1) * 0.12;
      let torsoTilt = 0.04;
      let rArmX = -0.25;
      let lArmX = 0.1;

      if (clip === 'windup') {
        wingSweep = -0.68;
        torsoTilt = -0.18;
        rArmX = -1.55;
        lArmX = -0.45;
      } else if (clip === 'attack') {
        wingSweep = -0.12;
        torsoTilt = 0.28;
        rArmX = -0.6 + Math.sin(elapsed * 14) * 0.28;
        lArmX = 0.35;
      } else if (clip === 'slam') {
        wingSweep = 0.18;
        torsoTilt = 0.44;
        rArmX = 0.2;
      } else if (clip === 'hitstun') {
        wingSweep = -0.58;
        torsoTilt = -0.26;
      } else if (clip === 'stagger') {
        wingSweep = 0.42;
        torsoTilt = 0.32;
      }

      leftWing.rotation.y = THREE.MathUtils.damp(leftWing.rotation.y, -wingSweep, 9, dt);
      rightWing.rotation.y = THREE.MathUtils.damp(rightWing.rotation.y, wingSweep, 9, dt);
      torsoPivot.rotation.x = THREE.MathUtils.damp(torsoPivot.rotation.x, torsoTilt, 9, dt);
      rightArm.armPivot.rotation.x = THREE.MathUtils.damp(rightArm.armPivot.rotation.x, rArmX, 11, dt);
      leftArm.armPivot.rotation.x = THREE.MathUtils.damp(leftArm.armPivot.rotation.x, lArmX, 10, dt);

      tailPivot.rotation.y = Math.sin(elapsed * 2.8) * 0.22;
      tailPivot.rotation.x = Math.cos(elapsed * 2.1) * 0.12;
      if (rightArm.lanzaPivot) {
        const pulse = 1 + Math.sin(elapsed * 9) * 0.04;
        rightArm.lanzaPivot.scale.set(pulse, 1, pulse);
      }

      halo.update(dt, elapsed, hpRatio < 0.35 ? 1 : 0.3);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}

/**
 * DIO (THE WORLD) — Part 3: Stardust Crusaders (JoJo's Bizarre Adventure).
 * Dual-figure theatrical showcase: DIO in canary-yellow cropped jacket, tight black
 * tank top, green heart headband/belt/knee-pads, curled gold boots, and orbiting
 * silver throwing knives — towered over by his golden Stand *THE WORLD* with
 * Egyptian-crown helmet, twin silver Holy Diver air tanks/hoses, and a giant
 * spinning brass Time-Stop Clockwork Halo.
 */
export function buildDioRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'DioTheWorldRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  const jacketTex = createBrushedArmorTextures(256, {
    baseHex: '#facc15',
    streakAlpha: 0.12,
    repeatX: 2,
    repeatY: 2,
    seed: 950,
  });

  const yellowClothMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      map: jacketTex.map,
      roughnessMap: jacketTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.12,
      clearcoat: 0.22,
      clearcoatRoughness: 0.4,
      emissive: 0x713f12,
      emissiveIntensity: 0.12,
    }),
  );

  const blackTankMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x111318,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xf5d6b8,
      roughness: 0.52,
      metalness: 0.02,
    }),
  );

  const blondHairMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      roughness: 0.42,
      metalness: 0.22,
      clearcoat: 0.3,
      emissive: 0xa16207,
      emissiveIntensity: 0.12,
    }),
  );

  const emeraldHeartMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      roughness: 0.2,
      metalness: 0.45,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      emissive: 0x059669,
      emissiveIntensity: 0.38,
    }),
  );

  const standGoldMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xf5be18,
      map: jacketTex.map,
      roughnessMap: jacketTex.roughnessMap,
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      emissive: 0x92400e,
      emissiveIntensity: 0.24,
    }),
  );

  const standGreenMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0x059669,
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 0.65,
      emissive: 0x047857,
      emissiveIntensity: 0.2,
    }),
  );

  const chromeMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.65,
    }),
  );

  const redEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    roughness: 0.2,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
  });

  const standEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.15,
    emissive: 0xfacc15,
    emissiveIntensity: 2.1,
  });

  const heartGeo = createHeartGeometry(0.28, 0.045);
  const smallHeartGeo = createHeartGeometry(0.18, 0.036);

  root.add(createContactShadowMesh(1.45, 0.52));

  // =========================================================================
  // 1. DIO (Foreground, grounded at y = 0)
  // =========================================================================
  const dioPivot = new THREE.Group();
  dioPivot.name = 'DioForeground';
  dioPivot.position.set(-0.22, 0, 0.42);
  root.add(dioPivot);

  // Legs, Green Heart Knee-Pads & Curled-Toe Gold Boots
  for (const s of [-1, 1] as const) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.28, 1.48, 0);
    leg.rotation.z = s * 0.05;

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.78, 12), yellowClothMat);
    thigh.position.set(0, -0.36, 0);
    leg.add(thigh);

    // Signature green knee pad + beveled heart emblem
    const kneePad = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.24, 12), emeraldHeartMat);
    kneePad.position.set(0, -0.76, 0.03);
    leg.add(kneePad);
    const kneeHeart = new THREE.Mesh(heartGeo, emeraldHeartMat);
    kneeHeart.scale.setScalar(0.82);
    kneeHeart.position.set(0, -0.76, 0.18);
    leg.add(kneeHeart);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.56, 12), yellowClothMat);
    shin.position.set(0, -1.08, 0);
    leg.add(shin);

    // Gold curled-toe boot grounded flush at y = 0
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.48), standGoldMat);
    boot.position.set(0, -1.39, 0.1);
    boot.castShadow = true;
    leg.add(boot);

    const curlToe = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), standGoldMat);
    curlToe.rotation.x = 0.78;
    curlToe.position.set(0, -1.33, 0.36);
    leg.add(curlToe);

    dioPivot.add(leg);
  }

  // Green belt + hanging straps + central Heart buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.072, 8, 18), emeraldHeartMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.08, 0.76, 1);
  belt.position.set(0, 1.54, 0);
  dioPivot.add(belt);

  const beltHeart = new THREE.Mesh(heartGeo, emeraldHeartMat);
  beltHeart.position.set(0, 1.54, 0.3);
  dioPivot.add(beltHeart);

  for (const s of [-1, 1] as const) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.03), emeraldHeartMat);
    strap.position.set(s * 0.18, 1.32, 0.28);
    strap.rotation.z = s * 0.12;
    dioPivot.add(strap);
  }

  // Tight matte black tank top torso
  const dioTorso = new THREE.Group();
  dioTorso.position.set(0, 1.58, 0);
  dioPivot.add(dioTorso);

  const tankAb = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.29, 0.46, 12), blackTankMat);
  tankAb.scale.set(1.08, 1, 0.72);
  tankAb.position.y = 0.22;
  dioTorso.add(tankAb);

  const tankChest = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.35, 0.56, 14), blackTankMat);
  tankChest.scale.set(1.12, 1, 0.74);
  tankChest.position.y = 0.68;
  tankChest.castShadow = true;
  dioTorso.add(tankChest);

  // Cropped Yellow Bolero Jacket framing left/right sides & upturned collar
  for (const s of [-1, 1] as const) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.64, 0.44), yellowClothMat);
    panel.position.set(s * 0.34, 0.72, -0.02);
    dioTorso.add(panel);

    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.12), yellowClothMat);
    lapel.position.set(s * 0.19, 0.74, 0.24);
    lapel.rotation.z = s * -0.14;
    dioTorso.add(lapel);
  }
  const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.62, 0.18), yellowClothMat);
  jacketBack.position.set(0, 0.73, -0.22);
  dioTorso.add(jacketBack);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.085, 8, 16, Math.PI * 1.25),
    yellowClothMat,
  );
  collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.88);
  collar.position.set(0, 1.02, -0.08);
  dioTorso.add(collar);

  // Choker & Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.24, 10), skinMat);
  neck.position.set(0, 1.08, 0.02);
  dioTorso.add(neck);
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 6, 14), blackTankMat);
  choker.rotation.x = Math.PI / 2;
  choker.position.set(0, 1.07, 0.02);
  dioTorso.add(choker);

  // DIO Head, Green Heart Headband & Spiky Feathered Blond Hair
  const dioHead = new THREE.Group();
  dioHead.position.set(0, 1.38, 0.05);
  dioTorso.add(dioHead);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  headMesh.scale.set(0.94, 1.08, 0.96);
  headMesh.castShadow = true;
  dioHead.add(headMesh);

  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.024), redEyeMat);
    eye.position.set(s * 0.082, 0.02, 0.215);
    eye.rotation.z = s * -0.14;
    dioHead.add(eye);
  }

  // Green Headband + Central Beveled Heart
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.026, 8, 20), emeraldHeartMat);
  headband.rotation.x = Math.PI / 2;
  headband.scale.set(0.96, 0.98, 1);
  headband.position.set(0, 0.1, 0);
  dioHead.add(headband);
  const browHeart = new THREE.Mesh(smallHeartGeo, emeraldHeartMat);
  browHeart.position.set(0, 0.1, 0.238);
  dioHead.add(browHeart);

  // Iconic spiky feathered blond hair sweeping outward & backward
  for (let i = 0; i < 11; i++) {
    const ang = ((i - 5) / 5) * 1.25;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42 + (i % 2) * 0.08, 6), blondHairMat);
    spike.position.set(Math.sin(ang) * 0.22, 0.2 + Math.cos(ang) * 0.06, -0.06 - Math.abs(ang) * 0.04);
    spike.rotation.z = -ang * 0.72;
    spike.rotation.x = -0.35;
    dioHead.add(spike);
  }

  // DIO Arms (striking theatrical pose)
  const createDioArm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.54, 0.9, 0.02);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.48, 10), yellowClothMat);
    sleeve.position.set(side * 0.08, -0.22, 0.04);
    sleeve.rotation.z = side * 0.26;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.48, 10), skinMat);
    forearm.position.set(side * 0.18, -0.56, 0.16);
    forearm.rotation.x = -0.52;
    pivot.add(forearm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 6, 12), emeraldHeartMat);
    cuff.rotation.x = Math.PI / 2 - 0.52;
    cuff.position.set(side * 0.18, -0.7, 0.24);
    pivot.add(cuff);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
    fist.position.set(side * 0.18, -0.76, 0.3);
    pivot.add(fist);
    return pivot;
  };
  const dioLeftArm = createDioArm(-1);
  const dioRightArm = createDioArm(1);
  dioTorso.add(dioLeftArm, dioRightArm);

  // Orbiting Throwing Knives poised on DIO's flank
  const knifeGroup = new THREE.Group();
  knifeGroup.name = 'ThrowingKnives';
  knifeGroup.position.set(-0.92, 2.38, 0.45);
  root.add(knifeGroup);
  for (let i = 0; i < 4; i++) {
    const knife = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.56, 4), chromeMat);
    blade.rotation.x = Math.PI / 2;
    blade.scale.set(0.42, 1, 1);
    blade.position.z = 0.28;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), blackTankMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.z = -0.09;
    knife.add(blade, handle);
    knife.position.set((i % 2) * -0.18, (i - 1.5) * 0.28, (i - 1.5) * 0.06);
    knife.rotation.y = 0.22;
    knifeGroup.add(knife);
  }

  // =========================================================================
  // 2. THE WORLD (Colossal Golden Armored Stand Looming Behind Right-Center)
  // =========================================================================
  const standPivot = new THREE.Group();
  standPivot.name = 'TheWorldStand';
  standPivot.position.set(0.68, 2.02, -0.56);
  root.add(standPivot);

  const standAbs = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.4, 0.66, 12), standGreenMat);
  standAbs.scale.set(1.06, 1, 0.72);
  standAbs.position.y = 0.06;
  standPivot.add(standAbs);

  const standBeltHeart = new THREE.Mesh(heartGeo, standGreenMat);
  standBeltHeart.scale.setScalar(1.15);
  standBeltHeart.position.set(0, -0.2, 0.36);
  standPivot.add(standBeltHeart);

  const standChest = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.58, 0.92, 14), standGoldMat);
  standChest.scale.set(1.12, 1, 0.76);
  standChest.position.y = 0.78;
  standChest.castShadow = true;
  standPivot.add(standChest);

  // Iconic green X-straps across The World's golden chest
  for (const s of [-1, 1] as const) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.04, 0.1), standGreenMat);
    strap.position.set(0, 0.78, 0.56);
    strap.rotation.z = s * 0.62;
    standPivot.add(strap);
  }

  // Twin Silver Oxygen Tanks & Curved Air Hoses (Holy Diver tribute!)
  for (const s of [-1, 1] as const) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.72, 6, 12), chromeMat);
    tank.position.set(s * 0.28, 0.86, -0.58);
    standPivot.add(tank);

    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.14, 8), standGoldMat);
    valve.position.set(s * 0.28, 1.4, -0.58);
    standPivot.add(valve);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.28, 1.44, -0.58),
      new THREE.Vector3(s * 0.52, 1.48, -0.32),
      new THREE.Vector3(s * 0.48, 1.08, 0.04),
    ]);
    standPivot.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 12, 0.036, 7, false), standGreenMat));
  }

  // Egyptian-Crown / Diving-Bell Helmet Head of The World
  const standHead = new THREE.Group();
  standHead.position.set(0, 1.54, 0.14);
  standPivot.add(standHead);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), standGoldMat);
  helmet.scale.set(0.95, 1.06, 1.06);
  standHead.add(helmet);

  // Iconic towering angled gold brow crown
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.34, 0);
  crownShape.lineTo(-0.42, 0.44);
  crownShape.lineTo(-0.14, 0.3);
  crownShape.lineTo(0, 0.56);
  crownShape.lineTo(0.14, 0.3);
  crownShape.lineTo(0.42, 0.44);
  crownShape.lineTo(0.34, 0);
  crownShape.closePath();
  const crownGeo = new THREE.ExtrudeGeometry(crownShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  crownGeo.center();
  const crown = new THREE.Mesh(crownGeo, standGoldMat);
  crown.position.set(0, 0.38, 0.06);
  standHead.add(crown);

  for (const s of [-1, 1] as const) {
    const sEye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.03), standEyeMat);
    sEye.position.set(s * 0.12, 0.02, 0.32);
    sEye.rotation.z = s * -0.18;
    standHead.add(sEye);

    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.24), standGoldMat);
    cheek.position.set(s * 0.25, -0.06, 0.18);
    standHead.add(cheek);
  }

  // Stand Broad Pauldrons & Heavy Piston Punching Arms
  const createStandArm = (side: 1 | -1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.02, 1.08, 0.06);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), standGoldMat);
    pauldron.scale.set(1.12, 0.88, 1.02);
    arm.add(pauldron);

    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 16), standGreenMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.position.y = -0.14;
    arm.add(pRim);

    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.62, 10), standGoldMat);
    bicep.position.set(side * 0.08, -0.44, 0.08);
    arm.add(bicep);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.19, 0.72, 10), standGoldMat);
    gauntlet.position.set(side * 0.14, -0.78, 0.42);
    gauntlet.rotation.x = -1.18;
    arm.add(gauntlet);

    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.28), standGreenMat);
    knuckle.position.set(side * 0.14, -0.92, 0.78);
    arm.add(knuckle);

    return arm;
  };
  const standLeftArm = createStandArm(-1);
  const standRightArm = createStandArm(1);
  standPivot.add(standLeftArm, standRightArm);

  // =========================================================================
  // 3. GIANT SPINNING TIME-STOP CLOCKWORK HALO
  // =========================================================================
  const clockPivot = new THREE.Group();
  clockPivot.name = 'TimeStopClockHalo';
  clockPivot.position.set(0.2, 2.75, -1.28);
  root.add(clockPivot);

  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.052, 10, 48), standGoldMat);
  clockPivot.add(clockRim);
  const clockInner = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.022, 8, 40), standGreenMat);
  clockPivot.add(clockInner);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 3 === 0 ? 0.068 : 0.036, i % 3 === 0 ? 0.24 : 0.14, 0.04),
      standGoldMat,
    );
    tick.position.set(Math.sin(a) * 1.33, Math.cos(a) * 1.33, 0);
    tick.rotation.z = -a;
    clockPivot.add(tick);
  }

  const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.052, 1.05, 0.045), standGoldMat);
  minuteHand.geometry.translate(0, 0.44, 0);
  const minuteGroup = new THREE.Group();
  minuteGroup.add(minuteHand);
  clockPivot.add(minuteGroup);

  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.68, 0.055), emeraldHeartMat);
  hourHand.geometry.translate(0, 0.26, 0.03);
  const hourGroup = new THREE.Group();
  hourGroup.add(hourHand);
  clockPivot.add(hourGroup);

  const halo = createOrbitalParticleHalo({
    count: 46,
    colorHex: 0xfacc15,
    radius: 1.72,
    height: 4.3,
    size: 0.13,
    riseSpeed: 0.4,
    seed: 958,
  });
  root.add(halo.points);

  return {
    id: 'jojo_boss_dio',
    root,
    naturalHeight: 4.55,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      root.scale.x = facing;
      const hover = Math.sin(elapsed * 2.1) * 0.09;
      standPivot.position.y = 2.02 + hover;

      let standZ = -0.56;
      let standTilt = 0.05;
      let lPunchZ = 0;
      let rPunchZ = 0;
      let knifeAdvance = 0;
      let clockSpeed = 0.45;

      if (clip === 'windup') {
        // Time-stop freeze ("ZA WARUDO!")
        standZ = -0.35;
        standTilt = -0.14;
        clockSpeed = 0.02;
        knifeAdvance = 0.35;
      } else if (clip === 'attack') {
        // MUDA-MUDA rapid Stand barrage!
        standZ = 0.15;
        standTilt = 0.18;
        lPunchZ = Math.sin(elapsed * 28) * 0.36 + 0.32;
        rPunchZ = Math.sin(elapsed * 28 + Math.PI) * 0.36 + 0.32;
        knifeAdvance = 0.95;
        clockSpeed = 1.6;
      } else if (clip === 'slam') {
        standZ = 0.25;
        standTilt = 0.46;
        lPunchZ = 0.55;
        rPunchZ = 0.55;
        clockSpeed = 2.1;
      } else if (clip === 'hitstun') {
        standTilt = -0.24;
      } else if (clip === 'stagger') {
        standTilt = 0.28;
        clockSpeed = -0.3;
      }

      standPivot.position.z = THREE.MathUtils.damp(standPivot.position.z, standZ, 10, dt);
      standPivot.rotation.x = THREE.MathUtils.damp(standPivot.rotation.x, standTilt, 10, dt);
      standLeftArm.position.z = THREE.MathUtils.damp(standLeftArm.position.z, 0.06 + lPunchZ, 18, dt);
      standRightArm.position.z = THREE.MathUtils.damp(standRightArm.position.z, 0.06 + rPunchZ, 18, dt);

      dioLeftArm.rotation.x = Math.sin(elapsed * 1.9) * 0.08 - (clip === 'windup' ? 0.55 : 0);
      dioRightArm.rotation.x = -Math.sin(elapsed * 1.9) * 0.08 - (clip === 'attack' ? 0.65 : 0);

      knifeGroup.position.z = THREE.MathUtils.damp(knifeGroup.position.z, 0.45 + knifeAdvance, 11, dt);
      knifeGroup.position.y = 2.38 + Math.sin(elapsed * 3.4) * 0.1;

      minuteGroup.rotation.z -= dt * clockSpeed * 1.4;
      hourGroup.rotation.z -= dt * clockSpeed * 0.35;

      halo.update(dt, elapsed, hpRatio < 0.35 ? 1 : 0.25);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
