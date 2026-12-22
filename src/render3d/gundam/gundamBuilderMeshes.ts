/**
 * Project G-COMMAND (Mobile Suit Command) — Procedural Builder Part Assemblies
 * (`src/render3d/gundam/gundamBuilderMeshes.ts`)
 *
 * Sculpted multi-part Gunpla accessory groups (6–18 beveled/lathed sub-meshes each)
 * for all 8 `GundamBuilderVisualKind`s from `src/gundam/gundamMeta.ts`.
 *
 * Every mesh inherits the host rig's PBR `GundamMaterialSet` (panel-line bump/color,
 * inner-frame satin gunmetal, brushed titanium, clearcoat optics, caution decals)
 * so custom 4-channel paint schemes apply seamlessly across the entire Gunpla build.
 */

import * as THREE from 'three';
import type { GundamBuilderPartDef } from '../../gundam/gundamMeta.ts';
import type { GundamMaterialSet } from './gundamMaterials.ts';
import {
  addJointDrum,
  addPart,
  createBeveledPlateGeometry,
  createPlumeConeGeometry,
  createVernierBellGeometry,
} from './gundamRigBuilderShared.ts';

export interface BuiltBuilderPart {
  readonly group: THREE.Group;
  readonly thrusterPlumes: THREE.Mesh[];
  readonly extraMaterials: THREE.Material[];
}

function tagBuilderSubtree(root: THREE.Group, partId: string): void {
  root.userData.isBuilderPart = true;
  root.userData.builderPartId = partId;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.userData.isBuilderPart = true;
    }
  });
}

function buildWingBinder(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_wing_binder';
  const plumes: THREE.Mesh[] = [];

  // Central dorsal gimbal bridge connecting cleanly into backpack housing
  addPart(g, new THREE.BoxGeometry(2.2, 0.9, 0.95), mats.innerFrame, 0, 0.1, 0.15);
  addJointDrum(g, mats.brushedMetal, 0.34, 2.55, 0, 0.25, 0.2, 'x');

  // Swept symmetric high-G wing binders (left & right)
  for (const side of [-1, 1] as const) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 1.15, 0.3, 0.35);
    wingPivot.rotation.set(0.18, -side * 0.24, side * 0.22);
    g.add(wingPivot);

    // Armored primary upper swept foil
    const mainPts: ReadonlyArray<readonly [number, number]> = [
      [0, 0.65],
      [side * 1.25, 1.85],
      [side * 4.85, 3.05],
      [side * 5.25, 2.35],
      [side * 3.15, 0.55],
      [side * 0.4, -0.45],
    ];
    const mainGeo = createBeveledPlateGeometry(mainPts, 0.36, 0.06, 0.06, 2);
    addPart(wingPivot, mainGeo, mats.armorPrimary, 0, 0, 0);

    // Secondary darker inner leading-edge armor plate
    const leadPts: ReadonlyArray<readonly [number, number]> = [
      [side * 0.3, 0.95],
      [side * 1.4, 2.0],
      [side * 4.45, 2.95],
      [side * 3.7, 1.95],
      [side * 1.25, 0.9],
    ];
    const leadGeo = createBeveledPlateGeometry(leadPts, 0.48, 0.05, 0.05, 1);
    addPart(wingPivot, leadGeo, mats.armorSecondary, 0, 0.06, -0.04);

    // Accent racing stripe blade along mid-chord
    const stripeGeo = createBeveledPlateGeometry(
      [
        [side * 1.5, 1.15],
        [side * 3.9, 2.05],
        [side * 4.05, 1.72],
        [side * 1.65, 0.85],
      ],
      0.52,
      0.02,
      0.02,
      1,
    );
    addPart(wingPivot, stripeGeo, mats.armorAccent, 0, 0.0, 0);

    // Lower auxiliary sub-flap feather
    const flapGeo = createBeveledPlateGeometry(
      [
        [side * 0.35, -0.15],
        [side * 2.8, 0.15],
        [side * 3.65, -0.55],
        [side * 1.15, -0.95],
      ],
      0.26,
      0.04,
      0.04,
      1,
    );
    addPart(wingPivot, flapGeo, mats.armorPrimary, 0, -0.18, 0.14, -0.12);

    // Gunmetal hydraulic hinge strut + dual vernier nozzle bells
    addPart(wingPivot, new THREE.BoxGeometry(1.8, 0.24, 0.24), mats.innerFrame, side * 1.1, 0.1, 0.32, 0, 0, side * 0.24);
    for (const vx of [1.25, 2.65]) {
      const nozzle = addPart(
        wingPivot,
        createVernierBellGeometry(0.28, 0.42, 0.65, 12),
        mats.thrusterNozzle,
        side * vx,
        -0.42 + vx * 0.1,
        0.28,
        0.35,
        0,
        side * 0.12,
      );
      const plume = addPart(
        nozzle,
        createPlumeConeGeometry(0.28, 1.6),
        mats.thrusterPlume,
        0,
        -0.34,
        0,
        0,
        0,
        0,
        { castShadow: false, receiveShadow: false },
      );
      plume.scale.set(0.85, 0.45, 0.85);
      plumes.push(plume);
    }

    // Wingtip glowing sensor beacon
    addPart(
      wingPivot,
      new THREE.BoxGeometry(0.28, 0.14, 0.28),
      mats.sensorGlow,
      side * 4.95,
      2.68,
      0,
      0,
      0,
      0,
      { castShadow: false },
    );
  }

  return { group: g, thrusterPlumes: plumes, extraMaterials: [] };
}

