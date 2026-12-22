/**
 * Project G-COMMAND (Mobile Suit Command) — M1.5c Era-Themed 3D Cockpit Interiors
 * (`src/render3d/gundam/gundamCockpits.ts`)
 *
 * Dedicated near-space 3D interiors rendered exclusively in the zero-clip
 * `clearDepth()` cockpit camera pass (`near = 0.01m, far = 12m`, camera at `(0,0,0)`
 * looking toward `-Z`).
 *
 * Craftsmanship Tiers (per confirmed plan):
 * - **Deep UC 1979 (Ship-Ready)**:
 *   - `eff_multi_monitor` — EFF Core Block / GM armored triple-bezel pillars,
 *     cyan-emerald monitor trim, low throttle/stick pods, overhead grab rail.
 *   - `zeon_multi_monitor` — Zeon Zaku / Gouf curved olive-gunmetal slit canopy,
 *     riveted cowling, warm amber-crimson CRT frames, periscope hood overhang.
 *   - `white_base_bridge` — SCV-70 White Base sweeping command bridge mullions,
 *     recessed helm/comms fascia overlooking twin catapult launch decks.
 *   - `musai_bridge` — Aggressive angled Musai prow viewport struts, flanking
 *     tactical stations, crimson-amber brass-trimmed helm desk.
 * - **Clean Upgradeable Bases (Future Timelines M5+)**:
 *   - `panoramic_linear` — Minimal geodesic frame arcs for Late UC 360° seats.
 *   - `neural_overlay` — Sleek translucent visor arch & violet-teal frame ribs.
 *
 * Sightline & Visual Guardrails:
 * - Zero baked-in text inside 3D textures (crisp word-free tactical bezels only).
 * - Central forward cone stays generously clear (`>= 65%` unobstructed viewport).
 * - `reducedFlashing` freezes all emissive breathing and dynamic lever jitter.
 */

import * as THREE from 'three';
import type {
  GundamCamp,
  GundamCockpitEra,
  GundamUnitClass,
} from '../../gundam/gundamTypes.ts';

export type GundamCockpitThemeKey =
  | 'eff_multi_monitor'
  | 'zeon_multi_monitor'
  | 'white_base_bridge'
  | 'musai_bridge'
  | 'panoramic_linear'
  | 'neural_overlay';

export interface CockpitInteriorPalette {
  readonly hullHex: string;
  readonly trimHex: string;
  readonly darkHex: string;
  readonly glowHex: string;
  readonly accentHex: string;
  readonly keyLightHex: string;
  readonly hemiSkyHex: string;
  readonly hemiGroundHex: string;
}

export interface CockpitInteriorUpdateInput {
  readonly stickPitchRad: number;
  readonly stickRollRad: number;
  readonly throttle01: number;
  readonly isStaggered?: boolean;
  readonly reducedFlashing?: boolean;
}

export interface GundamCockpitInteriorHandle {
  readonly themeKey: GundamCockpitThemeKey;
  readonly root: THREE.Group;
  readonly isDeepUc1979: boolean;
  readonly meshCount: number;
  readonly update: (dt: number, elapsedSec: number, input: CockpitInteriorUpdateInput) => void;
  readonly dispose: () => void;
}

