/**
 * Project-Wide Visual Edition & HD-2D Preference Persistence (`src/rendering/renderEdition.ts`).
 *
 * Provides one shared `renderEdition: 'classic' | 'hd2d'` switch read across
 * the entire app alongside `graphicsQuality.ts`, plus persisted HD-2D LUT and
 * Time-of-Day preferences.
 *
 * NON-NEGOTIABLE INVARIANT (`AGENTS.md` §4F):
 * South Park mode (`south_park`) MUST remain strictly matte 2D construction paper
 * — `resolveEffectiveRenderEdition(edition, 'south_park')` always returns `'classic'`.
 */

import type { AccessibilityLutId, TimeOfDayBand } from '../sim/contracts.ts';
import type { Hd2dPostFxTierId } from '../sim/lightingMath.ts';
import type { GraphicsQualityId } from './graphicsQuality.ts';

export type RenderEditionId = 'classic' | 'hd2d';
export type TodOverrideId = 'auto' | TimeOfDayBand;

export const RENDER_EDITION_STORAGE_KEY = 'strikevector_render_edition_v1';
export const HD2D_LUT_STORAGE_KEY = 'strikevector_hd2d_lut_v1';
export const HD2D_TOD_STORAGE_KEY = 'strikevector_hd2d_tod_v1';

export const ACCESSIBILITY_LUT_OPTIONS: ReadonlyArray<{
  id: AccessibilityLutId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'standard_hd2d', label: 'Standard HD-2D', shortLabel: 'Standard' },
  { id: 'warm_nostalgia', label: 'Warm Nostalgia', shortLabel: 'Warm' },
  { id: 'crisp_daylight', label: 'Crisp Daylight', shortLabel: 'Daylight' },
  { id: 'high_contrast_night', label: 'High-Contrast Night', shortLabel: 'Hi-Contrast' },
  { id: 'classic_4shade', label: 'Classic 4-Shade Handheld', shortLabel: '4-Shade' },
];

export const TOD_OVERRIDE_OPTIONS: ReadonlyArray<{
  id: TodOverrideId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'auto', label: 'Auto (Clock)', shortLabel: 'Auto' },
  { id: 'morning', label: 'Morning', shortLabel: 'Morn' },
  { id: 'day', label: 'Day', shortLabel: 'Day' },
  { id: 'dusk', label: 'Dusk', shortLabel: 'Dusk' },
  { id: 'night', label: 'Night', shortLabel: 'Night' },
];

function safeGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore private-mode / quota errors
  }
}

export function loadRenderEdition(): RenderEditionId {
  const raw = safeGet(RENDER_EDITION_STORAGE_KEY);
  return raw === 'hd2d' ? 'hd2d' : 'classic';
}

export function saveRenderEdition(edition: RenderEditionId): void {
  safeSet(RENDER_EDITION_STORAGE_KEY, edition);
}

export function toggleRenderEdition(current: RenderEditionId): RenderEditionId {
  return current === 'hd2d' ? 'classic' : 'hd2d';
}

/** Always forces `south_park` back to `'classic'` matte construction paper. */
export function resolveEffectiveRenderEdition(
  preferred: RenderEditionId,
  mode?: string | null,
): RenderEditionId {
  if (mode === 'south_park') return 'classic';
  return preferred;
}

export function mapGraphicsQualityToPostFxTier(quality: GraphicsQualityId): Hd2dPostFxTierId {
  if (quality === 'ultra') return 'cinematic';
  if (quality === 'high') return 'balanced';
  return 'performance';
}

export function loadHd2dLut(): AccessibilityLutId {
  const raw = safeGet(HD2D_LUT_STORAGE_KEY);
  if (
    raw === 'standard_hd2d' ||
    raw === 'warm_nostalgia' ||
    raw === 'crisp_daylight' ||
    raw === 'high_contrast_night' ||
    raw === 'classic_4shade'
  ) {
    return raw;
  }
  return 'standard_hd2d';
}

export function saveHd2dLut(lut: AccessibilityLutId): void {
  safeSet(HD2D_LUT_STORAGE_KEY, lut);
}

export function loadHd2dTod(): TodOverrideId {
  const raw = safeGet(HD2D_TOD_STORAGE_KEY);
  if (
    raw === 'auto' ||
    raw === 'morning' ||
    raw === 'day' ||
    raw === 'dusk' ||
    raw === 'night'
  ) {
    return raw;
  }
  return 'auto';
}

export function saveHd2dTod(tod: TodOverrideId): void {
  safeSet(HD2D_TOD_STORAGE_KEY, tod);
}