function buildMissilePod(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_missile_pod';

  // Articulated shoulder mounting bracket
  addPart(g, new THREE.BoxGeometry(0.8, 0.55, 1.1), mats.innerFrame, -0.35, -0.25, 0.1);
  addJointDrum(g, mats.brushedMetal, 0.22, 0.9, 0, -0.1, 0.1, 'z');

  // Chamfered armored outer launcher box
  const boxGeo = createBeveledPlateGeometry(
    [
      [-1.12, 0.88],
      [1.12, 0.88],
      [1.26, 0.64],
      [1.26, -0.64],
      [1.12, -0.88],
      [-1.12, -0.88],
      [-1.26, -0.64],
      [-1.26, 0.64],
    ],
    2.15,
    0.07,
    0.07,
    2,
  );
  addPart(g, boxGeo, mats.armorSecondary, 0.25, 0.58, 0.05);

  // Top & side armor accent cowls
  addPart(g, new THREE.BoxGeometry(2.35, 0.24, 1.95), mats.armorPrimary, 0.25, 1.48, 0.08);
  addPart(g, new THREE.BoxGeometry(0.2, 1.42, 1.65), mats.armorAccent, 1.5, 0.58, 0.05);

  // Recessed dark front launch baffle
  addPart(g, new THREE.BoxGeometry(2.15, 1.42, 0.18), mats.innerFrame, 0.25, 0.58, -1.0);

  // 6 individual launch tubes with glowing/colored warhead nose cones
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const tx = -0.45 + col * 0.7;
      const ty = 0.25 + row * 0.65;
      addPart(
        g,
        new THREE.CylinderGeometry(0.25, 0.25, 0.28, 12),
        mats.brushedMetal,
        tx,
        ty,
        -1.08,
        Math.PI * 0.5,
      );
      addPart(
        g,
        new THREE.ConeGeometry(0.19, 0.34, 10),
        mats.armorAccent,
        tx,
        ty,
        -1.22,
        -Math.PI * 0.5,
      );
    }
  }

  // Rear exhaust blast doors + caution decal stripe
  addPart(g, new THREE.BoxGeometry(2.1, 1.38, 0.16), mats.innerFrame, 0.25, 0.58, 1.16);
  addPart(
    g,
    new THREE.PlaneGeometry(1.75, 0.2),
    mats.warningDecal,
    0.25,
    -0.25,
    -1.15,
    0,
    Math.PI,
    0,
    { castShadow: false },
  );

  // Compact side optical rangefinder pod
  addPart(g, new THREE.BoxGeometry(0.32, 0.34, 0.9), mats.innerFrame, -1.08, 1.12, -0.48);
  addPart(g, new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), mats.visorGlass, -1.08, 1.12, -0.95, Math.PI * 0.5);

  return { group: g, thrusterPlumes: [], extraMaterials: [] };
}

