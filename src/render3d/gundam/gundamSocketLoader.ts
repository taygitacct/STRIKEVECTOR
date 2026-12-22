/**
 * Project G-COMMAND (Mobile Suit Command) — Zero-404 `.glb` Socket Loader
 * (`src/render3d/gundam/gundamSocketLoader.ts`)
 *
 * Follows `docs/GLB-3D-MODEL-SPEC.md`:
 * - Relative `./assets/models/gundam/<part_id>.glb` URLs (works in dev, itch.io, Electron).
 * - Cached `HEAD` probe verifies `Content-Type` is NOT `text/html` SPA fallback.
 * - Lazy-imports `GLTFLoader` ONLY if a `.glb` actually exists on disk, so pure
 *   procedural Gunpla rigs incur zero extra bytes and zero console 404 noise.
 */

import * as THREE from 'three';
import type { GundamSocketSlot } from '../../gundam/gundamTypes';
import { buildGundamPartGlbUrl } from './gundamRigTypes';

export interface GlbSocketFitOptions {
  readonly targetHeightM?: number;
  readonly alignBottomCenter?: boolean;
  readonly maxAnisotropy?: number;
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
}

const probeCache = new Map<string, Promise<boolean>>();
const templateCache = new Map<string, Promise<THREE.Group | null>>();

/** Clears probe/template caches (primarily for dev hot-reload or tests). */
export function clearGundamGlbCache(): void {
  probeCache.clear();
  templateCache.clear();
}

function isBinaryGlbContentType(contentType: string | null): boolean {
  if (!contentType) return true;
  const lower = contentType.toLowerCase();
  if (lower.includes('text/html') || lower.includes('application/json')) return false;
  return true;
}

/**
 * Probes whether a relative `.glb` asset exists without throwing or downloading
 * full bytes. Result is cached per URL for the lifetime of the session.
 */
export function probeGundamGlbExists(url: string): Promise<boolean> {
  const existing = probeCache.get(url);
  if (existing) return existing;

  const task = (async () => {
    if (typeof fetch !== 'function') return false;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) return false;
      return isBinaryGlbContentType(res.headers.get('content-type'));
    } catch {
      return false;
    }
  })();

  probeCache.set(url, task);
  return task;
}

function normalizeLoadedPart(root: THREE.Group, opts: GlbSocketFitOptions): void {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scale =
      opts.targetHeightM && size.y > 0.0001
        ? opts.targetHeightM / size.y
        : 1.0;

    if (scale !== 1.0) {
      root.scale.multiplyScalar(scale);
    }

    root.position.x -= center.x * scale;
    root.position.z -= center.z * scale;
    root.position.y -= opts.alignBottomCenter ? box.min.y * scale : center.y * scale;
  }

  const aniso = Math.max(1, opts.maxAnisotropy ?? 4);
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = opts.castShadow ?? true;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.anisotropy = aniso;
      }
      if (std.normalMap) std.normalMap.anisotropy = aniso;
      if (std.roughnessMap) std.roughnessMap.anisotropy = aniso;
    }
  });
}

/**
 * Loads and caches a normalized `.glb` part template if present on disk.
 * Returns `null` silently if missing (caller retains procedural Gunpla mesh).
 */
export function loadGundamPartGlbTemplate(
  partId: string,
  opts: GlbSocketFitOptions = {},
): Promise<THREE.Group | null> {
  const url = buildGundamPartGlbUrl(partId);
  const cached = templateCache.get(url);
  if (cached) return cached;

  const task = (async () => {
    const exists = await probeGundamGlbExists(url);
    if (!exists) return null;

    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      const container = new THREE.Group();
      container.name = `glb_part_${partId}`;
      container.add(gltf.scene);
      normalizeLoadedPart(container, opts);
      return container;
    } catch {
      return null;
    }
  })();

  templateCache.set(url, task);
  return task;
}

/** Disposes geometries & materials owned exclusively by replaced procedural socket meshes. */
export function disposeGroupSubtree(group: THREE.Group): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    if (mesh.userData?.ownsMaterial) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m.dispose();
    }
  });
}

/**
 * Attempts a non-blocking upgrade of an articulated rig socket from procedural
 * kitbash geometry to an optional perfected `.glb` part. If missing or aborted,
 * the procedural mesh remains untouched with zero console errors.
 */
export async function tryUpgradeRigSocketWithGlb(
  socketGroup: THREE.Group,
  slot: GundamSocketSlot,
  partId: string,
  opts: GlbSocketFitOptions = {},
  signal?: AbortSignal,
): Promise<boolean> {
  const template = await loadGundamPartGlbTemplate(partId, opts);
  if (!template || signal?.aborted || !socketGroup.parent) return false;

  const replacement = template.clone(true);
  replacement.userData.socketSlot = slot;
  replacement.userData.partId = partId;
  replacement.userData.isGlbOverride = true;

  for (const child of [...socketGroup.children]) {
    if (child.userData?.preserveOnGlbSwap) continue;
    socketGroup.remove(child);
    if (child instanceof THREE.Group) {
      disposeGroupSubtree(child);
    }
  }

  socketGroup.add(replacement);
  return true;
}
