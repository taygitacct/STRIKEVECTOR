/**
 * High-performance `InstancedMesh` cylindrical billboard renderer
 * (`src/render3d/InstancedBillboardLayer.ts`).
 *
 * Implements Guide 02 production invariants:
 * - Uses per-instance `InstancedBufferAttribute('aUvRect', 4)` (`[u0, v0, uScale, vScale]`),
 *   `aTint` (`vec3`), and `aHitFlash` (`float`) — NEVER mutates shared `THREE.Texture.offset`
 *   (Verified Gotcha #2 fixed!).
 * - Mirrors `aUvRect` inside `customDepthMaterial` (`RGBADepthPacking`) so cast
 *   shadows stay locked to every animated frame and directional row.
 * - Cylindrical Y-axis billboarding keeps upright pixel cards readable from angled
 *   diorama cameras.
 * - Zero-allocation module-scope basis vectors computed once per frame.
 * - ±6° facing hysteresis prevents diagonal row strobing.
 * - Grounded elliptical contact shadow decals directly beneath every actor.
 */

import * as THREE from 'three';

export interface BillboardActorInput {
  x: number;
  y: number;
  z: number;
  /** Desired world movement vector (or facing intent when pressing against walls). */
  moveX: number;
  moveZ: number;
  isMoving: boolean;
  /** Linear or hex tint (multiplied over neutral sprite shirt/cap pixels). */
  tintHex: string;
  scale?: number;
  /** `0..1` damage/telegraph flash pulse. */
  hitFlash?: number;
  /** Override facing row (`0=Down, 1=Left, 2=Right, 3=Up`). */
  forcedRow?: number;
}

// Module-scope zero-GC scratch helpers (Guide 02 §4.2)
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _dummyPos = new THREE.Vector3();
const _dummyScale = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

/** Deadband around 45° quadrant borders to eliminate diagonal facing flicker. */
const HYSTERESIS_RAD = (6 * Math.PI) / 180;

/**
 * Pure helper computing camera-relative 4-directional row with ±6° hysteresis.
 * Row layout: `0 = Down`, `1 = Left`, `2 = Right`, `3 = Up`.
 */
export function computeFacingRow4WithHysteresis(
  moveX: number,
  moveZ: number,
  camFwdX: number,
  camFwdZ: number,
  camRightX: number,
  camRightZ: number,
  prevRow: number,
): number {
  const relForward = moveX * camFwdX + moveZ * camFwdZ;
  const relRight = moveX * camRightX + moveZ * camRightZ;
  const angle = Math.atan2(relRight, -relForward); // 0 = Down, +PI/2 = Right, -PI/2 = Left, +-PI = Up

  // Keep previous row inside the expanded ±(45° + 6°) sector
  if (prevRow === 0 && Math.abs(angle) < Math.PI * 0.25 + HYSTERESIS_RAD) return 0;
  if (prevRow === 2 && angle > Math.PI * 0.25 - HYSTERESIS_RAD && angle < Math.PI * 0.75 + HYSTERESIS_RAD) return 2;
  if (prevRow === 1 && angle < -Math.PI * 0.25 + HYSTERESIS_RAD && angle > -Math.PI * 0.75 - HYSTERESIS_RAD) return 1;
  if (prevRow === 3 && (angle > Math.PI * 0.75 - HYSTERESIS_RAD || angle < -Math.PI * 0.75 + HYSTERESIS_RAD)) return 3;

  if (angle >= -Math.PI * 0.25 && angle < Math.PI * 0.25) return 0;
  if (angle >= Math.PI * 0.25 && angle < Math.PI * 0.75) return 2;
  if (angle >= -Math.PI * 0.75 && angle < -Math.PI * 0.25) return 1;
  return 3;
}

