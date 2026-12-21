/**
 * Live playable HD-2D Viewport (`src/render3d/VectormonHd2dViewport.tsx`).
 *
 * Drives the **single authoritative simulation (`VectormonEngine`)** through
 * `engine.getRenderSnapshot()` with zero forked gameplay state:
 * - All **42 connected maps** with chunked 3D terrain, parametric buildings &
 *   upright recessed doors, interior south-wall cutaways, composite 3D furniture,
 *   and active 4×4 Bayer screen-door occlusion fading.
 * - **Bespoke 127-sprite LRU atlas cache** (`VectormonSpriteAtlasCache`) for the
 *   player, hopping lead companion (with shiny variants & South Park matte paper
 *   guard), Prof. Mon, Gym Leaders, Rival Kai, and town NPCs.
 * - **Pooled 3D weather layer** (`Hd2dWeatherLayer`): rain/snow/ash/embers, dusk
 *   fireflies, rain wet-floor sheen, 3D boot footprints & tall-grass rustles.
 * - **Single-context 3D Flagship Boss Battles** (all 14 `FINALE_3D_BOSS_SPECS`
 *   mounted directly inside `DualPassRenderer` with silent `.glb` HEAD probe,
 *   Phase II enrage shockwave ring + pillar, and 3D Vector Ball throw arc).
 * - Optional **Tactical Battle Mode** overlay (`src/sim/tacticalCombat.ts`),
 *   **Collector Battle Portrait Cards** (`drawBattlePortraitCard`), **Gamepad
 *   Haptics** (`gamepadHaptics.ts`), and compact corner **Minimap**.
 */

import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudLightning,
  EyeOff,
  Monitor,
  Sparkles,
  Swords,
} from 'lucide-react';
import * as THREE from 'three';
import { triggerGamepadRumble } from '../game/gamepadHaptics';
import {
  VECTORMON_DEX,
  VECTORMON_ITEMS,
  VECTORMON_MOVES,
  VECTORMON_SPECIES_MAP,
  VECTORMON_TOWNS,
  WORLD_MAP_NODES,
} from '../game/vectormonData';
import type {
  VectormonBattleSnapshot,
  VectormonEngine,
  VectormonRenderSnapshot,
} from '../game/vectormonEngine';
import { ELEMENT_COLORS, formatDirArrow } from '../game/vectormonLogic';
import {
  drawBattlePortraitCard,
  drawVectormonSpriteV2,
} from '../game/vectormonSprites';
import type {
  FacingDir,
  NpcRole,
  VectormonItemId,
  VectormonSpecies,
} from '../game/vectormonTypes';
import { VECTORMON_MAPS } from '../game/vectormonWorld';
import { matchFinale3DBossId } from '../rendering/finale3DBossManifest';
import {
  ACCESSIBILITY_LUT_OPTIONS,
  TOD_OVERRIDE_OPTIONS,
  loadHd2dLut,
  loadHd2dTod,
  saveHd2dLut,
  saveHd2dTod,
  type TodOverrideId,
} from '../rendering/renderEdition';
import type { AccessibilityLutId, CameraPresetId } from '../sim/contracts';
import {
  inferBiomeIdFromMapPalette,
  type Hd2dPostFxTierId,
} from '../sim/lightingMath';
import {
  BROKEN_DAMAGE_MULTIPLIER,
  MAX_CHARGE_PIPS,
} from '../sim/tacticalCombat';
import {
  isInteriorMapKind,
  vectormonMapToTileMapData,
  type TargetMapDimension,
} from '../sim/vectormonMapAdapter';
import { DualPassRenderer } from './DualPassRenderer';
import { Hd2dWeatherLayer } from './Hd2dWeatherLayer';
import { buildTileMap3D, type BuiltTileMap3D } from './TileChunkBuilder';
import {
  VectormonSpriteAtlasCache,
  getCharacterCellUv,
  getSpeciesCellUv,
} from './vectormonSpriteAtlasCache';

const ALL_MAP_DIMS: Readonly<Record<string, TargetMapDimension>> = Object.fromEntries(
  Object.entries(VECTORMON_MAPS).map(([id, def]) => [id, { width: def.width, height: def.height }]),
);

const MENU_LABELS = ['DEX', 'TEAM', 'BAG', 'CARD', 'MAP', 'SAVE', 'OPT'] as const;
const ITEM_ORDER: readonly VectormonItemId[] = [
  'vector_ball',
  'ultra_ball',
  'potion',
  'super_potion',
  'revive',
];
const BATTLE_MENU_LABELS = ['FIGHT', 'BAG', 'TEAM', 'RUN'] as const;

const CAMERA_OPTIONS: Array<{ id: 'auto' | CameraPresetId; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'explore_town', label: 'Town' },
  { id: 'explore_route', label: 'Route' },
  { id: 'explore_interior', label: 'Room' },
  { id: 'battle_idle', label: 'Battle' },
];

const TIER_ORDER: Hd2dPostFxTierId[] = ['cinematic', 'balanced', 'performance'];
const TIER_LABELS: Record<Hd2dPostFxTierId, string> = {
  cinematic: 'Cinematic',
  balanced: 'Balanced',
  performance: 'Performance',
};

function facingToRow(facing: FacingDir): number {
  if (facing === 'left') return 1;
  if (facing === 'right') return 2;
  if (facing === 'up') return 3;
  return 0;
}

/** Lightweight cylindrical billboard card with per-card bespoke atlas texture + contact shadow. */
interface BespokeCardHandle {
  group: THREE.Group;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
  uvAttr: THREE.BufferAttribute;
  textureKey: string;
  isMattePaper: boolean;
  dispose: () => void;
}

function createBespokeCard(
  width: number,
  height: number,
  texture: THREE.CanvasTexture,
  textureKey: string,
  isMattePaper: boolean,
  castShadow: boolean,
): BespokeCardHandle {
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height * 0.5, 0);
  const uvAttr = geo.getAttribute('uv') as THREE.BufferAttribute;
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: isMattePaper ? 1.0 : 0.88,
    metalness: 0.0,
    envMapIntensity: isMattePaper ? 0.0 : 0.1,
    emissive: new THREE.Color(isMattePaper ? 0x000000 : 0xc8d8f0),
    emissiveIntensity: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow && !isMattePaper;
  mesh.receiveShadow = false;

  const sGeo = new THREE.CircleGeometry(width * 0.34, 12);
  sGeo.rotateX(-Math.PI / 2);
  const sMat = new THREE.MeshBasicMaterial({
    color: 0x050914,
    transparent: true,
    opacity: isMattePaper ? 0.28 : 0.36,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(sGeo, sMat);
  shadow.position.y = 0.022;

  const group = new THREE.Group();
  group.add(shadow, mesh);

  return {
    group,
    mesh,
    mat,
    shadow,
    uvAttr,
    textureKey,
    isMattePaper,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      sGeo.dispose();
      sMat.dispose();
    },
  };
}

function applyCardUv(uvAttr: THREE.BufferAttribute, rect: [number, number, number, number]): void {
  const [u0, v0, uScale, vScale] = rect;
  // PlaneGeometry vertex order: (0,1), (1,1), (0,0), (1,0)
  uvAttr.setXY(0, u0, v0 + vScale);
  uvAttr.setXY(1, u0 + uScale, v0 + vScale);
  uvAttr.setXY(2, u0, v0);
  uvAttr.setXY(3, u0 + uScale, v0);
  uvAttr.needsUpdate = true;
}

const _camDir = new THREE.Vector3();

export interface VectormonHd2dViewportProps {
  engine: VectormonEngine;
  initialTier?: Hd2dPostFxTierId;
  initialReducedFlashing?: boolean;
  onSwitchToClassic: () => void;
}

