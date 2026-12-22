/**
 * Project G-COMMAND (Mobile Suit Command) — EFF Flagship Articulated Rigs
 * (`src/render3d/gundam/gundamEffRigs.ts`)
 *
 * Sculpted Gunpla-proportioned multi-socket procedural rigs for Chapter 1 (UC 1979):
 * - **RX-78-2 Gundam** (iconic V-fin, twin eyes, Core Block vents, twin saber hilts,
 *   BOWA Beam Rifle + scope, Hyper Bazooka alt, cross-emblem EFF Shield)
 * - **RGM-79 GM** (wrap-around emerald optical visor, mint-white/red grunt armor,
 *   single left saber hilt, BR-M-79C-1 Beam Spray Gun, EFF Shield)
 *
 * Forward axis `-Z`, right hand `+X`, grounded feet flush at `y = 0`.
 */

import * as THREE from 'three';
import type { GundamSocketSlot, GundamUnitDef } from '../../gundam/gundamTypes.ts';
import {
  createGundamMaterialSet,
  type GundamMaterialSet,
  type GundamSharedTextures,
} from './gundamMaterials.ts';
import {
  addJointDrum,
  addPart,
  createBeveledPlateGeometry,
  createPlumeConeGeometry,
  createSocketGroup,
  createVernierBellGeometry,
  disposeArticulatedRig,
  type GundamArticulatedRig,
} from './gundamRigBuilderShared.ts';
import { computeUnitRigMetrics } from './gundamRigTypes.ts';

export interface EffRigBuildOptions {
  readonly sharedTextures?: GundamSharedTextures;
  readonly isSoftwareGl?: boolean;
  readonly reducedFlashing?: boolean;
  readonly primaryWeaponKind?: 'beam_rifle' | 'hyper_bazooka' | 'beam_spray';
  readonly includeShield?: boolean;
  readonly overridePrimaryHex?: string;
  readonly overrideSecondaryHex?: string;
  readonly overrideAccentHex?: string;
  readonly overrideVisorHex?: string;
}

/** Builds the classic chamfered EFF cross-emblem shield (faces `-Z` when raised forward, outward `+X/-X` on forearm). */
function buildEffShield(
  mats: GundamMaterialSet,
  h: number,
  extraMats: THREE.Material[],
  variant: 'rx78' | 'gm',
): THREE.Group {
  const shield = new THREE.Group();
  shield.name = `eff_shield_${variant}`;
  const shH = h * 0.44;
  const shW = h * 0.19;
  const shD = h * 0.022;

  // Chamfered outer white rim plate
  const rimPts: ReadonlyArray<readonly [number, number]> = [
    [-shW * 0.5, shH * 0.40],
    [-shW * 0.36, shH * 0.50],
    [shW * 0.36, shH * 0.50],
    [shW * 0.5, shH * 0.40],
    [shW * 0.46, -shH * 0.36],
    [0, -shH * 0.50],
    [-shW * 0.46, -shH * 0.36],
  ];
  const rimGeo = createBeveledPlateGeometry(rimPts, shD, shD * 0.28, shD * 0.28, 2);
  addPart(shield, rimGeo, mats.armorPrimary, 0, 0, 0);

  // Recessed red armor face
  const facePts: ReadonlyArray<readonly [number, number]> = [
    [-shW * 0.38, shH * 0.34],
    [-shW * 0.27, shH * 0.41],
    [shW * 0.27, shH * 0.41],
    [shW * 0.38, shH * 0.34],
    [shW * 0.34, -shH * 0.30],
    [0, -shH * 0.41],
    [-shW * 0.34, -shH * 0.30],
  ];
  const faceGeo = createBeveledPlateGeometry(facePts, shD * 0.72, shD * 0.16, shD * 0.16, 1);
  const faceMat = variant === 'rx78' ? mats.armorAccent : mats.armorSecondary;
  addPart(shield, faceGeo, faceMat, 0, 0, -shD * 0.48);

  // Horizontal armored vision shutter
  addPart(
    shield,
    new THREE.BoxGeometry(shW * 0.56, shH * 0.045, shD * 0.55),
    mats.innerFrame,
    0,
    shH * 0.23,
    -shD * 0.78,
  );

  // Iconic raised yellow Federation cross
  const crossMat = variant === 'rx78' ? mats.armorYellowTrim : mats.armorYellowTrim;
  addPart(
    shield,
    new THREE.BoxGeometry(shW * 0.14, shH * 0.34, shD * 0.5),
    crossMat,
    0,
    -shH * 0.08,
    -shD * 0.88,
  );
  addPart(
    shield,
    new THREE.BoxGeometry(shW * 0.46, shH * 0.085, shD * 0.5),
    crossMat,
    0,
    -shH * 0.03,
    -shD * 0.88,
  );

  // Inner forearm latch bracket
  addPart(
    shield,
    new THREE.BoxGeometry(shW * 0.28, shH * 0.16, shD * 1.4),
    mats.innerFrame,
    0,
    shH * 0.04,
    shD * 0.85,
  );

  // Subtle corner caution strip
  addPart(
    shield,
    new THREE.PlaneGeometry(shW * 0.34, shH * 0.032),
    mats.warningDecal,
    0,
    -shH * 0.32,
    -shD * 0.96,
    0,
    Math.PI,
    0,
    { castShadow: false },
  );

  void extraMats;
  return shield;
}

