import * as THREE from 'three';
import { createTaperedTube } from './finale3DGeometry';
import type { ProceduralBossRig } from './finale3DBossModels';
import { applyFlashAndDamage, trackMaterial } from './finale3DBossModels';
import {
  createBrushedArmorTextures,
  createContactShadowMesh,
  createOrbitalParticleHalo,
} from './finale3DTextures';

/** Crisp anime violet-purple iris texture with bright crescent lower glow and star sparkles. */
function createVioletEyeTexture(size = 128): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(0, 0, size, size);

  // Vertical anime iris gradient (deep indigo top -> vibrant violet/orchid bottom)
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#2e1065');
  grad.addColorStop(0.45, '#7e22ce');
  grad.addColorStop(0.8, '#c084fc');
  grad.addColorStop(1, '#f0abfc');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // Dark centered pupil
  ctx.fillStyle = '#1e0a36';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.48, size * 0.16, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Luminous lower crescent highlight
  ctx.fillStyle = 'rgba(245,208,254,0.85)';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.72, size * 0.24, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glossy anime specular highlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(size * 0.34, size * 0.32, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.68, size * 0.62, size * 0.06, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Glossy metallic grape Fruit Snack pouch texture ("Snackers" lore!). */
function createFruitSnackPouchTexture(size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#9333ea');
  grad.addColorStop(0.5, '#581c87');
  grad.addColorStop(1, '#3b0764');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Glossy foil sheen diagonals
  ctx.fillStyle = 'rgba(240,171,252,0.28)';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.18);
  ctx.lineTo(size * 0.55, 0);
  ctx.lineTo(size * 0.78, 0);
  ctx.lineTo(0, size * 0.42);
  ctx.closePath();
  ctx.fill();

  // White label badge
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(size * 0.14, size * 0.3, size * 0.72, size * 0.4, 22);
  ctx.fill();

  ctx.fillStyle = '#6b21a8';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SNACKS', size * 0.5, size * 0.45);

  ctx.fillStyle = '#ec4899';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('FRUIT!', size * 0.5, size * 0.61);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Soft sporty fleece knit texture for her cropped white/violet hoodie. */
function createHoodieFabricTexture(baseHex: string, size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  let seed = 8088;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(59,7,100,0.06)';
    ctx.fillRect(x, y, 2, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Small Vive/SlimeVR-style full-body tracking puck with glowing violet LED dot. */
function buildVrTrackerPuck(
  bodyMat: THREE.Material,
  ledMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056 * scale, 0.064 * scale, 0.036 * scale, 6),
    bodyMat,
  );
  base.rotation.x = Math.PI / 2;
  g.add(base);
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.016 * scale, 8, 8),
    ledMat,
  );
  led.position.set(0, 0, 0.02 * scale);
  g.add(led);
  return g;
}

/**
 * FILIAN — "Hyper Backflip Chaos Imp" (HD 3D Flagship Tribute Rig).
 * Inspired by her iconic white/violet Rindo nekomimi VRChat avatar:
 *   - Snowy-white layered bob hair, side-swept bangs & violet star hair clips
 *   - Oversized independently-twitching white cat ears with pink inner fluff
 *   - Big luminous violet-purple anime eyes & cheeky cat-fang grin
 *   - Cropped white/royal-violet zip hoodie, black choker with golden bell
 *   - Pleated dark skater skirt, striped thigh-highs & chunky sneaker boots
 *   - VR full-body tracker pucks on waist & both ankles + glossy Fruit Snack pouch
 *   - Full athletic 360° MID-AIR BACKFLIP on attack & drywall-crash dropkick on slam!
 */
