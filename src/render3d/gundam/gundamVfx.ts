/**
 * Project G-COMMAND (Mobile Suit Command) — M1.6 Zero-GC Combat VFX Pool
 * (`src/render3d/gundam/gundamVfx.ts`)
 *
 * Pooled `InstancedMesh` visual effects built for authentic Gundam anime combat
 * with strict zero per-frame allocations and full `reducedFlashing` safety:
 * - Beam Rifle pink-magenta bolts, Mega-Particle cyan beams, Zaku ballistic tracers,
 *   and Bazooka amber streaks
 * - Plasma Beam Saber & Heat Hawk / Heat Sword curved slash ribbon bursts
 * - Expanding impact / explosion core spheres + shockwave rings
 * - Directional shield-block & stagger spark flares
 */

import * as THREE from 'three';

export type GundamBoltStyle = 'beam_pink' | 'ballistic_gold' | 'mega_cyan' | 'bazooka_amber';
export type GundamRibbonStyle = 'beam_saber_pink' | 'beam_saber_cyan' | 'heat_hawk_orange';

export interface GundamVfxSpawnBolt {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly dirX: number;
  readonly dirY: number;
  readonly dirZ: number;
  readonly speedMps: number;
  readonly lengthM?: number;
  readonly radiusM?: number;
  readonly lifetimeSec?: number;
  readonly style: GundamBoltStyle;
}

export interface GundamVfxSpawnRibbon {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawRad: number;
  readonly comboStep: 0 | 1 | 2;
  readonly scaleM?: number;
  readonly lifetimeSec?: number;
  readonly style: GundamRibbonStyle;
}

export interface GundamVfxSpawnExplosion {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radiusM?: number;
  readonly colorHex?: string;
  readonly lifetimeSec?: number;
  readonly withRing?: boolean;
  readonly sparkCount?: number;
}

export interface GundamVfxSpawnShieldFlare {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly normalX: number;
  readonly normalY: number;
  readonly normalZ: number;
  readonly radiusM?: number;
  readonly colorHex?: string;
}

export interface GundamVfxStats {
  readonly activeBolts: number;
  readonly activeRibbons: number;
  readonly activeSpheres: number;
  readonly activeRings: number;
  readonly activeSparks: number;
  readonly maxBolts: number;
  readonly maxRibbons: number;
  readonly maxSpheres: number;
  readonly maxRings: number;
  readonly maxSparks: number;
  readonly lastSpherePeakOpacity: number;
}

export interface GundamVfxPoolHandle {
  readonly root: THREE.Group;
  readonly boltMesh: THREE.InstancedMesh;
  readonly ribbonMesh: THREE.InstancedMesh;
  readonly sphereMesh: THREE.InstancedMesh;
  readonly ringMesh: THREE.InstancedMesh;
  readonly sparkMesh: THREE.InstancedMesh;
  readonly spawnBolt: (opts: GundamVfxSpawnBolt) => boolean;
  readonly spawnMuzzleFlash: (
    x: number,
    y: number,
    z: number,
    style: GundamBoltStyle,
    scaleM?: number,
  ) => void;
  readonly spawnMeleeRibbon: (opts: GundamVfxSpawnRibbon) => boolean;
  readonly spawnExplosion: (opts: GundamVfxSpawnExplosion) => void;
  readonly spawnShieldBlock: (opts: GundamVfxSpawnShieldFlare) => void;
  readonly spawnStaggerBurst: (x: number, y: number, z: number, radiusM?: number) => void;
  readonly update: (dt: number, reducedFlashing?: boolean) => void;
  readonly clear: () => void;
  readonly getStats: () => GundamVfxStats;
  readonly dispose: () => void;
}

const BOLT_CAP = 96;
const RIBBON_CAP = 24;
const SPHERE_CAP = 48;
const RING_CAP = 32;
const SPARK_CAP = 96;

const BOLT_COLOR_HEX: Readonly<Record<GundamBoltStyle, string>> = {
  beam_pink: '#ff4ab8',
  ballistic_gold: '#ffd166',
  mega_cyan: '#3ce8ff',
  bazooka_amber: '#ff7d2e',
};

const RIBBON_COLOR_HEX: Readonly<Record<GundamRibbonStyle, string>> = {
  beam_saber_pink: '#ff52b8',
  beam_saber_cyan: '#52e4ff',
  heat_hawk_orange: '#ff7c24',
};

