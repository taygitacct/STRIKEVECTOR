/**
 * Project G-COMMAND (Mobile Suit Command) — Two-Layer 3D-HD PBR Arenas
 * (`src/render3d/gundam/gundamArenas.ts`)
 *
 * Implements the locked **Two-Layer Scale Architecture** (`docs/GUNDAM-MODE-RD.md` §10):
 * - **Layer 1 (`tacticalLayer`)**: Crisp playable arena (`0.72–0.90km` UC starter sectors;
 *   scales smoothly to `4.0km` future battles) with procedural `CanvasTexture` PBR ground
 *   maps, multi-part obstacles, Alloy/Fuel nodes, tactical Relay beacons, Airlock portals,
 *   and Minovsky/Solar-Ray/Debris hazard volumes.
 * - **Layer 2 (`astronomicalLayer`)**: Monumental outer vista layer providing unmistakable
 *   anime scale without hurting depth precision or RTS readability:
 *   - **Side 7 (`oneill_colony`)**: Rotating O'Neill Cylinder inner shell (sunlit window
 *     strips, curved parkland & city blocks arching overhead), starfield, sister colony.
 *   - **Battle of Loum (`zero_g_space`)**: Curved glowing Earth limb (Rayleigh blue rim),
 *     looming O'Neill colony silhouette (advances subtly with `phaseProgress01`), starfield
 *     with spectral tints, and outer `InstancedMesh` asteroid belt.
 *   - **Operation Odessa (`earth_gravity`)**: Layered sunlit mining steppe canyon ring
 *     surrounding the full horizon, drifting cloud deck, and warm atmospheric haze.
 *
 * Studio Lighting:
 * - Warm directional sun key light (`castShadow = !isSoftwareGl`, tight ortho frustum)
 * - Cool sky/ground `HemisphereLight` fill + crisp rim backlight + horizon-matched `FogExp2`
 * - Mandatory `RoomEnvironment` PMREM map via `attachArenaEnvironment(renderer, scene)`
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  GundamObstacleDef,
  GundamScenarioDef,
  GundamTheaterId,
} from '../../gundam/gundamTypes.ts';

export interface ArenaLayerMetrics {
  readonly theaterId: GundamTheaterId;
  readonly tacticalExtentX: number;
  readonly tacticalExtentZ: number;
  readonly groundSkirtScale: number;
  readonly landmarkRadiusM: number;
  readonly landmarkStartZ: number;
  readonly landmarkEndZ: number;
  readonly shadowFrustumHalfM: number;
  readonly fogDensity: number;
}

export interface GundamArenaBuildOptions {
  readonly isSoftwareGl?: boolean;
  readonly reducedFlashing?: boolean;
  /** Optional WebGLRenderer to compute max anisotropy and attach RoomEnvironment PMREM. */
  readonly renderer?: THREE.WebGLRenderer;
  /** Optional Scene to bind background, fog, and environment map automatically. */
  readonly scene?: THREE.Scene;
}

export interface GundamArenaHandle {
  readonly scenarioId: string;
  readonly theaterId: GundamTheaterId;
  readonly root: THREE.Group;
  readonly tacticalLayer: THREE.Group;
  readonly astronomicalLayer: THREE.Group;
  readonly obstacleGroup: THREE.Group;
  readonly resourceGroup: THREE.Group;
  readonly relayGroup: THREE.Group;
  readonly portalGroup: THREE.Group;
  readonly hazardGroup: THREE.Group;
  readonly lightingGroup: THREE.Group;
  readonly keyLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly rimLight: THREE.DirectionalLight;
  readonly metrics: ArenaLayerMetrics;
  /** Optional obstacle meshes keyed by `obs.id` so destructibles can hide/crumble live. */
  readonly obstacleMeshes: Map<string, THREE.Group>;
  /** Update ambient rotations, beacon rings, hazard timing, and Two-Layer landmark loom (`phaseProgress01: 0..1`). */
  readonly update: (
    dt: number,
    elapsedSec: number,
    phaseProgress01: number,
    reducedFlashing?: boolean,
    hazardElapsedSec?: number,
  ) => void;
  /** Release all owned geometries, materials, procedural textures, and PMREM target. */
  readonly dispose: () => void;
}

export const ARENA_TEXTURE_PALETTES: Readonly<
  Record<
    GundamTheaterId,
    {
      readonly groundBase: string;
      readonly groundAccent: string;
      readonly gridLine: string;
      readonly obstaclePrimary: string;
      readonly obstacleSecondary: string;
      readonly fogHex: string;
      readonly hemiSky: string;
      readonly hemiGround: string;
    }
  >
