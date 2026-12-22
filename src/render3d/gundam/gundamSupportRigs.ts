/**
 * Project G-COMMAND (Mobile Suit Command) — UC Support Units & Carriers
 * (`src/render3d/gundam/gundamSupportRigs.ts`)
 *
 * Articulated multi-part 3D rigs completing the full Chapter 1 (UC 1979) roster:
 * - **SCV-70 White Base** (Trojan Horse carrier: twin forward catapult bays, bridge tower, engine pods, mega turrets)
 * - **Musai Cruiser** (Zeon cruiser: sleek hull, Komusai shuttle prow, swept bridge tower, twin outrigger nacelles, 3 twin turrets)
 * - **RB-79 Ball** (spherical pod, glowing cockpit glass, top 180mm cannon, twin manipulator claws, thruster ring)
 * - **FF-X7 Core Fighter** (tricolor swept-wing jet, clearcoat canopy, tail fin, twin exhaust plumes)
 * - **MS-05B Zaku I** (classic slate-blue Old Zaku — NO external power cables, rounded smooth pauldrons, mono-eye track)
 * - **Human Pilot (EVA Normal Suit)** (bubble helmet, reflective visor, chest pack, EVA jetpack, beam pistol)
 *
 * Forward axis `-Z`, right/starboard `+X`, grounded bottom-center pivot `y = 0`.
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

export interface SupportRigBuildOptions {
  readonly sharedTextures?: GundamSharedTextures;
  readonly isSoftwareGl?: boolean;
  readonly reducedFlashing?: boolean;
  readonly overridePrimaryHex?: string;
  readonly overrideSecondaryHex?: string;
  readonly overrideAccentHex?: string;
  readonly overrideVisorHex?: string;
}

/** Convenience helper to build empty structural pivots for non-humanoid vehicles/ships. */
function makeEmptyHandles(root: THREE.Group) {
  const mk = (name: string) => {
    const g = new THREE.Group();
    g.name = name;
    root.add(g);
    return g;
  };
  return {
    pelvis: mk('pelvis'),
    torso: mk('torso'),
    neck: mk('neck'),
    head: mk('head'),
    leftShoulder: mk('left_shoulder'),
    leftArm: mk('left_arm'),
    leftElbow: mk('left_elbow'),
    leftHand: mk('left_hand'),
    rightShoulder: mk('right_shoulder'),
    rightArm: mk('right_arm'),
    rightElbow: mk('right_elbow'),
    rightHand: mk('right_hand'),
    leftHip: mk('left_hip'),
    leftKnee: mk('left_knee'),
    leftAnkle: mk('left_ankle'),
    rightHip: mk('right_hip'),
    rightKnee: mk('right_knee'),
    rightAnkle: mk('right_ankle'),
    backpack: mk('backpack'),
    shieldMount: mk('shield_mount'),
    rightWeaponMount: mk('right_weapon_mount'),
    leftWeaponMount: mk('left_weapon_mount'),
  };
}

/** Builds a twin-barrel ship Mega-Particle turret aligned to `-Z`. */
function addShipTurret(
  parent: THREE.Object3D,
  mats: GundamMaterialSet,
  x: number,
  y: number,
  z: number,
  scale: number,
): void {
  const t = new THREE.Group();
  t.position.set(x, y, z);
  parent.add(t);
  addPart(t, new THREE.CylinderGeometry(0.95 * scale, 1.15 * scale, 0.72 * scale, 10), mats.armorPrimary, 0, 0.36 * scale, 0);
  addPart(t, new THREE.BoxGeometry(1.4 * scale, 0.72 * scale, 1.65 * scale), mats.innerFrame, 0, 0.68 * scale, 0.05 * scale);
  for (const side of [-1, 1] as const) {
    addPart(
      t,
      new THREE.CylinderGeometry(0.14 * scale, 0.16 * scale, 2.5 * scale, 8),
      mats.brushedMetal,
      side * 0.36 * scale,
      0.78 * scale,
      -1.45 * scale,
      Math.PI * 0.5,
    );
  }
}

/**
 * Builds SCV-70 White Base carrier ("The Trojan Horse") at tactical carrier scale
 * (~130m long × ~96m wide × ~64m tall) with **two true hollow forward catapult bays**
 * (`16m` wide × `21m` tall × `48m` long clear interior) so RX-78-2, GM, Gouf, Zaku II,
 * Core Fighter, and Ball can launch directly from inside in FPS & 3rd-person cameras.
 */