function buildRadome(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_radome';

  // Elevated mast pylon & armored rotary collar
  addPart(g, new THREE.BoxGeometry(0.76, 1.35, 0.78), mats.innerFrame, 0, 0.35, 0.12);
  addPart(g, new THREE.CylinderGeometry(0.56, 0.68, 0.42, 16), mats.armorSecondary, 0, 1.12, 0.12);
  addPart(g, new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), mats.brushedMetal, 0, 1.4, 0.12);

  // Parabolic Minovsky dish via LatheGeometry facing forward-up
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 1.72, -0.05);
  dishPivot.rotation.set(-0.22, 0.25, 0);
  g.add(dishPivot);

  const dishProfile = [
    new THREE.Vector2(0.05, -0.24),
    new THREE.Vector2(0.55, -0.18),
    new THREE.Vector2(1.15, 0.02),
    new THREE.Vector2(1.62, 0.34),
    new THREE.Vector2(1.76, 0.46),
    new THREE.Vector2(1.76, 0.36),
    new THREE.Vector2(1.22, -0.12),
    new THREE.Vector2(0.55, -0.34),
    new THREE.Vector2(0.05, -0.38),
  ];
  const dishGeo = new THREE.LatheGeometry(dishProfile, 24);
  dishGeo.rotateX(-Math.PI * 0.5);
  dishGeo.computeVertexNormals();
  addPart(dishPivot, dishGeo, mats.armorPrimary, 0, 0, 0);

  // Outer armored rim ring + 3 radial feed-horn struts
  addPart(dishPivot, new THREE.TorusGeometry(1.7, 0.09, 8, 24), mats.armorSecondary, 0, 0, -0.4);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI * 0.5;
    const strut = addPart(
      dishPivot,
      new THREE.CylinderGeometry(0.045, 0.055, 1.65, 8),
      mats.brushedMetal,
      Math.cos(a) * 0.85,
      Math.sin(a) * 0.85,
      -0.82,
      0,
      0,
      0,
    );
    strut.lookAt(0, 0, -1.55);
    strut.rotateX(Math.PI * 0.5);
  }

  // Central feed horn + glowing Minovsky optical beacon
  addPart(dishPivot, new THREE.CylinderGeometry(0.24, 0.14, 0.52, 12), mats.innerFrame, 0, 0, -1.28, Math.PI * 0.5);
  addPart(dishPivot, new THREE.SphereGeometry(0.18, 12, 10), mats.sensorGlow, 0, 0, -1.58, 0, 0, 0, { castShadow: false });

  // Twin side telemetry whip antennas
  for (const ax of [-0.55, 0.55]) {
    addPart(g, new THREE.CylinderGeometry(0.03, 0.05, 1.85, 6), mats.brushedMetal, ax, 2.05, 0.45, -0.14, 0, -ax * 0.18);
  }

  return { group: g, thrusterPlumes: [], extraMaterials: [] };
}

function buildFuelTanks(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_fuel_tanks';

  // Central heavy mounting crossbar
  addPart(g, new THREE.BoxGeometry(3.2, 0.58, 0.86), mats.innerFrame, 0, 0.15, 0.25);

  for (const side of [-1, 1] as const) {
    const tank = new THREE.Group();
    tank.position.set(side * 1.48, -0.65, 1.35);
    tank.rotation.set(0.42, -side * 0.1, side * 0.12);
    g.add(tank);

    // Tapered cylindrical main propellant body
    addPart(tank, new THREE.CylinderGeometry(0.68, 0.56, 5.2, 18), mats.armorPrimary, 0, -1.2, 0);
    // Hemispherical top & bottom pressure domes
    addPart(tank, new THREE.SphereGeometry(0.68, 16, 12), mats.armorPrimary, 0, 1.4, 0);
    addPart(tank, new THREE.SphereGeometry(0.56, 16, 12), mats.armorSecondary, 0, -3.8, 0);

    // 3 clamped dark gunmetal collar straps + caution band
    for (const ry of [0.85, -1.0, -2.9]) {
      addPart(tank, new THREE.TorusGeometry(0.64, 0.06, 8, 18), mats.innerFrame, 0, ry, 0, Math.PI * 0.5);
    }
    addPart(tank, new THREE.CylinderGeometry(0.67, 0.66, 0.34, 18), mats.armorAccent, 0, 0.25, 0);

    // Brushed titanium tail purge nozzle
    addPart(
      tank,
      createVernierBellGeometry(0.24, 0.34, 0.52, 10),
      mats.brushedMetal,
      0,
      -4.48,
      0,
    );

    // Flexible rubber propellant feed hose linking back into dorsal manifold
    addPart(tank, new THREE.CylinderGeometry(0.11, 0.11, 1.65, 8), mats.conduitRubber, -side * 0.36, 1.45, -0.65, 0.85);
  }

  return { group: g, thrusterPlumes: [], extraMaterials: [] };
}

