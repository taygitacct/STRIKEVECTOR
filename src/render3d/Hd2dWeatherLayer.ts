/**
 * Pooled 3D Weather, Firefly, Footprint & Tall-Grass Rustle Layer
 * (`src/render3d/Hd2dWeatherLayer.ts`).
 *
 * Reuses `src/rendering/environmentalWeather.ts` rules (`getWeatherParticleCount`,
 * `shouldEnableWetFloorReflections`) and renders strictly zero-GC pooled GPU
 * `InstancedMesh` particles directly inside Three.js Pass 1.
 * Respects `reducedFlashing` and **South Park matte paper** (zero wet sheen /
 * zero glow).
 */

import * as THREE from 'three';
import {
  getWeatherParticleCount,
  shouldEnableWetFloorReflections,
  type EnvironmentalWeatherKind,
} from '../rendering/environmentalWeather';
import type { GraphicsQualityId } from '../rendering/graphicsQuality';

const MAX_WEATHER_PARTICLES = 140;
const MAX_FIREFLIES = 28;
const MAX_FOOTPRINTS = 48;
const MAX_RUSTLE = 36;
const TILE_PX = 24; // matches TILE = 24 in vectormonEngine.ts

interface WeatherParticle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  scale: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function mapTierToGraphicsQuality(tier: 'cinematic' | 'balanced' | 'performance'): GraphicsQualityId {
  if (tier === 'cinematic') return 'ultra';
  if (tier === 'balanced') return 'high';
  return 'classic';
}

export function inferVectormonWeatherKind(
  mapId: string,
  mapName: string,
  isIndoor: boolean,
  stormActive: boolean,
): EnvironmentalWeatherKind {
  if (isIndoor) return 'none';
  const lower = mapName.toLowerCase();
  if (lower.includes('frost') || lower.includes('snow') || mapId === 'town_5' || mapId === 'route_5') {
    return 'snow';
  }
  if (lower.includes('ember') || lower.includes('volcan') || lower.includes('forge') || mapId === 'town_4') {
    return 'embers';
  }
  if (lower.includes('ash') || lower.includes('crypt') || lower.includes('obsidian') || mapId === 'town_7') {
    return 'ash';
  }
  if (stormActive) return 'rain';
  return 'none';
}

export class Hd2dWeatherLayer {
  public readonly group = new THREE.Group();
  private readonly weatherMesh: THREE.InstancedMesh;
  private readonly weatherMat: THREE.MeshBasicMaterial;
  private readonly fireflyMesh: THREE.InstancedMesh;
  private readonly fireflyMat: THREE.MeshBasicMaterial;
  private readonly footprintMesh: THREE.InstancedMesh;
  private readonly footprintMat: THREE.MeshBasicMaterial;
  private readonly rustleMesh: THREE.InstancedMesh;
  private readonly rustleMat: THREE.MeshBasicMaterial;
  private readonly wetSheenMesh: THREE.Mesh;
  private readonly wetSheenMat: THREE.MeshBasicMaterial;
  private readonly particles: WeatherParticle3D[] = [];
  private readonly fireflies: Array<{ x: number; y: number; z: number; phase: number }> = [];
  private activeKind: EnvironmentalWeatherKind = 'none';
  private activeCount = 0;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    this.group.name = 'hd2d_weather_and_fx';

    // Weather streaks / flakes / ash / embers
    const wGeo = new THREE.BoxGeometry(0.045, 0.36, 0.045);
    this.weatherMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.weatherMesh = new THREE.InstancedMesh(wGeo, this.weatherMat, MAX_WEATHER_PARTICLES);
    this.weatherMesh.frustumCulled = false;
    this.weatherMesh.count = 0;

