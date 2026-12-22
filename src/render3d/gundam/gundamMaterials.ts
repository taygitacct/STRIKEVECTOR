/**
 * Project G-COMMAND (Mobile Suit Command) — Studio PBR Material Library
 * (`src/render3d/gundam/gundamMaterials.ts`)
 *
 * 100% procedural CanvasTexture maps (zero external PNG fetches / zero 404s):
 * - Panel-line & rivet armor albedo overlay (`SRGBColorSpace`, maxAnisotropy)
 * - Recessed seam bump map (linear `NoColorSpace`)
 * - Subtle wear roughness modulation map (linear `NoColorSpace`)
 * - Brushed titanium / gunmetal inner-frame grain map (linear `NoColorSpace`)
 *
 * Guarantees >= 0.25 roughness separation between painted armor, inner frame,
 * brushed metals, rubberized conduits, and clearcoat optical visors.
 */

import * as THREE from 'three';
import type { GundamFactionPalette } from '../../gundam/gundamTypes';
import { GUNPLA_FINISH_SPEC } from './gundamRigTypes';

/** Software-WebGL probe (GPU renderer string only; never user-agent). */
let cachedIsSoftwareGl: boolean | null = null;
export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === 'undefined') {
    cachedIsSoftwareGl = false;
    return false;
  }
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = false;
    return false;
  }
}