export function buildWhiteBaseRig(
  unitDef: GundamUnitDef,
  opts: SupportRigBuildOptions = {},
): GundamArticulatedRig {
  const h = unitDef.heightM;
  const s = h / 64.0;
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'standard');
  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: opts.reducedFlashing,
    overridePrimaryHex: opts.overridePrimaryHex ?? '#e8eef5',
    overrideSecondaryHex: opts.overrideSecondaryHex ?? '#1e4ea8',
    overrideAccentHex: opts.overrideAccentHex ?? '#d93829',
    overrideVisorHex: opts.overrideVisorHex ?? '#4df0a0',
    thrusterColorHex: '#60d5ff',
  });
  const thrusterPlumes: THREE.Mesh[] = [];
  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;
  const handles = makeEmptyHandles(root);

  const hullSocket = createSocketGroup('torso', unitDef.sockets.torso, handles.torso);
  const bridgeSocket = createSocketGroup('head', unitDef.sockets.head, handles.head);
  const catLSocket = createSocketGroup('left_arm', unitDef.sockets.leftArm, handles.leftArm);
  const catRSocket = createSocketGroup('right_arm', unitDef.sockets.rightArm, handles.rightArm);
  const engineSocket = createSocketGroup('legs', unitDef.sockets.legs, handles.backpack);
  const turretSocket = createSocketGroup('backpack', unitDef.sockets.backpack, handles.torso);
  const lwSocket = createSocketGroup('left_weapon', 'wb_port', handles.leftWeaponMount);
  const rwSocket = createSocketGroup('right_weapon', 'wb_mega_cannon', handles.rightWeaponMount);
  const shieldSocket = createSocketGroup('shield', 'wb_armor', handles.shieldMount);

  // Clear interior bay specs (in meters at reference height 64m)
  const bayClearW = 16.0 * s;
  const bayClearH = 21.0 * s;
  const bayClearL = 48.0 * s;
  const bayFloorH = 2.6 * s; // Grounded keel underside at y = 0
  const bayFloorTopY = bayFloorH;
  const bayCenterX = 28.0 * s; // Inner face ±20m, outer face ±36m
  const bayWallInThick = 2.8 * s;
  const bayWallOutThick = 3.2 * s;
  const bayFrontZ = -62.0 * s;
  const bayRearZ = bayFrontZ + bayClearL; // -14.0m
  const bayCenterZ = (bayFrontZ + bayRearZ) * 0.5; // -38.0m
  const bayCeilY = bayFloorTopY + bayClearH; // 23.6m

  // Central main fuselage armored hull (sits between x = ±17.2m, clear of both hollow bays)
  const centerHullW = (bayCenterX - bayClearW * 0.5 - bayWallInThick) * 2; // 34.4m
  addPart(hullSocket, new THREE.BoxGeometry(centerHullW, 20.0 * s, 60.0 * s), mats.armorPrimary, 0, 14.0 * s, 14.0 * s);
  addPart(hullSocket, new THREE.BoxGeometry(centerHullW * 0.78, 9.0 * s, 50.0 * s), mats.armorSecondary, 0, 28.5 * s, 16.0 * s);
  // Central structural landing keel grounded cleanly at y = 0
  addPart(hullSocket, new THREE.BoxGeometry(14.0 * s, 4.0 * s, 42.0 * s), mats.innerFrame, 0, 2.0 * s, 8.0 * s);

  // Tapered armored bow prow projecting forward between the twin catapult legs
  const bowGeo = createBeveledPlateGeometry(
    [
      [-17.0 * s, 9.5 * s],
      [17.0 * s, 9.5 * s],
      [11.5 * s, -9.5 * s],
      [-11.5 * s, -9.5 * s],
    ],
    18.0 * s,
    0.8 * s,
    0.8 * s,
  );
  bowGeo.rotateX(Math.PI * 0.5);
  addPart(hullSocket, bowGeo, mats.armorPrimary, 0, 15.0 * s, -24.0 * s);

  // Side Pegasus wing stabilizers (outer span ~96m matching RTS presence)
  for (const side of [-1, 1] as const) {
    addPart(
      hullSocket,
      new THREE.BoxGeometry(18.0 * s, 2.8 * s, 24.0 * s),
      mats.armorPrimary,
      side * 39.5 * s,
      26.0 * s,
      14.0 * s,
      0,
      side * 0.14,
      -side * 0.18,
    );
  }

  // Twin true HOLLOW forward MS catapult launch legs ("Trojan Horse paws")
  const catSockets = [catLSocket, catRSocket];
  const launchBayAnchors: THREE.Object3D[] = [];
  [-1, 1].forEach((side, idx) => {
    const cs = catSockets[idx];
    const cx = side * bayCenterX;
    const wallTotalW = bayClearW + bayWallInThick + bayWallOutThick;
    const floorCenterX = cx + side * ((bayWallOutThick - bayWallInThick) * 0.5);

    // 1. Thick grounded launch deck floor (bottom at y = 0, top at y = 2.6m)
    addPart(cs, new THREE.BoxGeometry(wallTotalW, bayFloorH, bayClearL + 2.0 * s), mats.innerFrame, floorCenterX, bayFloorH * 0.5, bayCenterZ + 1.0 * s);

    // 2. Inner & outer armored sidewalls enclosing the hollow 16m × 21m channel
    const innerWallX = cx - side * (bayClearW * 0.5 + bayWallInThick * 0.5);
    const outerWallX = cx + side * (bayClearW * 0.5 + bayWallOutThick * 0.5);
    addPart(cs, new THREE.BoxGeometry(bayWallInThick, bayClearH, bayClearL + 1.0 * s), mats.armorPrimary, innerWallX, bayFloorTopY + bayClearH * 0.5, bayCenterZ + 0.5 * s);
    addPart(cs, new THREE.BoxGeometry(bayWallOutThick, bayClearH, bayClearL + 1.0 * s), mats.armorPrimary, outerWallX, bayFloorTopY + bayClearH * 0.5, bayCenterZ + 0.5 * s);
    // Iconic red launch-leg shoulder accent stripe along outer armored wall
    addPart(cs, new THREE.BoxGeometry(1.1 * s, 2.8 * s, 38.0 * s), mats.armorAccent, outerWallX + side * (bayWallOutThick * 0.5 + 0.3 * s), bayFloorTopY + bayClearH * 0.55, bayCenterZ + 2.0 * s);

    // 3. Rear closed hangar bulkhead door (end of the 48m launch tunnel)
    addPart(cs, new THREE.BoxGeometry(bayClearW + 0.4 * s, bayClearH, 2.0 * s), mats.armorSecondary, cx, bayFloorTopY + bayClearH * 0.5, bayRearZ + 1.0 * s);
    addPart(cs, new THREE.PlaneGeometry(bayClearW * 0.72, 1.4 * s), mats.warningDecal, cx, bayFloorTopY + bayClearH * 0.85, bayRearZ - 0.1 * s, 0, Math.PI, 0, { castShadow: false });

    // 4. Open overhead guide gantry frame ribs (keeps RTS & 3rd-person chase cam sightlines clear!)
    const ribCount = 4;
    for (let i = 0; i < ribCount; i++) {
      const rz = bayFrontZ + 3.0 * s + (i / (ribCount - 1)) * (bayClearL - 18.0 * s);
      addPart(cs, new THREE.BoxGeometry(wallTotalW, 2.0 * s, 2.6 * s), mats.armorSecondary, floorCenterX, bayCeilY + 1.0 * s, rz);
    }
    // Partial rear upper roof deck capping the back 16m into the main hull
    addPart(cs, new THREE.BoxGeometry(wallTotalW, 2.8 * s, 16.0 * s), mats.armorSecondary, floorCenterX, bayCeilY + 1.4 * s, bayRearZ - 8.0 * s);

    // 5. Glowing cyan catapult guide-rail deck strips & caution threshold inside the bay
    for (const dx of [-5.2 * s, 5.2 * s]) {
      addPart(cs, new THREE.BoxGeometry(0.55 * s, 0.18 * s, bayClearL - 2.0 * s), mats.visorGlass, cx + dx, bayFloorTopY + 0.09 * s, bayCenterZ, 0, 0, 0, { castShadow: false });
    }
    addPart(cs, new THREE.BoxGeometry(1.1 * s, 0.14 * s, bayClearL - 4.0 * s), mats.warningDecal, cx, bayFloorTopY + 0.07 * s, bayCenterZ, 0, 0, 0, { castShadow: false });
    // Subtle vertical beacon bars on the open front launch mouth frame
    for (const sx of [-1, 1] as const) {
      addPart(cs, new THREE.BoxGeometry(0.45 * s, 10.0 * s, 0.55 * s), mats.sensorGlow, cx + sx * (bayClearW * 0.5 - 0.25 * s), bayFloorTopY + 6.5 * s, bayFrontZ + 0.8 * s, 0, 0, 0, { castShadow: false });
    }

    // Expose MS launch anchor at the floor center inside this bay (facing `-Z`)
    const bayAnchor = new THREE.Object3D();
    bayAnchor.name = side < 0 ? 'launch_bay_port' : 'launch_bay_starboard';
    bayAnchor.position.set(cx, bayFloorTopY, bayCenterZ);
    root.add(bayAnchor);
    launchBayAnchors.push(bayAnchor);
  });

  // Main elevated Trojan Horse bridge tower rising cleanly to ~64m with emerald viewport
  addPart(bridgeSocket, new THREE.BoxGeometry(14.5 * s, 17.0 * s, 15.5 * s), mats.armorPrimary, 0, 41.5 * s, 16.0 * s);
  addPart(bridgeSocket, new THREE.BoxGeometry(18.5 * s, 5.8 * s, 11.2 * s), mats.armorPrimary, 0, 52.8 * s, 13.6 * s);
  addPart(bridgeSocket, new THREE.BoxGeometry(15.6 * s, 2.6 * s, 1.4 * s), mats.visorGlass, 0, 53.2 * s, 7.6 * s, 0, 0, 0, { castShadow: false });
  // Twin swept bridge ear fins reaching y = ~64m
  for (const side of [-1, 1] as const) {
    addPart(bridgeSocket, new THREE.BoxGeometry(2.0 * s, 11.8 * s, 6.8 * s), mats.armorAccent, side * 10.2 * s, 58.2 * s, 15.4 * s, -0.22, 0, -side * 0.22);
  }

  // Dorsal Mega-Particle Turrets & forward twin cannons
  addShipTurret(turretSocket, mats, 0, 33.0 * s, -4.0 * s, 4.4 * s);
  addShipTurret(turretSocket, mats, -13.5 * s, 24.0 * s, -15.5 * s, 3.2 * s);
  addShipTurret(turretSocket, mats, 13.5 * s, 24.0 * s, -15.5 * s, 3.2 * s);

  // Rear heavy twin engine pods & 4 massive vernier bells (exhaust rearward `+Z`)
  const bellGeo = createVernierBellGeometry(3.2 * s, 5.2 * s, 8.6 * s, 14);
  const plumeGeo = createPlumeConeGeometry(4.4 * s, 22.0 * s);
  for (const side of [-1, 1] as const) {
    const px = side * bayCenterX;
    addPart(engineSocket, new THREE.BoxGeometry(18.5 * s, 21.0 * s, 42.0 * s), mats.armorPrimary, px, 16.5 * s, 36.0 * s);
    addPart(engineSocket, new THREE.BoxGeometry(19.0 * s, 3.8 * s, 34.0 * s), mats.armorAccent, px, 25.5 * s, 36.0 * s);
    // Rear engine pod lower support strut reaching y = 0 cleanly
    addPart(engineSocket, new THREE.BoxGeometry(10.0 * s, 6.0 * s, 26.0 * s), mats.innerFrame, px, 3.0 * s, 32.0 * s);
    for (const dy of [-4.6 * s, 4.6 * s]) {
      addPart(engineSocket, bellGeo.clone(), mats.thrusterNozzle, px, 16.5 * s + dy, 60.0 * s, Math.PI * 0.5);
      const plume = addPart(
        engineSocket,
        plumeGeo.clone(),
        mats.thrusterPlume,
        px,
        16.5 * s + dy,
        64.5 * s,
        Math.PI * 0.5,
        0,
        0,
        { castShadow: false, receiveShadow: false },
      );
      plume.userData.baseScaleY = 1;
      thrusterPlumes.push(plume);
    }
  }

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 36.0 * s, -16.0 * s);
  root.add(muzzleAnchor);

  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.position.set(0, 53.2 * s, 6.2 * s);
  root.add(cockpitEyeAnchor);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: bridgeSocket,
    torso: hullSocket,
    left_arm: catLSocket,
    right_arm: catRSocket,
    legs: engineSocket,
    backpack: turretSocket,
    left_weapon: lwSocket,
    right_weapon: rwSocket,
    shield: shieldSocket,
  };

  return {
    unitId: unitDef.id,
    modelCode: unitDef.modelCode,
    root,
    metrics: m,
    materialSet: mats,
    ...handles,
    monoEyeTrack: null,
    frontSkirtL: null,
    frontSkirtR: null,
    thrusterPlumes,
    saberBlades: [],
    muzzleAnchor,
    cockpitEyeAnchor,
    launchBayAnchors,
    launchBayClearance: {
      widthM: Number(bayClearW.toFixed(2)),
      heightM: Number(bayClearH.toFixed(2)),
      lengthM: Number(bayClearL.toFixed(2)),
    },
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats),
  };
}

