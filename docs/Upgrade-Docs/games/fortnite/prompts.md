# Fortnite — Implementation Dossier (HD-2D Atmosphere, Storm & Readability)

## Purpose & Evidence Boundary

Original, IP-clean dossier extracting *Fortnite*'s **visual readability, vibrant color grading, atmospheric lighting/Day Sequence, HUD clarity, and shrinking Storm boundary VFX** for our **Three.js + PixiJS v8 HD-2D hybrid engine**. Excludes all Epic/Fortnite branding, characters, cosmetics, weapons, maps, and Battle Royale trademarks.

## 1. Guardrails

- Prioritize **figure-ground silhouette clarity** over raw surface detail noise.
- Never allow twilight/night lighting presets to crush shadows to `#000000` — always provide colored sky/ground fill via `HemisphereLight`.
- Keep Storm/hazard boundary walls **high-contrast and readable from across the map** via selective HDR bloom + scrolling noise shader.
- Expose a **Performance vs. Cinematic** graphics toggle mirroring DX12-vs-Performance Mode scaling.

## 2. Core Data Schemas (Lighting & Storm Director)

```typescript
export interface DaySequenceProfile {
  id: 'day' | 'dusk' | 'twilight' | 'storm';
  fogColorHex: string;
  fogDensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunColorHex: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  exposure: number;
}

export interface StormPhase {
  phase: number;
  waitSec: number;
  shrinkSec: number;
  dpsPctMaxHp: number;
  targetRadius: number;
  shiftDistance: number;
}

export interface StormSicknessConfig {
  maxCumulativeExposureSec: number;
  damageMultiplier: number; // e.g., 3.0
  recoveryCooldownSec: number;
}
```

## 3. HD-2D Visual Modules to Build

1. **`DaySequenceController.ts`:** Lerps `DirectionalLight`, `HemisphereLight`, `scene.fog`, and `toneMappingExposure` across biome zones and time of day.
2. **`StormBoundaryRing.ts`:** Renders a double-sided cylindrical boundary wall around the safe zone with scrolling purple/cyan energy shader (`toneMapped: false`), drifting particle sparks, and a dynamic player-inside-storm check.
3. **`HudZoneIndicator.ts` (PixiJS v8):** Renders a crisp minimap showing current vs. next safe circle, direct shortest-path vector line, color-shifting countdown (`white → yellow → red`), and subtle edge warning pulse.
4. **`GraphicsPresetManager.ts`:** Switches between `Cinematic` (2048 shadows, DoF + mipmap Bloom) and `Performance` (1024 shadows, lighter DoF / disabled bloom).

## 4. QA Acceptance Tests

1. Characters remain clearly distinguishable against grass, sand, snow, and twilight stone across all 4 `DaySequenceProfile` presets.
2. Storm ring transitions smoothly between phases with zero teleport jumps; entering the ring triggers HUD vector + escalating timer colors.
3. Staying outside the safe zone past `maxCumulativeExposureSec` applies the configured `damageMultiplier` (3×) and resets only after returning inside.
4. Switching to `Performance` mode eliminates heavy post-processing stalls while preserving 100% readable storm and hazard cues.

## 5. Phased Implementation Prompts

- **Phase 1 — Biome Color & Lighting System:** "Create a JSON-driven `DaySequenceController` for Three.js with Day, Dusk, Twilight, and Storm moods, smooth cross-fades, and non-black ambient shadow fill."
- **Phase 2 — Storm Wall & Safe-Zone Engine:** "Build a deterministic multi-phase shrinking zone simulation (`StormPhase[]` + Storm Sickness 3× debuff) coupled to an HDR emissive cylindrical wall mesh in Three.js."
- **Phase 3 — PixiJS v8 Clarity HUD:** "Build a crisp top-layer minimap with safe-zone line vector, color-shifting phase timer, edge distortion/vignette cue, and screen-reader-friendly status badge."
