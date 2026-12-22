/**
 * Project G-COMMAND (Mobile Suit Command) — M2 Live RTS ↔ Cockpit Skirmish Shell
 * (`src/components/GundamSkirmishView.tsx`)
 *
 * Full playable *StarCraft 2*-style skirmish wired to `GundamSim`, `GundamCommanderAi`,
 * `gundamRtsMacro`, `gundamRtsSync`, `gundamCameraRig`, `gundamVfx`, and `gundamAudioHooks`:
 * - M2a: Upgraded-worker opening (`RB-79 Ball` / `MS-05B Zaku I` hero) + capturable neutral MS
 * - M2b: Marquee box-select, `Ctrl+1–4` control groups, smart right-click Flow-Field orders,
 *        and **Hold `Q` Radial Command Wheel + `1–4` hotkeys** in Cockpit FPS / 3rd-Person
 * - M2c: Free ground placement with snap preview **strictly inside Area of Control**,
 *        Alloy/Fuel/Supply strip, Build/Train queues, **4-branch Tech Armory Upgrades**,
 *        and unit **Veterancy Ranks** (`RKT`/`REG`/`VET`/`ACE`)
 * - M2d: Live AI opponent + Rival Ace ambush, Tactical Pause (`P`), battlefield alerts,
 *        and end-of-match `S/A/B/C` rank card.
 */

import {
  Crosshair,
  Pause,
  Play,
  Shield,
  Sparkles,
  Swords,
  Wrench,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AudioEngine } from '../game/audio';
import {
  GUNDAM_SCENARIOS,
  GUNDAM_STRUCTURES,
  GUNDAM_UNITS,
} from '../gundam/gundamCatalog';
import { GundamCommanderAi, type GundamAiDifficulty } from '../gundam/gundamCommanderAi';
import {
  EX_SKILL_MAP,
  awardEquippedPartMastery,
  compileActiveLoadoutModifiers,
  computeBridgeCrewBonuses,
  type GundamLoadoutVisualSpec,
} from '../gundam/gundamMeta';
import {
  computeFormationOffsets,
  computeGroupCentroid,
  findArmyUnits,
  findIdleWorkers,
  findSameTypeUnits,
  isDoubleTap,
  resolveAimRayFocusTarget,
  resolveSmartRightClickOrder,
} from '../gundam/gundamOrders';
import {
  RADIAL_ORDER_DEFS,
  TECH_BRANCH_ORDER,
  TECH_UPGRADE_DEFS,
  evaluateStructurePlacement,
  getTechBranchLevel,
  getVeterancyLabel,
  resolveRadialOrderFromOffset,
  type CampTechState,
  type GundamRadialOrderId,
  type GundamTechBranch,
  type GundamVeterancyRank,
} from '../gundam/gundamRtsMacro';
import {
  applySortieRewards,
  computeScenarioRank,
  loadGundamSave,
  saveGundamSave,
  type GundamSaveDataV1,
  type GundamScenarioRank,
  type GundamSortieRewardSummary,
} from '../gundam/gundamSave';
import { GundamBriefingBar } from './GundamBriefingBar';
import { GundamSim, type GundamPlayerInput } from '../gundam/gundamSim';
import type {
  GundamCameraMode,
  GundamCamp,
  GundamScenarioDef,
  GundamStructureKind,
} from '../gundam/gundamTypes';
import { buildGundamArena, type GundamArenaHandle } from '../render3d/gundam/gundamArenas';
import { createGundamAudioHooks } from '../render3d/gundam/gundamAudioHooks';
import {
  applyRtsPanZoom,
  requestCameraModeTransition,
  resolveChaseToggleMode,
  resolvePossessToggleMode,
  type CameraUnitTarget,
} from '../render3d/gundam/gundamCameraMath';
import {
  attachGundamCameraInput,
  createGundamDualCameraRig,
  type GundamCameraInputController,
  type GundamDualCameraRig,
} from '../render3d/gundam/gundamCameraRig';
import { detectSoftwareWebGL } from '../render3d/gundam/gundamMaterials';
import {
  createGundamRtsSync,
  type GundamRtsSyncHandle,
  type PlacementGhostState,
} from '../render3d/gundam/gundamRtsSync';
import { createGundamVfxPool, type GundamVfxPoolHandle } from '../render3d/gundam/gundamVfx';

export interface GundamSkirmishViewProps {
  scenarioId: string;
  onChangeScenarioId: (id: string) => void;
  audio: AudioEngine | null;
  reducedFlashing: boolean;
  externalPaused?: boolean;
  onToggleExternalPaused?: () => void;
  onOpenHangar?: () => void;
  onExitToMenu: () => void;
}

type DockTab = 'build' | 'train' | 'tech';

const BUILDABLE_KINDS: readonly GundamStructureKind[] = [
  'resource_extractor',
  'ms_factory',
  'flight_hangar',
  'orbital_shipyard',
  'tech_armory',
  'defense_turret',
];

const PLAYER_CAMP: GundamCamp = 'camp_a';

const TRAINABLE_UNITS_EFF = [
  'eff_ball',
  'eff_gm',
  'eff_rx78_2',
  'eff_core_fighter',
  'eff_white_base',
] as const;

interface SkirmishHudSnapshot {
  alloy: number;
  fuel: number;
  supplyUsed: number;
  supplyCap: number;
  elapsedSec: number;
  cameraMode: GundamCameraMode;
  selectedCount: number;
  selectedLabel: string;
  selectedVet: GundamVeterancyRank | null;
  selectedIsHero: boolean;
  possessedUnitId: number | null;
  hasArmory: boolean;
  builtKinds: Record<string, number>;
  tech: CampTechState;
  alertText: string | null;
  alertPos: { x: number; z: number } | null;
  tacticalPaused: boolean;
  winner: GundamCamp | null;
  kills: number;
  losses: number;
  salvageEarned: number;
  rank: GundamScenarioRank | null;
  placementHint: string | null;
  headingDeg: number;
  speedMps: number;
  hpPct: number;
  derelictsLeft: number;
  squadCommandCount: number;
  controlGroupCounts: readonly [number, number, number, number];
  selectedStructureLabel: string | null;
  colonyIntegrityPct: number;
  broadsidePhase: 'calm' | 'telegraph' | 'sweep';
  radarMultiplier: number;
  equippedExIds: string[];
  exCooldowns: Record<string, number>;
  warshipLinkCooldown: number;
  warshipLinkReady: boolean;
  hasCarrierLink: boolean;
  overdriveTimer: number;
}

function rejectionHint(reason: string): string {
  switch (reason) {
    case 'outside_influence':
      return 'Outside Area of Control — build near HQ, Structures, or Captured Relays';
    case 'needs_resource_node':
      return 'Snap near an unclaimed Alloy crystal node';
    case 'insufficient_funds':
      return 'Insufficient Alloy or Reactor Fuel';
    case 'too_close_structure':
      return 'Too close to another structure';
    case 'blocked_terrain':
      return 'Blocked terrain — move to clear ground';
    case 'out_of_bounds':
      return 'Out of sector bounds';
    default:
      return '';
  }
}