/**
 * Builds Zeon's olive-green Musai-class Light Cruiser at tactical carrier scale
 * (~128m long × ~82m wide × ~58m tall) with a **true hollow forward ventral MS launch bay**
 * (`16m` wide × `21m` tall × `42m` long clear interior) beneath the Komusai deck so Zaku II,
 * Char's Zaku II (20.2m horn), and Gouf (14.2m pauldrons) launch cleanly from inside.
 */
export function buildMusaiRig(
  unitDef: GundamUnitDef,
  opts: SupportRigBuildOptions = {},
): GundamArticulatedRig {
  const h = unitDef.heightM;
  const s = h / 58.0;
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'heavy');
  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: opts.reducedFlashing,
    overridePrimaryHex: opts.overridePrimaryHex ?? '#648056',
    overrideSecondaryHex: opts.overrideSecondaryHex ?? '#2f412e',
    overrideAccentHex: opts.overrideAccentHex ?? '#d95b43',
    overrideVisorHex: opts.overrideVisorHex ?? '#ff4f9a',
    thrusterColorHex: '#ffaa5e',
  });
  const thrusterPlumes: THREE.Mesh[] = [];
  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;
  const handles = makeEmptyHandles(root);

  const hullSocket = createSocketGroup('torso', unitDef.sockets.torso, handles.torso);
  const bridgeSocket = createSocketGroup('head', unitDef.sockets.head, handles.head);
  const nacLSocket = createSocketGroup('left_arm', unitDef.sockets.leftArm, handles.leftArm);
  const nacRSocket = createSocketGroup('right_arm', unitDef.sockets.rightArm, handles.rightArm);
  const komusaiSocket = createSocketGroup('legs', unitDef.sockets.legs, handles.pelvis);
  const turretSocket = createSocketGroup('backpack', unitDef.sockets.backpack, handles.backpack);
  const lwSocket = createSocketGroup('left_weapon', 'musai_port', handles.leftWeaponMount);
  const rwSocket = createSocketGroup('right_weapon', 'musai_mega', handles.rightWeaponMount);
  const shieldSocket = createSocketGroup('shield', 'musai_armor', handles.shieldMount);

  // Clear interior ventral MS hangar bay specs
  const bayClearW = 16.0 * s;
  const bayClearH = 21.0 * s;
  const bayClearL = 42.0 * s;
  const bayFloorH = 2.4 * s;
  const bayFloorTopY = bayFloorH;
  const bayWallThick = 3.2 * s;
  const bayOuterHalfW = bayClearW * 0.5 + bayWallThick; // 11.2m
  const bayFrontZ = -56.0 * s;
  const bayRearZ = bayFrontZ + bayClearL; // -14.0m
  const bayCenterZ = (bayFrontZ + bayRearZ) * 0.5; // -35.0m
  const bayCeilY = bayFloorTopY + bayClearH; // 23.4m

  // 1. Hollow forward ventral MS launch bay beneath the prow/Komusai spine
  addPart(komusaiSocket, new THREE.BoxGeometry(bayOuterHalfW * 2, bayFloorH, bayClearL + 2.0 * s), mats.innerFrame, 0, bayFloorH * 0.5, bayCenterZ + 1.0 * s);
  for (const side of [-1, 1] as const) {
    const wx = side * (bayClearW * 0.5 + bayWallThick * 0.5);
    addPart(komusaiSocket, new THREE.BoxGeometry(bayWallThick, bayClearH, bayClearL + 1.0 * s), mats.armorSecondary, wx, bayFloorTopY + bayClearH * 0.5, bayCenterZ + 0.5 * s);
    addPart(komusaiSocket, new THREE.BoxGeometry(0.9 * s, 2.2 * s, 32.0 * s), mats.armorAccent, wx + side * (bayWallThick * 0.5 + 0.25 * s), bayFloorTopY + bayClearH * 0.5, bayCenterZ + 1.0 * s);
    // Illuminated warm amber launch guide rails inside the ventral bay
    addPart(komusaiSocket, new THREE.BoxGeometry(0.55 * s, 0.18 * s, bayClearL - 2.0 * s), mats.visorGlass, side * 5.2 * s, bayFloorTopY + 0.09 * s, bayCenterZ, 0, 0, 0, { castShadow: false });
    // Front frame entry beacons
    addPart(komusaiSocket, new THREE.BoxGeometry(0.45 * s, 10.0 * s, 0.55 * s), mats.sensorGlow, side * (bayClearW * 0.5 - 0.25 * s), bayFloorTopY + 6.5 * s, bayFrontZ + 0.8 * s, 0, 0, 0, { castShadow: false });
  }
  addPart(komusaiSocket, new THREE.BoxGeometry(1.1 * s, 0.14 * s, bayClearL - 4.0 * s), mats.warningDecal, 0, bayFloorTopY + 0.07 * s, bayCenterZ, 0, 0, 0, { castShadow: false });
  // Rear hangar bulkhead door
  addPart(komusaiSocket, new THREE.BoxGeometry(bayClearW + 0.4 * s, bayClearH, 2.2 * s), mats.armorPrimary, 0, bayFloorTopY + bayClearH * 0.5, bayRearZ + 1.1 * s);
  addPart(komusaiSocket, new THREE.PlaneGeometry(bayClearW * 0.72, 1.4 * s), mats.warningDecal, 0, bayFloorTopY + bayClearH * 0.85, bayRearZ - 0.1 * s, 0, Math.PI, 0, { castShadow: false });

  // Open forward gantry ribs framing the Komusai shuttle prow overhead
  for (let i = 0; i < 3; i++) {
    const rz = bayFrontZ + 4.0 * s + i * 11.0 * s;
    addPart(komusaiSocket, new THREE.BoxGeometry(bayOuterHalfW * 2, 1.8 * s, 2.4 * s), mats.armorPrimary, 0, bayCeilY + 0.9 * s, rz);
  }
  // Komusai reentry shuttle nose prow overhanging forward above the bay mouth + dorsal bridge beam locking it into the main hull
  addPart(komusaiSocket, new THREE.BoxGeometry(15.2 * s, 6.2 * s, 16.0 * s), mats.armorSecondary, 0, bayCeilY + 4.8 * s, -48.0 * s);
  addPart(komusaiSocket, new THREE.BoxGeometry(12.0 * s, 4.2 * s, 28.0 * s), mats.armorPrimary, 0, bayCeilY + 3.2 * s, -27.0 * s);
  addPart(komusaiSocket, new THREE.ConeGeometry(8.2 * s, 13.0 * s, 4), mats.armorPrimary, 0, bayCeilY + 4.8 * s, -62.5 * s, -Math.PI * 0.5, Math.PI * 0.25);

  const bayAnchor = new THREE.Object3D();
  bayAnchor.name = 'launch_bay_ventral';
  bayAnchor.position.set(0, bayFloorTopY, bayCenterZ);
  root.add(bayAnchor);

  // 2. Main Musai rear spine hull & grounded keel reaching y = 0
  addPart(hullSocket, new THREE.BoxGeometry(22.4 * s, 13.5 * s, 58.0 * s), mats.armorPrimary, 0, 29.8 * s, 14.0 * s);
  addPart(hullSocket, new THREE.BoxGeometry(16.8 * s, 4.6 * s, 48.0 * s), mats.armorSecondary, 0, 38.0 * s, 12.0 * s);
  // Lower aft structural keel grounded cleanly at y = 0 behind the bay
  addPart(hullSocket, new THREE.BoxGeometry(14.5 * s, 23.0 * s, 52.0 * s), mats.innerFrame, 0, 11.5 * s, 12.0 * s);

  // 3. Swept-back high Musai Command Bridge tower rising to ~58m
  addPart(bridgeSocket, new THREE.BoxGeometry(7.2 * s, 18.0 * s, 14.8 * s), mats.armorPrimary, 0, 44.5 * s, 27.0 * s, 0.34);
  addPart(bridgeSocket, new THREE.BoxGeometry(16.8 * s, 5.2 * s, 10.6 * s), mats.armorPrimary, 0, 55.4 * s, 32.0 * s);
  addPart(bridgeSocket, new THREE.BoxGeometry(14.2 * s, 2.4 * s, 1.3 * s), mats.visorGlass, 0, 55.6 * s, 26.2 * s, 0, 0, 0, { castShadow: false });

  // 4. 3 iconic dorsal twin-barrel Mega-Particle turrets seated firmly along the upper spine
  addShipTurret(turretSocket, mats, 0, 40.3 * s, -10.0 * s, 4.0 * s);
  addShipTurret(turretSocket, mats, 0, 40.3 * s, 2.0 * s, 4.0 * s);
  addShipTurret(turretSocket, mats, 0, 40.3 * s, 14.0 * s, 4.0 * s);

  // 5. Outstretched side stabilizer pylons & twin massive cylindrical engine nacelles (~82m span)
  const bellGeo = createVernierBellGeometry(4.6 * s, 6.8 * s, 9.6 * s, 14);
  const plumeGeo = createPlumeConeGeometry(5.5 * s, 24.0 * s);
  const nacSockets = [nacLSocket, nacRSocket];
  [-1, 1].forEach((side, idx) => {
    const ns = nacSockets[idx];
    addPart(ns, new THREE.BoxGeometry(22.0 * s, 3.6 * s, 15.0 * s), mats.armorPrimary, side * 21.5 * s, 30.0 * s, 22.0 * s, 0, 0, side * 0.22);
    addPart(ns, new THREE.CylinderGeometry(7.2 * s, 7.2 * s, 46.0 * s, 16), mats.armorPrimary, side * 34.0 * s, 33.5 * s, 26.0 * s, Math.PI * 0.5);
    addPart(ns, new THREE.CylinderGeometry(7.4 * s, 7.4 * s, 4.4 * s, 16), mats.armorAccent, side * 34.0 * s, 33.5 * s, 6.5 * s, Math.PI * 0.5);
    addPart(ns, bellGeo.clone(), mats.thrusterNozzle, side * 34.0 * s, 33.5 * s, 53.5 * s, Math.PI * 0.5);
    const plume = addPart(
      ns,
      plumeGeo.clone(),
      mats.thrusterPlume,
      side * 34.0 * s,
      33.5 * s,
      58.5 * s,
      Math.PI * 0.5,
      0,
      0,
      { castShadow: false, receiveShadow: false },
    );
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  });

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 42.5 * s, -28.0 * s);
  root.add(muzzleAnchor);

  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.position.set(0, 55.6 * s, 24.8 * s);
  root.add(cockpitEyeAnchor);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: bridgeSocket,
    torso: hullSocket,
    left_arm: nacLSocket,
    right_arm: nacRSocket,
    legs: komusaiSocket,
    backpack: turretSocket,
    left_weapon: lwSocket,
    right_weapon: rwSocket,
    shield: shieldSocket,
  };

  return {
    unitId: unitDef.id,
    modelCode: unitDef.modelCode,
    root,
    metrics: m,
    materialSet: mats,
    ...handles,
    monoEyeTrack: null,
    frontSkirtL: null,
    frontSkirtR: null,
    thrusterPlumes,
    saberBlades: [],
    muzzleAnchor,
    cockpitEyeAnchor,
    launchBayAnchors: [bayAnchor],
    launchBayClearance: {
      widthM: Number(bayClearW.toFixed(2)),
      heightM: Number(bayClearH.toFixed(2)),
      lengthM: Number(bayClearL.toFixed(2)),
    },
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats),
  };
}