/** Builds RX-78-2's BOWA XBR-M-79-07G Beam Rifle pointing down `-Z`. */
function buildBeamRifle(
  mats: GundamMaterialSet,
  h: number,
): { group: THREE.Group; muzzleOffset: THREE.Vector3 } {
  const g = new THREE.Group();
  g.name = 'eff_beam_rifle';
  const s = h / 18.0;

  // Main receiver housing
  const bodyGeo = createBeveledPlateGeometry(
    [
      [-0.36 * s, 0.56 * s],
      [2.6 * s, 0.58 * s],
      [3.1 * s, 0.30 * s],
      [3.1 * s, -0.45 * s],
      [0.6 * s, -0.52 * s],
      [-0.36 * s, -0.35 * s],
    ],
    0.58 * s,
    0.05 * s,
    0.05 * s,
  );
  bodyGeo.rotateY(Math.PI * 0.5);
  addPart(g, bodyGeo, mats.innerFrame, 0, 0, -1.2 * s);

  // Upper barrel shroud & brushed muzzle collar
  addPart(
    g,
    new THREE.CylinderGeometry(0.18 * s, 0.22 * s, 3.6 * s, 12),
    mats.innerFrame,
    0,
    0.16 * s,
    -4.0 * s,
    Math.PI * 0.5,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.24 * s, 0.24 * s, 0.65 * s, 12),
    mats.brushedMetal,
    0,
    0.16 * s,
    -5.85 * s,
    Math.PI * 0.5,
  );
  // Inner muzzle glow tip
  addPart(
    g,
    new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.2 * s, 10),
    mats.sensorGlow,
    0,
    0.16 * s,
    -6.18 * s,
    Math.PI * 0.5,
    0,
    0,
    { castShadow: false },
  );

  // Iconic yellow folding top sensor scope
  addPart(g, new THREE.BoxGeometry(0.32 * s, 0.28 * s, 1.15 * s), mats.armorYellowTrim, 0, 0.86 * s, -1.85 * s);
  addPart(g, new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.12 * s, 10), mats.visorGlass, 0, 0.86 * s, -2.44 * s, Math.PI * 0.5);
  addPart(g, new THREE.BoxGeometry(0.16 * s, 0.36 * s, 0.2 * s), mats.innerFrame, 0, 0.62 * s, -1.85 * s);

  // Trigger grip & rear counter-weight stock
  addPart(g, new THREE.BoxGeometry(0.26 * s, 0.9 * s, 0.42 * s), mats.conduitRubber, 0, -0.62 * s, -0.15 * s, 0.2);
  addPart(g, new THREE.BoxGeometry(0.42 * s, 0.54 * s, 1.25 * s), mats.innerFrame, 0, 0.08 * s, 0.55 * s);

  // Side E-cap / foregrip stabilizer
  addPart(g, new THREE.BoxGeometry(0.22 * s, 0.55 * s, 0.8 * s), mats.brushedMetal, 0, -0.45 * s, -2.35 * s);
  addPart(g, new THREE.BoxGeometry(0.18 * s, 0.32 * s, 1.35 * s), mats.armorPrimary, 0, 0.25 * s, -3.5 * s);

  return { group: g, muzzleOffset: new THREE.Vector3(0, 0.16 * s, -6.3 * s) };
}

/** Builds BLASH Hyper Bazooka (alternate EFF heavy explosive weapon) pointing `-Z`. */
function buildHyperBazooka(
  mats: GundamMaterialSet,
  h: number,
): { group: THREE.Group; muzzleOffset: THREE.Vector3 } {
  const g = new THREE.Group();
  g.name = 'eff_hyper_bazooka';
  const s = h / 18.0;

  // Long white tube housing
  addPart(
    g,
    new THREE.CylinderGeometry(0.46 * s, 0.46 * s, 6.8 * s, 14),
    mats.armorPrimary,
    0,
    0.35 * s,
    -2.2 * s,
    Math.PI * 0.5,
  );
  // Flared gunmetal muzzle & rear exhaust
  addPart(
    g,
    new THREE.CylinderGeometry(0.56 * s, 0.48 * s, 0.85 * s, 14),
    mats.innerFrame,
    0,
    0.35 * s,
    -5.7 * s,
    Math.PI * 0.5,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.52 * s, 0.62 * s, 1.15 * s, 14),
    mats.innerFrame,
    0,
    0.35 * s,
    1.55 * s,
    Math.PI * 0.5,
  );
  // Mid clip magazine & grip
  addPart(g, new THREE.BoxGeometry(0.62 * s, 0.9 * s, 1.45 * s), mats.armorSecondary, 0, -0.35 * s, -0.8 * s);
  addPart(g, new THREE.BoxGeometry(0.28 * s, 0.95 * s, 0.42 * s), mats.conduitRubber, 0, -0.65 * s, -0.05 * s, 0.15);
  // Warning band
  addPart(g, new THREE.CylinderGeometry(0.48 * s, 0.48 * s, 0.25 * s, 14), mats.armorAccent, 0, 0.35 * s, -4.6 * s, Math.PI * 0.5);

  return { group: g, muzzleOffset: new THREE.Vector3(0, 0.35 * s, -6.2 * s) };
}

