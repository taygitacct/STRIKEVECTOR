/**
 * Project G-COMMAND (Mobile Suit Command) — M1.6 3D-HD Combat & Camera Sandbox Shell
 * (`src/components/GundamCommandShell.tsx`)
 *
 * Lazy-loaded standalone WebGL2 shell bringing together:
 * - M1 Two-Layer PBR Arenas (Side 7, Battle of Loum, Operation Odessa) + RoomEnvironment PMREM
 * - All 12 articulated UC 1979 rigs (EFF & Zeon MS, Core Fighter, Ball, Pilots, White Base, Musai)
 * - M1.5 Dual-Camera Zero-Clip Pipeline (RTS Orbit, FPS Cockpit/Bridge, GTA/GB4 Right-Shoulder Chase)
 * - M1.6 Zero-GC Pooled InstancedMesh Combat VFX + Shared AudioEngine Hooks
 *
 * All per-frame simulation & WebGL state stays strictly inside refs (zero React frame churn).
 * Uses matte dark panels over the active WebGL canvas (no backdrop-filter blur, no pulsing dots).
 */

import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AudioEngine } from '../game/audio';
import { GUNDAM_SCENARIOS, GUNDAM_UNITS } from '../gundam/gundamCatalog';
import type {
  GundamCameraMode,
  GundamScenarioDef,
  GundamUnitDef,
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
import {
  createRigPoseState,
  updateGundamRigPose,
  type RigPoseState,
} from '../render3d/gundam/gundamKinematics';
import { detectSoftwareWebGL } from '../render3d/gundam/gundamMaterials';
import type { GundamArticulatedRig } from '../render3d/gundam/gundamRigBuilderShared';
import { buildGundamUnitRig } from '../render3d/gundam/gundamRigFactory';
import {
  createGundamVfxPool,
  type GundamBoltStyle,
  type GundamRibbonStyle,
  type GundamVfxPoolHandle,
} from '../render3d/gundam/gundamVfx';
import { GundamHangarView } from './GundamHangarView';
import { GundamSkirmishView } from './GundamSkirmishView';
import { ModeShellHeader } from './ModeShellHeader';
import type { AudioVolumesPatch } from './VolumeControlButton';

export interface GundamCommandShellProps {
  demoMode?: boolean;
  audio: AudioEngine | null;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing: boolean;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onExitToMenu: () => void;
}

const ALL_UNITS: readonly GundamUnitDef[] = Object.values(GUNDAM_UNITS);
const EFF_UNITS = ALL_UNITS.filter((u) => u.camp === 'camp_a');
const ZEON_UNITS = ALL_UNITS.filter((u) => u.camp === 'camp_b');

const DEFAULT_UNIT_ID = 'eff_rx78_2';
const DEFAULT_SCENARIO_ID = 'uc_side_7';

function resolveWeaponVfxStyle(unit: GundamUnitDef): {
  bolt: GundamBoltStyle;
  ribbon: GundamRibbonStyle;
  speedMps: number;
  cooldownSec: number;
} {
  if (unit.unitClass === 'carrier') {
    return { bolt: 'mega_cyan', ribbon: 'beam_saber_cyan', speedMps: 260, cooldownSec: 0.72 };
  }
  if (unit.id === 'zeon_char_zaku') {
    return { bolt: 'bazooka_amber', ribbon: 'heat_hawk_orange', speedMps: 155, cooldownSec: 0.42 };
  }
  if (unit.camp === 'camp_b') {
    return { bolt: 'ballistic_gold', ribbon: 'heat_hawk_orange', speedMps: 210, cooldownSec: 0.14 };
  }
  if (unit.id === 'eff_ball') {
    return { bolt: 'ballistic_gold', ribbon: 'beam_saber_cyan', speedMps: 195, cooldownSec: 0.28 };
  }
  return { bolt: 'beam_pink', ribbon: 'beam_saber_pink', speedMps: 245, cooldownSec: 0.26 };
}

function pickSparringTargetUnit(hero: GundamUnitDef): GundamUnitDef {
  if (hero.camp === 'camp_a') {
    return GUNDAM_UNITS.zeon_zaku_ii ?? ALL_UNITS[0]!;
  }
  return GUNDAM_UNITS.eff_rx78_2 ?? ALL_UNITS[0]!;
}

interface TelemetryHudSnapshot {
  mode: GundamCameraMode;
  speedMps: number;
  headingDeg: number;
  altitudeM: number;
  staggered: boolean;
  blocking: boolean;
  boosting: boolean;
  locked: boolean;
}

export function GundamCommandShell({
  demoMode = false,
  audio,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing,
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  onExitToMenu,
}: GundamCommandShellProps) {
  const [viewMode, setViewMode] = useState<'skirmish' | 'hangar' | 'sandbox'>('skirmish');
  const [unitId, setUnitId] = useState<string>(DEFAULT_UNIT_ID);
  const [scenarioId, setScenarioId] = useState<string>(DEFAULT_SCENARIO_ID);
  const [cameraMode, setCameraMode] = useState<GundamCameraMode>('rts');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [paused, setPaused] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const togglePaused = useCallback(() => setPaused((p) => !p), []);
  const [hud, setHud] = useState<TelemetryHudSnapshot>({
    mode: 'rts',
    speedMps: 0,
    headingDeg: 0,
    altitudeM: 0,
    staggered: false,
    blocking: false,
    boosting: false,
    locked: false,
  });

  const activeUnit = useMemo(
    () => GUNDAM_UNITS[unitId] ?? GUNDAM_UNITS[DEFAULT_UNIT_ID]!,
    [unitId],
  );
  const activeScenario = useMemo<GundamScenarioDef>(
    () => GUNDAM_SCENARIOS.find((s) => s.id === scenarioId) ?? GUNDAM_SCENARIOS[0]!,
    [scenarioId],
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const reducedFlashingRef = useRef(reducedFlashing);
  const pausedRef = useRef(paused);
  const unitDefRef = useRef<GundamUnitDef>(activeUnit);
  const scenarioDefRef = useRef<GundamScenarioDef>(activeScenario);
  const audioHooksRef = useRef(createGundamAudioHooks(audio));

  useEffect(() => {
    reducedFlashingRef.current = reducedFlashing;
  }, [reducedFlashing]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    audioHooksRef.current = createGundamAudioHooks(audio);
  }, [audio]);

  // Mutable 3D engine & simulation state kept strictly outside React render loop
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer | null;
    worldScene: THREE.Scene | null;
    arena: GundamArenaHandle | null;
    cameraRig: GundamDualCameraRig | null;
    input: GundamCameraInputController | null;
    vfx: GundamVfxPoolHandle | null;
    heroRig: GundamArticulatedRig | null;
    heroPose: RigPoseState | null;
    targetRig: GundamArticulatedRig | null;
    targetPose: RigPoseState | null;
    isSoftwareGl: boolean;
    heroX: number;
    heroY: number;
    heroZ: number;
    heroYaw: number;
    heroVx: number;
    heroVy: number;
    heroVz: number;
    targetX: number;
    targetY: number;
    targetZ: number;
    targetYaw: number;
    fireCooldown: number;
    recoilPulse: number;
    meleeActive: boolean;
    meleeTimer: number;
    meleeDuration: number;
    meleeCombo: 0 | 1 | 2;
    staggerTimer: number;
    landingLag: number;
    boostBtnTimer: number;
    shieldBtnTimer: number;
    lastPreferredCombatMode: 'fps_cockpit' | 'third_person';
    keys: Set<string>;
    rmbHeld: boolean;
    lmbHeld: boolean;
  }>({
    renderer: null,
    worldScene: null,
    arena: null,
    cameraRig: null,
    input: null,
    vfx: null,
    heroRig: null,
    heroPose: null,
    targetRig: null,
    targetPose: null,
    isSoftwareGl: false,
    heroX: 0,
    heroY: 0,
    heroZ: 28,
    heroYaw: 0,
    heroVx: 0,
    heroVy: 0,
    heroVz: 0,
    targetX: 0,
    targetY: 0,
    targetZ: -95,
    targetYaw: Math.PI,
    fireCooldown: 0,
    recoilPulse: 0,
    meleeActive: false,
    meleeTimer: 0,
    meleeDuration: 0.42,
    meleeCombo: 0,
    staggerTimer: 0,
    landingLag: 0,
    boostBtnTimer: 0,
    shieldBtnTimer: 0,
    lastPreferredCombatMode: 'fps_cockpit',
    keys: new Set<string>(),
    rmbHeld: false,
    lmbHeld: false,
  });

  // Zero-GC scratch vectors reused across callbacks & animation frames
  const tmpMuzzlePos = useRef(new THREE.Vector3());
  const tmpEyePos = useRef(new THREE.Vector3());
  const tmpAimDir = useRef(new THREE.Vector3());
  const tmpToTarget = useRef(new THREE.Vector3());

  const switchCameraMode = useCallback((nextMode: GundamCameraMode) => {
    const e = engineRef.current;
    const camRig = e.cameraRig;
    if (!camRig) return;
    const unit = unitDefRef.current;
    if (nextMode === 'fps_cockpit' || nextMode === 'third_person') {
      e.lastPreferredCombatMode = nextMode;
    }
    const enteringCockpit = nextMode === 'fps_cockpit' || nextMode === 'bridge';
    if (nextMode !== camRig.state.mode) {
      audioHooksRef.current.onCameraDive(enteringCockpit);
    }
    if (nextMode === 'rts') {
      e.input?.exitLock();
    }
    requestCameraModeTransition(camRig.state, nextMode, {
      unitId: unit.id,
      unitYawRad: e.heroYaw,
      unitPosX: e.heroX,
      unitPosZ: e.heroZ,
      reducedFlashing: reducedFlashingRef.current,
    });
    setCameraMode(nextMode);
  }, []);

  const triggerWeaponFire = useCallback(() => {
    const e = engineRef.current;
    if (!e.vfx || !e.heroRig || !e.cameraRig) return;
    if (e.fireCooldown > 0) return;
    const unit = unitDefRef.current;
    const cfg = resolveWeaponVfxStyle(unit);
    e.fireCooldown = cfg.cooldownSec;
    e.recoilPulse = 1.0;

    e.heroRig.root.updateMatrixWorld(true);
    e.heroRig.muzzleAnchor.getWorldPosition(tmpMuzzlePos.current);

    const yaw = e.cameraRig.state.mode === 'rts' ? e.heroYaw : e.cameraRig.state.aimYawRad;
    const pitch = e.cameraRig.state.mode === 'rts' ? 0 : e.cameraRig.state.aimPitchRad;
    const cosP = Math.cos(pitch);
    tmpAimDir.current.set(-Math.sin(yaw) * cosP, Math.sin(pitch), -Math.cos(yaw) * cosP).normalize();

    const origin = tmpMuzzlePos.current;
    const dir = tmpAimDir.current;
    e.vfx.spawnBolt({
      x: origin.x,
      y: origin.y,
      z: origin.z,
      dirX: dir.x,
      dirY: dir.y,
      dirZ: dir.z,
      speedMps: cfg.speedMps,
      lifetimeSec: 1.1,
      style: cfg.bolt,
    });
    e.vfx.spawnMuzzleFlash(
      origin.x + dir.x * 0.8,
      origin.y + dir.y * 0.8,
      origin.z + dir.z * 0.8,
      cfg.bolt,
      unit.unitClass === 'carrier' ? 5.5 : 2.1,
    );
    audioHooksRef.current.onWeaponFire(cfg.bolt);

    // Check forward ray proximity to sparring target dummy for gratifying instant impact burst
    const target = pickSparringTargetUnit(unit);
    tmpToTarget.current.set(
      e.targetX - origin.x,
      e.targetY + target.heightM * 0.55 - origin.y,
      e.targetZ - origin.z,
    );
    const proj = tmpToTarget.current.dot(dir);
    if (proj > 4 && proj < 260) {
      const perpSq = tmpToTarget.current.lengthSq() - proj * proj;
      const hitRad = target.radiusM * 1.6;
      if (perpSq <= hitRad * hitRad) {
        const hitX = origin.x + dir.x * proj;
        const hitY = origin.y + dir.y * proj;
        const hitZ = origin.z + dir.z * proj;
        e.vfx.spawnExplosion({
          x: hitX,
          y: hitY,
          z: hitZ,
          radiusM: cfg.bolt === 'mega_cyan' ? 12 : cfg.bolt === 'bazooka_amber' ? 9 : 6.2,
          colorHex: cfg.bolt === 'mega_cyan' ? '#52e4ff' : cfg.bolt === 'beam_pink' ? '#ff79c6' : '#ff9f1c',
          sparkCount: 10,
        });
        audioHooksRef.current.onExplosion(cfg.bolt === 'mega_cyan' || cfg.bolt === 'bazooka_amber');
      }
    }
  }, []);

  const triggerMeleeCombo = useCallback(() => {
    const e = engineRef.current;
    if (!e.vfx || !e.heroRig) return;
    const unit = unitDefRef.current;
    const cfg = resolveWeaponVfxStyle(unit);
    const step = e.meleeCombo;
    e.meleeActive = true;
    e.meleeTimer = 0;
    e.meleeDuration = step === 2 ? 0.48 : 0.36;
    e.meleeCombo = ((step + 1) % 3) as 0 | 1 | 2;

    const fwdX = -Math.sin(e.heroYaw);
    const fwdZ = -Math.cos(e.heroYaw);
    const reach = Math.max(4.5, unit.radiusM * 1.45);
    e.vfx.spawnMeleeRibbon({
      x: e.heroX + fwdX * reach,
      y: e.heroY + unit.heightM * 0.62,
      z: e.heroZ + fwdZ * reach,
      yawRad: e.heroYaw,
      comboStep: step,
      scaleM: Math.max(5.5, unit.heightM * 0.52),
      style: cfg.ribbon,
    });
    audioHooksRef.current.onMeleeSlash(step);
  }, []);

  const triggerBoostPulse = useCallback(() => {
    const e = engineRef.current;
    e.boostBtnTimer = 0.75;
    audioHooksRef.current.onBoost();
  }, []);

  const triggerShieldTest = useCallback(() => {
    const e = engineRef.current;
    if (!e.vfx) return;
    const unit = unitDefRef.current;
    e.shieldBtnTimer = 0.7;
    const fwdX = -Math.sin(e.heroYaw);
    const fwdZ = -Math.cos(e.heroYaw);
    e.vfx.spawnShieldBlock({
      x: e.heroX + fwdX * (unit.radiusM * 0.95),
      y: e.heroY + unit.heightM * 0.58,
      z: e.heroZ + fwdZ * (unit.radiusM * 0.95),
      normalX: fwdX,
      normalY: 0.15,
      normalZ: fwdZ,
      radiusM: Math.max(3.5, unit.heightM * 0.28),
    });
    audioHooksRef.current.onShieldBlock();
  }, []);

  const triggerBurstVfx = useCallback(() => {
    const e = engineRef.current;
    if (!e.vfx) return;
    const unit = unitDefRef.current;
    const target = pickSparringTargetUnit(unit);
    e.vfx.spawnExplosion({
      x: e.targetX,
      y: e.targetY + target.heightM * 0.52,
      z: e.targetZ,
      radiusM: Math.max(9.5, target.heightM * 0.62),
      colorHex: '#ff7b3b',
      sparkCount: 16,
    });
    audioHooksRef.current.onExplosion(true);
  }, []);

  const triggerStaggerTest = useCallback(() => {
    const e = engineRef.current;
    if (!e.vfx) return;
    const unit = unitDefRef.current;
    e.staggerTimer = 0.85;
    e.vfx.spawnStaggerBurst(e.heroX, e.heroY + unit.heightM * 0.55, e.heroZ, Math.max(5.5, unit.heightM * 0.42));
    audioHooksRef.current.onStagger();
  }, []);

  // Swap arena cleanly when scenario changes
  const rebuildArena = useCallback((scenario: GundamScenarioDef) => {
    const e = engineRef.current;
    if (!e.worldScene || !e.renderer) return;
    if (e.arena) {
      e.worldScene.remove(e.arena.root);
      e.arena.dispose();
      e.arena = null;
    }
    const arena = buildGundamArena(scenario, {
      isSoftwareGl: e.isSoftwareGl,
      reducedFlashing: reducedFlashingRef.current,
      renderer: e.renderer,
      scene: e.worldScene,
    });
    e.worldScene.add(arena.root);
    e.arena = arena;
    if (e.cameraRig) {
      e.cameraRig.state.rts.targetX = 0;
      e.cameraRig.state.rts.targetZ = -18;
      e.cameraRig.state.rts.distanceM = Math.max(95, unitDefRef.current.heightM * 6.2);
    }
  }, []);

  // Swap hero & sparring target rigs cleanly when unit changes
  const rebuildUnits = useCallback((unit: GundamUnitDef) => {
    const e = engineRef.current;
    if (!e.worldScene || !e.cameraRig) return;
    if (e.heroRig) {
      e.worldScene.remove(e.heroRig.root);
      e.heroRig.dispose();
      e.heroRig = null;
    }
    if (e.targetRig) {
      e.worldScene.remove(e.targetRig.root);
      e.targetRig.dispose();
      e.targetRig = null;
    }

    const heroRig = buildGundamUnitRig(unit);
    e.heroX = 0;
    e.heroY = scenarioDefRef.current.theaterId === 'zero_g_space' ? 6 : 0;
    e.heroZ = unit.unitClass === 'carrier' ? 75 : 28;
    e.heroYaw = 0;
    e.heroVx = 0;
    e.heroVy = 0;
    e.heroVz = 0;
    heroRig.root.position.set(e.heroX, e.heroY, e.heroZ);
    heroRig.root.rotation.set(0, e.heroYaw, 0);
    e.worldScene.add(heroRig.root);
    e.heroRig = heroRig;
    e.heroPose = createRigPoseState(heroRig);

    const targetDef = pickSparringTargetUnit(unit);
    const targetRig = buildGundamUnitRig(targetDef);
    e.targetX = 0;
    e.targetY = scenarioDefRef.current.theaterId === 'zero_g_space' ? 8 : 0;
    e.targetZ = unit.unitClass === 'carrier' ? -135 : -82;
    e.targetYaw = Math.PI;
    targetRig.root.position.set(e.targetX, e.targetY, e.targetZ);
    targetRig.root.rotation.set(0, e.targetYaw, 0);
    e.worldScene.add(targetRig.root);
    e.targetRig = targetRig;
    e.targetPose = createRigPoseState(targetRig);

    e.cameraRig.setActiveCockpitTheme(unit.cockpitEra, unit.camp, unit.id, unit.unitClass);
    e.cameraRig.state.rts.distanceM = Math.max(85, Math.min(340, unit.heightM * 5.2));
    if (e.cameraRig.state.mode === 'bridge' && unit.unitClass !== 'carrier') {
      requestCameraModeTransition(e.cameraRig.state, 'fps_cockpit', {
        unitId: unit.id,
        unitYawRad: e.heroYaw,
        reducedFlashing: true,
      });
      setCameraMode('fps_cockpit');
    } else if (e.cameraRig.state.mode === 'fps_cockpit' && unit.unitClass === 'carrier') {
      requestCameraModeTransition(e.cameraRig.state, 'bridge', {
        unitId: unit.id,
        unitYawRad: e.heroYaw,
        reducedFlashing: true,
      });
      setCameraMode('bridge');
    }
  }, []);

  // Sync unit/scenario React picks into live 3D scene
  useEffect(() => {
    unitDefRef.current = activeUnit;
    rebuildUnits(activeUnit);
  }, [activeUnit, rebuildUnits]);

  useEffect(() => {
    scenarioDefRef.current = activeScenario;
    rebuildArena(activeScenario);
  }, [activeScenario, rebuildArena]);

  // One-time WebGL2 mount for Sandbox mode ONLY (never coexists with Skirmish WebGL2 context)
  useEffect(() => {
    if (viewMode !== 'sandbox') return;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const e = engineRef.current;
    const isSoftwareGl = detectSoftwareWebGL();
    e.isSoftwareGl = isSoftwareGl;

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

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('WebGL context lost — reload or return to menu.');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const worldScene = new THREE.Scene();
    const cameraRig = createGundamDualCameraRig({
      aspect: width / height,
      renderer,
      initialTargetX: 0,
      initialTargetZ: -18,
      initialDistanceM: 108,
    });
    const vfx = createGundamVfxPool();
    worldScene.add(vfx.root);

    e.renderer = renderer;
    e.worldScene = worldScene;
    e.cameraRig = cameraRig;
    e.vfx = vfx;

    rebuildArena(scenarioDefRef.current);
    rebuildUnits(unitDefRef.current);
    audioHooksRef.current.setStem('combat');

    const input = attachGundamCameraInput({
      element: renderer.domElement,
      state: cameraRig.state,
      getUnitClass: () => unitDefRef.current.unitClass,
      getScenarioBounds: () => ({
        halfWidthM: scenarioDefRef.current.halfWidthM,
        halfDepthM: scenarioDefRef.current.halfDepthM,
      }),
      onPossessToggle: () => {
        const next = resolvePossessToggleMode(
          cameraRig.state.mode,
          unitDefRef.current.unitClass,
          e.lastPreferredCombatMode,
        );
        switchCameraMode(next);
      },
      onChaseToggle: () => {
        const next = resolveChaseToggleMode(cameraRig.state.mode, unitDefRef.current.unitClass);
        switchCameraMode(next);
      },
    });
    e.input = input;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      renderer.setSize(w, h, false);
      cameraRig.setAspect(w / h);
    });
    resizeObserver.observe(mount);

    const onKeyDown = (ev: KeyboardEvent) => {
      const tgt = ev.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT')) {
        return;
      }
      e.keys.add(ev.code);
      if (ev.repeat) return;
      if (ev.code === 'KeyH') {
        setDockOpen((open) => !open);
      } else if (ev.code === 'KeyF') {
        triggerWeaponFire();
      } else if (ev.code === 'KeyE' || ev.code === 'KeyJ') {
        triggerMeleeCombo();
      } else if (ev.code === 'Space' && cameraRig.state.mode !== 'rts') {
        ev.preventDefault();
        audioHooksRef.current.onBoost();
      } else if (ev.code === 'Escape') {
        if (input.isPointerLocked()) {
          input.exitLock();
        } else {
          setPaused((p) => !p);
        }
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      e.keys.delete(ev.code);
    };
    const onMouseDown = (ev: MouseEvent) => {
      if (ev.button === 2) {
        e.rmbHeld = true;
      } else if (ev.button === 0 && cameraRig.state.mode !== 'rts') {
        e.lmbHeld = true;
        triggerWeaponFire();
      }
    };
    const onMouseUp = (ev: MouseEvent) => {
      if (ev.button === 2) e.rmbHeld = false;
      if (ev.button === 0) e.lmbHeld = false;
    };
    const onContextMenu = (ev: MouseEvent) => ev.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    let rafId = 0;
    let swTimer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;
    let lastMs = performance.now();
    let elapsedSec = 0;
    let hudTimer = 0;

    const unitTargetScratch: CameraUnitTarget = {
      id: unitDefRef.current.id,
      unitClass: unitDefRef.current.unitClass,
      posX: 0,
      posY: 0,
      posZ: 0,
      yawRad: 0,
      heightM: unitDefRef.current.heightM,
      radiusM: unitDefRef.current.radiusM,
      cockpitEyeRatio: unitDefRef.current.cockpitEyeRatio,
      speedMps: 0,
      maxSpeedMps: unitDefRef.current.moveSpeedMps,
      isBoosting: false,
      isAirborne: false,
      isAimingDownSights: false,
    };

    const tick = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) * 0.001));
      lastMs = now;

      if (!pausedRef.current) {
        elapsedSec += dt;
        const unit = unitDefRef.current;
        const scenario = scenarioDefRef.current;
        const isSpace = scenario.theaterId === 'zero_g_space';

        // Optional gamepad right-stick steering
        const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
        const pad = pads?.[0];
        if (pad && pad.axes.length >= 4) {
          input.applyGamepadRightStick(pad.axes[2] ?? 0, pad.axes[3] ?? 0, dt);
        }

        const forwardInput =
          (e.keys.has('KeyW') || e.keys.has('ArrowUp') ? 1 : 0) -
          (e.keys.has('KeyS') || e.keys.has('ArrowDown') ? 1 : 0);
        const strafeInput =
          (e.keys.has('KeyD') || e.keys.has('ArrowRight') ? 1 : 0) -
          (e.keys.has('KeyA') || e.keys.has('ArrowLeft') ? 1 : 0);
        const boosting = e.keys.has('Space') || e.boostBtnTimer > 0;
        const blocking = e.rmbHeld || e.shieldBtnTimer > 0;
        const isAds = e.rmbHeld && cameraRig.state.mode === 'third_person';

        if (e.boostBtnTimer > 0) e.boostBtnTimer = Math.max(0, e.boostBtnTimer - dt);
        if (e.shieldBtnTimer > 0) e.shieldBtnTimer = Math.max(0, e.shieldBtnTimer - dt);
        if (e.fireCooldown > 0) e.fireCooldown = Math.max(0, e.fireCooldown - dt);
        if (e.recoilPulse > 0) e.recoilPulse = Math.max(0, e.recoilPulse - dt * 5.5);
        if (e.staggerTimer > 0) e.staggerTimer = Math.max(0, e.staggerTimer - dt);
        if (e.landingLag > 0) e.landingLag = Math.max(0, e.landingLag - dt * 2.8);

        if (e.lmbHeld && cameraRig.state.mode !== 'rts' && e.fireCooldown <= 0) {
          triggerWeaponFire();
        }

        if (cameraRig.state.mode === 'rts') {
          if (forwardInput !== 0 || strafeInput !== 0) {
            const panSpeed = Math.max(70, cameraRig.state.rts.distanceM * 0.95);
            const moveLen = Math.hypot(forwardInput, strafeInput);
            applyRtsPanZoom(
              cameraRig.state,
              (strafeInput / moveLen) * panSpeed * dt,
              (forwardInput / moveLen) * panSpeed * dt,
              0,
              {
                halfWidthM: scenario.halfWidthM,
                halfDepthM: scenario.halfDepthM,
              },
            );
          }
          e.heroVx *= Math.exp(-8 * dt);
          e.heroVz *= Math.exp(-8 * dt);
        } else {
          // Direct pilot / Mobile Suit steering aligned to camera aim yaw
          e.heroYaw = cameraRig.state.aimYawRad;
          const maxSpd = unit.moveSpeedMps * (boosting ? 1.85 : 1.0);
          const sinY = Math.sin(e.heroYaw);
          const cosY = Math.cos(e.heroYaw);
          const moveLen = Math.hypot(forwardInput, strafeInput);
          const targetVx =
            moveLen > 0
              ? ((-sinY * forwardInput + cosY * strafeInput) / moveLen) * maxSpd
              : 0;
          const targetVz =
            moveLen > 0
              ? ((-cosY * forwardInput - sinY * strafeInput) / moveLen) * maxSpd
              : 0;
          const accel = boosting ? 7.5 : 5.2;
          e.heroVx += (targetVx - e.heroVx) * (1 - Math.exp(-accel * dt));
          e.heroVz += (targetVz - e.heroVz) * (1 - Math.exp(-accel * dt));
        }

        e.heroX = Math.max(-scenario.halfWidthM + 14, Math.min(scenario.halfWidthM - 14, e.heroX + e.heroVx * dt));
        e.heroZ = Math.max(-scenario.halfDepthM + 14, Math.min(scenario.halfDepthM - 14, e.heroZ + e.heroVz * dt));
        if (isSpace) {
          e.heroY = 6 + Math.sin(elapsedSec * 0.7) * 1.1;
        } else if (unit.unitClass === 'fighter') {
          e.heroY = Math.max(8, 12 + Math.sin(elapsedSec * 1.3) * 1.4);
        } else {
          e.heroY = boosting && unit.unitClass !== 'carrier' ? Math.min(18, e.heroY + dt * 16) : Math.max(0, e.heroY - dt * 22);
        }

        if (e.meleeActive) {
          e.meleeTimer += dt;
          if (e.meleeTimer >= e.meleeDuration) {
            e.meleeActive = false;
            e.meleeTimer = 0;
          }
        }

        const speedMps = Math.hypot(e.heroVx, e.heroVz);

        // Update hero & sparring target rigs
        if (e.heroRig && e.heroPose) {
          e.heroRig.root.position.set(e.heroX, e.heroY, e.heroZ);
          e.heroRig.root.rotation.set(0, e.heroYaw, 0);
          updateGundamRigPose(
            e.heroRig,
            e.heroPose,
            {
              speedMps,
              maxSpeedMps: unit.moveSpeedMps,
              isBoosting: boosting,
              isAirborne: e.heroY > 0.6 || isSpace,
              isBlocking: blocking,
              isStaggered: e.staggerTimer > 0,
              landingLag01: e.landingLag,
              aimPitchRad: cameraRig.state.aimPitchRad,
              recoilPulse01: e.recoilPulse,
              meleeSwing: e.meleeActive
                ? { comboStep: ((e.meleeCombo + 2) % 3) as 0 | 1 | 2, progress01: e.meleeTimer / e.meleeDuration }
                : null,
              reducedFlashing: reducedFlashingRef.current,
            },
            dt,
            unit.unitClass,
          );
          e.heroRig.root.updateMatrixWorld(true);
          e.heroRig.cockpitEyeAnchor.getWorldPosition(tmpEyePos.current);
        }

        if (e.targetRig && e.targetPose) {
          const targetDef = pickSparringTargetUnit(unit);
          e.targetRig.root.position.set(e.targetX, e.targetY, e.targetZ);
          e.targetRig.root.rotation.set(0, e.targetYaw + Math.sin(elapsedSec * 0.45) * 0.25, 0);
          updateGundamRigPose(
            e.targetRig,
            e.targetPose,
            {
              speedMps: 0,
              maxSpeedMps: targetDef.moveSpeedMps,
              isBoosting: false,
              isAirborne: isSpace,
              isBlocking: false,
              isStaggered: false,
              landingLag01: 0,
              reducedFlashing: reducedFlashingRef.current,
            },
            dt,
            targetDef.unitClass,
          );
        }

        // Update arena landmarks & combat VFX pool
        e.arena?.update(dt, elapsedSec, 0.25 + 0.15 * Math.sin(elapsedSec * 0.2), reducedFlashingRef.current);
        vfx.update(dt, reducedFlashingRef.current);

        // Update unified dual-camera rig using live hero cockpitEyeAnchor
        Object.assign(unitTargetScratch, {
          id: unit.id,
          unitClass: unit.unitClass,
          posX: e.heroX,
          posY: e.heroY,
          posZ: e.heroZ,
          yawRad: e.heroYaw,
          heightM: unit.heightM,
          radiusM: unit.radiusM,
          cockpitEyeRatio: unit.cockpitEyeRatio,
          eyeWorldX: tmpEyePos.current.x,
          eyeWorldY: tmpEyePos.current.y,
          eyeWorldZ: tmpEyePos.current.z,
          speedMps,
          maxSpeedMps: unit.moveSpeedMps,
          isBoosting: boosting,
          isAirborne: e.heroY > 0.6 || isSpace,
          isAimingDownSights: isAds,
          isStaggered: e.staggerTimer > 0,
          recoilPulse01: e.recoilPulse,
          landingLag01: e.landingLag,
        });

        cameraRig.update(unitTargetScratch, {
          dt,
          elapsedSec,
          theaterId: scenario.theaterId,
          obstacles: scenario.obstacles,
          reducedFlashing: reducedFlashingRef.current,
        });

        hudTimer += dt;
        if (hudTimer >= 0.1) {
          hudTimer = 0;
          const rawDeg = ((-e.heroYaw * 180) / Math.PI) % 360;
          setHud({
            mode: cameraRig.state.mode,
            speedMps: Math.round(speedMps),
            headingDeg: Math.round(rawDeg < 0 ? rawDeg + 360 : rawDeg),
            altitudeM: Math.round(e.heroY),
            staggered: e.staggerTimer > 0,
            blocking,
            boosting,
            locked: input.isPointerLocked(),
          });
        }
      }

      // Dual-pass zero-clip render (world pass hides hero hull in FPS, restores, clearDepth, cockpit pass)
      cameraRig.renderDualPass(renderer, worldScene, e.heroRig?.root ?? null);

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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      input.dispose();
      vfx.dispose();
      if (e.heroRig) {
        worldScene.remove(e.heroRig.root);
        e.heroRig.dispose();
        e.heroRig = null;
      }
      if (e.targetRig) {
        worldScene.remove(e.targetRig.root);
        e.targetRig.dispose();
        e.targetRig = null;
      }
      if (e.arena) {
        worldScene.remove(e.arena.root);
        e.arena.dispose();
        e.arena = null;
      }
      cameraRig.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      e.renderer = null;
      e.worldScene = null;
      e.cameraRig = null;
      e.input = null;
      e.vfx = null;
      audioHooksRef.current.teardown();
    };
    // Remount cleanly when toggling between Skirmish and Sandbox so only one WebGL2 context exists
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const isCarrier = activeUnit.unitClass === 'carrier';
  const showReticle = cameraMode === 'fps_cockpit' || cameraMode === 'bridge' || cameraMode === 'third_person';
  const cockpitLabel =
    cameraMode === 'bridge'
      ? 'Bridge View'
      : cameraMode === 'fps_cockpit'
        ? 'Cockpit FPS'
        : cameraMode === 'third_person'
          ? '3rd-Person'
          : 'RTS Orbit';

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* Live M2 Skirmish OR M4 Hangar OR M1.6 Sandbox (strictly one WebGL2 context mounted at a time) */}
      {viewMode === 'skirmish' ? (
        <GundamSkirmishView
          scenarioId={scenarioId}
          onChangeScenarioId={setScenarioId}
          audio={audio}
          reducedFlashing={reducedFlashing}
          externalPaused={paused}
          onToggleExternalPaused={togglePaused}
          onOpenHangar={() => {
            setPaused(false);
            setViewMode('hangar');
          }}
          onExitToMenu={onExitToMenu}
        />
      ) : viewMode === 'hangar' ? (
        <GundamHangarView
          reducedFlashing={reducedFlashing}
          onExitToMenu={onExitToMenu}
          onLaunchSortie={() => {
            setPaused(false);
            setViewMode('skirmish');
          }}
        />
      ) : (
        <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />
      )}

      {viewMode === 'sandbox' && webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="max-w-md rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-center">
            <h2 className="text-base font-bold text-amber-300">Renderer Unavailable</h2>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            <button
              type="button"
              onClick={onExitToMenu}
              className="mt-4 rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:border-cyan-400 cursor-pointer"
            >
              Return to Menu
            </button>
          </div>
        </div>
      )}

      {/* Switch-Glass Shared Header */}
      <ModeShellHeader
        modeTitle="Mobile Suit Command"
        phaseLabel={
          viewMode === 'skirmish'
            ? `${activeScenario.title} · Skirmish`
            : viewMode === 'hangar'
              ? 'Drydock · Hangar'
              : `${activeScenario.title} · ${cockpitLabel}`
        }
        demoMode={demoMode}
        paused={paused}
        canPause={viewMode !== 'hangar'}
        onExit={onExitToMenu}
        onTogglePause={togglePaused}
        speedSupport="locked"
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="gundam_command"
        accentHex="#38bdf8"
        extraRightSlot={
          <div className="flex items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  setPaused(false);
                  setViewMode('skirmish');
                }}
                className={`h-7 rounded-md px-2 cursor-pointer transition-colors ${
                  viewMode === 'skirmish'
                    ? 'bg-sky-500/25 text-sky-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Skirmish
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  setPaused(false);
                  setViewMode('hangar');
                }}
                className={`h-7 rounded-md px-2 cursor-pointer transition-colors ${
                  viewMode === 'hangar'
                    ? 'bg-sky-500/25 text-sky-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Hangar
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  setPaused(false);
                  setViewMode('sandbox');
                }}
                className={`h-7 rounded-md px-2 cursor-pointer transition-colors ${
                  viewMode === 'sandbox'
                    ? 'bg-sky-500/25 text-sky-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sandbox
              </button>
            </div>
            {onToggleReducedFlashing ? (
              <button
                type="button"
                tabIndex={-1}
                aria-pressed={reducedFlashing}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  onToggleReducedFlashing();
                }}
                className={`hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  reducedFlashing
                    ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/70'
                }`}
                title="Toggle calm reduced-flashing VFX and instant camera snaps"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{reducedFlashing ? 'Calm VFX' : 'Full VFX'}</span>
              </button>
            ) : null}
          </div>
        }
      />

      {/* Minimal Diegetic Reticle & Tabular Telemetry (Sandbox only) */}
      {viewMode === 'sandbox' && showReticle && !webglError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative flex flex-col items-center">
            <Crosshair
              className={`h-8 w-8 ${
                activeUnit.camp === 'camp_b' ? 'text-amber-300/75' : 'text-cyan-300/75'
              }`}
              strokeWidth={1.5}
            />
            <div className="mt-16 flex items-center gap-4 rounded border border-slate-700/70 bg-slate-950/80 px-3 py-1 text-[11px] font-semibold tracking-wider text-slate-200 tabular-nums">
              <span>HDG {String(hud.headingDeg).padStart(3, '0')}°</span>
              <span>SPD {hud.speedMps} m/s</span>
              <span>ALT {hud.altitudeM} m</span>
              {hud.boosting && <span className="text-sky-300">BOOST</span>}
              {hud.blocking && <span className="text-emerald-300">GUARD</span>}
              {hud.staggered && <span className="text-amber-300">STAGGER</span>}
            </div>
          </div>
        </div>
      )}

      {/* Sleek Single Collapsible Bottom Sandbox Dock (Sandbox only, matte opaque) */}
      {viewMode === 'sandbox' && (
      <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5 max-w-[96vw]">
        <button
          type="button"
          tabIndex={-1}
          onClick={(ev) => {
            ev.currentTarget.blur();
            setDockOpen((o) => !o);
          }}
          className="inline-flex h-7 items-center gap-1.5 rounded-t-lg border border-slate-700 bg-slate-950/95 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:border-sky-400/70 hover:text-white cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          <span>{dockOpen ? 'Hide Controls (H)' : 'Sandbox Dock (H)'}</span>
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 shadow-2xl">
            {/* Theater Selector */}
            <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Theater</span>
              <select
                value={scenarioId}
                onChange={(ev) => setScenarioId(ev.target.value)}
                className="h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                {GUNDAM_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </label>

            {/* Unit Picker (All 12 UC 1979 Units) */}
            <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Unit</span>
              <select
                value={unitId}
                onChange={(ev) => setUnitId(ev.target.value)}
                className="h-8 max-w-[180px] rounded-md border border-slate-700 bg-slate-900 px-2 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <optgroup label="Earth Federation (EFF)">
                  {EFF_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.modelCode} {u.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Principality of Zeon">
                  {ZEON_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.modelCode} {u.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>

            <div className="hidden h-6 w-px bg-slate-700/80 sm:block" />

            {/* Camera Pills */}
            <div className="flex items-center gap-1">
              {(
                isCarrier
                  ? (['rts', 'bridge', 'third_person'] as const)
                  : (['rts', 'fps_cockpit', 'third_person'] as const)
              ).map((m) => {
                const label =
                  m === 'rts'
                    ? 'RTS'
                    : m === 'bridge'
                      ? 'Bridge'
                      : m === 'fps_cockpit'
                        ? 'Cockpit'
                        : '3rd-Person';
                const active = cameraMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    tabIndex={-1}
                    onClick={(ev) => {
                      ev.currentTarget.blur();
                      switchCameraMode(m);
                    }}
                    className={`h-8 rounded-md border px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="hidden h-6 w-px bg-slate-700/80 sm:block" />

            {/* Live VFX & Combat Action Triggers */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  triggerWeaponFire();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-pink-500/50 bg-pink-950/60 px-2.5 text-[11px] font-bold text-pink-100 hover:border-pink-400 cursor-pointer"
                title="Fire primary weapon (Left Click / F)"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Fire</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  triggerMeleeCombo();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-amber-500/50 bg-amber-950/60 px-2.5 text-[11px] font-bold text-amber-100 hover:border-amber-400 cursor-pointer"
                title="Cycle 3-hit melee combo ribbon (E / J)"
              >
                <Swords className="h-3.5 w-3.5" />
                <span>Saber</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  triggerBoostPulse();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-sky-500/50 bg-sky-950/60 px-2.5 text-[11px] font-bold text-sky-100 hover:border-sky-400 cursor-pointer"
                title="Trigger thruster boost surge (Space)"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Boost</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  triggerShieldTest();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-cyan-500/50 bg-cyan-950/60 px-2.5 text-[11px] font-bold text-cyan-100 hover:border-cyan-400 cursor-pointer"
                title="Trigger directional shield guard flare (RMB)"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Shield</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  triggerBurstVfx();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-orange-500/50 bg-orange-950/60 px-2.5 text-[11px] font-bold text-orange-100 hover:border-orange-400 cursor-pointer"
                title="Trigger impact explosion on target dummy"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Burst</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(ev) => {
                  ev.currentTarget.blur();
                  triggerStaggerTest();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-yellow-500/50 bg-yellow-950/60 px-2.5 text-[11px] font-bold text-yellow-100 hover:border-yellow-400 cursor-pointer"
                title="Trigger stagger / guard-break burst"
              >
                <span>Stagger</span>
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Lightweight Paused Overlay (Sandbox only; Skirmish uses non-blocking Tactical Pause) */}
      {viewMode === 'sandbox' && paused && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75">
          <div className="w-72 rounded-xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
            <h2 className="text-sm font-bold uppercase tracking-widest text-sky-300">Paused</h2>
            <p className="mt-1.5 text-xs text-slate-400">
              {activeUnit.modelCode} {activeUnit.name} · {activeScenario.title}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="h-9 rounded-lg border border-sky-400/70 bg-sky-500/20 text-xs font-bold text-sky-100 hover:bg-sky-500/30 cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="h-9 rounded-lg border border-slate-700 bg-slate-800 text-xs font-bold text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                Exit to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