/** Builds the iconic spherical RB-79 Ball construction/artillery pod. */
export function buildBallRig(
  unitDef: GundamUnitDef,
  opts: SupportRigBuildOptions = {},
): GundamArticulatedRig {
  const h = unitDef.heightM;
  const s = h / 9.0;
  const r = h * 0.36;
  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: opts.reducedFlashing,
    thrusterColorHex: '#60d5ff',
  });
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'heavy');
  const thrusterPlumes: THREE.Mesh[] = [];
  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;
  const handles = makeEmptyHandles(root);

  const hullSocket = createSocketGroup('torso', unitDef.sockets.torso, handles.torso);
  const podSocket = createSocketGroup('head', unitDef.sockets.head, handles.head);
  const clawLSocket = createSocketGroup('left_arm', unitDef.sockets.leftArm, handles.leftArm);
  const clawRSocket = createSocketGroup('right_arm', unitDef.sockets.rightArm, handles.rightArm);
  const ringSocket = createSocketGroup('legs', unitDef.sockets.legs, handles.backpack);
  const cannonSocket = createSocketGroup('backpack', unitDef.sockets.backpack, handles.rightWeaponMount);
  const lwSocket = createSocketGroup('left_weapon', 'ball_claw_tool', handles.leftWeaponMount);
  const rwSocket = createSocketGroup('right_weapon', 'ball_180mm', handles.rightWeaponMount);
  const shieldSocket = createSocketGroup('shield', 'ball_ring', handles.shieldMount);

  const cy = r + h * 0.14;
  // Spherical white pressure hull + equator bolted seam + lower skid resting at y = 0
  addPart(hullSocket, new THREE.SphereGeometry(r, 20, 16), mats.armorPrimary, 0, cy, 0);
  addPart(hullSocket, new THREE.TorusGeometry(r * 0.99, 0.16 * s, 8, 22), mats.armorSecondary, 0, cy, 0, Math.PI * 0.5);
  addPart(hullSocket, new THREE.BoxGeometry(r * 1.15, h * 0.14, r * 0.9), mats.innerFrame, 0, h * 0.07, 0);

  // Iconic front panoramic circular cockpit window
  addPart(podSocket, new THREE.CylinderGeometry(r * 0.44, r * 0.52, 0.45 * s, 16), mats.armorSecondary, 0, cy + 0.1 * s, -r * 0.90, Math.PI * 0.5);
  addPart(podSocket, new THREE.CircleGeometry(r * 0.36, 16), mats.visorGlass, 0, cy + 0.1 * s, -r * 1.05, 0, Math.PI, 0, { castShadow: false });

  // Top-mounted 180mm recoilless cannon
  addPart(cannonSocket, new THREE.BoxGeometry(1.1 * s, 1.05 * s, 1.5 * s), mats.armorSecondary, 0, cy + r + 0.55 * s, 0.2 * s);
  addPart(cannonSocket, new THREE.CylinderGeometry(0.24 * s, 0.28 * s, 5.2 * s, 12), mats.innerFrame, 0, cy + r + 0.72 * s, -2.5 * s, Math.PI * 0.5);
  addPart(cannonSocket, new THREE.CylinderGeometry(0.32 * s, 0.26 * s, 0.55 * s, 12), mats.brushedMetal, 0, cy + r + 0.72 * s, -5.2 * s, Math.PI * 0.5);

  // Twin articulated industrial manipulator claw arms
  const clawSockets = [clawLSocket, clawRSocket];
  [-1, 1].forEach((side, idx) => {
    const cs = clawSockets[idx];
    addPart(cs, new THREE.CylinderGeometry(0.24 * s, 0.24 * s, 2.6 * s, 10), mats.innerFrame, side * (r + 0.35 * s), cy - 0.85 * s, -1.35 * s, Math.PI * 0.5);
    addPart(cs, new THREE.BoxGeometry(0.55 * s, 0.55 * s, 1.15 * s), mats.armorAccent, side * (r + 0.35 * s), cy - 0.85 * s, -2.85 * s);
    addPart(cs, new THREE.BoxGeometry(0.14 * s, 0.42 * s, 0.75 * s), mats.brushedMetal, side * (r + 0.14 * s), cy - 0.85 * s, -3.55 * s);
    addPart(cs, new THREE.BoxGeometry(0.14 * s, 0.42 * s, 0.75 * s), mats.brushedMetal, side * (r + 0.56 * s), cy - 0.85 * s, -3.55 * s);
  });

  // Rear thruster pack + vernier plumes
  const bellGeo = createVernierBellGeometry(0.42 * s, 0.68 * s, 1.1 * s);
  const plumeGeo = createPlumeConeGeometry(0.48 * s, 2.8 * s);
  for (const dx of [-0.95 * s, 0.95 * s]) {
    addPart(ringSocket, bellGeo.clone(), mats.thrusterNozzle, dx, cy - 0.2 * s, r + 0.35 * s, Math.PI * 0.5);
    const plume = addPart(ringSocket, plumeGeo.clone(), mats.thrusterPlume, dx, cy - 0.2 * s, r + 1.0 * s, Math.PI * 0.5, 0, 0, { castShadow: false, receiveShadow: false });
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  }

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, cy + r + 0.72 * s, -5.5 * s);
  root.add(muzzleAnchor);
  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.position.set(0, cy + 0.1 * s, -r * 1.1);
  root.add(cockpitEyeAnchor);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: podSocket,
    torso: hullSocket,
    left_arm: clawLSocket,
    right_arm: clawRSocket,
    legs: ringSocket,
    backpack: cannonSocket,
    left_weapon: lwSocket,
    right_weapon: rwSocket,
    shield: shieldSocket,
  };

  return {
    unitId: unitDef.id,
    modelCode: unitDef.modelCode,
    root,
    metrics: m,
    materialSet: mats,
    ...handles,
    monoEyeTrack: null,
    frontSkirtL: null,
    frontSkirtR: null,
    thrusterPlumes,
    saberBlades: [],
    muzzleAnchor,
    cockpitEyeAnchor,
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats),
  };
}

