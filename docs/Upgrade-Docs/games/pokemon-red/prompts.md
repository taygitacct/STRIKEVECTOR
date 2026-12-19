# Pokémon Red — Implementation Dossier (HD-2D Core RPG Loop)

## Purpose & Evidence Boundary

Original, IP-clean implementation dossier translating *Pokémon Red*'s **Kanto progression loop, 256-weight encounter engine, HM/badge gating, and compact event-flag bitfield** into our **Three.js + PixiJS v8 HD-2D hybrid engine**. Zero franchise names, sprites, sounds, or map layouts reused.

## 1. Guardrails & Invariants

- Do **not** replicate Gen 1 bugs (`1/256` miss, infinite Badge Boost stacking, permanent Freeze, ignored crit boosts) unless explicitly creating a "retro glitch toggle".
- Keep **world state**, **encounter tables**, and **turn-based battle math** strictly headless (pure TypeScript emitting event queues consumed by Three.js/PixiJS v8).
- Separate **HM/tool acquisition** from **overworld permission badge** so progression puzzles support non-linear exploration.

## 2. Core Data Schemas (TypeScript Starter Contracts)

```typescript
export interface EncounterSlot {
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  weight: number; // Default 10-slot distribution sums to 256: [51,51,39,25,25,25,13,13,11,3]
}

export interface ZoneEncounterTable {
  zoneId: string;
  surface: 'grass' | 'cave' | 'water';
  stepRateOutOf256: number; // e.g., 25 grass, 10-15 cave, 5 water
  slots: EncounterSlot[];
}

export interface FieldObstacleGate {
  obstacleTag: 'cuttable_shrub' | 'dark_cavern' | 'water_channel' | 'heavy_boulder' | 'sleeping_guardian';
  requiredToolId: string;
  requiredPermitFlag?: string; // e.g., gym badge event flag
}

export class EventFlagStore {
  private bits: Uint8Array;
  constructor(byteLength = 256) { this.bits = new Uint8Array(byteLength); }
  has(id: number): boolean { return ((this.bits[id >> 3] >> (id & 7)) & 1) === 1; }
  set(id: number): void { this.bits[id >> 3] |= 1 << (id & 7); }
  clear(id: number): void { this.bits[id >> 3] &= ~(1 << (id & 7)); }
}
```

## 3. Wiring Into `01` / `02` / `03` HD-2D Modules

1. **`TiledMapBuilder.ts` (`01`):** Add an `Encounters` object/tile layer tag binding grass tiles to `zoneId` tables and obstacles to `FieldObstacleGate`.
2. **`SpriteSheetAnimator.ts` (`02`):** Use 4-directional walk sheets with camera-relative row selection and synchronized shadow silhouettes.
3. **`hd2dPostProcessing.ts` (`03`):** Apply subtle tilt-shift DoF locked to the player billboard; keep dark-cave **Flash** lighting implemented via a `THREE.PointLight` radius expanding when the cave-light permit flag is active!
4. **PixiJS v8 Battle & Dialog Layer:** Consume an event queue (`ENCOUNTER_START`, `DAMAGE_DEALT`, `STATUS_APPLIED`, `CAPTURE_SHAKE`, `FAINTED`, `FLAG_SET`) cleanly over the 3D scene.

## 4. QA Acceptance Tests

1. Encounter roller verifies exact probability sum (`256`) and deterministic seed repeatability across 100,000 steps.
2. Field obstacle check blocks traversal when player holds the tool without the required permit flag, and unlocks immediately once both exist.
3. `EventFlagStore` round-trips cleanly through JSON/Base64 save serialization with checksum validation.
4. Headless Node fuzzer walks every map warp and simulates 1,000 battles with zero soft-locks or `NaN` damage values.