> = {
  oneill_colony: {
    groundBase: '#456847',
    groundAccent: '#586778',
    gridLine: 'rgba(180,225,255,0.22)',
    obstaclePrimary: '#c6cfd8',
    obstacleSecondary: '#47596e',
    fogHex: '#6c8eb5',
    hemiSky: '#a8d1ff',
    hemiGround: '#3d523d',
  },
  zero_g_space: {
    groundBase: '#0b1424',
    groundAccent: '#13243e',
    gridLine: 'rgba(92,188,255,0.32)',
    obstaclePrimary: '#5e6066',
    obstacleSecondary: '#3b3e47',
    fogHex: '#060c18',
    hemiSky: '#7aa5e8',
    hemiGround: '#101828',
  },
  earth_gravity: {
    groundBase: '#8f7958',
    groundAccent: '#6b5a42',
    gridLine: 'rgba(255,235,190,0.16)',
    obstaclePrimary: '#7d6b54',
    obstacleSecondary: '#52463a',
    fogHex: '#bfa984',
    hemiSky: '#a9c7e6',
    hemiGround: '#5d4a34',
  },
};

/** Pure helper: compute deterministic Two-Layer Scale bounds and fog settings for any scenario. */
export function resolveArenaLayerMetrics(scenario: GundamScenarioDef): ArenaLayerMetrics {
  const tx = scenario.halfWidthM * 2;
  const tz = scenario.halfDepthM * 2;
  const diag = Math.max(tx, tz);
  if (scenario.theaterId === 'zero_g_space') {
    return {
      theaterId: 'zero_g_space',
      tacticalExtentX: tx,
      tacticalExtentZ: tz,
      groundSkirtScale: 3.2,
      landmarkRadiusM: diag * 1.45,
      landmarkStartZ: -diag * 1.55,
      landmarkEndZ: -diag * 1.05,
      shadowFrustumHalfM: Math.min(480, diag * 0.55),
      fogDensity: 0.00038,
    };
  }
  if (scenario.theaterId === 'oneill_colony') {
    return {
      theaterId: 'oneill_colony',
      tacticalExtentX: tx,
      tacticalExtentZ: tz,
      groundSkirtScale: 3.4,
      landmarkRadiusM: Math.max(580, tz * 1.42),
      landmarkStartZ: -diag * 1.3,
      landmarkEndZ: -diag * 0.9,
      shadowFrustumHalfM: Math.min(440, diag * 0.54),
      fogDensity: 0.00072,
    };
  }
  return {
    theaterId: 'earth_gravity',
    tacticalExtentX: tx,
    tacticalExtentZ: tz,
    groundSkirtScale: 4.0,
    landmarkRadiusM: diag * 1.18,
    landmarkStartZ: -diag * 1.2,
    landmarkEndZ: -diag * 1.2,
    shadowFrustumHalfM: Math.min(450, diag * 0.55),
    fogDensity: 0.00088,
  };
}

/** Pure helper: interpolate dynamic outer landmark Z/approach position with scenario progress (`0..1`). */
export function computeLandmarkLoomFactor(
  metrics: ArenaLayerMetrics,
  phaseProgress01: number,
): number {
  const t = Math.max(0, Math.min(1, phaseProgress01));
  // Smooth ease-in-out approach (e.g. looming Axis / sister colony during late battle)
  const eased = t * t * (3 - 2 * t);
  return metrics.landmarkStartZ + (metrics.landmarkEndZ - metrics.landmarkStartZ) * eased;
}