/** Builds the FF-X7 Core Fighter space-superiority jet at true 1:1 anime scale (~8.6m long × ~8.7m wingspan). */
export function buildCoreFighterRig(
  unitDef: GundamUnitDef,
  opts: SupportRigBuildOptions = {},
): GundamArticulatedRig {
  const h = unitDef.heightM;
  const s = h / 5.5;
  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: opts.reducedFlashing,
    overridePrimaryHex: '#e8eef5',
    overrideSecondaryHex: '#1e4ea8',
    overrideAccentHex: '#d93829',
    overrideVisorHex: '#38bdf8',
    thrusterColorHex: '#60d5ff',
  });
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'standard');
  const thrusterPlumes: THREE.Mesh[] = [];
  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;
  const handles = makeEmptyHandles(root);

  const hullSocket = createSocketGroup('torso', unitDef.sockets.torso, handles.torso);
  const canopySocket = createSocketGroup('head', unitDef.sockets.head, handles.head);
  const wingLSocket = createSocketGroup('left_arm', unitDef.sockets.leftArm, handles.leftArm);
  const wingRSocket = createSocketGroup('right_arm', unitDef.sockets.rightArm, handles.rightArm);
  const tailSocket = createSocketGroup('legs', unitDef.sockets.legs, handles.pelvis);
  const jetSocket = createSocketGroup('backpack', unitDef.sockets.backpack, handles.backpack);
  const lwSocket = createSocketGroup('left_weapon', 'cf_pod_l', handles.leftWeaponMount);
  const rwSocket = createSocketGroup('right_weapon', 'cf_missiles', handles.rightWeaponMount);
  const shieldSocket = createSocketGroup('shield', 'cf_armor', handles.shieldMount);

  const cy = h * 0.44;
  // Tricolor tapered fuselage & landing skid at y = 0
  addPart(hullSocket, new THREE.BoxGeometry(2.6 * s, 1.55 * s, 8.2 * s), mats.armorPrimary, 0, cy, 0);
  addPart(hullSocket, new THREE.BoxGeometry(2.1 * s, 1.25 * s, 4.4 * s), mats.armorAccent, 0, cy - 0.1 * s, -4.8 * s);
  addPart(hullSocket, new THREE.BoxGeometry(1.6 * s, 0.85 * s, 2.2 * s), mats.armorPrimary, 0, cy - 0.25 * s, -7.2 * s);
  addPart(hullSocket, new THREE.BoxGeometry(1.8 * s, cy - 0.72 * s, 2.6 * s), mats.innerFrame, 0, (cy - 0.72 * s) * 0.5, 0);

  // Clearcoat cockpit canopy
  addPart(canopySocket, new THREE.BoxGeometry(1.45 * s, 0.92 * s, 3.0 * s), mats.visorGlass, 0, cy + 0.95 * s, -1.8 * s, 0.16, 0, 0, { castShadow: false });

  // Swept delta side wings + side missile pods
  const wingSockets = [wingLSocket, wingRSocket];
  [-1, 1].forEach((side, idx) => {
    const ws = wingSockets[idx];
    addPart(ws, new THREE.BoxGeometry(5.2 * s, 0.24 * s, 3.6 * s), mats.armorSecondary, side * 3.8 * s, cy - 0.15 * s, 1.2 * s, 0, side * 0.28, -side * 0.08);
    addPart(ws, new THREE.CylinderGeometry(0.28 * s, 0.28 * s, 2.2 * s, 8), mats.armorAccent, side * 4.4 * s, cy - 0.45 * s, 0.8 * s, Math.PI * 0.5);
  });

  // Tall rear vertical tail fin
  addPart(tailSocket, new THREE.BoxGeometry(0.28 * s, 2.6 * s, 2.4 * s), mats.armorPrimary, 0, cy + 1.85 * s, 2.8 * s, -0.26);
  addPart(tailSocket, new THREE.BoxGeometry(0.30 * s, 0.55 * s, 1.9 * s), mats.armorYellowTrim, 0, cy + 2.95 * s, 3.2 * s, -0.26);

  // Twin rear jet nozzles & plumes
  const bellGeo = createVernierBellGeometry(0.38 * s, 0.58 * s, 1.1 * s);
  const plumeGeo = createPlumeConeGeometry(0.42 * s, 3.8 * s);
  for (const dx of [-0.72 * s, 0.72 * s]) {
    addPart(jetSocket, bellGeo.clone(), mats.thrusterNozzle, dx, cy, 4.45 * s, Math.PI * 0.5);
    const plume = addPart(jetSocket, plumeGeo.clone(), mats.thrusterPlume, dx, cy, 5.1 * s, Math.PI * 0.5, 0, 0, { castShadow: false, receiveShadow: false });
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  }

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, cy - 0.1 * s, -8.3 * s);
  root.add(muzzleAnchor);
  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.position.set(0, cy + 1.0 * s, -2.8 * s);
  root.add(cockpitEyeAnchor);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: canopySocket,
    torso: hullSocket,
    left_arm: wingLSocket,
    right_arm: wingRSocket,
    legs: tailSocket,
    backpack: jetSocket,
    left_weapon: lwSocket,
    right_weapon: rwSocket,
    shield: shieldSocket,
  };

  return {
    unitId: unitDef.id,
    modelCode: unitDef.modelCode,
    root,
    metrics: m,
    materialSet: mats,
    ...handles,
    monoEyeTrack: null,
    frontSkirtL: null,
    frontSkirtR: null,
    thrusterPlumes,
    saberBlades: [],
    muzzleAnchor,
    cockpitEyeAnchor,
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats),
  };
}

