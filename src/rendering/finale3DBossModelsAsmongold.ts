import * as THREE from 'three';
import { createTaperedTube } from './finale3DGeometry';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createOrbitalParticleHalo,
} from './finale3DTextures';

/** Procedural worn cotton jersey fabric texture ("Same Shirt" matte charcoal tee). */
function createCottonTeeTexture(size = 256): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#363b44';
  ctx.fillRect(0, 0, size, size);

  // Subtle heather cotton knit variation
  let seed = 42069;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const lum = 48 + Math.round(rand() * 26);
    ctx.fillStyle = `rgba(${lum}, ${lum + 3}, ${lum + 8}, 0.24)`;
    ctx.fillRect(x, y, 2, 1);
  }
  // Soft vertical draped fabric creases
  for (let i = 0; i < 7; i++) {
    const gx = (i + 0.5) * (size / 7) + (rand() - 0.5) * 14;
    const grad = ctx.createLinearGradient(gx - 12, 0, gx + 12, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, i % 2 === 0 ? 'rgba(18,22,28,0.34)' : 'rgba(110,120,136,0.14)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(gx - 12, 0, 24, size);
  }

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rCtx = r.getContext('2d')!;
  rCtx.fillStyle = '#ebebeb';
  rCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    rCtx.fillStyle = y % 4 === 0 ? '#dcdcdc' : '#f4f4f4';
    rCtx.fillRect(0, y, size, 1);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(r);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

/** Procedural diagonal indigo denim twill texture with subtle worn knee fade. */
function createDenimTexture(size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d415c';
  ctx.fillRect(0, 0, size, size);

  // Diagonal twill weave
  ctx.strokeStyle = 'rgba(22,32,48,0.45)';
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  // Subtle worn center fade
  const fade = ctx.createLinearGradient(0, 0, size, 0);
  fade.addColorStop(0, 'rgba(18,26,38,0.28)');
  fade.addColorStop(0.5, 'rgba(96,128,166,0.24)');
  fade.addColorStop(1, 'rgba(18,26,38,0.28)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);

  // Contrast amber side seam stitch
  ctx.strokeStyle = 'rgba(217,149,68,0.55)';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, 0);
  ctx.lineTo(size * 0.08, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural stringy dark-chestnut hair strand texture. */
function createHairStrandTexture(size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3f2b1d';
  ctx.fillRect(0, 0, size, size);

  let seed = 77713;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const w = 1 + rand() * 3;
    ctx.fillStyle =
      rand() > 0.55
        ? `rgba(116,83,56,${0.25 + rand() * 0.3})`
        : `rgba(28,17,10,${0.32 + rand() * 0.35})`;
    ctx.fillRect(x, 0, w, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Iconic burgundy Dr Pepper soda can label texture. */
function createSodaCanTexture(size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#a3102b');
  grad.addColorStop(0.5, '#720b1f');
  grad.addColorStop(1, '#4f0715');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle metallic highlight stripe & diagonal emblem band
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.5, size * 0.38, size * 0.16, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#820d22';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.5, size * 0.35, size * 0.13, -0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold italic 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.rotate(-0.2);
  ctx.fillText('Dr P', 0, 1);
  ctx.restore();

  // Crisp top & bottom silver trim bands
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillRect(0, size - 10, size, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Articulated tiny glossy cockroach ("The Roach King" retinue). */
function buildCockroachGroup(
  chitinMat: THREE.Material,
  legMat: THREE.Material,
  scale = 1,
): { group: THREE.Group; antL: THREE.Mesh; antR: THREE.Mesh } {
  const group = new THREE.Group();
  // Segmented glossy oval abdomen
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 10, 8), chitinMat);
  body.scale.set(0.72, 0.42, 1.55);
  body.position.set(0, 0.045 * scale, -0.02 * scale);
  group.add(body);
  // Pronotum shield behind head
  const shield = new THREE.Mesh(new THREE.SphereGeometry(0.062 * scale, 9, 7), chitinMat);
  shield.scale.set(0.88, 0.38, 0.92);
  shield.position.set(0, 0.056 * scale, 0.078 * scale);
  group.add(shield);
  // Tiny head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.032 * scale, 7, 6), legMat);
  head.position.set(0, 0.042 * scale, 0.132 * scale);
  group.add(head);
  // Sweeping twitchy antennae
  const antCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.015 * scale, 0.048 * scale, 0.145 * scale),
    new THREE.Vector3(-0.065 * scale, 0.088 * scale, 0.24 * scale),
    new THREE.Vector3(-0.11 * scale, 0.075 * scale, 0.33 * scale),
  ]);
  const antCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.015 * scale, 0.048 * scale, 0.145 * scale),
    new THREE.Vector3(0.065 * scale, 0.088 * scale, 0.24 * scale),
    new THREE.Vector3(0.11 * scale, 0.075 * scale, 0.33 * scale),
  ]);
  const antL = new THREE.Mesh(
    createTaperedTube(antCurveL, 8, 5, 0.009 * scale, 0.002 * scale, { tipPinch: true }),
    legMat,
  );
  const antR = new THREE.Mesh(
    createTaperedTube(antCurveR, 8, 5, 0.009 * scale, 0.002 * scale, { tipPinch: true }),
    legMat,
  );
  group.add(antL, antR);
  // 6 angled tiny legs
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const zOff = (i - 1) * 0.055 * scale;
      const legGeo = new THREE.BoxGeometry(0.085 * scale, 0.011 * scale, 0.011 * scale);
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(side * 0.078 * scale, 0.022 * scale, zOff);
      leg.rotation.z = -side * 0.35;
      leg.rotation.y = side * (i - 1) * 0.35;
      group.add(leg);
    }
  }
  return { group, antL, antR };
}

