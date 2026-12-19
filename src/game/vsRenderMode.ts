/**
 * Vampire Survivors Renderer Mode & GPU Batching Helpers (Section 1.4)
 * - Supports high-density PixiJS v8 WebGL2 horde batching for 1,000+ entities
 * - Clean fallback to Canvas 2D whenever WebGL is unavailable or user toggles it
 */

export type VsRenderMode = 'webgl_pixi' | 'canvas2d';

export const VS_RENDER_MODE_STORAGE_KEY = 'strikevector_vs_render_mode_v1';
export const VS_WEBGL_MAX_ENEMIES = 1600;
export const VS_WEBGL_MAX_GEMS = 1200;

export function loadVsRenderMode(): VsRenderMode {
  try {
    if (typeof localStorage === 'undefined') return 'webgl_pixi';
    const raw = localStorage.getItem(VS_RENDER_MODE_STORAGE_KEY);
    return raw === 'canvas2d' ? 'canvas2d' : 'webgl_pixi';
  } catch {
    return 'webgl_pixi';
  }
}

export function saveVsRenderMode(mode: VsRenderMode): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(VS_RENDER_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore quota issues
  }
}

/** Check whether browser environment can safely create a WebGL/WebGL2 context. */
export function isWebGLAvailable(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** Convert world coordinate to zoomed screen coordinate matching VS Canvas camera. */
export function worldToVsScreen(
  worldX: number,
  worldY: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  shakeX = 0,
  shakeY = 0,
): { x: number; y: number } {
  return {
    x: (worldX - camX) * zoom + viewW * 0.5 + shakeX,
    y: (worldY - camY) * zoom + viewH * 0.5 + shakeY,
  };
}

/** Compute capped pool allocation counts keeping GPU memory predictable. */
export function computePoolUsage(
  enemyCount: number,
  gemCount: number,
  maxEnemies = VS_WEBGL_MAX_ENEMIES,
  maxGems = VS_WEBGL_MAX_GEMS,
): { activeEnemies: number; overflowEnemies: number; activeGems: number; overflowGems: number } {
  const safeE = Math.max(0, Math.floor(enemyCount));
  const safeG = Math.max(0, Math.floor(gemCount));
  return {
    activeEnemies: Math.min(safeE, maxEnemies),
    overflowEnemies: Math.max(0, safeE - maxEnemies),
    activeGems: Math.min(safeG, maxGems),
    overflowGems: Math.max(0, safeG - maxGems),
  };
}

/** Parse CSS hex color (#rrggbb or #rgb) into PixiJS numeric tint. */
export function parseHexTint(hex: string | undefined, fallback = 0x38bdf8): number {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const exp = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    const parsed = parseInt(exp, 16);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  if (clean.length >= 6) {
    const parsed = parseInt(clean.slice(0, 6), 16);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}
