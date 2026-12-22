/**
 * Project G-COMMAND (Mobile Suit Command) — Zeon Flagship Articulated Rigs
 * (`src/render3d/gundam/gundamZeonRigs.ts`)
 *
 * Sculpted Gunpla-proportioned multi-socket procedural rigs for Chapter 1 (UC 1979):
 * - **MS-06F Zaku II** (mono-eye track, ribbed TubeGeometry conduits, spiked left
 *   pauldron, right shoulder shield, 120mm Drum-Fed Machine Gun, Zaku Bazooka alt,
 *   glowing Heat Hawk)
 * - **MS-06S Char's Zaku II** ("The Red Comet" — swept commander blade antenna,
 *   salmon-red/crimson livery, upgraded 4-nozzle high-mobility backpack, Zaku Bazooka
 *   default + Heat Hawk)
 * - **MS-07B Gouf** (twin wide spiked crescent pauldrons, 5-barrel Finger Vulcan
 *   left hand, angular Gouf Shield, swept horn, coiled Heat Rod / Heat Sword)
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

export type ZeonRigVariant = 'zaku_ii' | 'char_zaku' | 'gouf';

export interface ZeonRigBuildOptions {
  readonly sharedTextures?: GundamSharedTextures;
  readonly isSoftwareGl?: boolean;
  readonly reducedFlashing?: boolean;
  readonly primaryWeaponKind?: 'zaku_machine_gun' | 'zaku_bazooka' | 'heat_rod';
  readonly includeShield?: boolean;
  readonly overridePrimaryHex?: string;
  readonly overrideSecondaryHex?: string;
  readonly overrideAccentHex?: string;
  readonly overrideVisorHex?: string;
}

/** Creates a curved power conduit tube passing cleanly through local control points. */
function addPowerConduit(
  parent: THREE.Object3D,
  mat: THREE.Material,
  points: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
  tubularSegments = 16,
): THREE.Mesh {
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, 8, false);
  return addPart(parent, geo, mat, 0, 0, 0, 0, 0, 0, { castShadow: true, receiveShadow: true });
}

/** Adds ribbed collar rings along a conduit curve for iconic Zeon power-pipe read. */
function addConduitRings(
  parent: THREE.Object3D,
  mat: THREE.Material,
  points: ReadonlyArray<readonly [number, number, number]>,
  ringRadius: number,
  ringCount = 5,
): void {
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  for (let i = 1; i <= ringCount; i++) {
    const t = i / (ringCount + 1);
    const pos = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const ring = addPart(
      parent,
      new THREE.TorusGeometry(ringRadius, ringRadius * 0.24, 6, 10),
      mat,
      pos.x,
      pos.y,
      pos.z,
      0,
      0,
      0,
      { castShadow: false },
    );
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan.normalize());
  }
}

/** Builds the iconic MMP-78 / ZMP-50D 120mm Zaku Machine Gun with circular top drum mag. */
function buildZakuMachineGun(
  mats: GundamMaterialSet,
  h: number,
): { group: THREE.Group; muzzleOffset: THREE.Vector3 } {
  const g = new THREE.Group();
  g.name = 'zaku_machine_gun';
  const s = h / 17.5;

  // Receiver body
  addPart(g, new THREE.BoxGeometry(0.54 * s, 0.72 * s, 3.3 * s), mats.innerFrame, 0, 0.1 * s, -1.55 * s);
  // Rear curved shoulder stock
  addPart(g, new THREE.BoxGeometry(0.42 * s, 0.62 * s, 1.5 * s), mats.innerFrame, 0, 0.04 * s, 0.75 * s, -0.06);
  // Tubular barrel + perforated cooling shroud + flared muzzle brake
  addPart(
    g,
    new THREE.CylinderGeometry(0.16 * s, 0.18 * s, 2.55 * s, 12),
    mats.innerFrame,
    0,
    0.16 * s,
    -4.2 * s,
    Math.PI * 0.5,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.24 * s, 0.24 * s, 0.9 * s, 12),
    mats.brushedMetal,
    0,
    0.16 * s,
    -3.35 * s,
    Math.PI * 0.5,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.22 * s, 0.18 * s, 0.45 * s, 12),
    mats.brushedMetal,
    0,
    0.16 * s,
    -5.5 * s,
    Math.PI * 0.5,
  );

  // Iconic top-mounted circular 100-round drum magazine!
  addPart(
    g,
    new THREE.CylinderGeometry(0.92 * s, 0.92 * s, 0.46 * s, 18),
    mats.innerFrame,
    0,
    0.86 * s,
    -1.45 * s,
    0,
    0,
    0,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.68 * s, 0.68 * s, 0.52 * s, 16),
    mats.armorSecondary,
    0,
    0.86 * s,
    -1.45 * s,
  );
  // Top mono-scope sight alongside drum
  addPart(g, new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.55 * s, 8), mats.armorAccent, 0.34 * s, 0.58 * s, -2.5 * s, Math.PI * 0.5);
  // Trigger grip & angled foregrip
  addPart(g, new THREE.BoxGeometry(0.26 * s, 0.85 * s, 0.42 * s), mats.conduitRubber, 0, -0.58 * s, -0.25 * s, 0.2);
  addPart(g, new THREE.BoxGeometry(0.22 * s, 0.68 * s, 0.34 * s), mats.conduitRubber, -0.24 * s, -0.22 * s, -2.55 * s, 0, 0, 0.35);

  return { group: g, muzzleOffset: new THREE.Vector3(0, 0.16 * s, -5.8 * s) };
}

