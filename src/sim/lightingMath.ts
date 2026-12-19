/**
 * Pure Linear-Space Lighting & Post-FX Math (`src/sim/lightingMath.ts`).
 *
 * STRICT INVARIANT: ZERO imports from `three`, `pixi.js`, `react`, or DOM globals
 * so all TOD interpolation, shadow-angle hysteresis, readability floors, and
 * tier-budget rules remain 100% unit-testable in headless Node.js.
 *
 * Aligned with `/docs/Upgrade-Docs/03-post-processing-tiltshift-dof-and-bloom.md`
 * and `/docs/Upgrade-Docs/08-palette-luts-and-day-night-lighting-spec.md`.
 */

import {
  CANONICAL_TOD_MIN_SPRITE_AMBIENT,
  type AccessibilityLutId,
  type BiomeModifier,
  type PalettePreset,
  type StormOverride,
  type TimeOfDayBand,
} from './contracts.ts';

export type Hd2dPostFxTierId = 'cinematic' | 'balanced' | 'performance';

export interface LutGradingSpec {
  id: AccessibilityLutId;
  label: string;
  contrast: number;
  saturation: number;
  warmth: number;
  shadowTint: string;
  highlightTint: string;
  strength: number;
  fourShadeMode: boolean;
}

export interface LightingPresetLibrary {
  version: number;
  timeOfDay: Record<TimeOfDayBand, PalettePreset>;
  biomes: Record<string, BiomeModifier>;
  storms: Record<string, StormOverride>;
  luts: Record<AccessibilityLutId, LutGradingSpec>;
}

export interface Hd2dPostFxTierBudget {
  id: Hd2dPostFxTierId;
  label: string;
  useComposer: boolean;
  enableDof: boolean;
  dofBlurScale: number;
  dofBandWidth: number;
  enableBloom: boolean;
  bloomStrengthMultiplier: number;
  bloomThreshold: number;
  bloomRadius: number;
  shadowMapSize: number;
  maxShadowPointLights: number;
  maxPointLights: number;
  pixelRatioCap: number;
  enableLutAndGrade: boolean;
}

export interface ResolvedLightingState {
  preset: PalettePreset;
  band: TimeOfDayBand;
  windSwayMultiplier: number;
  vignetteStrength: number;
}

export interface LinearRgb {
  r: number;
  g: number;
  b: number;
}

export const TOD_BAND_CENTERS_HOURS: Readonly<Record<TimeOfDayBand, number>> = {
  morning: 7.5,
  day: 13.5,
  dusk: 18.5,
  night: 0.5,
};

