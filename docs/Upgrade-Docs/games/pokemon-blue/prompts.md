# Pokémon Blue — Implementation Dossier (Dual-Edition Data & State-Flag Architecture)

## Purpose & Evidence Boundary

Original, IP-clean dossier translating *Pokémon Blue*'s **dual-version data swap, trade-evolution incentives, palette-variant identity, and foundational RPG state-flag system** into our **Three.js + PixiJS v8 HD-2D hybrid engine**. Zero franchise names, sprites, sounds, or map layouts reused.

## 1. Guardrails

- **One engine, multiple data packs:** Never fork map/battle code for alternate editions, difficulty packs, or seasonal variants.
- **Explicit flag registries:** Every persistent world flag lives in a typed enum/manifest with clear category prefixes (`STORY_`, `BADGE_`, `TRAINER_`, `ITEM_`, `STATIC_`, `TRADE_`, `DEX_`).
- **Offline-safe social fallback:** If building a single-player or local-only prototype, always offer an **optional in-game NPC trade or special item path** so players can still complete trade-evolution archetypes without requiring external hardware/servers.

## 2. Core Data Schemas (TypeScript Starter Contracts)

```typescript
export interface EditionManifest {
  editionId: string; // e.g., 'crimson_pack' | 'cobalt_pack'
  palettePresetId: 'warm_day' | 'cool_cobalt';
  exclusiveEncounterOverrides: Record<string, string[]>; // zoneId -> speciesIds
  shopPrizeOverrides: Record<string, string>; // slotKey -> speciesId
  npcTradeOverrides: Array<{
    npcId: string;
    requestedSpeciesId: string;
    offeredSpeciesId: string;
  }>;
}

export interface SaveSnapshot {
  schemaVersion: number;
  editionId: string;
  playtimeSec: number;
  flagsHex: string; // compact bitfield mirroring SRAM Bank 1 pattern
  dexSeenHex: string;
  dexOwnedHex: string;
  party: unknown[];
  pcBoxes: unknown[][];
  checksum: number;
}
```

## 3. QA Acceptance Tests

1. Swapping `editionId` swaps wild encounter exclusives, shop prizes, and color-grading LUT cleanly with zero code edits.
2. Defeating a trainer, picking up an item, or clearing a static boss flips the corresponding flag and persists across reload/deserialization.
3. Trade-evolution trigger works identically for player-to-player swaps and optional in-game NPC specialist swaps.
4. Corrupted `checksum` rejects tampered/broken save blobs safely without crashing the renderer.