/** Builds the classic slate-blue MS-05B Zaku I (Old Zaku — smooth pauldrons, NO external power cables!). */
export function buildZakuIRig(
  unitDef: GundamUnitDef,
  opts: SupportRigBuildOptions = {},
): GundamArticulatedRig {
  const h = unitDef.heightM;
  const s = h / 17.2;
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'heavy');
  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: opts.reducedFlashing,
    overridePrimaryHex: opts.overridePrimaryHex ?? '#496e7d',
    overrideSecondaryHex: opts.overrideSecondaryHex ?? '#2c414d',
    overrideAccentHex: opts.overrideAccentHex ?? '#c9a649',
    overrideVisorHex: opts.overrideVisorHex ?? '#ff52a8',
    thrusterColorHex: '#ffaa5e',
  });
  const thrusterPlumes: THREE.Mesh[] = [];
  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, m.hipY, 0);
  root.add(pelvis);
  const crotchH = m.waistY - m.hipY;
  addPart(pelvis, new THREE.CylinderGeometry(m.torsoWidth * 0.42, m.torsoWidth * 0.45, crotchH * 1.15, 14), mats.armorPrimary, 0, crotchH * 0.62, 0);
  addPart(pelvis, new THREE.BoxGeometry(1.1 * s, crotchH * 1.4, 2.3 * s), mats.armorSecondary, 0, crotchH * 0.35, 0);

  const torso = new THREE.Group();
  torso.position.set(0, crotchH, 0);
  pelvis.add(torso);
  const torsoSocket = createSocketGroup('torso', unitDef.sockets.torso, torso);
  const absH = m.chestBaseY - m.waistY;
  const chestH = m.neckY - m.chestBaseY;
  addPart(torsoSocket, new THREE.CylinderGeometry(m.torsoWidth * 0.34, m.torsoWidth * 0.32, absH * 1.2, 12), mats.armorSecondary, 0, absH * 0.5, 0);
  addPart(torsoSocket, new THREE.BoxGeometry(m.torsoWidth * 0.94, chestH * 0.92, m.torsoDepth), mats.armorSecondary, 0, absH + chestH * 0.48, 0);

  const backpack = new THREE.Group();
  backpack.position.set(0, absH + chestH * 0.55, m.torsoDepth * 0.5);
  torso.add(backpack);
  const backpackSocket = createSocketGroup('backpack', unitDef.sockets.backpack, backpack);
  addPart(backpackSocket, new THREE.BoxGeometry(m.torsoWidth * 0.5, chestH * 0.8, 1.1 * s), mats.innerFrame, 0, 0, 0.55 * s);
  const bellGeo = createVernierBellGeometry(0.28 * s, 0.5 * s, 0.9 * s);
  const plumeGeo = createPlumeConeGeometry(0.32 * s, 2.4 * s);
  for (const bx of [-0.75 * s, 0.75 * s]) {
    addPart(backpackSocket, bellGeo.clone(), mats.thrusterNozzle, bx, -0.85 * s, 0.65 * s, 0.35);
    const plume = addPart(backpackSocket, plumeGeo.clone(), mats.thrusterPlume, bx, -1.2 * s, 0.88 * s, 0.35, 0, 0, { castShadow: false, receiveShadow: false });
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  }

  const neck = new THREE.Group();
  neck.position.set(0, absH + chestH, 0);
  torso.add(neck);
  const head = new THREE.Group();
  head.position.set(0, m.proportions.neckH * h + m.proportions.headH * h * 0.45, 0);
  neck.add(head);
  const headSocket = createSocketGroup('head', unitDef.sockets.head, head);
  const hh = m.proportions.headH * h;
  addPart(headSocket, new THREE.SphereGeometry(hh * 0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.armorPrimary, 0, hh * 0.04, 0);
  addPart(headSocket, new THREE.CylinderGeometry(hh * 0.36, hh * 0.36, hh * 0.24, 14), mats.conduitRubber, 0, hh * 0.01, -0.02 * s);
  addPart(headSocket, new THREE.BoxGeometry(0.16 * s, hh * 0.34, 0.22 * s), mats.armorPrimary, 0, hh * 0.02, -hh * 0.36);
  const monoEyeTrack = new THREE.Group();
  monoEyeTrack.position.set(0, hh * 0.02, 0);
  headSocket.add(monoEyeTrack);
  addPart(monoEyeTrack, new THREE.SphereGeometry(hh * 0.12, 10, 8), mats.sensorGlow, 0, 0, -hh * 0.35, 0, 0, 0, { castShadow: false });

  const mkArm = (side: -1 | 1, slot: GundamSocketSlot, id: string) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * m.shoulderHalfSpan, absH + chestH * 0.78, 0);
    torso.add(shoulder);
    // Smooth rounded pauldrons (no spikes on Old Zaku I!)
    addPart(shoulder, new THREE.SphereGeometry(1.25 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.armorPrimary, side * 0.32 * s, 0.05 * s, 0, 0, 0, -side * 0.3);
    const arm = new THREE.Group();
    arm.position.set(side * 0.3 * s, -0.3 * s, 0);
    shoulder.add(arm);
    const armSock = createSocketGroup(slot, id, arm);
    addPart(armSock, new THREE.CylinderGeometry(0.64 * s, 0.6 * s, m.upperArmLen * 0.88, 12), mats.armorPrimary, 0, -m.upperArmLen * 0.45, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -m.upperArmLen * 0.92, 0);
    arm.add(elbow);
    addJointDrum(elbow, mats.innerFrame, 0.46 * s, 1.18 * s, 0, 0, 0, 'x');
    addPart(elbow, new THREE.CylinderGeometry(0.7 * s, 0.64 * s, m.forearmLen * 0.82, 12), mats.armorPrimary, 0, -m.forearmLen * 0.45, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -m.forearmLen * 0.92, 0);
    elbow.add(hand);
    addPart(hand, new THREE.BoxGeometry(0.9 * s, 0.78 * s, 0.96 * s), mats.innerFrame, 0, -0.35 * s, 0);
    return { shoulder, arm, elbow, hand, armSock };
  };
  const left = mkArm(-1, 'left_arm', unitDef.sockets.leftArm);
  const right = mkArm(1, 'right_arm', unitDef.sockets.rightArm);

  const shieldMount = new THREE.Group();
  left.elbow.add(shieldMount);
  const shieldSocket = createSocketGroup('shield', 'zaku1_no_shield', shieldMount);
  const leftWeaponMount = new THREE.Group();
  left.hand.add(leftWeaponMount);
  const lwSocket = createSocketGroup('left_weapon', 'heat_hawk', leftWeaponMount);
  const rightWeaponMount = new THREE.Group();
  right.hand.add(rightWeaponMount);
  const rwSocket = createSocketGroup('right_weapon', 'zaku_machine_gun', rightWeaponMount);
  addPart(rwSocket, new THREE.BoxGeometry(0.5 * s, 0.66 * s, 3.0 * s), mats.innerFrame, 0, 0.1 * s, -1.5 * s);
  addPart(rwSocket, new THREE.CylinderGeometry(0.8 * s, 0.8 * s, 0.42 * s, 14), mats.armorSecondary, 0, 0.78 * s, -1.4 * s);

  const legsRoot = new THREE.Group();
  root.add(legsRoot);
  const legsSocket = createSocketGroup('legs', unitDef.sockets.legs, legsRoot);
  const mkLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * m.hipHalfSpan, m.hipY, 0);
    root.add(hip);
    addPart(hip, new THREE.CylinderGeometry(0.9 * s, 0.84 * s, m.thighLen * 0.92, 12), mats.armorPrimary, 0, -m.thighLen * 0.46, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -m.thighLen, 0);
    hip.add(knee);
    addJointDrum(knee, mats.innerFrame, 0.56 * s, 1.48 * s, 0, 0, 0, 'x');
    addPart(knee, new THREE.CylinderGeometry(0.9 * s, 1.38 * s, m.shinLen * 0.92, 14), mats.armorPrimary, 0, -m.shinLen * 0.48, 0.06 * s);
    const ankle = new THREE.Group();
    ankle.position.set(0, -m.shinLen, 0);
    knee.add(ankle);
    addPart(ankle, new THREE.BoxGeometry(2.0 * s, m.footH * 0.56, 3.05 * s), mats.armorSecondary, 0, -m.footH + m.footH * 0.28, -0.3 * s);
    addPart(ankle, new THREE.BoxGeometry(1.56 * s, m.footH * 0.46, 2.38 * s), mats.armorPrimary, 0, -m.footH * 0.22, -0.22 * s, 0.1);
    return { hip, knee, ankle };
  };
  const leftLeg = mkLeg(-1);
  const rightLeg = mkLeg(1);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.15 * s, -3.2 * s);
  rightWeaponMount.add(muzzleAnchor);
  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.position.set(0, absH + chestH * 0.5, -m.torsoDepth * 0.72);
  torso.add(cockpitEyeAnchor);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: headSocket,
    torso: torsoSocket,
    left_arm: left.armSock,
    right_arm: right.armSock,
    legs: legsSocket,
    backpack: backpackSocket,
    left_weapon: lwSocket,
    right_weapon: rwSocket,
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
    frontSkirtL: null,
    frontSkirtR: null,
    thrusterPlumes,
    saberBlades: [],
    muzzleAnchor,
    cockpitEyeAnchor,
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats),
  };
}

