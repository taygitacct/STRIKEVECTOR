/**
 * Project G-COMMAND (Mobile Suit Command) — M1.5b Dual-Camera Zero-Clip Rig & Input Controller
 * (`src/render3d/gundam/gundamCameraRig.ts`)
 *
 * Implements the locked dual-pass Three.js rendering pipeline (`docs/GUNDAM-MODE-RD.md` §7.2):
 * 1. `renderer.autoClear = false; renderer.clear();`
 * 2. Hide possessed unit's exterior hull ONLY during settled `fps_cockpit` mode
 *    (eliminates chest/shoulder clipping at front-torso `cockpitEyeAnchor`).
 * 3. `renderer.render(worldScene, worldCamera);` (`near = 0.5m, far = 4500m`)
 * 4. Restore exterior hull visibility immediately after world pass.
 * 5. If in `fps_cockpit` or `bridge`: `renderer.clearDepth(); renderer.render(cockpitScene, cockpitCamera);`
 *    (`near = 0.01m, far = 12m` — zero wall/ground clipping!).
 *
 * Also includes `GundamCameraInputController` providing safe Pointer Lock with
 * automatic click-drag / cursor fallback and spike suppression for iframes & Electron.
 */

import * as THREE from 'three';
import type {
  GundamCamp,
  GundamCockpitEra,
  GundamObstacleDef,
  GundamScenarioDef,
  GundamTheaterId,
  GundamUnitClass,
} from '../../gundam/gundamTypes.ts';
import {
  applyCameraLookDelta,
  applyRtsPanZoom,
  createGundamCameraState,
  GUNDAM_BASE_WORLD_FOV_DEG,
  GUNDAM_COCKPIT_CAMERA_FAR,
  GUNDAM_COCKPIT_CAMERA_NEAR,
  GUNDAM_COCKPIT_FOV_DEG,
  GUNDAM_WORLD_CAMERA_FAR,
  GUNDAM_WORLD_CAMERA_NEAR,
  sanitizeLookDelta,
  stepGundamCameraState,
  type CameraUnitTarget,
  type GundamCameraState,
} from './gundamCameraMath.ts';
import {
  COCKPIT_PALETTES,
  createCockpitInteriorPool,
  resolveCockpitThemeKey,
  type GundamCockpitInteriorHandle,
  type GundamCockpitThemeKey,
} from './gundamCockpits.ts';

/** Minimal renderer interface enabling strict dual-pass order unit tests in Node. */
export interface DualPassRendererLike {
  autoClear: boolean;
  clear: () => void;
  clearDepth: () => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
}

export interface GundamDualCameraRig {
  readonly state: GundamCameraState;
  readonly worldCamera: THREE.PerspectiveCamera;
  readonly cockpitCamera: THREE.PerspectiveCamera;
  readonly cockpitScene: THREE.Scene;
  readonly setAspect: (aspect: number) => void;
  readonly setActiveCockpitTheme: (
    cockpitEra: GundamCockpitEra,
    camp: GundamCamp,
    unitId?: string,
    unitClass?: GundamUnitClass,
  ) => GundamCockpitThemeKey;
  readonly update: (
    unit: CameraUnitTarget | null,
    opts: {
      readonly dt: number;
      readonly elapsedSec: number;
      readonly theaterId: GundamTheaterId;
      readonly obstacles?: readonly GundamObstacleDef[];
      readonly destroyedObstacleIds?: ReadonlySet<string>;
      readonly reducedFlashing?: boolean;
    },
  ) => void;
  /** Execute the zero-clip two-pass render while guaranteeing self-occlusion safety. */
  readonly renderDualPass: (
    renderer: DualPassRendererLike,
    worldScene: THREE.Scene,
    possessedExteriorRoot?: THREE.Object3D | null,
  ) => void;
  readonly getActiveInterior: () => GundamCockpitInteriorHandle | null;
  readonly dispose: () => void;
}