/** Safe deterministic PRNG for arena scatter props (no Math.random() flicker). */
function makeSeededRand(seed: number): () => number {
  let s = seed >>> 0 || 0x1337beef;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Generate a procedural CanvasTexture ground albedo map (returns null gracefully in Node tests). */
function createGroundTexture(
  theaterId: GundamTheaterId,
  anisotropy: number,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pal = ARENA_TEXTURE_PALETTES[theaterId];
  ctx.fillStyle = pal.groundBase;
  ctx.fillRect(0, 0, 512, 512);

  const rand = makeSeededRand(theaterId.length * 919);
  if (theaterId === 'earth_gravity') {
    // Stratified mining steppe patches & subtle dune striations
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(90,72,48,0.16)' : 'rgba(182,158,118,0.12)';
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillRect(x, y, 16 + rand() * 64, 4 + rand() * 14);
    }
  } else if (theaterId === 'oneill_colony') {
    // Lush parkland grass tufts + paved urban quadrant lines
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(104,152,88,0.2)' : 'rgba(42,74,48,0.18)';
      ctx.fillRect(rand() * 512, rand() * 512, 8 + rand() * 20, 8 + rand() * 20);
    }
  } else {
    // Crisp deep-space radar plate shading
    ctx.fillStyle = pal.groundAccent;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillRect(256, 256, 256, 256);
  }

  // Crisp subtle tactical grid lines (helps RTS spatial readability!)
  ctx.strokeStyle = pal.gridLine;
  ctx.lineWidth = theaterId === 'zero_g_space' ? 2.5 : 1.5;
  for (let p = 0; p <= 512; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(theaterId === 'zero_g_space' ? 14 : 10, theaterId === 'zero_g_space' ? 10 : 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Generate a procedural studio sky gradient dome texture (null in Node). */
function createSkyGradientTexture(topHex: string, bottomHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.52, bottomHex);
  grad.addColorStop(1.0, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Attach mandatory Three.js `RoomEnvironment` PMREM reflections onto a scene.
 * Safe across GPU and software WebGL (`0.04` blur).
 */
export function attachArenaEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const rt = pmrem.fromScene(room, 0.04);
  scene.environment = rt.texture;
  room.dispose();
  pmrem.dispose();
  return rt;
}

function buildCompositeObstacle(
  obs: GundamObstacleDef,
  primaryMat: THREE.MeshStandardMaterial,
  secondaryMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  windowGlowMat: THREE.MeshStandardMaterial,
  theaterId: GundamTheaterId,
  rand: () => number,
): THREE.Group {
  const g = new THREE.Group();
  g.name = `obstacle_${obs.id}`;
  g.position.set(obs.x, obs.y, obs.z);

  const track = (mesh: THREE.Mesh) => {
    mesh.castShadow = theaterId !== 'zero_g_space';
    mesh.receiveShadow = true;
    mesh.userData.ownsGeometry = true;
    g.add(mesh);
    return mesh;
  };

  if (obs.shape === 'asteroid') {
    const r = obs.radiusOrHalfW;
    // Cratered faceted rocky boulder composite (3 layered overlapping rock shards)
    const core = track(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), primaryMat));
    core.scale.set(1.0, Math.max(0.55, obs.heightM / (r * 2)), 0.92 + rand() * 0.16);
    core.position.y = theaterId === 'zero_g_space' ? 0 : obs.heightM * 0.42;
    core.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * 0.5);

    const shardA = track(new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.58, 0), secondaryMat));
    shardA.position.set(r * 0.52, core.position.y + r * 0.22, -r * 0.34);
    shardA.rotation.set(rand(), rand(), rand());

    const shardB = track(new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.44, 0), secondaryMat));
    shardB.position.set(-r * 0.48, core.position.y - r * 0.18, r * 0.42);
    shardB.rotation.set(rand(), rand(), rand());
  } else if (obs.shape === 'cylinder') {
    const r = obs.radiusOrHalfW;
    const h = obs.heightM;
    // Stepped industrial silo / flat-topped mesa with beveled collar ring
    const base = track(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, h * 0.92, 16), primaryMat));
    base.position.y = h * 0.46;
    const cap = track(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.96, h * 0.1, 16), secondaryMat));
    cap.position.y = h * 0.95;
    if (obs.destructible) {
      const band = track(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, h * 0.08, 16), accentMat));
      band.position.y = h * 0.66;
    }
  } else {
    // Box: colony bulkhead wall, residential tower, or mining ridge
    const w = obs.radiusOrHalfW * 2;
    const d = obs.halfD * 2;
    const h = obs.heightM;
    const body = track(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), primaryMat));
    body.position.y = h * 0.5;
    const crown = track(new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, Math.max(1.2, h * 0.08), d * 1.04), secondaryMat));
    crown.position.y = h - Math.max(0.6, h * 0.04);

    if (obs.destructible && theaterId === 'oneill_colony') {
      // Illuminated residential window bands & rooftop HVAC block
      for (const fy of [0.32, 0.56, 0.78]) {
        const strip = track(new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 1.4, d + 0.35), windowGlowMat));
        strip.position.y = h * fy;
        strip.castShadow = false;
      }
      const hvac = track(new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 2.8, d * 0.42), secondaryMat));
      hvac.position.set(w * 0.16, h + 1.4, -d * 0.12);
    } else if (!obs.destructible && theaterId === 'oneill_colony') {
      // Heavy steel colony bulkhead ribbing
      const rib = track(new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, h * 0.18, d * 0.92), accentMat));
      rib.position.y = h * 0.85;
    }
  }
  return g;
}

