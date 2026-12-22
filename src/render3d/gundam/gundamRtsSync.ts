/**
 * Project G-COMMAND (Mobile Suit Command) — M2a Zero-GC 3D Sync Bridge
 * (`src/render3d/gundam/gundamRtsSync.ts`)
 *
 * Maps live headless `GundamSim` state cleanly into Three.js WebGL2:
 * - Articulated Mobile Suit / Worker / Fighter / Carrier rigs keyed by `unit.id`
 *   (with faction-colored selection rings, hero/veterancy pips, and automatic disposal)
 * - Capturable neutral derelict Mobile Suits with ground capture progress rings
 * - Multi-part tactical RTS structures (`command_base`, `resource_extractor`, `ms_factory`,
 *   `flight_hangar`, `orbital_shipyard`, `tech_armory`, `defense_turret`) rising smoothly
 *   as `buildProgressSec / buildTimeSec` advances
 * - Faction **Area of Control / Influence** ground rings (shown during placement mode)
 * - Free-ground **Placement Preview Ghost** (emerald valid / coral invalid)
 * - Ground smart-order click marker ring & Relay ownership rings
 */

import * as THREE from 'three';
import { GUNDAM_STRUCTURES, GUNDAM_UNITS } from '../../gundam/gundamCatalog.ts';
import type {
  GundamCapturableSuit,
  InfluenceCircle,
} from '../../gundam/gundamRtsMacro.ts';
import type {
  GundamSim,
  GundamStructureEntity,
  GundamUnitEntity,
} from '../../gundam/gundamSim.ts';
import type { GundamLoadoutVisualSpec } from '../../gundam/gundamMeta.ts';
import type { GundamCamp, GundamStructureKind, GundamUnitClass } from '../../gundam/gundamTypes.ts';
import { buildCompositeGundamRig } from './gundamCompositeRig.ts';
import {
  createRigPoseState,
  updateGundamRigPose,
  type RigPoseState,
} from './gundamKinematics.ts';
import type { GundamArticulatedRig } from './gundamRigBuilderShared.ts';
import { buildGundamUnitRig } from './gundamRigFactory.ts';

export interface GundamRtsSyncOptions {
  readonly heroVisualSpec?: GundamLoadoutVisualSpec | null;
  readonly playerCamp?: GundamCamp;
  readonly isSoftwareGl?: boolean;
}

interface LiveUnitVisual {
  readonly unitId: number;
  readonly rig: GundamArticulatedRig;
  readonly pose: RigPoseState;
  readonly unitClass: GundamUnitClass;
  readonly selectRing: THREE.Mesh;
  readonly badgeRing: THREE.Mesh;
  lastX: number;
  lastZ: number;
}

interface LiveStructureVisual {
  readonly structureId: number;
  readonly group: THREE.Group;
  readonly body: THREE.Group;
  readonly progressRing: THREE.Mesh;
}

interface LiveCapturableVisual {
  readonly id: string;
  readonly rig: GundamArticulatedRig;
  readonly ring: THREE.Mesh;
}

export interface PlacementGhostState {
  readonly active: boolean;
  readonly kind: GundamStructureKind;
  readonly x: number;
  readonly z: number;
  readonly valid: boolean;
}

export interface GundamRtsSyncHandle {
  readonly root: THREE.Group;
  readonly sync: (
    sim: GundamSim,
    dt: number,
    elapsedSec: number,
    opts: {
      readonly selectedIds: ReadonlySet<number>;
      readonly selectedStructureId?: number | null;
      readonly playerCamp: GundamCamp;
      readonly showInfluence: boolean;
      readonly ghost: PlacementGhostState | null;
      readonly reducedFlashing: boolean;
      readonly hideUnitId?: number | null;
    },
  ) => void;
  readonly triggerOrderMarker: (x: number, z: number, colorHex?: string) => void;
  readonly getUnitRig: (unitId: number) => GundamArticulatedRig | null;
  readonly dispose: () => void;
}