// Module-scope zero-GC scratch math objects
const _pos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _quat = new THREE.Quaternion();
const _quat2 = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();
const _euler = new THREE.Euler();

interface BoltSlot {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  lengthM: number;
  radiusM: number;
}

interface RibbonSlot {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  yawRad: number;
  comboStep: 0 | 1 | 2;
  scaleM: number;
}

interface SphereSlot {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  startRadius: number;
  endRadius: number;
  isMuzzle: boolean;
}

interface RingSlot {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  startRadius: number;
  endRadius: number;
}

interface SparkSlot {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scaleM: number;
}

function safeFinite(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function normalizeDir(dx: number, dy: number, dz: number): [number, number, number] {
  const sx = safeFinite(dx, 0);
  const sy = safeFinite(dy, 0);
  const sz = safeFinite(dz, -1);
  const len = Math.hypot(sx, sy, sz);
  if (len < 1e-5) return [0, 0, -1];
  return [sx / len, sy / len, sz / len];
}

function hideInstance(mesh: THREE.InstancedMesh, index: number): void {
  _scale.set(0, 0, 0);
  _pos.set(0, -9999, 0);
  _quat.identity();
  _mat.compose(_pos, _quat, _scale);
  mesh.setMatrixAt(index, _mat);
}

/** Deterministic pseudo-random helper so unit tests and bursts stay stable and NaN-free. */
function hashUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function createGundamVfxPool(opts: {
  readonly maxBolts?: number;
  readonly maxRibbons?: number;
  readonly maxSpheres?: number;
  readonly maxRings?: number;
  readonly maxSparks?: number;
} = {}): GundamVfxPoolHandle {
  const maxBolts = Math.max(4, Math.min(BOLT_CAP, Math.floor(opts.maxBolts ?? BOLT_CAP)));
  const maxRibbons = Math.max(2, Math.min(RIBBON_CAP, Math.floor(opts.maxRibbons ?? RIBBON_CAP)));
  const maxSpheres = Math.max(4, Math.min(SPHERE_CAP, Math.floor(opts.maxSpheres ?? SPHERE_CAP)));
  const maxRings = Math.max(2, Math.min(RING_CAP, Math.floor(opts.maxRings ?? RING_CAP)));
  const maxSparks = Math.max(8, Math.min(SPARK_CAP, Math.floor(opts.maxSparks ?? SPARK_CAP)));

  const root = new THREE.Group();
  root.name = 'gundam_vfx_pool';

  // Shared geometries & additive materials (strictly instanced, vertexColors false)
  const boltGeo = new THREE.CylinderGeometry(0.45, 0.25, 1.0, 8, 1);
  const boltMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const boltMesh = new THREE.InstancedMesh(boltGeo, boltMat, maxBolts);
  boltMesh.name = 'gundam_vfx_bolts';
  boltMesh.frustumCulled = false;

  const ribbonGeo = new THREE.TorusGeometry(1.0, 0.14, 6, 18, Math.PI * 0.88);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const ribbonMesh = new THREE.InstancedMesh(ribbonGeo, ribbonMat, maxRibbons);
  ribbonMesh.name = 'gundam_vfx_ribbons';
  ribbonMesh.frustumCulled = false;

  const sphereGeo = new THREE.IcosahedronGeometry(1.0, 2);
  const sphereMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sphereMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, maxSpheres);
  sphereMesh.name = 'gundam_vfx_spheres';
  sphereMesh.frustumCulled = false;

  const ringGeo = new THREE.RingGeometry(0.72, 1.0, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, maxRings);
  ringMesh.name = 'gundam_vfx_rings';
  ringMesh.frustumCulled = false;

  const sparkGeo = new THREE.BoxGeometry(0.18, 1.0, 0.18);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, maxSparks);
  sparkMesh.name = 'gundam_vfx_sparks';
  sparkMesh.frustumCulled = false;

  root.add(boltMesh, ribbonMesh, sphereMesh, ringMesh, sparkMesh);

  const bolts: BoltSlot[] = Array.from({ length: maxBolts }, () => ({
    active: false, age: 0, life: 0.5, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    dirX: 0, dirY: 0, dirZ: -1, lengthM: 6, radiusM: 0.3,
  }));
  const ribbons: RibbonSlot[] = Array.from({ length: maxRibbons }, () => ({
    active: false, age: 0, life: 0.28, x: 0, y: 0, z: 0, yawRad: 0, comboStep: 0, scaleM: 8,
  }));
  const spheres: SphereSlot[] = Array.from({ length: maxSpheres }, () => ({
    active: false, age: 0, life: 0.4, x: 0, y: 0, z: 0, startRadius: 1, endRadius: 5, isMuzzle: false,
  }));
  const rings: RingSlot[] = Array.from({ length: maxRings }, () => ({
    active: false, age: 0, life: 0.45, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, startRadius: 1, endRadius: 8,
  }));
  const sparks: SparkSlot[] = Array.from({ length: maxSparks }, () => ({
    active: false, age: 0, life: 0.35, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scaleM: 1,
  }));

  let boltCursor = 0;
  let ribbonCursor = 0;
  let sphereCursor = 0;
  let ringCursor = 0;
  let sparkCursor = 0;
  let burstCounter = 1;
  let lastSpherePeakOpacity = 0.78;
  let disposed = false;

  const initColor = new THREE.Color('#ffffff');
  for (let i = 0; i < maxBolts; i++) {
    hideInstance(boltMesh, i);
    boltMesh.setColorAt(i, initColor);
  }
  for (let i = 0; i < maxRibbons; i++) {
    hideInstance(ribbonMesh, i);
    ribbonMesh.setColorAt(i, initColor);
  }
  for (let i = 0; i < maxSpheres; i++) {
    hideInstance(sphereMesh, i);
    sphereMesh.setColorAt(i, initColor);
  }
  for (let i = 0; i < maxRings; i++) {
    hideInstance(ringMesh, i);
    ringMesh.setColorAt(i, initColor);
  }
  for (let i = 0; i < maxSparks; i++) {
    hideInstance(sparkMesh, i);
    sparkMesh.setColorAt(i, initColor);
  }
  boltMesh.instanceMatrix.needsUpdate = true;
  ribbonMesh.instanceMatrix.needsUpdate = true;
  sphereMesh.instanceMatrix.needsUpdate = true;
  ringMesh.instanceMatrix.needsUpdate = true;
  sparkMesh.instanceMatrix.needsUpdate = true;

  const allocBolt = (): number => {
    for (let k = 0; k < maxBolts; k++) {
      const idx = (boltCursor + k) % maxBolts;
      if (!bolts[idx]!.active) {
        boltCursor = (idx + 1) % maxBolts;
        return idx;
      }
    }
    const idx = boltCursor;
    boltCursor = (boltCursor + 1) % maxBolts;
    return idx;
  };

  const allocRibbon = (): number => {
    for (let k = 0; k < maxRibbons; k++) {
      const idx = (ribbonCursor + k) % maxRibbons;
      if (!ribbons[idx]!.active) {
        ribbonCursor = (idx + 1) % maxRibbons;
        return idx;
      }
    }
    const idx = ribbonCursor;
    ribbonCursor = (ribbonCursor + 1) % maxRibbons;
    return idx;
  };

  const allocSphere = (): number => {
    for (let k = 0; k < maxSpheres; k++) {
      const idx = (sphereCursor + k) % maxSpheres;
      if (!spheres[idx]!.active) {
        sphereCursor = (idx + 1) % maxSpheres;
        return idx;
      }
    }
    const idx = sphereCursor;
    sphereCursor = (sphereCursor + 1) % maxSpheres;
    return idx;
  };

  const allocRing = (): number => {
    for (let k = 0; k < maxRings; k++) {
      const idx = (ringCursor + k) % maxRings;
      if (!rings[idx]!.active) {
        ringCursor = (idx + 1) % maxRings;
        return idx;
      }
    }
    const idx = ringCursor;
    ringCursor = (ringCursor + 1) % maxRings;
    return idx;
  };

  const allocSpark = (): number => {
    for (let k = 0; k < maxSparks; k++) {
      const idx = (sparkCursor + k) % maxSparks;
      if (!sparks[idx]!.active) {
        sparkCursor = (idx + 1) % maxSparks;
        return idx;
      }
    }
    const idx = sparkCursor;
    sparkCursor = (sparkCursor + 1) % maxSparks;
    return idx;
  };

  const spawnBolt = (o: GundamVfxSpawnBolt): boolean => {
    if (disposed) return false;
    const idx = allocBolt();
    const s = bolts[idx]!;
    const [nx, ny, nz] = normalizeDir(o.dirX, o.dirY, o.dirZ);
    const speed = Math.max(10, safeFinite(o.speedMps, 140));
    s.active = true;
    s.age = 0;
    s.life = Math.max(0.08, Math.min(4.0, safeFinite(o.lifetimeSec ?? 1.1, 1.1)));
    s.x = safeFinite(o.x, 0);
    s.y = safeFinite(o.y, 0);
    s.z = safeFinite(o.z, 0);
    s.dirX = nx;
    s.dirY = ny;
    s.dirZ = nz;
    s.vx = nx * speed;
    s.vy = ny * speed;
    s.vz = nz * speed;
    s.lengthM = Math.max(
      1.2,
      safeFinite(o.lengthM ?? (o.style === 'mega_cyan' ? 22 : o.style === 'beam_pink' ? 11 : 5.5), 8),
    );
    s.radiusM = Math.max(
      0.18,
      safeFinite(o.radiusM ?? (o.style === 'mega_cyan' ? 1.35 : o.style === 'beam_pink' ? 0.52 : 0.28), 0.45),
    );
    _col.set(BOLT_COLOR_HEX[o.style]);
    boltMesh.setColorAt(idx, _col);
    if (boltMesh.instanceColor) boltMesh.instanceColor.needsUpdate = true;
    return true;
  };

  const spawnMuzzleFlash = (
    x: number,
    y: number,
    z: number,
    style: GundamBoltStyle,
    scaleM = 2.2,
  ): void => {
    if (disposed) return;
    const idx = allocSphere();
    const s = spheres[idx]!;
    s.active = true;
    s.age = 0;
    s.life = 0.14;
    s.x = safeFinite(x, 0);
    s.y = safeFinite(y, 0);
    s.z = safeFinite(z, 0);
    s.startRadius = Math.max(0.3, scaleM * 0.45);
    s.endRadius = Math.max(0.8, scaleM * 1.15);
    s.isMuzzle = true;
    _col.set(BOLT_COLOR_HEX[style]);
    sphereMesh.setColorAt(idx, _col);
    if (sphereMesh.instanceColor) sphereMesh.instanceColor.needsUpdate = true;
  };

  const spawnMeleeRibbon = (o: GundamVfxSpawnRibbon): boolean => {
    if (disposed) return false;
    const idx = allocRibbon();
    const s = ribbons[idx]!;
    s.active = true;
    s.age = 0;
    s.life = Math.max(0.14, Math.min(0.65, safeFinite(o.lifetimeSec ?? 0.28, 0.28)));
    s.x = safeFinite(o.x, 0);
    s.y = safeFinite(o.y, 0);
    s.z = safeFinite(o.z, 0);
    s.yawRad = safeFinite(o.yawRad, 0);
    s.comboStep = o.comboStep;
    s.scaleM = Math.max(2.0, safeFinite(o.scaleM ?? 9.5, 9.5));
    _col.set(RIBBON_COLOR_HEX[o.style]);
    ribbonMesh.setColorAt(idx, _col);
    if (ribbonMesh.instanceColor) ribbonMesh.instanceColor.needsUpdate = true;
    return true;
  };

  const spawnRingInternal = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    startR: number,
    endR: number,
    colorHex: string,
    life: number,
  ): void => {
    const idx = allocRing();
    const r = rings[idx]!;
    r.active = true;
    r.age = 0;
    r.life = Math.max(0.15, life);
    r.x = safeFinite(x, 0);
    r.y = safeFinite(y, 0);
    r.z = safeFinite(z, 0);
    r.nx = nx;
    r.ny = ny;
    r.nz = nz;
    r.startRadius = Math.max(0.5, startR);
    r.endRadius = Math.max(r.startRadius + 0.5, endR);
    _col.set(colorHex);
    ringMesh.setColorAt(idx, _col);
    if (ringMesh.instanceColor) ringMesh.instanceColor.needsUpdate = true;
  };

  const spawnSparkBurst = (
    x: number,
    y: number,
    z: number,
    count: number,
    speedMin: number,
    speedMax: number,
    colorHex: string,
    scaleM: number,
    biasNx = 0,
    biasNy = 0.25,
    biasNz = 0,
  ): void => {
    const n = Math.max(0, Math.min(24, Math.floor(count)));
    if (n <= 0) return;
    _col.set(colorHex);
    for (let i = 0; i < n; i++) {
      const seed = burstCounter * 37.3 + i * 11.7;
      const idx = allocSpark();
      const sp = sparks[idx]!;
      const theta = hashUnit(seed) * Math.PI * 2;
      const phi = (hashUnit(seed + 1.3) - 0.35) * Math.PI;
      const spd = speedMin + hashUnit(seed + 2.9) * (speedMax - speedMin);
      const dx = Math.cos(phi) * Math.cos(theta) + biasNx * 1.1;
      const dy = Math.sin(phi) + biasNy * 0.9;
      const dz = Math.cos(phi) * Math.sin(theta) + biasNz * 1.1;
      const [ux, uy, uz] = normalizeDir(dx, dy, dz);
      sp.active = true;
      sp.age = 0;
      sp.life = 0.22 + hashUnit(seed + 4.1) * 0.28;
      sp.x = safeFinite(x, 0);
      sp.y = safeFinite(y, 0);
      sp.z = safeFinite(z, 0);
      sp.vx = ux * spd;
      sp.vy = uy * spd;
      sp.vz = uz * spd;
      sp.scaleM = scaleM * (0.7 + hashUnit(seed + 5.7) * 0.8);
      sparkMesh.setColorAt(idx, _col);
    }
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    burstCounter += 1;
  };

  const spawnExplosion = (o: GundamVfxSpawnExplosion): void => {
    if (disposed) return;
    const radius = Math.max(1.5, safeFinite(o.radiusM ?? 7.5, 7.5));
    const life = Math.max(0.2, Math.min(1.4, safeFinite(o.lifetimeSec ?? 0.52, 0.52)));
    const colorHex = o.colorHex ?? '#ff7b3b';

    const idx = allocSphere();
    const s = spheres[idx]!;
    s.active = true;
    s.age = 0;
    s.life = life;
    s.x = safeFinite(o.x, 0);
    s.y = safeFinite(o.y, 0);
    s.z = safeFinite(o.z, 0);
    s.startRadius = radius * 0.28;
    s.endRadius = radius;
    s.isMuzzle = false;
    _col.set(colorHex);
    sphereMesh.setColorAt(idx, _col);
    if (sphereMesh.instanceColor) sphereMesh.instanceColor.needsUpdate = true;

    if (o.withRing !== false) {
      spawnRingInternal(
        o.x,
        o.y + 0.12,
        o.z,
        0,
        1,
        0,
        radius * 0.35,
        radius * 1.9,
        colorHex,
        life * 1.05,
      );
    }

    spawnSparkBurst(
      o.x,
      o.y,
      o.z,
      o.sparkCount ?? 10,
      14,
      36,
      '#ffd17a',
      Math.max(0.9, radius * 0.28),
    );
  };

  const spawnShieldBlock = (o: GundamVfxSpawnShieldFlare): void => {
    if (disposed) return;
    const [nx, ny, nz] = normalizeDir(o.normalX, o.normalY, o.normalZ);
    const radius = Math.max(1.8, safeFinite(o.radiusM ?? 4.8, 4.8));
    const colorHex = o.colorHex ?? '#52e4ff';
    spawnRingInternal(o.x, o.y, o.z, nx, ny, nz, radius * 0.3, radius * 1.45, colorHex, 0.34);
    spawnSparkBurst(o.x, o.y, o.z, 10, 16, 42, colorHex, 1.45, nx, ny, nz);
  };

  const spawnStaggerBurst = (x: number, y: number, z: number, radiusM = 7.2): void => {
    if (disposed) return;
    spawnRingInternal(x, y, z, 0, 1, 0, radiusM * 0.35, radiusM * 1.85, '#ffb703', 0.48);
    spawnSparkBurst(x, y, z, 14, 18, 46, '#ffe066', 1.8);
  };

  const update = (dt: number, reducedFlashing = false): void => {
    if (disposed) return;
    const safeDt = dt > 0 && Number.isFinite(dt) ? Math.min(dt, 0.1) : 0;

    // Accessibility-safe opacity modulation (calm & never strobing)
    const spherePeakOpacity = reducedFlashing ? 0.32 : 0.78;
    const ringPeakOpacity = reducedFlashing ? 0.28 : 0.72;
    const ribbonPeakOpacity = reducedFlashing ? 0.56 : 0.88;
    lastSpherePeakOpacity = spherePeakOpacity;
    sphereMat.opacity = spherePeakOpacity;
    ringMat.opacity = ringPeakOpacity;
    ribbonMat.opacity = ribbonPeakOpacity;
    boltMat.opacity = reducedFlashing ? 0.72 : 0.94;

    let boltsDirty = false;
    for (let i = 0; i < maxBolts; i++) {
      const s = bolts[i]!;
      if (!s.active) continue;
      boltsDirty = true;
      s.age += safeDt;
      if (s.age >= s.life) {
        s.active = false;
        hideInstance(boltMesh, i);
        continue;
      }
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.z += s.vz * safeDt;
      const t = s.age / s.life;
      const taper = t > 0.78 ? Math.max(0.01, (1 - t) / 0.22) : 1.0;
      _pos.set(s.x, s.y, s.z);
      _dir.set(s.dirX, s.dirY, s.dirZ);
      _quat.setFromUnitVectors(_up, _dir);
      _scale.set(s.radiusM * taper, s.lengthM * (0.85 + 0.15 * taper), s.radiusM * taper);
      _mat.compose(_pos, _quat, _scale);
      boltMesh.setMatrixAt(i, _mat);
    }
    if (boltsDirty) boltMesh.instanceMatrix.needsUpdate = true;

    let ribbonsDirty = false;
    for (let i = 0; i < maxRibbons; i++) {
      const r = ribbons[i]!;
      if (!r.active) continue;
      ribbonsDirty = true;
      r.age += safeDt;
      if (r.age >= r.life) {
        r.active = false;
        hideInstance(ribbonMesh, i);
        continue;
      }
      const t = r.age / r.life;
      const grow = 0.72 + (1 - Math.pow(1 - t, 3)) * 0.42;
      const thickness = Math.max(0.08, 1.0 - t * 0.85);
      _pos.set(r.x, r.y, r.z);
      if (r.comboStep === 0) {
        _euler.set(Math.PI * 0.5, r.yawRad + (t - 0.5) * 1.15, 0.18, 'YXZ');
      } else if (r.comboStep === 1) {
        _euler.set(Math.PI * 0.5, r.yawRad - (t - 0.5) * 1.15, -0.22, 'YXZ');
      } else {
        _euler.set((t - 0.5) * 0.9, r.yawRad + Math.PI * 0.5, Math.PI * 0.5, 'YXZ');
      }
      _quat.setFromEuler(_euler);
      _scale.set(r.scaleM * grow, r.scaleM * grow, thickness * (reducedFlashing ? 0.7 : 1.0));
      _mat.compose(_pos, _quat, _scale);
      ribbonMesh.setMatrixAt(i, _mat);
    }
    if (ribbonsDirty) ribbonMesh.instanceMatrix.needsUpdate = true;

    let spheresDirty = false;
    for (let i = 0; i < maxSpheres; i++) {
      const sp = spheres[i]!;
      if (!sp.active) continue;
      spheresDirty = true;
      sp.age += safeDt;
      if (sp.age >= sp.life) {
        sp.active = false;
        hideInstance(sphereMesh, i);
        continue;
      }
      const t = sp.age / sp.life;
      const ease = 1 - Math.pow(1 - t, 2.5);
      const shrinkTail = t > 0.55 ? Math.max(0.02, 1 - (t - 0.55) / 0.45) : 1.0;
      const flashScale = reducedFlashing ? 0.65 : 1.0;
      const rad = (sp.startRadius + (sp.endRadius - sp.startRadius) * ease) * shrinkTail * flashScale;
      _pos.set(sp.x, sp.y, sp.z);
      _quat.identity();
      _scale.set(rad, rad, rad);
      _mat.compose(_pos, _quat, _scale);
      sphereMesh.setMatrixAt(i, _mat);
    }
    if (spheresDirty) sphereMesh.instanceMatrix.needsUpdate = true;

    let ringsDirty = false;
    for (let i = 0; i < maxRings; i++) {
      const rg = rings[i]!;
      if (!rg.active) continue;
      ringsDirty = true;
      rg.age += safeDt;
      if (rg.age >= rg.life) {
        rg.active = false;
        hideInstance(ringMesh, i);
        continue;
      }
      const t = rg.age / rg.life;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = (rg.startRadius + (rg.endRadius - rg.startRadius) * ease) * (reducedFlashing ? 0.85 : 1.0);
      const thin = Math.max(0.08, 1 - t * 0.82);
      _pos.set(rg.x, rg.y, rg.z);
      _dir.set(rg.nx, rg.ny, rg.nz);
      _quat.setFromUnitVectors(_zAxis, _dir);
      _scale.set(rad, rad, thin);
      _mat.compose(_pos, _quat, _scale);
      ringMesh.setMatrixAt(i, _mat);
    }
    if (ringsDirty) ringMesh.instanceMatrix.needsUpdate = true;

    let sparksDirty = false;
    for (let i = 0; i < maxSparks; i++) {
      const sp = sparks[i]!;
      if (!sp.active) continue;
      sparksDirty = true;
      sp.age += safeDt;
      if (sp.age >= sp.life) {
        sp.active = false;
        hideInstance(sparkMesh, i);
        continue;
      }
      sp.x += sp.vx * safeDt;
      sp.y += sp.vy * safeDt;
      sp.z += sp.vz * safeDt;
      sp.vx *= Math.exp(-3.2 * safeDt);
      sp.vy *= Math.exp(-3.2 * safeDt);
      sp.vz *= Math.exp(-3.2 * safeDt);
      const t = sp.age / sp.life;
      const fade = Math.max(0.02, 1 - t);
      _pos.set(sp.x, sp.y, sp.z);
      _dir.set(sp.vx, sp.vy, sp.vz);
      if (_dir.lengthSq() > 1e-4) {
        _dir.normalize();
        _quat2.setFromUnitVectors(_up, _dir);
      } else {
        _quat2.identity();
      }
      _scale.set(sp.scaleM * 0.45 * fade, sp.scaleM * (1.2 + fade), sp.scaleM * 0.45 * fade);
      _mat.compose(_pos, _quat2, _scale);
      sparkMesh.setMatrixAt(i, _mat);
    }
    if (sparksDirty) sparkMesh.instanceMatrix.needsUpdate = true;
  };

  const clear = (): void => {
    for (let i = 0; i < maxBolts; i++) {
      bolts[i]!.active = false;
      hideInstance(boltMesh, i);
    }
    for (let i = 0; i < maxRibbons; i++) {
      ribbons[i]!.active = false;
      hideInstance(ribbonMesh, i);
    }
    for (let i = 0; i < maxSpheres; i++) {
      spheres[i]!.active = false;
      hideInstance(sphereMesh, i);
    }
    for (let i = 0; i < maxRings; i++) {
      rings[i]!.active = false;
      hideInstance(ringMesh, i);
    }
    for (let i = 0; i < maxSparks; i++) {
      sparks[i]!.active = false;
      hideInstance(sparkMesh, i);
    }
    boltMesh.instanceMatrix.needsUpdate = true;
    ribbonMesh.instanceMatrix.needsUpdate = true;
    sphereMesh.instanceMatrix.needsUpdate = true;
    ringMesh.instanceMatrix.needsUpdate = true;
    sparkMesh.instanceMatrix.needsUpdate = true;
  };

  const getStats = (): GundamVfxStats => {
    let activeBolts = 0;
    let activeRibbons = 0;
    let activeSpheres = 0;
    let activeRings = 0;
    let activeSparks = 0;
    for (let i = 0; i < maxBolts; i++) if (bolts[i]!.active) activeBolts++;
    for (let i = 0; i < maxRibbons; i++) if (ribbons[i]!.active) activeRibbons++;
    for (let i = 0; i < maxSpheres; i++) if (spheres[i]!.active) activeSpheres++;
    for (let i = 0; i < maxRings; i++) if (rings[i]!.active) activeRings++;
    for (let i = 0; i < maxSparks; i++) if (sparks[i]!.active) activeSparks++;
    return {
      activeBolts,
      activeRibbons,
      activeSpheres,
      activeRings,
      activeSparks,
      maxBolts,
      maxRibbons,
      maxSpheres,
      maxRings,
      maxSparks,
      lastSpherePeakOpacity,
    };
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    clear();
    boltGeo.dispose();
    boltMat.dispose();
    ribbonGeo.dispose();
    ribbonMat.dispose();
    sphereGeo.dispose();
    sphereMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    sparkGeo.dispose();
    sparkMat.dispose();
    root.removeFromParent();
  };

  return {
    root,
    boltMesh,
    ribbonMesh,
    sphereMesh,
    ringMesh,
    sparkMesh,
    spawnBolt,
    spawnMuzzleFlash,
    spawnMeleeRibbon,
    spawnExplosion,
    spawnShieldBlock,
    spawnStaggerBurst,
    update,
    clear,
    getStats,
    dispose,
  };
}