/** Builds the H&L-SB25K 280mm Zaku Bazooka pointing `-Z`. */
function buildZakuBazooka(
  mats: GundamMaterialSet,
  h: number,
): { group: THREE.Group; muzzleOffset: THREE.Vector3 } {
  const g = new THREE.Group();
  g.name = 'zaku_bazooka';
  const s = h / 17.5;

  // Heavy cylindrical launch tube
  addPart(
    g,
    new THREE.CylinderGeometry(0.50 * s, 0.46 * s, 7.2 * s, 14),
    mats.innerFrame,
    0,
    0.42 * s,
    -2.2 * s,
    Math.PI * 0.5,
  );
  // Flared front muzzle collar & rear rocket bell
  addPart(
    g,
    new THREE.CylinderGeometry(0.62 * s, 0.52 * s, 0.82 * s, 14),
    mats.brushedMetal,
    0,
    0.42 * s,
    -5.85 * s,
    Math.PI * 0.5,
  );
  addPart(
    g,
    new THREE.CylinderGeometry(0.54 * s, 0.72 * s, 1.35 * s, 14),
    mats.innerFrame,
    0,
    0.42 * s,
    1.75 * s,
    Math.PI * 0.5,
  );
  // Side iron-sight scope & mid reinforcement bands
  addPart(g, new THREE.BoxGeometry(0.28 * s, 0.42 * s, 1.2 * s), mats.armorAccent, 0.48 * s, 0.86 * s, -2.6 * s);
  addPart(g, new THREE.CylinderGeometry(0.54 * s, 0.54 * s, 0.28 * s, 14), mats.armorSecondary, 0, 0.42 * s, -3.9 * s, Math.PI * 0.5);
  addPart(g, new THREE.CylinderGeometry(0.54 * s, 0.54 * s, 0.28 * s, 14), mats.armorSecondary, 0, 0.42 * s, -0.4 * s, Math.PI * 0.5);
  // Trigger grip
  addPart(g, new THREE.BoxGeometry(0.28 * s, 0.92 * s, 0.42 * s), mats.conduitRubber, 0, -0.48 * s, -0.15 * s, 0.16);

  return { group: g, muzzleOffset: new THREE.Vector3(0, 0.42 * s, -6.3 * s) };
}

/** Builds Zeon's iconic Heat Hawk thermal axe with superheated amber plasma edge. */
function buildHeatHawk(
  mats: GundamMaterialSet,
  h: number,
  reducedFlashing: boolean,
): { bladeGroup: THREE.Group; heatBlade: THREE.Mesh; mats: THREE.Material[] } {
  const s = h / 17.5;
  const g = new THREE.Group();
  g.name = 'heat_hawk';

  const edgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff9d2e'),
    transparent: true,
    opacity: reducedFlashing ? 0.58 : 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  // Curved steel haft extending forward down `-Z`
  addPart(g, new THREE.BoxGeometry(0.22 * s, 0.28 * s, 4.4 * s), mats.innerFrame, 0, 0, -1.9 * s);
  // Axe head block
  const headGeo = createBeveledPlateGeometry(
    [
      [-0.2 * s, 0.35 * s],
      [1.35 * s, 1.05 * s],
      [1.6 * s, -1.05 * s],
      [-0.2 * s, -0.55 * s],
    ],
    0.26 * s,
    0.04 * s,
    0.04 * s,
  );
  headGeo.rotateY(Math.PI * 0.5);
  addPart(g, headGeo, mats.brushedMetal, 0, 0.08 * s, -3.5 * s);
  // Rear hammer counterweight spike
  addPart(g, new THREE.BoxGeometry(0.26 * s, 0.42 * s, 0.65 * s), mats.innerFrame, 0, -0.45 * s, -3.55 * s);

  // Superheated glowing axe edge blade (toggled/flared during melee combos)
  const edgeGeo = createBeveledPlateGeometry(
    [
      [1.25 * s, 1.15 * s],
      [1.92 * s, 0.96 * s],
      [2.12 * s, -0.92 * s],
      [1.48 * s, -1.16 * s],
    ],
    0.16 * s,
    0.02 * s,
    0.02 * s,
  );
  edgeGeo.rotateY(Math.PI * 0.5);
  const heatBlade = addPart(g, edgeGeo, edgeMat, 0, 0.08 * s, -3.55 * s, 0, 0, 0, {
    castShadow: false,
    receiveShadow: false,
    name: 'heat_hawk_edge',
  });
  heatBlade.visible = false;

  return { bladeGroup: g, heatBlade, mats: [edgeMat] };
}