/** Build a complete Two-Layer 3D-HD PBR arena for any `GundamScenarioDef`. */
export function buildGundamArena(
  scenario: GundamScenarioDef,
  opts: GundamArenaBuildOptions = {},
): GundamArenaHandle {
  const isSoftwareGl = opts.isSoftwareGl ?? false;
  const metrics = resolveArenaLayerMetrics(scenario);
  const pal = ARENA_TEXTURE_PALETTES[scenario.theaterId];
  const rand = makeSeededRand(
    scenario.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7),
  );

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];
  let pmremTarget: THREE.WebGLRenderTarget | null = null;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const anisotropy = opts.renderer ? opts.renderer.capabilities.getMaxAnisotropy() : 1;

  const root = new THREE.Group();
  root.name = `gundam_arena_${scenario.id}`;
  const tacticalLayer = new THREE.Group();
  tacticalLayer.name = 'arena_layer_tactical';
  const astronomicalLayer = new THREE.Group();
  astronomicalLayer.name = 'arena_layer_astronomical';
  root.add(tacticalLayer, astronomicalLayer);

  const obstacleGroup = new THREE.Group();
  obstacleGroup.name = 'arena_obstacles';
  const resourceGroup = new THREE.Group();
  resourceGroup.name = 'arena_resources';
  const relayGroup = new THREE.Group();
  relayGroup.name = 'arena_relays';
  const portalGroup = new THREE.Group();
  portalGroup.name = 'arena_portals';
  const hazardGroup = new THREE.Group();
  hazardGroup.name = 'arena_hazards';
  const lightingGroup = new THREE.Group();
  lightingGroup.name = 'arena_lights';
  tacticalLayer.add(obstacleGroup, resourceGroup, relayGroup, portalGroup, hazardGroup);
  root.add(lightingGroup);

  // ── 1. Studio 3-Point Warm/Cool Lighting Rig & Horizon Fog ────────────────
  const keyLight = new THREE.DirectionalLight(scenario.skyPreset.keyLightColor, 2.25);
  keyLight.position.set(220, 340, 180);
  keyLight.castShadow = !isSoftwareGl && scenario.theaterId !== 'zero_g_space';
  if (keyLight.castShadow) {
    const f = metrics.shadowFrustumHalfM;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -f;
    keyLight.shadow.camera.right = f;
    keyLight.shadow.camera.top = f;
    keyLight.shadow.camera.bottom = -f;
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 1100;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  const hemiLight = new THREE.HemisphereLight(pal.hemiSky, pal.hemiGround, 0.92);
  const rimLight = new THREE.DirectionalLight('#9cc6ff', 0.85);
  rimLight.position.set(-240, 150, -260);
  lightingGroup.add(keyLight, hemiLight, rimLight);

  if (opts.scene) {
    opts.scene.background = new THREE.Color(pal.fogHex);
    opts.scene.fog = new THREE.FogExp2(pal.fogHex, metrics.fogDensity);
    if (opts.renderer) {
      pmremTarget = attachArenaEnvironment(opts.renderer, opts.scene);
    }
  }

  // ── 2. Shared PBR Arena Materials (>= 0.25 Roughness Contrast) ────────────
  const groundTex = createGroundTexture(scenario.theaterId, anisotropy);
  if (groundTex) ownedTexs.push(groundTex);

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: groundTex ? '#ffffff' : pal.groundBase,
      ...(groundTex ? { map: groundTex } : {}),
      roughness: scenario.theaterId === 'zero_g_space' ? 0.55 : 0.92,
      metalness: scenario.theaterId === 'zero_g_space' ? 0.45 : 0.04,
      transparent: scenario.theaterId === 'zero_g_space',
      opacity: scenario.theaterId === 'zero_g_space' ? 0.28 : 1.0,
      depthWrite: scenario.theaterId !== 'zero_g_space',
    }),
  );
  const extDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#465466',
      roughness: 0.48,
      metalness: 0.62,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const obsPrimaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.obstaclePrimary,
      roughness: scenario.theaterId === 'earth_gravity' ? 0.92 : 0.72,
      metalness: scenario.theaterId === 'earth_gravity' ? 0.05 : 0.22,
    }),
  );
  const obsSecondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.obstacleSecondary,
      roughness: 0.42,
      metalness: 0.58,
    }),
  );
  const obsAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d98a2b',
      roughness: 0.36,
      metalness: 0.45,
    }),
  );
  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffe9b0',
      emissive: '#ffcf70',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.2,
    }),
  );
  const alloyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5be7ff',
      emissive: '#1488b8',
      emissiveIntensity: 0.55,
      roughness: 0.24,
      metalness: 0.75,
    }),
  );
  const fuelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffc64f',
      emissive: '#b86814',
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.62,
    }),
  );
  const relayRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7ef9b0',
      emissive: '#22c55e',
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.35,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  // Extended terrain plane fading smoothly into horizon fog (never a floating box!)
  const groundW = metrics.tacticalExtentX * metrics.groundSkirtScale;
  const groundD = metrics.tacticalExtentZ * metrics.groundSkirtScale;
  const groundPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(groundW, groundD)), groundMat);
  groundPlane.rotation.x = -Math.PI * 0.5;
  groundPlane.position.y = scenario.theaterId === 'zero_g_space' ? -0.5 : 0;
  groundPlane.receiveShadow = scenario.theaterId !== 'zero_g_space';
  tacticalLayer.add(groundPlane);

  // Side 7 exterior dockyard metal deck overlay east of the bulkhead divider X plane
  if (scenario.theaterId === 'oneill_colony' && scenario.portals.length > 0) {
    const divX = scenario.portals[0].x;
    const dockW = scenario.halfWidthM - divX + 260;
    const dockPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(dockW, metrics.tacticalExtentZ * 1.4)),
      extDeckMat,
    );
    dockPlane.rotation.x = -Math.PI * 0.5;
    dockPlane.position.set(divX + dockW * 0.5, 0.08, 0);
    dockPlane.receiveShadow = true;
    tacticalLayer.add(dockPlane);
  }

  // ── 3. Obstacles, Resource Nodes, Relays, Airlock Portals & Hazards ───────
  const obstacleMeshes = new Map<string, THREE.Group>();
  for (const obs of scenario.obstacles) {
    const meshGroup = buildCompositeObstacle(
      obs,
      obsPrimaryMat,
      obsSecondaryMat,
      obsAccentMat,
      windowGlowMat,
      scenario.theaterId,
      rand,
    );
    obstacleGroup.add(meshGroup);
    obstacleMeshes.set(obs.id, meshGroup);
  }

  for (const node of scenario.resourceNodes) {
    const ng = new THREE.Group();
    ng.name = `resource_${node.id}`;
    ng.position.set(node.x, node.y, node.z);
    const mat = node.kind === 'alloy' ? alloyMat : fuelMat;
    // Base pad resting at y = 0 + 3 angled mineral crystals / fuel tanks
    const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(node.radiusM * 0.9, node.radiusM, 1.2, 12)), obsSecondaryMat);
    pad.position.y = 0.6;
    pad.receiveShadow = true;
    ng.add(pad);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.3;
      const crystal = new THREE.Mesh(
        trackGeo(node.kind === 'alloy' ? new THREE.OctahedronGeometry(node.radiusM * 0.38, 0) : new THREE.CylinderGeometry(node.radiusM * 0.22, node.radiusM * 0.22, node.radiusM * 0.95, 10)),
        mat,
      );
      crystal.position.set(Math.cos(ang) * node.radiusM * 0.38, node.radiusM * 0.55, Math.sin(ang) * node.radiusM * 0.38);
      crystal.rotation.set(0.18 * (i - 1), ang, 0.14);
      crystal.castShadow = true;
      ng.add(crystal);
    }
    resourceGroup.add(ng);
  }

  for (const relay of scenario.relays) {
    const rg = new THREE.Group();
    rg.name = `relay_${relay.id}`;
    rg.position.set(relay.x, relay.y, relay.z);
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(relay.captureRadiusM * 0.86, relay.captureRadiusM, 36)),
      relayRingMat,
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.24;
    rg.add(ring);

    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 1.8, 22, 10)), obsSecondaryMat);
    mast.position.y = 11;
    mast.castShadow = true;
    rg.add(mast);
    const dish = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.2, 0.45, 8, 16)), relayRingMat);
    dish.position.y = 22.5;
    dish.rotation.x = Math.PI * 0.5;
    rg.add(dish);
    relayGroup.add(rg);
  }

  const portalFieldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#5ce1ff',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  for (const p of scenario.portals) {
    const pg = new THREE.Group();
    pg.name = `portal_${p.id}`;
    pg.position.set(p.x, p.y, p.z);
    pg.rotation.y = p.headingRad;
    // Giant MS-sized airlock frame opening (`radiusM * 2` wide × `36m` tall)
    const archW = p.radiusM * 2;
    const archH = 36;
    const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, archH, 4.5)), obsAccentMat);
    frameL.position.set(0, archH * 0.5, -archW * 0.5);
    const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, archH, 4.5)), obsAccentMat);
    frameR.position.set(0, archH * 0.5, archW * 0.5);
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 3.6, archW + 6)), obsSecondaryMat);
    lintel.position.set(0, archH + 1.8, 0);
    const field = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(archW, archH)), portalFieldMat);
    field.rotation.y = Math.PI * 0.5;
    field.position.y = archH * 0.5;
    pg.add(frameL, frameR, lintel, field);
    portalGroup.add(pg);
  }

  // Hazard volumes (Minovsky clouds, Solar Ray corridor strips, Debris fields)
  const driftGroups: THREE.InstancedMesh[] = [];
  const solarWarnMats: THREE.MeshBasicMaterial[] = [];
  const solarSweepBeams: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; halfW: number }[] = [];
  const dustMeshes: THREE.InstancedMesh[] = [];
  const dustMats: THREE.MeshBasicMaterial[] = [];
  for (const hz of scenario.hazards) {
    const hg = new THREE.Group();
    hg.name = `hazard_${hz.id}`;
    hg.position.set(hz.x, 0, hz.z);
    if (hz.kind === 'minovsky_fog') {
      const fogMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: scenario.theaterId === 'earth_gravity' ? '#d4b483' : '#b894ff',
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const dome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(hz.halfW * 0.92, hz.halfW, 42, 24, 1, true)), fogMat);
      dome.scale.set(1, 1, hz.halfD / Math.max(1, hz.halfW));
      dome.position.y = 18;
      hg.add(dome);
    } else if (hz.kind === 'solar_ray_corridor') {
      const warnMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#f59e0b',
          transparent: true,
          opacity: 0.1,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      solarWarnMats.push(warnMat);
      const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(hz.halfW * 2, hz.halfD * 2)), warnMat);
      strip.rotation.x = -Math.PI * 0.5;
      strip.position.y = 0.25;
      hg.add(strip);

      // Sweeping ambient non-lethal broadside flair cylinder
      const beamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#7dd3fc',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5, 5, hz.halfW * 2, 12, 1, true)), beamMat);
      beam.rotation.z = Math.PI * 0.5;
      beam.position.y = 10;
      hg.add(beam);
      solarSweepBeams.push({ mesh: beam, mat: beamMat, halfW: hz.halfW });
    } else {
      // Drifting debris / hull-breach spark fragments via single InstancedMesh draw call
      const count = 28;
      const fragGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.9, 1.4));
      const inst = new THREE.InstancedMesh(fragGeo, obsSecondaryMat, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        dummy.position.set(
          (rand() - 0.5) * hz.halfW * 2,
          6 + rand() * 24,
          (rand() - 0.5) * hz.halfD * 2,
        );
        dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
        const sc = 0.65 + rand() * 0.85;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      hg.add(inst);
      driftGroups.push(inst);
    }
    hazardGroup.add(hg);
  }

  // Operation Odessa ambient ochre steppe dust drift (single InstancedMesh)
  if (scenario.theaterId === 'earth_gravity') {
    const dustCount = 26;
    const dustGeo = trackGeo(new THREE.PlaneGeometry(24, 10));
    const dustMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#cbb289',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dustCount; i++) {
      dummy.position.set(
        (rand() - 0.5) * scenario.halfWidthM * 1.7,
        3 + rand() * 14,
        (rand() - 0.5) * scenario.halfDepthM * 1.7,
      );
      dummy.rotation.y = rand() * Math.PI;
      const sc = 0.8 + rand() * 1.1;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      dustInst.setMatrixAt(i, dummy.matrix);
    }
    dustInst.instanceMatrix.needsUpdate = true;
    dustInst.computeBoundingSphere();
    dustInst.name = 'odessa_steppe_dust';
    tacticalLayer.add(dustInst);
    dustMeshes.push(dustInst);
    dustMats.push(dustMat);
  }

  // ── 4. Layer 2: Astronomical Landmark Vista (Epic Gundam Scale!) ──────────
  const loomLandmark = new THREE.Group();
  loomLandmark.name = 'astronomical_loom_landmark';
  astronomicalLayer.add(loomLandmark);

  let rotatingCylinder: THREE.Object3D | null = null;
  let rotatingAsteroidBelt: THREE.InstancedMesh | null = null;

  // Starfield (Space & O'Neill exterior)
  if (scenario.theaterId !== 'earth_gravity') {
    const starCount = 1200;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const dist = 1650 + rand() * 450;
      starPos[i * 3] = sr * Math.cos(theta) * dist;
      starPos[i * 3 + 1] = u * dist;
      starPos[i * 3 + 2] = sr * Math.sin(theta) * dist;
      const tint = rand();
      starColors[i * 3] = tint < 0.2 ? 0.78 : 1.0;
      starColors[i * 3 + 1] = tint < 0.2 ? 0.88 : tint > 0.8 ? 0.9 : 1.0;
      starColors[i * 3 + 2] = tint > 0.8 ? 0.74 : 1.0;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = trackMat(
      new THREE.PointsMaterial({ size: 4.5, vertexColors: true, sizeAttenuation: true }),
    );
    astronomicalLayer.add(new THREE.Points(starGeo, starMat));
  }

  if (scenario.theaterId === 'oneill_colony') {
    // Monumental rotating O'Neill Cylinder enclosing the sky overhead
    const cylGroup = new THREE.Group();
    cylGroup.name = 'oneill_cylinder_shell';
    const cylR = metrics.landmarkRadiusM;
    const cylLen = 1900;
    const shellMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#4e7358',
        roughness: 0.88,
        metalness: 0.12,
        side: THREE.BackSide,
      }),
    );
    const shell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(cylR, cylR, cylLen, 36, 1, true)),
      shellMat,
    );
    shell.rotation.z = Math.PI * 0.5;
    cylGroup.add(shell);

    // 3 iconic sunlit longitudinal mirror-window strips
    const stripMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#e6f5ff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      }),
    );
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.45;
      const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cylLen * 0.92, cylR * 0.34)), stripMat);
      strip.position.set(0, Math.sin(ang) * (cylR - 8), Math.cos(ang) * (cylR - 8));
      strip.lookAt(0, 0, 0);
      cylGroup.add(strip);
    }
    cylGroup.position.set(0, cylR * 0.52, 0);
    astronomicalLayer.add(cylGroup);
    rotatingCylinder = cylGroup;

    // Distant sister colony cylinder drifting beyond the exterior dockyard
    const sister = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(95, 95, 420, 20)),
      obsSecondaryMat,
    );
    sister.rotation.z = Math.PI * 0.45;
    loomLandmark.position.set(620, 240, metrics.landmarkStartZ);
    loomLandmark.add(sister);
  } else if (scenario.theaterId === 'zero_g_space') {
    // Curved glowing Earth limb + Rayleigh blue atmospheric Fresnel rim
    const earthR = 920;
    const earthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1b5fa8',
        emissive: '#0c284f',
        emissiveIntensity: 0.45,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );
    const earth = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(earthR, 42, 32)), earthMat);
    earth.position.set(-480, -earthR * 0.72, -1350);
    astronomicalLayer.add(earth);
    const atmoMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#5ecbff',
        transparent: true,
        opacity: 0.24,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    const atmo = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(earthR * 1.035, 32, 24)), atmoMat);
    atmo.position.copy(earth.position);
    astronomicalLayer.add(atmo);

    // Distant looming O'Neill Colony / Axis landmark that approaches with `phaseProgress01`
    const colonyHull = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(75, 75, 340, 20)),
      obsPrimaryMat,
    );
    colonyHull.rotation.set(0.18, 0.35, Math.PI * 0.42);
    const colonyRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(82, 8, 10, 28)),
      obsAccentMat,
    );
    colonyRing.rotation.copy(colonyHull.rotation);
    loomLandmark.position.set(340, 220, metrics.landmarkStartZ);
    loomLandmark.add(colonyHull, colonyRing);

    // Distant outer `InstancedMesh` asteroid belt encircling the sector
    const beltCount = 140;
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(14, 0));
    const belt = new THREE.InstancedMesh(rockGeo, obsSecondaryMat, beltCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beltCount; i++) {
      const ang = (i / beltCount) * Math.PI * 2 + rand() * 0.08;
      const dist = 620 + rand() * 480;
      dummy.position.set(Math.cos(ang) * dist, (rand() - 0.5) * 260, Math.sin(ang) * dist);
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      const sc = 0.6 + rand() * 2.4;
      dummy.scale.set(sc, sc * 0.78, sc);
      dummy.updateMatrix();
      belt.setMatrixAt(i, dummy.matrix);
    }
    belt.instanceMatrix.needsUpdate = true;
    belt.computeBoundingSphere();
    astronomicalLayer.add(belt);
    rotatingAsteroidBelt = belt;
  } else {
    // Operation Odessa: atmospheric sky dome + full 360° sunlit mountain canyon ring
    const skyTex = createSkyGradientTexture(
      scenario.skyPreset.backdropTop,
      scenario.skyPreset.backdropBottom,
    );
    if (skyTex) ownedTexs.push(skyTex);
    const skyMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: skyTex ? '#ffffff' : scenario.skyPreset.backdropBottom,
        ...(skyTex ? { map: skyTex } : {}),
        side: THREE.BackSide,
        fog: false,
      }),
    );
    const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1850, 28, 18)), skyMat);
    astronomicalLayer.add(skyDome);

    // Natural canyon mountain ring surrounding the mining basin
    const ridgeCount = 36;
    const ridgeGeo = trackGeo(new THREE.ConeGeometry(92, 165, 6));
    const ridgeInst = new THREE.InstancedMesh(ridgeGeo, obsPrimaryMat, ridgeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ridgeCount; i++) {
      const ang = (i / ridgeCount) * Math.PI * 2;
      const dist = metrics.landmarkRadiusM * (0.94 + rand() * 0.16);
      const hScale = 0.75 + rand() * 1.15;
      dummy.position.set(Math.cos(ang) * dist, 62 * hScale, Math.sin(ang) * dist);
      dummy.rotation.y = rand() * Math.PI;
      dummy.scale.set(1.1 + rand() * 0.7, hScale, 0.9 + rand() * 0.5);
      dummy.updateMatrix();
      ridgeInst.setMatrixAt(i, dummy.matrix);
    }
    ridgeInst.instanceMatrix.needsUpdate = true;
    ridgeInst.computeBoundingSphere();
    astronomicalLayer.add(ridgeInst);
  }

  // ── 5. Per-Frame Arena Update & Safe Full GPU Disposal ────────────────────
  const update = (
    dt: number,
    elapsedSec: number,
    phaseProgress01: number,
    reducedFlashing = opts.reducedFlashing ?? false,
    hazardElapsedSec = elapsedSec,
  ): void => {
    const safeDt = dt > 0 ? Math.min(dt, 0.1) : 0;
    if (rotatingCylinder) {
      rotatingCylinder.rotation.x += safeDt * 0.004;
    }
    if (rotatingAsteroidBelt) {
      rotatingAsteroidBelt.rotation.y += safeDt * 0.0028;
    }
    for (let i = 0; i < driftGroups.length; i++) {
      driftGroups[i].rotation.y += safeDt * 0.04;
    }
    for (let i = 0; i < dustMeshes.length; i++) {
      if (reducedFlashing) {
        dustMeshes[i].position.x = 0;
        dustMeshes[i].position.z = 0;
      } else {
        dustMeshes[i].position.x = Math.sin(elapsedSec * 0.08 + i) * 26;
        dustMeshes[i].position.z = Math.cos(elapsedSec * 0.05 + i) * 10;
      }
      if (dustMats[i]) {
        dustMats[i]!.opacity = reducedFlashing ? 0.07 : 0.14;
      }
    }
    // Sync cyclic broadside warning lane glow to simulation clock (soft & calm under reducedFlashing)
    const cycle = hazardElapsedSec % 21;
    const isTelegraph = cycle >= 14 && cycle < 18;
    const isSweep = cycle >= 18;
    for (let i = 0; i < solarWarnMats.length; i++) {
      solarWarnMats[i]!.opacity = reducedFlashing
        ? isSweep ? 0.14 : isTelegraph ? 0.1 : 0.05
        : isSweep ? 0.22 : isTelegraph ? 0.12 + 0.06 * Math.sin(hazardElapsedSec * 8) : 0.05;
    }
    for (let i = 0; i < solarSweepBeams.length; i++) {
      const sb = solarSweepBeams[i]!;
      sb.mat.opacity = isSweep ? (reducedFlashing ? 0.16 : 0.34) : 0;
      sb.mesh.position.y = reducedFlashing ? 9 : 9 + Math.sin(hazardElapsedSec * 2.5) * 2;
    }
    // Dynamic Two-Layer Scale landmark approach (e.g. looming colony/Axis drop)
    loomLandmark.position.z = computeLandmarkLoomFactor(metrics, phaseProgress01);

    // Subtle resource & relay emissive breathing (suppressed when reducedFlashing is enabled!)
    const pulse = reducedFlashing ? 0.6 : 0.5 + 0.25 * Math.sin(elapsedSec * 2.4);
    relayRingMat.emissiveIntensity = pulse;
    alloyMat.emissiveIntensity = pulse * 0.95;
    fuelMat.emissiveIntensity = pulse * 0.95;
  };

  const dispose = (): void => {
    for (const g of ownedGeos) g.dispose();
    for (const m of ownedMats) m.dispose();
    for (const t of ownedTexs) t.dispose();
    if (pmremTarget) pmremTarget.dispose();
    if (opts.scene && pmremTarget) {
      opts.scene.environment = null;
    }
    // Also free geometries owned inside composite obstacle groups
    const freed = new Set<THREE.BufferGeometry>(ownedGeos);
    obstacleGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.userData?.ownsGeometry && mesh.geometry && !freed.has(mesh.geometry)) {
        mesh.geometry.dispose();
        freed.add(mesh.geometry);
      }
    });
  };

  return {
    scenarioId: scenario.id,
    theaterId: scenario.theaterId,
    root,
    tacticalLayer,
    astronomicalLayer,
    obstacleGroup,
    resourceGroup,
    relayGroup,
    portalGroup,
    hazardGroup,
    lightingGroup,
    keyLight,
    hemiLight,
    rimLight,
    metrics,
    obstacleMeshes,
    update,
    dispose,
  };
}