/**
 * ASMONGOLD — "The One True Roach King" (HD 3D Flagship Tribute Rig).
 * Faithful tall, lanky slender gamer silhouette (~6'2" proportions) with:
 *   - High shiny receding M-shaped forehead & 16 swaying shoulder-length hair locks
 *   - Animated skeptical single-eyebrow raise + angular cheekbones + scruffy goatee
 *   - Plain matte charcoal cotton tee ("Same Shirt"), indigo denim jeans & canvas sneakers
 *   - Crooked tarnished-gold One True King (OTK) Crown + subtle belt heart charm (Kaise nod)
 *   - Iconic red Dr Pepper can with bent white straw (animated idle sips!)
 *   - Sculpted raid-tier Greatsword with glowing amber transmog fuller rune
 *   - Animated Roach King retinue (1 shoulder roach + 2 scuttling floor roaches)
 */
export function buildAsmongoldRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'AsmongoldRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  // Procedural PBR textures
  const cottonTex = createCottonTeeTexture(256);
  const denimTex = createDenimTexture(256);
  const hairTex = createHairStrandTexture(256);
  const canTex = createSodaCanTexture(256);
  const steelTex = createBrushedArmorTextures(256, {
    baseHex: '#cbd5e1',
    streakAlpha: 0.2,
    repeatX: 1,
    repeatY: 3,
    seed: 5150,
  });
  const goldTex = createBrushedArmorTextures(256, {
    baseHex: '#f4c030',
    streakAlpha: 0.22,
    repeatX: 2,
    repeatY: 1,
    seed: 5152,
  });

  // Materials — rich PBR contrast (matte 0.92 cotton vs 0.18 brushed steel vs 0.24 glossy roach chitin)
  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xe8bfa2,
      roughness: 0.5,
      metalness: 0.0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.65,
      emissive: 0x1c120d,
      emissiveIntensity: 0.04,
    }),
  );
  // Subtle forehead sheen for the iconic receding hairline glint
  const foreheadMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xedd0b8,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.32,
      emissive: 0x261a12,
      emissiveIntensity: 0.04,
    }),
  );
  const hairMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0x523926,
      map: hairTex,
      roughness: 0.62,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  const browHairMat = new THREE.MeshStandardMaterial({
    color: 0x2d1e14,
    roughness: 0.72,
    metalness: 0.04,
  });
  const shirtMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cottonTex.map,
      roughnessMap: cottonTex.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const jeansMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: denimTex,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x221a15,
    roughness: 0.68,
    metalness: 0.08,
  });
  const sneakerMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.82,
    metalness: 0.02,
  });
  const rubberWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.75,
    metalness: 0.0,
  });
  const goldMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xf7c948,
      map: goldTex.map,
      roughnessMap: goldTex.roughnessMap,
      normalMap: goldTex.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
      emissive: 0x92400e,
      emissiveIntensity: 0.22,
    }),
  );
  const velvetRedMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.92,
    metalness: 0.0,
  });
  const heartCharmMat = new THREE.MeshPhysicalMaterial({
    color: 0xf472b6,
    roughness: 0.22,
    metalness: 0.72,
    clearcoat: 0.7,
    emissive: 0xbe185d,
    emissiveIntensity: 0.25,
  });
  const swordSteelMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xd8e0ea,
      map: steelTex.map,
      roughnessMap: steelTex.roughnessMap,
      normalMap: steelTex.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
      emissive: 0x1e293b,
      emissiveIntensity: 0.1,
    }),
  );
  const swordRuneMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.15,
      metalness: 0.4,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
    }),
  );
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.85,
    metalness: 0.04,
  });
  const canMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: canTex,
    roughness: 0.2,
    metalness: 0.82,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const aluRimMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.18,
    metalness: 0.95,
  });
  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.0,
  });
  const roachChitinMat = new THREE.MeshPhysicalMaterial({
    color: 0x5f2c0b,
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
  });
  const roachLegMat = new THREE.MeshStandardMaterial({
    color: 0x2d1506,
    roughness: 0.42,
    metalness: 0.08,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.0,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x4b6358, // subtle hazel-greenish eyes
    roughness: 0.18,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0e14 });
  const eyeBagMat = new THREE.MeshStandardMaterial({
    color: 0xbd9074,
    roughness: 0.72,
  });

  // Soft grounded contact shadow
  root.add(createContactShadowMesh(1.18, 0.5));

  // =========================================================================
  // 1. BODY PIVOT (Tall, lanky pelvis high at y = 2.02!)
  // =========================================================================
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'AsmonBodyRoot';
  bodyPivot.position.set(0, 2.02, 0);
  root.add(bodyPivot);

  // Pelvis / Denim Waistband + Belt + Kaise Heart Keychain
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.27, 0.26, 14),
    jeansMat,
  );
  pelvis.scale.set(1.16, 1, 0.78);
  pelvis.position.set(0, 0.02, 0);
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.295, 0.295, 0.085, 16),
    beltMat,
  );
  belt.scale.set(1.16, 1, 0.79);
  belt.position.set(0, 0.12, 0);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.04), goldMat);
  buckle.position.set(0, 0.12, 0.235);
  bodyPivot.add(buckle);

  // Subtle tiny heart keychain charm on right hip (sweet Kaise nod!)
  const charmShape = new THREE.Shape();
  charmShape.moveTo(0, -0.045);
  charmShape.bezierCurveTo(-0.06, -0.005, -0.065, 0.048, -0.028, 0.052);
  charmShape.bezierCurveTo(-0.01, 0.054, 0, 0.036, 0, 0.022);
  charmShape.bezierCurveTo(0, 0.036, 0.01, 0.054, 0.028, 0.052);
  charmShape.bezierCurveTo(0.065, 0.048, 0.06, -0.005, 0, -0.045);
  const charmGeo = new THREE.ExtrudeGeometry(charmShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  charmGeo.center();
  const heartCharm = new THREE.Mesh(charmGeo, heartCharmMat);
  heartCharm.position.set(0.29, 0.05, 0.16);
  heartCharm.rotation.y = 0.5;
  bodyPivot.add(heartCharm);

  // =========================================================================
  // 2. LONG, SLENDER ARTICULATED LEGS & GROUNDED CANVAS SNEAKERS (y = 0!)
  // =========================================================================
  const legPivots: THREE.Group[] = [];
  const kneePivots: THREE.Group[] = [];
  for (const s of [-1, 1] as const) {
    const legPivot = new THREE.Group();
    legPivot.position.set(s * 0.17, -0.06, 0);
    bodyPivot.add(legPivot);
    legPivots.push(legPivot);

    // Long skinny thigh
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.138, 0.116, 0.96, 12),
      jeansMat,
    );
    thigh.position.set(0, -0.46, 0);
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.94, 0);
    legPivot.add(knee);
    kneePivots.push(knee);

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.102, 0.88, 12),
      jeansMat,
    );
    shin.position.set(0, -0.44, 0);
    shin.castShadow = true;
    knee.add(shin);

    // Slightly cuffed jean hem
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.106, 0.024, 8, 14),
      jeansMat,
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.84, 0);
    knee.add(cuff);

    // Grounded everyday canvas sneaker (bottom sits flush at local y = -1.02 => world y = 0!)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.96, 0.08);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.065, 0.41), rubberWhiteMat);
    sole.position.set(0, -0.028, 0.02);
    sole.castShadow = true;
    shoeGroup.add(sole);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.115, 0.34), sneakerMat);
    upper.position.set(0, 0.048, -0.01);
    upper.castShadow = true;
    shoeGroup.add(upper);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 8), rubberWhiteMat);
    toeCap.scale.set(0.98, 0.56, 1.08);
    toeCap.position.set(0, 0.018, 0.155);
    shoeGroup.add(toeCap);

    // Tiny lace stripes
    for (let li = 0; li < 2; li++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.018), rubberWhiteMat);
      lace.position.set(0, 0.112, 0.03 + li * 0.055);
      shoeGroup.add(lace);
    }
    knee.add(shoeGroup);
  }

  // =========================================================================
  // 3. SPINE & PLAIN CHARCOAL T-SHIRT ("Same Shirt" Tribute!)
  // =========================================================================
  const spinePivot = new THREE.Group();
  spinePivot.name = 'AsmonTorso';
  spinePivot.position.set(0, 0.16, 0);
  bodyPivot.add(spinePivot);

  // Relaxed slender torso hanging slightly loosely over waistband
  const shirtLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.295, 0.315, 0.62, 16),
    shirtMat,
  );
  shirtLower.scale.set(1.12, 1, 0.72);
  shirtLower.position.set(0, 0.3, 0);
  shirtLower.castShadow = true;
  spinePivot.add(shirtLower);

  const shirtUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.355, 0.295, 0.56, 16),
    shirtMat,
  );
  shirtUpper.scale.set(1.14, 1, 0.7);
  shirtUpper.position.set(0, 0.84, 0);
  shirtUpper.castShadow = true;
  spinePivot.add(shirtUpper);

  // Crew neck collar rib revealing skinny collarbone base
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 8, 18), shirtMat);
  collar.rotation.x = Math.PI / 2 - 0.18;
  collar.position.set(0, 1.11, 0.03);
  spinePivot.add(collar);

  const collarSkin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.16, 0.12, 12),
    skinMat,
  );
  collarSkin.position.set(0, 1.12, 0.02);
  spinePivot.add(collarSkin);

  // Subtle shoulder slopes (lanky sloping shoulders!)
  for (const s of [-1, 1] as const) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), shirtMat);
    cap.scale.set(1.12, 0.9, 0.96);
    cap.position.set(s * 0.41, 1.0, 0);
    spinePivot.add(cap);
  }

  // LOYAL SHOULDER ROACH perched on his left shoulder!
  const shoulderRoach = buildCockroachGroup(roachChitinMat, roachLegMat, 0.88);
  shoulderRoach.group.position.set(-0.37, 1.135, 0.04);
  shoulderRoach.group.rotation.y = 0.65;
  shoulderRoach.group.rotation.z = 0.14;
  spinePivot.add(shoulderRoach.group);

  // =========================================================================
  // 4. HEAD — High Shiny Receding Forehead, Skeptical Brows, Goatee & Messy Hair
  // =========================================================================
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.14, 0.05);
  spinePivot.add(neckPivot);

  // Slightly forward-craned lanky gamer neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.28, 12), skinMat);
  neck.position.set(0, 0.14, 0.03);
  neck.rotation.x = 0.24;
  neckPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.name = 'AsmonHead';
  headPivot.position.set(0, 0.42, 0.1);
  neckPivot.add(headPivot);

  // Sculpted lean elongated cranium
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.275, 22, 18), foreheadMat);
  cranium.scale.set(0.84, 1.14, 0.94);
  cranium.position.set(0, 0.06, -0.02);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Narrow tapered lower face & defined chin
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.115, 0.28, 14), skinMat);
  jaw.scale.set(0.96, 1, 0.9);
  jaw.position.set(0, -0.14, 0.035);
  headPivot.add(jaw);

  // Subtle lean cheekbones & ears
  for (const s of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), skinMat);
    cheek.scale.set(0.85, 0.72, 0.85);
    cheek.position.set(s * 0.145, -0.05, 0.13);
    headPivot.add(cheek);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), skinMat);
    ear.scale.set(0.38, 1.1, 0.65);
    ear.position.set(s * 0.225, -0.01, -0.01);
    headPivot.add(ear);

    // Faint tired-gamer under-eye shadow
    const eyeBag = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.024), eyeBagMat);
    eyeBag.position.set(s * 0.088, -0.014, 0.22);
    headPivot.add(eyeBag);

    // Expressive eyes
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), eyeWhiteMat);
    sclera.scale.set(1.18, 0.86, 0.56);
    sclera.position.set(s * 0.088, 0.02, 0.214);
    headPivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), irisMat);
    iris.position.set(s * 0.088, 0.02, 0.241);
    headPivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.013, 10), pupilMat);
    pupil.position.set(s * 0.088, 0.02, 0.243);
    headPivot.add(pupil);
  }

  // Prominent heavy brow ridge + ANIMATED SKEPTICAL EYEBROWS!
  const browBridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.048, 0.075), skinMat);
  browBridge.position.set(0, 0.072, 0.205);
  headPivot.add(browBridge);

  const leftBrowPivot = new THREE.Group();
  leftBrowPivot.position.set(-0.088, 0.084, 0.238);
  const leftBrowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.03, 0.035), browHairMat);
  leftBrowPivot.add(leftBrowMesh);
  headPivot.add(leftBrowPivot);

  const rightBrowPivot = new THREE.Group();
  rightBrowPivot.position.set(0.088, 0.084, 0.238);
  const rightBrowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.03, 0.035), browHairMat);
  rightBrowPivot.add(rightBrowMesh);
  headPivot.add(rightBrowPivot);

  // Narrow prominent nose
  const noseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.048, 0.228),
    new THREE.Vector3(0, -0.028, 0.285),
    new THREE.Vector3(0, -0.068, 0.268),
  ]);
  const nose = new THREE.Mesh(
    createTaperedTube(noseCurve, 8, 8, 0.024, 0.036),
    skinMat,
  );
  headPivot.add(nose);

  // Iconic mouth & smirk + scruffy MUSTACHE & CHIN GOATEE
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.105, 0.022, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x6b2f2c, roughness: 0.7 }),
  );
  mouth.position.set(0, -0.142, 0.202);
  headPivot.add(mouth);

  // Mustache curving down around mouth corners
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.095, -0.155, 0.175),
    new THREE.Vector3(-0.048, -0.116, 0.225),
    new THREE.Vector3(0, -0.11, 0.232),
    new THREE.Vector3(0.048, -0.116, 0.225),
    new THREE.Vector3(0.095, -0.155, 0.175),
  ]);
  const stache = new THREE.Mesh(
    createTaperedTube(stacheCurve, 12, 7, 0.015, 0.015),
    hairMat,
  );
  headPivot.add(stache);

  // Distinct scruffy chin goatee tuft (framing chin, leaving lean cheeks clean!)
  const goateeMain = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.15, 9), hairMat);
  goateeMain.scale.set(1.06, 1, 0.75);
  goateeMain.rotation.x = Math.PI + 0.16;
  goateeMain.position.set(0, -0.245, 0.152);
  headPivot.add(goateeMain);

  for (const s of [-1, 1] as const) {
    const chinSide = new THREE.Mesh(new THREE.SphereGeometry(0.044, 7, 6), hairMat);
    chinSide.scale.set(0.85, 1.4, 0.7);
    chinSide.position.set(s * 0.068, -0.205, 0.158);
    headPivot.add(chinSide);
  }

  // --- RECEDING HAIRLINE & 16 SWAYING SHOULDER-LENGTH UNKEMPT HAIR LOCKS ---
  // Notice the forehead stays HIGH and OPEN with the signature receding M-curve!
  const hairSwayGroups: THREE.Group[] = [];
  const hairCrownCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 18, 14, Math.PI, Math.PI, 0.0, Math.PI * 0.68),
    hairMat,
  );
  hairCrownCap.scale.set(0.86, 1.09, 0.96);
  hairCrownCap.rotation.x = -0.22; // tilted slightly back to reveal his iconic receding forehead!
  hairCrownCap.position.set(0, 0.072, -0.04);
  headPivot.add(hairCrownCap);

  // Thin wispy hair strands framing temples (classic M-shaped hairline)
  for (const s of [-1, 1] as const) {
    const wispCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.12, 0.25, 0.08),
      new THREE.Vector3(s * 0.2, 0.14, 0.12),
      new THREE.Vector3(s * 0.25, -0.06, 0.06),
      new THREE.Vector3(s * 0.29, -0.36, -0.02),
      new THREE.Vector3(s * 0.34, -0.58, 0.02),
    ]);
    const wispGroup = new THREE.Group();
    const wispMesh = new THREE.Mesh(
      createTaperedTube(wispCurve, 12, 6, 0.052, 0.016, { tipPinch: true }),
      hairMat,
    );
    wispGroup.add(wispMesh);
    headPivot.add(wispGroup);
    hairSwayGroups.push(wispGroup);
  }

  // 14 layered messy shoulder-length hair locks flowing down sides & back
  const lockCount = 14;
  for (let i = 0; i < lockCount; i++) {
    const t = i / (lockCount - 1); // 0 = left temple, 0.5 = center back, 1 = right temple
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.62, Math.PI * 0.62, t);
    const sx = Math.sin(ang) * 0.22;
    const sz = -Math.cos(ang) * 0.24 - 0.02;
    const len = 0.62 + (Math.sin(i * 2.9) * 0.5 + 0.5) * 0.26;
    const flare = 0.08 + Math.abs(Math.sin(i * 1.7)) * 0.08;

    const lockPivot = new THREE.Group();
    lockPivot.position.set(sx, 0.12, sz);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(sx * 0.32, -len * 0.34, -0.06),
      new THREE.Vector3(sx * 0.55 + Math.sin(i * 3.1) * 0.04, -len * 0.72, -0.14 - flare * 0.4),
      new THREE.Vector3(sx * 0.7 + Math.cos(i * 2.3) * 0.05, -len, -0.12 - flare),
    ]);
    const lockMesh = new THREE.Mesh(
      createTaperedTube(curve, 12, 6, 0.056, 0.015, { tipPinch: true }),
      hairMat,
    );
    lockMesh.castShadow = true;
    lockPivot.add(lockMesh);
    headPivot.add(lockPivot);
    hairSwayGroups.push(lockPivot);
  }

  // --- CROOKED TARNISHED-GOLD ONE TRUE KING (OTK) CROWN ---
  const crownGroup = new THREE.Group();
  crownGroup.name = 'OTKCrown';
  crownGroup.position.set(0.035, 0.365, -0.02);
  crownGroup.rotation.z = -0.22; // iconic rakish tilt!
  crownGroup.rotation.x = -0.14;
  headPivot.add(crownGroup);

  const crownBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.155, 0.095, 16),
    goldMat,
  );
  crownGroup.add(crownBand);

  const crownVelvet = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 12, 8),
    velvetRedMat,
  );
  crownVelvet.scale.set(1, 0.46, 1);
  crownVelvet.position.set(0, 0.035, 0);
  crownGroup.add(crownVelvet);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.044, i === 0 ? 0.18 : 0.13, 5),
      goldMat,
    );
    spike.position.set(Math.sin(a) * 0.158, i === 0 ? 0.115 : 0.095, Math.cos(a) * 0.158);
    spike.rotation.z = -Math.sin(a) * 0.16;
    spike.rotation.x = Math.cos(a) * 0.16;
    crownGroup.add(spike);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
    orb.position.set(Math.sin(a) * 0.178, i === 0 ? 0.21 : 0.168, Math.cos(a) * 0.178);
    crownGroup.add(orb);
  }
  // Center royal ruby gem
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), swordRuneMat);
  ruby.position.set(0, 0.01, 0.166);
  crownGroup.add(ruby);

  // =========================================================================
  // 5. LONG SKINNY ARMS — RIGHT: RAID-TIER GREATSWORD | LEFT: DR PEPPER CAN!
  // =========================================================================
  // RIGHT ARM (Main Greatsword Arm)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.45, 0.96, 0);
  spinePivot.add(rightArmPivot);

  const rSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.128, 0.34, 12),
    shirtMat,
  );
  rSleeve.position.set(0.03, -0.14, 0);
  rSleeve.rotation.z = 0.14;
  rightArmPivot.add(rSleeve);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.48, 10), skinMat);
  rUpper.position.set(0.05, -0.44, 0);
  rUpper.castShadow = true;
  rightArmPivot.add(rUpper);

  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(0.05, -0.68, 0);
  rightArmPivot.add(rightForearmPivot);

  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.62, 10), skinMat);
  rFore.position.set(0, -0.31, 0);
  rFore.castShadow = true;
  rightForearmPivot.add(rFore);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), skinMat);
  rHand.position.set(0, -0.64, 0.02);
  rightForearmPivot.add(rHand);

  // GIANT FORGED RAID-TIER GREATSWORD ("Big Sword, Simple Math!")
  const swordPivot = new THREE.Group();
  swordPivot.name = 'AsmonGreatsword';
  swordPivot.position.set(0, -0.64, 0.05);
  rightForearmPivot.add(swordPivot);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.54, 10), gripMat);
  grip.position.set(0, -0.12, 0);
  swordPivot.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
  pommel.position.set(0, -0.42, 0);
  swordPivot.add(pommel);

  // Swept gilded crossguard
  const guardBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.13), goldMat);
  guardBar.position.set(0, 0.16, 0);
  swordPivot.add(guardBar);
  for (const s of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 5), goldMat);
    wing.position.set(s * 0.36, 0.24, 0);
    wing.rotation.z = -s * 0.72;
    swordPivot.add(wing);
  }
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), swordRuneMat);
  guardGem.position.set(0, 0.16, 0.075);
  swordPivot.add(guardGem);

  // Beveled extruded greatsword blade
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.145, 0);
  bladeShape.lineTo(0.145, 0);
  bladeShape.lineTo(0.175, 1.55);
  bladeShape.lineTo(0, 2.08);
  bladeShape.lineTo(-0.175, 1.55);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0.22, -0.021);
  const bladeMesh = new THREE.Mesh(bladeGeo, swordSteelMat);
  bladeMesh.castShadow = true;
  swordPivot.add(bladeMesh);

  // Glowing golden fuller rune core
  const fullerRune = new THREE.Mesh(new THREE.BoxGeometry(0.042, 1.48, 0.095), swordRuneMat);
  fullerRune.position.set(0, 1.06, 0);
  swordPivot.add(fullerRune);

  // LEFT ARM (Holding Iconic Red Dr Pepper Can + Bent White Straw!)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.45, 0.96, 0);
  spinePivot.add(leftArmPivot);

  const lSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.128, 0.34, 12),
    shirtMat,
  );
  lSleeve.position.set(-0.03, -0.14, 0);
  lSleeve.rotation.z = -0.14;
  leftArmPivot.add(lSleeve);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.48, 10), skinMat);
  lUpper.position.set(-0.05, -0.44, 0);
  lUpper.castShadow = true;
  leftArmPivot.add(lUpper);

  const leftForearmPivot = new THREE.Group();
  leftForearmPivot.position.set(-0.05, -0.68, 0);
  leftArmPivot.add(leftForearmPivot);

  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.62, 10), skinMat);
  lFore.position.set(0, -0.31, 0);
  lFore.castShadow = true;
  leftForearmPivot.add(lFore);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skinMat);
  lHand.position.set(0, -0.64, 0.02);
  leftForearmPivot.add(lHand);

  // Iconic Metallic Red Dr Pepper Can + Aluminum Rim + White Bendy Straw!
  const drPepperGroup = new THREE.Group();
  drPepperGroup.name = 'DrPepperCan';
  drPepperGroup.position.set(0, -0.64, 0.08);
  leftForearmPivot.add(drPepperGroup);

  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 16), canMat);
  canBody.rotation.y = -Math.PI * 0.4;
  drPepperGroup.add(canBody);

  const canTop = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.028, 16), aluRimMat);
  canTop.position.set(0, 0.132, 0);
  drPepperGroup.add(canTop);

  const strawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, 0),
    new THREE.Vector3(0, 0.24, 0.01),
    new THREE.Vector3(0.045, 0.285, 0.035),
    new THREE.Vector3(0.11, 0.28, 0.065),
  ]);
  const straw = new THREE.Mesh(
    createTaperedTube(strawCurve, 10, 6, 0.012, 0.012),
    strawMat,
  );
  drPepperGroup.add(straw);

  // =========================================================================
  // 6. THE ROACH KING FLOOR RETINUE + GOLDEN RAID-TIER DUST HALO
  // =========================================================================
  const floorRoaches: Array<{ group: THREE.Group; antL: THREE.Mesh; antR: THREE.Mesh }> = [];
  for (let i = 0; i < 2; i++) {
    const r = buildCockroachGroup(roachChitinMat, roachLegMat, i === 0 ? 1.05 : 0.92);
    r.group.position.set(i === 0 ? -0.68 : 0.72, 0.01, i === 0 ? 0.35 : -0.25);
    root.add(r.group);
    floorRoaches.push(r);
  }

  const halo = createOrbitalParticleHalo({
    count: 34,
    colorHex: 0xfbbf24,
    radius: 1.4,
    height: 4.1,
    size: 0.11,
    riseSpeed: 0.34,
    seed: 1337,
  });
  root.add(halo.points);

  let curYaw = 0.28;
  let scatterBurst = 0;

  return {
    id: 'asmongold',
    root,
    naturalHeight: 4.38,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.26 : -0.26, 7.5, dt);
      root.rotation.y = curYaw;

      const breath = Math.sin(elapsed * 2.2) * 0.032;
      // Classic periodic Dr Pepper sip wave in idle!
      const sipWave =
        clip === 'idle' ? THREE.MathUtils.smoothstep(Math.sin(elapsed * 0.95 - 0.8), 0.65, 1.0) : 0;
      // Signature skeptical single-eyebrow raise cycle!
      const skeptWave =
        clip === 'idle' ? 0.55 + Math.sin(elapsed * 1.65) * 0.45 : clip === 'windup' ? 1.0 : 0;

      // Target poses across all 6 expressive clips
      let bodyY = 2.02 + breath * 0.4;
      let spineX = 0.11 + breath * 0.25; // natural tall lanky gamer slouch!
      let spineY = Math.sin(elapsed * 1.1) * 0.06;
      let headX = -0.05 - sipWave * 0.14;
      let headZ = Math.sin(elapsed * 1.2) * 0.04;
      let legSpreadX = 0.04;
      let kneeBend = 0.04;

      let lBrowY = 0.084 + skeptWave * 0.038;
      let lBrowRotZ = skeptWave * 0.24;
      let rBrowY = 0.084 - skeptWave * 0.008;
      let rBrowRotZ = -skeptWave * 0.08;

      let rArmX = -0.18 + breath * 0.5;
      let rArmZ = 0.22;
      let rForeX = -0.52;
      let swordX = 0.42;
      let swordZ = -0.28;

      let lArmX = -0.22 - sipWave * 0.88;
      let lArmZ = -0.14;
      let lForeX = -0.45 - sipWave * 0.95;

      let crownTiltZ = -0.22 + Math.sin(elapsed * 2.0) * 0.02;

      if (clip === 'windup') {
        // Skeptical lean-in ("What are we even talking about?!") + hoisting giant greatsword!
        bodyY = 1.94;
        spineX = -0.14;
        spineY = -0.34;
        headX = 0.08;
        headZ = 0.09;
        rArmX = -2.05;
        rArmZ = 0.45;
        rForeX = -0.42;
        swordX = -0.55;
        swordZ = 0.12;
        lArmX = -0.55;
        lArmZ = -0.48;
        lForeX = -0.25;
        kneeBend = 0.22;
        crownTiltZ = -0.34;
      } else if (clip === 'attack') {
        // Massive sweeping lanky cleave!
        bodyY = 1.9;
        spineX = 0.34;
        spineY = 0.42;
        headX = -0.12;
        lBrowY = 0.068;
        lBrowRotZ = -0.26;
        rBrowY = 0.068;
        rBrowRotZ = 0.26;
        rArmX = 0.72;
        rArmZ = 0.08;
        rForeX = -0.12;
        swordX = 1.05;
        swordZ = 0.38;
        lArmX = 0.25;
        lArmZ = -0.35;
        lForeX = -0.65;
        kneeBend = 0.26;
      } else if (clip === 'slam') {
        // ONE TRUE ROACH KING SLAM — deep crouch smash into the floor!
        bodyY = 1.66;
        spineX = 0.56;
        spineY = 0.06;
        headX = -0.24;
        lBrowY = 0.064;
        lBrowRotZ = -0.32;
        rBrowY = 0.064;
        rBrowRotZ = 0.32;
        rArmX = 0.55;
        rArmZ = 0.1;
        rForeX = -0.08;
        swordX = 1.48;
        swordZ = 0.05;
        lArmX = -0.38;
        lArmZ = -0.52;
        lForeX = -0.5;
        legSpreadX = 0.18;
        kneeBend = 0.64;
        crownTiltZ = -0.42;
        scatterBurst = 1.0;
      } else if (clip === 'hitstun') {
        // Comical startled recoil protecting his Dr Pepper can!
        bodyY = 1.96;
        spineX = -0.28;
        spineY = 0.16;
        headX = -0.2;
        lBrowY = 0.126;
        rBrowY = 0.126;
        lBrowRotZ = 0.2;
        rBrowRotZ = -0.2;
        rArmX = -0.65;
        rArmZ = 0.62;
        rForeX = -0.4;
        lArmX = -0.78;
        lArmZ = 0.28;
        lForeX = -1.18;
        crownTiltZ = -0.48;
      } else if (clip === 'stagger') {
        // Exhausted gamer hunch leaning on his greatsword
        bodyY = 1.78 + Math.sin(elapsed * 4.2) * 0.03;
        spineX = 0.42;
        spineY = 0.1;
        headX = 0.22 + Math.sin(elapsed * 4.2) * 0.05;
        lBrowY = 0.072;
        rBrowY = 0.072;
        rArmX = 0.18;
        rArmZ = 0.12;
        rForeX = -0.22;
        swordX = 0.92;
        swordZ = -0.08;
        lArmX = 0.05;
        lArmZ = -0.18;
        lForeX = -0.28;
        kneeBend = 0.42;
      }

      scatterBurst = THREE.MathUtils.damp(scatterBurst, 0, 3.2, dt);

      // Apply smooth exponential damping (silky physical weight!)
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, bodyY, 9, dt);
      spinePivot.rotation.x = THREE.MathUtils.damp(spinePivot.rotation.x, spineX, 9, dt);
      spinePivot.rotation.y = THREE.MathUtils.damp(spinePivot.rotation.y, spineY, 9, dt);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, headX, 9, dt);
      headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, headZ, 8, dt);

      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1;
        legPivots[i].rotation.x = THREE.MathUtils.damp(legPivots[i].rotation.x, -kneeBend * 0.55, 10, dt);
        legPivots[i].rotation.z = THREE.MathUtils.damp(legPivots[i].rotation.z, s * legSpreadX, 10, dt);
        kneePivots[i].rotation.x = THREE.MathUtils.damp(kneePivots[i].rotation.x, kneeBend, 10, dt);
      }

      // Eyebrow animations
      leftBrowPivot.position.y = THREE.MathUtils.damp(leftBrowPivot.position.y, lBrowY, 12, dt);
      leftBrowPivot.rotation.z = THREE.MathUtils.damp(leftBrowPivot.rotation.z, lBrowRotZ, 12, dt);
      rightBrowPivot.position.y = THREE.MathUtils.damp(rightBrowPivot.position.y, rBrowY, 12, dt);
      rightBrowPivot.rotation.z = THREE.MathUtils.damp(rightBrowPivot.rotation.z, rBrowRotZ, 12, dt);

      // Arms & props
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, rArmX, 10, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, rArmZ, 10, dt);
      rightForearmPivot.rotation.x = THREE.MathUtils.damp(rightForearmPivot.rotation.x, rForeX, 10, dt);
      swordPivot.rotation.x = THREE.MathUtils.damp(swordPivot.rotation.x, swordX, 11, dt);
      swordPivot.rotation.z = THREE.MathUtils.damp(swordPivot.rotation.z, swordZ, 11, dt);

      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, lArmX, 9, dt);
      leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, lArmZ, 9, dt);
      leftForearmPivot.rotation.x = THREE.MathUtils.damp(leftForearmPivot.rotation.x, lForeX, 9, dt);

      // Rakish OTK crown wobble
      crownGroup.rotation.z = THREE.MathUtils.damp(crownGroup.rotation.z, crownTiltZ, 9, dt);

      // Secondary spring-like sway on all 16 messy hair locks
      const hairWhip = clip === 'attack' ? 0.34 : clip === 'windup' ? -0.22 : clip === 'slam' ? 0.42 : 0;
      for (let i = 0; i < hairSwayGroups.length; i++) {
        const g = hairSwayGroups[i];
        const wave = Math.sin(elapsed * 2.9 + i * 0.7) * 0.045;
        g.rotation.x = THREE.MathUtils.damp(g.rotation.x, hairWhip + Math.abs(wave) * 0.6, 7, dt);
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, wave, 7, dt);
      }

      // Shoulder roach antenna twitch & tiny skitter
      shoulderRoach.antL.rotation.x = Math.sin(elapsed * 18) * 0.22;
      shoulderRoach.antR.rotation.x = Math.sin(elapsed * 18 + 1.4) * 0.22;
      shoulderRoach.group.rotation.y = 0.65 + Math.sin(elapsed * 2.4) * 0.28;

      // Floor roaches scuttling in lively figure-8 loops (scattering wildly on slam!)
      for (let i = 0; i < floorRoaches.length; i++) {
        const fr = floorRoaches[i];
        const spd = clip === 'windup' ? 3.2 : 1.45;
        const phase = elapsed * spd + i * Math.PI;
        const rad = 0.72 + i * 0.16 + scatterBurst * 0.85;
        const nx = Math.cos(phase) * rad;
        const nz = Math.sin(phase * 1.3) * (rad * 0.72);
        const dx = nx - fr.group.position.x;
        const dz = nz - fr.group.position.z;
        fr.group.position.x = nx;
        fr.group.position.z = nz;
        fr.group.position.y = 0.01 + (scatterBurst > 0.2 ? Math.abs(Math.sin(elapsed * 22 + i)) * 0.08 : 0);
        if (dx * dx + dz * dz > 0.00001) {
          fr.group.rotation.y = Math.atan2(dx, dz);
        }
        fr.antL.rotation.x = Math.sin(elapsed * 20 + i) * 0.25;
        fr.antR.rotation.x = Math.sin(elapsed * 20 + 1.2 + i) * 0.25;
      }

      halo.update(dt, elapsed, hpRatio < 0.4 ? (0.4 - hpRatio) * 2.2 : 0.15);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