const TOD_BAND_CLOCK_ANCHORS: ReadonlyArray<{ band: TimeOfDayBand; hour: number }> = [
  { band: 'night', hour: 0.5 },
  { band: 'morning', hour: 7.5 },
  { band: 'day', hour: 13.5 },
  { band: 'dusk', hour: 18.5 },
  { band: 'night', hour: 24.5 },
];

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Standard IEC 61966-2-1 sRGB channel -> linear light conversion. */
export function srgbChannelToLinear(c: number): number {
  const x = clamp01(c);
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

/** Standard linear light -> IEC 61966-2-1 sRGB channel conversion. */
export function linearChannelToSrgb(c: number): number {
  const x = clamp01(c);
  return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

export function hexToLinearRgb(hex: string): LinearRgb {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) {
    return { r: 0, g: 0, b: 0 };
  }
  const sr = ((num >> 16) & 255) / 255;
  const sg = ((num >> 8) & 255) / 255;
  const sb = (num & 255) / 255;
  return {
    r: srgbChannelToLinear(sr),
    g: srgbChannelToLinear(sg),
    b: srgbChannelToLinear(sb),
  };
}

export function linearRgbToHex(rgb: LinearRgb): string {
  const toByte = (v: number) =>
    Math.round(clamp01(linearChannelToSrgb(v)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

/** Interpolates two hex colors strictly in linear RGB (avoids muddy dusk grays, Gotcha #5). */
export function lerpHexLinear(hexA: string, hexB: string, t: number): string {
  const k = clamp01(t);
  const a = hexToLinearRgb(hexA);
  const b = hexToLinearRgb(hexB);
  return linearRgbToHex({
    r: lerp(a.r, b.r, k),
    g: lerp(a.g, b.g, k),
    b: lerp(a.b, b.b, k),
  });
}

/** Shortest signed angle delta in degrees (`[-180, 180]`). */
export function shortestAngleDeltaDeg(fromDeg: number, toDeg: number): number {
  let d = ((toDeg - fromDeg + 180) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

export function lerpAngleDeg(fromDeg: number, toDeg: number, t: number): number {
  return (fromDeg + shortestAngleDeltaDeg(fromDeg, toDeg) * clamp01(t) + 360) % 360;
}

/**
 * Returns `true` when sun angle changed enough (`>= thresholdDeg`, default `0.5°`)
 * to warrant updating the directional shadow camera without causing shimmer.
 */
export function shouldUpdateShadowDirection(
  prevElevDeg: number,
  prevAzimDeg: number,
  nextElevDeg: number,
  nextAzimDeg: number,
  thresholdDeg = 0.5,
): boolean {
  const dElev = Math.abs(nextElevDeg - prevElevDeg);
  const dAzim = Math.abs(shortestAngleDeltaDeg(prevAzimDeg, nextAzimDeg));
  return dElev >= thresholdDeg || dAzim >= thresholdDeg;
}

export function classifyTimeOfDayBand(hour: number): TimeOfDayBand {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

export function interpolatePalettePresets(
  a: PalettePreset,
  b: PalettePreset,
  t: number,
): PalettePreset {
  const k = clamp01(t);
  return {
    id: k < 0.5 ? a.id : b.id,
    biome: k < 0.5 ? a.biome : b.biome,
    timeBand: k < 0.5 ? a.timeBand : b.timeBand,
    sun: {
      color: lerpHexLinear(a.sun.color, b.sun.color, k),
      intensity: lerp(a.sun.intensity, b.sun.intensity, k),
      azimuthDeg: lerpAngleDeg(a.sun.azimuthDeg, b.sun.azimuthDeg, k),
      elevationDeg: lerp(a.sun.elevationDeg, b.sun.elevationDeg, k),
      castShadow: k < 0.5 ? a.sun.castShadow : b.sun.castShadow,
    },
    hemisphere: {
      skyColor: lerpHexLinear(a.hemisphere.skyColor, b.hemisphere.skyColor, k),
      groundColor: lerpHexLinear(a.hemisphere.groundColor, b.hemisphere.groundColor, k),
      intensity: lerp(a.hemisphere.intensity, b.hemisphere.intensity, k),
    },
    fog: {
      type: 'FogExp2',
      color: lerpHexLinear(a.fog.color, b.fog.color, k),
      density: lerp(a.fog.density, b.fog.density, k),
    },
    practicalLights: {
      lanternColor: lerpHexLinear(a.practicalLights.lanternColor, b.practicalLights.lanternColor, k),
      lanternIntensityMultiplier: lerp(
        a.practicalLights.lanternIntensityMultiplier,
        b.practicalLights.lanternIntensityMultiplier,
        k,
      ),
      emissiveWindowMultiplier: lerp(
        a.practicalLights.emissiveWindowMultiplier,
        b.practicalLights.emissiveWindowMultiplier,
        k,
      ),
      maxShadowPointLights: Math.round(
        lerp(a.practicalLights.maxShadowPointLights, b.practicalLights.maxShadowPointLights, k),
      ),
      maxPointLights: Math.round(
        lerp(a.practicalLights.maxPointLights, b.practicalLights.maxPointLights, k),
      ),
    },
    grading: {
      exposure: lerp(a.grading.exposure, b.grading.exposure, k),
      contrast: lerp(a.grading.contrast, b.grading.contrast, k),
      saturation: lerp(a.grading.saturation, b.grading.saturation, k),
      lutStrength: lerp(a.grading.lutStrength, b.grading.lutStrength, k),
      shadowTint: lerpHexLinear(a.grading.shadowTint, b.grading.shadowTint, k),
      highlightTint: lerpHexLinear(a.grading.highlightTint, b.grading.highlightTint, k),
    },
    bloom: {
      // Never drop HDR threshold below 1.0 so terrain stays crisp (Guide 03 §2)
      luminanceThreshold: Math.max(1.0, lerp(a.bloom.luminanceThreshold, b.bloom.luminanceThreshold, k)),
      intensity: lerp(a.bloom.intensity, b.bloom.intensity, k),
    },
    readabilityFloor: {
      minSpriteAmbient: Math.max(
        CANONICAL_TOD_MIN_SPRITE_AMBIENT,
        lerp(a.readabilityFloor.minSpriteAmbient, b.readabilityFloor.minSpriteAmbient, k),
      ),
      playerRimLightIntensity: lerp(
        a.readabilityFloor.playerRimLightIntensity,
        b.readabilityFloor.playerRimLightIntensity,
        k,
      ),
    },
  };
}

/**
 * Resolves the full stacked lighting state from:
 * 1. Base Time-of-Day layer (interpolated in linear RGB around the 24h clock)
 * 2. Optional Biome modifier
 * 3. Optional Storm override (reduces sun -35%, shifts fog, cranks wind sway & vignette)
 * Enforces `minSpriteAmbient >= 0.40` and `bloom.luminanceThreshold >= 1.0`.
 */
export function resolveLightingForClock(
  hourFloat: number,
  library: LightingPresetLibrary,
  biomeId = 'default',
  stormId: string | null = null,
): ResolvedLightingState {
  const h = ((hourFloat % 24) + 24) % 24;
  // Normalize into `[0.5, 24.5)` so midnight wrap interpolates seamlessly
  const wrapped = h < 0.5 ? h + 24 : h;

  let startAnchor = TOD_BAND_CLOCK_ANCHORS[0]!;
  let endAnchor = TOD_BAND_CLOCK_ANCHORS[1]!;
  for (let i = 0; i < TOD_BAND_CLOCK_ANCHORS.length - 1; i += 1) {
    const a = TOD_BAND_CLOCK_ANCHORS[i]!;
    const b = TOD_BAND_CLOCK_ANCHORS[i + 1]!;
    if (wrapped >= a.hour && wrapped <= b.hour) {
      startAnchor = a;
      endAnchor = b;
      break;
    }
  }
  const span = Math.max(0.001, endAnchor.hour - startAnchor.hour);
  const rawT = clamp01((wrapped - startAnchor.hour) / span);
  // Smoothstep for gentle sunrise/sunset arcs
  const smoothT = rawT * rawT * (3 - 2 * rawT);

  const basePreset = interpolatePalettePresets(
    library.timeOfDay[startAnchor.band],
    library.timeOfDay[endAnchor.band],
    smoothT,
  );

  // Layer 2: Composable Biome Modifier
  const biome = library.biomes[biomeId] ?? library.biomes.default;
  let preset: PalettePreset = basePreset;
  if (biome) {
    const fogColor = biome.tintHex
      ? lerpHexLinear(basePreset.fog.color, biome.tintHex, 0.22)
      : basePreset.fog.color;
    const skyColor = biome.tintHex
      ? lerpHexLinear(basePreset.hemisphere.skyColor, biome.tintHex, 0.16)
      : basePreset.hemisphere.skyColor;
    preset = {
      ...basePreset,
      biome: biome.id,
      sun: {
        ...basePreset.sun,
        intensity: basePreset.sun.intensity * biome.sunIntensityMultiplier,
      },
      hemisphere: {
        ...basePreset.hemisphere,
        skyColor,
        intensity: basePreset.hemisphere.intensity + biome.ambientLift,
      },
      fog: {
        ...basePreset.fog,
        color: fogColor,
        density: basePreset.fog.density * biome.fogDensityMultiplier,
      },
      grading: {
        ...basePreset.grading,
        saturation: basePreset.grading.saturation * biome.saturationMultiplier,
      },
      readabilityFloor: {
        minSpriteAmbient: Math.max(
          CANONICAL_TOD_MIN_SPRITE_AMBIENT,
          basePreset.readabilityFloor.minSpriteAmbient + biome.ambientLift * 0.25,
        ),
        playerRimLightIntensity: basePreset.readabilityFloor.playerRimLightIntensity,
      },
    };
  }

  // Layer 3: Storm Override (Fortnite-inspired atmospheric escalation)
  const storm = stormId ? library.storms[stormId] : undefined;
  let windSwayMultiplier = 1.0;
  let vignetteStrength = 0.22;
  if (storm) {
    windSwayMultiplier = storm.windSwayMultiplier;
    vignetteStrength = storm.vignetteStrength;
    preset = {
      ...preset,
      sun: {
        ...preset.sun,
        intensity: preset.sun.intensity * storm.sunIntensityMultiplier,
      },
      fog: {
        ...preset.fog,
        color: lerpHexLinear(preset.fog.color, storm.fogColor, 0.62),
        density: preset.fog.density * storm.fogDensityMultiplier,
      },
      practicalLights: {
        ...preset.practicalLights,
        lanternIntensityMultiplier: Math.max(
          0.9,
          preset.practicalLights.lanternIntensityMultiplier * 1.25,
        ),
        emissiveWindowMultiplier: Math.max(
          0.85,
          preset.practicalLights.emissiveWindowMultiplier * 1.2,
        ),
      },
      bloom: {
        luminanceThreshold: Math.max(1.0, preset.bloom.luminanceThreshold),
        intensity: preset.bloom.intensity * 1.12,
      },
      readabilityFloor: {
        minSpriteAmbient: Math.max(
          CANONICAL_TOD_MIN_SPRITE_AMBIENT,
          preset.readabilityFloor.minSpriteAmbient,
        ),
        playerRimLightIntensity: Math.max(0.28, preset.readabilityFloor.playerRimLightIntensity),
      },
    };
  }

  return {
    preset,
    band: classifyTimeOfDayBand(h),
    windSwayMultiplier,
    vignetteStrength,
  };
}

/** Map Vectormon town/map metadata to a composable biome modifier ID. */
export function inferBiomeIdFromMapPalette(mapId: string, mapName: string, kind: string): string {
  if (kind === 'interior' || kind === 'center' || kind === 'gym') return 'dungeon';
  const hay = `${mapId} ${mapName}`.toLowerCase();
  if (hay.includes('frost') || hay.includes('snow') || hay.includes('ice') || hay.includes('tundra')) {
    return 'snow';
  }
  if (hay.includes('harbor') || hay.includes('coast') || hay.includes('bay') || hay.includes('port')) {
    return 'coastal';
  }
  if (hay.includes('swamp') || hay.includes('marsh') || hay.includes('bog') || hay.includes('mire')) {
    return 'swamp';
  }
  if (hay.includes('dune') || hay.includes('desert') || hay.includes('oasis') || hay.includes('sand')) {
    return 'desert';
  }
  if (hay.includes('ember') || hay.includes('magma') || hay.includes('lava') || hay.includes('cinder') || hay.includes('sanctum')) {
    return 'volcanic';
  }
  if (hay.includes('timber') || hay.includes('forest') || hay.includes('wood') || hay.includes('grove') || hay.includes('route')) {
    return 'woodland';
  }
  return 'default';
}

/**
 * Returns Guide 03 §6 scalability tier budgets synced with hardware capability
 * and Reduced Flashing accessibility clamping.
 */
export function getHd2dPostFxTierBudget(
  tier: Hd2dPostFxTierId,
  isSoftwareGl = false,
  reducedFlashing = false,
): Hd2dPostFxTierBudget {
  const flashBloomCap = reducedFlashing ? 0.55 : 1.0;

  if (tier === 'performance' || isSoftwareGl) {
    return {
      id: 'performance',
      label: 'Performance',
      useComposer: false,
      enableDof: false,
      dofBlurScale: 0,
      dofBandWidth: 0.45,
      enableBloom: false,
      bloomStrengthMultiplier: 0,
      bloomThreshold: 1.0,
      bloomRadius: 0,
      shadowMapSize: isSoftwareGl ? 0 : 1024,
      maxShadowPointLights: 0,
      maxPointLights: isSoftwareGl ? 2 : 4,
      pixelRatioCap: 1.0,
      enableLutAndGrade: false,
    };
  }

  if (tier === 'balanced') {
    return {
      id: 'balanced',
      label: 'Balanced',
      useComposer: true,
      enableDof: true,
      dofBlurScale: 0.55,
      dofBandWidth: 0.34,
      enableBloom: true,
      bloomStrengthMultiplier: 0.62 * flashBloomCap,
      bloomThreshold: 1.25,
      bloomRadius: 0.3,
      shadowMapSize: 1024,
      maxShadowPointLights: 1,
      maxPointLights: 6,
      pixelRatioCap: 1.5,
      enableLutAndGrade: true,
    };
  }

  return {
    id: 'cinematic',
    label: 'Cinematic',
    useComposer: true,
    enableDof: true,
    dofBlurScale: 1.0,
    dofBandWidth: 0.28,
    enableBloom: true,
    bloomStrengthMultiplier: 0.85 * flashBloomCap,
    bloomThreshold: 1.18,
    bloomRadius: 0.38,
    shadowMapSize: 2048,
    maxShadowPointLights: 2,
    maxPointLights: 8,
    pixelRatioCap: 2.0,
    enableLutAndGrade: true,
  };
}

/** Smoothly clamps bloom strength downward when heavy particle/projectile bursts appear. */
export function computeDynamicBloomAttenuation(activeHdrEmitters: number): number {
  if (activeHdrEmitters <= 40) return 1.0;
  const excess = clamp01((activeHdrEmitters - 40) / 80);
  return lerp(1.0, 0.55, excess);
}