function buildStructureMesh(kind: GundamStructureKind, camp: GundamCamp): {
  group: THREE.Group;
  body: THREE.Group;
  progressRing: THREE.Mesh;
} {
  const def = GUNDAM_STRUCTURES[kind];
  const group = new THREE.Group();
  group.name = `rts_struct_${kind}_${camp}`;
  const body = new THREE.Group();
  group.add(body);

  const primaryHex = camp === 'camp_a' ? '#dbe4f0' : '#4b5c4d';
  const trimHex = camp === 'camp_a' ? '#2563eb' : '#d97706';
  const glowHex = camp === 'camp_a' ? '#38bdf8' : '#f59e0b';

  const baseMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    roughness: 0.48,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.36,
    metalness: 0.45,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.65,
    metalness: 0.5,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: glowHex });

  const r = def.radiusM;
  const h = def.heightM;

  // Grounded slab foundation
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.96, r * 1.04, 1.8, kind === 'defense_turret' ? 8 : 6),
    darkMat,
  );
  plinth.position.y = 0.9;
  body.add(plinth);

  if (kind === 'command_base') {
    const core = new THREE.Mesh(new THREE.BoxGeometry(r * 1.15, h * 0.6, r * 1.15), baseMat);
    core.position.y = h * 0.3 + 1.8;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(r * 0.52, h * 0.55, r * 0.42), baseMat);
    tower.position.set(0, h * 0.72 + 1.8, -r * 0.2);
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, 1.6, r * 0.28), glowMat);
    beacon.position.set(0, h * 0.92 + 1.8, -r * 0.02);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(r * 1.22, 1.4, r * 1.22), trimMat);
    rim.position.y = h * 0.58 + 1.8;
    body.add(core, tower, beacon, rim);
  } else if (kind === 'ms_factory' || kind === 'flight_hangar' || kind === 'orbital_shipyard') {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(r * 1.45, h * 0.72, r * 1.1), baseMat);
    hall.position.y = h * 0.36 + 1.8;
    const arch = new THREE.Mesh(new THREE.BoxGeometry(r * 0.78, h * 0.52, 1.6), glowMat);
    arch.position.set(0, h * 0.26 + 1.8, r * 0.55);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, 1.8, r * 0.36), trimMat);
    roof.position.set(0, h * 0.72 + 2.4, -r * 0.25);
    body.add(hall, arch, roof);
  } else if (kind === 'tech_armory') {
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r * 0.8, h * 0.58, 8), baseMat);
    lab.position.y = h * 0.29 + 1.8;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      trimMat,
    );
    dome.position.y = h * 0.58 + 1.8;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, 0.7, 6, 18), glowMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = h * 0.46 + 1.8;
    body.add(lab, dome, ring);
  } else if (kind === 'defense_turret') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.62, h * 0.62, 8), baseMat);
    stalk.position.y = h * 0.31 + 1.8;
    const head = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, h * 0.32, r * 0.72), trimMat);
    head.position.y = h * 0.72 + 1.8;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, r * 1.3, 8), darkMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, h * 0.72 + 1.8, r * 0.65);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), glowMat);
    tip.position.set(0, h * 0.72 + 1.8, r * 1.32);
    body.add(stalk, head, barrel, tip);
  } else {
    // Resource Extractor
    const rigBase = new THREE.Mesh(new THREE.BoxGeometry(r * 1.0, h * 0.45, r * 1.0), trimMat);
    rigBase.position.y = h * 0.22 + 1.8;
    const siloL = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.24, h * 0.82, 10), baseMat);
    siloL.position.set(-r * 0.32, h * 0.41 + 1.8, 0);
    const siloR = siloL.clone();
    siloR.position.x = r * 0.32;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 8, 6), glowMat);
    cap.position.set(0, h * 0.52 + 1.8, 0);
    body.add(rigBase, siloL, siloR, cap);
  }

  const ringGeo = new THREE.RingGeometry(r * 1.06, r * 1.2, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: glowHex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const progressRing = new THREE.Mesh(ringGeo, ringMat);
  progressRing.rotation.x = -Math.PI * 0.5;
  progressRing.position.y = 0.25;
  group.add(progressRing);

  return { group, body, progressRing };
}

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) {
        for (const m of mat) m.dispose();
      } else {
        mat?.dispose();
      }
    }
  });
}