export const COCKPIT_PALETTES: Readonly<Record<GundamCockpitThemeKey, CockpitInteriorPalette>> = {
  eff_multi_monitor: {
    hullHex: '#333d4b',
    trimHex: '#505e70',
    darkHex: '#151a22',
    glowHex: '#38bdf8',
    accentHex: '#5eead4',
    keyLightHex: '#c8e4ff',
    hemiSkyHex: '#7fb5d9',
    hemiGroundHex: '#1a2029',
  },
  zeon_multi_monitor: {
    hullHex: '#2f382e',
    trimHex: '#4b5547',
    darkHex: '#141914',
    glowHex: '#f59e0b',
    accentHex: '#fb7185',
    keyLightHex: '#ffdfb0',
    hemiSkyHex: '#94866b',
    hemiGroundHex: '#171c16',
  },
  white_base_bridge: {
    hullHex: '#3f4a59',
    trimHex: '#738396',
    darkHex: '#171e28',
    glowHex: '#38bdf8',
    accentHex: '#5eead4',
    keyLightHex: '#d9eeff',
    hemiSkyHex: '#8eb8db',
    hemiGroundHex: '#202936',
  },
  musai_bridge: {
    hullHex: '#2b352c',
    trimHex: '#525b4e',
    darkHex: '#111612',
    glowHex: '#fb7185',
    accentHex: '#f59e0b',
    keyLightHex: '#ffd1a3',
    hemiSkyHex: '#8f7268',
    hemiGroundHex: '#131914',
  },
  panoramic_linear: {
    hullHex: '#1e283b',
    trimHex: '#354969',
    darkHex: '#0c111a',
    glowHex: '#5ce1ff',
    accentHex: '#a5f3fc',
    keyLightHex: '#b9e3ff',
    hemiSkyHex: '#5680ad',
    hemiGroundHex: '#111826',
  },
  neural_overlay: {
    hullHex: '#1f1c2e',
    trimHex: '#3d3457',
    darkHex: '#0d0b14',
    glowHex: '#a78bfa',
    accentHex: '#2dd4bf',
    keyLightHex: '#ddd6fe',
    hemiSkyHex: '#6c5fa3',
    hemiGroundHex: '#120f1c',
  },
};

/** Pure resolver mapping any unit's era, faction, ID, and class to its cockpit interior theme. */
export function resolveCockpitThemeKey(
  cockpitEra: GundamCockpitEra,
  camp: GundamCamp,
  unitId = '',
  unitClass?: GundamUnitClass,
): GundamCockpitThemeKey {
  const id = unitId.toLowerCase();
  if (cockpitEra === 'bridge_console' || unitClass === 'carrier') {
    if (id.includes('musai') || camp === 'camp_b') {
      return 'musai_bridge';
    }
    return 'white_base_bridge';
  }
  if (cockpitEra === 'panoramic_linear') {
    return 'panoramic_linear';
  }
  if (cockpitEra === 'neural_overlay') {
    return 'neural_overlay';
  }
  return camp === 'camp_b' ? 'zeon_multi_monitor' : 'eff_multi_monitor';
}

/** Generate crisp word-free procedural instrument/panel CanvasTexture (null in Node). */
function createConsoleTexture(
  palette: CockpitInteriorPalette,
  anisotropy: number,
  isZeon: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = palette.darkHex;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle recessed bezel panels
  ctx.strokeStyle = palette.trimHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 10, 152, 108);
  ctx.strokeRect(172, 10, 168, 108);
  ctx.strokeRect(352, 10, 152, 108);

  // Word-free micro indicator bars & horizon ticks
  ctx.fillStyle = palette.glowHex;
  for (let i = 0; i < 6; i++) {
    const h = 14 + ((i * 19 + (isZeon ? 11 : 3)) % 46);
    ctx.fillRect(24 + i * 20, 96 - h, 10, h);
  }

  // Center radar/horizon waveform box
  ctx.strokeStyle = palette.accentHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 64, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(206, 64);
  ctx.lineTo(306, 64);
  ctx.moveTo(256, 20);
  ctx.lineTo(256, 108);
  ctx.stroke();

  // Right status pips (flat military gauge aesthetic)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 3 === 0 ? palette.accentHex : palette.glowHex;
      ctx.fillRect(368 + c * 30, 28 + r * 26, 20, 12);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Generate subtle metallic panel bump map (linear `NoColorSpace`, null in Node). */