/** Builds MS-07B Gouf's curved Heat Sword + coiled Heat Rod whip emitter. */
function buildGoufHeatSword(
  mats: GundamMaterialSet,
  h: number,
  reducedFlashing: boolean,
): { bladeGroup: THREE.Group; heatBlade: THREE.Mesh; mats: THREE.Material[] } {
  const s = h / 18.2;
  const g = new THREE.Group();
  g.name = 'gouf_heat_sword';

  const bladeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff8c24'),
    transparent: true,
    opacity: reducedFlashing ? 0.56 : 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  // Heavy saber hilt & crossguard
  addPart(g, new THREE.CylinderGeometry(0.18 * s, 0.18 * s, 1.9 * s, 10), mats.innerFrame, 0, 0, -0.45 * s, Math.PI * 0.5);
  addPart(g, new THREE.BoxGeometry(0.82 * s, 0.32 * s, 0.36 * s), mats.brushedMetal, 0, 0, -1.4 * s);

  // Curved scimitar plasma blade
  const saberGeo = createBeveledPlateGeometry(
    [
      [0, 0.24 * s],
      [6.4 * s, 0.52 * s],
      [8.2 * s, 0.05 * s],
      [6.2 * s, -0.42 * s],
      [0, -0.24 * s],
    ],
    0.16 * s,
    0.03 * s,
    0.03 * s,
  );
  saberGeo.rotateY(Math.PI * 0.5);
  const heatBlade = addPart(g, saberGeo, bladeMat, 0, 0, -1.55 * s, 0, 0, 0, {
    castShadow: false,
    receiveShadow: false,
    name: 'gouf_heat_blade',
  });
  heatBlade.visible = false;

  return { bladeGroup: g, heatBlade, mats: [bladeMat] };
}

/** Builds the iconic Gouf diamond-curved left forearm shield. */
function buildGoufShield(mats: GundamMaterialSet, h: number): THREE.Group {
  const shield = new THREE.Group();
  shield.name = 'gouf_shield';
  const shH = h * 0.48;
  const shW = h * 0.21;
  const shD = h * 0.025;

  const rimPts: ReadonlyArray<readonly [number, number]> = [
    [0, shH * 0.52],
    [shW * 0.48, shH * 0.30],
    [shW * 0.52, -shH * 0.20],
    [0, -shH * 0.50],
    [-shW * 0.52, -shH * 0.20],
    [-shW * 0.48, shH * 0.30],
  ];
  addPart(shield, createBeveledPlateGeometry(rimPts, shD, shD * 0.28, shD * 0.28, 2), mats.armorSecondary, 0, 0, 0);

  const innerPts: ReadonlyArray<readonly [number, number]> = [
    [0, shH * 0.40],
    [shW * 0.36, shH * 0.22],
    [shW * 0.38, -shH * 0.16],
    [0, -shH * 0.39],
    [-shW * 0.38, -shH * 0.16],
    [-shW * 0.36, shH * 0.22],
  ];
  addPart(shield, createBeveledPlateGeometry(innerPts, shD * 0.72, shD * 0.18, shD * 0.18, 1), mats.armorPrimary, 0, 0, -shD * 0.45);
  // Central vertical spine ridge
  addPart(shield, new THREE.BoxGeometry(shW * 0.14, shH * 0.72, shD * 0.6), mats.brushedMetal, 0, 0, -shD * 0.85);
  // Forearm mount bracket
  addPart(shield, new THREE.BoxGeometry(shW * 0.30, shH * 0.18, shD * 1.4), mats.innerFrame, 0, 0.05 * shH, shD * 0.82);
  return shield;
}