function patchBillboardVertexAndFragment(
  shader: THREE.WebGLProgramParametersWithUniforms,
  isDepthPass: boolean,
): void {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
       attribute vec4 aUvRect;
       ${isDepthPass ? '' : 'attribute vec3 aTint;\nattribute float aHitFlash;\nvarying vec3 vActorTint;\nvarying float vHitFlash;'}`,
    )
    .replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
       #ifdef USE_MAP
         vMapUv = aUvRect.xy + uv * aUvRect.zw;
       #endif
       ${isDepthPass ? '' : 'vActorTint = aTint;\nvHitFlash = aHitFlash;'}`,
    );

  if (!isDepthPass) {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vActorTint;
         varying float vHitFlash;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Tint bright neutral cloth/cap pixels while preserving skin (#fde6c4 linear) & dark outlines
         float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
         float isCloth = smoothstep(0.58, 0.85, lum) * step(0.22, length(diffuseColor.rgb - vec3(0.982, 0.791, 0.552)));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vActorTint, isCloth * 0.9);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.94), clamp(vHitFlash, 0.0, 1.0));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Modulate readability lift by sprite albedo so dark outlines/eyes stay crisp (zero flat wash)
         totalEmissiveRadiance *= diffuseColor.rgb;`,
      );
  }
}

export class InstancedBillboardLayer {
  public readonly group = new THREE.Group();
  public readonly capacity: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly fps: number;
  private readonly spriteMesh: THREE.InstancedMesh;
  private readonly spriteMat: THREE.MeshStandardMaterial;
  private readonly shadowDecals: THREE.InstancedMesh;
  private readonly uvRectData: Float32Array;
  private readonly tintData: Float32Array;
  private readonly hitFlashData: Float32Array;
  private readonly uvRectAttr: THREE.InstancedBufferAttribute;
  private readonly tintAttr: THREE.InstancedBufferAttribute;
  private readonly hitFlashAttr: THREE.InstancedBufferAttribute;
  private readonly actorRow: Uint8Array;
  private readonly actorAnimTimer: Float32Array;
  private readonly actorCol: Uint8Array;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(
    texture: THREE.Texture,
    options: {
      capacity?: number;
      columns?: number;
      rows?: number;
      fps?: number;
      width?: number;
      height?: number;
      castShadows?: boolean;
    } = {},
  ) {
    this.capacity = Math.max(1, options.capacity ?? 64);
    this.cols = options.columns ?? 2;
    this.rows = options.rows ?? 4;
    this.fps = options.fps ?? 6;
    const width = options.width ?? 0.96;
    const height = options.height ?? 1.18;

    const geo = new THREE.PlaneGeometry(width, height);
    // Anchor bottom-center feet flush on ground y = 0 (Guide 02 §5)
    geo.translate(0, height * 0.5, 0);
    // Bias normals slightly upward so back-lit pixel cards stay readable (Guide 08 §5)
    const normAttr = geo.getAttribute('normal');
    for (let i = 0; i < normAttr.count; i += 1) {
      normAttr.setXYZ(i, 0, 0.7, 0.71);
    }
    normAttr.needsUpdate = true;

    this.uvRectData = new Float32Array(this.capacity * 4);
    this.tintData = new Float32Array(this.capacity * 3);
    this.hitFlashData = new Float32Array(this.capacity);
    this.uvRectAttr = new THREE.InstancedBufferAttribute(this.uvRectData, 4);
    this.tintAttr = new THREE.InstancedBufferAttribute(this.tintData, 3);
    this.hitFlashAttr = new THREE.InstancedBufferAttribute(this.hitFlashData, 1);
    geo.setAttribute('aUvRect', this.uvRectAttr);
    geo.setAttribute('aTint', this.tintAttr);
    geo.setAttribute('aHitFlash', this.hitFlashAttr);

    const mat = new THREE.MeshStandardMaterial({
      map: texture,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.12,
      emissive: new THREE.Color(0xc8d8f0),
      emissiveIntensity: 0.0,
    });
    this.spriteMat = mat;
    mat.onBeforeCompile = (shader) => patchBillboardVertexAndFragment(shader, false);

    // Mirror exact `aUvRect` sampling inside customDepthMaterial for crisp synced shadows
    const depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: texture,
      alphaTest: 0.5,
    });
    depthMat.onBeforeCompile = (shader) => patchBillboardVertexAndFragment(shader, true);

    this.spriteMesh = new THREE.InstancedMesh(geo, mat, this.capacity);
    this.spriteMesh.name = 'hd2d_instanced_billboards';
    this.spriteMesh.customDepthMaterial = depthMat;
    this.spriteMesh.castShadow = Boolean(options.castShadows);
    this.spriteMesh.receiveShadow = false;
    this.spriteMesh.frustumCulled = false;
    this.spriteMesh.count = 0;

    // Grounded elliptical contact shadow decals beneath every actor
    const contactGeo = new THREE.CircleGeometry(width * 0.36, 12);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      color: 0x050914,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.shadowDecals = new THREE.InstancedMesh(contactGeo, contactMat, this.capacity);
    this.shadowDecals.name = 'hd2d_contact_shadows';
    this.shadowDecals.frustumCulled = false;
    this.shadowDecals.count = 0;

    this.actorRow = new Uint8Array(this.capacity);
    this.actorAnimTimer = new Float32Array(this.capacity);
    this.actorCol = new Uint8Array(this.capacity);

    this.group.add(this.shadowDecals, this.spriteMesh);
    this.disposables.push(geo, mat, depthMat, contactGeo, contactMat);
  }

  public update(
    dt: number,
    actors: readonly BillboardActorInput[],
    camera: THREE.Camera,
  ): void {
    const count = Math.min(this.capacity, actors.length);
    this.spriteMesh.count = count;
    this.shadowDecals.count = count;
    if (count === 0) return;

    // Compute camera basis ONCE per frame (zero heap allocations)
    camera.getWorldDirection(_camForward);
    _camForward.y = 0;
    if (_camForward.lengthSq() < 1e-6) _camForward.set(0, 0, -1);
    else _camForward.normalize();
    _camRight.crossVectors(_camForward, _upAxis).normalize();

    // Cylindrical Y-axis billboard rotation facing camera yaw
    const billboardYaw = Math.atan2(-_camForward.x, -_camForward.z);
    _dummyQuat.setFromAxisAngle(_upAxis, billboardYaw);

    const cellU = 1 / this.cols;
    const cellV = 1 / this.rows;
    const padU = cellU * (1 / 18);
    const padV = cellV * (1 / 22);
    const frameDur = 1 / this.fps;

    for (let i = 0; i < count; i += 1) {
      const a = actors[i]!;
      let row = this.actorRow[i]!;
      if (typeof a.forcedRow === 'number') {
        row = Math.max(0, Math.min(this.rows - 1, a.forcedRow));
      } else if (Math.hypot(a.moveX, a.moveZ) > 0.001) {
        row = computeFacingRow4WithHysteresis(
          a.moveX,
          a.moveZ,
          _camForward.x,
          _camForward.z,
          _camRight.x,
          _camRight.z,
          row,
        );
      }
      this.actorRow[i] = row;

      let col = this.actorCol[i]!;
      if (a.isMoving) {
        const nextT = this.actorAnimTimer[i]! + dt;
        if (nextT >= frameDur) {
          this.actorAnimTimer[i] = nextT - frameDur;
          col = (col + 1) % this.cols;
        } else {
          this.actorAnimTimer[i] = nextT;
        }
      } else {
        this.actorAnimTimer[i] = 0;
        col = 0;
      }
      this.actorCol[i] = col;

      // Sprite instance transform (grounded pivot)
      const sc = a.scale ?? 1;
      _dummyPos.set(a.x, a.y, a.z);
      _dummyScale.set(sc, sc, sc);
      _mat4.compose(_dummyPos, _dummyQuat, _dummyScale);
      this.spriteMesh.setMatrixAt(i, _mat4);

      // Grounded contact shadow decal
      _dummyPos.set(a.x, a.y + 0.02, a.z);
      _dummyScale.set(sc, 1, sc * 0.72);
      _mat4.identity().setPosition(_dummyPos).scale(_dummyScale);
      this.shadowDecals.setMatrixAt(i, _mat4);

      // Per-instance UV rectangle (`[uOffset, vOffset, uScale, vScale]`)
      const uIdx = i * 4;
      this.uvRectData[uIdx] = col * cellU + padU;
      this.uvRectData[uIdx + 1] = 1 - (row + 1) * cellV + padV;
      this.uvRectData[uIdx + 2] = cellU - padU * 2;
      this.uvRectData[uIdx + 3] = cellV - padV * 2;

      // Per-instance tint & hit-flash
      _color.set(a.tintHex);
      const tIdx = i * 3;
      this.tintData[tIdx] = _color.r;
      this.tintData[tIdx + 1] = _color.g;
      this.tintData[tIdx + 2] = _color.b;
      this.hitFlashData[i] = a.hitFlash ?? 0;
    }

    this.spriteMesh.instanceMatrix.needsUpdate = true;
    this.shadowDecals.instanceMatrix.needsUpdate = true;
    this.uvRectAttr.needsUpdate = true;
    this.tintAttr.needsUpdate = true;
    this.hitFlashAttr.needsUpdate = true;
  }

  /**
   * Maintains the Guide 08 `readabilityFloor` on pixel billboards so actors
   * never sink into unreadable black silhouettes at night or in storms, while
   * keeping daytime sprites completely free of flat emissive wash.
   */
  public setAmbientFloor(minSpriteAmbient: number, tintHex?: string, darknessFactor = 0): void {
    const clampedDarkness = Math.max(0, Math.min(1, darknessFactor));
    if (clampedDarkness <= 0.01) {
      this.spriteMat.emissiveIntensity = 0.0;
      return;
    }
    const clamped = Math.max(0.4, Math.min(1.0, minSpriteAmbient));
    // Gentle albedo-multiplied lift only when dark (0..~0.18 at deep night)
    this.spriteMat.emissiveIntensity = Math.min(0.2, clampedDarkness * (0.1 + (clamped - 0.4) * 0.25));
    if (tintHex) {
      this.spriteMat.emissive.set(tintHex);
    }
  }

  public dispose(): void {
    for (let i = 0; i < this.disposables.length; i += 1) {
      this.disposables[i]!.dispose();
    }
    this.disposables.length = 0;
  }
}