    // Dusk/Night fireflies
    const fGeo = new THREE.OctahedronGeometry(0.06, 0);
    this.fireflyMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
      depthWrite: false,
    });
    this.fireflyMesh = new THREE.InstancedMesh(fGeo, this.fireflyMat, MAX_FIREFLIES);
    this.fireflyMesh.frustumCulled = false;
    this.fireflyMesh.count = 0;

    // Grounded boot footprints synced from VectormonEngine
    const fpGeo = new THREE.PlaneGeometry(0.24, 0.16);
    fpGeo.rotateX(-Math.PI / 2);
    this.footprintMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.footprintMesh = new THREE.InstancedMesh(fpGeo, this.footprintMat, MAX_FOOTPRINTS);
    this.footprintMesh.frustumCulled = false;
    this.footprintMesh.count = 0;

    // Tall-grass rustle leaf bursts synced from VectormonEngine
    const rGeo = new THREE.PlaneGeometry(0.14, 0.09);
    this.rustleMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.rustleMesh = new THREE.InstancedMesh(rGeo, this.rustleMat, MAX_RUSTLE);
    this.rustleMesh.frustumCulled = false;
    this.rustleMesh.count = 0;

    // Subtle rain wet-floor sheen overlay (gated by shouldEnableWetFloorReflections)
    const sheenGeo = new THREE.PlaneGeometry(36, 36);
    sheenGeo.rotateX(-Math.PI / 2);
    this.wetSheenMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.wetSheenMesh = new THREE.Mesh(sheenGeo, this.wetSheenMat);
    this.wetSheenMesh.position.y = 0.015;
    this.wetSheenMesh.visible = false;

    this.group.add(
      this.wetSheenMesh,
      this.footprintMesh,
      this.rustleMesh,
      this.weatherMesh,
      this.fireflyMesh,
    );
    this.disposables.push(
      wGeo,
      this.weatherMat,
      fGeo,
      this.fireflyMat,
      fpGeo,
      this.footprintMat,
      rGeo,
      this.rustleMat,
      sheenGeo,
      this.wetSheenMat,
    );

    for (let i = 0; i < MAX_WEATHER_PARTICLES; i += 1) {
      this.particles.push({
        x: (Math.random() - 0.5) * 26,
        y: Math.random() * 10,
        z: (Math.random() - 0.5) * 22,
        vx: 0,
        vy: -1,
        vz: 0,
        phase: Math.random() * Math.PI * 2,
        scale: 0.7 + Math.random() * 0.6,
      });
    }
    for (let i = 0; i < MAX_FIREFLIES; i += 1) {
      this.fireflies.push({
        x: (Math.random() - 0.5) * 22,
        y: 0.35 + Math.random() * 1.4,
        z: (Math.random() - 0.5) * 20,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public update(params: {
    dt: number;
    elapsedSec: number;
    mapId: string;
    mapName: string;
    mapWidth: number;
    mapHeight: number;
    isIndoor: boolean;
    stormActive: boolean;
    band: string;
    tier: 'cinematic' | 'balanced' | 'performance';
    reducedFlashing: boolean;
    isSouthPark?: boolean;
    playerX: number;
    playerZ: number;
    footprints: ReadonlyArray<{ x: number; y: number; life: number; maxLife: number; color: string }>;
    rustleParticles: ReadonlyArray<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
    }>;
  }): void {
    const quality = mapTierToGraphicsQuality(params.tier);
    const kind = inferVectormonWeatherKind(
      params.mapId,
      params.mapName,
      params.isIndoor,
      params.stormActive,
    );
    const count = Math.min(
      MAX_WEATHER_PARTICLES,
      getWeatherParticleCount(kind, quality, params.reducedFlashing),
    );
    this.activeKind = kind;
    this.activeCount = count;

    // Wet-floor reflection sheen strictly gated by environmentalWeather.ts
    const wetAllowed =
      !params.isIndoor &&
      shouldEnableWetFloorReflections(
        kind,
        quality,
        Boolean(params.isSouthPark),
        params.reducedFlashing,
      );
    this.wetSheenMesh.visible = wetAllowed;
    if (wetAllowed) {
      this.wetSheenMat.opacity = kind === 'rain' ? 0.065 : 0.03;
      this.wetSheenMesh.position.set(params.playerX, 0.014, params.playerZ);
    }

    // Weather particles
    this.weatherMesh.count = count;
    if (count > 0 && kind !== 'none') {
      const alphaMult = params.reducedFlashing ? 0.45 : 1.0;
      if (kind === 'rain') {
        this.weatherMat.color.setHex(0x93c5fd);
        this.weatherMat.opacity = 0.48 * alphaMult;
      } else if (kind === 'snow') {
        this.weatherMat.color.setHex(0xffffff);
        this.weatherMat.opacity = 0.78 * alphaMult;
      } else if (kind === 'embers') {
        this.weatherMat.color.setHex(0xfb923c);
        this.weatherMat.opacity = 0.72 * alphaMult;
      } else {
        this.weatherMat.color.setHex(0xcbd5e1);
        this.weatherMat.opacity = 0.55 * alphaMult;
      }

      const spanX = Math.max(20, params.mapWidth * 0.9);
      const spanZ = Math.max(18, params.mapHeight * 0.9);

      for (let i = 0; i < count; i += 1) {
        const p = this.particles[i]!;
        if (kind === 'rain') {
          p.x -= 2.2 * params.dt;
          p.y -= 13.5 * params.dt;
          if (p.y < 0) {
            p.y = 8.5 + Math.random() * 2;
            p.x = params.playerX + (Math.random() - 0.5) * spanX;
            p.z = params.playerZ + (Math.random() - 0.5) * spanZ;
          }
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(0, 0, -0.18);
          _dummy.scale.set(0.55, 1.85, 0.55);
        } else if (kind === 'embers') {
          p.x += Math.sin(params.elapsedSec * 2.3 + p.phase) * 0.9 * params.dt;
          p.y += (1.3 + p.scale * 0.8) * params.dt;
          if (p.y > 7.5) {
            p.y = 0.1;
            p.x = params.playerX + (Math.random() - 0.5) * spanX;
            p.z = params.playerZ + (Math.random() - 0.5) * spanZ;
          }
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(params.elapsedSec + p.phase, p.phase, 0);
          _dummy.scale.set(1.6, 0.24, 1.6);
        } else {
          const drift = kind === 'snow' ? 0.65 : 0.4;
          p.x += Math.sin(params.elapsedSec * 1.4 + p.phase) * drift * params.dt;
          p.y -= (kind === 'snow' ? 1.4 : 0.95) * params.dt;
          if (p.y < 0) {
            p.y = 7.5 + Math.random() * 1.5;
            p.x = params.playerX + (Math.random() - 0.5) * spanX;
            p.z = params.playerZ + (Math.random() - 0.5) * spanZ;
          }
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(0, p.phase, 0);
          _dummy.scale.set(1.7 * p.scale, 0.22 * p.scale, 1.7 * p.scale);
        }
        _dummy.updateMatrix();
        this.weatherMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.weatherMesh.instanceMatrix.needsUpdate = true;
    }

    // Dusk/Night fireflies outdoors (off for reducedFlashing or South Park matte)
    const wantFireflies =
      !params.isIndoor &&
      !params.isSouthPark &&
      !params.reducedFlashing &&
      (params.band === 'dusk' || params.band === 'night') &&
      kind !== 'rain' &&
      kind !== 'snow';
    this.fireflyMesh.count = wantFireflies ? MAX_FIREFLIES : 0;
    if (wantFireflies) {
      for (let i = 0; i < MAX_FIREFLIES; i += 1) {
        const f = this.fireflies[i]!;
        const glow = 0.55 + 0.45 * Math.sin(params.elapsedSec * 3.1 + f.phase);
        _dummy.position.set(
          params.playerX + (f.x * 0.6) + Math.sin(params.elapsedSec * 0.6 + f.phase) * 1.2,
          f.y + Math.sin(params.elapsedSec * 1.8 + f.phase * 2) * 0.25,
          params.playerZ + (f.z * 0.6) + Math.cos(params.elapsedSec * 0.5 + f.phase) * 1.1,
        );
        _dummy.rotation.set(0, params.elapsedSec + f.phase, 0);
        _dummy.scale.setScalar(glow);
        _dummy.updateMatrix();
        this.fireflyMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.fireflyMesh.instanceMatrix.needsUpdate = true;
    }

    // Boot footprints synced from VectormonEngine
    const fpCount = Math.min(MAX_FOOTPRINTS, params.footprints.length);
    this.footprintMesh.count = fpCount;
    for (let i = 0; i < fpCount; i += 1) {
      const fp = params.footprints[i]!;
      const wx = fp.x / TILE_PX - params.mapWidth * 0.5;
      const wz = fp.y / TILE_PX - params.mapHeight * 0.5;
      const ratio = Math.max(0.05, fp.life / Math.max(0.01, fp.maxLife));
      _dummy.position.set(wx, 0.022, wz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(ratio, 1, ratio);
      _dummy.updateMatrix();
      this.footprintMesh.setMatrixAt(i, _dummy.matrix);
      _color.set(fp.color || '#1e293b');
      this.footprintMesh.setColorAt(i, _color);
    }
    if (fpCount > 0) {
      this.footprintMesh.instanceMatrix.needsUpdate = true;
      if (this.footprintMesh.instanceColor) this.footprintMesh.instanceColor.needsUpdate = true;
    }

    // Tall-grass rustle bursts synced from VectormonEngine
    const rCount = Math.min(MAX_RUSTLE, params.rustleParticles.length);
    this.rustleMesh.count = rCount;
    for (let i = 0; i < rCount; i += 1) {
      const rp = params.rustleParticles[i]!;
      const wx = rp.x / TILE_PX - params.mapWidth * 0.5;
      const wz = rp.y / TILE_PX - params.mapHeight * 0.5;
      const ratio = Math.max(0.1, rp.life / Math.max(0.01, rp.maxLife));
      _dummy.position.set(wx, 0.16 + (1 - ratio) * 0.45, wz);
      _dummy.rotation.set(ratio * 2.2, params.elapsedSec * 4 + i, 0);
      _dummy.scale.setScalar(ratio);
      _dummy.updateMatrix();
      this.rustleMesh.setMatrixAt(i, _dummy.matrix);
      _color.set(rp.color || '#4ade80');
      this.rustleMesh.setColorAt(i, _color);
    }
    if (rCount > 0) {
      this.rustleMesh.instanceMatrix.needsUpdate = true;
      if (this.rustleMesh.instanceColor) this.rustleMesh.instanceColor.needsUpdate = true;
    }
  }

  public get currentWeather(): EnvironmentalWeatherKind {
    return this.activeKind;
  }

  public get currentParticleCount(): number {
    return this.activeCount;
  }

  public dispose(): void {
    for (let i = 0; i < this.disposables.length; i += 1) {
      this.disposables[i]!.dispose();
    }
    this.disposables.length = 0;
  }
}
