export type GraphicsQualityId = 'classic' | 'high' | 'ultra';

export interface GraphicsQualityProfile {
  id: GraphicsQualityId;
  label: string;
  shortLabel: string;
  description: string;
  enableGi: boolean;
  cascadeCount: number;
  ambientStrength: number;
  giStrength: number;
  emissiveBoost: number;
  normalStrength: number;
  useNormals: boolean;
  enableBloom: boolean;
  bloomScale: number;
  bloomThreshold: number;
  bloomBlur: number;
}

export const GRAPHICS_QUALITY_STORAGE_KEY = 'strikevector_graphics_quality';

export const GRAPHICS_QUALITY_PROFILES: Record<GraphicsQualityId, GraphicsQualityProfile> = {
  classic: {
    id: 'classic',
    label: 'Classic',
    shortLabel: 'Classic',
    description: 'Original crisp vector rendering with no GI or bloom passes.',
    enableGi: false,
    cascadeCount: 0,
    ambientStrength: 1.0,
    giStrength: 0.0,
    emissiveBoost: 0.0,
    normalStrength: 0.0,
    useNormals: false,
    enableBloom: false,
    bloomScale: 0,
    bloomThreshold: 1,
    bloomBlur: 0,
  },
  high: {
    id: 'high',
    label: 'High / GI',
    shortLabel: 'High · GI',
    description: 'Real-time 2D Radiance Cascades GI (4 cascades), normal relief, and subtle bloom.',
    enableGi: true,
    cascadeCount: 4,
    ambientStrength: 0.8,
    giStrength: 0.62,
    emissiveBoost: 1.45,
    normalStrength: 0.36,
    useNormals: true,
    enableBloom: true,
    bloomScale: 0.42,
    bloomThreshold: 0.62,
    bloomBlur: 4,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    shortLabel: 'Ultra',
    description: 'Deep 5-cascade Radiance Cascades GI, stronger surface relief, and rich bloom.',
    enableGi: true,
    cascadeCount: 5,
    ambientStrength: 0.72,
    giStrength: 0.88,
    emissiveBoost: 1.85,
    normalStrength: 0.52,
    useNormals: true,
    enableBloom: true,
    bloomScale: 0.62,
    bloomThreshold: 0.52,
    bloomBlur: 6,
  },
};

const ORDER: GraphicsQualityId[] = ['classic', 'high', 'ultra'];

export function cycleGraphicsQuality(current: GraphicsQualityId): GraphicsQualityId {
  const idx = ORDER.indexOf(current);
  return ORDER[(idx + 1) % ORDER.length];
}

export function loadGraphicsQuality(): GraphicsQualityId {
  try {
    const raw = window.localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY);
    if (raw === 'classic' || raw === 'high' || raw === 'ultra') return raw;
  } catch {
    // Ignore storage errors (private mode / headless)
  }
  return 'high';
}

export function saveGraphicsQuality(id: GraphicsQualityId): void {
  try {
    window.localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}
