/**
 * Project G-COMMAND (Mobile Suit Command) — Anaheim Orbital Drydock 3D Hangar Stage
 * (`src/render3d/gundam/gundamHangarStage.ts`)
 *
 * Production-grade interactive Gunpla showroom turntable built on Three.js WebGL2:
 * - Procedural high-res PBR turntable deck (`SRGBColorSpace` + bump + roughness)
 * - Stepped octagonal drydock plinth, flanking gantry maintenance towers with
 *   trusses/catwalks/crane arms, overhead light ring truss & curved bay bulkhead
 * - Soft radial contact shadow decal beneath suit feet (`polygonOffset`, no Z-fighting)
 * - `RoomEnvironment` PMREM + warm key / cool rim / opposite fill 3-point lighting
 * - Subtle idle breathing, mono-eye scan, drifting micro-dust motes, smooth
 *   damped `OrbitControls` + 5 camera presets cancelled instantly on drag
 * - Coalesced `requestRender()` + `afterDraw()` fenceSync pacing on `isSoftwareGl`
 * - Zero external fetches / zero 404s / complete `.dispose()` teardown
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import type { GundamLoadoutVisualSpec } from '../../gundam/gundamMeta.ts';
import type { GundamFactionPalette } from '../../gundam/gundamTypes.ts';
import {
  computeHangarCameraPose,
  computeHangarStageScale,
  type GundamHangarCameraPreset,
} from './gundamCompositeMath.ts';
import {
  applyGunplaPaintPalette,
  buildCompositeGundamRig,
  type CompositeRigMeta,
} from './gundamCompositeRig.ts';
import {
  createGundamSharedTextures,
  detectSoftwareWebGL,
  type GundamSharedTextures,
} from './gundamMaterials.ts';
import type { GundamArticulatedRig } from './gundamRigBuilderShared.ts';

export interface GundamHangarStageOptions {
  readonly initialSpec: GundamLoadoutVisualSpec;
  readonly reducedFlashing?: boolean;
  readonly autoRotate?: boolean;
  readonly onMetaChange?: (meta: CompositeRigMeta) => void;
  readonly onContextError?: (err: string | null) => void;
}

export interface GundamHangarStageController {
  readonly setLoadoutSpec: (spec: GundamLoadoutVisualSpec) => void;
  readonly updatePaint: (paint: GundamFactionPalette) => void;
  readonly setCameraPreset: (preset: GundamHangarCameraPreset, immediate?: boolean) => void;
  readonly setAutoRotate: (enabled: boolean) => void;
  readonly setReducedFlashing: (enabled: boolean) => void;
  readonly getWebglError: () => string | null;
  readonly dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function createTurntableTextures(anisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  wallColorMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  dustMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;

  // 1. High-res Anaheim Drydock turntable deck color map (SRGB)
  const [colC, cCtx] = makeCanvas(size, size);
  const bgGrad = cCtx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.5);
  bgGrad.addColorStop(0, '#3a4250');
  bgGrad.addColorStop(0.58, '#282f3b');
  bgGrad.addColorStop(0.86, '#1f2530');
  bgGrad.addColorStop(1, '#181d26');
  cCtx.fillStyle = bgGrad;
  cCtx.fillRect(0, 0, size, size);

  // Radial panel plate splits
  cCtx.strokeStyle = 'rgba(10, 14, 20, 0.72)';
  cCtx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * size * 0.12, cy + Math.sin(a) * size * 0.12);
    cCtx.lineTo(cx + Math.cos(a) * size * 0.49, cy + Math.sin(a) * size * 0.49);
    cCtx.stroke();
  }

  // Concentric technical ring grooves
  for (const rFrac of [0.12, 0.25, 0.36, 0.425, 0.48]) {
    cCtx.strokeStyle = rFrac === 0.425 ? 'rgba(245, 194, 54, 0.72)' : 'rgba(12, 16, 22, 0.68)';
    cCtx.lineWidth = rFrac === 0.425 ? 5 : 3;
    cCtx.beginPath();
    cCtx.arc(cx, cy, size * rFrac, 0, Math.PI * 2);
    cCtx.stroke();
  }

  // Safety hazard chevron band inside rim
  cCtx.save();
  cCtx.beginPath();
  cCtx.arc(cx, cy, size * 0.468, 0, Math.PI * 2);
  cCtx.arc(cx, cy, size * 0.442, 0, Math.PI * 2, true);
  cCtx.clip();
  cCtx.fillStyle = '#d99e1c';
  cCtx.fillRect(0, 0, size, size);
  cCtx.fillStyle = '#1b1f26';
  for (let i = -size; i < size * 2; i += 44) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i + 22, 0);
    cCtx.lineTo(i + 22 - size * 0.55, size);
    cCtx.lineTo(i - size * 0.55, size);
    cCtx.closePath();
    cCtx.fill();
  }
  cCtx.restore();

  // Compass / turntable degree tick marks
  cCtx.strokeStyle = 'rgba(203, 213, 225, 0.38)';
  for (let d = 0; d < 72; d++) {
    const a = (d / 72) * Math.PI * 2;
    const isMajor = d % 6 === 0;
    cCtx.lineWidth = isMajor ? 3 : 1.5;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * size * (isMajor ? 0.37 : 0.386), cy + Math.sin(a) * size * (isMajor ? 0.37 : 0.386));
    cCtx.lineTo(cx + Math.cos(a) * size * 0.408, cy + Math.sin(a) * size * 0.408);
    cCtx.stroke();
  }

  // Subtle center positioning crosshair & bay stencil
  cCtx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  cCtx.lineWidth = 3;
  cCtx.beginPath();
  cCtx.moveTo(cx - 88, cy);
  cCtx.lineTo(cx + 88, cy);
  cCtx.moveTo(cx, cy - 88);
  cCtx.lineTo(cx, cy + 88);
  cCtx.stroke();

  cCtx.fillStyle = 'rgba(226, 232, 240, 0.52)';
  cCtx.font = '700 28px monospace';
  cCtx.textAlign = 'center';
  cCtx.fillText('AE · DOCK-07', cx, cy + size * 0.315);
  cCtx.font = '600 18px monospace';
  cCtx.fillStyle = 'rgba(245, 194, 54, 0.65)';
  cCtx.fillText('MAX LOAD 120T', cx, cy - size * 0.305);

  const colorMap = new THREE.CanvasTexture(colC);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = anisotropy;

  // 2. Linear deck bump map
  const [bumpC, bCtx] = makeCanvas(size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * size * 0.12, cy + Math.sin(a) * size * 0.12);
    bCtx.lineTo(cx + Math.cos(a) * size * 0.49, cy + Math.sin(a) * size * 0.49);
    bCtx.stroke();
  }
  for (const rFrac of [0.12, 0.25, 0.36, 0.425, 0.48]) {
    bCtx.beginPath();
    bCtx.arc(cx, cy, size * rFrac, 0, Math.PI * 2);
    bCtx.stroke();
  }
  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = anisotropy;

  // 3. Linear roughness map (satin metallic wear ring, matte outer perimeter)
  const [roughC, rCtx] = makeCanvas(size, size);
  const rGrad = rCtx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.5);
  rGrad.addColorStop(0, '#727272');
  rGrad.addColorStop(0.55, '#9e9e9e');
  rGrad.addColorStop(0.88, '#c2c2c2');
  rGrad.addColorStop(1, '#d8d8d8');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, size, size);
  rCtx.strokeStyle = '#525252';
  rCtx.lineWidth = 6;
  rCtx.beginPath();
  rCtx.arc(cx, cy, size * 0.25, 0, Math.PI * 2);
  rCtx.stroke();
  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = anisotropy;

  // 4. Curved drydock bay bulkhead wall texture
  const [wallC, wCtx] = makeCanvas(512, 256);
  wCtx.fillStyle = '#0f141e';
  wCtx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) {
    wCtx.fillStyle = x % 128 === 0 ? '#141b27' : '#111722';
    wCtx.fillRect(x + 2, 4, 60, 248);
    // Subtle horizontal girder ribs
    wCtx.fillStyle = '#0b1018';
    wCtx.fillRect(x, 82, 64, 6);
    wCtx.fillRect(x, 168, 64, 6);
    // Warm recessed vertical hangar work-lights
    if (x % 128 === 64) {
      wCtx.fillStyle = 'rgba(125, 211, 252, 0.22)';
      wCtx.fillRect(x + 26, 26, 12, 40);
      wCtx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      wCtx.fillRect(x + 26, 194, 12, 28);
    }
  }
  const wallColorMap = new THREE.CanvasTexture(wallC);
  wallColorMap.wrapS = THREE.RepeatWrapping;
  wallColorMap.wrapT = THREE.ClampToEdgeWrapping;
  wallColorMap.repeat.set(6, 1);
  wallColorMap.colorSpace = THREE.SRGBColorSpace;
  wallColorMap.anisotropy = anisotropy;

  // 5. Soft radial contact shadow decal beneath suit feet
  const [shC, sCtx] = makeCanvas(256, 256);
  const shGrad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 122);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.42)');
  shGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0.14)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = shGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const shadowMap = new THREE.CanvasTexture(shC);
  shadowMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Soft dust mote sprite texture
  const [dC, dCtx] = makeCanvas(64, 64);
  const dGrad = dCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  dGrad.addColorStop(0, 'rgba(220, 240, 255, 0.9)');
  dGrad.addColorStop(0.5, 'rgba(140, 200, 255, 0.35)');
  dGrad.addColorStop(1, 'rgba(140, 200, 255, 0)');
  dCtx.fillStyle = dGrad;
  dCtx.fillRect(0, 0, 64, 64);
  const dustMap = new THREE.CanvasTexture(dC);
  dustMap.colorSpace = THREE.SRGBColorSpace;

  return {
    colorMap,
    bumpMap,
    roughnessMap,
    wallColorMap,
    shadowMap,
    dustMap,
    dispose: () => {
      colorMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      wallColorMap.dispose();
      shadowMap.dispose();
      dustMap.dispose();
    },
  };
}

function buildGantryTower(
  side: -1 | 1,
  steelMat: THREE.Material,
  darkMat: THREE.Material,
  railMat: THREE.Material,
  lampMat: THREE.Material,
  addGeo: (g: THREE.BufferGeometry) => THREE.BufferGeometry,
): THREE.Group {
  const tower = new THREE.Group();
  tower.name = `hangar_gantry_${side < 0 ? 'left' : 'right'}`;
  tower.position.set(side * 19.5, 0, 2.5);
  tower.rotation.y = side * -0.18;

  // 4 vertical structural steel I-columns
  const colGeo = addGeo(new THREE.BoxGeometry(0.68, 28, 0.68));
  for (const dx of [-1.8, 1.8]) {
    for (const dz of [-1.8, 1.8]) {
      const col = new THREE.Mesh(colGeo, steelMat);
      col.position.set(dx, 14, dz);
      col.castShadow = true;
      col.receiveShadow = true;
      tower.add(col);
    }
  }

  // Stepped maintenance catwalk decks + amber safety rails
  const deckGeo = addGeo(new THREE.BoxGeometry(4.8, 0.34, 5.2));
  const railGeo = addGeo(new THREE.BoxGeometry(4.9, 0.12, 0.12));
  const braceGeo = addGeo(new THREE.BoxGeometry(0.24, 5.6, 0.24));
  const lightGeo = addGeo(new THREE.BoxGeometry(0.22, 1.8, 0.38));

  for (const y of [6.5, 13.5, 20.5, 27.2]) {
    const deck = new THREE.Mesh(deckGeo, darkMat);
    deck.position.set(-side * 0.4, y, 0);
    deck.receiveShadow = true;
    tower.add(deck);

    const railF = new THREE.Mesh(railGeo, railMat);
    railF.position.set(-side * 0.4, y + 1.05, -2.52);
    tower.add(railF);
    const railB = new THREE.Mesh(railGeo, railMat);
    railB.position.set(-side * 0.4, y + 1.05, 2.52);
    tower.add(railB);

    // Subtle vertical work lamp facing inward toward the Mobile Suit
    if (y < 26) {
      const lamp = new THREE.Mesh(lightGeo, lampMat);
      lamp.position.set(-side * 2.5, y + 2.4, -0.8);
      tower.add(lamp);
    }
  }

  // Diagonal X-bracing bays
  for (let bay = 0; bay < 3; bay++) {
    const by = 3.5 + bay * 7;
    const b1 = new THREE.Mesh(braceGeo, steelMat);
    b1.position.set(0, by, -1.8);
    b1.rotation.z = 0.62;
    tower.add(b1);
    const b2 = new THREE.Mesh(braceGeo, steelMat);
    b2.position.set(0, by, -1.8);
    b2.rotation.z = -0.62;
    tower.add(b2);
  }

  // Articulated upper inspection boom extending partially inward (never blocks camera center)
  const boom = new THREE.Mesh(addGeo(new THREE.BoxGeometry(7.2, 0.65, 0.85)), steelMat);
  boom.position.set(-side * 5.2, 22.8, -0.4);
  boom.rotation.z = side * 0.14;
  tower.add(boom);

  const headLamp = new THREE.Mesh(addGeo(new THREE.BoxGeometry(1.1, 0.42, 1.3)), lampMat);
  headLamp.position.set(-side * 8.4, 22.1, -0.4);
  tower.add(headLamp);

  return tower;
}

export function createGundamHangarStage(
  mount: HTMLElement,
  opts: GundamHangarStageOptions,
): GundamHangarStageController {
  let isDisposed = false;
  let webglError: string | null = null;
  let reducedFlashing = Boolean(opts.reducedFlashing);
  let autoRotate = Boolean(opts.autoRotate);
  let currentSpec = opts.initialSpec;
  const isSoftwareGl = detectSoftwareWebGL();

  // Create WebGL2 renderer
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch (err) {
    webglError = err instanceof Error ? err.message : 'WebGL initialization failed';
    opts.onContextError?.(webglError);
    return {
      setLoadoutSpec: () => {},
      updatePaint: () => {},
      setCameraPreset: () => {},
      setAutoRotate: () => {},
      setReducedFlashing: () => {},
      getWebglError: () => webglError,
      dispose: () => {},
    };
  }

  const width = Math.max(1, mount.clientWidth || 1024);
  const height = Math.max(1, mount.clientHeight || 576);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d14');
  scene.fog = new THREE.FogExp2('#0b1019', 0.0115);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.25, 240);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.minPolarAngle = 0.14;
  controls.minDistance = 4.2;
  controls.maxDistance = 85;

  // Studio PMREM IBL environment on EVERY device (including SwiftShader!)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  // Track procedural geometries & materials for crisp teardown
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sharedTextures: GundamSharedTextures = createGundamSharedTextures(maxAniso);
  const deckTex = createTurntableTextures(maxAniso);

  // ── 3-Point + Rim Anaheim Showroom Lighting ──────────────────────────────
  const hemi = new THREE.HemisphereLight('#94c2ff', '#2a303c', 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff2df', 2.65);
  keyLight.position.set(-22, 34, -24);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 96;
    const d = 24;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d + 8;
    keyLight.shadow.camera.bottom = -d + 8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
  }
  scene.add(keyLight);

  // Crisp cool-cyan rear-right rim light carving armor edges cleanly off dark bay
  const rimLight = new THREE.DirectionalLight('#7dd3fc', 1.9);
  rimLight.position.set(24, 20, 26);
  scene.add(rimLight);

  // Low warm fill bouncing off opposite gantry maintenance deck
  const fillLight = new THREE.DirectionalLight('#f9c79b', 0.62);
  fillLight.position.set(26, 8, -14);
  scene.add(fillLight);

  const deckGlowLight = isSoftwareGl
    ? null
    : new THREE.PointLight('#38bdf8', 18, 28, 1.5);
  if (deckGlowLight) {
    deckGlowLight.position.set(0, 1.2, 0);
    scene.add(deckGlowLight);
  }

  // ── Drydock Environment & Rotating Turntable Group ───────────────────────
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#343c4a',
      roughness: 0.42,
      metalness: 0.78,
      bumpMap: sharedTextures.brushedMetalBumpMap,
      bumpScale: 0.025,
    }),
  );
  const darkPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b212c',
      roughness: 0.56,
      metalness: 0.65,
    }),
  );
  const amberRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.46,
      metalness: 0.3,
    }),
  );
  const workLampMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      toneMapped: false,
    }),
  );
  const ringGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: reducedFlashing ? 0.38 : 0.72,
      toneMapped: false,
    }),
  );

  // Dynamic drydock architecture wrapper (scales cleanly from 3.4m pilot to 130m carrier)
  const drydockGroup = new THREE.Group();
  drydockGroup.name = 'hangar_drydock_architecture';
  scene.add(drydockGroup);

  // Rotating platter assembly (suit + inner deck rotate together!)
  const turntablePivot = new THREE.Group();
  turntablePivot.name = 'hangar_turntable_pivot';
  scene.add(turntablePivot);

  const deckGroup = new THREE.Group();
  deckGroup.name = 'hangar_deck_scaled';
  turntablePivot.add(deckGroup);

  const deckTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: deckTex.colorMap,
      bumpMap: deckTex.bumpMap,
      bumpScale: 0.06,
      roughnessMap: deckTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.62,
      envMapIntensity: 1.15,
    }),
  );
  const innerDeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.6, 12.2, 0.48, 48)),
    [steelMat, deckTopMat, darkPlinthMat],
  );
  innerDeck.position.y = -0.24;
  innerDeck.receiveShadow = true;
  deckGroup.add(innerDeck);

  // Machined beveled outer turntable collar (sits strictly below y = 0!)
  const collarPts = [
    new THREE.Vector2(11.8, -0.02),
    new THREE.Vector2(12.6, -0.14),
    new THREE.Vector2(13.2, -0.58),
    new THREE.Vector2(13.2, -1.0),
    new THREE.Vector2(11.6, -1.0),
  ];
  const collarMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(collarPts, 48)),
    steelMat,
  );
  collarMesh.receiveShadow = true;
  drydockGroup.add(collarMesh);

  // Glowing cyan precision track ring separating inner platter from outer bay floor
  const trackRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(11.78, 0.065, 8, 64)),
    ringGlowMat,
  );
  trackRing.rotation.x = Math.PI * 0.5;
  trackRing.position.y = -0.03;
  drydockGroup.add(trackRing);

  // 8 clamped maintenance bollards around outer collar
  const bollardGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.46, 1.35));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bollard = new THREE.Mesh(bollardGeo, i % 2 === 0 ? amberRailMat : steelMat);
    bollard.position.set(Math.cos(a) * 12.7, 0.08, Math.sin(a) * 12.7);
    bollard.rotation.y = -a + Math.PI * 0.5;
    bollard.castShadow = true;
    bollard.receiveShadow = true;
    deckGroup.add(bollard);
  }

  // Broad outer factory hangar floor (Y = -0.52 avoids any Z-fighting with deck)
  const hangarFloor = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(54, 48)),
    darkPlinthMat,
  );
  hangarFloor.rotation.x = -Math.PI * 0.5;
  hangarFloor.position.y = -0.52;
  hangarFloor.receiveShadow = true;
  drydockGroup.add(hangarFloor);

  // Soft radial contact shadow decal flush over turntable center (`polygonOffset`)
  const shadowDecalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: deckTex.shadowMap,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      opacity: 0.9,
    }),
  );
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(14, 14)),
    shadowDecalMat,
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.02;
  turntablePivot.add(contactShadow);

  // Left & Right Anaheim Gantry Maintenance Towers
  drydockGroup.add(buildGantryTower(-1, steelMat, darkPlinthMat, amberRailMat, workLampMat, trackGeo));
  drydockGroup.add(buildGantryTower(1, steelMat, darkPlinthMat, amberRailMat, workLampMat, trackGeo));

  // Overhead circular showroom light ring truss
  const lightRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(13.5, 0.34, 10, 48)),
    steelMat,
  );
  lightRing.rotation.x = Math.PI * 0.5;
  lightRing.position.y = 26.8;
  drydockGroup.add(lightRing);

  const overheadStrip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(13.2, 0.12, 8, 48)),
    workLampMat,
  );
  overheadStrip.rotation.x = Math.PI * 0.5;
  overheadStrip.position.y = 26.45;
  drydockGroup.add(overheadStrip);

  // Curved deep drydock bulkhead wall enclosing the horizon
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex.wallColorMap,
      roughness: 0.72,
      metalness: 0.42,
      side: THREE.BackSide,
    }),
  );
  const bayWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(48, 48, 52, 36, 1, true)),
    wallMat,
  );
  bayWall.position.y = 25;
  drydockGroup.add(bayWall);

  // Ambient floating micro-dust motes in the hangar spotlight cone
  const dustCount = isSoftwareGl ? 0 : 90;
  let dustPoints: THREE.Points | null = null;
  if (dustCount > 0) {
    const pos = new Float32Array(dustCount * 3);
    let seed = 4207;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = 0; i < dustCount; i++) {
      const r = 4 + rand() * 14;
      const a = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 1.5 + rand() * 23;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const dustGeo = trackGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dustMat = trackMat(
      new THREE.PointsMaterial({
        map: deckTex.dustMap,
        size: 0.42,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    dustPoints = new THREE.Points(dustGeo, dustMat);
    drydockGroup.add(dustPoints);
  }

  // ── Active Gunpla Rig State ──────────────────────────────────────────────
  let activeRig: GundamArticulatedRig | null = null;
  let baseTorsoY = 0;
  let baseLeftShoulderZ = 0.16;
  let baseRightShoulderZ = -0.1;

  // Smooth damped camera preset interpolation state
  let activePreset: GundamHangarCameraPreset = 'full';
  let transitionActive = false;
  const desiredCamPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  let userDragging = false;

  const applyCameraPreset = (preset: GundamHangarCameraPreset, immediate = false) => {
    activePreset = preset;
    const def = GUNDAM_UNITS[currentSpec.baseUnitId] ?? GUNDAM_UNITS.eff_rx78_2!;
    const aspect = Math.max(0.5, (mount.clientWidth || width) / Math.max(1, mount.clientHeight || height));
    const pose = computeHangarCameraPose(preset, def.heightM, def.radiusM, aspect, def.unitClass);
    desiredCamPos.set(pose.position.x, pose.position.y, pose.position.z);
    desiredTarget.set(pose.target.x, pose.target.y, pose.target.z);

    // Account for turntable yaw so preset always frames the front of the unit
    const yaw = turntablePivot.rotation.y;
    if (yaw !== 0) {
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      const px = desiredCamPos.x * cos + desiredCamPos.z * sin;
      const pz = -desiredCamPos.x * sin + desiredCamPos.z * cos;
      desiredCamPos.x = px;
      desiredCamPos.z = pz;
    }

    if (immediate || isSoftwareGl) {
      camera.position.copy(desiredCamPos);
      controls.target.copy(desiredTarget);
      controls.update();
      transitionActive = false;
    } else {
      transitionActive = true;
    }
    requestRender();
  };

  const rebuildActiveRig = (spec: GundamLoadoutVisualSpec, resetCamera: boolean) => {
    currentSpec = spec;
    if (activeRig) {
      turntablePivot.remove(activeRig.root);
      activeRig.dispose();
      activeRig = null;
    }
    const { rig, meta } = buildCompositeGundamRig(spec, {
      sharedTextures,
      isSoftwareGl,
      reducedFlashing,
    });
    activeRig = rig;
    turntablePivot.add(rig.root);
    baseTorsoY = rig.torso.position.y;
    baseLeftShoulderZ = rig.leftShoulder.rotation.z;
    baseRightShoulderZ = rig.rightShoulder.rotation.z;

    // Scale drydock bay, lighting, shadows, fog & zoom strictly to active unit class
    const def = GUNDAM_UNITS[spec.baseUnitId] ?? GUNDAM_UNITS.eff_rx78_2!;
    const stage = computeHangarStageScale(def.unitClass, def.heightM, def.radiusM);
    drydockGroup.scale.setScalar(stage.stageScale);
    deckGroup.scale.setScalar(stage.stageScale);

    // Lift contact shadow decal slightly above scaled deck to guarantee zero Z-fighting
    contactShadow.position.y = Math.max(0.02, 0.02 * stage.stageScale);
    const shScale = Math.max(0.32, (def.unitClass === 'carrier' ? def.radiusM * 1.45 : def.radiusM) / 3.8);
    contactShadow.scale.set(shScale, shScale, 1);

    // Scale lights, shadow frustum, fog density & camera far plane to match dock scale
    keyLight.position.set(-22 * stage.stageScale, 34 * stage.stageScale, -24 * stage.stageScale);
    rimLight.position.set(24 * stage.stageScale, 20 * stage.stageScale, 26 * stage.stageScale);
    fillLight.position.set(26 * stage.stageScale, 8 * stage.stageScale, -14 * stage.stageScale);
    if (!isSoftwareGl) {
      const sd = 24 * stage.stageScale;
      keyLight.shadow.camera.near = Math.max(1, 6 * stage.stageScale);
      keyLight.shadow.camera.far = Math.max(96, 96 * stage.stageScale);
      keyLight.shadow.camera.left = -sd;
      keyLight.shadow.camera.right = sd;
      keyLight.shadow.camera.top = sd + 8 * stage.stageScale;
      keyLight.shadow.camera.bottom = -sd + 8 * stage.stageScale;
      keyLight.shadow.camera.updateProjectionMatrix();
    }
    if (deckGlowLight) {
      deckGlowLight.position.set(0, 1.2 * stage.stageScale, 0);
      deckGlowLight.distance = 28 * stage.stageScale;
      deckGlowLight.intensity = 18 * stage.stageScale;
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = stage.fogDensity;
    }
    camera.far = stage.cameraFarM;
    camera.updateProjectionMatrix();

    // Adapt zoom limits strictly inside curved drydock bulkhead wall
    controls.minDistance = stage.minDistanceM;
    controls.maxDistance = stage.maxDistanceM;

    if (resetCamera) {
      turntablePivot.rotation.y = 0;
      applyCameraPreset(activePreset, true);
    }
    opts.onMetaChange?.(meta);
    requestRender();
  };

  // ── Rendering & Software-WebGL Coalesced FenceSync Loop ──────────────────
  let rafId = 0;
  let dirty = true;
  let lastTimeMs = performance.now();
  let animTime = 0;
  let softwareFencePending = false;
  let contextLost = false;

  const requestRender = () => {
    dirty = true;
    if (!isDisposed && !rafId && !softwareFencePending) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const onControlsStart = () => {
    userDragging = true;
    transitionActive = false;
  };
  const onControlsEnd = () => {
    userDragging = false;
  };
  const onControlsChange = () => {
    requestRender();
  };
  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('end', onControlsEnd);
  controls.addEventListener('change', onControlsChange);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    opts.onContextError?.('WebGL context lost — restoring…');
  };
  const onContextRestored = () => {
    contextLost = false;
    opts.onContextError?.(null);
    requestRender();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  const resizeObserver = new ResizeObserver(() => {
    if (isDisposed) return;
    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    requestRender();
  });
  resizeObserver.observe(mount);

  const updateAnimation = (dt: number) => {
    animTime += dt;

    // Gentle showroom turntable rotation (paused while user drags)
    if (autoRotate && !userDragging && !reducedFlashing) {
      turntablePivot.rotation.y += dt * 0.24;
      dirty = true;
    }

    // Damped camera preset glide
    if (transitionActive) {
      const k = 1 - Math.exp(-dt * 6.5);
      camera.position.lerp(desiredCamPos, k);
      controls.target.lerp(desiredTarget, k);
      if (camera.position.distanceToSquared(desiredCamPos) < 0.008) {
        camera.position.copy(desiredCamPos);
        controls.target.copy(desiredTarget);
        transitionActive = false;
      }
      dirty = true;
    }

    // Subtle heroic idle breathing + Zeon mono-eye sweep
    if (activeRig && !reducedFlashing) {
      const breath = Math.sin(animTime * 1.45);
      activeRig.torso.position.y = baseTorsoY + breath * 0.045;
      activeRig.head.rotation.y = Math.sin(animTime * 0.55) * 0.14;
      activeRig.leftShoulder.rotation.z = baseLeftShoulderZ + breath * 0.015;
      activeRig.rightShoulder.rotation.z = baseRightShoulderZ - breath * 0.015;
      if (activeRig.monoEyeTrack) {
        activeRig.monoEyeTrack.rotation.y = Math.sin(animTime * 0.9) * 0.28;
      }
      const pilotScale = 0.42 + Math.sin(animTime * 5.2) * 0.08;
      for (const plume of activeRig.thrusterPlumes) {
        plume.scale.y = pilotScale;
      }
      dirty = true;
    }

    if (dustPoints && !reducedFlashing) {
      dustPoints.rotation.y += dt * 0.03;
      dirty = true;
    }
  };

  const renderFrame = () => {
    if (contextLost) return;
    controls.update();
    renderer.render(scene, camera);
    dirty = false;

    // On software WebGL (SwiftShader), wait for GPU fence before scheduling next draw
    if (isSoftwareGl && typeof renderer.getContext === 'function') {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          softwareFencePending = true;
          const poll = () => {
            if (isDisposed) {
              gl.deleteSync(sync);
              softwareFencePending = false;
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.TIMEOUT_EXPIRED) {
              setTimeout(poll, 16);
              return;
            }
            gl.deleteSync(sync);
            softwareFencePending = false;
            if (dirty && !rafId) {
              rafId = requestAnimationFrame(tick);
            }
          };
          setTimeout(poll, 0);
        }
      }
    }
  };

  const tick = (nowMs: number) => {
    rafId = 0;
    if (isDisposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
    lastTimeMs = nowMs;

    updateAnimation(dt);
    if (dirty || !isSoftwareGl) {
      renderFrame();
    }

    // GPU runs continuous silky showroom animation; SwiftShader stays on-demand unless animating
    if (!isDisposed && !softwareFencePending) {
      const needsMore =
        !isSoftwareGl || dirty || transitionActive || (autoRotate && !userDragging && !reducedFlashing);
      if (needsMore) {
        rafId = requestAnimationFrame(tick);
      }
    }
  };

  // Boot initial suit & frame immediately
  rebuildActiveRig(opts.initialSpec, true);
  renderFrame();
  if (!isSoftwareGl) {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setLoadoutSpec: (spec) => {
      if (isDisposed) return;
      const baseChanged = spec.baseUnitId !== currentSpec.baseUnitId;
      rebuildActiveRig(spec, baseChanged);
    },
    updatePaint: (paint) => {
      if (isDisposed || !activeRig) return;
      currentSpec = { ...currentSpec, paint: { ...paint } };
      applyGunplaPaintPalette(activeRig, paint);
      requestRender();
    },
    setCameraPreset: (preset, immediate = false) => {
      if (isDisposed) return;
      applyCameraPreset(preset, immediate);
    },
    setAutoRotate: (enabled) => {
      autoRotate = enabled;
      if (enabled) requestRender();
    },
    setReducedFlashing: (enabled) => {
      reducedFlashing = enabled;
      ringGlowMat.opacity = enabled ? 0.38 : 0.72;
      if (activeRig) {
        activeRig.materialSet.visorGlass.emissiveIntensity = enabled ? 0.55 : 1.05;
        activeRig.materialSet.sensorGlow.emissiveIntensity = enabled ? 0.7 : 1.65;
        activeRig.materialSet.thrusterPlume.opacity = enabled ? 0.48 : 0.82;
      }
      requestRender();
    },
    getWebglError: () => webglError,
    dispose: () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (activeRig) {
        turntablePivot.remove(activeRig.root);
        activeRig.dispose();
        activeRig = null;
      }
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      deckTex.dispose();
      sharedTextures.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    },
  };
}