export function buildFilianRig(disposeTree: (root: THREE.Object3D) => void): ProceduralBossRig {
  const root = new THREE.Group();
  root.name = 'FilianRoot';

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissive: Array<{ color: number; intensity: number }> = [];

  // Procedural PBR textures
  const eyeTex = createVioletEyeTexture(128);
  const pouchTex = createFruitSnackPouchTexture(256);
  const hoodieWhiteTex = createHoodieFabricTexture('#f1eff7', 256);
  const hoodieVioletTex = createHoodieFabricTexture('#4c1d95', 256);
  const goldTex = createBrushedArmorTextures(128, {
    baseHex: '#facc15',
    streakAlpha: 0.2,
    seed: 9091,
  });

  // Materials — rich PBR contrast (matte 0.88 fleece vs 0.16 gold bell vs 0.18 foil snack pouch)
  const skinMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xfbe0ce,
      roughness: 0.48,
      metalness: 0.0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.6,
      emissive: 0x24131d,
      emissiveIntensity: 0.04,
    }),
  );
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xfda4af,
    transparent: true,
    opacity: 0.55,
  });
  const hairMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshPhysicalMaterial({
      color: 0xf6f7fc,
      roughness: 0.52,
      metalness: 0.04,
      clearcoat: 0.18,
      clearcoatRoughness: 0.46,
      emissive: 0x1e1b2e,
      emissiveIntensity: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  const earPinkMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.82,
    metalness: 0.0,
    emissive: 0xbe185d,
    emissiveIntensity: 0.12,
  });
  const hoodieWhiteMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: hoodieWhiteTex,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const hoodieVioletMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: hoodieVioletTex,
      roughness: 0.86,
      metalness: 0.02,
      emissive: 0x2e1065,
      emissiveIntensity: 0.12,
    }),
  );
  const accentVioletMat = trackMaterial(
    flashMaterials,
    baseEmissive,
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      roughness: 0.42,
      metalness: 0.12,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.35,
    }),
  );
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b29,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const chokerMat = new THREE.MeshStandardMaterial({
    color: 0x14111c,
    roughness: 0.78,
    metalness: 0.06,
  });
  const goldBellMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    map: goldTex.map,
    roughness: 0.16,
    metalness: 0.92,
    clearcoat: 0.7,
    emissive: 0xb45309,
    emissiveIntensity: 0.18,
  });
  const soleVioletMat = new THREE.MeshStandardMaterial({
    color: 0x581c87,
    roughness: 0.62,
    metalness: 0.08,
  });
  const sockWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.84,
    metalness: 0.0,
  });
  const trackerBodyMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.36,
    metalness: 0.45,
  });
  const trackerLedMat = new THREE.MeshStandardMaterial({
    color: 0xf5d0fe,
    emissive: 0xe879f9,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const pouchMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: pouchTex,
    roughness: 0.18,
    metalness: 0.65,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
  });
  const irisMat = new THREE.MeshBasicMaterial({
    map: eyeTex,
  });
  const lashMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b29,
    roughness: 0.6,
  });

  // Soft grounded contact shadow
  root.add(createContactShadowMesh(1.06, 0.46));

  // Center-of-mass pivot that lets Filian execute FULL 360° BACKFLIPS!
  const flipPivot = new THREE.Group();
  flipPivot.name = 'FilianFlipRoot';
  flipPivot.position.set(0, 1.68, 0);
  root.add(flipPivot);

  // Pelvis / Hips anchored at local y = 0 inside flipPivot (world y = 1.68)
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.24, 14),
    skirtMat,
  );
  pelvis.scale.set(1.12, 1, 0.88);
  flipPivot.add(pelvis);

  // --- PLEATED SKATER SKIRT + WAIST BELT + VR HIP TRACKER ---
  const skirtCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.56, 0.52, 16, 1, true),
    skirtMat,
  );
  skirtCone.position.set(0, -0.18, 0);
  skirtCone.castShadow = true;
  flipPivot.add(skirtCone);

  const skirtTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.555, 0.022, 8, 28),
    accentVioletMat,
  );
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.set(0, -0.43, 0);
  flipPivot.add(skirtTrim);

  // Sculpted skirt pleats for crisp silhouette
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.03), skirtMat);
    pleat.position.set(Math.sin(a) * 0.38, -0.19, Math.cos(a) * 0.38);
    pleat.rotation.y = a;
    pleat.rotation.x = -0.46;
    flipPivot.add(pleat);
  }

  // Lilac waist belt + Vive-style VR waist tracker puck!
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.265, 0.032, 8, 24),
    accentVioletMat,
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.1, 0.9, 1);
  belt.position.set(0, 0.07, 0);
  flipPivot.add(belt);

  const hipTracker = buildVrTrackerPuck(trackerBodyMat, trackerLedMat, 1.15);
  hipTracker.position.set(0, 0.07, 0.255);
  flipPivot.add(hipTracker);

  // --- LONG FLUFFY WHITE-AND-LAVENDER CAT TAIL ---
  const tailPivot = new THREE.Group();
  tailPivot.name = 'FilianTail';
  tailPivot.position.set(0, -0.02, -0.22);
  flipPivot.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.14, -0.42),
    new THREE.Vector3(-0.08, 0.56, -0.68),
    new THREE.Vector3(0.12, 0.96, -0.62),
    new THREE.Vector3(0.18, 1.18, -0.44),
  ]);
  const tailMesh = new THREE.Mesh(
    createTaperedTube(tailCurve, 18, 9, 0.092, 0.048, { tipPinch: true }),
    hairMat,
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  // Subtle violet tail tip accent ring
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 9, 8), accentVioletMat);
  tailTip.position.set(0.16, 1.1, -0.5);
  tailTip.scale.set(0.9, 1.2, 0.9);
  tailPivot.add(tailTip);

  // =========================================================================
  // 2. ATHLETIC LEGS, STRIPED THIGH-HIGHS, VR ANKLE TRACKERS & BOOTS (y = 0!)
  // =========================================================================
  const legPivots: THREE.Group[] = [];
  const kneePivots: THREE.Group[] = [];
  for (const s of [-1, 1] as const) {
    const legPivot = new THREE.Group();
    legPivot.position.set(s * 0.165, -0.1, 0);
    flipPivot.add(legPivot);
    legPivots.push(legPivot);

    // Upper bare thigh above sock
    const thighSkin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.112, 0.4, 12),
      skinMat,
    );
    thighSkin.position.set(0, -0.18, 0);
    legPivot.add(thighSkin);

    // Thigh-high athletic white sock top + violet garter stripe
    const sockTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.116, 0.106, 0.36, 12),
      sockWhiteMat,
    );
    sockTop.position.set(0, -0.56, 0);
    legPivot.add(sockTop);

    const garter = new THREE.Mesh(
      new THREE.TorusGeometry(0.116, 0.018, 8, 16),
      accentVioletMat,
    );
    garter.rotation.x = Math.PI / 2;
    garter.position.set(0, -0.4, 0);
    legPivot.add(garter);

    const knee = new THREE.Group();
    knee.position.set(0, -0.74, 0);
    legPivot.add(knee);
    kneePivots.push(knee);

    // Lower sock shin
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.092, 0.62, 12),
      sockWhiteMat,
    );
    shin.position.set(0, -0.31, 0);
    shin.castShadow = true;
    knee.add(shin);

    // Mid-sock violet sporty stripe
    const sockStripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.101, 0.015, 7, 16),
      accentVioletMat,
    );
    sockStripe.rotation.x = Math.PI / 2;
    sockStripe.position.set(0, -0.14, 0);
    knee.add(sockStripe);

    // Glowing VR ankle tracker puck!
    const ankleTracker = buildVrTrackerPuck(trackerBodyMat, trackerLedMat, 0.88);
    ankleTracker.position.set(s * 0.1, -0.46, 0.04);
    ankleTracker.rotation.y = s * Math.PI * 0.4;
    knee.add(ankleTracker);

    // Grounded chunky white & violet sneaker boot (bottom flush at world y = 0!)
    // world y = 1.68 (flipPivot) - 0.1 (legPivot) - 0.74 (knee) - 0.84 = 0.00!
    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.72, 0.06);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.088, 0.42), soleVioletMat);
    sole.position.set(0, -0.076, 0.02); // bottom at -0.12 => world y = 0.00!
    sole.castShadow = true;
    bootGroup.add(sole);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.155, 0.34), sockWhiteMat);
    upper.position.set(0, 0.036, -0.01);
    upper.castShadow = true;
    bootGroup.add(upper);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.108, 10, 8), sockWhiteMat);
    toeCap.scale.set(0.98, 0.62, 1.08);
    toeCap.position.set(0, -0.002, 0.15);
    bootGroup.add(toeCap);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.222, 0.04, 0.09), accentVioletMat);
    strap.position.set(0, 0.09, 0.06);
    bootGroup.add(strap);

    knee.add(bootGroup);
  }

  // =========================================================================
  // 3. CROPPED WHITE & VIOLET ZIP HOODIE + GOLD BELL CHOKER
  // =========================================================================
  const spinePivot = new THREE.Group();
  spinePivot.name = 'FilianTorso';
  spinePivot.position.set(0, 0.12, 0);
  flipPivot.add(spinePivot);

  // Subtle midriff sliver under cropped hoodie hem
  const midriff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.23, 0.16, 14),
    skinMat,
  );
  midriff.scale.set(1.06, 1, 0.8);
  midriff.position.set(0, 0.06, 0);
  spinePivot.add(midriff);

  // Cropped sporty white zip hoodie body
  const hoodieBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.275, 0.72, 16),
    hoodieWhiteMat,
  );
  hoodieBody.scale.set(1.12, 1, 0.82);
  hoodieBody.position.set(0, 0.48, 0);
  hoodieBody.castShadow = true;
  spinePivot.add(hoodieBody);

  // Violet ribbed bottom hem band & center zip
  const hemBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.275, 0.032, 8, 22),
    accentVioletMat,
  );
  hemBand.rotation.x = Math.PI / 2;
  hemBand.scale.set(1.1, 0.82, 1);
  hemBand.position.set(0, 0.14, 0);
  spinePivot.add(hemBand);

  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.68, 0.03), trackerBodyMat);
  zipper.position.set(0, 0.48, 0.23);
  spinePivot.add(zipper);

  // Hoodie drawstrings + golden aglet beads
  for (const s of [-1, 1] as const) {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6), accentVioletMat);
    string.position.set(s * 0.078, 0.64, 0.245);
    string.rotation.z = s * 0.08;
    spinePivot.add(string);
    const aglet = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldBellMat);
    aglet.position.set(s * 0.09, 0.47, 0.245);
    spinePivot.add(aglet);
  }

  // Draped violet hood behind her shoulders!
  const hoodBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 12),
    hoodieVioletMat,
  );
  hoodBack.scale.set(1.18, 0.72, 0.85);
  hoodBack.position.set(0, 0.84, -0.18);
  spinePivot.add(hoodBack);

  // Neck + black velvet cat choker + gleaming golden bell!
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.22, 12), skinMat);
  neck.position.set(0, 0.9, 0.02);
  spinePivot.add(neck);

  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 18), chokerMat);
  choker.rotation.x = Math.PI / 2;
  choker.position.set(0, 0.89, 0.02);
  spinePivot.add(choker);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), goldBellMat);
  bell.position.set(0, 0.835, 0.135);
  spinePivot.add(bell);

  const bellSlot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.018), chokerMat);
  bellSlot.position.set(0, 0.822, 0.182);
  spinePivot.add(bellSlot);

  // =========================================================================
  // 4. ANIME HEAD — Snowy-White Bob Hair, Twitching Cat Ears & Violet Eyes!
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.name = 'FilianHead';
  headPivot.position.set(0, 1.24, 0.04);
  spinePivot.add(headPivot);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.305, 22, 18), skinMat);
  headSphere.scale.set(1.02, 0.96, 0.95);
  headSphere.castShadow = true;
  headPivot.add(headSphere);

  // Rosy cheek blush accents
  for (const s of [-1, 1] as const) {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.056, 10), blushMat);
    blush.scale.set(1.25, 0.72, 1);
    blush.position.set(s * 0.165, -0.075, 0.258);
    blush.rotation.y = s * 0.42;
    headPivot.add(blush);

    // Big sparkling violet-purple anime eyes!
    const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), eyeWhiteMat);
    sclera.scale.set(0.95, 1.12, 1);
    sclera.position.set(s * 0.118, -0.005, 0.268);
    sclera.rotation.y = s * 0.2;
    headPivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.082, 16), irisMat);
    iris.scale.set(0.92, 1.08, 1);
    iris.position.set(s * 0.118, -0.008, 0.273);
    iris.rotation.y = s * 0.2;
    headPivot.add(iris);

    // Bold upper anime lash
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.045, 0.078, 0.285),
      new THREE.Vector3(s * 0.12, 0.098, 0.278),
      new THREE.Vector3(s * 0.205, 0.068, 0.238),
    ]);
    const lash = new THREE.Mesh(
      createTaperedTube(lashCurve, 8, 5, 0.015, 0.009, { tipPinch: true }),
      lashMat,
    );
    headPivot.add(lash);
  }

  // Cute tiny anime smile + mischievous fang!
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.009, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x9f1239 }),
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.132, 0.275);
  headPivot.add(smile);

  const fang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.032, 4), eyeWhiteMat);
  fang.rotation.x = Math.PI;
  fang.position.set(-0.025, -0.145, 0.278);
  headPivot.add(fang);

  // Full snowy-white bob hair cap covering crown & back cleanly
  const hairBackCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 20, 16, Math.PI, Math.PI, 0, Math.PI * 0.72),
    hairMat,
  );
  hairBackCap.scale.set(1.06, 1.0, 1.02);
  hairBackCap.position.set(0, 0.02, -0.02);
  hairBackCap.castShadow = true;
  headPivot.add(hairBackCap);

  // Crown dome hair top
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.318, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairMat,
  );
  hairTop.scale.set(1.05, 0.96, 1.0);
  hairTop.position.set(0, 0.045, 0);
  headPivot.add(hairTop);

  // Sweeping wispy bangs framing forehead & cute violet star hair clip!
  const bangCurves = [
    [-0.14, 0.26, 0.14, -0.21, 0.08, 0.28],
    [-0.05, 0.27, 0.15, -0.08, 0.09, 0.3],
    [0.03, 0.27, 0.15, 0.01, 0.07, 0.31],
    [0.12, 0.26, 0.14, 0.15, 0.09, 0.29],
  ];
  for (const [x0, y0, z0, x1, y1, z1] of bangCurves) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.55, (z0 + z1) * 0.58),
      new THREE.Vector3(x1, y1, z1),
    ]);
    const bang = new THREE.Mesh(
      createTaperedTube(c, 8, 6, 0.055, 0.014, { tipPinch: true }),
      hairMat,
    );
    headPivot.add(bang);
  }

  // Cute violet star hair clip on left bang
  const clipBar = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), accentVioletMat);
  clipBar.scale.set(1.3, 0.65, 0.45);
  clipBar.position.set(-0.18, 0.16, 0.275);
  clipBar.rotation.z = 0.45;
  headPivot.add(clipBar);

  // 10 layered bouncy white bob hair locks framing cheeks & back
  const hairLockPivots: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.68, Math.PI * 0.68, t);
    const sx = Math.sin(ang) * 0.27;
    const sz = -Math.cos(ang) * 0.27;
    const len = 0.38 + (i === 0 || i === 9 ? 0.18 : (i % 2) * 0.08);
    const p = new THREE.Group();
    p.position.set(sx, 0.06, sz);
    const lockCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(sx * 0.28, -len * 0.45, sz * 0.15),
      new THREE.Vector3(sx * 0.42, -len, sz * 0.05),
    ]);
    const mesh = new THREE.Mesh(
      createTaperedTube(lockCurve, 10, 6, 0.088, 0.022, { tipPinch: true }),
      hairMat,
    );
    p.add(mesh);
    headPivot.add(p);
    hairLockPivots.push(p);
  }

  // OVERSIZED EXPRESSIVE NEKOMIMI CAT EARS (independently twitching!)
  const earPivots: THREE.Group[] = [];
  for (const s of [-1, 1] as const) {
    const ep = new THREE.Group();
    ep.name = s === -1 ? 'LeftCatEar' : 'RightCatEar';
    ep.position.set(s * 0.22, 0.25, 0.01);
    ep.rotation.z = -s * 0.32;
    ep.rotation.x = 0.08;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.36, 4), hairMat);
    outer.scale.set(1.0, 1.0, 0.56);
    outer.rotation.y = Math.PI * 0.25;
    outer.position.set(0, 0.15, 0);
    outer.castShadow = true;
    ep.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.24, 4), earPinkMat);
    inner.scale.set(1.0, 1.0, 0.38);
    inner.rotation.y = Math.PI * 0.25;
    inner.position.set(0, 0.13, 0.038);
    ep.add(inner);

    headPivot.add(ep);
    earPivots.push(ep);
  }

  // =========================================================================
  // 5. SPORTY VIOLET HOODIE ARMS + FLOATING FRUIT SNACK POUCH!
  // =========================================================================
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.36, 0.72, 0);
  spinePivot.add(rightArmPivot);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.42, 10), hoodieVioletMat);
  rUpper.position.set(0.03, -0.2, 0);
  rUpper.castShadow = true;
  rightArmPivot.add(rUpper);

  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(0.03, -0.4, 0);
  rightArmPivot.add(rightForearmPivot);

  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.36, 10), hoodieVioletMat);
  rFore.position.set(0, -0.18, 0);
  rightForearmPivot.add(rFore);

  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), skinMat);
  rHand.position.set(0, -0.4, 0.02);
  rightForearmPivot.add(rHand);

  // LEFT ARM holding shiny Welch's-style Grape Fruit Snack Pouch!
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.36, 0.72, 0);
  spinePivot.add(leftArmPivot);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.42, 10), hoodieVioletMat);
  lUpper.position.set(-0.03, -0.2, 0);
  lUpper.castShadow = true;
  leftArmPivot.add(lUpper);

  const leftForearmPivot = new THREE.Group();
  leftForearmPivot.position.set(-0.03, -0.4, 0);
  leftArmPivot.add(leftForearmPivot);

  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.36, 10), hoodieVioletMat);
  lFore.position.set(0, -0.18, 0);
  leftForearmPivot.add(lFore);

  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), skinMat);
  lHand.position.set(0, -0.4, 0.02);
  leftForearmPivot.add(lHand);

  // Iconic Metallic Grape Fruit Snack Pouch + Floating Gummy Gems!
  const snackGroup = new THREE.Group();
  snackGroup.name = 'FruitSnackPouch';
  snackGroup.position.set(-0.02, -0.42, 0.14);
  leftForearmPivot.add(snackGroup);

  const pouchMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.075), pouchMat);
  snackGroup.add(pouchMesh);

  const gummyColors = [0xf472b6, 0xc084fc, 0xef4444];
  const gummies: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const gMat = new THREE.MeshPhysicalMaterial({
      color: gummyColors[i],
      roughness: 0.15,
      metalness: 0.05,
      clearcoat: 1.0,
      emissive: gummyColors[i],
      emissiveIntensity: 0.32,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 1), gMat);
    gem.position.set((i - 1) * 0.08, 0.24 + i * 0.06, 0);
    snackGroup.add(gem);
    gummies.push(gem);
  }

  // Sparkling lilac energy halo
  const halo = createOrbitalParticleHalo({
    count: 38,
    colorHex: 0xc084fc,
    radius: 1.25,
    height: 3.6,
    size: 0.12,
    riseSpeed: 0.56,
    seed: 2024,
  });
  root.add(halo.points);

  let curYaw = 0.22;
  let backflipPhase = 0;

  return {
    id: 'filian',
    root,
    naturalHeight: 3.72,
    flashMaterials,
    baseEmissive,
    updatePose(dt, elapsed, clip, facing, hitFlash, hpRatio) {
      curYaw = THREE.MathUtils.damp(curYaw, facing === 1 ? 0.22 : -0.22, 8.5, dt);
      root.rotation.y = curYaw;

      // Hyper ADHD gremlin idle bounce!
      const bounce = Math.abs(Math.sin(elapsed * 4.6)) * 0.085;
      const earTwitchL = Math.sin(elapsed * 5.9) > 0.72 ? -0.22 : 0;
      const earTwitchR = Math.sin(elapsed * 4.3 + 2.1) > 0.76 ? 0.2 : 0;

      let flipY = 1.68 + bounce;
      let targetFlipRotX = 0;
      let spineX = 0.08;
      let spineY = Math.sin(elapsed * 2.4) * 0.1;
      let headZ = Math.sin(elapsed * 2.9) * 0.09;
      let headX = -0.04;
      let rArmX = -0.45 + Math.sin(elapsed * 4.8) * 0.16;
      let rArmZ = 0.42;
      let rForeX = -0.78;
      let lArmX = -0.58 + Math.sin(elapsed * 4.2 + 0.8) * 0.14;
      let lArmZ = -0.28;
      let lForeX = -0.68;
      let kneeBend = 0.12;
      let legPitch = 0.06;
      let tailPitch = 0;

      if (clip === 'windup') {
        // Deep agile coil ("Hold my headset—going airborne!")
        flipY = 1.44;
        spineX = 0.34;
        spineY = -0.22;
        headX = -0.24;
        rArmX = -1.2;
        rArmZ = 0.65;
        lArmX = -1.1;
        lArmZ = -0.55;
        kneeBend = 0.82;
        legPitch = -0.45;
        tailPitch = 0.42;
        backflipPhase = 0;
      } else if (clip === 'attack') {
        // FULL ATHLETIC 360° MID-AIR BACKFLIP + DROPKICK!!
        backflipPhase = (backflipPhase + dt * 5.4) % (Math.PI * 2);
        const arc = Math.sin(backflipPhase * 0.5);
        flipY = 1.92 + Math.abs(arc) * 0.85;
        targetFlipRotX = -backflipPhase;
        spineX = -0.22;
        rArmX = -1.45;
        lArmX = -1.35;
        kneeBend = 0.72;
        legPitch = -0.52;
        tailPitch = -0.35;
      } else if (clip === 'slam') {
        // COMEDIC DRYWALL-CRASHING METEOR DROPKICK!
        flipY = 1.32;
        targetFlipRotX = 0.48;
        spineX = 0.48;
        headX = -0.28;
        rArmX = -1.05;
        rArmZ = 0.95;
        lArmX = -0.95;
        lArmZ = -0.88;
        kneeBend = 0.88;
        legPitch = -0.6;
        tailPitch = 0.65;
        backflipPhase = 0;
      } else if (clip === 'hitstun') {
        // Classic VR tracking glitch recoil clutching her Fruit Snacks!
        flipY = 1.74;
        targetFlipRotX = -0.26;
        spineX = -0.24;
        headZ = 0.28;
        rArmX = -0.85;
        rArmZ = 0.92;
        lArmX = -0.82;
        lArmZ = 0.22;
        lForeX = -1.2;
        backflipPhase = 0;
      } else if (clip === 'stagger') {
        // Scuffed dizzy cat recovery wobble
        flipY = 1.48 + Math.sin(elapsed * 5) * 0.04;
        spineX = 0.36;
        headZ = Math.sin(elapsed * 6.5) * 0.22;
        headX = 0.24;
        rArmX = 0.2;
        lArmX = 0.1;
        kneeBend = 0.56;
        tailPitch = -0.55;
        backflipPhase = 0;
      } else {
        backflipPhase = 0;
      }

      // Smoothly drive flipPivot (instant spin wrapping during continuous attack backflip)
      flipPivot.position.y = THREE.MathUtils.damp(flipPivot.position.y, flipY, 10, dt);
      if (clip === 'attack') {
        flipPivot.rotation.x = targetFlipRotX;
      } else {
        flipPivot.rotation.x = THREE.MathUtils.damp(flipPivot.rotation.x, targetFlipRotX, 10, dt);
      }

      spinePivot.rotation.x = THREE.MathUtils.damp(spinePivot.rotation.x, spineX, 10, dt);
      spinePivot.rotation.y = THREE.MathUtils.damp(spinePivot.rotation.y, spineY, 10, dt);
      headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, headZ, 9, dt);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, headX, 9, dt);

      // Expressive twitching cat ears!
      earPivots[0].rotation.z = THREE.MathUtils.damp(
        earPivots[0].rotation.z,
        0.32 + earTwitchL + (clip === 'hitstun' || clip === 'windup' ? 0.32 : 0),
        16,
        dt,
      );
      earPivots[1].rotation.z = THREE.MathUtils.damp(
        earPivots[1].rotation.z,
        -0.32 + earTwitchR - (clip === 'hitstun' || clip === 'windup' ? 0.32 : 0),
        16,
        dt,
      );

      // Arms
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, rArmX, 11, dt);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, rArmZ, 11, dt);
      rightForearmPivot.rotation.x = THREE.MathUtils.damp(rightForearmPivot.rotation.x, rForeX, 11, dt);

      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, lArmX, 11, dt);
      leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, lArmZ, 11, dt);
      leftForearmPivot.rotation.x = THREE.MathUtils.damp(leftForearmPivot.rotation.x, lForeX, 11, dt);

      // Legs
      for (let i = 0; i < 2; i++) {
        legPivots[i].rotation.x = THREE.MathUtils.damp(
          legPivots[i].rotation.x,
          legPitch + (clip === 'idle' ? Math.sin(elapsed * 4.6 + i * Math.PI) * 0.08 : 0),
          11,
          dt,
        );
        kneePivots[i].rotation.x = THREE.MathUtils.damp(kneePivots[i].rotation.x, kneeBend, 11, dt);
      }

      // Playful swaying fluffy white cat tail
      tailPivot.rotation.y = Math.sin(elapsed * 3.8) * 0.34;
      tailPivot.rotation.x = THREE.MathUtils.damp(tailPivot.rotation.x, tailPitch, 9, dt);

      // Bouncy bob hair lock sway
      for (let i = 0; i < hairLockPivots.length; i++) {
        const wave = Math.sin(elapsed * 4.4 + i * 0.65) * 0.06;
        hairLockPivots[i].rotation.z = THREE.MathUtils.damp(hairLockPivots[i].rotation.z, wave, 9, dt);
      }

      // Floating gummy gems bobbing cheerfully above her Fruit Snack pouch!
      for (let i = 0; i < gummies.length; i++) {
        const g = gummies[i];
        g.position.y = 0.24 + i * 0.055 + Math.sin(elapsed * 5.2 + i * 1.6) * 0.05;
        g.rotation.y += dt * (2.2 + i * 0.6);
      }

      halo.update(dt, elapsed, hpRatio < 0.4 ? (0.4 - hpRatio) * 2.2 : 0.2);
      applyFlashAndDamage(this, hitFlash, hpRatio, elapsed);
    },
    dispose() {
      disposeTree(root);
    },
  };
}