export function VectormonHd2dViewport({
  engine,
  initialTier = 'balanced',
  initialReducedFlashing = false,
  onSwitchToClassic,
}: VectormonHd2dViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [camOverride, setCamOverride] = useState<'auto' | CameraPresetId>('auto');
  const [tod, setTod] = useState<TodOverrideId>(() => loadHd2dTod());
  const [stormActive, setStormActive] = useState<boolean>(false);
  const [lutId, setLutId] = useState<AccessibilityLutId>(() => loadHd2dLut());
  const [tier, setTier] = useState<Hd2dPostFxTierId>(initialTier);
  const [reducedFlashing, setReducedFlashing] = useState<boolean>(initialReducedFlashing);
  const [calmShake, setCalmShake] = useState<boolean>(false);
  const [tacticalHud, setTacticalHud] = useState<boolean>(true);
  const [dockOpen, setDockOpen] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uiSnap, setUiSnap] = useState<VectormonRenderSnapshot>(() => engine.getRenderSnapshot());
  const [curtainAlpha, setCurtainAlpha] = useState<number>(0);

  const camOverrideRef = useRef<'auto' | CameraPresetId>(camOverride);
  const todRef = useRef<TodOverrideId>(tod);
  const stormRef = useRef<boolean>(stormActive);
  const lutRef = useRef<AccessibilityLutId>(lutId);
  const tierRef = useRef<Hd2dPostFxTierId>(tier);
  const flashRef = useRef<boolean>(reducedFlashing);
  const calmShakeRef = useRef<boolean>(calmShake);
  const syncLightingRef = useRef<(() => void) | null>(null);

  useEffect(() => { camOverrideRef.current = camOverride; }, [camOverride]);
  useEffect(() => {
    todRef.current = tod;
    saveHd2dTod(tod);
    syncLightingRef.current?.();
  }, [tod]);
  useEffect(() => {
    stormRef.current = stormActive;
    syncLightingRef.current?.();
  }, [stormActive]);
  useEffect(() => {
    lutRef.current = lutId;
    saveHd2dLut(lutId);
    syncLightingRef.current?.();
  }, [lutId]);
  useEffect(() => {
    tierRef.current = tier;
    syncLightingRef.current?.();
  }, [tier]);
  useEffect(() => {
    flashRef.current = reducedFlashing;
    syncLightingRef.current?.();
  }, [reducedFlashing]);
  useEffect(() => {
    calmShakeRef.current = calmShake;
    syncLightingRef.current?.();
  }, [calmShake]);

  // Toggle dock via KeyH (unbound in VectormonEngine)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') setDockOpen((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: DualPassRenderer;
    try {
      renderer = new DualPassRenderer(mount, {
        tier: tierRef.current,
        reducedFlashing: flashRef.current,
        todOverride: todRef.current,
        lutId: lutRef.current,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initialize WebGL2 HD-2D renderer.');
      return;
    }

    const atlasCache = new VectormonSpriteAtlasCache(96);
    const weatherLayer = new Hd2dWeatherLayer();
    renderer.scene.add(weatherLayer.group);

    // Pre-allocated 3D Vector Ball throw projectile (battles)
    const throwBallGroup = new THREE.Group();
    throwBallGroup.visible = false;
    const tbGeo = new THREE.SphereGeometry(0.24, 14, 12);
    const tbMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.25 });
    const tbRingGeo = new THREE.TorusGeometry(0.245, 0.032, 6, 16);
    const tbRingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const tbMesh = new THREE.Mesh(tbGeo, tbMat);
    const tbRing = new THREE.Mesh(tbRingGeo, tbRingMat);
    tbRing.rotation.x = Math.PI * 0.5;
    throwBallGroup.add(tbMesh, tbRing);
    renderer.scene.add(throwBallGroup);

    const actorsRoot = new THREE.Group();
    actorsRoot.name = 'hd2d_bespoke_actors';
    renderer.scene.add(actorsRoot);

    let cancelled = false;
    let rafId = 0;
    let timeoutId = 0;
    let builtMap: BuiltTileMap3D | null = null;
    let ballGroup: THREE.Group | null = null;
    let loadedMapId = '';
    let activePresetId: CameraPresetId = 'explore_town';
    let lastUiPushMs = 0;
    let curtainFade = 0;
    let lastFlashSeen = 0;
    let lastEnemyHpSeen = 1;
    let lastBallShakeSeen = 0;
    let prevScreen = '';
    const ballDisposables: Array<{ dispose: () => void }> = [];

    let playerCard: BespokeCardHandle | null = null;
    let followerCard: BespokeCardHandle | null = null;
    const npcCards = new Map<string, BespokeCardHandle>();

    const clearActorCards = () => {
      if (playerCard) {
        actorsRoot.remove(playerCard.group);
        playerCard.dispose();
        playerCard = null;
      }
      if (followerCard) {
        actorsRoot.remove(followerCard.group);
        followerCard.dispose();
        followerCard = null;
      }
      for (const c of npcCards.values()) {
        actorsRoot.remove(c.group);
        c.dispose();
      }
      npcCards.clear();
    };

    const clearMapResources = () => {
      renderer.clearBattleBoss();
      clearActorCards();
      if (builtMap) {
        renderer.scene.remove(builtMap.root);
        builtMap.dispose();
        builtMap = null;
      }
      if (ballGroup) {
        renderer.scene.remove(ballGroup);
        ballGroup = null;
      }
      for (let i = 0; i < ballDisposables.length; i += 1) {
        ballDisposables[i]!.dispose();
      }
      ballDisposables.length = 0;
    };

    const loadMap = (snap: VectormonRenderSnapshot, withCurtain: boolean) => {
      clearMapResources();
      const def = snap.map;
      loadedMapId = def.id;
      if (withCurtain) {
        curtainFade = 1.0;
        setCurtainAlpha(1);
      }

      const data = vectormonMapToTileMapData(def, 1, ALL_MAP_DIMS);
      const maxAniso = renderer.threeRenderer.capabilities.getMaxAnisotropy();
      builtMap = buildTileMap3D(data, def.palette, maxAniso, renderer.isSoftwareGl, {
        rawMap: def,
      });
      renderer.scene.add(builtMap.root);

      const biome = isInteriorMapKind(def.kind)
        ? 'dungeon'
        : inferBiomeIdFromMapPalette(def.id, def.name, def.kind);
      renderer.setBiome(biome);
      renderer.setLanternPositions(builtMap.lampPositions);

      const px = (snap.player.x + 0.5) - def.width * 0.5;
      const pz = (snap.player.y + 0.5) - def.height * 0.5;
      renderer.snapCameraTarget(px, 0, pz);

      // Bake bespoke player sprite sheet once (reused from LRU cache)
      const pEntry = atlasCache.getCharacterSheet({
        key: 'char_player',
        role: 'player',
        coat: '#dc2626',
        hair: '#0f172a',
        skin: '#fde6c4',
      });
      playerCard = createBespokeCard(1.06, 1.18, pEntry.texture, pEntry.key, false, !renderer.isSoftwareGl);
      actorsRoot.add(playerCard.group);

      // Build lightweight 3D Vector Ball orbs for starter_ball / item_ball markers
      ballGroup = new THREE.Group();
      ballGroup.name = 'hd2d_pickup_balls';
      const orbGeo = new THREE.SphereGeometry(0.22, 12, 10);
      const bandGeo = new THREE.TorusGeometry(0.225, 0.028, 6, 16);
      const topRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.15 });
      const topGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.35 });
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
      ballDisposables.push(orbGeo, bandGeo, topRed, topGold, bandMat);

      for (const npc of def.npcs) {
        if (npc.role !== 'starter_ball' && npc.role !== 'item_ball') continue;
        const bx = (npc.x + 0.5) - def.width * 0.5;
        const bz = (npc.y + 0.5) - def.height * 0.5;
        const isStarter = npc.role === 'starter_ball';
        const ball = new THREE.Group();
        ball.name = `pickup_${npc.id}`;
        ball.position.set(bx, isStarter ? 0.88 : 0.24, bz);
        const sphere = new THREE.Mesh(orbGeo, isStarter ? topRed : topGold);
        sphere.castShadow = !renderer.isSoftwareGl;
        const ring = new THREE.Mesh(bandGeo, bandMat);
        ring.rotation.x = Math.PI * 0.5;
        ball.add(sphere, ring);
        ballGroup.add(ball);
      }
      renderer.scene.add(ballGroup);

      if (!renderer.isSoftwareGl) {
        renderer.threeRenderer.compile(renderer.scene, renderer.camera);
      }
    };

    const syncLighting = () => {
      renderer.setTimeOfDayOverride(todRef.current);
      renderer.setStormActive(stormRef.current);
      renderer.setLut(lutRef.current);
      renderer.setReducedFlashing(flashRef.current);
      renderer.setShakeScale(calmShakeRef.current || flashRef.current ? 0 : 1);
      renderer.setQualityTier(tierRef.current);
    };
    syncLightingRef.current = syncLighting;
    syncLighting();

    loadMap(engine.getRenderSnapshot(), false);

    void renderer.initPixiPass().catch((err) => {
      console.warn('[Vectormon HD-2D] PixiJS Pass 2 fallback:', err);
    });

    const onResize = () => {
      renderer.resize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let lastMs = performance.now();
    let elapsed = 0;
    let fpsSmooth = 60;

    const tick = () => {
      if (cancelled) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;
      fpsSmooth = fpsSmooth * 0.9 + (1 / dt) * 0.1;

      const snap = engine.getRenderSnapshot();
      const def = snap.map;

      if (snap.mapId !== loadedMapId) {
        loadMap(snap, true);
      }

      if (curtainFade > 0) {
        curtainFade = Math.max(0, curtainFade - dt * 3.8);
        setCurtainAlpha(curtainFade);
      }

      // Trigger subtle dual-rumble haptic feedback on transitions/hits/catches
      if (snap.screen === 'battle' && prevScreen !== 'battle') {
        triggerGamepadRumble('heavy', { reducedMotion: flashRef.current });
        lastEnemyHpSeen = 1;
        lastBallShakeSeen = 0;
      }
      prevScreen = snap.screen;

      const desiredPreset: CameraPresetId =
        camOverrideRef.current !== 'auto'
          ? camOverrideRef.current
          : snap.screen === 'battle'
            ? 'battle_idle'
            : isInteriorMapKind(def.kind)
              ? 'explore_interior'
              : def.kind === 'route'
                ? 'explore_route'
                : 'explore_town';
      if (desiredPreset !== activePresetId) {
        activePresetId = desiredPreset;
        renderer.setCameraPreset(desiredPreset);
      }

      if (snap.flashTimer > lastFlashSeen + 0.05 && !flashRef.current && !calmShakeRef.current) {
        renderer.addTrauma(0.32);
      }
      lastFlashSeen = snap.flashTimer;

      // Sync pickup balls visibility
      if (ballGroup) {
        const visibleIds = new Set(snap.npcs.map((n) => `pickup_${n.id}`));
        for (const child of ballGroup.children) {
          child.visible = visibleIds.has(child.name);
          if (child.visible) {
            child.position.y = (child.name.includes('starter') ? 0.88 : 0.24) + Math.sin(elapsed * 3.2) * 0.04;
            child.rotation.y = elapsed * 1.4;
          }
        }
      }

      const px = (snap.player.x + 0.5) - def.width * 0.5;
      const pz = (snap.player.y + 0.5) - def.height * 0.5;
      const hopY = snap.player.moveIsHop ? Math.sin(snap.player.moveProgress * Math.PI) * 0.42 : 0;

      const lightStatus = renderer.updateLighting(dt, elapsed, px, pz);
      builtMap?.updateWater(elapsed);
      builtMap?.updateFoliage(elapsed, lightStatus.windMultiplier);
      builtMap?.setPracticalIntensity(lightStatus.practicalMultiplier, lightStatus.lanternColorHex);
      renderer.updateCamera(px, 0, pz, dt);
      builtMap?.updateOcclusion(renderer.camera, px, pz, dt);

      // Compute cylindrical billboard yaw once per frame
      renderer.camera.getWorldDirection(_camDir);
      _camDir.y = 0;
      const yaw = _camDir.lengthSq() > 1e-6 ? Math.atan2(-_camDir.x, -_camDir.z) : 0;

      const spriteDarkness = stormRef.current
        ? 0.55
        : lightStatus.band === 'night'
          ? 0.72
          : lightStatus.band === 'dusk'
            ? 0.34
            : 0;
      const liftIntensity = Math.min(0.18, spriteDarkness * 0.2);

      // Update bespoke Player billboard
      if (playerCard) {
        playerCard.group.position.set(px, hopY, pz);
        playerCard.mesh.rotation.y = yaw;
        playerCard.mat.emissiveIntensity = liftIntensity;
        const pCol = snap.player.moving ? (Math.floor(elapsed * 7) % 2) : 0;
        applyCardUv(playerCard.uvAttr, getCharacterCellUv(pCol, facingToRow(snap.player.facing)));
      }

      // Update bespoke hopping lead Companion billboard (honoring South Park matte guard!)
      if (snap.follower.visible && snap.follower.speciesId) {
        const sp = VECTORMON_SPECIES_MAP[snap.follower.speciesId];
        if (sp) {
          const wantKey = `mon_${sp.id}_${snap.follower.shiny ? 's' : 'n'}`;
          if (!followerCard || followerCard.textureKey !== wantKey) {
            if (followerCard) {
              actorsRoot.remove(followerCard.group);
              followerCard.dispose();
            }
            const entry = atlasCache.getSpeciesSheet(sp, snap.follower.shiny);
            followerCard = createBespokeCard(
              1.12,
              1.12,
              entry.texture,
              entry.key,
              entry.isMattePaper,
              !renderer.isSoftwareGl,
            );
            actorsRoot.add(followerCard.group);
          }
          const fx = (snap.follower.x + 0.5) - def.width * 0.5;
          const fz = (snap.follower.y + 0.5) - def.height * 0.5;
          const fHop = snap.player.moving ? Math.abs(Math.sin(elapsed * 11)) * 0.14 : 0;
          followerCard.group.visible = true;
          followerCard.group.position.set(fx, fHop, fz);
          followerCard.mesh.rotation.y = yaw;
          followerCard.mat.emissiveIntensity = followerCard.isMattePaper ? 0.0 : liftIntensity;
          applyCardUv(followerCard.uvAttr, getSpeciesCellUv(Math.floor(elapsed * 2.4) % 2));
        }
      } else if (followerCard) {
        followerCard.group.visible = false;
      }

      // Update bespoke NPC billboards
      const activeNpcIds = new Set<string>();
      for (const npc of snap.npcs) {
        if (npc.role === 'sign_npc' || npc.role === 'starter_ball' || npc.role === 'item_ball') {
          continue;
        }
        activeNpcIds.add(npc.id);
        let card = npcCards.get(npc.id);
        if (!card) {
          const entry = atlasCache.getCharacterSheet({
            key: `npc_${npc.id}_${npc.spriteColor}_${npc.role}`,
            role: npc.role as NpcRole,
            coat: npc.spriteColor || '#38bdf8',
            hair: npc.hairColor || '#1e293b',
            skin: npc.skinColor || '#fde6c4',
          });
          const scale = npc.role === 'gym_leader' || npc.role === 'rival' ? 1.1 : 1.0;
          card = createBespokeCard(
            1.02 * scale,
            1.16 * scale,
            entry.texture,
            entry.key,
            false,
            !renderer.isSoftwareGl,
          );
          npcCards.set(npc.id, card);
          actorsRoot.add(card.group);
        }
        const nx = (npc.x + 0.5) - def.width * 0.5;
        const nz = (npc.y + 0.5) - def.height * 0.5;
        card.group.visible = true;
        card.group.position.set(nx, 0, nz);
        card.mesh.rotation.y = yaw;
        card.mat.emissiveIntensity = liftIntensity;
        applyCardUv(card.uvAttr, getCharacterCellUv(0, facingToRow(npc.facing)));
      }
      for (const [id, card] of npcCards) {
        if (!activeNpcIds.has(id)) card.group.visible = false;
      }

      // Single-context 3D flagship boss rig & 3D Vector Ball throw arc during battle
      let enemyIsSouthPark = false;
      if (snap.screen === 'battle' && snap.battle) {
        const b = snap.battle;
        const enemySp = VECTORMON_SPECIES_MAP[b.enemyLead.speciesId];
        enemyIsSouthPark = enemySp?.bossKind === 'south_park';
        const hpRatio = Math.max(0, Math.min(1, b.displayEnemyHp / Math.max(1, b.enemyLead.maxHp)));

        if (hpRatio < lastEnemyHpSeen - 0.04) {
          triggerGamepadRumble(b.enemyFlash > 0.5 ? 'crit' : 'heavy', { reducedMotion: flashRef.current });
        }
        lastEnemyHpSeen = hpRatio;

        if (b.ballShakes > lastBallShakeSeen) {
          triggerGamepadRumble('ui_tick', { reducedMotion: flashRef.current });
        }
        lastBallShakeSeen = b.ballShakes;

        const boss3dId = enemySp ? matchFinale3DBossId(enemySp.id, enemySp.name) : null;
        if (boss3dId) {
          const clip =
            b.enemyFlash > 0.2
              ? 'hitstun'
              : b.enemyLunge > 0.2
                ? 'attack'
                : hpRatio < 0.25
                  ? 'stagger'
                  : 'idle';
          renderer.mountBattleBoss(boss3dId, px + 0.2, pz - 2.6, hpRatio, clip, b.enemyFlash, dt, elapsed);
        } else {
          renderer.clearBattleBoss();
        }

        // 3D Vector Ball throw arc
        if (b.ballThrow > 0) {
          const t = Math.min(1, b.ballThrow);
          const arcY = 0.7 + Math.sin(t * Math.PI) * 2.15;
          const shakeX = b.ballShakes > 0 ? Math.sin(elapsed * 28) * 0.14 : 0;
          throwBallGroup.visible = true;
          throwBallGroup.position.set(px + shakeX, arcY, pz - 0.4 - t * 2.1);
          throwBallGroup.rotation.set(t * 10, elapsed * 4, shakeX * 2);
          tbMat.color.setHex(b.lastBallId === 'ultra_ball' ? 0xfacc15 : 0xef4444);
        } else {
          throwBallGroup.visible = false;
        }
      } else {
        renderer.clearBattleBoss();
        throwBallGroup.visible = false;
      }

      // Pooled 3D weather, fireflies, wet sheen, footprints & tall-grass rustles
      weatherLayer.update({
        dt,
        elapsedSec: elapsed,
        mapId: def.id,
        mapName: def.name,
        mapWidth: def.width,
        mapHeight: def.height,
        isIndoor: isInteriorMapKind(def.kind),
        stormActive: stormRef.current,
        band: lightStatus.band,
        tier: tierRef.current,
        reducedFlashing: flashRef.current,
        isSouthPark: enemyIsSouthPark,
        playerX: px,
        playerZ: pz,
        footprints: snap.footprints,
        rustleParticles: snap.rustleParticles,
      });

      if (builtMap) {
        const bandLabel = lightStatus.band.toUpperCase();
        const stormTag = stormRef.current ? ' · STORM' : '';
        const bossTag = renderer.mountedBattleBossId ? ' · 3D BOSS' : '';
        renderer.updateHud({
          mapTitle: def.name,
          subtitle: `${def.subtitle} · ${renderer.activeClockDisplay} ${bandLabel}${stormTag}${bossTag}`,
          cameraLabel: activePresetId.replace(/^explore_|^battle_/, '').toUpperCase(),
          statusTag: `${bandLabel} · ${lightStatus.tierLabel.toUpperCase()}`,
          fps: fpsSmooth,
          chunks: builtMap.chunkCount,
        });
      }

      if (now - lastUiPushMs > 64) {
        lastUiPushMs = now;
        setUiSnap(snap);
      }

      renderer.renderFrame();
      renderer.scheduleNextFrame(
        tick,
        (id) => { timeoutId = id; },
        (id) => { rafId = id; },
      );
    };

    renderer.scheduleNextFrame(
      tick,
      (id) => { timeoutId = id; },
      (id) => { rafId = id; },
    );

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', onResize);
      syncLightingRef.current = null;
      clearMapResources();
      weatherLayer.dispose();
      tbGeo.dispose();
      tbMat.dispose();
      tbRingGeo.dispose();
      tbRingMat.dispose();
      atlasCache.dispose();
      renderer.dispose();
    };
  }, [engine]);

  const cycleTier = () => {
    const idx = TIER_ORDER.indexOf(tier);
    setTier(TIER_ORDER[(idx + 1) % TIER_ORDER.length]!);
  };

  const renderBindDir = (dir: FacingDir) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      engine.holdDir(dir, true);
    },
    onPointerUp: () => engine.holdDir(dir, false),
    onPointerLeave: () => engine.holdDir(dir, false),
    onPointerCancel: () => engine.holdDir(dir, false),
  });

  const activeScreen = uiSnap.screen;
  const alertedNpc = uiSnap.npcs.find((n) => n.alert);

  return (
    <div
      className="relative w-full h-full min-h-[420px] flex-1 bg-[#080d18] text-slate-100 select-none overflow-hidden"
      data-testid="vectormon-hd2d-viewport"
    >
      {/* Isolated WebGL2 mount container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Map transition fade curtain */}
      {curtainAlpha > 0.01 && (
        <div
          className="absolute inset-0 z-20 pointer-events-none bg-[#050811]"
          style={{ opacity: Math.min(1, curtainAlpha) }}
        />
      )}

      {errorMsg && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#080d18]/95 p-6 text-center">
          <div className="max-w-md rounded-xl border border-rose-500/50 bg-[#101828] p-5 text-sm text-rose-200 space-y-3">
            <div className="font-bold text-white">HD-2D Renderer Unavailable</div>
            <p className="text-xs text-slate-300">{errorMsg}</p>
            <button
              type="button"
              onClick={onSwitchToClassic}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
            >
              Switch to Classic 2D
            </button>
          </div>
        </div>
      )}

      {/* Compact Corner Minimap (Overworld) */}
      {activeScreen === 'overworld' && (
        <CornerMinimap snap={uiSnap} />
      )}

      {/* Trainer sight-ray alert callout */}
      {alertedNpc && activeScreen === 'overworld' && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none rounded-lg border border-amber-400/80 bg-[#0b1222]/95 px-3 py-1 text-xs font-bold text-amber-300 shadow-lg">
          ! {alertedNpc.name} spotted you!
        </div>
      )}

      {/* Waypoint toast banner */}
      {uiSnap.waypointBannerTimer > 0 && uiSnap.waypointBanner && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none rounded-lg border border-sky-400/60 bg-[#0b1222]/95 px-3 py-1 text-xs font-semibold text-sky-200">
          {uiSnap.waypointBanner}
        </div>
      )}

      {/* Title Screen Overlay */}
      {activeScreen === 'title' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/70">
          <div className="w-[340px] max-w-[90vw] rounded-2xl border-2 border-sky-400/60 bg-[#0b1222]/95 p-6 text-center shadow-2xl space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-bold tracking-widest text-sky-300">HD-2D EDITION</div>
              <div className="text-2xl font-black tracking-tight text-white">VECTORMON</div>
              <div className="text-[11px] text-slate-400">
                10 Towns · 42 Maps · 157 Bespoke Sprites · 14 3D Bosses
              </div>
            </div>
            <div className="space-y-2 text-sm font-bold">
              {uiSnap.hasExistingSave && (
                <button
                  type="button"
                  onClick={() => engine.continueGame()}
                  className={`w-full rounded-lg border px-4 py-2 cursor-pointer ${
                    uiSnap.titleCursor === 0
                      ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {uiSnap.titleCursor === 0 ? '▶ ' : ''}CONTINUE
                </button>
              )}
              <button
                type="button"
                onClick={() => engine.startNewGame()}
                className={`w-full rounded-lg border px-4 py-2 cursor-pointer ${
                  !uiSnap.hasExistingSave || uiSnap.titleCursor === 1
                    ? 'border-sky-300 bg-sky-500/25 text-white'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {!uiSnap.hasExistingSave || uiSnap.titleCursor === 1 ? '▶ ' : ''}NEW GAME
              </button>
            </div>
            <div className="text-[10px] text-slate-400">
              Enter / Space / Z to Start · H for Display Dock
            </div>
          </div>
        </div>
      )}

      {/* Dialog Overlay */}
      {activeScreen === 'dialog' && (
        <div
          className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 w-[min(680px,92vw)] rounded-xl border-2 border-slate-500 bg-[#0b1222]/96 px-4 py-3 shadow-2xl cursor-pointer"
          onClick={() => engine.pressButton('a')}
        >
          {uiSnap.dialog.speaker && (
            <div className="text-xs font-bold tracking-wide text-amber-300 mb-1">
              {uiSnap.dialog.speaker}
            </div>
          )}
          <div className="text-sm font-mono leading-relaxed text-slate-100 min-h-[42px]">
            {uiSnap.dialog.visibleText}
            {uiSnap.dialog.done && <span className="ml-2 text-rose-400">▼</span>}
          </div>
        </div>
      )}

      {/* Start Menu */}
      {activeScreen === 'menu' && (
        <div className="absolute top-16 right-4 z-30 w-44 rounded-xl border-2 border-slate-500 bg-[#0b1222]/96 p-2 shadow-2xl font-mono text-xs">
          {MENU_LABELS.map((lbl, i) => (
            <div
              key={lbl}
              className={`rounded-md px-2.5 py-1.5 font-bold ${
                uiSnap.menuState.menuCursor === i ? 'bg-sky-600 text-white' : 'text-slate-200'
              }`}
            >
              {uiSnap.menuState.menuCursor === i ? '▶ ' : '  '}
              {lbl}
            </div>
          ))}
          <div className="mt-1.5 border-t border-slate-700 pt-1 text-[10px] text-slate-400 px-1">
            A: Open · B/Esc: Close
          </div>
        </div>
      )}

      {/* Party Screen */}
      {activeScreen === 'party' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="w-[min(560px,94vw)] rounded-xl border-2 border-slate-500 bg-[#0b1222]/98 p-4 shadow-2xl font-mono text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <span className="font-bold text-amber-300">TEAM ({uiSnap.save.party.length}/6)</span>
              <span className="text-[10px] text-slate-400">A: Set Lead · B: Back</span>
            </div>
            {uiSnap.save.party.length === 0 ? (
              <div className="py-6 text-center text-slate-400">Visit Prof. Mon&apos;s Lab for a starter!</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {uiSnap.save.party.map((m, i) => {
                  const sp = VECTORMON_SPECIES_MAP[m.speciesId];
                  const pct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                  return (
                    <div
                      key={m.uid}
                      className={`rounded-lg border p-2.5 space-y-1 ${
                        uiSnap.menuState.partyCursor === i
                          ? 'border-sky-400 bg-sky-900/40'
                          : 'border-slate-700 bg-slate-900/90'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-white truncate">
                          {uiSnap.menuState.partyCursor === i ? '▶ ' : ''}
                          {m.nickname} {m.shiny ? '★' : ''}
                        </span>
                        <span className="text-slate-300">Lv.{m.level}</span>
                      </div>
                      <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct > 50 ? '#22c55e' : pct > 20 ? '#eab308' : '#ef4444',
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span style={{ color: sp ? ELEMENT_COLORS[sp.type] : '#94a3b8' }}>
                          {sp?.type ?? 'STRIKE'}
                        </span>
                        <span className="text-slate-300">
                          {m.hp}/{m.maxHp} HP
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bag & Shop */}
      {(activeScreen === 'bag' || activeScreen === 'shop') && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="w-[min(460px,92vw)] rounded-xl border-2 border-slate-500 bg-[#0b1222]/98 p-4 shadow-2xl font-mono text-xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <span className="font-bold text-amber-300">
                {activeScreen === 'shop' ? 'VECTOR MART' : 'BAG'}
              </span>
              <span className="font-bold text-emerald-300">${uiSnap.save.bag.money}</span>
            </div>
            {ITEM_ORDER.map((id, i) => {
              const item = VECTORMON_ITEMS[id];
              const isShop = activeScreen === 'shop';
              const cur = isShop ? uiSnap.menuState.shopCursor : uiSnap.menuState.bagCursor;
              const locked = isShop && uiSnap.save.badges.length < (item.minBadges ?? 0);
              return (
                <div
                  key={id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                    cur === i
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <span className={locked ? 'text-slate-500' : ''}>
                    {cur === i ? '▶ ' : '  '}
                    {item.name}
                  </span>
                  <span className="font-bold">
                    {isShop
                      ? locked
                        ? `${item.minBadges} BADGES`
                        : cur === i
                          ? `×${uiSnap.menuState.shopQty} = $${item.price * uiSnap.menuState.shopQty}`
                          : `$${item.price} (${uiSnap.save.bag[id]})`
                      : `x${uiSnap.save.bag[id]}`}
                  </span>
                </div>
              );
            })}
            <div className="border-t border-slate-700 pt-2 text-[10px] text-slate-400">
              {activeScreen === 'shop' ? '←/→ Qty · A Buy · B Exit' : 'A Use · B Back'}
            </div>
          </div>
        </div>
      )}

      {/* VectorDex (Zero-Spoiler Boss Vault compliant) */}
      {activeScreen === 'dex' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="w-[min(520px,94vw)] rounded-xl border-2 border-slate-500 bg-[#0b1222]/98 p-4 shadow-2xl font-mono text-xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <span className="font-bold text-sky-300">VECTORDEX</span>
              <span className="text-slate-300">
                Seen {uiSnap.save.seenDex.length} · Caught {uiSnap.save.caughtDex.length}/{VECTORMON_DEX.length}
              </span>
            </div>
            {uiSnap.menuState.dexDetailOpen ? (
              (() => {
                const sp = VECTORMON_DEX[uiSnap.menuState.dexSelected];
                if (!sp) return null;
                const seen = uiSnap.save.seenDex.includes(sp.id);
                return (
                  <div className="flex gap-4 items-center py-2">
                    <div className="w-24 h-24 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center">
                      {seen ? (
                        <PixelSpeciesCanvas species={sp} size={84} />
                      ) : (
                        <span className="text-2xl font-bold text-slate-600">?</span>
                      )}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="text-slate-400">NO.{String(sp.dexNo).padStart(3, '0')}</div>
                      <div className="text-base font-bold text-white">{seen ? sp.name : '???'}</div>
                      <div className="text-[11px]" style={{ color: seen ? ELEMENT_COLORS[sp.type] : '#64748b' }}>
                        {seen ? sp.type : 'UNKNOWN'}
                      </div>
                      {seen && (
                        <div className="text-[10px] text-slate-300">
                          HP {sp.baseHp} · ATK {sp.baseAtk} · DEF {sp.baseDef} · SPD {sp.baseSpd}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="space-y-1 max-h-[260px] overflow-hidden">
                {VECTORMON_DEX.slice(uiSnap.menuState.dexScroll, uiSnap.menuState.dexScroll + 9).map((sp, i) => {
                  const realIdx = uiSnap.menuState.dexScroll + i;
                  const seen = uiSnap.save.seenDex.includes(sp.id);
                  const caught = uiSnap.save.caughtDex.includes(sp.id);
                  const sel = realIdx === uiSnap.menuState.dexSelected;
                  return (
                    <div
                      key={sp.id}
                      className={`flex items-center justify-between rounded px-2.5 py-1 ${
                        sel ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      <span>
                        {sel ? '▶ ' : '  '}
                        {String(sp.dexNo).padStart(3, '0')} {seen ? sp.name : '???'}
                      </span>
                      <span className="text-[10px]">{caught ? '●' : seen ? '○' : '·'}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="border-t border-slate-700 pt-1.5 text-[10px] text-slate-400">
              ↑/↓ Scroll · A Details · B Back
            </div>
          </div>
        </div>
      )}

      {/* World Map */}
      {activeScreen === 'map' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/80 p-4">
          <div className="w-[min(560px,94vw)] rounded-xl border-2 border-slate-500 bg-[#0b1222]/98 p-4 shadow-2xl font-mono text-xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <span className="font-bold text-amber-300">WORLD MAP</span>
              <span className="text-[10px] text-slate-400">
                {uiSnap.waypoint.name ? `Waypoint: ${formatDirArrow(uiSnap.waypoint.direction)} ${uiSnap.waypoint.name}` : 'A: Select Node · B: Close'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[280px] overflow-y-auto">
              {WORLD_MAP_NODES.map((node, i) => {
                const isCur = node.mapId === uiSnap.mapId;
                const isSel = i === uiSnap.menuState.mapCursor;
                const visited =
                  uiSnap.save.visitedTowns.includes(node.mapId) ||
                  (uiSnap.save.visitedRoutes?.includes(node.mapId) ?? false);
                return (
                  <div
                    key={node.mapId}
                    className={`rounded border px-2 py-1.5 ${
                      isSel
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : isCur
                          ? 'border-sky-400 bg-sky-900/40 text-sky-100'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <div className="font-bold truncate">
                      {isCur ? '★ ' : isSel ? '▶ ' : ''}
                      {node.shortLabel}
                    </div>
                    <div className="text-[10px] text-slate-400">{visited ? 'Visited' : 'Unvisited'}</div>
                  </div>
                );
              })}
            </div>
            {uiSnap.menuState.mapActionOpen && (
              <div className="flex gap-2 border-t border-slate-700 pt-2">
                {uiSnap.menuState.mapActionOptions.map((opt, idx) => (
                  <div
                    key={opt}
                    className={`rounded px-2.5 py-1 font-bold ${
                      idx === uiSnap.menuState.mapActionCursor
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    {opt}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Trainer Card */}
      {activeScreen === 'card' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="w-[min(420px,92vw)] rounded-xl border-2 border-amber-400/70 bg-[#0b1222]/98 p-5 shadow-2xl font-mono text-xs space-y-3">
            <div className="text-base font-bold text-amber-300 border-b border-slate-700 pb-2">
              TRAINER CARD · {uiSnap.save.playerName}
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-200">
              <div>Money: ${uiSnap.save.bag.money}</div>
              <div>Badges: {uiSnap.save.badges.length}/10</div>
              <div>Caught: {uiSnap.save.caughtDex.length}/{VECTORMON_DEX.length}</div>
              <div>Wins: {uiSnap.save.battlesWon}</div>
              <div>Steps: {uiSnap.save.stepsTaken}</div>
              <div>Box: {uiSnap.save.box.length}</div>
            </div>
            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {VECTORMON_TOWNS.map((t) => {
                const earned = uiSnap.save.badges.includes(t.badgeId);
                return (
                  <div
                    key={t.badgeId}
                    className="h-8 rounded border flex items-center justify-center font-bold"
                    style={{
                      borderColor: earned ? t.badgeColor : '#334155',
                      backgroundColor: earned ? `${t.badgeColor}33` : '#0f172a',
                      color: earned ? t.badgeColor : '#475569',
                    }}
                  >
                    {t.index}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Options */}
      {activeScreen === 'options' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="w-[min(380px,92vw)] rounded-xl border-2 border-slate-500 bg-[#0b1222]/98 p-4 shadow-2xl font-mono text-xs space-y-2">
            <div className="font-bold text-sky-300 border-b border-slate-700 pb-2">OPTIONS</div>
            {[
              `Text Speed: ${(uiSnap.save.options?.textSpeed ?? 'mid').toUpperCase()}`,
              `Battle Anim: ${uiSnap.save.options?.battleAnim === false ? 'OFF' : 'ON'}`,
              `Low Encounters: ${uiSnap.save.options?.lowEncounters ? 'ON' : 'OFF'}`,
              'CLOSE',
            ].map((lbl, i) => (
              <div
                key={lbl}
                className={`rounded px-3 py-2 font-bold ${
                  uiSnap.menuState.optionsCursor === i
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-900 text-slate-300'
                }`}
              >
                {uiSnap.menuState.optionsCursor === i ? '▶ ' : '  '}
                {lbl}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PC Box */}
      {activeScreen === 'pc' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="w-[min(460px,92vw)] rounded-xl border-2 border-sky-400/70 bg-[#0b1222]/98 p-4 shadow-2xl font-mono text-xs space-y-2">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <span className="font-bold text-sky-300">
                VECTOR PC · {uiSnap.menuState.pcMode.toUpperCase()}
              </span>
              <span className="text-slate-400">
                Team {uiSnap.save.party.length}/6 · Box {uiSnap.save.box.length}
              </span>
            </div>
            {(uiSnap.menuState.pcMode === 'withdraw' ? uiSnap.save.box : uiSnap.save.party)
              .slice(0, 8)
              .map((m, i) => (
                <div
                  key={m.uid}
                  className={`flex items-center justify-between rounded px-2.5 py-1.5 ${
                    i === uiSnap.menuState.pcCursor
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  <span>
                    {i === uiSnap.menuState.pcCursor ? '▶ ' : '  '}
                    {m.nickname} Lv.{m.level}
                  </span>
                  <span>{m.hp}/{m.maxHp}</span>
                </div>
              ))}
            <div className="text-[10px] text-slate-400 pt-1">
              ←/→ Mode · ↑/↓ Select · A Move · B Exit
            </div>
          </div>
        </div>
      )}

      {/* Battle Overlay (hybrid 3D boss pedestal + bespoke portrait cards + tactical HUD) */}
      {activeScreen === 'battle' && uiSnap.battle && (
        <BattleOverlay
          battle={uiSnap.battle}
          bag={uiSnap.save.bag}
          party={uiSnap.save.party}
          tacticalHud={tacticalHud}
          onConfirm={() => engine.pressButton('a')}
        />
      )}

      {/* Hall of Fame */}
      {activeScreen === 'hall_of_fame' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14]/85 p-4">
          <div className="w-[min(460px,92vw)] rounded-xl border-2 border-amber-400 bg-[#0b1222]/98 p-6 text-center shadow-2xl space-y-3 font-mono">
            <div className="text-xl font-black text-amber-300">CHAMPION OF VECTOR REGION</div>
            <div className="text-xs text-slate-200">
              {uiSnap.save.badges.length}/10 Badges · {uiSnap.save.caughtDex.length} Caught · {uiSnap.save.battlesWon} Wins
            </div>
            <button
              type="button"
              onClick={() => engine.pressButton('a')}
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Continue Adventure
            </button>
          </div>
        </div>
      )}

      {/* Compact On-Screen Touch / Click Controls */}
      {activeScreen !== 'title' && !dockOpen && (
        <div className="absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-1.5">
          <div className="grid grid-cols-3 gap-0.5 w-[84px]">
            <div />
            <button type="button" aria-label="Up" {...renderBindDir('up')} className="h-7 rounded bg-[#0b1222]/85 border border-slate-700 text-[10px] font-bold text-slate-200 active:bg-sky-600 cursor-pointer">▲</button>
            <div />
            <button type="button" aria-label="Left" {...renderBindDir('left')} className="h-7 rounded bg-[#0b1222]/85 border border-slate-700 text-[10px] font-bold text-slate-200 active:bg-sky-600 cursor-pointer">◀</button>
            <button type="button" aria-label="Down" {...renderBindDir('down')} className="h-7 rounded bg-[#0b1222]/85 border border-slate-700 text-[10px] font-bold text-slate-200 active:bg-sky-600 cursor-pointer">▼</button>
            <button type="button" aria-label="Right" {...renderBindDir('right')} className="h-7 rounded bg-[#0b1222]/85 border border-slate-700 text-[10px] font-bold text-slate-200 active:bg-sky-600 cursor-pointer">▶</button>
          </div>
          <div className="flex flex-col gap-1 ml-1">
            <div className="flex gap-1">
              <button type="button" onClick={() => engine.pressButton('a')} className="w-8 h-8 rounded-full bg-rose-600/90 border border-rose-300/60 text-xs font-bold text-white cursor-pointer">A</button>
              <button type="button" onClick={() => engine.pressButton('b')} className="w-8 h-8 rounded-full bg-rose-800/90 border border-rose-400/50 text-xs font-bold text-white cursor-pointer">B</button>
            </div>
            <div className="flex gap-1">
              <button type="button" onClick={() => engine.pressButton('select')} className="px-2 py-0.5 rounded bg-[#0b1222]/90 border border-slate-700 text-[9px] font-bold text-slate-200 cursor-pointer">MAP</button>
              <button type="button" onClick={() => engine.pressButton('start')} className="px-2 py-0.5 rounded bg-[#0b1222]/90 border border-slate-700 text-[9px] font-bold text-slate-200 cursor-pointer">MENU</button>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible bottom display dock (H key toggles; solid rgba, zero backdrop-blur) */}
      <div className="absolute bottom-2 right-3 z-20 flex flex-col items-end max-w-[94vw]">
        <div className="flex items-center gap-1.5 mb-1">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0b1222]/92 px-2.5 py-1 text-[10px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            {dockOpen ? 'Hide Dock (H)' : 'Display (H)'}
          </button>
          <button
            type="button"
            onClick={onSwitchToClassic}
            className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-[#0b1222]/92 px-2.5 py-1 text-[10px] font-semibold text-sky-200 hover:bg-slate-800 cursor-pointer"
          >
            <Monitor className="w-3 h-3" />
            Classic 2D
          </button>
        </div>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-xl border border-slate-700 bg-[#0b1222]/96 px-3 py-2 shadow-2xl">
            <div className="flex items-center gap-1">
              {CAMERA_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCamOverride(c.id)}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                    camOverride === c.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="h-4 w-px bg-slate-700" />
            <div className="flex items-center gap-1">
              {TOD_OVERRIDE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTod(opt.id)}
                  className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                    tod === opt.id ? 'bg-indigo-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setStormActive((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                stormActive ? 'border-fuchsia-400/80 bg-fuchsia-500/25 text-fuchsia-100' : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <CloudLightning className="w-3 h-3" />
              Storm
            </button>
            <select
              aria-label="Color Grading LUT"
              value={lutId}
              onChange={(e) => setLutId(e.target.value as AccessibilityLutId)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-100 cursor-pointer"
            >
              {ACCESSIBILITY_LUT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>LUT: {opt.shortLabel}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={cycleTier}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-slate-700 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              {TIER_LABELS[tier]}
            </button>
            <button
              type="button"
              onClick={() => setTacticalHud((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                tacticalHud ? 'border-sky-400/80 bg-sky-500/20 text-sky-100' : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              <Swords className="w-3 h-3" />
              {tacticalHud ? 'Tactical ON' : 'Tactical OFF'}
            </button>
            <button
              type="button"
              onClick={() => setReducedFlashing((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                reducedFlashing ? 'border-amber-400/80 bg-amber-500/20 text-amber-100' : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <EyeOff className="w-3 h-3" />
              {reducedFlashing ? 'Calm FX' : 'Full FX'}
            </button>
            <button
              type="button"
              onClick={() => setCalmShake((v) => !v)}
              className={`rounded-md border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                calmShake ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-100' : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {calmShake ? 'Shake Off' : 'Shake On'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function CornerMinimap({ snap }: { snap: VectormonRenderSnapshot }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const map = snap.map;
    const w = c.width;
    const h = c.height;
    const sx = w / map.width;
    const sy = h / map.height;
    ctx.fillStyle = '#0a101f';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < map.height; r += 1) {
      for (let col = 0; col < map.width; col += 1) {
        const t = map.tiles[r]?.[col];
        if (!t) continue;
        if (t === 'path' || t === 'bridge' || t === 'rug') ctx.fillStyle = '#eab308';
        else if (t === 'water') ctx.fillStyle = '#0284c7';
        else if (t === 'lava') ctx.fillStyle = '#ea580c';
        else if (t.startsWith('roof_')) ctx.fillStyle = '#f87171';
        else if (t === 'door') ctx.fillStyle = '#facc15';
        else if (t === 'tall_grass') ctx.fillStyle = '#166534';
        else if (t === 'wall' || t === 'rock' || t === 'tree' || t === 'pine') ctx.fillStyle = '#1e293b';
        else ctx.fillStyle = '#334155';
        ctx.fillRect(Math.floor(col * sx), Math.floor(r * sy), Math.ceil(sx), Math.ceil(sy));
      }
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(
      Math.floor(snap.player.x * sx - 1.5),
      Math.floor(snap.player.y * sy - 1.5),
      4,
      4,
    );
  }, [snap.map, snap.player.x, snap.player.y]);

  return (
    <div className="absolute top-12 right-3 z-20 hidden sm:block rounded-lg border border-slate-600 bg-[#0b1222]/90 p-1 shadow-lg pointer-events-none">
      <canvas ref={ref} width={88} height={72} className="block [image-rendering:pixelated]" />
    </div>
  );
}

function PixelSpeciesCanvas({
  species,
  size = 96,
  shiny = false,
  facing = 1,
  portrait = false,
}: {
  species: VectormonSpecies;
  size?: number;
  shiny?: boolean;
  facing?: 1 | -1;
  portrait?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    if (portrait) {
      drawBattlePortraitCard(ctx, species, 2, 2, size - 4, shiny, 0, species.accentHex || '#38bdf8');
      return;
    }
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2 + 4);
    ctx.scale(facing, 1);
    drawVectormonSpriteV2(ctx, species, 0, 0, size / 72, false, shiny, 0);
    ctx.restore();
  }, [species, size, shiny, facing, portrait]);

  return <canvas ref={ref} width={size} height={size} className="block [image-rendering:pixelated]" />;
}

function BattleOverlay({
  battle,
  bag,
  party,
  tacticalHud,
  onConfirm,
}: {
  battle: VectormonBattleSnapshot;
  bag: VectormonRenderSnapshot['save']['bag'];
  party: VectormonRenderSnapshot['save']['party'];
  tacticalHud: boolean;
  onConfirm: () => void;
}) {
  const enemySp = VECTORMON_SPECIES_MAP[battle.enemyLead.speciesId];
  const playerSp = VECTORMON_SPECIES_MAP[battle.playerLead.speciesId];
  const is3dBoss = Boolean(enemySp && matchFinale3DBossId(enemySp.id, enemySp.name));
  const enemyPct = Math.max(0, Math.min(100, (battle.displayEnemyHp / Math.max(1, battle.enemyLead.maxHp)) * 100));
  const playerPct = Math.max(0, Math.min(100, (battle.displayPlayerHp / Math.max(1, battle.playerLead.maxHp)) * 100));
  const chargePips = Math.min(MAX_CHARGE_PIPS, 1 + Math.floor((1 - enemyPct / 100) * 4));
  const broken = enemyPct < 35;

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-4 bg-[#07101f]/25 pointer-events-auto">
      {/* Top Enemy Status + Sprite/Portrait (3D Flagship bosses render right on the WebGL2 pedestal!) */}
      <div className="flex items-start justify-between gap-4 max-w-[780px] w-full mx-auto pt-6">
        <div className="w-[270px] rounded-xl border-2 border-slate-500 bg-[#0b1222]/96 px-3.5 py-2.5 font-mono text-xs shadow-2xl space-y-1.5">
          <div className="flex items-center justify-between font-bold">
            <span className="text-white truncate">
              {battle.enemyLead.nickname} {battle.enemyLead.shiny ? '★' : ''}
            </span>
            <span className="text-amber-300">Lv.{battle.enemyLead.level}</span>
          </div>
          <div className="h-2.5 rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${enemyPct}%`,
                backgroundColor: enemyPct > 50 ? '#22c55e' : enemyPct > 20 ? '#eab308' : '#ef4444',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-300">
            <span>
              {is3dBoss ? '3D BOSS · ' : ''}
              {battle.isGymLeader ? `GYM: ${battle.trainerName}` : battle.isTrainer ? battle.trainerName : 'WILD'}
            </span>
            <span>{Math.max(0, Math.round(battle.displayEnemyHp))}/{battle.enemyLead.maxHp}</span>
          </div>
          {tacticalHud && broken && (
            <div className="text-[10px] font-bold text-amber-300">
              SHIELD BREAK ({BROKEN_DAMAGE_MULTIPLIER.toFixed(1)}× DMG)
            </div>
          )}
        </div>

        {enemySp && (!is3dBoss || battle.phase === 'intro') && (
          <div
            className="flex flex-col items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1222]/75 p-2"
            style={{
              opacity: battle.enemyAlpha,
              transform: `translate(${-battle.enemyLunge * 22}px, ${battle.enemyFaintDrop * 26}px)`,
            }}
          >
            <PixelSpeciesCanvas
              species={enemySp}
              size={112}
              shiny={Boolean(battle.enemyLead.shiny)}
              facing={1}
              portrait={battle.phase === 'intro'}
            />
          </div>
        )}
      </div>

      {/* Bottom Player Sprite + Status + Command Box */}
      <div className="max-w-[780px] w-full mx-auto space-y-2.5 pb-10">
        <div className="flex items-end justify-between gap-4">
          {playerSp && (
            <div
              className="rounded-xl border border-slate-700/80 bg-[#0b1222]/60 p-2"
              style={{
                opacity: battle.playerAlpha,
                transform: `translateX(${battle.playerLunge * 22}px)`,
              }}
            >
              <PixelSpeciesCanvas species={playerSp} size={100} shiny={Boolean(battle.playerLead.shiny)} facing={-1} />
            </div>
          )}

          <div className="w-[270px] rounded-xl border-2 border-slate-500 bg-[#0b1222]/96 px-3.5 py-2.5 font-mono text-xs shadow-2xl space-y-1.5">
            <div className="flex items-center justify-between font-bold">
              <span className="text-white truncate">
                {battle.playerLead.nickname} {battle.playerLead.shiny ? '★' : ''}
              </span>
              <span className="text-sky-300">Lv.{battle.playerLead.level}</span>
            </div>
            <div className="h-2.5 rounded bg-slate-800 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${playerPct}%`,
                  backgroundColor: playerPct > 50 ? '#22c55e' : playerPct > 20 ? '#eab308' : '#ef4444',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-300">
              <span>{battle.playerLead.status ?? 'OK'}</span>
              <span>{Math.max(0, Math.round(battle.displayPlayerHp))}/{battle.playerLead.maxHp}</span>
            </div>
            {tacticalHud && (
              <div className="flex items-center gap-1 pt-0.5">
                <span className="text-[9px] text-slate-400 mr-1">CHARGE</span>
                {Array.from({ length: MAX_CHARGE_PIPS }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-2 w-4 rounded-sm ${i < chargePips ? 'bg-sky-400' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          className="rounded-xl border-2 border-slate-500 bg-[#0b1222]/97 p-3 shadow-2xl font-mono text-xs"
          onClick={battle.phase === 'message' ? onConfirm : undefined}
        >
          {battle.phase === 'menu' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BATTLE_MENU_LABELS.map((lbl, i) => (
                <div
                  key={lbl}
                  className={`rounded-lg border px-3 py-2 text-center font-bold ${
                    battle.cursor === i ? 'border-amber-300 bg-amber-400/20 text-amber-100' : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {battle.cursor === i ? '▶ ' : ''}
                  {lbl}
                </div>
              ))}
            </div>
          )}

          {battle.phase === 'moves' && (
            <div className="grid grid-cols-2 gap-2">
              {battle.playerLead.moves.map((slot, i) => {
                const mv = VECTORMON_MOVES[slot.moveId];
                return (
                  <div
                    key={`${slot.moveId}_${i}`}
                    className={`rounded-lg border px-3 py-1.5 flex items-center justify-between ${
                      battle.moveCursor === i ? 'border-sky-400 bg-sky-600/30 text-white' : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    <span className="font-bold truncate">{battle.moveCursor === i ? '▶ ' : ''}{mv?.name ?? slot.moveId}</span>
                    <span className="text-[10px] text-slate-300 ml-2">{slot.pp}/{slot.maxPp}</span>
                  </div>
                );
              })}
            </div>
          )}

          {battle.phase === 'bag' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {ITEM_ORDER.map((id, i) => (
                <div
                  key={id}
                  className={`rounded border px-2.5 py-1.5 flex items-center justify-between ${
                    battle.bagCursor === i ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <span>{VECTORMON_ITEMS[id].shortName}</span>
                  <span>x{bag[id]}</span>
                </div>
              ))}
            </div>
          )}

          {battle.phase === 'party' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {party.map((m, i) => (
                <div
                  key={m.uid}
                  className={`rounded border px-2.5 py-1.5 flex items-center justify-between ${
                    battle.partyCursor === i ? 'border-sky-400 bg-sky-600/30 text-white' : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <span className="truncate">{m.nickname}</span>
                  <span>{m.hp}/{m.maxHp}</span>
                </div>
              ))}
            </div>
          )}

          {(battle.phase === 'message' || battle.phase === 'intro' || battle.phase === 'anim' || battle.phase === 'end') && (
            <div className="min-h-[36px] flex items-center justify-between text-slate-100">
              <span>{battle.messageText || 'Battle in progress...'}</span>
              {battle.phase === 'message' && <span className="text-rose-400 font-bold ml-3">▼</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default VectormonHd2dViewport;