function buildVulcanPod(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_vulcan_pod';

  // Gimbal neck bracket
  addPart(g, new THREE.BoxGeometry(0.75, 0.68, 0.85), mats.innerFrame, 0.2, -0.1, 0.15);
  // Armored turret cowl
  const bodyGeo = createBeveledPlateGeometry(
    [
      [-0.78, 0.65],
      [0.82, 0.65],
      [0.98, 0.35],
      [0.98, -0.45],
      [0.72, -0.62],
      [-0.72, -0.62],
      [-0.95, -0.35],
      [-0.95, 0.35],
    ],
    1.85,
    0.05,
    0.05,
    1,
  );
  addPart(g, bodyGeo, mats.armorSecondary, 0, 0.58, -0.1);

  // Side cylindrical ammo drum magazine
  addPart(g, new THREE.CylinderGeometry(0.58, 0.58, 0.62, 16), mats.innerFrame, -1.08, 0.52, 0.22, 0, 0, Math.PI * 0.5);
  addPart(g, new THREE.CylinderGeometry(0.38, 0.38, 0.68, 14), mats.armorAccent, -1.08, 0.52, 0.22, 0, 0, Math.PI * 0.5);

  // 4-barrel rotary Vulcan cluster extending forward (`-Z`)
  const barrelOffsets: ReadonlyArray<readonly [number, number]> = [
    [-0.18, 0.72],
    [0.18, 0.72],
    [-0.18, 0.36],
    [0.18, 0.36],
  ];
  for (const [bx, by] of barrelOffsets) {
    addPart(g, new THREE.CylinderGeometry(0.085, 0.095, 2.35, 8), mats.brushedMetal, bx, by, -1.95, Math.PI * 0.5);
  }
  // Perforated muzzle stabilizer collar + recoil clamp
  addPart(g, new THREE.CylinderGeometry(0.36, 0.36, 0.32, 14), mats.innerFrame, 0, 0.54, -2.55, Math.PI * 0.5);
  addPart(g, new THREE.CylinderGeometry(0.38, 0.38, 0.16, 14), mats.brushedMetal, 0, 0.54, -2.98, Math.PI * 0.5);

  // Top optical sensor slit
  addPart(g, new THREE.BoxGeometry(0.75, 0.2, 0.62), mats.armorPrimary, 0.18, 1.32, -0.35);
  addPart(g, new THREE.BoxGeometry(0.56, 0.12, 0.1), mats.sensorGlow, 0.18, 1.32, -0.68, 0, 0, 0, { castShadow: false });

  return { group: g, thrusterPlumes: [], extraMaterials: [] };
}

function buildStabilizerFins(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_stabilizer_fins';
  const plumes: THREE.Mesh[] = [];

  for (const side of [-1, 1] as const) {
    const finGroup = new THREE.Group();
    finGroup.position.set(side * 2.15, -0.15, 0.45);
    finGroup.rotation.set(0.16, -side * 0.32, -side * 0.18);
    g.add(finGroup);

    // Armored hip mounting collar
    addPart(finGroup, new THREE.BoxGeometry(0.72, 0.88, 1.15), mats.innerFrame, 0, 0, -0.2);
    // Swept aerodynamic side-skirt binder
    const skirtPts: ReadonlyArray<readonly [number, number]> = [
      [0, 0.6],
      [side * 1.95, 0.18],
      [side * 3.15, -1.65],
      [side * 2.45, -2.15],
      [side * 0.45, -0.75],
    ];
    addPart(finGroup, createBeveledPlateGeometry(skirtPts, 0.34, 0.05, 0.05, 2), mats.armorPrimary, 0, 0, 0);
    // Secondary yellow trim intake vane
    addPart(
      finGroup,
      new THREE.BoxGeometry(1.15, 0.3, 0.46),
      mats.armorYellowTrim,
      side * 1.35,
      -0.28,
      -0.06,
      0,
      0,
      -side * 0.56,
    );
    // Rear hip micro-vernier bell
    const bell = addPart(
      finGroup,
      createVernierBellGeometry(0.24, 0.34, 0.56, 10),
      mats.thrusterNozzle,
      side * 1.15,
      -0.88,
      0.34,
      0.42,
    );
    const plume = addPart(
      bell,
      createPlumeConeGeometry(0.22, 1.15),
      mats.thrusterPlume,
      0,
      -0.28,
      0,
      0,
      0,
      0,
      { castShadow: false, receiveShadow: false },
    );
    plume.scale.set(0.8, 0.4, 0.8);
    plumes.push(plume);
  }

  // Rear waist tail stabilizer fin
  const tailGeo = createBeveledPlateGeometry(
    [
      [-0.45, 0.35],
      [0.45, 0.35],
      [0.24, -1.95],
      [-0.24, -1.95],
    ],
    0.26,
    0.04,
    0.04,
    1,
  );
  addPart(g, tailGeo, mats.armorSecondary, 0, 0.1, 1.65, 0.45);

  return { group: g, thrusterPlumes: plumes, extraMaterials: [] };
}