/** Builds a spiked Zeon crescent shoulder pauldron (`3` bold conical spikes). */
function addSpikedPauldron(
  parent: THREE.Object3D,
  mats: GundamMaterialSet,
  side: -1 | 1,
  s: number,
  wideGouf: boolean,
): void {
  const rx = wideGouf ? 1.55 * s : 1.38 * s;
  const domeMat = wideGouf ? mats.armorPrimary : mats.armorPrimary;
  addPart(
    parent,
    new THREE.SphereGeometry(rx, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    domeMat,
    side * (wideGouf ? 0.48 * s : 0.35 * s),
    0.05 * s,
    0,
    0,
    0,
    -side * 0.32,
  );
  // Rim flange armor trim
  addPart(
    parent,
    new THREE.TorusGeometry(rx * 0.94, 0.16 * s, 8, 16),
    wideGouf ? mats.armorSecondary : mats.armorSecondary,
    side * (wideGouf ? 0.42 * s : 0.3 * s),
    -0.36 * s,
    0,
    Math.PI * 0.5,
    0,
    -side * 0.32,
  );
  // 3 unmistakable conical shoulder spikes with metal collar rings
  const spikeAngles: ReadonlyArray<readonly [number, number, number]> = wideGouf
    ? [
        [side * 1.35 * s, 1.35 * s, 0],
        [side * 2.15 * s, 0.25 * s, -0.7 * s],
        [side * 2.15 * s, 0.25 * s, 0.7 * s],
      ]
    : [
        [side * 1.05 * s, 1.25 * s, 0],
        [side * 1.85 * s, 0.22 * s, -0.62 * s],
        [side * 1.85 * s, 0.22 * s, 0.62 * s],
      ];
  const spikeLen = wideGouf ? 1.85 * s : 1.32 * s;
  const spikeRad = wideGouf ? 0.38 * s : 0.30 * s;
  for (const [sx, sy, sz] of spikeAngles) {
    const dir = new THREE.Vector3(sx - side * 0.3 * s, sy, sz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const spike = addPart(
      parent,
      new THREE.ConeGeometry(spikeRad, spikeLen, 10),
      wideGouf ? mats.brushedMetal : mats.armorPrimary,
      sx,
      sy,
      sz,
    );
    spike.quaternion.copy(q);
    const collar = addPart(
      parent,
      new THREE.CylinderGeometry(spikeRad * 1.08, spikeRad * 1.12, 0.16 * s, 10),
      mats.innerFrame,
      sx - dir.x * spikeLen * 0.45,
      sy - dir.y * spikeLen * 0.45,
      sz - dir.z * spikeLen * 0.45,
    );
    collar.quaternion.copy(q);
  }
}

function buildZeonCoreRig(
  unitDef: GundamUnitDef,
  variant: ZeonRigVariant,
  opts: ZeonRigBuildOptions = {},
): GundamArticulatedRig {
  const isChar = variant === 'char_zaku';
  const isGouf = variant === 'gouf';
  const h = unitDef.heightM;
  const s = h / 17.5;
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'heavy');
  const reduced = Boolean(opts.reducedFlashing);

  const primaryHex =
    opts.overridePrimaryHex ??
    (isChar ? '#d9665b' : isGouf ? '#3473c2' : '#658458');
  const secondaryHex =
    opts.overrideSecondaryHex ??
    (isChar ? '#8e2228' : isGouf ? '#1b3d6e' : '#2f412e');
  const accentHex =
    opts.overrideAccentHex ??
    (isChar ? '#f2c84b' : isGouf ? '#f28b30' : '#d95b43');
  const visorHex = opts.overrideVisorHex ?? (isChar ? '#ff4fc8' : '#ff4f9a');

  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: reduced,
    overridePrimaryHex: primaryHex,
    overrideSecondaryHex: secondaryHex,
    overrideAccentHex: accentHex,
    overrideVisorHex: visorHex,
    overrideYellowTrimHex: accentHex,
    thrusterColorHex: isChar ? '#ff84a8' : '#ffaa5e',
  });

  const extraMats: THREE.Material[] = [];
  const thrusterPlumes: THREE.Mesh[] = [];
  const saberBlades: THREE.Mesh[] = [];

  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;

  // ── Pelvis & Rounded Skirt Armor ───────────────────────────────────────────
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, m.hipY, 0);
  root.add(pelvis);

  const crotchH = m.waistY - m.hipY;
  addJointDrum(pelvis, mats.innerFrame, 0.45 * s, m.hipHalfSpan * 2.1, 0, 0, 0, 'x');
  // Thick rounded Zeon waist drum
  addPart(
    pelvis,
    new THREE.CylinderGeometry(m.torsoWidth * 0.44, m.torsoWidth * 0.48, crotchH * 1.15, 16),
    mats.armorPrimary,
    0,
    crotchH * 0.65,
    0,
  );
  // Central vertical codpiece housing
  addPart(pelvis, new THREE.BoxGeometry(1.18 * s, crotchH * 1.45, 2.55 * s), mats.armorSecondary, 0, crotchH * 0.35, -0.05 * s);

  const frontSkirtL = new THREE.Group();
  frontSkirtL.position.set(-m.hipHalfSpan * 0.96, crotchH * 0.65, -1.25 * s);
  pelvis.add(frontSkirtL);
  const skirtGeo = createBeveledPlateGeometry(
    [
      [-0.88 * s, 0],
      [0.82 * s, 0],
      [0.98 * s, -1.85 * s],
      [-0.98 * s, -1.85 * s],
    ],
    0.32 * s,
    0.05 * s,
    0.05 * s,
  );
  addPart(frontSkirtL, skirtGeo, mats.armorPrimary, 0, 0, 0, -0.18);

  const frontSkirtR = new THREE.Group();
  frontSkirtR.position.set(m.hipHalfSpan * 0.96, crotchH * 0.65, -1.25 * s);
  pelvis.add(frontSkirtR);
  addPart(frontSkirtR, skirtGeo.clone(), mats.armorPrimary, 0, 0, 0, -0.18);

  // Curved side & rear skirt plates
  for (const side of [-1, 1] as const) {
    addPart(pelvis, new THREE.BoxGeometry(0.38 * s, 1.75 * s, 1.95 * s), mats.armorPrimary, side * m.torsoWidth * 0.48, -0.1 * s, 0, 0, 0, side * 0.14);
    addPart(pelvis, new THREE.BoxGeometry(1.65 * s, 1.8 * s, 0.36 * s), mats.armorPrimary, side * m.hipHalfSpan * 0.95, -0.12 * s, 1.28 * s, 0.18);
  }

  // ── Torso Socket ───────────────────────────────────────────────────────────
  const torso = new THREE.Group();
  torso.name = 'torso';
  torso.position.set(0, crotchH, 0);
  pelvis.add(torso);
  const torsoSocket = createSocketGroup('torso', unitDef.sockets.torso, torso);

  const absH = m.chestBaseY - m.waistY;
  const chestH = m.neckY - m.chestBaseY;

  // Tapered armored belly core
  addPart(
    torsoSocket,
    new THREE.CylinderGeometry(m.torsoWidth * 0.36, m.torsoWidth * 0.32, absH * 1.25, 14),
    mats.armorSecondary,
    0,
    absH * 0.5,
    0,
  );
  // Iconic ribbed waist power conduits looping from front belt to rear backpack!
  for (const side of [-1, 1] as const) {
    const cablePts: ReadonlyArray<readonly [number, number, number]> = [
      [side * 0.55 * s, absH * 0.48, -m.torsoDepth * 0.48],
      [side * m.torsoWidth * 0.44, absH * 0.52, -m.torsoDepth * 0.25],
      [side * m.torsoWidth * 0.48, absH * 0.62, m.torsoDepth * 0.28],
      [side * 0.85 * s, absH + chestH * 0.28, m.torsoDepth * 0.55],
    ];
    addPowerConduit(torsoSocket, mats.conduitRubber, cablePts, 0.20 * s);
    addConduitRings(torsoSocket, mats.armorPrimary, cablePts, 0.26 * s, 5);
  }

  // Heavy beveled barrel chest (deep Zeon dark green / crimson / navy)
  const chestGeo = createBeveledPlateGeometry(
    [
      [-m.torsoWidth * 0.48, chestH * 0.08],
      [m.torsoWidth * 0.48, chestH * 0.08],
      [m.torsoWidth * 0.56, chestH * 0.72],
      [m.torsoWidth * 0.40, chestH * 1.0],
      [-m.torsoWidth * 0.40, chestH * 1.0],
      [-m.torsoWidth * 0.56, chestH * 0.72],
    ],
    m.torsoDepth * 1.04,
    0.10 * s,
    0.10 * s,
    2,
  );
  addPart(torsoSocket, chestGeo, mats.armorSecondary, 0, absH, 0);

  // Angled dark central cockpit hatch & twin Zeon chest intake grilles
  addPart(
    torsoSocket,
    new THREE.BoxGeometry(m.torsoWidth * 0.28, chestH * 0.84, m.torsoDepth * 0.36),
    mats.innerFrame,
    0,
    absH + chestH * 0.46,
    -m.torsoDepth * 0.56,
    -0.08,
  );
  // Subtle commander crest accent strip on Char / Gouf chest
  if (isChar || isGouf) {
    addPart(
      torsoSocket,
      new THREE.BoxGeometry(m.torsoWidth * 0.22, 0.22 * s, 0.16 * s),
      mats.armorAccent,
      0,
      absH + chestH * 0.78,
      -m.torsoDepth * 0.72,
    );
  }
  for (const side of [-1, 1] as const) {
    addPart(
      torsoSocket,
      new THREE.BoxGeometry(1.05 * s, 0.68 * s, 0.26 * s),
      mats.innerFrame,
      side * m.torsoWidth * 0.30,
      absH + chestH * 0.52,
      -m.torsoDepth * 0.55,
      -0.06,
    );
  }

  // Cockpit eye anchor inside torso facing `-Z`
  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.name = 'cockpit_eye_anchor';
  cockpitEyeAnchor.position.set(0, absH + chestH * 0.50, -m.torsoDepth * 0.74);
  torso.add(cockpitEyeAnchor);

  // ── Backpack Socket (Char gets upgraded 4-nozzle high-mobility pack!) ──────
  const backpack = new THREE.Group();
  backpack.name = 'backpack';
  backpack.position.set(0, absH + chestH * 0.56, m.torsoDepth * 0.54);
  torso.add(backpack);
  const backpackSocket = createSocketGroup('backpack', unitDef.sockets.backpack, backpack);

  addPart(
    backpackSocket,
    new THREE.BoxGeometry(m.torsoWidth * (isChar ? 0.66 : 0.56), chestH * (isChar ? 1.04 : 0.90), 1.35 * s),
    mats.innerFrame,
    0,
    0,
    0.66 * s,
  );
  addPart(
    backpackSocket,
    new THREE.BoxGeometry(m.torsoWidth * 0.44, chestH * 0.58, 0.32 * s),
    mats.brushedMetal,
    0,
    0.08 * s,
    1.36 * s,
  );

  // Vernier bells & warm additive plumes (Char = 4 high-mobility bells; Zaku II / Gouf = 2)
  const bellGeo = createVernierBellGeometry(0.32 * s, 0.58 * s, 1.02 * s);
  const plumeGeo = createPlumeConeGeometry(0.38 * s, isChar ? 3.6 * s : 2.8 * s);
  const nozzleCoords: ReadonlyArray<readonly [number, number, number]> = isChar
    ? [
        [-1.08 * s, -0.95 * s, 0.72 * s],
        [1.08 * s, -0.95 * s, 0.72 * s],
        [-0.58 * s, -1.18 * s, 1.18 * s],
        [0.58 * s, -1.18 * s, 1.18 * s],
      ]
    : [
        [-0.86 * s, -0.98 * s, 0.72 * s],
        [0.86 * s, -0.98 * s, 0.72 * s],
      ];
  nozzleCoords.forEach(([bx, by, bz], idx) => {
    addPart(backpackSocket, bellGeo.clone(), mats.thrusterNozzle, bx, by, bz, 0.36);
    const plume = addPart(
      backpackSocket,
      plumeGeo.clone(),
      mats.thrusterPlume,
      bx,
      by - 0.38 * s,
      bz + 0.24 * s,
      0.36,
      0,
      0,
      { castShadow: false, receiveShadow: false, name: `thruster_plume_${idx}` },
    );
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  });

  // ── Neck & Domed Mono-Eye Head Socket ──────────────────────────────────────
  const neck = new THREE.Group();
  neck.position.set(0, absH + chestH, 0);
  torso.add(neck);
  addJointDrum(neck, mats.innerFrame, 0.52 * s, m.proportions.neckH * h * 1.4, 0, m.proportions.neckH * h * 0.5, 0, 'y');

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, m.proportions.neckH * h + m.proportions.headH * h * 0.45, 0);
  neck.add(head);
  const headSocket = createSocketGroup('head', unitDef.sockets.head, head);

  const hh = m.proportions.headH * h;
  // Iconic rounded Zaku dome helmet
  addPart(headSocket, new THREE.SphereGeometry(hh * 0.44, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.armorPrimary, 0, hh * 0.04, 0);
  // Lower helmet flange collar
  addPart(headSocket, new THREE.CylinderGeometry(hh * 0.43, hh * 0.48, hh * 0.14, 16), mats.armorPrimary, 0, -hh * 0.28, 0);
  // Dark circular mono-eye rail slit
  addPart(headSocket, new THREE.CylinderGeometry(hh * 0.37, hh * 0.37, hh * 0.26, 16), mats.conduitRubber, 0, hh * 0.01, -0.02 * s);
  // Vertical center nose strut dividing the mono-eye rail
  addPart(headSocket, new THREE.BoxGeometry(0.14 * s, hh * 0.32, 0.24 * s), mats.armorPrimary, 0, hh * 0.02, -hh * 0.36);

  // Articulated glowing mono-eye track pivot (rotates around Y to scan targets!)
  const monoEyeTrack = new THREE.Group();
  monoEyeTrack.name = 'mono_eye_track';
  monoEyeTrack.position.set(0, hh * 0.02, 0);
  headSocket.add(monoEyeTrack);
  addPart(
    monoEyeTrack,
    new THREE.SphereGeometry(hh * 0.13, 12, 10),
    mats.sensorGlow,
    0,
    0,
    -hh * 0.36,
    0,
    0,
    0,
    { castShadow: false, name: 'mono_eye_lens' },
  );

  // Characteristic Zaku respirator snout protruding forward
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.30, hh * 0.22, hh * 0.40), mats.armorPrimary, 0, -hh * 0.18, -hh * 0.38, 0.08);
  addPart(headSocket, new THREE.BoxGeometry(hh * 0.24, hh * 0.12, 0.14 * s), mats.innerFrame, 0, -hh * 0.18, -hh * 0.56);

  // Twin curved cheek power conduits wrapping around the skull
  for (const side of [-1, 1] as const) {
    const headCable: ReadonlyArray<readonly [number, number, number]> = [
      [side * hh * 0.18, -hh * 0.19, -hh * 0.44],
      [side * hh * 0.46, -hh * 0.18, -hh * 0.10],
      [side * hh * 0.42, -hh * 0.16, hh * 0.38],
      [0, -hh * 0.15, hh * 0.46],
    ];
    addPowerConduit(headSocket, mats.conduitRubber, headCable, 0.085 * hh, 12);
    addConduitRings(headSocket, mats.armorPrimary, headCable, 0.115 * hh, 4);
  }

  // Commander Blade Antenna (Char's Zaku II sweeping horn / Gouf curved fin!)
  if (isChar || isGouf) {
    const finGeo = createBeveledPlateGeometry(
      isGouf
        ? [
            [0, 0],
            [0.24 * s, 1.85 * s],
            [0.85 * s, 2.55 * s],
            [0.62 * s, 1.55 * s],
            [0.22 * s, 0],
          ]
        : [
            [0, 0],
            [0.20 * s, 2.15 * s],
            [0.72 * s, 2.85 * s],
            [0.48 * s, 1.45 * s],
            [0.24 * s, 0],
          ],
      0.10 * s,
      0.02 * s,
      0.02 * s,
    );
    finGeo.rotateY(Math.PI * 0.5);
    addPart(
      headSocket,
      finGeo,
      isChar ? mats.armorPrimary : mats.armorAccent,
      0,
      hh * 0.40,
      -hh * 0.24,
      -0.34,
    );
  }

  // ── Arms (Iconic Asymmetry: Zaku Spiked L + Shield R | Gouf Twin Spikes!) ──
  const buildZeonArm = (side: -1 | 1, socketSlot: GundamSocketSlot, partId: string) => {
    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? 'left_shoulder' : 'right_shoulder';
    shoulder.position.set(side * m.shoulderHalfSpan, absH + chestH * 0.78, 0);
    torso.add(shoulder);

    addJointDrum(shoulder, mats.innerFrame, 0.46 * s, 0.96 * s, -side * 0.38 * s, 0, 0, 'x');

    if (isGouf || side < 0) {
      addSpikedPauldron(shoulder, mats, side, s, isGouf);
    } else {
      // Iconic Zaku II heavy rectangular right shoulder shield slab!
      addPart(shoulder, new THREE.BoxGeometry(0.46 * s, 3.25 * s, 2.38 * s), mats.armorPrimary, 1.25 * s, -0.55 * s, 0, 0, 0, -0.10);
      addPart(shoulder, new THREE.BoxGeometry(0.50 * s, 0.42 * s, 2.42 * s), mats.innerFrame, 1.25 * s, 0.92 * s, 0, 0, 0, -0.10);
      if (isChar) {
        // Gold commander stripe decal on Char's right shoulder shield
        addPart(shoulder, new THREE.BoxGeometry(0.52 * s, 0.22 * s, 2.24 * s), mats.armorAccent, 1.28 * s, -0.95 * s, 0, 0, 0, -0.10);
      }
      addPart(shoulder, new THREE.BoxGeometry(0.55 * s, 0.55 * s, 1.1 * s), mats.innerFrame, 0.85 * s, 0.28 * s, 0);
    }

    const arm = new THREE.Group();
    arm.position.set(side * 0.32 * s, -0.34 * s, 0);
    shoulder.add(arm);
    const armSocket = createSocketGroup(socketSlot, partId, arm);

    // Cylindrical heavy Zeon upper arm sleeve
    addPart(
      armSocket,
      new THREE.CylinderGeometry(0.68 * s, 0.64 * s, m.upperArmLen * 0.88, 12),
      mats.armorPrimary,
      0,
      -m.upperArmLen * 0.46,
      0,
    );

    const elbow = new THREE.Group();
    elbow.name = side < 0 ? 'left_elbow' : 'right_elbow';
    elbow.position.set(0, -m.upperArmLen * 0.94, 0);
    arm.add(elbow);
    addJointDrum(elbow, mats.innerFrame, 0.50 * s, 1.26 * s, 0, 0, 0, 'x');
    addJointDrum(elbow, mats.brushedMetal, 0.24 * s, 1.32 * s, 0, 0, 0, 'x');

    // Heavy forearm armor cuff
    addPart(
      elbow,
      new THREE.CylinderGeometry(0.76 * s, 0.68 * s, m.forearmLen * 0.82, 12),
      isGouf ? mats.armorPrimary : mats.armorPrimary,
      0,
      -m.forearmLen * 0.46,
      0,
    );

    const hand = new THREE.Group();
    hand.position.set(0, -m.forearmLen * 0.94, 0);
    elbow.add(hand);

    if (isGouf && side < 0) {
      // Iconic Gouf 5-Barrel Finger Vulcan gauntlet!
      addPart(hand, new THREE.BoxGeometry(1.18 * s, 0.96 * s, 1.18 * s), mats.armorSecondary, 0, -0.32 * s, 0);
      for (let b = 0; b < 5; b++) {
        const bx = (b - 2) * 0.20 * s;
        addPart(
          hand,
          new THREE.CylinderGeometry(0.08 * s, 0.08 * s, 0.92 * s, 8),
          mats.brushedMetal,
          bx,
          -0.88 * s,
          -0.18 * s,
          0.12,
        );
      }
    } else {
      addPart(hand, new THREE.BoxGeometry(0.96 * s, 0.82 * s, 1.02 * s), mats.innerFrame, 0, -0.36 * s, 0);
    }

    return { shoulder, arm, elbow, hand };
  };

  const left = buildZeonArm(-1, 'left_arm', unitDef.sockets.leftArm);
  const right = buildZeonArm(1, 'right_arm', unitDef.sockets.rightArm);

  // ── Shield Mount (Gouf forearm diamond shield; Zaku shoulder shield already built!) ──
  const shieldMount = new THREE.Group();
  shieldMount.name = 'shield_mount';
  shieldMount.position.set(-1.05 * s, -m.forearmLen * 0.36, -0.05 * s);
  shieldMount.rotation.set(0, Math.PI * 0.5, 0);
  left.elbow.add(shieldMount);
  const shieldSocket = createSocketGroup('shield', isGouf ? 'gouf_shield' : `${variant}_shoulder_shield`, shieldMount);
  if (isGouf && opts.includeShield !== false) {
    shieldSocket.add(buildGoufShield(mats, h));
  }

  // ── Left Weapon Mount (Heat Hawk / Gouf Heat Sword) ────────────────────────
  const leftWeaponMount = new THREE.Group();
  leftWeaponMount.name = 'left_weapon_mount';
  leftWeaponMount.position.set(0, -0.34 * s, 0);
  left.hand.add(leftWeaponMount);
  const leftWeaponSocket = createSocketGroup('left_weapon', isGouf ? 'heat_sword' : 'heat_hawk', leftWeaponMount);
  const melee = isGouf
    ? buildGoufHeatSword(mats, h, reduced)
    : buildHeatHawk(mats, h, reduced);
  extraMats.push(...melee.mats);
  saberBlades.push(melee.heatBlade);
  leftWeaponSocket.add(melee.bladeGroup);

  // ── Right Weapon Mount (120mm Drum MG / Zaku Bazooka) ──────────────────────
  const rightWeaponMount = new THREE.Group();
  rightWeaponMount.name = 'right_weapon_mount';
  rightWeaponMount.position.set(0, -0.34 * s, 0);
  right.hand.add(rightWeaponMount);

  const chosenWeapon = opts.primaryWeaponKind ?? (isChar ? 'zaku_bazooka' : 'zaku_machine_gun');
  const rightWeaponSocket = createSocketGroup('right_weapon', chosenWeapon, rightWeaponMount);
  const weaponBuilt =
    chosenWeapon === 'zaku_bazooka'
      ? buildZakuBazooka(mats, h)
      : buildZakuMachineGun(mats, h);
  rightWeaponSocket.add(weaponBuilt.group);

  // Gouf coiled Heat Rod cuff on right forearm
  if (isGouf) {
    addPart(right.elbow, new THREE.CylinderGeometry(0.46 * s, 0.46 * s, 0.85 * s, 12), mats.conduitRubber, 0.62 * s, -m.forearmLen * 0.65, 0, Math.PI * 0.5);
    addPart(right.elbow, new THREE.TorusGeometry(0.32 * s, 0.08 * s, 6, 12), mats.brushedMetal, 0.88 * s, -m.forearmLen * 0.65, 0, 0, Math.PI * 0.5);
  }

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'muzzle_anchor';
  muzzleAnchor.position.copy(weaponBuilt.muzzleOffset);
  rightWeaponMount.add(muzzleAnchor);

  // Neutral firing-ready pose
  right.shoulder.rotation.set(0.30, 0, -0.10);
  right.elbow.rotation.set(-0.90, 0, 0);
  left.shoulder.rotation.set(0.14, 0, 0.16);
  left.elbow.rotation.set(-0.56, 0, 0);

  // ── Legs (Heavy Bell-Bottom Calves & Curved Calf Power Cables, y = 0!) ────
  const legsSocketRoot = new THREE.Group();
  legsSocketRoot.name = 'legs_root';
  root.add(legsSocketRoot);
  createSocketGroup('legs', unitDef.sockets.legs, legsSocketRoot);

  const buildZeonLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.name = side < 0 ? 'left_hip' : 'right_hip';
    hip.position.set(side * m.hipHalfSpan, m.hipY, 0);
    root.add(hip);

    // Thick rounded Zaku thigh armor
    addPart(
      hip,
      new THREE.CylinderGeometry(0.96 * s, 0.90 * s, m.thighLen * 0.92, 14),
      mats.armorPrimary,
      0,
      -m.thighLen * 0.46,
      0,
    );

    const knee = new THREE.Group();
    knee.name = side < 0 ? 'left_knee' : 'right_knee';
    knee.position.set(0, -m.thighLen, 0);
    hip.add(knee);

    addJointDrum(knee, mats.innerFrame, 0.62 * s, 1.56 * s, 0, 0, 0, 'x');
    // Armored rounded knee cap
    addPart(knee, new THREE.BoxGeometry(1.22 * s, 1.28 * s, 0.65 * s), mats.armorSecondary, 0, 0.22 * s, -0.92 * s, -0.12);

    // Flared Zeon bell-bottom shin armor
    addPart(
      knee,
      new THREE.CylinderGeometry(0.95 * s, 1.48 * s, m.shinLen * 0.94, 16),
      mats.armorPrimary,
      0,
      -m.shinLen * 0.48,
      0.08 * s,
    );

    // Curved rear calf power cable looping from knee back down to ankle!
    const legCable: ReadonlyArray<readonly [number, number, number]> = [
      [0, -0.2 * s, 0.95 * s],
      [side * 0.36 * s, -m.shinLen * 0.36, 1.42 * s],
      [side * 0.28 * s, -m.shinLen * 0.72, 1.38 * s],
      [0, -m.shinLen * 0.92, 0.98 * s],
    ];
    addPowerConduit(knee, mats.conduitRubber, legCable, 0.16 * s, 12);
    addConduitRings(knee, mats.armorPrimary, legCable, 0.21 * s, 4);

    // Grounded heavy Zeon ankle & curved boot (bottom strictly flush at y = 0!)
    const ankle = new THREE.Group();
    ankle.name = side < 0 ? 'left_ankle' : 'right_ankle';
    ankle.position.set(0, -m.shinLen, 0);
    knee.add(ankle);

    // Flared ankle bell skirt
    addPart(ankle, new THREE.CylinderGeometry(1.18 * s, 1.42 * s, 0.95 * s, 14), mats.armorPrimary, 0, 0.42 * s, 0);
    // Sole slab resting strictly at y = -m.footH (world y = 0!)
    addPart(
      ankle,
      new THREE.BoxGeometry(2.12 * s, m.footH * 0.56, 3.25 * s),
      mats.armorSecondary,
      0,
      -m.footH + m.footH * 0.28,
      -0.32 * s,
    );
    // Upper rounded armored toe dome
    addPart(
      ankle,
      new THREE.BoxGeometry(1.66 * s, m.footH * 0.48, 2.52 * s),
      mats.armorPrimary,
      0,
      -m.footH * 0.22,
      -0.25 * s,
      0.12,
    );
    // Dark front bumper toe pad
    addPart(ankle, new THREE.BoxGeometry(1.78 * s, m.footH * 0.22, 0.88 * s), mats.conduitRubber, 0, -m.footH * 0.88, -1.42 * s);

    return { hip, knee, ankle };
  };

  const leftLeg = buildZeonLeg(-1);
  const rightLeg = buildZeonLeg(1);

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
    monoEyeTrack,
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

/** Builds the mass-produced MS-06F Zaku II rig. */
export function buildZakuIIRig(
  unitDef: GundamUnitDef,
  opts: ZeonRigBuildOptions = {},
): GundamArticulatedRig {
  return buildZeonCoreRig(unitDef, 'zaku_ii', opts);
}

/** Builds Char Aznable's high-mobility MS-06S Zaku II rig ("The Red Comet"). */
export function buildCharZakuRig(
  unitDef: GundamUnitDef,
  opts: ZeonRigBuildOptions = {},
): GundamArticulatedRig {
  return buildZeonCoreRig(unitDef, 'char_zaku', opts);
}

/** Builds Ramba Ral's cobalt MS-07B Gouf rig. */
export function buildGoufRig(
  unitDef: GundamUnitDef,
  opts: ZeonRigBuildOptions = {},
): GundamArticulatedRig {
  return buildZeonCoreRig(unitDef, 'gouf', opts);
}