export function GundamSkirmishView({
  scenarioId,
  onChangeScenarioId,
  audio,
  reducedFlashing,
  externalPaused,
  onToggleExternalPaused,
  onOpenHangar,
  onExitToMenu,
}: GundamSkirmishViewProps) {
  const [dockTab, setDockTab] = useState<DockTab>('build');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [difficulty, setDifficulty] = useState<GundamAiDifficulty>('regular');
  const [placementKind, setPlacementKind] = useState<GundamStructureKind | null>(null);
  const [attackMoveMode, setAttackMoveMode] = useState<boolean>(false);
  const [radialOpen, setRadialOpen] = useState<boolean>(false);
  const [radialHover, setRadialHover] = useState<GundamRadialOrderId | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [matchNonce, setMatchNonce] = useState<number>(0);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [briefingOpen, setBriefingOpen] = useState<boolean>(true);
  const [saveData, setSaveData] = useState<GundamSaveDataV1>(() => loadGundamSave());
  const [activeLoadoutInfo, setActiveLoadoutInfo] = useState<{ name: string; powerScore: number }>(() => {
    const compiled = compileActiveLoadoutModifiers(loadGundamSave());
    return { name: compiled.loadoutName, powerScore: compiled.powerScore };
  });
  const [newlyMasteredEx, setNewlyMasteredEx] = useState<string[]>([]);
  const [rewardSummary, setRewardSummary] = useState<GundamSortieRewardSummary | null>(null);
  const [rivalCutIn, setRivalCutIn] = useState<{
    modelCode: string;
    name: string;
    x: number;
    z: number;
  } | null>(null);

  const activeScenario = useMemo<GundamScenarioDef>(
    () => GUNDAM_SCENARIOS.find((s) => s.id === scenarioId) ?? GUNDAM_SCENARIOS[0]!,
    [scenarioId],
  );

  const [hud, setHud] = useState<SkirmishHudSnapshot>({
    alloy: activeScenario.campASpawn.startingAlloy,
    fuel: activeScenario.campASpawn.startingFuel,
    supplyUsed: 0,
    supplyCap: activeScenario.campASpawn.startingSupplyCap,
    elapsedSec: 0,
    cameraMode: 'rts',
    selectedCount: 0,
    selectedLabel: 'No Selection',
    selectedVet: null,
    selectedIsHero: false,
    possessedUnitId: null,
    hasArmory: false,
    builtKinds: {},
    tech: { armorLv: 0, weaponLv: 0, thrusterLv: 0, sensorLv: 0, activeResearch: null },
    alertText: null,
    alertPos: null,
    tacticalPaused: false,
    winner: null,
    kills: 0,
    losses: 0,
    salvageEarned: 0,
    rank: null,
    placementHint: null,
    headingDeg: 0,
    speedMps: 0,
    hpPct: 100,
    derelictsLeft: 0,
    squadCommandCount: 0,
    controlGroupCounts: [0, 0, 0, 0],
    selectedStructureLabel: null,
    colonyIntegrityPct: 100,
    broadsidePhase: 'calm',
    radarMultiplier: 1,
    equippedExIds: [],
    exCooldowns: {},
    warshipLinkCooldown: 0,
    warshipLinkReady: true,
    hasCarrierLink: true,
    overdriveTimer: 0,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const briefingOpenRef = useRef<boolean>(briefingOpen);
  const recordedMatchNonceRef = useRef<number>(-1);
  const rivalCutInTimerRef = useRef<number>(0);
  const reducedRef = useRef(reducedFlashing);
  useEffect(() => {
    briefingOpenRef.current = briefingOpen;
  }, [briefingOpen]);
  const placementKindRef = useRef<GundamStructureKind | null>(placementKind);
  const attackMoveModeRef = useRef<boolean>(attackMoveMode);
  const radialOpenRef = useRef<boolean>(false);
  const radialHoverRef = useRef<GundamRadialOrderId | null>(null);
  const tacticalPausedRef = useRef<boolean>(false);
  const audioHooksRef = useRef(createGundamAudioHooks(audio));

  useEffect(() => {
    reducedRef.current = reducedFlashing;
  }, [reducedFlashing]);
  useEffect(() => {
    placementKindRef.current = placementKind;
  }, [placementKind]);
  useEffect(() => {
    attackMoveModeRef.current = attackMoveMode;
  }, [attackMoveMode]);
  useEffect(() => {
    audioHooksRef.current = createGundamAudioHooks(audio);
  }, [audio]);
  const onToggleExternalPausedRef = useRef(onToggleExternalPaused);
  useEffect(() => {
    onToggleExternalPausedRef.current = onToggleExternalPaused;
  }, [onToggleExternalPaused]);
  useEffect(() => {
    if (externalPaused !== undefined) {
      tacticalPausedRef.current = externalPaused;
    }
  }, [externalPaused]);

  const rtRef = useRef<{
    sim: GundamSim | null;
    ai: GundamCommanderAi | null;
    renderer: THREE.WebGLRenderer | null;
    worldScene: THREE.Scene | null;
    arena: GundamArenaHandle | null;
    rtsSync: GundamRtsSyncHandle | null;
    vfx: GundamVfxPoolHandle | null;
    cameraRig: GundamDualCameraRig | null;
    input: GundamCameraInputController | null;
    selectedIds: Set<number>;
    selectedStructureId: number | null;
    controlGroups: Map<number, number[]>;
    lastUnitClick: { id: number; timeMs: number };
    lastGroupTap: { slot: number; timeMs: number };
    idleWorkerCursor: number;
    possessedUnitId: number | null;
    lastCombatMode: 'fps_cockpit' | 'third_person';
    ghost: PlacementGhostState | null;
    ghostHint: string | null;
    alertText: string | null;
    alertPos: { x: number; z: number } | null;
    alertTimer: number;
    keys: Set<string>;
    lmbHeld: boolean;
    rmbHeld: boolean;
    heroVisualSpec: GundamLoadoutVisualSpec | null;
  }>({
    sim: null,
    ai: null,
    renderer: null,
    worldScene: null,
    arena: null,
    rtsSync: null,
    vfx: null,
    cameraRig: null,
    input: null,
    selectedIds: new Set<number>(),
    selectedStructureId: null,
    controlGroups: new Map<number, number[]>(),
    lastUnitClick: { id: -1, timeMs: 0 },
    lastGroupTap: { slot: -1, timeMs: 0 },
    idleWorkerCursor: 0,
    possessedUnitId: null,
    lastCombatMode: 'fps_cockpit',
    ghost: null,
    ghostHint: null,
    alertText: null,
    alertPos: null,
    alertTimer: 0,
    keys: new Set<string>(),
    lmbHeld: false,
    rmbHeld: false,
    heroVisualSpec: null,
  });

  const pushAlert = useCallback((text: string, pos?: { x: number; z: number }) => {
    rtRef.current.alertText = text;
    rtRef.current.alertPos = pos ?? null;
    rtRef.current.alertTimer = 4.5;
  }, []);

  const handleRadarMouseDown = useCallback(
    (ev: React.MouseEvent<HTMLCanvasElement>) => {
      ev.preventDefault();
      ev.stopPropagation();
      const rt = rtRef.current;
      const sim = rt.sim;
      const camRig = rt.cameraRig;
      if (!sim || !camRig) return;
      const rect = ev.currentTarget.getBoundingClientRect();
      const pad = 6;
      const u = Math.max(0, Math.min(1, (ev.clientX - rect.left - pad) / Math.max(1, rect.width - pad * 2)));
      const v = Math.max(0, Math.min(1, (ev.clientY - rect.top - pad) / Math.max(1, rect.height - pad * 2)));
      const wx = (u * 2 - 1) * activeScenario.halfWidthM;
      const wz = (v * 2 - 1) * activeScenario.halfDepthM;

      if (ev.button === 0) {
        camRig.state.rts.targetX = wx;
        camRig.state.rts.targetZ = wz;
      } else if (ev.button === 2 && rt.selectedIds.size > 0) {
        const aliveIds = Array.from(rt.selectedIds).filter((id) => {
          const unit = sim.getUnitById(id);
          return Boolean(unit && unit.alive && unit.camp === PLAYER_CAMP);
        });
        if (aliveIds.length > 0) {
          const centroid = computeGroupCentroid(aliveIds, (id) => sim.getUnitById(id));
          const heading = centroid ? Math.atan2(wx - centroid.x, wz - centroid.z) : 0;
          const offsets = computeFormationOffsets(aliveIds.length, heading, 22);
          for (let i = 0; i < aliveIds.length; i += 1) {
            const off = offsets[i] ?? { dx: 0, dz: 0 };
            sim.issueMoveOrder(aliveIds[i]!, wx + off.dx, wz + off.dz);
          }
          pushAlert(`Moving ${aliveIds.length} unit${aliveIds.length === 1 ? '' : 's'}`, { x: wx, z: wz });
        }
      }
    },
    [activeScenario.halfDepthM, activeScenario.halfWidthM, pushAlert],
  );

  const executeSquadOrder = useCallback(
    (orderId: GundamRadialOrderId) => {
      const rt = rtRef.current;
      const sim = rt.sim;
      const camRig = rt.cameraRig;
      if (!sim || !camRig) return;

      const targets: number[] = [];
      for (const id of rt.selectedIds) {
        if (id === rt.possessedUnitId) continue;
        const u = sim.getUnitById(id);
        if (u && u.alive && u.camp === PLAYER_CAMP) targets.push(id);
      }
      // If only hero was selected, command all other camp_a combat/worker units
      if (targets.length === 0) {
        for (const u of sim.units) {
          if (u.alive && u.camp === PLAYER_CAMP && u.id !== rt.possessedUnitId) {
            targets.push(u.id);
          }
        }
      }
      if (targets.length === 0) {
        pushAlert('No escort units available');
        return;
      }

      const hero = rt.possessedUnitId ? sim.getUnitById(rt.possessedUnitId) : null;
      const yaw = camRig.state.aimYawRad;
      const pitch = camRig.state.aimPitchRad;
      const cosP = Math.cos(pitch);
      const fwdX = -Math.sin(yaw) * cosP;
      const fwdY = Math.sin(pitch);
      const fwdZ = -Math.cos(yaw) * cosP;
      const heading = Math.atan2(fwdX, fwdZ);

      if (orderId === 'attack_move') {
        const baseX = hero ? hero.x + fwdX * 120 : 0;
        const baseZ = hero ? hero.z + fwdZ * 120 : 0;
        const slots = computeFormationOffsets(targets.length, heading, 18);
        for (let i = 0; i < targets.length; i += 1) {
          sim.issueMoveOrder(targets[i]!, baseX + slots[i]!.dx, baseZ + slots[i]!.dz, true);
        }
        rt.rtsSync?.triggerOrderMarker(baseX, baseZ, '#fb7185');
        pushAlert(`Squad pushing forward (${targets.length})`);
      } else if (orderId === 'rally_hero' && hero) {
        const slots = computeFormationOffsets(targets.length, heading, 18);
        for (let i = 0; i < targets.length; i += 1) {
          sim.issueMoveOrder(targets[i]!, hero.x + slots[i]!.dx, hero.z + slots[i]!.dz, false);
        }
        rt.rtsSync?.triggerOrderMarker(hero.x, hero.z, '#34d399');
        pushAlert(`Rallying ${targets.length} unit(s) on hero`);
      } else if (orderId === 'hold') {
        for (const id of targets) {
          sim.issueHoldOrder(id);
        }
        pushAlert(`Squad holding position (${targets.length})`);
      } else if (orderId === 'focus_aim') {
        const originX = hero ? hero.x : camRig.worldCamera.position.x;
        const originY = hero ? hero.y + GUNDAM_UNITS[hero.defId]!.heightM * 0.65 : camRig.worldCamera.position.y;
        const originZ = hero ? hero.z : camRig.worldCamera.position.z;
        const focused = resolveAimRayFocusTarget(
          originX,
          originY,
          originZ,
          fwdX,
          fwdY,
          fwdZ,
          PLAYER_CAMP,
          sim.units.map((u) => {
            const uDef = GUNDAM_UNITS[u.defId]!;
            return {
              id: u.id,
              alive: u.alive,
              camp: u.camp,
              x: u.x,
              y: u.y,
              z: u.z,
              heightM: uDef.heightM,
              radiusM: uDef.radiusM,
            };
          }),
        );
        if (focused) {
          for (const id of targets) sim.issueFocusUnitOrder(id, focused.id);
          rt.rtsSync?.triggerOrderMarker(focused.x, focused.z, '#fb7185');
          pushAlert(`Focusing target in sightline (${targets.length})`);
        } else {
          const aimX = originX + fwdX * 160;
          const aimZ = originZ + fwdZ * 160;
          const slots = computeFormationOffsets(targets.length, heading, 18);
          for (let i = 0; i < targets.length; i += 1) {
            sim.issueMoveOrder(targets[i]!, aimX + slots[i]!.dx, aimZ + slots[i]!.dz, true);
          }
          rt.rtsSync?.triggerOrderMarker(aimX, aimZ, '#38bdf8');
          pushAlert(`Advancing to aim point (${targets.length})`);
        }
      }
      audioHooksRef.current.onCameraDive(false);
    },
    [pushAlert],
  );

  const handleTriggerExSlot = useCallback(
    (slotIndex: 0 | 1) => {
      const sim = rtRef.current.sim;
      if (!sim || sim.winner !== null) return;
      const state = sim.getActiveSkillHudState(PLAYER_CAMP);
      const skillId = state.equippedExIds[slotIndex];
      if (!skillId) {
        pushAlert(`Slot [${slotIndex === 0 ? 'Z' : 'X'}] empty — master & equip EX skills in Hangar`);
        return;
      }
      const res = sim.triggerActiveExSkill(PLAYER_CAMP, skillId);
      if (!res.ok && res.reason) pushAlert(res.reason);
    },
    [pushAlert],
  );

  const handleTriggerWarshipLink = useCallback(() => {
    const rt = rtRef.current;
    const sim = rt.sim;
    if (!sim || sim.winner !== null) return;
    let tx: number | undefined;
    let tz: number | undefined;
    // Target first selected hostile or nearest threat around cursor/hero
    for (const id of rt.selectedIds) {
      const u = sim.getUnitById(id);
      if (u && u.alive && u.camp !== PLAYER_CAMP && u.camp !== 'neutral') {
        tx = u.x;
        tz = u.z;
        break;
      }
    }
    const res = sim.triggerWarshipLinkAttack(PLAYER_CAMP, tx, tz);
    if (!res.ok && res.reason) pushAlert(res.reason);
  }, [pushAlert]);

  const recallControlGroup = useCallback(
    (slot: number) => {
      const rt = rtRef.current;
      const sim = rt.sim;
      const camRig = rt.cameraRig;
      if (!sim || !camRig) return;
      const grp = rt.controlGroups.get(slot);
      if (!grp || grp.length === 0) return;
      const aliveIds = grp.filter((id) => sim.getUnitById(id)?.alive);
      if (aliveIds.length === 0) return;
      rt.selectedIds = new Set(aliveIds);
      rt.selectedStructureId = null;
      const nowMs = performance.now();
      if (isDoubleTap(rt.lastGroupTap.slot === slot ? rt.lastGroupTap.timeMs : 0, nowMs)) {
        const c = computeGroupCentroid(aliveIds, (id) => sim.getUnitById(id));
        if (c) {
          camRig.state.rts.targetX = c.x;
          camRig.state.rts.targetZ = c.z;
        }
      }
      rt.lastGroupTap = { slot, timeMs: nowMs };
    },
    [],
  );

  const togglePossess = useCallback(() => {
    const rt = rtRef.current;
    const sim = rt.sim;
    const camRig = rt.cameraRig;
    if (!sim || !camRig) return;

    if (camRig.state.mode !== 'rts') {
      // Return to RTS orbit cleanly
      if (rt.possessedUnitId !== null) {
        const prev = sim.getUnitById(rt.possessedUnitId);
        if (prev) prev.possessedByPlayer = false;
        sim.setPlayerInput(rt.possessedUnitId, null);
      }
      rt.possessedUnitId = null;
      rt.input?.exitLock();
      requestCameraModeTransition(camRig.state, 'rts', { reducedFlashing: reducedRef.current });
      audioHooksRef.current.onCameraDive(false);
      return;
    }

    // Choose first selected alive player unit, else hero starter, else any alive camp_a unit
    let pickId: number | null = null;
    for (const id of rt.selectedIds) {
      const u = sim.getUnitById(id);
      if (u && u.alive && u.camp === PLAYER_CAMP) {
        pickId = id;
        break;
      }
    }
    if (pickId === null) {
      const hero = sim.units.find((u) => u.alive && u.camp === PLAYER_CAMP && u.isHeroStarter);
      pickId = hero?.id ?? sim.units.find((u) => u.alive && u.camp === PLAYER_CAMP)?.id ?? null;
    }
    if (pickId === null) return;

    const unit = sim.getUnitById(pickId)!;
    const def = GUNDAM_UNITS[unit.defId]!;
    const heroVisualDef =
      unit.isHeroStarter && unit.camp === PLAYER_CAMP && rt.heroVisualSpec
        ? GUNDAM_UNITS[rt.heroVisualSpec.baseUnitId]
        : undefined;
    const cockpitDef = heroVisualDef ?? def;
    unit.possessedByPlayer = true;
    rt.possessedUnitId = unit.id;
    rt.selectedIds.add(unit.id);
    setPlacementKind(null);
    camRig.setActiveCockpitTheme(cockpitDef.cockpitEra, unit.camp, unit.id.toString(), cockpitDef.unitClass);
    const nextMode = resolvePossessToggleMode('rts', cockpitDef.unitClass, rt.lastCombatMode);
    requestCameraModeTransition(camRig.state, nextMode, {
      unitId: cockpitDef.id,
      unitYawRad: unit.yaw + Math.PI,
      unitPosX: unit.x,
      unitPosZ: unit.z,
      reducedFlashing: reducedRef.current,
    });
    audioHooksRef.current.onCameraDive(true);
  }, []);

  const handleTrainUnit = useCallback(
    (unitId: string) => {
      const rt = rtRef.current;
      const sim = rt.sim;
      if (!sim) return;
      const def = GUNDAM_UNITS[unitId];
      if (!def) return;
      const producedAt = def.producedAt;
      if (producedAt === 'start_only') {
        pushAlert(`${def.modelCode} cannot be produced`);
        return;
      }
      const producer = sim.structures.find(
        (s) => s.alive && s.built && s.camp === PLAYER_CAMP && s.kind === producedAt,
      );
      if (!producer) {
        pushAlert(`Build ${GUNDAM_STRUCTURES[producedAt].label} first`);
        return;
      }
      const ok = sim.enqueueUnit(PLAYER_CAMP, producer.id, unitId);
      if (ok) {
        pushAlert(`Queued ${def.modelCode} ${def.name}`);
        audioHooksRef.current.onCameraDive(false);
      } else {
        pushAlert('Check Alloy, Fuel, Supply, or 5-slot queue limit');
      }
    },
    [pushAlert],
  );

  const handleStartResearch = useCallback(
    (branch: GundamTechBranch) => {
      const rt = rtRef.current;
      const sim = rt.sim;
      if (!sim) return;
      const ok = sim.startTechResearch(PLAYER_CAMP, branch);
      if (ok) {
        pushAlert(`Researching ${TECH_UPGRADE_DEFS[branch].shortLabel}...`);
        audioHooksRef.current.onCameraDive(false);
      } else {
        pushAlert('Requires built Tech Armory, idle lab, & sufficient funds');
      }
    },
    [pushAlert],
  );

  // One-time WebGL2 Skirmish mount (rebuilds cleanly when scenario / difficulty / rematch changes)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const rt = rtRef.current;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      setWebglError('WebGL2 could not be initialized on this device.');
      return;
    }

    const width = Math.max(1, mount.clientWidth || window.innerWidth);
    const height = Math.max(1, mount.clientHeight || window.innerHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block h-full w-full select-none outline-none';
    mount.appendChild(renderer.domElement);

    const worldScene = new THREE.Scene();
    const mountSave = loadGundamSave();
    const compiled = compileActiveLoadoutModifiers(mountSave);
    rt.heroVisualSpec = compiled.visualSpec;
    setActiveLoadoutInfo({ name: compiled.loadoutName, powerScore: compiled.powerScore });
    setSaveData(mountSave);
    const sim = new GundamSim(activeScenario, {
      seed: `${activeScenario.id}-${matchNonce}`,
      openingMode: 'worker_hero_skirmish',
      loadoutModifiers: {
        camp: PLAYER_CAMP,
        hpBonusFlat: compiled.hpBonusFlat,
        hpMult: compiled.hpMult,
        armorBonusFlat: compiled.armorBonusFlat,
        enBonusFlat: compiled.enBonusFlat,
        enMult: compiled.enMult,
        beamDmgMult: compiled.beamDmgMult,
        boostSpeedMult: compiled.boostSpeedMult,
        staggerMult: compiled.staggerMult,
        fleetHpMult: compiled.crew.fleetHpMult,
        fleetArmorFlat: compiled.crew.fleetArmorFlat,
        fleetSpeedMult: compiled.crew.fleetSpeedMult,
        enRegenMult: compiled.crew.enRegenMult,
        radarMult: compiled.crew.radarMult,
        heatCoolMult: compiled.heatCoolMult,
        heroEnRegenMult: compiled.heroEnRegenMult,
        heroHpRegenPerSec: compiled.heroHpRegenPerSec,
        salvageMult: compiled.salvageMult,
        exCooldownMult: compiled.exCooldownMult,
        warshipLinkPowerMult: compiled.warshipLinkPowerMult,
        warshipLinkCooldownMult: compiled.warshipLinkCooldownMult,
        filledBridgeSeats: compiled.crew.filledSeats,
        equippedExSkillIds: compiled.equippedExSkillIds,
      },
    });
    const ai = new GundamCommanderAi({
      difficulty,
      controlledCamps: ['camp_b'],
      enableRivalAce: true,
    });
    const arena = buildGundamArena(activeScenario, {
      isSoftwareGl,
      reducedFlashing: reducedRef.current,
      renderer,
      scene: worldScene,
    });
    const rtsSync = createGundamRtsSync({
      heroVisualSpec: compiled.visualSpec,
      playerCamp: PLAYER_CAMP,
      isSoftwareGl,
    });
    const vfx = createGundamVfxPool();
    worldScene.add(arena.root, rtsSync.root, vfx.root);

    const playerHq = sim.structures.find((s) => s.camp === PLAYER_CAMP && s.kind === 'command_base');
    const heroStarter = sim.units.find((u) => u.camp === PLAYER_CAMP && u.isHeroStarter);
    rt.selectedIds = new Set<number>(heroStarter ? [heroStarter.id] : []);
    rt.controlGroups = new Map<number, number[]>();
    rt.possessedUnitId = null;
    rt.ghost = null;
    rt.ghostHint = null;
    tacticalPausedRef.current = false;
    rt.alertText = 'Capture a derelict MS near a Relay or build an MS Factory!';
    rt.alertTimer = 5.5;
    setHud((prev) =>
      prev.winner === null && prev.rank === null
        ? prev
        : { ...prev, winner: null, rank: null, alertText: null, alertPos: null },
    );

    const cameraRig = createGundamDualCameraRig({
      aspect: width / height,
      renderer,
      initialTargetX: playerHq?.x ?? -120,
      initialTargetZ: playerHq?.z ?? 0,
      initialDistanceM: 185,
    });

    rt.sim = sim;
    rt.ai = ai;
    rt.renderer = renderer;
    rt.worldScene = worldScene;
    rt.arena = arena;
    rt.rtsSync = rtsSync;
    rt.vfx = vfx;
    rt.cameraRig = cameraRig;

    audioHooksRef.current.setStem('combat');

    const input = attachGundamCameraInput({
      element: renderer.domElement,
      state: cameraRig.state,
      getUnitClass: () => {
        const u = rt.possessedUnitId ? sim.getUnitById(rt.possessedUnitId) : null;
        return u ? GUNDAM_UNITS[u.defId]?.unitClass : undefined;
      },
      getScenarioBounds: () => ({
        halfWidthM: activeScenario.halfWidthM,
        halfDepthM: activeScenario.halfDepthM,
      }),
      onPossessToggle: () => togglePossess(),
      onChaseToggle: () => {
        const u = rt.possessedUnitId ? sim.getUnitById(rt.possessedUnitId) : null;
        const cls = u ? GUNDAM_UNITS[u.defId]?.unitClass ?? null : null;
        const next = resolveChaseToggleMode(cameraRig.state.mode, cls);
        if (next === 'fps_cockpit' || next === 'third_person') rt.lastCombatMode = next;
        requestCameraModeTransition(cameraRig.state, next, { reducedFlashing: reducedRef.current });
      },
    });
    rt.input = input;

    // Ground plane raycaster for free-ground placement, box-selection & smart right-click orders
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPt = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    const projVec = new THREE.Vector3();

    const getGroundPoint = (clientX: number, clientY: number): { x: number; z: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, cameraRig.worldCamera);
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        return { x: hitPt.x, z: hitPt.z };
      }
      return null;
    };

    const updateGhostAt = (clientX: number, clientY: number): void => {
      const pKind = placementKindRef.current;
      if (!pKind || cameraRig.state.mode !== 'rts') {
        rt.ghost = null;
        rt.ghostHint = null;
        return;
      }
      const pt = getGroundPoint(clientX, clientY);
      if (!pt) return;
      const check = evaluateStructurePlacement({
        kind: pKind,
        camp: PLAYER_CAMP,
        x: pt.x,
        z: pt.z,
        halfWidthM: sim.scenario.halfWidthM,
        halfDepthM: sim.scenario.halfDepthM,
        alloy: sim.economy[PLAYER_CAMP].alloy,
        fuel: sim.economy[PLAYER_CAMP].fuel,
        isWalkable: (x, z) => sim.navGrid.isWorldWalkable(x, z),
        existingStructures: sim.structures,
        nodes: sim.nodes,
        influenceCircles: sim.getCampInfluenceCircles(PLAYER_CAMP),
        enforceInfluence: true,
      });
      rt.ghost = {
        active: true,
        kind: pKind,
        x: check.snappedX,
        z: check.snappedZ,
        valid: check.valid,
      };
      rt.ghostHint = check.valid ? `Click to place ${GUNDAM_STRUCTURES[pKind].label}` : rejectionHint(check.reason);
    };

    let dragStart: { x: number; y: number } | null = null;
    const onPointerDown = (ev: PointerEvent) => {
      if (radialOpenRef.current) return;
      if (cameraRig.state.mode !== 'rts') {
        if (ev.button === 0) rt.lmbHeld = true;
        if (ev.button === 2) rt.rmbHeld = true;
        return;
      }

      // Free ground build placement confirmation
      const pKind = placementKindRef.current;
      if (pKind && ev.button === 0) {
        const pt = getGroundPoint(ev.clientX, ev.clientY);
        if (pt) {
          const check = evaluateStructurePlacement({
            kind: pKind,
            camp: PLAYER_CAMP,
            x: pt.x,
            z: pt.z,
            halfWidthM: sim.scenario.halfWidthM,
            halfDepthM: sim.scenario.halfDepthM,
            alloy: sim.economy[PLAYER_CAMP].alloy,
            fuel: sim.economy[PLAYER_CAMP].fuel,
            isWalkable: (x, z) => sim.navGrid.isWorldWalkable(x, z),
            existingStructures: sim.structures,
            nodes: sim.nodes,
            influenceCircles: sim.getCampInfluenceCircles(PLAYER_CAMP),
            enforceInfluence: true,
          });
          if (check.valid) {
            const placed = sim.placeStructure(
              PLAYER_CAMP,
              pKind,
              check.snappedX,
              check.snappedZ,
              check.snappedNodeId ?? undefined,
              true,
            );
            if (placed) {
              rtsSync.triggerOrderMarker(placed.x, placed.z, '#34d399');
              pushAlert(`Constructing ${GUNDAM_STRUCTURES[pKind].label}`);
              audioHooksRef.current.onLand();
              if (!ev.shiftKey) setPlacementKind(null);
            }
          } else {
            pushAlert(rejectionHint(check.reason));
          }
        }
        return;
      }

      if (pKind && ev.button === 2) {
        setPlacementKind(null);
        return;
      }

      // Helper to dispatch a resolved smart order with formation slots & ground pulse
      const dispatchSmartOrder = (pt: { x: number; z: number }, forceAttackMove: boolean): void => {
        const hasSelectedWorker = Array.from(rt.selectedIds).some((id) => {
          const u = sim.getUnitById(id);
          return Boolean(u && u.alive && GUNDAM_UNITS[u.defId]?.unitClass === 'worker');
        });
        const decision = resolveSmartRightClickOrder({
          clickX: pt.x,
          clickZ: pt.z,
          playerCamp: PLAYER_CAMP,
          forceAttackMove,
          selectedUnitCount: rt.selectedIds.size,
          hasSelectedWorker,
          selectedStructureId: rt.selectedStructureId,
          units: sim.units.map((u) => ({
            id: u.id,
            camp: u.camp,
            alive: u.alive,
            x: u.x,
            z: u.z,
            radiusM: GUNDAM_UNITS[u.defId]!.radiusM,
          })),
          capturables: sim.capturables,
          nodes: sim.nodes,
          structures: sim.structures.map((s) => ({
            id: s.id,
            camp: s.camp,
            alive: s.alive,
            x: s.x,
            z: s.z,
            radiusM: GUNDAM_STRUCTURES[s.kind].radiusM,
          })),
        });
        if (!decision) return;

        if (decision.kind === 'set_rally' && decision.targetStructureId !== null) {
          if (sim.setStructureRally(decision.targetStructureId, PLAYER_CAMP, decision.x, decision.z)) {
            rtsSync.triggerOrderMarker(decision.x, decision.z, decision.markerColorHex);
            pushAlert('Rally point updated');
          }
          return;
        }

        const ids = Array.from(rt.selectedIds).filter((id) => sim.getUnitById(id)?.alive);
        if (ids.length === 0) return;

        if (decision.kind === 'focus_unit' && decision.targetUnitId !== null) {
          for (const id of ids) sim.issueFocusUnitOrder(id, decision.targetUnitId);
          rtsSync.triggerOrderMarker(decision.x, decision.z, decision.markerColorHex);
          audioHooksRef.current.onCameraDive(false);
          return;
        }

        if (decision.kind === 'harvest_node' && decision.targetNodeId !== null) {
          for (const id of ids) {
            const u = sim.getUnitById(id);
            if (u && GUNDAM_UNITS[u.defId]?.unitClass === 'worker') {
              sim.issueHarvestOrder(id, decision.targetNodeId);
            } else {
              sim.issueMoveOrder(id, decision.x, decision.z, true);
            }
          }
          rtsSync.triggerOrderMarker(decision.x, decision.z, decision.markerColorHex);
          return;
        }

        const centroid = computeGroupCentroid(ids, (id) => sim.getUnitById(id));
        const heading = centroid ? Math.atan2(decision.x - centroid.x, decision.z - centroid.z) : 0;
        const slots = computeFormationOffsets(ids.length, heading, 18);
        const attackMove = decision.kind === 'attack_move' || decision.kind === 'attack_structure';
        for (let i = 0; i < ids.length; i += 1) {
          sim.issueMoveOrder(ids[i]!, decision.x + slots[i]!.dx, decision.z + slots[i]!.dz, attackMove);
        }
        rtsSync.triggerOrderMarker(decision.x, decision.z, decision.markerColorHex);
        if (decision.kind === 'capture_suit') {
          pushAlert('Moving to capture derelict Mobile Suit');
        }
      };

      // Classic RTS `A` + Left-Click Attack-Move targeting confirmation
      if (attackMoveModeRef.current && ev.button === 0) {
        const pt = getGroundPoint(ev.clientX, ev.clientY);
        if (pt) dispatchSmartOrder(pt, true);
        setAttackMoveMode(false);
        return;
      }
      if (attackMoveModeRef.current && ev.button === 2) {
        setAttackMoveMode(false);
        return;
      }

      if (ev.button === 0) {
        dragStart = { x: ev.clientX, y: ev.clientY };
      } else if (ev.button === 2) {
        const pt = getGroundPoint(ev.clientX, ev.clientY);
        if (pt) dispatchSmartOrder(pt, false);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (radialOpenRef.current) {
        const dx = ev.clientX - window.innerWidth * 0.5;
        const dy = ev.clientY - window.innerHeight * 0.5;
        const picked = resolveRadialOrderFromOffset(dx, dy);
        if (picked !== radialHoverRef.current) {
          radialHoverRef.current = picked;
          setRadialHover(picked);
        }
        return;
      }

      updateGhostAt(ev.clientX, ev.clientY);

      if (dragStart && cameraRig.state.mode === 'rts') {
        const x = Math.min(dragStart.x, ev.clientX);
        const y = Math.min(dragStart.y, ev.clientY);
        const w = Math.abs(ev.clientX - dragStart.x);
        const h = Math.abs(ev.clientY - dragStart.y);
        if (w > 6 || h > 6) setMarqueeRect({ x, y, w, h });
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button === 0) rt.lmbHeld = false;
      if (ev.button === 2) rt.rmbHeld = false;

      if (dragStart && ev.button === 0 && cameraRig.state.mode === 'rts') {
        const w = Math.abs(ev.clientX - dragStart.x);
        const h = Math.abs(ev.clientY - dragStart.y);
        const nextSel = ev.shiftKey ? new Set(rt.selectedIds) : new Set<number>();

        if (w > 8 || h > 8) {
          // Box marquee select across screen projections
          const minX = Math.min(dragStart.x, ev.clientX);
          const maxX = Math.max(dragStart.x, ev.clientX);
          const minY = Math.min(dragStart.y, ev.clientY);
          const maxY = Math.max(dragStart.y, ev.clientY);
          const rect = renderer.domElement.getBoundingClientRect();
          for (const u of sim.units) {
            if (!u.alive || u.camp !== PLAYER_CAMP) continue;
            projVec.set(u.x, u.y + 8, u.z).project(cameraRig.worldCamera);
            const sx = ((projVec.x + 1) * 0.5) * rect.width + rect.left;
            const sy = ((-projVec.y + 1) * 0.5) * rect.height + rect.top;
            if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) {
              nextSel.add(u.id);
            }
          }
          rt.selectedIds = nextSel;
          if (nextSel.size > 0) rt.selectedStructureId = null;
        } else {
          // Single unit pick (double-click selects all same-type!) or friendly structure pick
          const pt = getGroundPoint(ev.clientX, ev.clientY);
          if (pt) {
            let best: { id: number; defId: string; d: number } | null = null;
            for (const u of sim.units) {
              if (!u.alive || u.camp !== PLAYER_CAMP) continue;
              const d = Math.hypot(u.x - pt.x, u.z - pt.z);
              if (d <= GUNDAM_UNITS[u.defId]!.radiusM * 2.2 && (!best || d < best.d)) {
                best = { id: u.id, defId: u.defId, d };
              }
            }
            if (best) {
              const nowMs = performance.now();
              if (isDoubleTap(rt.lastUnitClick.id === best.id ? rt.lastUnitClick.timeMs : 0, nowMs)) {
                const matching = findSameTypeUnits(
                  sim.units.map((u) => ({
                    id: u.id,
                    defId: u.defId,
                    camp: u.camp,
                    alive: u.alive,
                    x: u.x,
                    z: u.z,
                    unitClass: GUNDAM_UNITS[u.defId]!.unitClass,
                    orderKind: u.orderKind,
                  })),
                  PLAYER_CAMP,
                  best.defId,
                );
                rt.selectedIds = new Set(matching);
                pushAlert(`Selected all ${GUNDAM_UNITS[best.defId]!.modelCode} (${matching.length})`);
              } else {
                if (ev.shiftKey && nextSel.has(best.id)) nextSel.delete(best.id);
                else nextSel.add(best.id);
                rt.selectedIds = nextSel;
              }
              rt.selectedStructureId = null;
              rt.lastUnitClick = { id: best.id, timeMs: nowMs };
            } else {
              // Check friendly structure click to view/set rally point
              let bestStruct: { id: number; d: number } | null = null;
              for (const s of sim.structures) {
                if (!s.alive || s.camp !== PLAYER_CAMP) continue;
                const d = Math.hypot(s.x - pt.x, s.z - pt.z);
                if (d <= GUNDAM_STRUCTURES[s.kind].radiusM * 1.35 && (!bestStruct || d < bestStruct.d)) {
                  bestStruct = { id: s.id, d };
                }
              }
              rt.selectedIds = nextSel;
              rt.selectedStructureId = bestStruct ? bestStruct.id : null;
            }
          }
        }
        dragStart = null;
        setMarqueeRect(null);
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      const tgt = ev.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT')) return;
      rt.keys.add(ev.code);
      if (ev.repeat) return;

      if (ev.code === 'KeyP') {
        if (onToggleExternalPausedRef.current) onToggleExternalPausedRef.current();
        else tacticalPausedRef.current = !tacticalPausedRef.current;
        return;
      }
      if (ev.code === 'KeyH') {
        setDockOpen((o) => !o);
        return;
      }
      if (ev.code === 'Escape') {
        if (placementKindRef.current) {
          setPlacementKind(null);
          return;
        }
        if (attackMoveModeRef.current) {
          setAttackMoveMode(false);
          return;
        }
      }
      // Classic RTS `A` + Click Attack-Move in RTS mode (note: WASD pans only while held; tapping A while units are selected toggles Attack-Move)
      if (ev.code === 'KeyA' && cameraRig.state.mode === 'rts' && ev.shiftKey && rt.selectedIds.size > 0) {
        setAttackMoveMode(true);
        pushAlert('Attack-Move: Left-click destination (Esc/RMB cancel)');
        return;
      }
      // `F1` cycle Idle Worker, `F2` select All Army
      if (ev.code === 'F1' && cameraRig.state.mode === 'rts') {
        ev.preventDefault();
        const idle = findIdleWorkers(
          sim.units.map((u) => ({
            id: u.id,
            defId: u.defId,
            camp: u.camp,
            alive: u.alive,
            x: u.x,
            z: u.z,
            unitClass: GUNDAM_UNITS[u.defId]!.unitClass,
            orderKind: u.orderKind,
          })),
          PLAYER_CAMP,
        );
        if (idle.length > 0) {
          const id = idle[rt.idleWorkerCursor % idle.length]!;
          rt.idleWorkerCursor += 1;
          rt.selectedIds = new Set([id]);
          rt.selectedStructureId = null;
          const w = sim.getUnitById(id);
          if (w) {
            cameraRig.state.rts.targetX = w.x;
            cameraRig.state.rts.targetZ = w.z;
          }
          pushAlert(`Idle worker (${idle.length})`);
        }
        return;
      }
      if (ev.code === 'F2' && cameraRig.state.mode === 'rts') {
        ev.preventDefault();
        const army = findArmyUnits(
          sim.units.map((u) => ({
            id: u.id,
            defId: u.defId,
            camp: u.camp,
            alive: u.alive,
            x: u.x,
            z: u.z,
            unitClass: GUNDAM_UNITS[u.defId]!.unitClass,
            orderKind: u.orderKind,
          })),
          PLAYER_CAMP,
        );
        if (army.length > 0) {
          rt.selectedIds = new Set(army);
          rt.selectedStructureId = null;
          pushAlert(`Selected all army (${army.length})`);
        } else {
          pushAlert('No combat Mobile Suits yet — capture or build one!');
        }
        return;
      }
      if (ev.code === 'KeyE' && cameraRig.state.mode !== 'rts' && rt.possessedUnitId !== null) {
        const oldId = rt.possessedUnitId;
        const oldUnit = sim.getUnitById(oldId);
        const pilot = sim.ejectPilot(oldId);
        if (pilot) {
          if (oldUnit) oldUnit.possessedByPlayer = false;
          pilot.possessedByPlayer = true;
          rt.possessedUnitId = pilot.id;
          rt.selectedIds = new Set([pilot.id]);
          rt.selectedStructureId = null;
          const pDef = GUNDAM_UNITS[pilot.defId]!;
          cameraRig.setActiveCockpitTheme(pDef.cockpitEra, pilot.camp, pilot.id.toString(), pDef.unitClass);
          const nextMode = resolvePossessToggleMode('rts', pDef.unitClass, rt.lastCombatMode);
          requestCameraModeTransition(cameraRig.state, nextMode, {
            unitId: pDef.id,
            unitYawRad: pilot.yaw + Math.PI,
            unitPosX: pilot.x,
            unitPosZ: pilot.z,
            reducedFlashing: reducedRef.current,
          });
          audioHooksRef.current.onBoost();
          pushAlert('Pilot ejected — reach a Relay or derelict MS!', { x: pilot.x, z: pilot.z });
        } else if (oldUnit && GUNDAM_UNITS[oldUnit.defId]?.unitClass === 'pilot') {
          pushAlert('Already piloting on foot');
        }
        return;
      }
      if (ev.code === 'KeyZ' && !ev.repeat) {
        handleTriggerExSlot(0);
        return;
      }
      if (ev.code === 'KeyX' && !ev.repeat) {
        handleTriggerExSlot(1);
        return;
      }
      if (ev.code === 'KeyC' && !ev.repeat) {
        handleTriggerWarshipLink();
        return;
      }
      if (ev.code === 'KeyQ' && cameraRig.state.mode !== 'rts') {
        radialOpenRef.current = true;
        radialHoverRef.current = null;
        setRadialOpen(true);
        setRadialHover(null);
        input.exitLock();
        return;
      }

      // `1–4` instant hotkeys: squad radial orders in Cockpit/Chase, control groups in RTS!
      if (ev.code === 'Digit1' || ev.code === 'Digit2' || ev.code === 'Digit3' || ev.code === 'Digit4') {
        const slot = Number(ev.code.slice(-1));
        if (cameraRig.state.mode !== 'rts') {
          const order = RADIAL_ORDER_DEFS[slot - 1];
          if (order) executeSquadOrder(order.id);
        } else if (ev.ctrlKey || ev.metaKey) {
          ev.preventDefault();
          rt.controlGroups.set(slot, Array.from(rt.selectedIds));
          pushAlert(`Saved Control Group ${slot} (${rt.selectedIds.size})`);
        } else {
          recallControlGroup(slot);
        }
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      rt.keys.delete(ev.code);
      if (ev.code === 'KeyQ' && radialOpenRef.current) {
        radialOpenRef.current = false;
        setRadialOpen(false);
        const picked = radialHoverRef.current;
        radialHoverRef.current = null;
        setRadialHover(null);
        if (picked) executeSquadOrder(picked);
      }
    };

    const onContextMenu = (ev: MouseEvent) => ev.preventDefault();
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      renderer.setSize(w, h, false);
      cameraRig.setAspect(w / h);
    });
    resizeObserver.observe(mount);

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    let rafId = 0;
    let swTimer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;
    let lastMs = performance.now();
    let elapsedSec = 0;
    let hudTimer = 0;
    const eyePos = new THREE.Vector3();
    const playerInput: GundamPlayerInput = {
      moveRight: 0,
      moveForward: 0,
      moveUp: 0,
      boost: false,
      yaw: 0,
      pitch: 0,
      firePrimary: false,
      fireSecondary: false,
      fireMelee: false,
      weaponSlotIndex: 0,
    };
    const camTarget: CameraUnitTarget = {
      id: '',
      unitClass: 'worker',
      posX: 0,
      posY: 0,
      posZ: 0,
      yawRad: 0,
      heightM: 10,
      radiusM: 5,
      cockpitEyeRatio: 0.55,
      speedMps: 0,
      maxSpeedMps: 20,
      isBoosting: false,
      isAirborne: false,
      isAimingDownSights: false,
    };

    const tick = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) * 0.001));
      lastMs = now;
      elapsedSec += dt;

      if (rt.alertTimer > 0) {
        rt.alertTimer -= dt;
        if (rt.alertTimer <= 0) {
          rt.alertText = null;
          rt.alertPos = null;
        }
      }
      if (!tacticalPausedRef.current && !briefingOpenRef.current && rivalCutInTimerRef.current > 0) {
        rivalCutInTimerRef.current -= dt;
        if (rivalCutInTimerRef.current <= 0) {
          setRivalCutIn(null);
        }
      }

      const fwdIn =
        (rt.keys.has('KeyW') || rt.keys.has('ArrowUp') ? 1 : 0) -
        (rt.keys.has('KeyS') || rt.keys.has('ArrowDown') ? 1 : 0);
      const strIn =
        (rt.keys.has('KeyD') || rt.keys.has('ArrowRight') ? 1 : 0) -
        (rt.keys.has('KeyA') || rt.keys.has('ArrowLeft') ? 1 : 0);

      // RTS camera pan always works even during Tactical Pause (P)
      if (cameraRig.state.mode === 'rts' && (fwdIn !== 0 || strIn !== 0)) {
        const panSpd = Math.max(95, cameraRig.state.rts.distanceM * 1.0);
        const moveLen = Math.hypot(fwdIn, strIn);
        applyRtsPanZoom(
          cameraRig.state,
          (strIn / moveLen) * panSpd * dt,
          (fwdIn / moveLen) * panSpd * dt,
          0,
          { halfWidthM: activeScenario.halfWidthM, halfDepthM: activeScenario.halfDepthM },
        );
      }

      const heroUnit = rt.possessedUnitId ? sim.getUnitById(rt.possessedUnitId) : null;
      if (!tacticalPausedRef.current && !briefingOpenRef.current && sim.winner === null) {
        if (heroUnit && heroUnit.alive && cameraRig.state.mode !== 'rts') {
          playerInput.moveForward = fwdIn;
          playerInput.moveRight = strIn;
          playerInput.moveUp = rt.keys.has('Space') ? 1 : 0;
          playerInput.boost = rt.keys.has('ShiftLeft') || rt.keys.has('Space');
          // Three.js camera yaw 0 faces -Z; sim yaw 0 faces +Z -> offset by PI
          playerInput.yaw = cameraRig.state.aimYawRad + Math.PI;
          playerInput.pitch = cameraRig.state.aimPitchRad;
          playerInput.firePrimary = rt.lmbHeld;
          playerInput.fireMelee = rt.keys.has('KeyF') || rt.keys.has('KeyJ');
          sim.setPlayerInput(heroUnit.id, playerInput);
        }

        ai.step(sim, dt);
        sim.advance(dt);

        // Process sim events -> VFX + audio cues + alert banners
        const evs = sim.drainEvents();
        for (let i = 0; i < evs.length; i += 1) {
          const ev = evs[i]!;
          if (ev.kind === 'weapon_fire') {
            const shooter = sim.getUnitById(ev.unitId);
            const yaw = shooter ? shooter.yaw : 0;
            const pitch = shooter ? shooter.pitch : 0;
            const cosP = Math.cos(pitch);
            const dirX = Math.sin(yaw) * cosP;
            const dirY = Math.sin(pitch);
            const dirZ = Math.cos(yaw) * cosP;
            vfx.spawnBolt({
              x: ev.x,
              y: ev.y,
              z: ev.z,
              dirX,
              dirY,
              dirZ,
              speedMps: 230,
              lifetimeSec: 0.24,
              style: ev.weaponId.includes('beam')
                ? ev.weaponId.includes('mega')
                  ? 'mega_cyan'
                  : 'beam_pink'
                : 'ballistic_gold',
            });
          } else if (ev.kind === 'unit_destroyed') {
            const dead = sim.getUnitById(ev.unitId);
            if (dead) {
              vfx.spawnExplosion({
                x: dead.x,
                y: dead.y + 8,
                z: dead.z,
                radiusM: 12,
                colorHex: '#ff7b3b',
                sparkCount: 14,
              });
            }
            audioHooksRef.current.onExplosion(true);
            if (ev.camp === PLAYER_CAMP) {
              pushAlert('Unit Lost!', dead ? { x: dead.x, z: dead.z } : undefined);
            }
          } else if (ev.kind === 'shield_block') {
            const target = sim.getUnitById(ev.targetId);
            if (target) {
              vfx.spawnShieldBlock({
                x: target.x,
                y: target.y + 8,
                z: target.z,
                normalX: Math.sin(target.yaw),
                normalY: 0.1,
                normalZ: Math.cos(target.yaw),
                radiusM: 5,
              });
            }
            audioHooksRef.current.onShieldBlock();
          } else if (ev.kind === 'stagger_break') {
            const target = sim.getUnitById(ev.targetId);
            if (target) {
              vfx.spawnStaggerBurst(target.x, target.y + 8, target.z, 7);
            }
            audioHooksRef.current.onStagger();
          } else if (ev.kind === 'structure_complete' && ev.camp === PLAYER_CAMP) {
            const st = sim.structures.find((s) => s.id === ev.structureId);
            pushAlert(`${GUNDAM_STRUCTURES[ev.kindType].label} Online`, st ? { x: st.x, z: st.z } : undefined);
            audioHooksRef.current.onLand();
          } else if (ev.kind === 'unit_trained' && ev.camp === PLAYER_CAMP) {
            const uDef = GUNDAM_UNITS[ev.defId];
            const tr = sim.getUnitById(ev.unitId);
            if (uDef) pushAlert(`${uDef.modelCode} Ready`, tr ? { x: tr.x, z: tr.z } : undefined);
          } else if (ev.kind === 'upgrade_complete' && ev.camp === PLAYER_CAMP) {
            pushAlert(`${TECH_UPGRADE_DEFS[ev.branch].shortLabel} Lv.${ev.level} Complete`);
            audioHooksRef.current.onBoost();
          } else if (ev.kind === 'suit_captured') {
            const uDef = GUNDAM_UNITS[ev.defId];
            const cap = sim.getUnitById(ev.unitId);
            pushAlert(
              ev.camp === PLAYER_CAMP
                ? `Captured ${uDef?.modelCode ?? 'Mobile Suit'}!`
                : `Hostile captured ${uDef?.modelCode ?? 'Mobile Suit'}!`,
              cap ? { x: cap.x, z: cap.z } : undefined,
            );
            audioHooksRef.current.onBoost();
          } else if (ev.kind === 'unit_promoted' && ev.camp === PLAYER_CAMP) {
            const pr = sim.getUnitById(ev.unitId);
            pushAlert(`Unit promoted to ${getVeterancyLabel(ev.rank)}!`, pr ? { x: pr.x, z: pr.z } : undefined);
          } else if (ev.kind === 'rival_ace_arrival') {
            const ace = sim.getUnitById(ev.unitId);
            const aceDef = GUNDAM_UNITS[ev.defId];
            rivalCutInTimerRef.current = 3.8;
            setRivalCutIn({
              modelCode: aceDef?.modelCode ?? 'ACE',
              name: aceDef?.name ?? 'Rival Ace',
              x: ace ? ace.x : 0,
              z: ace ? ace.z : 0,
            });
            audioHooksRef.current.onStagger();
          } else if (ev.kind === 'ex_skill_used' && ev.camp === PLAYER_CAMP) {
            const skName = EX_SKILL_MAP[ev.skillId]?.name ?? ev.skillId;
            if (ev.skillId === 'ex_beam_saber_twin') {
              vfx.spawnMeleeRibbon({
                x: ev.x,
                y: ev.y,
                z: ev.z,
                yawRad: sim.getUnitById(ev.unitId)?.yaw ?? 0,
                comboStep: 2,
                scaleM: 2.1,
                style: 'beam_saber_pink',
              });
              vfx.spawnExplosion({ x: ev.x, y: ev.y, z: ev.z, radiusM: 18, colorHex: '#f472b6', withRing: true, sparkCount: 16 });
              audioHooksRef.current.onMeleeSlash(2);
            } else if (ev.skillId === 'ex_gouf_heat_shock') {
              vfx.spawnStaggerBurst(ev.x, ev.y, ev.z, 26);
              vfx.spawnExplosion({ x: ev.x, y: ev.y, z: ev.z, radiusM: 24, colorHex: '#38bdf8', withRing: true, sparkCount: 18 });
              audioHooksRef.current.onStagger();
            } else if (ev.skillId === 'ex_core_block') {
              vfx.spawnShieldBlock({ x: ev.x, y: ev.y, z: ev.z, normalX: 0, normalY: 1, normalZ: 0, radiusM: 14, colorHex: '#34d399' });
              audioHooksRef.current.onBoost();
            } else if (ev.skillId === 'ex_char_overdrive') {
              vfx.spawnExplosion({ x: ev.x, y: ev.y, z: ev.z, radiusM: 18, colorHex: '#fb7185', withRing: true, sparkCount: 14 });
              audioHooksRef.current.onBoost();
            } else {
              vfx.spawnExplosion({ x: ev.x, y: ev.y, z: ev.z, radiusM: 20, colorHex: '#fbbf24', withRing: true, sparkCount: 14 });
              audioHooksRef.current.onWeaponFire('ballistic_gold');
            }
            pushAlert(`${skName}!${ev.targetsHit > 0 ? ` (${ev.targetsHit} hit)` : ''}`, { x: ev.x, z: ev.z });
          } else if (ev.kind === 'warship_link_attack') {
            vfx.spawnBolt({
              x: ev.x,
              y: 165,
              z: ev.z,
              dirX: 0,
              dirY: -1,
              dirZ: 0,
              speedMps: 420,
              lengthM: 110,
              radiusM: 4.5,
              lifetimeSec: 0.5,
              style: 'mega_cyan',
            });
            vfx.spawnExplosion({
              x: ev.x,
              y: 4,
              z: ev.z,
              radiusM: ev.radiusM * 0.9,
              colorHex: '#38bdf8',
              lifetimeSec: 0.9,
              withRing: true,
              sparkCount: 28,
            });
            vfx.spawnStaggerBurst(ev.x, 8, ev.z, ev.radiusM * 0.6);
            audioHooksRef.current.onExplosion(true);
            pushAlert(
              ev.camp === PLAYER_CAMP
                ? `Warship Link Strike! (${ev.power} DMG · ${ev.targetsHit} hit)`
                : 'Hostile Warship Link Barrage!',
              { x: ev.x, z: ev.z },
            );
          }
        }
      }

      // Sync 3D rigs, structures, capturables, order path lines, rally tethers, influence rings & placement ghost
      rtsSync.sync(sim, tacticalPausedRef.current ? 0 : dt, elapsedSec, {
        selectedIds: rt.selectedIds,
        selectedStructureId: rt.selectedStructureId,
        playerCamp: PLAYER_CAMP,
        showInfluence: placementKindRef.current !== null && cameraRig.state.mode === 'rts',
        ghost: placementKindRef.current !== null ? rt.ghost : null,
        reducedFlashing: reducedRef.current,
        hideUnitId: cameraRig.state.mode === 'fps_cockpit' ? rt.possessedUnitId : null,
      });
      vfx.update(tacticalPausedRef.current ? 0 : dt, reducedRef.current);
      arena.update(dt, elapsedSec, sim.phaseProgress01, reducedRef.current, sim.elapsedSec);

      if (heroUnit && heroUnit.alive && cameraRig.state.mode !== 'rts') {
        const def = GUNDAM_UNITS[heroUnit.defId]!;
        const rig = rtsSync.getUnitRig(heroUnit.id);
        if (rig) {
          rig.root.updateMatrixWorld(true);
          rig.cockpitEyeAnchor.getWorldPosition(eyePos);
        } else {
          eyePos.set(heroUnit.x, heroUnit.y + def.heightM * def.cockpitEyeRatio, heroUnit.z);
        }
        Object.assign(camTarget, {
          id: def.id,
          unitClass: def.unitClass,
          posX: heroUnit.x,
          posY: heroUnit.y,
          posZ: heroUnit.z,
          yawRad: heroUnit.yaw + Math.PI,
          heightM: def.heightM,
          radiusM: def.radiusM,
          cockpitEyeRatio: def.cockpitEyeRatio,
          eyeWorldX: eyePos.x,
          eyeWorldY: eyePos.y,
          eyeWorldZ: eyePos.z,
          speedMps: Math.hypot(heroUnit.vx, heroUnit.vz),
          maxSpeedMps: def.moveSpeedMps,
          isBoosting: heroUnit.boostActive,
          isAirborne: !heroUnit.grounded && heroUnit.y > 0.5,
          isAimingDownSights: rt.rmbHeld && cameraRig.state.mode === 'third_person',
          isStaggered: heroUnit.staggerTimer > 0,
        });
        cameraRig.update(camTarget, {
          dt,
          elapsedSec,
          theaterId: activeScenario.theaterId,
          obstacles: activeScenario.obstacles,
          reducedFlashing: reducedRef.current,
        });
      } else {
        cameraRig.update(null, {
          dt,
          elapsedSec,
          theaterId: activeScenario.theaterId,
          obstacles: activeScenario.obstacles,
          reducedFlashing: reducedRef.current,
        });
      }

      const hideHeroRoot =
        cameraRig.state.mode === 'fps_cockpit' && rt.possessedUnitId !== null
          ? rtsSync.getUnitRig(rt.possessedUnitId)?.root ?? null
          : null;
      cameraRig.renderDualPass(renderer, worldScene, hideHeroRoot);

      hudTimer += dt;
      if (hudTimer >= 0.12) {
        hudTimer = 0;
        const econ = sim.economy[PLAYER_CAMP];
        const builtKinds: Record<string, number> = {};
        for (const s of sim.structures) {
          if (s.alive && s.built && s.camp === PLAYER_CAMP) {
            builtKinds[s.kind] = (builtKinds[s.kind] ?? 0) + 1;
          }
        }
        const firstSelId = rt.selectedIds.values().next().value as number | undefined;
        const firstSel = firstSelId !== undefined ? sim.getUnitById(firstSelId) : undefined;
        const selDef = firstSel ? GUNDAM_UNITS[firstSel.defId] : undefined;
        const rank = sim.winner
          ? computeScenarioRank(
              sim.elapsedSec,
              activeScenario.parTimeSec,
              (sim.colonyIntegrity / Math.max(1, activeScenario.colonyMaxIntegrity)) * 100,
            )
          : null;
        const activeHero = heroUnit && heroUnit.alive ? heroUnit : firstSel;
        const rawDeg = activeHero ? ((activeHero.yaw * 180) / Math.PI) % 360 : 0;

        const grpCount = (slot: number): number => {
          const arr = rt.controlGroups.get(slot);
          if (!arr) return 0;
          let n = 0;
          for (const id of arr) if (sim.getUnitById(id)?.alive) n += 1;
          return n;
        };
        const selStruct =
          rt.selectedStructureId !== null
            ? sim.structures.find((s) => s.id === rt.selectedStructureId && s.alive) ?? null
            : null;
        const squadCommandCount = Array.from(rt.selectedIds).filter(
          (id) => id !== rt.possessedUnitId && sim.getUnitById(id)?.alive,
        ).length;

        setHud({
          alloy: Math.floor(econ.alloy),
          fuel: Math.floor(econ.fuel),
          supplyUsed: econ.supplyUsed,
          supplyCap: econ.supplyCap,
          elapsedSec: sim.elapsedSec,
          cameraMode: cameraRig.state.mode,
          selectedCount: rt.selectedIds.size,
          selectedLabel: selDef
            ? rt.selectedIds.size > 1
              ? `${selDef.modelCode} +${rt.selectedIds.size - 1}`
              : `${selDef.modelCode} ${selDef.name}`
            : selStruct
              ? `${GUNDAM_STRUCTURES[selStruct.kind].label}`
              : 'No Selection',
          selectedVet: firstSel?.veterancyRank ?? null,
          selectedIsHero: Boolean(firstSel?.isHeroStarter),
          possessedUnitId: rt.possessedUnitId,
          hasArmory: Boolean(builtKinds.tech_armory),
          builtKinds,
          tech: { ...sim.tech[PLAYER_CAMP] },
          alertText: rt.alertText,
          alertPos: rt.alertPos,
          tacticalPaused: tacticalPausedRef.current,
          winner: sim.winner,
          kills: econ.kills,
          losses: econ.losses,
          salvageEarned: Math.floor(econ.salvageEarned),
          rank,
          placementHint: rt.ghostHint,
          headingDeg: Math.round(rawDeg < 0 ? rawDeg + 360 : rawDeg),
          speedMps: activeHero ? Math.round(Math.hypot(activeHero.vx, activeHero.vz)) : 0,
          hpPct: activeHero ? Math.round((activeHero.hp / Math.max(1, activeHero.maxHp)) * 100) : 100,
          derelictsLeft: sim.capturables.filter((c) => !c.captured).length,
          squadCommandCount:
            squadCommandCount > 0
              ? squadCommandCount
              : sim.units.filter((u) => u.alive && u.camp === PLAYER_CAMP && u.id !== rt.possessedUnitId).length,
          controlGroupCounts: [grpCount(1), grpCount(2), grpCount(3), grpCount(4)],
          selectedStructureLabel: selStruct ? GUNDAM_STRUCTURES[selStruct.kind].shortLabel : null,
          colonyIntegrityPct: Math.round(
            (sim.colonyIntegrity / Math.max(1, activeScenario.colonyMaxIntegrity)) * 100,
          ),
          broadsidePhase: sim.broadsidePhase,
          radarMultiplier: activeHero ? sim.getRadarMultiplierAt(activeHero.x, activeHero.z) : 1,
          ...sim.getActiveSkillHudState(PLAYER_CAMP),
        });

        // One-shot persistent save + GET Gauge + loot drop on match conclusion
        if (sim.winner !== null && recordedMatchNonceRef.current !== matchNonce) {
          recordedMatchNonceRef.current = matchNonce;
          const freshSave = loadGundamSave();
          const crewBonuses = computeBridgeCrewBonuses(freshSave);
          const summary = applySortieRewards(
            freshSave,
            {
              scenarioId: activeScenario.id,
              victory: sim.winner === PLAYER_CAMP,
              elapsedSec: sim.elapsedSec,
              parTimeSec: activeScenario.parTimeSec,
              colonyIntegrityPct: Math.round(
                (sim.colonyIntegrity / Math.max(1, activeScenario.colonyMaxIntegrity)) * 100,
              ),
              kills: econ.kills,
              fpsHeroKills: econ.fpsHeroKills,
              salvageEarned: Math.floor(econ.salvageEarned),
              pilotId: freshSave.activePilotId,
              pilotXpMult: crewBonuses.xpMult,
            },
            Date.now(),
          );
          const mastered = awardEquippedPartMastery(freshSave, sim.winner === PLAYER_CAMP);
          saveGundamSave(freshSave);
          setSaveData({ ...freshSave });
          setRewardSummary(summary);
          setNewlyMasteredEx(mastered);
        }

        // Paint diegetic 144×144 Canvas 2D tactical radar (zero React re-renders per frame)
        const rCanvas = radarCanvasRef.current;
        if (rCanvas) {
          const ctx = rCanvas.getContext('2d');
          if (ctx) {
            const rw = rCanvas.width;
            const rh = rCanvas.height;
            const pad = 6;
            const spanW = rw - pad * 2;
            const spanH = rh - pad * 2;
            const invX = 1 / Math.max(1, activeScenario.halfWidthM * 2);
            const invZ = 1 / Math.max(1, activeScenario.halfDepthM * 2);
            const toX = (wx: number) => pad + (wx + activeScenario.halfWidthM) * invX * spanW;
            const toY = (wz: number) => pad + (wz + activeScenario.halfDepthM) * invZ * spanH;

            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, rw, rh);

            // Subtle sector grid & perimeter
            ctx.strokeStyle = 'rgba(51,65,85,0.45)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(rw * 0.5, pad);
            ctx.lineTo(rw * 0.5, rh - pad);
            ctx.moveTo(pad, rh * 0.5);
            ctx.lineTo(rw - pad, rh * 0.5);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(71,85,105,0.75)';
            ctx.strokeRect(pad, pad, spanW, spanH);

            // Resource nodes
            for (const n of activeScenario.resourceNodes) {
              ctx.fillStyle = n.kind === 'fuel' ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.4)';
              ctx.fillRect(toX(n.x) - 1, toY(n.z) - 1, 2, 2);
            }

            // Relay rings
            for (const r of sim.relays) {
              ctx.strokeStyle =
                r.owner === PLAYER_CAMP
                  ? '#38bdf8'
                  : r.owner === null
                    ? '#94a3b8'
                    : '#f59e0b';
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.arc(toX(r.x), toY(r.z), 4, 0, Math.PI * 2);
              ctx.stroke();
            }

            // Neutral derelict Mobile Suits (gold diamonds)
            ctx.fillStyle = '#fde047';
            for (const c of sim.capturables) {
              if (c.captured) continue;
              const cx = toX(c.x);
              const cy = toY(c.z);
              ctx.beginPath();
              ctx.moveTo(cx, cy - 3.5);
              ctx.lineTo(cx + 3.5, cy);
              ctx.lineTo(cx, cy + 3.5);
              ctx.lineTo(cx - 3.5, cy);
              ctx.closePath();
              ctx.fill();
            }

            // Structures
            for (const s of sim.structures) {
              if (!s.alive) continue;
              ctx.fillStyle = s.camp === PLAYER_CAMP ? '#38bdf8' : '#f97316';
              const sz = s.kind === 'command_base' ? 5 : 3.5;
              ctx.fillRect(toX(s.x) - sz * 0.5, toY(s.z) - sz * 0.5, sz, sz);
            }

            // Units (dim hostile radar blips softly inside Minovsky jamming clouds)
            for (const u of sim.units) {
              if (!u.alive) continue;
              const ux = toX(u.x);
              const uy = toY(u.z);
              const isHero = u.id === rt.possessedUnitId;
              const inJam = u.camp !== PLAYER_CAMP && sim.getRadarMultiplierAt(u.x, u.z) < 0.7;
              ctx.fillStyle =
                u.camp === PLAYER_CAMP
                  ? isHero
                    ? '#ffffff'
                    : '#7dd3fc'
                  : inJam
                    ? 'rgba(245,158,11,0.45)'
                    : '#f59e0b';
              ctx.beginPath();
              ctx.arc(ux, uy, isHero ? 2.8 : 1.9, 0, Math.PI * 2);
              ctx.fill();
              if (isHero) {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.moveTo(ux, uy);
                ctx.lineTo(ux + Math.sin(u.yaw) * 8, uy + Math.cos(u.yaw) * 8);
                ctx.stroke();
              }
            }

            // RTS camera target reticle box
            if (cameraRig.state.mode === 'rts') {
              const rx = toX(cameraRig.state.rts.targetX);
              const ry = toY(cameraRig.state.rts.targetZ);
              ctx.strokeStyle = 'rgba(241,245,249,0.85)';
              ctx.lineWidth = 1;
              ctx.strokeRect(rx - 7, ry - 5, 14, 10);
            }
          }
        }
      }

      if (isSoftwareGl) {
        renderer.getContext().finish();
        swTimer = setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 42);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      if (swTimer) clearTimeout(swTimer);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      input.dispose();
      vfx.dispose();
      rtsSync.dispose();
      arena.dispose();
      cameraRig.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      audioHooksRef.current.teardown();
    };
  }, [activeScenario, difficulty, executeSquadOrder, handleTriggerExSlot, handleTriggerWarshipLink, matchNonce, pushAlert, recallControlGroup, togglePossess]);

  const inCockpit = hud.cameraMode !== 'rts';
  const mm = String(Math.floor(hud.elapsedSec / 60)).padStart(2, '0');
  const ss = String(Math.floor(hud.elapsedSec % 60)).padStart(2, '0');

  return (
    <div className="absolute inset-0 overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* Full-Viewport WebGL2 Mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6">
          <p className="text-sm font-semibold text-amber-300">{webglError}</p>
        </div>
      )}

      {/* Marquee Box-Select Overlay */}
      {marqueeRect && (
        <div
          className="pointer-events-none fixed z-30 border border-sky-400 bg-sky-400/15"
          style={{
            left: marqueeRect.x,
            top: marqueeRect.y,
            width: marqueeRect.w,
            height: marqueeRect.h,
          }}
        />
      )}

      {/* Top Tactical Economy Strip (matte opaque, zero backdrop-filter, tabular-nums) */}
      {!briefingOpen && !hud.winner && (
      <div className="absolute top-14 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center gap-3 rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-1.5 text-[11px] font-bold tabular-nums">
        <span className="text-sky-300">ALLOY {hud.alloy}</span>
        <span className="text-amber-300">FUEL {hud.fuel}</span>
        <span className="text-slate-200">
          SUP {hud.supplyUsed}/{hud.supplyCap}
        </span>
        <span className="text-slate-400">
          {mm}:{ss}
        </span>
        {hud.derelictsLeft > 0 && (
          <span className="hidden md:inline text-yellow-300" title="Neutral derelict Mobile Suits available to capture near Relays">
            MS {hud.derelictsLeft} FREE
          </span>
        )}
        <span className="hidden sm:inline text-emerald-300">
          A{hud.tech.armorLv} W{hud.tech.weaponLv} T{hud.tech.thrusterLv} S{hud.tech.sensorLv}
        </span>
        {activeScenario.theaterId === 'oneill_colony' && (
          <span
            className={`tabular-nums ${
              hud.colonyIntegrityPct < 65 ? 'text-amber-300' : 'text-slate-300'
            }`}
            title="O'Neill Colony structural integrity"
          >
            HULL {hud.colonyIntegrityPct}%
          </span>
        )}
        {hud.broadsidePhase !== 'calm' && (
          <span className={hud.broadsidePhase === 'sweep' ? 'text-sky-300' : 'text-amber-300'}>
            {hud.broadsidePhase === 'sweep' ? 'LANE SWEEP' : 'LANE WARN'}
          </span>
        )}
        {hud.radarMultiplier < 0.85 && (
          <span className="text-amber-300">
            MINOVSKY {Math.round(hud.radarMultiplier * 100)}%
          </span>
        )}
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            if (onToggleExternalPaused) onToggleExternalPaused();
            else tacticalPausedRef.current = !tacticalPausedRef.current;
          }}
          className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[10px] cursor-pointer whitespace-nowrap shrink-0 ${
            hud.tacticalPaused
              ? 'border-amber-400 bg-amber-950 text-amber-200'
              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-400'
          }`}
          title="Tactical Pause (P) — pan, select, build, and research while paused"
        >
          {hud.tacticalPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          <span>{hud.tacticalPaused ? 'PAUSED' : 'TAC (P)'}</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setBriefingOpen((b) => !b)}
          className="inline-flex h-6 items-center rounded border border-slate-700 bg-slate-900 px-2 text-[10px] text-slate-200 hover:border-sky-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          Briefing
        </button>
      </div>
      )}

      {/* Live Rival Ace Arrival Cut-In Banner (non-blocking, reducedFlashing-safe) */}
      {rivalCutIn && !briefingOpen && !hud.winner && (
        <div
          className="fixed top-28 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-amber-400 bg-slate-950/95 px-4 py-2 text-xs shadow-2xl"
          role="alert"
        >
          <span className="font-bold uppercase tracking-wider text-amber-300">
            Rival Ace Arrival
          </span>
          <span className="text-slate-600">·</span>
          <span className="font-semibold text-white">
            {rivalCutIn.modelCode} {rivalCutIn.name}
          </span>
          {!inCockpit && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                const cam = rtRef.current.cameraRig;
                if (cam) {
                  cam.state.rts.targetX = rivalCutIn.x;
                  cam.state.rts.targetZ = rivalCutIn.z;
                }
              }}
              className="rounded border border-amber-400/70 bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-900 cursor-pointer"
            >
              JUMP
            </button>
          )}
        </div>
      )}

      {/* Placement Ghost Hint or Clickable Battlefield Alert Ping (stacks below Rival Ace cut-in) */}
      {!briefingOpen && !hud.winner && placementKind && hud.placementHint && (
        <div
          className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-md border border-slate-700 bg-slate-950/92 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-200 ${
            rivalCutIn ? 'top-40' : 'top-28'
          }`}
        >
          {hud.placementHint}
        </div>
      )}
      {!briefingOpen && !hud.winner && !placementKind && hud.alertText && (
        hud.alertPos && !inCockpit ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              const cam = rtRef.current.cameraRig;
              if (cam && hud.alertPos) {
                cam.state.rts.targetX = hud.alertPos.x;
                cam.state.rts.targetZ = hud.alertPos.z;
              }
            }}
            title="Click to jump camera to alert"
            className={`absolute left-1/2 z-30 -translate-x-1/2 rounded-md border border-sky-400/70 bg-slate-950/95 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-200 hover:bg-slate-900 cursor-pointer ${
              rivalCutIn ? 'top-40' : 'top-28'
            }`}
          >
            {hud.alertText} <span className="ml-1 text-[10px] text-sky-400">[JUMP]</span>
          </button>
        ) : (
          <div
            className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-md border border-slate-700 bg-slate-950/92 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-200 ${
              rivalCutIn ? 'top-40' : 'top-28'
            }`}
          >
            {hud.alertText}
          </div>
        )
      )}

      {/* Cockpit Reticle & Diegetic Telemetry */}
      {inCockpit && !radialOpen && !briefingOpen && !hud.winner && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <Crosshair className="h-8 w-8 text-sky-300/80" strokeWidth={1.5} />
            <div className="mt-16 flex items-center gap-3 rounded border border-slate-700 bg-slate-950/85 px-3 py-1 text-[11px] font-semibold tabular-nums text-slate-100">
              <span>HP {hud.hpPct}%</span>
              <span>HDG {String(hud.headingDeg).padStart(3, '0')}°</span>
              <span>SPD {hud.speedMps} m/s</span>
              <span className="text-sky-300">HOLD Q / 1–4</span>
              <span className="text-amber-300">F MELEE · E EJECT</span>
            </div>
          </div>
        </div>
      )}

      {/* Hold Q Cockpit Radial Command Wheel (SVG wedge highlight + clickable / release / 1–4 hotkeys) */}
      {inCockpit && radialOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="relative h-72 w-72 rounded-full border border-sky-400/70 bg-slate-950/92 shadow-2xl">
            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full pointer-events-none">
              <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="1" />
              <circle cx="100" cy="100" r="36" fill="none" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
              <line x1="36" y1="36" x2="74" y2="74" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
              <line x1="164" y1="36" x2="126" y2="74" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
              <line x1="36" y1="164" x2="74" y2="126" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
              <line x1="164" y1="164" x2="126" y2="126" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
              {radialHover && (
                <path
                  d="M100 100 L68 18 A88 88 0 0 1 132 18 Z"
                  fill="rgba(56,189,248,0.22)"
                  stroke="rgba(56,189,248,0.7)"
                  strokeWidth="1.5"
                  transform={`rotate(${
                    RADIAL_ORDER_DEFS.find((s) => s.id === radialHover)?.angleDeg ?? 0
                  } 100 100)`}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-100">
                {hud.squadCommandCount} Unit{hud.squadCommandCount === 1 ? '' : 's'}
              </div>
              <div className="text-[9px] font-semibold text-sky-300">Release · Click · 1–4</div>
            </div>
            {RADIAL_ORDER_DEFS.map((slice) => {
              const active = radialHover === slice.id;
              const posClass =
                slice.angleDeg === 0
                  ? 'top-3 left-1/2 -translate-x-1/2'
                  : slice.angleDeg === 90
                    ? 'right-3 top-1/2 -translate-y-1/2'
                    : slice.angleDeg === 180
                      ? 'bottom-3 left-1/2 -translate-x-1/2'
                      : 'left-3 top-1/2 -translate-y-1/2';
              return (
                <button
                  key={slice.id}
                  type="button"
                  onClick={() => {
                    radialOpenRef.current = false;
                    radialHoverRef.current = null;
                    setRadialOpen(false);
                    setRadialHover(null);
                    executeSquadOrder(slice.id);
                  }}
                  className={`pointer-events-auto absolute ${posClass} rounded-lg border px-2.5 py-1.5 text-center cursor-pointer transition-colors ${
                    active
                      ? 'border-sky-300 bg-sky-500/30 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  <div className="text-[10px] font-bold text-sky-300">[{slice.hotkey}]</div>
                  <div className="text-[11px] font-bold">{slice.shortLabel}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sleek Collapsible Bottom Skirmish Dock (Control Groups / Attack-Move / Build / Train / Tech Upgrades) */}
      {!briefingOpen && !hud.winner && (
      <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 max-w-[96vw]">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {!inCockpit &&
            ([1, 2, 3, 4] as const).map((slot) => {
              const cnt = hud.controlGroupCounts[slot - 1] ?? 0;
              return (
                <button
                  key={slot}
                  type="button"
                  tabIndex={-1}
                  onClick={() => recallControlGroup(slot)}
                  disabled={cnt === 0}
                  title={`Control Group ${slot} — Ctrl+${slot} to save, double-tap ${slot} to center`}
                  className={`h-7 rounded-t-lg border px-2 text-[10px] font-bold tabular-nums ${
                    cnt > 0
                      ? 'border-sky-500/60 bg-slate-950/95 text-sky-200 hover:border-sky-300 cursor-pointer'
                      : 'border-slate-800 bg-slate-950/80 text-slate-600'
                  }`}
                >
                  G{slot}:{cnt}
                </button>
              );
            })}
          {!inCockpit && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                if (hud.selectedCount === 0) {
                  pushAlert('Select units first');
                  return;
                }
                setAttackMoveMode((m) => !m);
              }}
              title="Attack-Move (Shift+A) — then left-click target area"
              className={`h-7 rounded-t-lg border px-2.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                attackMoveMode
                  ? 'border-rose-400 bg-rose-950 text-rose-100'
                  : 'border-slate-700 bg-slate-950/95 text-slate-300 hover:border-rose-400'
              }`}
            >
              {attackMoveMode ? 'Click Target' : 'Atk-Move'}
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setDockOpen((o) => !o)}
            className="h-7 rounded-t-lg border border-slate-700 bg-slate-950/95 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:border-sky-400 cursor-pointer"
          >
            {dockOpen ? 'Hide Command Dock (H)' : 'Command Dock (H)'}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={togglePossess}
            className="h-7 rounded-t-lg border border-sky-500/70 bg-sky-950 px-3 text-[10px] font-bold uppercase tracking-widest text-sky-100 hover:border-sky-300 cursor-pointer"
          >
            {inCockpit ? 'RTS Orbit (Tab/V)' : 'Drop In Cockpit (Tab/V)'}
          </button>
        </div>

        {dockOpen && (
          <div className="flex flex-col gap-2 rounded-xl border border-slate-700 bg-slate-950/95 p-2.5 shadow-2xl min-w-[320px] max-w-[96vw]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
              <div className="flex items-center gap-1">
                {([
                  ['build', 'Build', Wrench],
                  ['train', 'Train', Swords],
                  ['tech', 'Upgrades', Sparkles],
                ] as const).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setDockTab(id);
                      if (id !== 'build') setPlacementKind(null);
                    }}
                    className={`inline-flex h-7 items-center gap-1 rounded border px-2.5 text-[11px] font-bold cursor-pointer ${
                      dockTab === id
                        ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
                <span>{hud.selectedLabel}</span>
                {hud.selectedIsHero && (
                  <span className="rounded border border-amber-400/70 bg-amber-950 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                    HERO WORKER
                  </span>
                )}
                {hud.selectedVet && (
                  <span className="rounded border border-emerald-400/60 bg-emerald-950 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200">
                    {getVeterancyLabel(hud.selectedVet)}
                  </span>
                )}
              </div>
            </div>

            {dockTab === 'build' && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {BUILDABLE_KINDS.map((kind) => {
                  const def = GUNDAM_STRUCTURES[kind];
                  const active = placementKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      tabIndex={-1}
                      onClick={() => setPlacementKind(active ? null : kind)}
                      className={`flex flex-col items-start rounded-md border px-2.5 py-1.5 text-left cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                          : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400'
                      }`}
                    >
                      <span className="text-[11px] font-bold">{def.label}</span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {def.alloyCost}A {def.fuelCost > 0 ? `· ${def.fuelCost}F` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {dockTab === 'train' && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {TRAINABLE_UNITS_EFF.map((uid) => {
                  const def = GUNDAM_UNITS[uid]!;
                  const ready = Boolean(hud.builtKinds[def.producedAt]);
                  return (
                    <button
                      key={uid}
                      type="button"
                      tabIndex={-1}
                      onClick={() => handleTrainUnit(uid)}
                      className={`flex flex-col items-start rounded-md border px-2.5 py-1.5 text-left cursor-pointer ${
                        ready
                          ? 'border-slate-700 bg-slate-900 text-slate-100 hover:border-sky-400'
                          : 'border-slate-800 bg-slate-950 text-slate-500'
                      }`}
                    >
                      <span className="text-[11px] font-bold">
                        {def.modelCode} {def.name}
                      </span>
                      <span className="text-[10px] tabular-nums">
                        {def.cost.alloy}A · {def.cost.fuel}F ·{' '}
                        {ready
                          ? 'READY'
                          : def.producedAt === 'start_only'
                            ? 'STARTER'
                            : GUNDAM_STRUCTURES[def.producedAt].shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {dockTab === 'tech' && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {TECH_BRANCH_ORDER.map((branch) => {
                  const def = TECH_UPGRADE_DEFS[branch];
                  const lv = getTechBranchLevel(hud.tech, branch);
                  const maxed = lv >= def.maxLevel;
                  const active = hud.tech.activeResearch?.branch === branch;
                  const progPct = active
                    ? Math.round((hud.tech.activeResearch!.progressSec / Math.max(0.1, hud.tech.activeResearch!.durationSec)) * 100)
                    : 0;
                  const Icon = branch === 'armor' ? Shield : branch === 'weapons' ? Zap : Sparkles;
                  return (
                    <button
                      key={branch}
                      type="button"
                      tabIndex={-1}
                      disabled={maxed || !hud.hasArmory}
                      onClick={() => handleStartResearch(branch)}
                      className={`flex min-w-[145px] flex-col items-start rounded-md border px-2.5 py-1.5 text-left ${
                        active
                          ? 'border-sky-400 bg-sky-950/60 text-sky-100'
                          : maxed
                            ? 'border-emerald-700 bg-emerald-950/30 text-emerald-300'
                            : hud.hasArmory
                              ? 'border-slate-700 bg-slate-900 text-slate-100 hover:border-sky-400 cursor-pointer'
                              : 'border-slate-800 bg-slate-950 text-slate-500'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                        <Icon className="h-3 w-3" />
                        <span>
                          {def.shortLabel} Lv.{lv}/{def.maxLevel}
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {maxed
                          ? 'MAXED'
                          : active
                            ? `Researching ${progPct}%`
                            : `${def.alloyCosts[lv]}A · ${def.fuelCosts[lv]}F`}
                      </span>
                    </button>
                  );
                })}
                {!hud.hasArmory && (
                  <span className="text-[10px] font-semibold text-amber-300">
                    Build a Tech Armory / R&amp;D Lab to unlock upgrades
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Diegetic Tactical Radar / Minimap (LMB jump camera, RMB formation move) */}
      {!hud.winner && !briefingOpen && (
        <div className="absolute bottom-28 left-3 z-30 flex flex-col gap-0.5 sm:bottom-3">
          <div className="flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            <span>Radar</span>
            <span className="text-slate-500">LMB Pan · RMB Move</span>
          </div>
          <canvas
            ref={radarCanvasRef}
            width={144}
            height={144}
            onMouseDown={handleRadarMouseDown}
            onContextMenu={(ev) => ev.preventDefault()}
            className="h-28 w-28 cursor-crosshair rounded border border-slate-700 bg-slate-950/95 sm:h-36 sm:w-36"
            title="Tactical Radar — Left-click pans camera, Right-click orders selected units"
          />
        </div>
      )}

      {/* Active EX/OP Skills ([Z]/[X]) & Warship Link Attack ([C]) Combat Strip */}
      {!hud.winner && !briefingOpen && (
        <div className="fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/95 p-1.5 shadow-xl sm:bottom-3 sm:left-auto sm:right-3 sm:translate-x-0">
          {([0, 1] as const).map((slotIdx) => {
            const skillId = hud.equippedExIds[slotIdx];
            const sk = skillId ? EX_SKILL_MAP[skillId] : undefined;
            const cd = skillId ? (hud.exCooldowns[skillId] ?? 0) : 0;
            const keyLabel = slotIdx === 0 ? 'Z' : 'X';
            const ready = Boolean(sk) && cd <= 0.05;
            return (
              <button
                key={keyLabel}
                type="button"
                onClick={() => handleTriggerExSlot(slotIdx)}
                className={`flex min-h-[44px] min-w-[96px] flex-col items-start justify-center rounded border px-2.5 py-1 text-left transition-colors cursor-pointer ${
                  ready
                    ? 'border-sky-400 bg-sky-500/20 text-white hover:bg-sky-500/30'
                    : sk
                      ? 'border-slate-700 bg-slate-900 text-slate-400'
                      : 'border-slate-800 bg-slate-950 text-slate-500 hover:border-slate-700'
                }`}
                title={sk ? `${sk.name} — ${sk.activeDesc}` : 'Master & equip EX/OP skill in Hangar'}
              >
                <div className="flex w-full items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider tabular-nums">
                  <span className={ready ? 'text-sky-300' : 'text-slate-500'}>[{keyLabel}]</span>
                  <span>{sk ? (cd > 0.05 ? `${Math.ceil(cd)}s` : 'READY') : 'EMPTY'}</span>
                </div>
                <span className="max-w-[116px] truncate text-[10px] font-medium">
                  {sk ? sk.name : 'EX Slot'}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleTriggerWarshipLink}
            className={`flex min-h-[44px] min-w-[106px] flex-col items-start justify-center rounded border px-2.5 py-1 text-left transition-colors cursor-pointer ${
              hud.warshipLinkReady
                ? 'border-cyan-300 bg-cyan-500/20 text-white hover:bg-cyan-500/30'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
            title="Warship Link Attack [C] — Orbital mega-particle strike scaled by Bridge Crew & Warship Uplink chip"
          >
            <div className="flex w-full items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider tabular-nums">
              <span className={hud.warshipLinkReady ? 'text-cyan-200' : 'text-slate-500'}>[C]</span>
              <span>
                {!hud.hasCarrierLink
                  ? 'NO LINK'
                  : hud.warshipLinkCooldown > 0.05
                    ? `${Math.ceil(hud.warshipLinkCooldown)}s`
                    : 'READY'}
              </span>
            </div>
            <span className="text-[10px] font-medium">Warship Link</span>
          </button>
          {hud.overdriveTimer > 0.05 && (
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-rose-300 tabular-nums">
              OD {hud.overdriveTimer.toFixed(1)}s
            </div>
          )}
        </div>
      )}

      {/* Responsive Mobile Touch Action Bar (>= 44px targets, visible on narrow screens only) */}
      {!hud.winner && !briefingOpen && (
        <div className="fixed bottom-28 right-3 z-30 flex flex-col gap-1.5 sm:hidden">
          <button
            type="button"
            onClick={togglePossess}
            className="min-h-[44px] min-w-[60px] rounded-lg border border-sky-400/80 bg-slate-950/95 px-2.5 text-[11px] font-bold text-sky-200"
          >
            {inCockpit ? 'RTS' : 'Dive'}
          </button>
          {inCockpit && (
            <>
              <button
                type="button"
                onPointerDown={() => { rtRef.current.lmbHeld = true; }}
                onPointerUp={() => { rtRef.current.lmbHeld = false; }}
                onPointerCancel={() => { rtRef.current.lmbHeld = false; }}
                className="min-h-[44px] min-w-[60px] rounded-lg border border-amber-400/80 bg-slate-950/95 px-2.5 text-[11px] font-bold text-amber-200"
              >
                Fire
              </button>
              <button
                type="button"
                onPointerDown={() => { rtRef.current.keys.add('KeyF'); }}
                onPointerUp={() => { rtRef.current.keys.delete('KeyF'); }}
                onPointerCancel={() => { rtRef.current.keys.delete('KeyF'); }}
                className="min-h-[44px] min-w-[60px] rounded-lg border border-slate-600 bg-slate-950/95 px-2.5 text-[11px] font-bold text-slate-100"
              >
                Melee
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !radialOpenRef.current;
                  radialOpenRef.current = next;
                  setRadialOpen(next);
                  setRadialHover(null);
                }}
                className="min-h-[44px] min-w-[60px] rounded-lg border border-slate-600 bg-slate-950/95 px-2.5 text-[11px] font-bold text-sky-300"
              >
                Orders
              </button>
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true }));
                }}
                className="min-h-[44px] min-w-[60px] rounded-lg border border-amber-500/60 bg-slate-950/95 px-2.5 text-[11px] font-bold text-amber-200"
              >
                Eject
              </button>
            </>
          )}
        </div>
      )}

      {/* M3c Tactical Briefing Bar */}
      {briefingOpen && !hud.winner && (
        <GundamBriefingBar
          selectedScenarioId={scenarioId}
          difficulty={difficulty}
          saveData={saveData}
          onSelectScenario={(nextId) => {
            setRewardSummary(null);
            setRivalCutIn(null);
            onChangeScenarioId(nextId);
          }}
          onChangeDifficulty={(d) => setDifficulty(d)}
          onLaunch={() => {
            setRewardSummary(null);
            setNewlyMasteredEx([]);
            setRivalCutIn(null);
            setBriefingOpen(false);
            setMatchNonce((n) => n + 1);
          }}
        />
      )}

      {/* Victory / Defeat Rank Summary Overlay (w/ Persistent GET Gauge & Loot Drop) */}
      {hud.winner && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-6">
          <div className="w-88 rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
            <h2
              className={`text-lg font-black uppercase tracking-widest ${
                hud.winner === PLAYER_CAMP ? 'text-sky-300' : 'text-amber-300'
              }`}
            >
              {hud.winner === PLAYER_CAMP ? 'Sector Secured' : 'Base Lost'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{activeScenario.title}</p>
            <p className="mt-0.5 text-[10px] font-medium tracking-wide text-sky-300/90 tabular-nums">
              {activeLoadoutInfo.name} · PWR {activeLoadoutInfo.powerScore}
            </p>
            <div className="my-3 text-5xl font-black text-white tabular-nums">{hud.rank ?? 'C'}</div>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-[11px] tabular-nums">
              <div>
                <div className="text-slate-400">Kills</div>
                <div className="font-bold text-white">{hud.kills}</div>
              </div>
              <div>
                <div className="text-slate-400">Losses</div>
                <div className="font-bold text-white">{hud.losses}</div>
              </div>
              <div>
                <div className="text-slate-400">Salvage</div>
                <div className="font-bold text-amber-300">{hud.salvageEarned}</div>
              </div>
            </div>
            {rewardSummary?.featuredUnitId && (
              <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-left text-[11px] tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    GET: {GUNDAM_UNITS[rewardSummary.featuredUnitId]?.modelCode ?? rewardSummary.featuredUnitId}
                  </span>
                  <span
                    className={
                      rewardSummary.unlockedUnitNow || rewardSummary.getNext >= 100
                        ? 'font-bold text-yellow-300'
                        : 'text-sky-300'
                    }
                  >
                    {rewardSummary.unlockedUnitNow
                      ? 'UNLOCKED!'
                      : `${rewardSummary.getNext}%`}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full ${
                      rewardSummary.getNext >= 100 ? 'bg-yellow-300' : 'bg-sky-400'
                    }`}
                    style={{ width: `${Math.min(100, rewardSummary.getNext)}%` }}
                  />
                </div>
                {rewardSummary.lootPart && (
                  <div className="mt-1.5 text-[10px] text-emerald-300">
                    Salvaged Part: {rewardSummary.lootPart.rarity.toUpperCase()} {rewardSummary.lootPart.slot.replace('_', ' ')} (Lv.{rewardSummary.lootPart.level})
                  </div>
                )}
                {newlyMasteredEx.length > 0 && (
                  <div className="mt-1 text-[10px] text-amber-300">
                    EX Mastered: {newlyMasteredEx.map((id) => EX_SKILL_MAP[id]?.name ?? id).join(', ')}
                  </div>
                )}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {hud.winner === PLAYER_CAMP && (() => {
                const idx = GUNDAM_SCENARIOS.findIndex((s) => s.id === activeScenario.id);
                const nextSc = idx >= 0 ? GUNDAM_SCENARIOS[(idx + 1) % GUNDAM_SCENARIOS.length] : null;
                if (!nextSc || nextSc.id === activeScenario.id) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setRewardSummary(null);
                      setNewlyMasteredEx([]);
                      setRivalCutIn(null);
                      setHud((prev) => ({ ...prev, winner: null, rank: null }));
                      setBriefingOpen(false);
                      onChangeScenarioId(nextSc.id);
                      setMatchNonce((n) => n + 1);
                    }}
                    className="w-full min-h-[40px] rounded-lg border border-sky-400 bg-sky-500/20 text-xs font-bold text-white hover:bg-sky-500/30 cursor-pointer"
                  >
                    Next Theater: {nextSc.title}
                  </button>
                );
              })()}
              {onOpenHangar && (
                <button
                  type="button"
                  onClick={onOpenHangar}
                  className="w-full min-h-[40px] rounded-lg border border-emerald-400/70 bg-emerald-950/50 text-xs font-bold text-emerald-100 hover:bg-emerald-900/50 cursor-pointer"
                >
                  Open Hangar
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRewardSummary(null);
                  setNewlyMasteredEx([]);
                  setRivalCutIn(null);
                  setHud((prev) => ({ ...prev, winner: null, rank: null }));
                  setMatchNonce((n) => n + 1);
                }}
                className="flex-1 min-h-[40px] rounded-lg border border-slate-600 bg-slate-800 text-xs font-bold text-slate-100 hover:border-sky-400 cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  setRewardSummary(null);
                  setNewlyMasteredEx([]);
                  setRivalCutIn(null);
                  setHud((prev) => ({ ...prev, winner: null, rank: null }));
                  setBriefingOpen(true);
                  setMatchNonce((n) => n + 1);
                }}
                className="flex-1 min-h-[40px] rounded-lg border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                Briefing
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="flex-1 min-h-[40px] rounded-lg border border-slate-700 bg-slate-950 text-xs font-bold text-slate-300 hover:border-slate-500 cursor-pointer"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