function createBezelBumpTexture(anisotropy: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 240);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  // Corner rivet indents
  ctx.fillStyle = '#c8c8c8';
  for (const x of [20, 236]) {
    for (const y of [20, 236]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Build any era-themed 3D cockpit interior positioned around local camera origin `(0, 0, 0)`. */
export function buildGundamCockpitInterior(
  themeKey: GundamCockpitThemeKey,
  opts: { renderer?: THREE.WebGLRenderer } = {},
): GundamCockpitInteriorHandle {
  const pal = COCKPIT_PALETTES[themeKey];
  const anisotropy = opts.renderer ? opts.renderer.capabilities.getMaxAnisotropy() : 1;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const bumpTex = createBezelBumpTexture(anisotropy);
  if (bumpTex) ownedTexs.push(bumpTex);
  const consoleTex = createConsoleTexture(
    pal,
    anisotropy,
    themeKey === 'zeon_multi_monitor' || themeKey === 'musai_bridge',
  );
  if (consoleTex) ownedTexs.push(consoleTex);

  // Enforces >= 0.25 roughness separation between painted hull, brushed trim, and glass glow
  const hullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.hullHex,
      roughness: 0.62,
      metalness: 0.26,
      ...(bumpTex ? { bumpMap: bumpTex, bumpScale: 0.014 } : {}),
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.trimHex,
      roughness: 0.30,
      metalness: 0.80,
    }),
  );
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.darkHex,
      roughness: 0.86,
      metalness: 0.14,
    }),
  );
  const glowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.glowHex,
      emissive: pal.glowHex,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.2,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.accentHex,
      emissive: pal.accentHex,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.25,
    }),
  );
  const screenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: consoleTex ? '#ffffff' : pal.darkHex,
      ...(consoleTex ? { map: consoleTex, emissiveMap: consoleTex } : {}),
      emissive: pal.glowHex,
      emissiveIntensity: consoleTex ? 0.55 : 0.25,
      roughness: 0.14,
      metalness: 0.18,
    }),
  );

  const root = new THREE.Group();
  root.name = `cockpit_${themeKey}`;

  let meshCount = 0;
  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rx = 0,
    ry = 0,
    rz = 0,
    parent: THREE.Object3D = root,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    meshCount++;
    return mesh;
  };
  const addCyl = (
    rt: number,
    rb: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rx = 0,
    ry = 0,
    rz = 0,
    segs = 10,
    parent: THREE.Object3D = root,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rt, rb, h, segs)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    meshCount++;
    return mesh;
  };

  // Interactive control handles driven gently by player stick/throttle inputs
  const stickPivotL = new THREE.Group();
  const stickPivotR = new THREE.Group();
  let hasSticks = false;

  const isDeepUc1979 =
    themeKey === 'eff_multi_monitor' ||
    themeKey === 'zeon_multi_monitor' ||
    themeKey === 'white_base_bridge' ||
    themeKey === 'musai_bridge';

  if (themeKey === 'eff_multi_monitor') {
    // ── EFF Classic Multi-Monitor (RX-78-2 Core Block / GM) ────────────────
    // Outer chamfered armored pillars placed wide so central combat cone stays open!
    addBox(0.11, 1.48, 0.14, -1.18, 0.08, -1.18, hullMat, 0, 0.34, -0.14);
    addBox(0.11, 1.48, 0.14, 1.18, 0.08, -1.18, hullMat, 0, -0.34, 0.14);
    // Secondary rear frame struts
    addBox(0.08, 1.45, 0.12, -1.52, 0.05, -0.82, darkMat, 0, 0.58, -0.1);
    addBox(0.08, 1.45, 0.12, 1.52, 0.05, -0.82, darkMat, 0, -0.58, 0.1);
    // Side bevel armor plates & hydraulic pistons
    addBox(0.04, 1.1, 0.05, -1.08, 0.06, -1.14, trimMat, 0, 0.34, -0.14);
    addBox(0.04, 1.1, 0.05, 1.08, 0.06, -1.14, trimMat, 0, -0.34, 0.14);
    addCyl(0.022, 0.026, 0.56, -1.04, -0.32, -1.08, trimMat, 0.42, 0, -0.18);
    addCyl(0.022, 0.026, 0.56, 1.04, -0.32, -1.08, trimMat, 0.42, 0, 0.18);
    // Crisp glowing pillar bezel strips
    addBox(0.016, 0.72, 0.016, -1.06, 0.08, -1.11, glowMat, 0, 0.34, -0.14);
    addBox(0.016, 0.72, 0.016, 1.06, 0.08, -1.11, glowMat, 0, -0.34, 0.14);
    // Upper canopy brow & grab handle bar
    addBox(2.48, 0.13, 0.24, 0, 0.74, -1.16, hullMat, 0.18, 0, 0);
    addBox(1.9, 0.04, 0.05, 0, 0.66, -1.08, trimMat);
    addCyl(0.016, 0.016, 0.62, 0, 0.61, -0.98, trimMat, 0, 0, Math.PI * 0.5);
    addBox(0.06, 0.024, 0.02, -0.62, 0.665, -1.06, accentMat);
    addBox(0.06, 0.024, 0.02, 0.62, 0.665, -1.06, accentMat);
    // Low Core Block dashboard cowling + word-free monitor strip
    addBox(2.38, 0.18, 0.44, 0, -0.62, -1.08, hullMat, -0.26, 0, 0);
    addBox(1.36, 0.16, 0.03, 0, -0.55, -0.96, screenMat, -0.38, 0, 0);
    addBox(0.54, 0.02, 0.025, 0, -0.48, -0.97, glowMat);
    // Side sub-console wings
    addBox(0.62, 0.12, 0.52, -0.92, -0.56, -0.82, darkMat, -0.14, 0.36, 0);
    addBox(0.62, 0.12, 0.52, 0.92, -0.56, -0.82, darkMat, -0.14, -0.36, 0);
    // Twin articulated control sticks (left throttle / right stick)
    hasSticks = true;
    stickPivotL.position.set(-0.62, -0.54, -0.78);
    stickPivotR.position.set(0.62, -0.54, -0.78);
    root.add(stickPivotL, stickPivotR);
    addCyl(0.024, 0.034, 0.16, 0, 0.08, 0, trimMat, 0.12, 0, 0, 10, stickPivotL);
    addBox(0.075, 0.04, 0.055, 0, 0.16, 0.01, darkMat, 0, 0, 0, stickPivotL);
    addCyl(0.02, 0.03, 0.18, 0, 0.09, 0, darkMat, 0.14, 0, 0, 10, stickPivotR);
    addBox(0.04, 0.04, 0.035, 0, 0.18, 0.015, accentMat, 0, 0, 0, stickPivotR);
  } else if (themeKey === 'zeon_multi_monitor') {
    // ── Zeon Curved Slit Canopy (Zaku I / II / Char's Zaku / Gouf) ─────────
    // Curved heavy olive-gunmetal arc ribs framing an iconic mono-eye slit view
    addBox(0.14, 1.52, 0.18, -1.24, 0.08, -1.12, hullMat, 0, 0.42, -0.2);
    addBox(0.14, 1.52, 0.18, 1.24, 0.08, -1.12, hullMat, 0, -0.42, 0.2);
    addBox(0.12, 1.48, 0.16, -1.58, 0.04, -0.72, darkMat, 0, 0.72, -0.14);
    addBox(0.12, 1.48, 0.16, 1.58, 0.04, -0.72, darkMat, 0, -0.72, 0.14);
    // Riveted structural gussets & upper periscope brow
    addBox(0.09, 0.28, 0.1, -1.04, 0.56, -1.08, trimMat, 0, 0.35, -0.72);
    addBox(0.09, 0.28, 0.1, 1.04, 0.56, -1.08, trimMat, 0, -0.35, 0.72);
    addBox(2.58, 0.16, 0.28, 0, 0.72, -1.14, hullMat, 0.22, 0, 0);
    addBox(0.56, 0.08, 0.16, 0, 0.62, -1.08, darkMat, 0.14, 0, 0);
    // Warm amber-crimson CRT accent strips
    addBox(0.02, 0.68, 0.02, -1.10, 0.06, -1.04, glowMat, 0, 0.42, -0.2);
    addBox(0.02, 0.68, 0.02, 1.10, 0.06, -1.04, glowMat, 0, -0.42, 0.2);
    addBox(0.16, 0.026, 0.02, -0.16, 0.62, -0.99, accentMat);
    addBox(0.16, 0.026, 0.02, 0.16, 0.62, -0.99, accentMat);
    // Curved lower iron cowling & recessed CRT monitor deck
    addBox(2.52, 0.22, 0.46, 0, -0.62, -1.08, hullMat, -0.28, 0, 0);
    addBox(1.42, 0.17, 0.03, 0, -0.54, -0.94, screenMat, -0.42, 0, 0);
    addBox(0.46, 0.022, 0.025, 0, -0.47, -0.95, accentMat);
    // Angled side armor pods
    addBox(0.56, 0.16, 0.56, -0.94, -0.54, -0.78, trimMat, -0.1, 0.42, 0);
    addBox(0.56, 0.16, 0.56, 0.94, -0.54, -0.78, trimMat, -0.1, -0.42, 0);
    // Classic twin Zeon overhead-pull steering grips
    hasSticks = true;
    stickPivotL.position.set(-0.56, -0.53, -0.76);
    stickPivotR.position.set(0.56, -0.53, -0.76);
    root.add(stickPivotL, stickPivotR);
    addCyl(0.022, 0.032, 0.18, 0, 0.09, 0, trimMat, 0.16, 0, 0.08, 10, stickPivotL);
    addBox(0.08, 0.042, 0.05, 0, 0.18, 0.01, darkMat, 0, 0, 0, stickPivotL);
    addCyl(0.022, 0.032, 0.18, 0, 0.09, 0, trimMat, 0.16, 0, -0.08, 10, stickPivotR);
    addBox(0.08, 0.042, 0.05, 0, 0.18, 0.01, accentMat, 0, 0, 0, stickPivotR);
    // Subtle outer cylindrical frame rings reinforcing Zeon pressure hull
    const lowerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.032, 8, 24, Math.PI)), darkMat);
    lowerRing.position.set(0, -0.35, -0.95);
    lowerRing.rotation.x = Math.PI * 0.48;
    lowerRing.rotation.z = Math.PI;
    root.add(lowerRing);
    meshCount++;
  } else if (themeKey === 'white_base_bridge') {
    // ── SCV-70 White Base Command Bridge Deck ──────────────────────────────
    // Wide panoramic sloping window mullions echoing the Trojan Horse bridge tower
    addBox(0.11, 1.54, 0.16, -1.48, 0.08, -1.32, hullMat, 0, 0.24, -0.18);
    addBox(0.11, 1.54, 0.16, 1.48, 0.08, -1.32, hullMat, 0, -0.24, 0.18);
    addBox(0.075, 1.5, 0.12, -1.86, 0.05, -0.98, trimMat, 0, 0.48, -0.1);
    addBox(0.075, 1.5, 0.12, 1.86, 0.05, -0.98, trimMat, 0, -0.48, 0.1);
    // Sweeping wide command lintel & recessed overhead light bar
    addBox(3.4, 0.14, 0.34, 0, 0.80, -1.32, hullMat, 0.14, 0, 0);
    addBox(2.3, 0.025, 0.04, 0, 0.72, -1.24, glowMat);
    addBox(0.18, 0.028, 0.02, -1.18, 0.73, -1.18, accentMat);
    addBox(0.18, 0.028, 0.02, 1.18, 0.73, -1.18, accentMat);
    // Wide recessed lower helm & catapult monitoring fascia
    addBox(3.2, 0.24, 0.56, 0, -0.68, -1.26, hullMat, -0.2, 0, 0);
    addBox(1.86, 0.18, 0.03, 0, -0.58, -1.12, screenMat, -0.44, 0, 0);
    addBox(2.8, 0.025, 0.03, 0, -0.56, -1.24, trimMat);
    // Flanking bridge operator consoles (left Comms / right Helm)
    addBox(0.76, 0.16, 0.46, -1.28, -0.58, -1.04, darkMat, -0.16, 0.38, 0);
    addBox(0.76, 0.16, 0.46, 1.28, -0.58, -1.04, darkMat, -0.16, -0.38, 0);
    addBox(0.42, 0.03, 0.02, -1.22, -0.49, -0.98, accentMat, 0, 0.38, 0);
    addBox(0.42, 0.03, 0.02, 1.22, -0.49, -0.98, glowMat, 0, -0.38, 0);
    // Forward deck handrail framing catapult vista
    addCyl(0.014, 0.014, 2.2, 0, -0.50, -1.22, trimMat, 0, 0, Math.PI * 0.5);
    addCyl(0.012, 0.012, 0.14, -0.82, -0.56, -1.22, trimMat);
    addCyl(0.012, 0.012, 0.14, 0.82, -0.56, -1.22, trimMat);
  } else if (themeKey === 'musai_bridge') {
    // ── Principality Musai Cruiser Command Bridge ──────────────────────────
    // Sharp warship prow mullions angled inward like a predatory visor
    addBox(0.14, 1.48, 0.18, -1.42, 0.08, -1.28, hullMat, 0, 0.32, -0.24);
    addBox(0.14, 1.48, 0.18, 1.42, 0.08, -1.28, hullMat, 0, -0.32, 0.24);
    addBox(0.11, 1.44, 0.16, -1.82, 0.05, -0.94, darkMat, 0, 0.56, -0.18);
    addBox(0.11, 1.44, 0.16, 1.82, 0.05, -0.94, darkMat, 0, -0.56, 0.18);
    // Lower prow brow overhang (higher drama, center sightline still wide open)
    addBox(3.3, 0.18, 0.36, 0, 0.76, -1.26, hullMat, 0.24, 0, 0);
    addBox(0.82, 0.08, 0.18, 0, 0.66, -1.18, darkMat, 0.2, 0, 0);
    addBox(1.8, 0.024, 0.035, 0, 0.67, -1.12, glowMat);
    // Flanking tall tactical station bulkheads
    addBox(0.28, 0.54, 0.42, -1.56, -0.36, -0.92, darkMat, 0, 0.46, 0);
    addBox(0.28, 0.54, 0.42, 1.56, -0.36, -0.92, darkMat, 0, -0.46, 0);
    // Curved crimson-amber helm desk & central firing-line bar
    addBox(3.0, 0.24, 0.54, 0, -0.66, -1.24, hullMat, -0.22, 0, 0);
    addBox(1.68, 0.17, 0.03, 0, -0.56, -1.08, screenMat, -0.42, 0, 0);
    addBox(0.96, 0.024, 0.024, 0, -0.49, -1.12, accentMat);
    addBox(0.46, 0.028, 0.02, -1.18, -0.48, -1.02, glowMat, 0, 0.36, 0);
    addBox(0.46, 0.028, 0.02, 1.18, -0.48, -1.02, glowMat, 0, -0.36, 0);
    addBox(0.025, 0.68, 0.025, -1.26, 0.08, -1.16, accentMat, 0, 0.32, -0.24);
    addBox(0.025, 0.68, 0.025, 1.26, 0.08, -1.16, accentMat, 0, -0.32, 0.24);
    addCyl(0.015, 0.015, 2.0, 0, -0.49, -1.18, trimMat, 0, 0, Math.PI * 0.5);
    // Deck handrail stanchions & upper brow caution pips (far outer periphery)
    addCyl(0.012, 0.012, 0.14, -0.78, -0.56, -1.18, trimMat);
    addCyl(0.012, 0.012, 0.14, 0.78, -0.56, -1.18, trimMat);
    addBox(0.16, 0.026, 0.02, -1.12, 0.69, -1.12, accentMat);
    addBox(0.16, 0.026, 0.02, 1.12, 0.69, -1.12, accentMat);
  } else if (themeKey === 'panoramic_linear') {
    // ── Clean Base: 360° Panoramic Linear Seat (Late UC) ───────────────────
    const outerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.56, 0.016, 8, 48)), trimMat);
    outerRing.position.set(0, 0, -1.18);
    root.add(outerRing);
    meshCount++;
    const glowArcTop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.52, 0.008, 6, 36, Math.PI * 0.6)), glowMat);
    glowArcTop.position.set(0, 0, -1.17);
    glowArcTop.rotation.z = Math.PI * 0.2;
    root.add(glowArcTop);
    meshCount++;
    addBox(0.03, 0.42, 0.03, -1.32, 0, -1.16, trimMat, 0, 0.4, 0);
    addBox(0.03, 0.42, 0.03, 1.32, 0, -1.16, trimMat, 0, -0.4, 0);
    addBox(1.56, 0.07, 0.24, 0, -0.66, -1.06, darkMat, -0.22, 0, 0);
    addBox(0.92, 0.08, 0.02, 0, -0.60, -0.98, screenMat, -0.38, 0, 0);
    addBox(0.32, 0.014, 0.014, -0.58, 0.68, -1.14, accentMat);
    addBox(0.32, 0.014, 0.014, 0.58, 0.68, -1.14, accentMat);
    addCyl(0.016, 0.022, 0.14, -0.54, -0.60, -0.78, trimMat);
    addCyl(0.016, 0.022, 0.14, 0.54, -0.60, -0.78, trimMat);
  } else {
    // ── Clean Base: Neural Link Visor Overlay (AD / PD / AS) ───────────────
    const visorArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.48, 0.014, 8, 40, Math.PI * 0.85)), accentMat);
    visorArch.position.set(0, 0.06, -1.16);
    visorArch.rotation.z = Math.PI * 0.075;
    root.add(visorArch);
    meshCount++;
    addBox(0.036, 0.96, 0.04, -1.28, 0.04, -1.12, hullMat, 0, 0.36, -0.14);
    addBox(0.036, 0.96, 0.04, 1.28, 0.04, -1.12, hullMat, 0, -0.36, 0.14);
    addBox(0.012, 0.54, 0.012, -1.22, 0.04, -1.08, glowMat, 0, 0.36, -0.14);
    addBox(0.012, 0.54, 0.012, 1.22, 0.04, -1.08, glowMat, 0, -0.36, 0.14);
    addBox(1.44, 0.08, 0.22, 0, -0.66, -1.04, darkMat, -0.25, 0, 0);
    addBox(0.84, 0.08, 0.02, 0, -0.60, -0.96, screenMat, -0.4, 0, 0);
    addBox(0.24, 0.012, 0.012, 0, 0.68, -1.10, glowMat);
    addBox(0.18, 0.012, 0.012, -0.78, -0.56, -1.02, accentMat, 0, 0.3, 0);
    addBox(0.18, 0.012, 0.012, 0.78, -0.56, -1.02, accentMat, 0, -0.3, 0);
  }

  const update = (_dt: number, elapsedSec: number, input: CockpitInteriorUpdateInput): void => {
    const calm = Boolean(input.reducedFlashing);
    // Subtle diegetic instrument glow breathing (static under Reduced Flashing!)
    const pulse = calm ? 0.85 : 0.78 + Math.sin(elapsedSec * 2.2) * 0.12;
    glowMat.emissiveIntensity = pulse;
    accentMat.emissiveIntensity = calm ? 0.8 : 0.75 + Math.cos(elapsedSec * 1.9) * 0.1;

    if (hasSticks) {
      stickPivotL.rotation.x = -input.throttle01 * 0.24;
      stickPivotR.rotation.x = input.stickPitchRad;
      stickPivotR.rotation.z = input.stickRollRad;
    }

    if (calm) {
      root.rotation.set(0, 0, 0);
    } else if (input.isStaggered) {
      root.rotation.set(
        Math.sin(elapsedSec * 22) * 0.012,
        0,
        Math.cos(elapsedSec * 18) * 0.014,
      );
    } else {
      root.rotation.set(0, 0, 0);
    }
  };

  const dispose = (): void => {
    for (const g of ownedGeos) g.dispose();
    for (const m of ownedMats) m.dispose();
    for (const t of ownedTexs) t.dispose();
  };

  return {
    themeKey,
    root,
    isDeepUc1979,
    meshCount,
    update,
    dispose,
  };
}

/** Lazy zero-GC cache pool of cockpit interiors keyed by `GundamCockpitThemeKey`. */
export interface GundamCockpitInteriorPool {
  readonly getOrCreate: (themeKey: GundamCockpitThemeKey) => GundamCockpitInteriorHandle;
  readonly dispose: () => void;
}

export function createCockpitInteriorPool(
  opts: { renderer?: THREE.WebGLRenderer } = {},
): GundamCockpitInteriorPool {
  const cache = new Map<GundamCockpitThemeKey, GundamCockpitInteriorHandle>();
  return {
    getOrCreate(themeKey) {
      const existing = cache.get(themeKey);
      if (existing) return existing;
      const built = buildGundamCockpitInterior(themeKey, opts);
      cache.set(themeKey, built);
      return built;
    },
    dispose() {
      for (const handle of cache.values()) handle.dispose();
      cache.clear();
    },
  };
}