function buildShieldRack(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_shield_rack';

  // Articulated swing-arm mount
  addPart(g, new THREE.BoxGeometry(0.88, 0.55, 0.9), mats.innerFrame, -0.45, -0.1, 0);
  addJointDrum(g, mats.brushedMetal, 0.24, 0.82, 0.08, 0, 0, 'z');

  // Heavy chamfered reactive armor plate
  const plateGeo = createBeveledPlateGeometry(
    [
      [-1.08, 1.85],
      [1.08, 1.85],
      [1.28, 1.35],
      [1.22, -1.65],
      [0, -2.15],
      [-1.22, -1.65],
      [-1.28, 1.35],
    ],
    0.34,
    0.06,
    0.06,
    2,
  );
  const shield = new THREE.Group();
  shield.position.set(0.55, 0.25, 0);
  shield.rotation.set(0, Math.PI * 0.5, -0.1);
  g.add(shield);

  addPart(shield, plateGeo, mats.armorPrimary, 0, 0, 0);
  // 3 stacked ERA reactive armor tiles
  for (let i = 0; i < 3; i++) {
    addPart(
      shield,
      new THREE.BoxGeometry(1.75, 0.72, 0.24),
      i === 1 ? mats.armorAccent : mats.armorSecondary,
      0,
      0.95 - i * 0.92,
      -0.24,
    );
  }
  // Caution chevron bumper strip
  addPart(
    shield,
    new THREE.PlaneGeometry(1.65, 0.24),
    mats.warningDecal,
    0,
    -1.48,
    -0.21,
    0,
    Math.PI,
    0,
    { castShadow: false },
  );

  return { group: g, thrusterPlumes: [], extraMaterials: [] };
}

function buildVfinCrest(mats: GundamMaterialSet): BuiltBuilderPart {
  const g = new THREE.Group();
  g.name = 'builder_vfin_crest';

  // Sculpted armored front waist/chest telemetry baseplate
  addPart(g, new THREE.BoxGeometry(1.38, 1.15, 0.72), mats.armorSecondary, 0, 0.25, -1.35);
  addPart(g, new THREE.BoxGeometry(0.95, 0.72, 0.24), mats.innerFrame, 0, 0.25, -1.72);

  // Twin swept ornate commander gold crest blades
  for (const side of [-1, 1] as const) {
    const bladeGeo = createBeveledPlateGeometry(
      [
        [0, 0.12],
        [side * 2.55, 1.48],
        [side * 2.35, 1.66],
        [0, 0.44],
      ],
      0.16,
      0.03,
      0.03,
      1,
    );
    addPart(g, bladeGeo, mats.armorYellowTrim, 0, 0.28, -1.76, -0.08, -side * 0.14);

    // Secondary lower flanking stabilizer vane
    const lowerGeo = createBeveledPlateGeometry(
      [
        [0, -0.08],
        [side * 1.78, -0.68],
        [side * 1.62, -0.92],
        [0, -0.38],
      ],
      0.14,
      0.02,
      0.02,
      1,
    );
    addPart(g, lowerGeo, mats.armorYellowTrim, 0, 0.12, -1.72, 0.08, -side * 0.1);
  }

  // Central faceted crimson/visor telemetry jewel
  addPart(g, new THREE.BoxGeometry(0.42, 0.56, 0.26), mats.sensorGlow, 0, 0.34, -1.86, 0, 0, 0, { castShadow: false });
  addPart(g, new THREE.BoxGeometry(0.62, 0.24, 0.28), mats.armorAccent, 0, -0.1, -1.84);

  return { group: g, thrusterPlumes: [], extraMaterials: [] };
}

/** Builds a procedural multi-part Builder Part assembly matched to the host rig's PBR kit. */
export function buildBuilderPartMesh(
  def: GundamBuilderPartDef,
  mats: GundamMaterialSet,
): BuiltBuilderPart {
  let built: BuiltBuilderPart;
  switch (def.visualKind) {
    case 'wing_binder':
      built = buildWingBinder(mats);
      break;
    case 'missile_pod':
      built = buildMissilePod(mats);
      break;
    case 'radome':
      built = buildRadome(mats);
      break;
    case 'fuel_tanks':
      built = buildFuelTanks(mats);
      break;
    case 'vulcan_pod':
      built = buildVulcanPod(mats);
      break;
    case 'stabilizer_fins':
      built = buildStabilizerFins(mats);
      break;
    case 'shield_rack':
      built = buildShieldRack(mats);
      break;
    case 'vfin_crest':
    default:
      built = buildVfinCrest(mats);
      break;
  }
  tagBuilderSubtree(built.group, def.id);
  return built;
}