/** Builds RGM-79 GM's compact BR-M-79C-1 Beam Spray Gun pointing `-Z`. */
function buildBeamSprayGun(
  mats: GundamMaterialSet,
  h: number,
): { group: THREE.Group; muzzleOffset: THREE.Vector3 } {
  const g = new THREE.Group();
  g.name = 'gm_beam_spray';
  const s = h / 18.0;

  // Compact boxy receiver
  addPart(g, new THREE.BoxGeometry(0.62 * s, 1.05 * s, 2.6 * s), mats.innerFrame, 0, 0.12 * s, -1.3 * s);
  addPart(g, new THREE.BoxGeometry(0.72 * s, 0.36 * s, 1.4 * s), mats.armorPrimary, 0, 0.46 * s, -1.4 * s);
  // Stubby brushed emitter cone
  addPart(
    g,
    new THREE.CylinderGeometry(0.30 * s, 0.20 * s, 0.95 * s, 12),
    mats.brushedMetal,
    0,
    0.16 * s,
    -2.95 * s,
    Math.PI * 0.5,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.18 * s, 0.18 * s, 0.18 * s, 10),
    mats.sensorGlow,
    0,
    0.16 * s,
    -3.45 * s,
    Math.PI * 0.5,
    0,
    0,
    { castShadow: false },
  );
  // Top rail sight & grip
  addPart(g, new THREE.BoxGeometry(0.24 * s, 0.22 * s, 0.85 * s), mats.armorSecondary, 0, 0.72 * s, -1.2 * s);
  addPart(g, new THREE.BoxGeometry(0.26 * s, 0.85 * s, 0.4 * s), mats.conduitRubber, 0, -0.62 * s, -0.2 * s, 0.18);

  return { group: g, muzzleOffset: new THREE.Vector3(0, 0.16 * s, -3.55 * s) };
}

/** Builds an emissive Beam Saber blade extending down `-Z` (toggled during melee). */
function buildBeamSaberBlade(
  h: number,
  colorHex: string,
  reducedFlashing: boolean,
): { bladeGroup: THREE.Group; outerMesh: THREE.Mesh; mats: THREE.Material[] } {
  const s = h / 18.0;
  const g = new THREE.Group();
  g.name = 'beam_saber_blade';
  const hiltMat = new THREE.MeshStandardMaterial({ color: '#e5ebf2', roughness: 0.5, metalness: 0.2 });
  const outerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: reducedFlashing ? 0.55 : 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });

  // Hilt held in fist
  addPart(g, new THREE.CylinderGeometry(0.16 * s, 0.16 * s, 1.85 * s, 10), hiltMat, 0, 0, -0.35 * s, Math.PI * 0.5);
  // Tapered plasma blade (hidden at rest, ignited during melee lunge/slash)
  const outer = addPart(
    g,
    new THREE.CylinderGeometry(0.05 * s, 0.22 * s, 9.2 * s, 10),
    outerMat,
    0,
    0,
    -5.7 * s,
    -Math.PI * 0.5,
    0,
    0,
    { castShadow: false, receiveShadow: false, name: 'saber_plasma_outer' },
  );
  const core = addPart(
    g,
    new THREE.CylinderGeometry(0.02 * s, 0.10 * s, 8.9 * s, 8),
    coreMat,
    0,
    0,
    -5.55 * s,
    -Math.PI * 0.5,
    0,
    0,
    { castShadow: false, receiveShadow: false, name: 'saber_plasma_core' },
  );
  outer.visible = false;
  core.visible = false;
  outer.userData.coreMesh = core;

  return { bladeGroup: g, outerMesh: outer, mats: [hiltMat, outerMat, coreMat] };
}