export function createGundamRtsSync(options: GundamRtsSyncOptions = {}): GundamRtsSyncHandle {
  const heroVisualSpec = options.heroVisualSpec ?? null;
  const heroPlayerCamp = options.playerCamp ?? 'camp_a';
  const isSoftwareGl = Boolean(options.isSoftwareGl);
  const root = new THREE.Group();
  root.name = 'gundam_rts_sync';

  const unitsGroup = new THREE.Group();
  const structuresGroup = new THREE.Group();
  const capturablesGroup = new THREE.Group();
  const influenceGroup = new THREE.Group();
  const relayRingGroup = new THREE.Group();
  root.add(unitsGroup, structuresGroup, capturablesGroup, influenceGroup, relayRingGroup);

  const unitVisuals = new Map<number, LiveUnitVisual>();
  const structureVisuals = new Map<number, LiveStructureVisual>();
  const capturableVisuals = new Map<string, LiveCapturableVisual>();
  const relayRings = new Map<string, THREE.Mesh>();
  const influencePool: THREE.Mesh[] = [];
  const influenceDiscPool: THREE.Mesh[] = [];

  // Shared ring geometries for selection / badges / influence / order markers
  const unitRingGeo = new THREE.RingGeometry(0.95, 1.18, 24);
  const badgeRingGeo = new THREE.RingGeometry(1.22, 1.36, 6);
  const influenceRingGeo = new THREE.RingGeometry(0.975, 1.0, 48);
  const influenceFillGeo = new THREE.CircleGeometry(1.0, 48);

  const selMatA = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const selMatB = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const heroBadgeMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vetBadgeMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const influenceLineMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const influenceFillMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.07,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Free ground placement ghost preview
  const ghostGeo = new THREE.CylinderGeometry(1, 1, 1, 18);
  const ghostMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
  ghostMesh.visible = false;
  root.add(ghostMesh);

  // Ground order pulse marker
  const orderGeo = new THREE.RingGeometry(0.7, 1.0, 24);
  const orderMat = new THREE.MeshBasicMaterial({
    color: '#52e4ff',
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const orderMesh = new THREE.Mesh(orderGeo, orderMat);
  orderMesh.rotation.x = -Math.PI * 0.5;
  orderMesh.visible = false;
  root.add(orderMesh);
  let orderTimer = 0;
  const orderDuration = 0.55;

  // Zero-GC pooled ground order path lines for selected units (max 64 simultaneous segments)
  const MAX_ORDER_LINES = 64;
  const orderLinePositions = new Float32Array(MAX_ORDER_LINES * 2 * 3);
  const orderLineColors = new Float32Array(MAX_ORDER_LINES * 2 * 3);
  const orderLineGeo = new THREE.BufferGeometry();
  orderLineGeo.setAttribute('position', new THREE.BufferAttribute(orderLinePositions, 3));
  orderLineGeo.setAttribute('color', new THREE.BufferAttribute(orderLineColors, 3));
  orderLineGeo.setDrawRange(0, 0);
  const orderLineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const orderLines = new THREE.LineSegments(orderLineGeo, orderLineMat);
  orderLines.frustumCulled = false;
  root.add(orderLines);

  // Selected friendly structure highlight ring + rally tether line + beacon marker
  const structSelRing = new THREE.Mesh(unitRingGeo, selMatA);
  structSelRing.rotation.x = -Math.PI * 0.5;
  structSelRing.position.y = 0.28;
  structSelRing.visible = false;
  root.add(structSelRing);

  const rallyLinePositions = new Float32Array(6);
  const rallyLineGeo = new THREE.BufferGeometry();
  rallyLineGeo.setAttribute('position', new THREE.BufferAttribute(rallyLinePositions, 3));
  const rallyLineMat = new THREE.LineBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const rallyLine = new THREE.Line(rallyLineGeo, rallyLineMat);
  rallyLine.visible = false;
  rallyLine.frustumCulled = false;
  root.add(rallyLine);

  const rallyFlagGeo = new THREE.ConeGeometry(3.2, 11, 6);
  const rallyFlagMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.85,
  });
  const rallyFlag = new THREE.Mesh(rallyFlagGeo, rallyFlagMat);
  rallyFlag.visible = false;
  root.add(rallyFlag);

  // Zero-GC vertical altitude drop-lines for airborne & zero-G units (RD §9.1 readability)
  const MAX_DROP_LINES = 96;
  const dropLinePositions = new Float32Array(MAX_DROP_LINES * 2 * 3);
  const dropLineColors = new Float32Array(MAX_DROP_LINES * 2 * 3);
  const dropLineGeo = new THREE.BufferGeometry();
  dropLineGeo.setAttribute('position', new THREE.BufferAttribute(dropLinePositions, 3));
  dropLineGeo.setAttribute('color', new THREE.BufferAttribute(dropLineColors, 3));
  dropLineGeo.setDrawRange(0, 0);
  const dropLineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const dropLines = new THREE.LineSegments(dropLineGeo, dropLineMat);
  dropLines.frustumCulled = false;
  root.add(dropLines);

  const ensureInfluencePool = (needed: number): void => {
    while (influencePool.length < needed) {
      const m = new THREE.Mesh(influenceRingGeo, influenceLineMat);
      m.rotation.x = -Math.PI * 0.5;
      m.position.y = 0.2;
      m.visible = false;
      influenceGroup.add(m);
      influencePool.push(m);

      const d = new THREE.Mesh(influenceFillGeo, influenceFillMat);
      d.rotation.x = -Math.PI * 0.5;
      d.position.y = 0.14;
      d.visible = false;
      influenceGroup.add(d);
      influenceDiscPool.push(d);
    }
  };

  const syncUnits = (
    sim: GundamSim,
    dt: number,
    selectedIds: ReadonlySet<number>,
    reducedFlashing: boolean,
    hideUnitId: number | null | undefined,
  ): void => {
    const aliveIds = new Set<number>();
    for (let i = 0; i < sim.units.length; i += 1) {
      const u: GundamUnitEntity = sim.units[i]!;
      if (!u.alive) continue;
      aliveIds.add(u.id);
      let vis = unitVisuals.get(u.id);
      if (!vis) {
        const def = GUNDAM_UNITS[u.defId];
        if (!def) continue;
        const useHeroComposite =
          Boolean(heroVisualSpec) &&
          Boolean(u.isHeroStarter) &&
          u.camp === heroPlayerCamp &&
          Boolean(GUNDAM_UNITS[heroVisualSpec!.baseUnitId]);
        const visualDef = useHeroComposite ? GUNDAM_UNITS[heroVisualSpec!.baseUnitId]! : def;
        const rig = useHeroComposite
          ? buildCompositeGundamRig(heroVisualSpec!, { isSoftwareGl }).rig
          : buildGundamUnitRig(def, { isSoftwareGl });
        const ringRadius = Math.max(def.radiusM, visualDef.radiusM);
        const selectRing = new THREE.Mesh(unitRingGeo, u.camp === 'camp_a' ? selMatA : selMatB);
        selectRing.rotation.x = -Math.PI * 0.5;
        selectRing.position.y = 0.22;
        selectRing.scale.setScalar(ringRadius * 1.35);
        selectRing.visible = false;

        const badgeRing = new THREE.Mesh(badgeRingGeo, heroBadgeMat);
        badgeRing.rotation.x = -Math.PI * 0.5;
        badgeRing.position.y = 0.28;
        badgeRing.scale.setScalar(ringRadius * 1.25);
        badgeRing.visible = false;

        unitsGroup.add(rig.root, selectRing, badgeRing);
        vis = {
          unitId: u.id,
          rig,
          pose: createRigPoseState(rig),
          unitClass: visualDef.unitClass,
          selectRing,
          badgeRing,
          lastX: u.x,
          lastZ: u.z,
        };
        unitVisuals.set(u.id, vis);
      }

      const def = GUNDAM_UNITS[u.defId]!;
      vis.rig.root.position.set(u.x, u.y, u.z);
      // Sim yaw 0 = +Z, Three.js rigs face -Z at rotY=0 -> offset by PI
      vis.rig.root.rotation.set(0, u.yaw + Math.PI, 0);
      vis.rig.root.visible = hideUnitId !== u.id;

      const speedMps = Math.hypot(u.vx, u.vz);
      updateGundamRigPose(
        vis.rig,
        vis.pose,
        {
          speedMps,
          maxSpeedMps: def.moveSpeedMps,
          verticalSpeedMps: u.vy,
          isBoosting: u.boostActive,
          isAirborne: !u.grounded && u.y > 0.5,
          isBlocking: u.shieldHp > 0 && u.orderKind === 'focus_unit',
          isStaggered: u.staggerTimer > 0,
          landingLag01: Math.min(1, u.landingLagTimer * 2),
          aimPitchRad: u.pitch,
          reducedFlashing,
        },
        dt,
        vis.unitClass,
      );

      vis.selectRing.position.set(u.x, 0.22, u.z);
      vis.selectRing.visible = selectedIds.has(u.id);

      const rank = u.veterancyRank ?? 'rookie';
      if (u.isHeroStarter || rank === 'ace') {
        vis.badgeRing.material = heroBadgeMat;
        vis.badgeRing.position.set(u.x, 0.28, u.z);
        vis.badgeRing.visible = true;
      } else if (rank === 'veteran' || rank === 'regular') {
        vis.badgeRing.material = vetBadgeMat;
        vis.badgeRing.position.set(u.x, 0.28, u.z);
        vis.badgeRing.visible = true;
      } else {
        vis.badgeRing.visible = false;
      }

      vis.lastX = u.x;
      vis.lastZ = u.z;
    }

    // Remove & dispose destroyed unit rigs cleanly
    for (const [id, vis] of unitVisuals) {
      if (!aliveIds.has(id)) {
        unitsGroup.remove(vis.rig.root, vis.selectRing, vis.badgeRing);
        vis.rig.dispose();
        unitVisuals.delete(id);
      }
    }
  };

  const syncStructures = (sim: GundamSim): void => {
    const aliveIds = new Set<number>();
    for (let i = 0; i < sim.structures.length; i += 1) {
      const s: GundamStructureEntity = sim.structures[i]!;
      if (!s.alive) continue;
      aliveIds.add(s.id);
      let vis = structureVisuals.get(s.id);
      if (!vis) {
        const built = buildStructureMesh(s.kind, s.camp);
        built.group.position.set(s.x, s.y, s.z);
        structuresGroup.add(built.group);
        vis = { structureId: s.id, ...built };
        structureVisuals.set(s.id, vis);
      }
      const prog = s.built ? 1 : Math.max(0.22, s.buildProgressSec / Math.max(0.1, s.buildTimeSec));
      vis.body.scale.set(1, prog, 1);
      const mat = vis.progressRing.material as THREE.MeshBasicMaterial;
      mat.opacity = s.built ? 0.35 : 0.78;
      vis.progressRing.scale.setScalar(s.built ? 1.0 : 0.65 + 0.35 * prog);
    }

    for (const [id, vis] of structureVisuals) {
      if (!aliveIds.has(id)) {
        structuresGroup.remove(vis.group);
        disposeObjectTree(vis.group);
        structureVisuals.delete(id);
      }
    }
  };

  const syncCapturables = (sim: GundamSim, elapsedSec: number, reducedFlashing: boolean): void => {
    for (let i = 0; i < sim.capturables.length; i += 1) {
      const cap: GundamCapturableSuit = sim.capturables[i]!;
      let vis = capturableVisuals.get(cap.id);
      if (cap.captured) {
        if (vis) {
          capturablesGroup.remove(vis.rig.root, vis.ring);
          vis.rig.dispose();
          capturableVisuals.delete(cap.id);
        }
        continue;
      }
      if (!vis) {
        const def = GUNDAM_UNITS[cap.defId];
        if (!def) continue;
        const rig = buildGundamUnitRig(def);
        rig.root.position.set(cap.x, cap.y, cap.z);
        rig.root.rotation.set(0, cap.yaw + Math.PI, 0);
        // Subtle powered-down crouch tilt so neutral derelict suits read distinctly
        rig.torso.rotation.x = 0.14;
        const ringMat = new THREE.MeshBasicMaterial({
          color: '#facc15',
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(unitRingGeo, ringMat);
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(cap.x, 0.28, cap.z);
        ring.scale.setScalar(cap.captureRadiusM * 0.85);
        capturablesGroup.add(rig.root, ring);
        vis = { id: cap.id, rig, ring };
        capturableVisuals.set(cap.id, vis);
      }
      const ringMat = vis.ring.material as THREE.MeshBasicMaterial;
      if (cap.capturingCamp === 'camp_a') ringMat.color.set('#38bdf8');
      else if (cap.capturingCamp === 'camp_b') ringMat.color.set('#f59e0b');
      else ringMat.color.set('#facc15');
      const calm = reducedFlashing ? 0.6 : 0.55 + 0.2 * Math.sin(elapsedSec * 2.5);
      ringMat.opacity = calm;
    }
  };

  const syncRelays = (sim: GundamSim): void => {
    for (let i = 0; i < sim.relays.length; i += 1) {
      const r = sim.relays[i]!;
      let mesh = relayRings.get(r.id);
      if (!mesh) {
        const mat = new THREE.MeshBasicMaterial({
          color: '#94a3b8',
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        mesh = new THREE.Mesh(unitRingGeo, mat);
        mesh.rotation.x = -Math.PI * 0.5;
        mesh.position.set(r.x, 0.16, r.z);
        mesh.scale.setScalar(r.captureRadiusM);
        relayRingGroup.add(mesh);
        relayRings.set(r.id, mesh);
      }
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (r.owner === 'camp_a') mat.color.set('#38bdf8');
      else if (r.owner === 'camp_b') mat.color.set('#f59e0b');
      else mat.color.set('#cbd5e1');
    }
  };

  const syncInfluence = (
    circles: readonly InfluenceCircle[],
    playerCamp: GundamCamp,
    visible: boolean,
  ): void => {
    const tint = playerCamp === 'camp_a' ? '#38bdf8' : '#f59e0b';
    influenceLineMat.color.set(tint);
    influenceFillMat.color.set(tint);
    if (!visible) {
      for (let i = 0; i < influencePool.length; i += 1) {
        influencePool[i]!.visible = false;
        influenceDiscPool[i]!.visible = false;
      }
      return;
    }
    ensureInfluencePool(circles.length);
    for (let i = 0; i < influencePool.length; i += 1) {
      const m = influencePool[i]!;
      const d = influenceDiscPool[i]!;
      const c = circles[i];
      if (!c) {
        m.visible = false;
        d.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set(c.x, 0.2, c.z);
      m.scale.setScalar(c.radiusM);
      d.visible = true;
      d.position.set(c.x, 0.14, c.z);
      d.scale.setScalar(c.radiusM);
    }
  };

  const triggerOrderMarker = (x: number, z: number, colorHex = '#52e4ff'): void => {
    orderMesh.position.set(x, 0.35, z);
    orderMat.color.set(colorHex);
    orderMesh.visible = true;
    orderTimer = 0;
  };

  const sync: GundamRtsSyncHandle['sync'] = (sim, dt, elapsedSec, opts) => {
    syncUnits(sim, dt, opts.selectedIds, opts.reducedFlashing, opts.hideUnitId);
    syncStructures(sim);
    syncCapturables(sim, elapsedSec, opts.reducedFlashing);
    syncRelays(sim);

    const circles = opts.showInfluence ? sim.getCampInfluenceCircles(opts.playerCamp) : [];
    syncInfluence(circles, opts.playerCamp, opts.showInfluence);

    if (opts.ghost && opts.ghost.active) {
      const def = GUNDAM_STRUCTURES[opts.ghost.kind];
      ghostMesh.visible = true;
      ghostMesh.position.set(opts.ghost.x, def.heightM * 0.5, opts.ghost.z);
      ghostMesh.scale.set(def.radiusM, def.heightM, def.radiusM);
      ghostMat.color.set(opts.ghost.valid ? '#34d399' : '#fb7185');
      ghostMat.opacity = opts.reducedFlashing ? 0.24 : 0.34;
    } else {
      ghostMesh.visible = false;
    }

    if (orderMesh.visible) {
      orderTimer += dt;
      if (orderTimer >= orderDuration) {
        orderMesh.visible = false;
      } else {
        const t = orderTimer / orderDuration;
        orderMesh.scale.setScalar(3 + t * 14);
        orderMat.opacity = (1 - t) * (opts.reducedFlashing ? 0.45 : 0.8);
      }
    }

    // Update zero-GC order path lines for selected units (hidden inside FPS cockpit)
    let lineCount = 0;
    if (!opts.hideUnitId) {
      for (const id of opts.selectedIds) {
        if (lineCount >= MAX_ORDER_LINES) break;
        const u = sim.getUnitById(id);
        if (!u || !u.alive || u.camp !== opts.playerCamp || u.orderKind === 'idle') continue;
        let gx = u.orderGoalX;
        let gz = u.orderGoalZ;
        let r = 0.22;
        let g = 0.74;
        let b = 0.97; // cyan Move
        if (u.orderKind === 'focus_unit' && u.orderTargetUnitId !== null) {
          const tgt = sim.getUnitById(u.orderTargetUnitId);
          if (!tgt || !tgt.alive) continue;
          gx = tgt.x;
          gz = tgt.z;
          r = 0.98;
          g = 0.44;
          b = 0.52; // coral Focus
        } else if (u.orderKind === 'attack_move') {
          r = 0.98;
          g = 0.44;
          b = 0.52; // coral Attack-Move
        } else if (u.orderKind === 'harvest' || u.orderKind === 'return_cargo') {
          r = 0.98;
          g = 0.8;
          b = 0.08; // gold Harvest
        }
        if (Math.hypot(gx - u.x, gz - u.z) < 4) continue;
        const pOff = lineCount * 6;
        orderLinePositions[pOff] = u.x;
        orderLinePositions[pOff + 1] = 0.8;
        orderLinePositions[pOff + 2] = u.z;
        orderLinePositions[pOff + 3] = gx;
        orderLinePositions[pOff + 4] = 0.8;
        orderLinePositions[pOff + 5] = gz;
        orderLineColors[pOff] = r;
        orderLineColors[pOff + 1] = g;
        orderLineColors[pOff + 2] = b;
        orderLineColors[pOff + 3] = r;
        orderLineColors[pOff + 4] = g;
        orderLineColors[pOff + 5] = b;
        lineCount += 1;
      }
    }
    orderLineGeo.setDrawRange(0, lineCount * 2);
    if (lineCount > 0) {
      orderLineGeo.attributes.position.needsUpdate = true;
      orderLineGeo.attributes.color.needsUpdate = true;
    }
    orderLineMat.opacity = opts.reducedFlashing ? 0.5 : 0.75;

    // Update selected structure highlight & rally tether
    const selStruct =
      opts.selectedStructureId !== null && opts.selectedStructureId !== undefined && !opts.hideUnitId
        ? sim.structures.find((st) => st.id === opts.selectedStructureId && st.alive && st.camp === opts.playerCamp) ?? null
        : null;
    if (selStruct) {
      const sDef = GUNDAM_STRUCTURES[selStruct.kind];
      structSelRing.visible = true;
      structSelRing.position.set(selStruct.x, 0.28, selStruct.z);
      structSelRing.scale.setScalar(sDef.radiusM * 1.28);

      const canProduce =
        selStruct.kind === 'command_base' ||
        selStruct.kind === 'ms_factory' ||
        selStruct.kind === 'flight_hangar' ||
        selStruct.kind === 'orbital_shipyard';
      if (canProduce) {
        rallyLinePositions[0] = selStruct.x;
        rallyLinePositions[1] = 1.6;
        rallyLinePositions[2] = selStruct.z;
        rallyLinePositions[3] = selStruct.rallyX;
        rallyLinePositions[4] = 1.6;
        rallyLinePositions[5] = selStruct.rallyZ;
        rallyLineGeo.attributes.position.needsUpdate = true;
        rallyLine.visible = true;
        rallyFlag.visible = true;
        rallyFlag.position.set(selStruct.rallyX, 5.5, selStruct.rallyZ);
      } else {
        rallyLine.visible = false;
        rallyFlag.visible = false;
      }
    } else {
      structSelRing.visible = false;
      rallyLine.visible = false;
      rallyFlag.visible = false;
    }

    // Update zero-GC vertical altitude drop-lines for airborne / space-plane units (y > 2m)
    let dropCount = 0;
    if (!opts.hideUnitId) {
      for (let i = 0; i < sim.units.length && dropCount < MAX_DROP_LINES; i += 1) {
        const u = sim.units[i]!;
        if (!u.alive || u.y <= 2.0) continue;
        const pOff = dropCount * 6;
        dropLinePositions[pOff] = u.x;
        dropLinePositions[pOff + 1] = u.y;
        dropLinePositions[pOff + 2] = u.z;
        dropLinePositions[pOff + 3] = u.x;
        dropLinePositions[pOff + 4] = 0.22;
        dropLinePositions[pOff + 5] = u.z;
        const isAlly = u.camp === opts.playerCamp;
        const cr = isAlly ? 0.22 : 0.96;
        const cg = isAlly ? 0.74 : 0.62;
        const cb = isAlly ? 0.97 : 0.04;
        dropLineColors[pOff] = cr;
        dropLineColors[pOff + 1] = cg;
        dropLineColors[pOff + 2] = cb;
        dropLineColors[pOff + 3] = cr * 0.4;
        dropLineColors[pOff + 4] = cg * 0.4;
        dropLineColors[pOff + 5] = cb * 0.4;
        dropCount += 1;
      }
    }
    dropLineGeo.setDrawRange(0, dropCount * 2);
    if (dropCount > 0) {
      dropLineGeo.attributes.position.needsUpdate = true;
      dropLineGeo.attributes.color.needsUpdate = true;
    }
    dropLineMat.opacity = opts.reducedFlashing ? 0.3 : 0.45;
  };

  const dispose = (): void => {
    for (const vis of unitVisuals.values()) {
      unitsGroup.remove(vis.rig.root, vis.selectRing, vis.badgeRing);
      vis.rig.dispose();
    }
    unitVisuals.clear();

    for (const vis of structureVisuals.values()) {
      structuresGroup.remove(vis.group);
      disposeObjectTree(vis.group);
    }
    structureVisuals.clear();

    for (const vis of capturableVisuals.values()) {
      capturablesGroup.remove(vis.rig.root, vis.ring);
      vis.rig.dispose();
      (vis.ring.material as THREE.Material).dispose();
    }
    capturableVisuals.clear();

    for (const m of relayRings.values()) {
      relayRingGroup.remove(m);
      (m.material as THREE.Material).dispose();
    }
    relayRings.clear();

    unitRingGeo.dispose();
    badgeRingGeo.dispose();
    influenceRingGeo.dispose();
    influenceFillGeo.dispose();
    selMatA.dispose();
    selMatB.dispose();
    heroBadgeMat.dispose();
    vetBadgeMat.dispose();
    influenceLineMat.dispose();
    influenceFillMat.dispose();
    ghostGeo.dispose();
    ghostMat.dispose();
    orderGeo.dispose();
    orderMat.dispose();
    orderLineGeo.dispose();
    orderLineMat.dispose();
    rallyLineGeo.dispose();
    rallyLineMat.dispose();
    rallyFlagGeo.dispose();
    rallyFlagMat.dispose();
    dropLineGeo.dispose();
    dropLineMat.dispose();
    root.removeFromParent();
  };

  return {
    root,
    sync,
    triggerOrderMarker,
    getUnitRig: (id) => unitVisuals.get(id)?.rig ?? null,
    dispose,
  };
}