export interface GundamSharedTextures {
  readonly panelColorMap: THREE.CanvasTexture;
  readonly panelBumpMap: THREE.CanvasTexture;
  readonly panelRoughnessMap: THREE.CanvasTexture;
  readonly brushedMetalBumpMap: THREE.CanvasTexture;
  readonly warningStripeMap: THREE.CanvasTexture;
  readonly dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function drawPanelGrid(
  ctx: CanvasRenderingContext2D,
  size: number,
  lineStyle: string,
  rivetStyle: string,
  fillBase: string,
  panelTintA: string,
  panelTintB: string,
  lineWidth: number,
): void {
  ctx.fillStyle = fillBase;
  ctx.fillRect(0, 0, size, size);

  // Subtle Gunpla Real-Grade tonal panel separation (multi-tone armor read)
  ctx.fillStyle = panelTintA;
  ctx.fillRect(size * 0.04, size * 0.04, size * 0.42, size * 0.42);
  ctx.fillRect(size * 0.54, size * 0.54, size * 0.42, size * 0.24);
  ctx.fillStyle = panelTintB;
  ctx.fillRect(size * 0.54, size * 0.04, size * 0.42, size * 0.42);
  ctx.fillRect(size * 0.04, size * 0.54, size * 0.42, size * 0.42);

  // Crisp recessed panel lines
  ctx.strokeStyle = lineStyle;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  // Outer border seams
  ctx.rect(size * 0.02, size * 0.02, size * 0.96, size * 0.96);
  // Cross seam
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  // Chamfered maintenance hatch
  ctx.moveTo(size * 0.14, size * 0.18);
  ctx.lineTo(size * 0.36, size * 0.18);
  ctx.lineTo(size * 0.40, size * 0.22);
  ctx.lineTo(size * 0.40, size * 0.38);
  ctx.lineTo(size * 0.14, size * 0.38);
  ctx.closePath();
  // Lower tech seam
  ctx.moveTo(size * 0.52, size * 0.78);
  ctx.lineTo(size * 0.96, size * 0.78);
  ctx.moveTo(size * 0.66, size * 0.52);
  ctx.lineTo(size * 0.66, size * 0.78);
  ctx.stroke();

  // Micro corner rivets
  ctx.fillStyle = rivetStyle;
  const rivetCoords: ReadonlyArray<readonly [number, number]> = [
    [0.06, 0.06], [0.46, 0.06], [0.06, 0.46], [0.46, 0.46],
    [0.54, 0.06], [0.94, 0.06], [0.54, 0.46], [0.94, 0.46],
    [0.06, 0.54], [0.46, 0.54], [0.06, 0.94], [0.46, 0.94],
    [0.54, 0.54], [0.94, 0.54], [0.54, 0.94], [0.94, 0.94],
  ];
  const r = Math.max(1.5, size * 0.008);
  for (const [rx, ry] of rivetCoords) {
    ctx.beginPath();
    ctx.arc(rx * size, ry * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Generates shared procedural armor/metal/decal textures once per renderer.
 */
export function createGundamSharedTextures(maxAnisotropy = 8): GundamSharedTextures {
  const size = 512;

  // 1. Neutral multiplicative armor panel albedo (preserves any faction color!)
  const [albedoC, aCtx] = makeCanvas(size, size);
  drawPanelGrid(
    aCtx,
    size,
    'rgba(22, 28, 38, 0.52)',
    'rgba(30, 38, 52, 0.58)',
    '#ffffff',
    '#f1f3f7',
    '#e9edf2',
    2.4,
  );
  // Subtle micro stencil dashes in panel corners
  aCtx.fillStyle = 'rgba(25, 35, 50, 0.22)';
  aCtx.fillRect(size * 0.58, size * 0.84, size * 0.08, 4);
  aCtx.fillRect(size * 0.68, size * 0.84, size * 0.03, 4);
  aCtx.fillRect(size * 0.58, size * 0.87, size * 0.16, 3);
  const panelColorMap = finalizeTexture(albedoC, true, maxAnisotropy);

  // 2. Crisp recessed panel-line bump map (linear)
  const [bumpC, bCtx] = makeCanvas(size, size);
  drawPanelGrid(bCtx, size, '#222222', '#444444', '#c8c8c8', '#d2d2d2', '#c2c2c2', 3.4);
  const panelBumpMap = finalizeTexture(bumpC, false, maxAnisotropy);

  // 3. Roughness variation map (brighter = rougher interior, darker = satin beveled edge)
  const [roughC, rCtx] = makeCanvas(size, size);
  drawPanelGrid(rCtx, size, '#707070', '#969696', '#e6e6e6', '#dcdcdc', '#f0f0f0', 4.5);
  const panelRoughnessMap = finalizeTexture(roughC, false, maxAnisotropy);

  // 4. Brushed directional titanium/gunmetal grain map (linear)
  const [metalC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#909090';
  mCtx.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let y = 0; y < 256; y++) {
    const shade = 112 + Math.floor(rand() * 58);
    mCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetalBumpMap = finalizeTexture(metalC, false, maxAnisotropy, 2, 2);

  // 5. Hazard / caution chevron decal strip for shields, hangar decks & vents
  const [warnC, wCtx] = makeCanvas(256, 64);
  wCtx.fillStyle = '#facc15';
  wCtx.fillRect(0, 0, 256, 64);
  wCtx.fillStyle = '#18181b';
  for (let x = -64; x < 320; x += 48) {
    wCtx.beginPath();
    wCtx.moveTo(x, 64);
    wCtx.lineTo(x + 24, 64);
    wCtx.lineTo(x + 48, 0);
    wCtx.lineTo(x + 24, 0);
    wCtx.closePath();
    wCtx.fill();
  }
  const warningStripeMap = finalizeTexture(warnC, true, maxAnisotropy);

  return {
    panelColorMap,
    panelBumpMap,
    panelRoughnessMap,
    brushedMetalBumpMap,
    warningStripeMap,
    dispose: () => {
      panelColorMap.dispose();
      panelBumpMap.dispose();
      panelRoughnessMap.dispose();
      brushedMetalBumpMap.dispose();
      warningStripeMap.dispose();
    },
  };
}

export interface GundamMaterialSet {
  readonly armorPrimary: THREE.MeshStandardMaterial;
  readonly armorSecondary: THREE.MeshStandardMaterial;
  readonly armorAccent: THREE.MeshStandardMaterial;
  readonly armorYellowTrim: THREE.MeshStandardMaterial;
  readonly innerFrame: THREE.MeshStandardMaterial;
  readonly brushedMetal: THREE.MeshStandardMaterial;
  readonly conduitRubber: THREE.MeshStandardMaterial;
  readonly visorGlass: THREE.MeshPhysicalMaterial;
  readonly sensorGlow: THREE.MeshStandardMaterial;
  readonly thrusterNozzle: THREE.MeshStandardMaterial;
  readonly thrusterPlume: THREE.MeshBasicMaterial;
  readonly warningDecal: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export interface GundamMaterialOptions {
  readonly sharedTextures?: GundamSharedTextures;
  readonly isSoftwareGl?: boolean;
  readonly reducedFlashing?: boolean;
  readonly overridePrimaryHex?: string;
  readonly overrideSecondaryHex?: string;
  readonly overrideAccentHex?: string;
  readonly overrideVisorHex?: string;
  readonly overrideYellowTrimHex?: string;
  /** Optional plume tint (e.g. cyan for EFF thermonuclear, pink/amber for Zeon). */
  readonly thrusterColorHex?: string;
}

/**
 * Builds a complete Gunpla PBR material kit for a Mobile Suit, Carrier, or Custom Gunpla build.
 * Reuses `sharedTextures` across units when provided; disposes only its own material instances.
 */
export function createGundamMaterialSet(
  palette: GundamFactionPalette,
  opts: GundamMaterialOptions = {},
): GundamMaterialSet {
  const tex = opts.sharedTextures;
  const spec = GUNPLA_FINISH_SPEC;
  const isSoft = Boolean(opts.isSoftwareGl);
  const reduced = Boolean(opts.reducedFlashing);

  const primaryHex = opts.overridePrimaryHex ?? palette.primary;
  const secondaryHex = opts.overrideSecondaryHex ?? palette.secondary;
  const accentHex = opts.overrideAccentHex ?? palette.accent;
  const visorHex = opts.overrideVisorHex ?? palette.visor;
  const yellowTrimHex = opts.overrideYellowTrimHex ?? '#f5c236';
  const plumeHex = opts.thrusterColorHex ?? '#60d5ff';

  const armorPrimary = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryHex),
    roughness: spec.armorPrimaryRoughness,
    metalness: spec.armorPrimaryMetalness,
    map: tex?.panelColorMap ?? null,
    bumpMap: tex?.panelBumpMap ?? null,
    bumpScale: 0.04,
    roughnessMap: tex?.panelRoughnessMap ?? null,
    envMapIntensity: 0.9,
  });

  const armorSecondary = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondaryHex),
    roughness: spec.armorSecondaryRoughness,
    metalness: spec.armorSecondaryMetalness,
    map: tex?.panelColorMap ?? null,
    bumpMap: tex?.panelBumpMap ?? null,
    bumpScale: 0.035,
    roughnessMap: tex?.panelRoughnessMap ?? null,
    envMapIntensity: 0.95,
  });

