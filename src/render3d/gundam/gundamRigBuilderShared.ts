/**
 * Project G-COMMAND (Mobile Suit Command) — Shared Articulated Rig Builders
 * (`src/render3d/gundam/gundamRigBuilderShared.ts`)
 *
 * Reusable geometry utilities, joint handle contract, and safe disposal for
 * all procedural Mobile Suit, Mobile Armor, Fighter, and Carrier rigs.
 *
 * Every mesh built with `addPart` tracks `userData.ownsGeometry = true` so
 * `disposeGundamRig()` cleanly frees every buffer without leaking GPU memory.
 */

import * as THREE from 'three';
import type { GundamSocketSlot } from '../../gundam/gundamTypes.ts';
import type { GundamMaterialSet } from './gundamMaterials.ts';
import type { GundamRigMetrics } from './gundamRigTypes.ts';

/** Standard articulated handles exposed to kinematics, weapons, cameras & Hangar turntable. */
export interface GundamArticulatedRig {
  readonly unitId: string;
  readonly modelCode: string;
  readonly root: THREE.Group;
  readonly metrics: GundamRigMetrics;
  readonly materialSet: GundamMaterialSet;
  readonly pelvis: THREE.Group;
  readonly torso: THREE.Group;
  readonly neck: THREE.Group;
  readonly head: THREE.Group;
  readonly monoEyeTrack: THREE.Group | null;
  readonly leftShoulder: THREE.Group;
  readonly leftArm: THREE.Group;
  readonly leftElbow: THREE.Group;
  readonly leftHand: THREE.Group;
  readonly rightShoulder: THREE.Group;
  readonly rightArm: THREE.Group;
  readonly rightElbow: THREE.Group;
  readonly rightHand: THREE.Group;
  readonly leftHip: THREE.Group;
  readonly leftKnee: THREE.Group;
  readonly leftAnkle: THREE.Group;
  readonly rightHip: THREE.Group;
  readonly rightKnee: THREE.Group;
  readonly rightAnkle: THREE.Group;
  readonly backpack: THREE.Group;
  readonly shieldMount: THREE.Group;
  readonly rightWeaponMount: THREE.Group;
  readonly leftWeaponMount: THREE.Group;
  readonly frontSkirtL: THREE.Group | null;
  readonly frontSkirtR: THREE.Group | null;
  /** Additive thruster cones scaled dynamically by boost/throttle. */
  readonly thrusterPlumes: THREE.Mesh[];
  /** Emissive melee blade meshes toggled visible during slash combos. */
  readonly saberBlades: THREE.Mesh[];
  /** World-space reference anchor for primary ranged muzzle flash & beam spawn. */
  readonly muzzleAnchor: THREE.Object3D;
  /** World-space reference anchor for true first-person cockpit eye origin. */
  readonly cockpitEyeAnchor: THREE.Object3D;
  /** Optional catapult/hangar deck launch centerlines (White Base twin bays, Musai ventral bay). */
  readonly launchBayAnchors?: THREE.Object3D[];
  /** Clear interior launch tunnel dimensions in meters (verified >= MS clearance). */
  readonly launchBayClearance?: {
    readonly widthM: number;
    readonly heightM: number;
    readonly lengthM: number;
  };
  /** Standardized 9-slot Gunpla Breaker / `.glb` replacement map. */
  readonly socketGroups: Record<GundamSocketSlot, THREE.Group>;
  /** Free all owned geometries and materials created for this rig. */
  readonly dispose: () => void;
}

/** Creates a centered beveled armor plate from 2D XY contour points. */
export function createBeveledPlateGeometry(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize = 0.04,
  bevelThickness = 0.04,
  bevelSegments = 2,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (points.length > 0) {
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], points[i][1]);
    }
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth),
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a flared thruster vernier nozzle bell aligned along `-Y` (exhaust downward). */
export function createVernierBellGeometry(
  topRadius: number,
  bottomRadius: number,
  height: number,
  segments = 14,
): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(topRadius * 0.42, height * 0.5),
    new THREE.Vector2(topRadius * 0.85, height * 0.46),
    new THREE.Vector2(topRadius, height * 0.25),
    new THREE.Vector2(bottomRadius * 0.82, -height * 0.1),
    new THREE.Vector2(bottomRadius, -height * 0.5),
    new THREE.Vector2(bottomRadius * 0.84, -height * 0.5),
    new THREE.Vector2(topRadius * 0.55, height * 0.12),
    new THREE.Vector2(topRadius * 0.35, height * 0.4),
  ];
  const geo = new THREE.LatheGeometry(pts, Math.max(8, segments));
  geo.computeVertexNormals();
  return geo;
}

/** Creates a tapered thruster exhaust cone extending along `-Y`. */
export function createPlumeConeGeometry(radius: number, length: number): THREE.ConeGeometry {
  const geo = new THREE.ConeGeometry(radius, length, 10, 1, true);
  // Tip points downward (-Y), base sits at y = 0
  geo.rotateX(Math.PI);
  geo.translate(0, -length * 0.5, 0);
  return geo;
}

export function addPart(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  opts?: { castShadow?: boolean; receiveShadow?: boolean; name?: string },
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (rx !== 0 || ry !== 0 || rz !== 0) {
    mesh.rotation.set(rx, ry, rz);
  }
  mesh.castShadow = opts?.castShadow ?? true;
  mesh.receiveShadow = opts?.receiveShadow ?? true;
  if (opts?.name) mesh.name = opts.name;
  mesh.userData.ownsGeometry = true;
  parent.add(mesh);
  return mesh;
}

/** Adds an inner-frame cylindrical hydraulic strut / joint drum. */
export function addJointDrum(
  parent: THREE.Object3D,
  material: THREE.Material,
  radius: number,
  length: number,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'y' | 'z' = 'x',
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius, radius, length, 12);
  const rx = axis === 'z' ? Math.PI * 0.5 : 0;
  const rz = axis === 'x' ? Math.PI * 0.5 : 0;
  return addPart(parent, geo, material, x, y, z, rx, 0, rz);
}

/** Creates an empty socket group preserving exact Gunpla Breaker slot metadata. */
export function createSocketGroup(
  slot: GundamSocketSlot,
  partId: string,
  parent: THREE.Object3D,
): THREE.Group {
  const g = new THREE.Group();
  g.name = `socket_${slot}_${partId}`;
  g.userData.socketSlot = slot;
  g.userData.partId = partId;
  parent.add(g);
  return g;
}

/** Creates a disposable rig subtree freeing all owned geometries (materials owned by MaterialSet). */
export function disposeArticulatedRig(
  root: THREE.Group,
  materialSet: GundamMaterialSet,
  extraMaterials: readonly THREE.Material[] = [],
): void {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.userData?.ownsGeometry && mesh.geometry && !disposedGeos.has(mesh.geometry)) {
      mesh.geometry.dispose();
      disposedGeos.add(mesh.geometry);
    }
  });
  for (const m of extraMaterials) {
    m.dispose();
  }
  materialSet.dispose();
}