// Module-scope zero-GC scratch vectors
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/** Create the unified dual-camera rig & lazy cockpit interior pool. */
export function createGundamDualCameraRig(opts: {
  aspect?: number;
  renderer?: THREE.WebGLRenderer;
  initialTargetX?: number;
  initialTargetZ?: number;
  initialDistanceM?: number;
} = {}): GundamDualCameraRig {
  const safeAspect = Number.isFinite(opts.aspect) && (opts.aspect ?? 0) > 0 ? opts.aspect! : 16 / 9;
  const state = createGundamCameraState({
    mode: 'rts',
    targetX: opts.initialTargetX,
    targetZ: opts.initialTargetZ,
    distanceM: opts.initialDistanceM,
  });

  const worldCamera = new THREE.PerspectiveCamera(
    GUNDAM_BASE_WORLD_FOV_DEG,
    safeAspect,
    GUNDAM_WORLD_CAMERA_NEAR,
    GUNDAM_WORLD_CAMERA_FAR,
  );
  const cockpitCamera = new THREE.PerspectiveCamera(
    GUNDAM_COCKPIT_FOV_DEG,
    safeAspect,
    GUNDAM_COCKPIT_CAMERA_NEAR,
    GUNDAM_COCKPIT_CAMERA_FAR,
  );
  cockpitCamera.position.set(0, 0, 0);
  cockpitCamera.lookAt(0, 0, -1);

  const cockpitScene = new THREE.Scene();
  const interiorKeyLight = new THREE.DirectionalLight('#d8ebff', 1.55);
  interiorKeyLight.position.set(1.2, 1.8, 2.2);
  const interiorHemi = new THREE.HemisphereLight('#88b2d6', '#181e28', 0.9);
  const interiorRim = new THREE.DirectionalLight('#7cc8ff', 0.65);
  interiorRim.position.set(-1.6, 0.8, -1.5);
  cockpitScene.add(interiorKeyLight, interiorHemi, interiorRim);

  const pool = createCockpitInteriorPool({ renderer: opts.renderer });
  let activeInterior: GundamCockpitInteriorHandle | null = null;
  let activeThemeKey: GundamCockpitThemeKey | null = null;

  const setActiveCockpitTheme = (
    cockpitEra: GundamCockpitEra,
    camp: GundamCamp,
    unitId = '',
    unitClass?: GundamUnitClass,
  ): GundamCockpitThemeKey => {
    const key = resolveCockpitThemeKey(cockpitEra, camp, unitId, unitClass);
    if (key === activeThemeKey && activeInterior) return key;
    if (activeInterior) {
      cockpitScene.remove(activeInterior.root);
    }
    const next = pool.getOrCreate(key);
    cockpitScene.add(next.root);
    activeInterior = next;
    activeThemeKey = key;

    const pal = COCKPIT_PALETTES[key];
    interiorKeyLight.color.set(pal.keyLightHex);
    interiorHemi.color.set(pal.hemiSkyHex);
    interiorHemi.groundColor.set(pal.hemiGroundHex);
    interiorRim.color.set(pal.glowHex);
    return key;
  };

  const setAspect = (aspect: number): void => {
    if (!Number.isFinite(aspect) || aspect <= 0) return;
    worldCamera.aspect = aspect;
    worldCamera.updateProjectionMatrix();
    cockpitCamera.aspect = aspect;
    cockpitCamera.updateProjectionMatrix();
  };

  const update: GundamDualCameraRig['update'] = (unit, updateOpts) => {
    stepGundamCameraState(state, unit, {
      dt: updateOpts.dt,
      theaterId: updateOpts.theaterId,
      obstacles: updateOpts.obstacles,
      destroyedObstacleIds: updateOpts.destroyedObstacleIds,
      reducedFlashing: updateOpts.reducedFlashing,
    });

    const p = state.worldPose;
    worldCamera.position.set(p.posX, p.posY, p.posZ);
    worldCamera.up.copy(_up);
    worldCamera.lookAt(p.lookX, p.lookY, p.lookZ);
    if (Math.abs(p.rollRad) > 1e-5) {
      _fwd.set(p.lookX - p.posX, p.lookY - p.posY, p.lookZ - p.posZ).normalize();
      worldCamera.rotateOnWorldAxis(_fwd, p.rollRad);
    }
    if (Math.abs(worldCamera.fov - p.fovDeg) > 0.01) {
      worldCamera.fov = p.fovDeg;
      worldCamera.updateProjectionMatrix();
    }

    // Apply minimal crisp interior recoil/bob opposite to camera eye offset
    cockpitCamera.position.set(
      -state.cockpitOffset.x,
      -state.cockpitOffset.y,
      -state.cockpitOffset.z,
    );
    cockpitCamera.rotation.set(
      state.motion.recoilPitchRad + state.motion.boostLeanPitchRad,
      0,
      -state.motion.bobRollRad * 0.75,
    );

    if (activeInterior && state.renderCockpitInteriorPass) {
      activeInterior.update(updateOpts.dt, updateOpts.elapsedSec, {
        stickPitchRad: state.motion.stickPitchRad,
        stickRollRad: state.motion.stickRollRad,
        throttle01: state.motion.throttle01,
        isStaggered: Boolean(unit?.isStaggered),
        reducedFlashing: Boolean(updateOpts.reducedFlashing),
      });
    }
  };

  const renderDualPass: GundamDualCameraRig['renderDualPass'] = (
    renderer,
    worldScene,
    possessedExteriorRoot,
  ) => {
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clear();

    let prevVisible: boolean | undefined;
    if (possessedExteriorRoot && state.hidePossessedExteriorMesh) {
      prevVisible = possessedExteriorRoot.visible;
      possessedExteriorRoot.visible = false;
    }

    renderer.render(worldScene, worldCamera);

    // Restore immediately after the world pass so shadows/raycasts/subsequent modes stay intact
    if (possessedExteriorRoot && prevVisible !== undefined) {
      possessedExteriorRoot.visible = prevVisible;
    }

    if (state.renderCockpitInteriorPass && activeInterior) {
      renderer.clearDepth();
      renderer.render(cockpitScene, cockpitCamera);
    }

    renderer.autoClear = prevAutoClear;
  };

  const dispose = (): void => {
    if (activeInterior) {
      cockpitScene.remove(activeInterior.root);
      activeInterior = null;
    }
    pool.dispose();
  };

  return {
    state,
    worldCamera,
    cockpitCamera,
    cockpitScene,
    setAspect,
    setActiveCockpitTheme,
    update,
    renderDualPass,
    getActiveInterior: () => activeInterior,
    dispose,
  };
}