  const armorAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: spec.armorSecondaryRoughness,
    metalness: spec.armorSecondaryMetalness,
    map: tex?.panelColorMap ?? null,
    bumpMap: tex?.panelBumpMap ?? null,
    bumpScale: 0.03,
    envMapIntensity: 1.0,
  });

  const armorYellowTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color(yellowTrimHex),
    roughness: 0.44,
    metalness: 0.24,
    bumpMap: tex?.panelBumpMap ?? null,
    bumpScale: 0.02,
    envMapIntensity: 1.05,
  });

  const innerFrame = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c333f'),
    roughness: spec.innerFrameRoughness,
    metalness: spec.innerFrameMetalness,
    bumpMap: tex?.brushedMetalBumpMap ?? null,
    bumpScale: 0.025,
    envMapIntensity: 1.15,
  });

  const brushedMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#aeb7c4'),
    roughness: spec.brushedMetalRoughness,
    metalness: spec.brushedMetalMetalness,
    bumpMap: tex?.brushedMetalBumpMap ?? null,
    bumpScale: 0.03,
    envMapIntensity: 1.35,
  });

  const conduitRubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1e242c'),
    roughness: spec.conduitRubberRoughness,
    metalness: spec.conduitRubberMetalness,
    envMapIntensity: 0.45,
  });

  const visorColor = new THREE.Color(visorHex);
  const visorGlass = new THREE.MeshPhysicalMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: reduced ? 0.55 : 1.05,
    roughness: spec.visorGlassRoughness,
    metalness: spec.visorGlassMetalness,
    clearcoat: isSoft ? 0.4 : spec.visorClearcoat,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.3,
  });

  const sensorGlow = new THREE.MeshStandardMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: reduced ? 0.7 : 1.65,
    roughness: 0.14,
    metalness: 0.0,
    toneMapped: false,
  });

  const thrusterNozzle = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b424d'),
    roughness: 0.26,
    metalness: 0.90,
    emissive: new THREE.Color(plumeHex),
    emissiveIntensity: reduced ? 0.18 : 0.38,
    bumpMap: tex?.brushedMetalBumpMap ?? null,
    bumpScale: 0.02,
  });

  const thrusterPlume = new THREE.MeshBasicMaterial({
    color: new THREE.Color(plumeHex),
    transparent: true,
    opacity: reduced ? 0.48 : 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const warningDecal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: tex?.warningStripeMap ?? null,
    roughness: 0.62,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const all: THREE.Material[] = [
    armorPrimary,
    armorSecondary,
    armorAccent,
    armorYellowTrim,
    innerFrame,
    brushedMetal,
    conduitRubber,
    visorGlass,
    sensorGlow,
    thrusterNozzle,
    thrusterPlume,
    warningDecal,
  ];

  return {
    armorPrimary,
    armorSecondary,
    armorAccent,
    armorYellowTrim,
    innerFrame,
    brushedMetal,
    conduitRubber,
    visorGlass,
    sensorGlow,
    thrusterNozzle,
    thrusterPlume,
    warningDecal,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
