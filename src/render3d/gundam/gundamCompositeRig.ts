/**
 * Project G-COMMAND (Mobile Suit Command) — Composite Kitbash Rig Builder
 * (`src/render3d/gundam/gundamCompositeRig.ts`)
 *
 * Builds a unified, fully articulated 3D Gunpla rig from a `GundamLoadoutVisualSpec`:
 * 1. Constructs the base unit rig with 4-channel custom paint overrides.
 * 2. Grafts compatible Mobile Suit body/weapon sockets from donor units while
 *    rebinding every donor mesh material onto the host's `materialSet` so custom
 *    paint applies seamlessly with zero color seams or GPU memory leaks.
 * 3. Mounts up to 4 procedural Builder Parts (Wing Binders, Missile Pods, Radome,
 *    Fuel Tanks, Vulcan Pod, Stabilizer Fins, Shield Rack, Commander Crest).
 * 4. Exposes `applyGunplaPaintPalette()` for zero-rebuild instant swatch updates.
 */

import * as THREE from 'three';
import { GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import {
  BUILDER_PART_MAP,
  MAX_BUILDER_PARTS,
  type GundamLoadoutVisualSpec,
} from '../../gundam/gundamMeta.ts';
import type { GundamFactionPalette, GundamSocketSlot } from '../../gundam/gundamTypes.ts';
import { buildBuilderPartMesh } from './gundamBuilderMeshes.ts';
import {
  canSwapSocketBetweenUnits,
  computeBuilderMountTransform,
  computeCompositeScaleFactor,
  isMsChassisClass,
  sanitizeGunplaPalette,
} from './gundamCompositeMath.ts';
import type { GundamMaterialSet } from './gundamMaterials.ts';
import type { GundamArticulatedRig } from './gundamRigBuilderShared.ts';
import { buildGundamUnitRig, type UnifiedRigBuildOptions } from './gundamRigFactory.ts';

export interface CompositeRigMeta {
  readonly baseUnitId: string;
  readonly swappedSlots: readonly GundamSocketSlot[];
  readonly skippedSlots: readonly GundamSocketSlot[];
  readonly attachedBuilderPartIds: readonly string[];
  readonly skippedBuilderPartIds: readonly string[];
}

export interface CompositeRigBuildResult {
  readonly rig: GundamArticulatedRig;
  readonly meta: CompositeRigMeta;
}

/** Maps a donor mesh's material reference to the matching role inside the base `materialSet`. */
function mapMaterialToBaseSet(
  mat: THREE.Material,
  donorMats: GundamMaterialSet,
  baseMats: GundamMaterialSet,
): THREE.Material {
  if (mat === donorMats.armorPrimary) return baseMats.armorPrimary;
  if (mat === donorMats.armorSecondary) return baseMats.armorSecondary;
  if (mat === donorMats.armorAccent) return baseMats.armorAccent;
  if (mat === donorMats.armorYellowTrim) return baseMats.armorYellowTrim;
  if (mat === donorMats.innerFrame) return baseMats.innerFrame;
  if (mat === donorMats.brushedMetal) return baseMats.brushedMetal;
  if (mat === donorMats.conduitRubber) return baseMats.conduitRubber;
  if (mat === donorMats.visorGlass) return baseMats.visorGlass;
  if (mat === donorMats.sensorGlow) return baseMats.sensorGlow;
  if (mat === donorMats.thrusterNozzle) return baseMats.thrusterNozzle;
  if (mat === donorMats.thrusterPlume) return baseMats.thrusterPlume;
  if (mat === donorMats.warningDecal) return baseMats.warningDecal;
  return mat;
}

function isOwnedGeometryMesh(obj: THREE.Object3D): obj is THREE.Mesh {
  return Boolean((obj as THREE.Mesh).isMesh);
}

/** Removes and disposes direct Mesh children (plus non-preserved Groups) from a container. */
function clearDirectGeometryChildren(
  target: THREE.Object3D,
  preserveNames?: ReadonlySet<string>,
): void {
  for (const child of [...target.children]) {
    if (child.userData?.preserveOnGlbSwap) continue;
    if (preserveNames && preserveNames.has(child.name)) continue;
    // Never remove articulated joint Groups when clearing mesh slots
    if (!isOwnedGeometryMesh(child) && child.name && (
      child.name.includes('hip') ||
      child.name.includes('knee') ||
      child.name.includes('ankle') ||
      child.name.includes('elbow') ||
      child.name.includes('hand') ||
      child.name.includes('mount') ||
      child.name.includes('socket_') ||
      child.name === 'left_arm' ||
      child.name === 'right_arm' ||
      child.name === 'backpack' ||
      child.name === 'head' ||
      child.name === 'neck' ||
      child.name === 'left_shoulder' ||
      child.name === 'right_shoulder'
    )) {
      continue;
    }
    target.remove(child);
    child.traverse((obj) => {
      if (isOwnedGeometryMesh(obj) && obj.userData?.ownsGeometry) {
        obj.geometry?.dispose();
      }
    });
  }
}

/**
 * Clones direct mesh children (or mono-eye / nested armor sub-groups) from `donorParent`
 * into `baseParent`, rebinding materials to `baseMats` and returning any newly tracked
 * thruster plume meshes.
 */
function transferGeometryChildren(
  donorParent: THREE.Object3D,
  baseParent: THREE.Object3D,
  donorMats: GundamMaterialSet,
  baseMats: GundamMaterialSet,
  scaleFactor: number,
  skipChildNames?: ReadonlySet<string>,
  outPlumes?: THREE.Mesh[],
  outSabers?: THREE.Mesh[],
  donorPlumeSet?: ReadonlySet<THREE.Mesh>,
  donorSaberSet?: ReadonlySet<THREE.Mesh>,
  outExtraMaterials?: THREE.Material[],
): void {
  for (const child of donorParent.children) {
    if (skipChildNames && skipChildNames.has(child.name)) continue;
    // Do not pull articulated child rigs along when copying a joint's own armor plates
    if (
      child.name === 'left_shoulder' ||
      child.name === 'right_shoulder' ||
      child.name === 'left_elbow' ||
      child.name === 'right_elbow' ||
      child.name === 'left_hand' ||
      child.name === 'right_hand' ||
      child.name === 'left_knee' ||
      child.name === 'right_knee' ||
      child.name === 'left_ankle' ||
      child.name === 'right_ankle' ||
      child.name === 'shield_mount' ||
      child.name === 'left_weapon_mount' ||
      child.name === 'right_weapon_mount' ||
      child.name === 'backpack' ||
      child.name === 'neck' ||
      child.name === 'head' ||
      child.name === 'muzzle_anchor' ||
      child.name === 'cockpit_eye_anchor' ||
      child.name.startsWith('socket_')
    ) {
      continue;
    }

    const cloned = child.clone(true);
    if (scaleFactor !== 1.0) {
      cloned.scale.multiplyScalar(scaleFactor);
      cloned.position.multiplyScalar(scaleFactor);
    }

    // Deep-clone owned geometries & rebind material references onto baseRig.materialSet
    const pairTraverse = (src: THREE.Object3D, dst: THREE.Object3D) => {
      if (isOwnedGeometryMesh(src) && isOwnedGeometryMesh(dst)) {
        if (src.geometry) {
          dst.geometry = src.geometry.clone();
          dst.userData.ownsGeometry = true;
        }
        const origMat = Array.isArray(src.material) ? src.material[0] : src.material;
        const mapped = mapMaterialToBaseSet(origMat, donorMats, baseMats);
        if (mapped === origMat && origMat !== baseMats.armorPrimary) {
          // Track standalone cloned material (e.g. saber blade plasma) for clean disposal
          const matClone = origMat.clone();
          dst.material = matClone;
          outExtraMaterials?.push(matClone);
        } else {
          dst.material = mapped;
        }
        if (outPlumes && donorPlumeSet?.has(src)) outPlumes.push(dst);
        if (outSabers && donorSaberSet?.has(src)) outSabers.push(dst);
      }
      const len = Math.min(src.children.length, dst.children.length);
      for (let i = 0; i < len; i++) {
        pairTraverse(src.children[i]!, dst.children[i]!);
      }
    };
    pairTraverse(child, cloned);
    baseParent.add(cloned);
  }
}

function pruneDeadMeshesFromArray(arr: THREE.Mesh[], root: THREE.Group): void {
  const live = new Set<THREE.Object3D>();
  root.traverse((o) => live.add(o));
  for (let i = arr.length - 1; i >= 0; i--) {
    if (!live.has(arr[i]!)) {
      arr.splice(i, 1);
    }
  }
}

/**
 * Updates a Gunpla rig's 4-channel paint scheme in place (zero geometry rebuild,
 * zero frame flicker while scrubbing color pickers).
 */
export function applyGunplaPaintPalette(
  rig: GundamArticulatedRig,
  paint: GundamFactionPalette,
): void {
  const unitDef = GUNDAM_UNITS[rig.unitId];
  const fallback: GundamFactionPalette = unitDef?.palette ?? {
    primary: '#eef2f6',
    secondary: '#1d4ed8',
    accent: '#dc2626',
    visor: '#facc15',
  };
  const clean = sanitizeGunplaPalette(paint, fallback);
  rig.materialSet.armorPrimary.color.set(clean.primary);
  rig.materialSet.armorSecondary.color.set(clean.secondary);
  rig.materialSet.armorAccent.color.set(clean.accent);
  rig.materialSet.visorGlass.color.set(clean.visor);
  rig.materialSet.visorGlass.emissive.set(clean.visor);
  rig.materialSet.sensorGlow.color.set(clean.visor);
  rig.materialSet.sensorGlow.emissive.set(clean.visor);
}

/**
 * Builds a complete custom Gunpla rig combining:
 * - base chassis + custom 4-channel paint
 * - compatible cross-unit MS socket grafting
 * - up to 4 procedural Builder Part attachments
 */
export function buildCompositeGundamRig(
  spec: GundamLoadoutVisualSpec,
  opts: UnifiedRigBuildOptions = {},
): CompositeRigBuildResult {
  const baseDef = GUNDAM_UNITS[spec.baseUnitId] ?? GUNDAM_UNITS.eff_rx78_2!;
  const cleanPaint = sanitizeGunplaPalette(spec.paint, baseDef.palette);

  const rig = buildGundamUnitRig(baseDef, {
    ...opts,
    overridePrimaryHex: cleanPaint.primary,
    overrideSecondaryHex: cleanPaint.secondary,
    overrideAccentHex: cleanPaint.accent,
    overrideVisorHex: cleanPaint.visor,
  });

  const swappedSlots: GundamSocketSlot[] = [];
  const skippedSlots: GundamSocketSlot[] = [];
  const extraMaterials: THREE.Material[] = [];
  let activeMonoEyeTrack: THREE.Group | null = rig.monoEyeTrack;

  // Cache temporary donor rigs so multi-slot swaps from the same donor build once.
  const donorCache = new Map<string, GundamArticulatedRig>();
  const getDonor = (donorId: string): GundamArticulatedRig | null => {
    const existing = donorCache.get(donorId);
    if (existing) return existing;
    const dDef = GUNDAM_UNITS[donorId];
    if (!dDef) return null;
    const built = buildGundamUnitRig(dDef, {
      sharedTextures: opts.sharedTextures,
      isSoftwareGl: opts.isSoftwareGl,
      reducedFlashing: opts.reducedFlashing,
    });
    donorCache.set(donorId, built);
    return built;
  };

  try {
    for (const [slot, donorUnitId] of Object.entries(spec.socketSourceUnitIds) as [
      GundamSocketSlot,
      string | undefined,
    ][]) {
      if (!donorUnitId || donorUnitId === baseDef.id) continue;
      const donorDef = GUNDAM_UNITS[donorUnitId];
      if (!canSwapSocketBetweenUnits(baseDef, donorDef, slot)) {
        skippedSlots.push(slot);
        continue;
      }
      const donorRig = getDonor(donorUnitId);
      if (!donorRig) {
        skippedSlots.push(slot);
        continue;
      }

      const scaleFactor = computeCompositeScaleFactor(baseDef.heightM, donorDef.heightM);
      const donorPlumeSet = new Set<THREE.Mesh>(donorRig.thrusterPlumes);
      const donorSaberSet = new Set<THREE.Mesh>(donorRig.saberBlades);

      if (slot === 'head') {
        clearDirectGeometryChildren(rig.socketGroups.head);
        transferGeometryChildren(
          donorRig.socketGroups.head,
          rig.socketGroups.head,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
          undefined,
          rig.thrusterPlumes,
          rig.saberBlades,
          donorPlumeSet,
          donorSaberSet,
          extraMaterials,
        );
        // Re-link mono-eye pivot if we grafted a Zeon head onto an EFF body (or vice-versa)
        let foundMono: THREE.Group | null = null;
        rig.socketGroups.head.traverse((o) => {
          if (o.name === 'mono_eye_track' && o instanceof THREE.Group) foundMono = o;
        });
        activeMonoEyeTrack = foundMono;
        swappedSlots.push(slot);
      } else if (slot === 'torso') {
        clearDirectGeometryChildren(rig.socketGroups.torso);
        transferGeometryChildren(
          donorRig.socketGroups.torso,
          rig.socketGroups.torso,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
          undefined,
          rig.thrusterPlumes,
          rig.saberBlades,
          donorPlumeSet,
          donorSaberSet,
          extraMaterials,
        );
        swappedSlots.push(slot);
      } else if (slot === 'backpack') {
        clearDirectGeometryChildren(rig.socketGroups.backpack);
        transferGeometryChildren(
          donorRig.socketGroups.backpack,
          rig.socketGroups.backpack,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
          undefined,
          rig.thrusterPlumes,
          rig.saberBlades,
          donorPlumeSet,
          donorSaberSet,
          extraMaterials,
        );
        swappedSlots.push(slot);
      } else if (slot === 'left_arm' || slot === 'right_arm') {
        const isLeft = slot === 'left_arm';
        const baseShoulder = isLeft ? rig.leftShoulder : rig.rightShoulder;
        const donorShoulder = isLeft ? donorRig.leftShoulder : donorRig.rightShoulder;
        const baseArmSock = isLeft ? rig.socketGroups.left_arm : rig.socketGroups.right_arm;
        const donorArmSock = isLeft ? donorRig.socketGroups.left_arm : donorRig.socketGroups.right_arm;
        const baseElbow = isLeft ? rig.leftElbow : rig.rightElbow;
        const donorElbow = isLeft ? donorRig.leftElbow : donorRig.rightElbow;
        const baseHand = isLeft ? rig.leftHand : rig.rightHand;
        const donorHand = isLeft ? donorRig.leftHand : donorRig.rightHand;

        // Swap pauldron armor on shoulder joint
        clearDirectGeometryChildren(baseShoulder);
        transferGeometryChildren(
          donorShoulder,
          baseShoulder,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
          undefined,
          rig.thrusterPlumes,
          rig.saberBlades,
          donorPlumeSet,
          donorSaberSet,
          extraMaterials,
        );
        // Swap upper arm sleeve inside arm socket
        clearDirectGeometryChildren(baseArmSock);
        transferGeometryChildren(
          donorArmSock,
          baseArmSock,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
        );
        // Swap elbow drum + forearm armor
        clearDirectGeometryChildren(baseElbow);
        transferGeometryChildren(
          donorElbow,
          baseElbow,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
        );
        // Swap manipulator hand block
        clearDirectGeometryChildren(baseHand);
        transferGeometryChildren(
          donorHand,
          baseHand,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
        );
        swappedSlots.push(slot);
      } else if (slot === 'legs') {
        const legPairs: ReadonlyArray<[THREE.Group, THREE.Group]> = [
          [rig.leftHip, donorRig.leftHip],
          [rig.leftKnee, donorRig.leftKnee],
          [rig.leftAnkle, donorRig.leftAnkle],
          [rig.rightHip, donorRig.rightHip],
          [rig.rightKnee, donorRig.rightKnee],
          [rig.rightAnkle, donorRig.rightAnkle],
        ];
        for (const [bJoint, dJoint] of legPairs) {
          clearDirectGeometryChildren(bJoint);
          transferGeometryChildren(
            dJoint,
            bJoint,
            donorRig.materialSet,
            rig.materialSet,
            scaleFactor,
            undefined,
            rig.thrusterPlumes,
            rig.saberBlades,
            donorPlumeSet,
            donorSaberSet,
            extraMaterials,
          );
        }
        swappedSlots.push(slot);
      } else if (slot === 'shield' || slot === 'left_weapon' || slot === 'right_weapon') {
        const baseSock = rig.socketGroups[slot];
        const donorSock = donorRig.socketGroups[slot];
        clearDirectGeometryChildren(baseSock);
        transferGeometryChildren(
          donorSock,
          baseSock,
          donorRig.materialSet,
          rig.materialSet,
          scaleFactor,
          undefined,
          rig.thrusterPlumes,
          rig.saberBlades,
          donorPlumeSet,
          donorSaberSet,
          extraMaterials,
        );
        swappedSlots.push(slot);
      }
      // Keep socket metadata synced to donor part ID so future `.glb` probes target grafted parts
      rig.socketGroups[slot].userData.partId = donorDef.id;
    }

    // Prune any thruster/saber mesh references removed during socket replacement
    pruneDeadMeshesFromArray(rig.thrusterPlumes, rig.root);
    pruneDeadMeshesFromArray(rig.saberBlades, rig.root);

    // Attach up to 4 procedural Builder Part accessories (MS chassis only — skips warships/balls/jets/pilots)
    const attachedBuilderPartIds: string[] = [];
    const skippedBuilderPartIds: string[] = [];
    const mountCounts: Record<string, number> = {};
    const allowBuilderParts = isMsChassisClass(baseDef.unitClass);
    for (const bpId of spec.builderPartIds.slice(0, MAX_BUILDER_PARTS)) {
      const def = BUILDER_PART_MAP[bpId];
      if (!def) continue;
      if (!allowBuilderParts) {
        skippedBuilderPartIds.push(def.id);
        continue;
      }
      const stackIdx = mountCounts[def.mount] ?? 0;
      mountCounts[def.mount] = stackIdx + 1;

      const xform = computeBuilderMountTransform(def.mount, rig.metrics, stackIdx);
      const builtPart = buildBuilderPartMesh(def, rig.materialSet);
      builtPart.group.position.set(xform.position.x, xform.position.y, xform.position.z);
      builtPart.group.rotation.set(xform.rotation.x, xform.rotation.y, xform.rotation.z);
      builtPart.group.scale.setScalar(xform.scale);

      let targetParent: THREE.Object3D = rig.backpack;
      if (def.mount === 'left_shoulder') targetParent = rig.leftShoulder;
      else if (def.mount === 'right_shoulder') targetParent = rig.rightShoulder;
      else if (def.mount === 'waist') targetParent = rig.pelvis;

      targetParent.add(builtPart.group);
      rig.thrusterPlumes.push(...builtPart.thrusterPlumes);
      extraMaterials.push(...builtPart.extraMaterials);
      attachedBuilderPartIds.push(def.id);
    }

    // Exact Box3 sole-to-deck grounding snap when legs are swapped (excludes additive plumes & sabers)
    if (swappedSlots.includes('legs')) {
      const ignored = new Set<THREE.Object3D>([...rig.thrusterPlumes, ...rig.saberBlades]);
      rig.root.updateMatrixWorld(true);
      const tmpBox = new THREE.Box3();
      let minY = Infinity;
      rig.root.traverse((obj) => {
        if (!isOwnedGeometryMesh(obj) || !obj.visible || ignored.has(obj)) return;
        if (obj.userData?.isBuilderPart) return;
        tmpBox.setFromObject(obj);
        if (!tmpBox.isEmpty() && tmpBox.min.y < minY) {
          minY = tmpBox.min.y;
        }
      });
      if (Number.isFinite(minY)) {
        rig.root.position.y -= minY;
      }
    }

    const baseDispose = rig.dispose;
    const compositeRig: GundamArticulatedRig = {
      ...rig,
      monoEyeTrack: activeMonoEyeTrack,
      dispose: () => {
        for (const m of extraMaterials) {
          m.dispose();
        }
        baseDispose();
      },
    };

    return {
      rig: compositeRig,
      meta: {
        baseUnitId: baseDef.id,
        swappedSlots,
        skippedSlots,
        attachedBuilderPartIds,
        skippedBuilderPartIds,
      },
    };
  } finally {
    // Always free every temporary donor rig cleanly (zero leaked GPU buffers/materials)
    for (const donor of donorCache.values()) {
      donor.dispose();
    }
  }
}