// ── Pointer Lock + Seamless Drag Fallback Input Controller ──────────────────

export interface GundamCameraInputOptions {
  readonly element: HTMLElement;
  readonly state: GundamCameraState;
  readonly getUnitClass?: () => GundamUnitClass | undefined;
  readonly getScenarioBounds?: () => Pick<GundamScenarioDef, 'halfWidthM' | 'halfDepthM'> | undefined;
  readonly onPossessToggle?: () => void;
  readonly onChaseToggle?: () => void;
  readonly sensitivityRadPerPx?: number;
}

export interface GundamCameraInputController {
  readonly isPointerLocked: () => boolean;
  readonly requestLock: () => void;
  readonly exitLock: () => void;
  readonly applyGamepadRightStick: (rx: number, ry: number, dt: number) => void;
  readonly dispose: () => void;
}

/**
 * Bind Pointer Lock + zero-friction click-drag fallback + wheel zoom + `Tab`/`V`/`F5`/`Y`
 * hotkeys (capture-phase safe inside iframes and Electron sandboxes).
 */
export function attachGundamCameraInput(
  opts: GundamCameraInputOptions,
): GundamCameraInputController {
  const { element, state } = opts;
  const sens = opts.sensitivityRadPerPx ?? 0.0024;
  let dragging = false;
  let lastClientX = 0;
  let lastClientY = 0;
  let justLockedOrUnlocked = false;

  const isPointerLocked = (): boolean =>
    typeof document !== 'undefined' && document.pointerLockElement === element;

  const requestLock = (): void => {
    if (typeof document === 'undefined' || state.mode === 'rts') return;
    try {
      const maybePromise = element.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Iframe / browser policy rejected lock — drag fallback remains seamlessly active
        });
      }
    } catch {
      // Ignore safely — drag fallback covers steering
    }
  };

  const exitLock = (): void => {
    if (typeof document === 'undefined') return;
    try {
      if (document.pointerLockElement === element) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore safely
    }
  };

  const onPointerLockChange = (): void => {
    justLockedOrUnlocked = true;
    dragging = false;
  };

  const onPointerDown = (e: PointerEvent): void => {
    dragging = true;
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    if (state.mode !== 'rts' && e.button === 0 && !isPointerLocked()) {
      requestLock();
    }
  };

  const onPointerUp = (): void => {
    dragging = false;
  };

  const onPointerMove = (e: PointerEvent): void => {
    if (justLockedOrUnlocked) {
      justLockedOrUnlocked = false;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      return;
    }

    if (isPointerLocked()) {
      const { dYawRad, dPitchRad } = sanitizeLookDelta(e.movementX, e.movementY, sens);
      applyCameraLookDelta(state, dYawRad, dPitchRad, opts.getUnitClass?.());
      return;
    }

    if (!dragging) return;
    const dx = e.clientX - lastClientX;
    const dy = e.clientY - lastClientY;
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    const { dYawRad, dPitchRad } = sanitizeLookDelta(dx, dy, sens * 1.15);
    applyCameraLookDelta(state, dYawRad, dPitchRad, opts.getUnitClass?.());
  };

  const onWheel = (e: WheelEvent): void => {
    if (state.mode !== 'rts') return;
    e.preventDefault();
    applyRtsPanZoom(state, 0, 0, e.deltaY * 0.22, opts.getScenarioBounds?.());
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    if ((e.code === 'Tab' || e.code === 'KeyV') && opts.onPossessToggle) {
      e.preventDefault();
      e.stopImmediatePropagation();
      opts.onPossessToggle();
    } else if ((e.code === 'F5' || e.code === 'KeyY') && opts.onChaseToggle) {
      e.preventDefault();
      e.stopImmediatePropagation();
      opts.onChaseToggle();
    }
  };

  const applyGamepadRightStick = (rx: number, ry: number, dt: number): void => {
    const dead = 0.14;
    const ax = Math.abs(rx) > dead ? rx : 0;
    const ay = Math.abs(ry) > dead ? ry : 0;
    if (ax === 0 && ay === 0) return;
    const turnSpeed = state.mode === 'rts' ? 1.65 : 2.35;
    applyCameraLookDelta(state, -ax * turnSpeed * dt, -ay * turnSpeed * dt, opts.getUnitClass?.());
  };

  element.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointermove', onPointerMove);
  element.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown, { capture: true });
  document.addEventListener('pointerlockchange', onPointerLockChange);

  const dispose = (): void => {
    exitLock();
    element.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointermove', onPointerMove);
    element.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    document.removeEventListener('pointerlockchange', onPointerLockChange);
  };

  return {
    isPointerLocked,
    requestLock,
    exitLock,
    applyGamepadRightStick,
    dispose,
  };
}