/** Builds a tiny EVA Normal-Suit Human Pilot (EFF or Zeon livery). */
export function buildPilotRig(
  unitDef: GundamUnitDef,
  opts: SupportRigBuildOptions = {},
): GundamArticulatedRig {
  const isEff = unitDef.camp === 'camp_a';
  const h = unitDef.heightM;
  const s = h / 3.4;
  const m = computeUnitRigMetrics(h, unitDef.cockpitEyeRatio, 'standard');
  const mats = createGundamMaterialSet(unitDef.palette, {
    sharedTextures: opts.sharedTextures,
    isSoftwareGl: opts.isSoftwareGl,
    reducedFlashing: opts.reducedFlashing,
    overridePrimaryHex: isEff ? '#edf2f7' : '#d6b47c',
    overrideSecondaryHex: isEff ? '#d96b27' : '#4f6d4a',
    overrideAccentHex: isEff ? '#1e4ea8' : '#b83232',
    overrideVisorHex: isEff ? '#44d8ff' : '#ffd166',
    thrusterColorHex: '#7dd3fc',
  });
  const thrusterPlumes: THREE.Mesh[] = [];
  const root = new THREE.Group();
  root.name = `gundam_rig_${unitDef.id}`;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, m.hipY, 0);
  root.add(pelvis);
  const torso = new THREE.Group();
  torso.position.set(0, m.waistY - m.hipY, 0);
  pelvis.add(torso);
  const torsoSocket = createSocketGroup('torso', unitDef.sockets.torso, torso);
  const chestH = m.neckY - m.chestBaseY + (m.chestBaseY - m.waistY);
  addPart(torsoSocket, new THREE.CapsuleGeometry(0.42 * s, chestH * 0.56, 6, 12), mats.armorPrimary, 0, chestH * 0.5, 0);
  // Chest life-support control unit
  addPart(torsoSocket, new THREE.BoxGeometry(0.48 * s, 0.36 * s, 0.24 * s), mats.armorSecondary, 0, chestH * 0.55, -0.44 * s);

  const backpack = new THREE.Group();
  backpack.position.set(0, chestH * 0.56, 0.42 * s);
  torso.add(backpack);
  const backpackSocket = createSocketGroup('backpack', unitDef.sockets.backpack, backpack);
  addPart(backpackSocket, new THREE.BoxGeometry(0.62 * s, 0.72 * s, 0.34 * s), mats.innerFrame, 0, 0, 0.14 * s);
  const plumeGeo = createPlumeConeGeometry(0.11 * s, 0.75 * s);
  for (const dx of [-0.18 * s, 0.18 * s]) {
    const plume = addPart(backpackSocket, plumeGeo.clone(), mats.thrusterPlume, dx, -0.35 * s, 0.18 * s, 0.2, 0, 0, { castShadow: false, receiveShadow: false });
    plume.userData.baseScaleY = 1;
    thrusterPlumes.push(plume);
  }

  const neck = new THREE.Group();
  neck.position.set(0, chestH, 0);
  torso.add(neck);
  const head = new THREE.Group();
  head.position.set(0, m.proportions.headH * h * 0.5, 0);
  neck.add(head);
  const headSocket = createSocketGroup('head', unitDef.sockets.head, head);
  addPart(headSocket, new THREE.SphereGeometry(0.36 * s, 14, 12), mats.armorPrimary, 0, 0, 0);
  addPart(headSocket, new THREE.SphereGeometry(0.28 * s, 12, 10), mats.visorGlass, 0, 0.02 * s, -0.16 * s, 0, 0, 0, { castShadow: false });

  const mkArm = (side: -1 | 1, slot: GundamSocketSlot, id: string) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.52 * s, chestH * 0.82, 0);
    torso.add(shoulder);
    const arm = new THREE.Group();
    shoulder.add(arm);
    const sock = createSocketGroup(slot, id, arm);
    addPart(sock, new THREE.CapsuleGeometry(0.14 * s, 0.45 * s, 4, 8), mats.armorPrimary, 0, -0.35 * s, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.68 * s, 0);
    arm.add(elbow);
    addPart(elbow, new THREE.CapsuleGeometry(0.12 * s, 0.42 * s, 4, 8), mats.armorSecondary, 0, -0.32 * s, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -0.56 * s, 0);
    elbow.add(hand);
    return { shoulder, arm, elbow, hand, sock };
  };
  const left = mkArm(-1, 'left_arm', unitDef.sockets.leftArm);
  const right = mkArm(1, 'right_arm', unitDef.sockets.rightArm);
  const rwMount = new THREE.Group();
  right.hand.add(rwMount);
  const rwSocket = createSocketGroup('right_weapon', 'pilot_beam_pistol', rwMount);
  addPart(rwSocket, new THREE.BoxGeometry(0.12 * s, 0.16 * s, 0.52 * s), mats.innerFrame, 0, 0, -0.25 * s);
  const lwMount = new THREE.Group();
  left.hand.add(lwMount);
  const lwSocket = createSocketGroup('left_weapon', 'none', lwMount);
  const shieldMount = new THREE.Group();
  left.elbow.add(shieldMount);
  const shieldSocket = createSocketGroup('shield', 'none', shieldMount);

  const legsRoot = new THREE.Group();
  root.add(legsRoot);
  const legsSocket = createSocketGroup('legs', unitDef.sockets.legs, legsRoot);
  const mkLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.22 * s, m.hipY, 0);
    root.add(hip);
    addPart(hip, new THREE.CapsuleGeometry(0.16 * s, m.thighLen * 0.7, 4, 8), mats.armorPrimary, 0, -m.thighLen * 0.5, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -m.thighLen, 0);
    hip.add(knee);
    addPart(knee, new THREE.CapsuleGeometry(0.14 * s, m.shinLen * 0.7, 4, 8), mats.armorSecondary, 0, -m.shinLen * 0.5, 0);
    const ankle = new THREE.Group();
    ankle.position.set(0, -m.shinLen, 0);
    knee.add(ankle);
    addPart(ankle, new THREE.BoxGeometry(0.28 * s, m.footH, 0.54 * s), mats.innerFrame, 0, -m.footH * 0.5, -0.08 * s);
    return { hip, knee, ankle };
  };
  const leftLeg = mkLeg(-1);
  const rightLeg = mkLeg(1);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0, -0.58 * s);
  rwMount.add(muzzleAnchor);
  const cockpitEyeAnchor = new THREE.Object3D();
  cockpitEyeAnchor.position.set(0, 0.04 * s, -0.36 * s);
  head.add(cockpitEyeAnchor);

  const socketGroups: Record<GundamSocketSlot, THREE.Group> = {
    head: headSocket,
    torso: torsoSocket,
    left_arm: left.sock,
    right_arm: right.sock,
    legs: legsSocket,
    backpack: backpackSocket,
    left_weapon: lwSocket,
    right_weapon: rwSocket,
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
    rightWeaponMount: rwMount,
    leftWeaponMount: lwMount,
    frontSkirtL: null,
    frontSkirtR: null,
    thrusterPlumes,
    saberBlades: [],
    muzzleAnchor,
    cockpitEyeAnchor,
    socketGroups,
    dispose: () => disposeArticulatedRig(root, mats),
  };
}