function buildEffCoreRig(
  unitDef: GundamUnitDef,
  variant: 'rx78' | 'gm',
  opts: EffRigBuildOptions = {},
): GundamArticulatedRig {
  const isRx = variant === 'rx78';
  const h = unitDef.heightM;
  const s = h / 18.0;
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'standard');
  const reduced = Boolean(opts.reducedFlashing);

  const primaryHex = opts.overridePrimaryHex ?? (isRx ? '#e8eef5' : '#dbeae5');
  const secondaryHex = opts.overrideSecondaryHex ?? (isRx ? '#1e4ea8' : '#c73a32');
  const accentHex = opts.overrideAccentHex ?? (isRx ? '#d93829' : '#d89b32');
  const visorHex = opts.overrideVisorHex ?? (isRx ? '#ffe04d' : '#44f59f');

  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: reduced,
    overridePrimaryHex: primaryHex,
    overrideSecondaryHex: secondaryHex,
    overrideAccentHex: accentHex,
    overrideVisorHex: visorHex,
    overrideYellowTrimHex: '#f5c236',
    thrusterColorHex: '#60d5ff',
  });

  const extraMats: THREE.Material[] = [];
  const thrusterPlumes: THREE.Mesh[] = [];
  const saberBlades: THREE.Mesh[] = [];

  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;

  // ── Pelvis & Waist Root ────────────────────────────────────────────────────
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, m.hipY, 0);
  root.add(pelvis);

  // Inner hip axle beam
  addJointDrum(pelvis, mats.innerFrame, 0.42 * s, m.hipHalfSpan * 2.1, 0, 0, 0, 'x');
  // Central crotch block
  const crotchH = m.waistY - m.hipY;
  addPart(pelvis, new THREE.BoxGeometry(0.95 * s, crotchH * 1.45, 2.25 * s), mats.armorPrimary, 0, crotchH * 0.28, 0);
  // Iconic RX-78-2 yellow Federation crotch V-chevron
  if (isRx) {
    addPart(pelvis, new THREE.BoxGeometry(0.58 * s, 0.56 * s, 0.28 * s), mats.armorYellowTrim, 0, crotchH * 0.45, -1.16 * s, 0, 0, Math.PI * 0.25);
  }
  // Waist belt collar
  const waistMat = isRx ? mats.armorAccent : mats.armorSecondary;
  addPart(pelvis, new THREE.BoxGeometry(m.torsoWidth * 0.88, crotchH * 0.62, m.torsoDepth * 0.94), waistMat, 0, crotchH * 0.85, 0);

  // Articulated front waist skirts (with yellow square helium vents on RX-78-2)
  const frontSkirtL = new THREE.Group();
  frontSkirtL.position.set(-m.hipHalfSpan * 0.98, crotchH * 0.72, -1.08 * s);
  pelvis.add(frontSkirtL);
  const skirtGeo = createBeveledPlateGeometry(
    [
      [-0.78 * s, 0],
      [0.72 * s, 0],
      [0.86 * s, -1.78 * s],
      [-0.86 * s, -1.78 * s],
    ],
    0.28 * s,
    0.05 * s,
    0.05 * s,
  );
  addPart(frontSkirtL, skirtGeo, mats.armorPrimary, 0, 0, 0, -0.14);
  if (isRx) {
    addPart(frontSkirtL, new THREE.BoxGeometry(0.52 * s, 0.52 * s, 0.18 * s), mats.armorYellowTrim, 0, -0.92 * s, -0.18 * s, -0.14);
  }

  const frontSkirtR = new THREE.Group();
  frontSkirtR.position.set(m.hipHalfSpan * 0.98, crotchH * 0.72, -1.08 * s);
  pelvis.add(frontSkirtR);
  addPart(frontSkirtR, skirtGeo.clone(), mats.armorPrimary, 0, 0, 0, -0.14);
  if (isRx) {
    addPart(frontSkirtR, new THREE.BoxGeometry(0.52 * s, 0.52 * s, 0.18 * s), mats.armorYellowTrim, 0, -0.92 * s, -0.18 * s, -0.14);
  }

  // Side & rear skirts
  for (const side of [-1, 1] as const) {
    addPart(pelvis, new THREE.BoxGeometry(0.32 * s, 1.55 * s, 1.68 * s), mats.armorPrimary, side * (m.torsoWidth * 0.5), -0.05 * s, 0, 0, 0, side * 0.12);
    addPart(pelvis, new THREE.BoxGeometry(1.45 * s, 1.65 * s, 0.30 * s), mats.armorPrimary, side * m.hipHalfSpan * 0.96, -0.08 * s, 1.15 * s, 0.14);
  }

  // ── Torso Socket ───────────────────────────────────────────────────────────
  const torso = new THREE.Group();
  torso.name = 'torso';
  torso.position.set(0, crotchH, 0);
  pelvis.add(torso);
  const torsoSocket = createSocketGroup('torso', unitDef.sockets.torso, torso);

  const absH = m.chestBaseY - m.waistY;
  const chestH = m.neckY - m.chestBaseY;

  // Tapered Core-Block abdomen
  addPart(
    torsoSocket,
    new THREE.BoxGeometry(m.torsoWidth * 0.68, absH * 1.15, m.torsoDepth * 0.76),
    mats.armorPrimary,
    0,
    absH * 0.5,
    0,
  );
  // Inner-frame hydraulic flanks
  addJointDrum(torsoSocket, mats.innerFrame, 0.22 * s, absH * 0.9, -m.torsoWidth * 0.36, absH * 0.48, 0, 'y');
  addJointDrum(torsoSocket, mats.innerFrame, 0.22 * s, absH * 0.9, m.torsoWidth * 0.36, absH * 0.48, 0, 'y');

  // Sculpted beveled main chest hull (RX-78-2 cobalt / GM crimson)
  const chestGeo = createBeveledPlateGeometry(
    [
      [-m.torsoWidth * 0.5, chestH * 0.1],
      [m.torsoWidth * 0.5, chestH * 0.1],
      [m.torsoWidth * 0.55, chestH * 0.86],
      [m.torsoWidth * 0.42, chestH * 1.0],
      [-m.torsoWidth * 0.42, chestH * 1.0],
      [-m.torsoWidth * 0.55, chestH * 0.86],
    ],
    m.torsoDepth,
    0.08 * s,
    0.08 * s,
    2,
  );
  addPart(torsoSocket, chestGeo, mats.armorSecondary, 0, absH, 0);

  // Recessed central cockpit Core-Block hatch
  const hatchMat = isRx ? mats.armorAccent : mats.armorPrimary;
  addPart(
    torsoSocket,
    new THREE.BoxGeometry(m.torsoWidth * 0.28, chestH * 0.78, m.torsoDepth * 0.32),
    hatchMat,
    0,
    absH + chestH * 0.48,
    -m.torsoDepth * 0.52,
    -0.08,
  );
  addPart(
    torsoSocket,
    new THREE.BoxGeometry(m.torsoWidth * 0.22, chestH * 0.18, 0.18 * s),
    mats.armorSecondary,
    0,
    absH + chestH * 0.82,
    -m.torsoDepth * 0.62,
  );

  // Iconic twin front chest exhaust vents + dark inner louver slats
  for (const side of [-1, 1] as const) {
    const vx = side * m.torsoWidth * 0.29;
    const vy = absH + chestH * 0.56;
    const vz = -m.torsoDepth * 0.54;
    addPart(torsoSocket, new THREE.BoxGeometry(0.95 * s, 0.85 * s, 0.34 * s), mats.armorYellowTrim, vx, vy, vz, -0.06);
    addPart(torsoSocket, new THREE.BoxGeometry(0.66 * s, 0.14 * s, 0.16 * s), mats.innerFrame, vx, vy + 0.16 * s, vz - 0.14 * s);
    addPart(torsoSocket, new THREE.BoxGeometry(0.66 * s, 0.14 * s, 0.16 * s), mats.innerFrame, vx, vy - 0.16 * s, vz - 0.14 * s);
  }

  // Raised collar guards around neck
  const collarMat = isRx ? mats.armorYellowTrim : mats.armorPrimary;
  for (const side of [-1, 1] as const) {
    addPart(
      torsoSocket,
      new THREE.BoxGeometry(0.45 * s, 0.55 * s, 1.45 * s),
      collarMat,
      side * 0.92 * s,
      absH + chestH + 0.16 * s,
      -0.05 * s,
    );
  }

  // Cockpit eye anchor positioned inside the chest Core-Block facing `-Z`
  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.name = 'cockpit_eye_anchor';
  cockpitEyeAnchor.position.set(0, absH + chestH * 0.52, -m.torsoDepth * 0.68);
  torso.add(cockpitEyeAnchor);

  // ── Backpack Socket ────────────────────────────────────────────────────────
  const backpack = new THREE.Group();
  backpack.name = 'backpack';
  backpack.position.set(0, absH + chestH * 0.58, m.torsoDepth * 0.52);
  torso.add(backpack);
  const backpackSocket = createSocketGroup('backpack', unitDef.sockets.backpack, backpack);

  const packMat = isRx ? mats.innerFrame : mats.innerFrame;
  addPart(backpackSocket, new THREE.BoxGeometry(m.torsoWidth * 0.62, chestH * 0.95, 1.15 * s), packMat, 0, 0, 0.56 * s);
  addPart(backpackSocket, new THREE.BoxGeometry(m.torsoWidth * 0.50, chestH * 0.68, 0.35 * s), mats.brushedMetal, 0, 0.1 * s, 1.18 * s);

  // Twin vernier thruster bells + additive plumes
  const bellGeo = createVernierBellGeometry(0.32 * s, 0.54 * s, 0.95 * s);
  const plumeGeo = createPlumeConeGeometry(0.36 * s, 2.8 * s);
  const bellCount = isRx ? 2 : 2;
  for (let i = 0; i < bellCount; i++) {
    const bx = (i === 0 ? -1 : 1) * 0.85 * s;
    addPart(backpackSocket, bellGeo.clone(), mats.thrusterNozzle, bx, -1.05 * s, 0.62 * s, 0.34);
    const plume = addPart(
      backpackSocket,
      plumeGeo.clone(),
      mats.thrusterPlume,
      bx,
      -1.42 * s,
      0.86 * s,
      0.34,
      0,
      0,
      { castShadow: false, receiveShadow: false, name: `thruster_plume_${i}` },
    );
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  }

  // Iconic Beam Saber hilt racks (RX-78-2 twin hilts; RGM-79 single left hilt!)
  const hiltSides: readonly (-1 | 1)[] = isRx ? [-1, 1] : [-1];
  for (const side of hiltSides) {
    addPart(
      backpackSocket,
      new THREE.CylinderGeometry(0.14 * s, 0.14 * s, 1.6 * s, 10),
      mats.armorPrimary,
      side * 1.15 * s,
      chestH * 0.58,
      0.55 * s,
      0.24,
      0,
      -side * 0.14,
    );
    addPart(
      backpackSocket,
      new THREE.CylinderGeometry(0.16 * s, 0.16 * s, 0.22 * s, 10),
      mats.armorAccent,
      side * 1.24 * s,
      chestH * 0.96,
      0.72 * s,
      0.24,
      0,
      -side * 0.14,
    );
  }

  // ── Neck & Head Socket ─────────────────────────────────────────────────────
  const neck = new THREE.Group();
  neck.position.set(0, absH + chestH, 0);
  torso.add(neck);
  addJointDrum(neck, mats.innerFrame, 0.44 * s, m.proportions.neckH * h * 1.35, 0, m.proportions.neckH * h * 0.5, 0, 'y');

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, m.proportions.neckH * h + m.proportions.headH * h * 0.48, 0);
  neck.add(head);
  const headSocket = createSocketGroup('head', unitDef.sockets.head, head);

  const hh = m.proportions.headH * h;
  const mainCamMat = new THREE.MeshStandardMaterial({
    color: isRx ? '#36f5a8' : '#44f59f',
    emissive: isRx ? '#36f5a8' : '#44f59f',
    emissiveIntensity: reduced ? 0.6 : 1.5,
    roughness: 0.1,
    toneMapped: false,
  });
  extraMats.push(mainCamMat);

  // Outer sculpted helmet dome
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.72, hh * 0.72, hh * 0.78), mats.armorPrimary, 0, 0.05 * s, 0.05 * s);
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.58, hh * 0.22, hh * 0.72), mats.armorPrimary, 0, hh * 0.36, 0.08 * s);
  // Central mohawk camera crest
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.22, hh * 0.34, hh * 0.86), mats.armorPrimary, 0, hh * 0.46, 0.05 * s);
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.16, hh * 0.14, 0.12 * s), mainCamMat, 0, hh * 0.49, -hh * 0.40, 0, 0, 0, { castShadow: false });
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.16, hh * 0.14, 0.12 * s), mainCamMat, 0, hh * 0.49, hh * 0.46, 0, 0, 0, { castShadow: false });

  // Head side cheek vents & twin vulcan cannons
  for (const side of [-1, 1] as const) {
    addPart(headSocket, new THREE.BoxGeometry(0.14 * s, hh * 0.38, hh * 0.44), mats.armorPrimary, side * hh * 0.38, -hh * 0.08, -0.05 * s);
    addJointDrum(headSocket, mats.brushedMetal, 0.08 * s, 0.32 * s, side * hh * 0.23, hh * 0.26, -hh * 0.36, 'z');
  }

  if (isRx) {
    // Dark recessed eye mask housing
    addPart(headSocket, new THREE.BoxGeometry(hh * 0.56, hh * 0.22, 0.2 * s), mats.conduitRubber, 0, hh * 0.02, -hh * 0.34);
    // Iconic twin glowing RX-78-2 Gundam eyes
    for (const side of [-1, 1] as const) {
      addPart(
        headSocket,
        new THREE.BoxGeometry(hh * 0.17, hh * 0.085, 0.12 * s),
        mats.visorGlass,
        side * hh * 0.14,
        hh * 0.02,
        -hh * 0.42,
        0,
        -side * 0.14,
        -side * 0.08,
        { castShadow: false },
      );
    }
    // Faceplate & red chin guard
    addPart(headSocket, new THREE.BoxGeometry(hh * 0.42, hh * 0.26, 0.26 * s), mats.armorPrimary, 0, -hh * 0.18, -hh * 0.34, 0.08);
    addPart(headSocket, new THREE.BoxGeometry(hh * 0.16, hh * 0.16, 0.28 * s), mats.armorAccent, 0, -hh * 0.29, -hh * 0.38);

    // Swept iconic golden V-Fin antenna + central red pentagon crest
    for (const side of [-1, 1] as const) {
      const fin = new THREE.BoxGeometry(hh * 0.88, 0.14 * s, 0.08 * s);
      addPart(
        headSocket,
        fin,
        mats.armorYellowTrim,
        side * hh * 0.36,
        hh * 0.42,
        -hh * 0.42,
        -0.14,
        -side * 0.18,
        side * 0.42,
      );
    }
    addPart(
      headSocket,
      new THREE.BoxGeometry(0.26 * s, 0.30 * s, 0.18 * s),
      mats.armorAccent,
      0,
      hh * 0.26,
      -hh * 0.44,
    );
  } else {
    // Iconic RGM-79 GM full-wrap clearcoat emerald optical visor!
    addPart(
      headSocket,
      new THREE.BoxGeometry(hh * 0.62, hh * 0.30, 0.26 * s),
      mats.visorGlass,
      0,
      hh * 0.02,
      -hh * 0.34,
      0,
      0,
      0,
      { castShadow: false },
    );
    // Recessed horizontal inner frame divider + clean chin block
    addPart(headSocket, new THREE.BoxGeometry(hh * 0.48, hh * 0.24, 0.24 * s), mats.armorPrimary, 0, -hh * 0.22, -hh * 0.32);
    // Side vertical comm ear antenna
    addPart(headSocket, new THREE.CylinderGeometry(0.03 * s, 0.04 * s, hh * 0.65, 6), mats.brushedMetal, hh * 0.36, hh * 0.56, 0.1 * s);
  }

  // ── Arms Helper (Left & Right) ─────────────────────────────────────────────
  const buildArm = (side: -1 | 1, socketSlot: GundamSocketSlot, partId: string) => {
    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? 'left_shoulder' : 'right_shoulder';
    shoulder.position.set(side * m.shoulderHalfSpan, absH + chestH * 0.78, 0);
    torso.add(shoulder);

    // Shoulder joint drum connecting into chest
    addJointDrum(shoulder, mats.innerFrame, 0.42 * s, 0.9 * s, -side * 0.36 * s, 0, 0, 'x');

    // Layered beveled pauldron armor shell
    const pauldronW = 1.95 * s;
    const pauldronH = 1.85 * s;
    const pauldronGeo = createBeveledPlateGeometry(
      [
        [-pauldronW * 0.46, pauldronH * 0.46],
        [pauldronW * 0.46, pauldronH * 0.46],
        [pauldronW * 0.52, -pauldronH * 0.42],
        [-pauldronW * 0.52, -pauldronH * 0.42],
      ],
      1.95 * s,
      0.08 * s,
      0.08 * s,
    );
    addPart(shoulder, pauldronGeo, mats.armorPrimary, side * 0.32 * s, 0.24 * s, 0);
    // Side pauldron trim recess
    addPart(shoulder, new THREE.BoxGeometry(0.14 * s, 0.85 * s, 1.45 * s), mats.innerFrame, side * 1.28 * s, 0.18 * s, 0);

    const arm = new THREE.Group();
    arm.position.set(side * 0.28 * s, -0.32 * s, 0);
    shoulder.add(arm);
    const armSocket = createSocketGroup(socketSlot, partId, arm);

    // Upper arm armor sleeve
    addPart(
      armSocket,
      new THREE.BoxGeometry(1.12 * s, m.upperArmLen * 0.86, 1.12 * s),
      mats.armorPrimary,
      0,
      -m.upperArmLen * 0.46,
      0,
    );
    // Circular elbow inner-frame disc hinge
    const elbow = new THREE.Group();
    elbow.name = side < 0 ? 'left_elbow' : 'right_elbow';
    elbow.position.set(0, -m.upperArmLen * 0.94, 0);
    arm.add(elbow);
    addJointDrum(elbow, mats.innerFrame, 0.46 * s, 1.18 * s, 0, 0, 0, 'x');
    addJointDrum(elbow, mats.brushedMetal, 0.22 * s, 1.24 * s, 0, 0, 0, 'x');

    // Tapered forearm armor + subtle recessed panel groove
    addPart(
      elbow,
      new THREE.BoxGeometry(1.22 * s, m.forearmLen * 0.82, 1.28 * s),
      mats.armorPrimary,
      0,
      -m.forearmLen * 0.46,
      0,
    );
    // Wrist cuff & articulated manipulator fist
    const hand = new THREE.Group();
    hand.position.set(0, -m.forearmLen * 0.94, 0);
    elbow.add(hand);
    addPart(hand, new THREE.BoxGeometry(0.92 * s, 0.78 * s, 0.98 * s), mats.innerFrame, 0, -0.35 * s, 0);

    return { shoulder, arm, elbow, hand };
  };

  const left = buildArm(-1, 'left_arm', unitDef.sockets.leftArm);
  const right = buildArm(1, 'right_arm', unitDef.sockets.rightArm);

  // ── Left Forearm EFF Shield Mount ──────────────────────────────────────────
  const shieldMount = new THREE.Group();
  shieldMount.name = 'shield_mount';
  shieldMount.position.set(-0.98 * s, -m.forearmLen * 0.36, -0.05 * s);
  shieldMount.rotation.set(0, Math.PI * 0.5, 0);
  left.elbow.add(shieldMount);
  const shieldSocket = createSocketGroup('shield', isRx ? 'eff_rx78_shield' : 'eff_gm_shield', shieldMount);
  if (opts.includeShield !== false) {
    shieldSocket.add(buildEffShield(mats, h, extraMats, variant));
  }

  // ── Left Weapon Mount (Beam Saber ready for melee lunge) ───────────────────
  const leftWeaponMount = new THREE.Group();
  leftWeaponMount.name = 'left_weapon_mount';
  leftWeaponMount.position.set(0, -0.32 * s, 0);
  left.hand.add(leftWeaponMount);
  const leftWeaponSocket = createSocketGroup('left_weapon', 'beam_saber', leftWeaponMount);
  const saber = buildBeamSaberBlade(h, isRx ? '#ff5da2' : '#ff7b8a', reduced);
  extraMats.push(...saber.mats);
  saberBlades.push(saber.outerMesh);
  leftWeaponSocket.add(saber.bladeGroup);

  // ── Right Weapon Mount (Beam Rifle / Spray Gun / Hyper Bazooka) ────────────
  const rightWeaponMount = new THREE.Group();
  rightWeaponMount.name = 'right_weapon_mount';
  rightWeaponMount.position.set(0, -0.32 * s, 0);
  right.hand.add(rightWeaponMount);

  const chosenWeapon = opts.primaryWeaponKind ?? (isRx ? 'beam_rifle' : 'beam_spray');
  const rightWeaponSocket = createSocketGroup('right_weapon', chosenWeapon, rightWeaponMount);
  const weaponBuilt =
    chosenWeapon === 'hyper_bazooka'
      ? buildHyperBazooka(mats, h)
      : chosenWeapon === 'beam_spray'
        ? buildBeamSprayGun(mats, h)
        : buildBeamRifle(mats, h);
  rightWeaponSocket.add(weaponBuilt.group);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'muzzle_anchor';
  muzzleAnchor.position.copy(weaponBuilt.muzzleOffset);
  rightWeaponMount.add(muzzleAnchor);

  // Heroic neutral resting arm pose (slightly bent elbows holding weapon forward-ready)
  right.shoulder.rotation.set(0.32, 0, -0.10);
  right.elbow.rotation.set(-0.92, 0, 0);
  left.shoulder.rotation.set(0.14, 0, 0.16);
  left.elbow.rotation.set(-0.55, 0, 0);

  // ── Legs Helper (Left & Right — Bottom Soles Flush at y = 0) ───────────────
  const legsSocketRoot = new THREE.Group();
  legsSocketRoot.name = 'legs_root';
  root.add(legsSocketRoot);
  createSocketGroup('legs', unitDef.sockets.legs, legsSocketRoot);

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.name = side < 0 ? 'left_hip' : 'right_hip';
    hip.position.set(side * m.hipHalfSpan, m.hipY, 0);
    root.add(hip);

    // Thigh armor over inner frame
    addPart(
      hip,
      new THREE.BoxGeometry(1.52 * s, m.thighLen * 0.92, 1.72 * s),
      mats.armorPrimary,
      0,
      -m.thighLen * 0.46,
      0,
    );

    const knee = new THREE.Group();
    knee.name = side < 0 ? 'left_knee' : 'right_knee';
    knee.position.set(0, -m.thighLen, 0);
    hip.add(knee);

    // Exposed mechanical knee drum hinge + forward beveled knee armor
    addJointDrum(knee, mats.innerFrame, 0.56 * s, 1.48 * s, 0, 0, 0, 'x');
    addPart(
      knee,
      new THREE.BoxGeometry(1.08 * s, 1.35 * s, 0.58 * s),
      mats.armorPrimary,
      0,
      0.16 * s,
      -0.96 * s,
      -0.12,
    );

    // Sculpted flared shin armor
    const shinGeo = createBeveledPlateGeometry(
      [
        [-0.82 * s, 0],
        [0.82 * s, 0],
        [1.06 * s, -m.shinLen * 0.92],
        [-1.06 * s, -m.shinLen * 0.92],
      ],
      1.95 * s,
      0.08 * s,
      0.08 * s,
    );
    addPart(knee, shinGeo, mats.armorPrimary, 0, -0.06 * s, 0.1 * s);
    // Calf recessed dark vernier louver
    addPart(knee, new THREE.BoxGeometry(0.66 * s, 1.15 * s, 0.22 * s), mats.innerFrame, 0, -m.shinLen * 0.52, 1.12 * s);

    // Grounded Ankle & Split-Toe Foot (y = 0 at exact sole bottom!)
    const ankle = new THREE.Group();
    ankle.name = side < 0 ? 'left_ankle' : 'right_ankle';
    ankle.position.set(0, -m.shinLen, 0);
    knee.add(ankle);

    // Ankle armor skirt collar
    addPart(ankle, new THREE.BoxGeometry(1.88 * s, 0.85 * s, 2.15 * s), mats.armorPrimary, 0, 0.42 * s, 0);
    // Foot red sole slab resting strictly at y = -m.footH (world y = 0!)
    const footMat = isRx ? mats.armorAccent : mats.armorSecondary;
    addPart(ankle, new THREE.BoxGeometry(1.82 * s, m.footH * 0.52, 3.05 * s), footMat, 0, -m.footH + m.footH * 0.26, -0.35 * s);
    // Upper armored instep wedge (RX-78-2 white/blue or GM white/red)
    addPart(
      ankle,
      new THREE.BoxGeometry(1.48 * s, m.footH * 0.50, 2.35 * s),
      mats.armorPrimary,
      0,
      -m.footH * 0.24,
      -0.25 * s,
      0.12,
    );
    // Dark toe piston cap
    addPart(ankle, new THREE.BoxGeometry(1.56 * s, m.footH * 0.20, 0.85 * s), mats.conduitRubber, 0, -m.footH * 0.90, -1.35 * s);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: headSocket,
    torso: torsoSocket,
    left_arm: left.arm.children.find((c) => c.userData.socketSlot === 'left_arm') as THREE.Group,
    right_arm: right.arm.children.find((c) => c.userData.socketSlot === 'right_arm') as THREE.Group,
    legs: legsSocketRoot.children[0] as THREE.Group,
    backpack: backpackSocket,
    left_weapon: leftWeaponSocket,
    right_weapon: rightWeaponSocket,
    shield: shieldSocket,
  };

  return {
    unitId: unitDef.id,
    modelCode: unitDef.modelCode,
    root,
    metrics: m,
    materialSet: mats,
    pelvis,
    torso,
    neck,
    head,
    monoEyeTrack: null,
    leftShoulder: left.shoulder,
    leftArm: left.arm,
    leftElbow: left.elbow,
    leftHand: left.hand,
    rightShoulder: right.shoulder,
    rightArm: right.arm,
    rightElbow: right.elbow,
    rightHand: right.hand,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    backpack,
    shieldMount,
    rightWeaponMount,
    leftWeaponMount,
    frontSkirtL,
    frontSkirtR,
    thrusterPlumes,
    saberBlades,
    muzzleAnchor,
    cockpitEyeAnchor,
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats, extraMats),
  };
}

/** Builds the iconic articulated RX-78-2 Gundam rig. */
export function buildRx782Rig(
  unitDef: GundamUnitDef,
  opts: EffRigBuildOptions = {},
): GundamArticulatedRig {
  return buildEffCoreRig(unitDef, 'rx78', opts);
}

/** Builds the iconic articulated RGM-79 GM rig. */
export function buildGmRig(
  unitDef: GundamUnitDef,
  opts: EffRigBuildOptions = {},
): GundamArticulatedRig {
  return buildEffCoreRig(unitDef, 'gm', opts);
}
