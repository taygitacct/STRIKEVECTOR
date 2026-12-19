# 10 — Save Migrations, Checksums, Determinism & Headless Fuzz Testing

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md) and [06-spatial-partitioning-and-fixed-timestep-sim.md](06-spatial-partitioning-and-fixed-timestep-sim.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D project. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Learning From Existing Save Formats Across Our Benchmarks

| Game Benchmark | Save Pattern | Key Lesson for Our HD-2D Project |
| :--- | :--- | :--- |
| ***Pokémon Red & Blue*** | Binary SRAM (`32 KB`) with 8-bit complement checksum, dual box buffers, and dense event-flag bitfields | Separate **persistent world flags** (trainers beaten, key items, story triggers) from **volatile runtime state**; verify integrity checksums on every load |
| ***Vampire Survivors*** | Single structured JSON/encrypted save (`SaveData.sav`) + Steam Cloud sync + backup slot snapshots (improved in v1.15 multi-save support) | Keep **rolling backup slots** (`slot1.bak`) so a crash mid-write or bad patch never wipes dozens of hours of meta-progression |
| ***Halls of Torment*** | Persistent account vault (extracted gear/items, quests, shard upgrades) separate from ephemeral 30-min run state | Maintain a clean architectural boundary between **Meta Save** (permanent unlocks) and **Run Snapshot** (optional resume-in-progress state) |
| **`levy-street/pokemon-claude-red` pattern** | Headless Node.js simulation runner + scripted/random fuzz inputs catching soft-locks, out-of-bounds, and bad warps | Decouple game logic from WebGL/DOM so **CI tests run thousands of simulated minutes in seconds** |

---

## 2. Versioned Save Envelope & Rollback-Safe Migration Chain

Never dump raw internal React/engine state objects directly into `localStorage` or Firestore. Always wrap persisted data inside a **versioned envelope**:

```ts
export interface SaveEnvelope<TData = unknown> {
  schemaVersion: number;     // Monotonic integer: 1, 2, 3...
  appVersion: string;        // e.g., "0.4.2"
  updatedAtIso: string;      // ISO-8601 UTC timestamp
  checksum: string;          // SHA-256 or FNV-1a/CRC32 over canonical JSON of `payload`
  backupTag?: string;        // Optional pre-migration snapshot marker
  payload: TData;
}
```

### Pure Forward-Only Migration Pipeline
Maintain an ordered array of **pure, tested migration functions** `v1 → v2`, `v2 → v3`, ..., `v(N-1) → vN`:
1. **Load & verify checksum** on raw stored string. If corrupted, auto-attempt fallback to `save_backup_prev` and notify player cleanly (never silently wipe progress!).
2. **Reject future schema versions** (`save.schemaVersion > CURRENT_VERSION`) with a friendly "Update required to load this save" notice — do NOT overwrite a newer cloud save with an older client build.
3. **Copy raw JSON to backup key** *before* applying any migration steps.
4. **Loop sequentially** from `save.schemaVersion` up to `CURRENT_VERSION`, running each pure migration (`(old) => next`).
5. **Validate final payload** with a strict runtime schema checker (e.g., Zod or hand-written guards: clamp HP ≥ 0, verify equipped IDs still exist in item catalog, replace deprecated items with gold compensation or safe fallback).
6. **Persist migrated envelope** atomically (write to temp key first, swap/promote only on success).

### Safe-Deletion Rule for Content Patches
When removing or renaming an item, skill, map ID, or quest flag in a future update:
- Never hard-throw on unknown IDs.
- Keep a small `DEPRECATED_MAP_REDIRECTS` / `ITEM_ALIAS_TABLE` so players saved inside a deleted tile or carrying a renamed weapon teleport safely to the nearest town/hub spawn instead of soft-locking.

---

## 3. Seeded Deterministic PRNG & Replay Logs

Avoid `Math.random()` inside gameplay simulation (`simStep`, drop rolls, wave spawning, battle crits, AI choices). Use a tiny, fast, deterministic seeded PRNG (e.g., **Mulberry32** or **SFC32**) whose `rngState` lives directly inside simulation state:

- **Bug Reproduction Magic:** Every run records `{ seed, simVersion, inputs[] }` as a compact delta-encoded event log (only recording frame ticks when direction/buttons change → typically `< 10 KB` for a full 15-minute run!).
- **Strict Separation:**
  - *Sim RNG (`simRng`):* loot drops, enemy spawns, crits, encounter rolls → **100% deterministic & replayable**.
  - *Cosmetic RNG (`fxRng`):* flame flicker offsets, idle dust motes, leaf sway phase → allowed to use `Math.random()` because it never affects gameplay outcomes.

---

## 4. Headless Fuzz-Testing Blueprint (Node.js)

Expand the `pokemon-claude-red`-style headless harness into **4 automated invariant suites** runnable in CI before releases:

| Test Suite | Duration / Scale | Core Invariants Verified |
| :--- | :--- | :--- |
| **1. Map Warp & Soft-Lock Crawler** | Every Tiled map + spawn edge | Every `Warp` target exists, points to a walkable non-solid tile, has a valid return path (or intentional one-way flag), and player cannot clip outside map bounds |
| **2. Random-Walk Exploration Fuzz** | 100 seeds × 20,000 fixed ticks | Zero `NaN`/`Infinity` coordinates, zero stuck modal locks (input locked > 5 s with no active cutscene), dialog always terminates |
| **3. Swarm Stress & Balance Sim** | 30-minute run (`108,000` ticks) | Active enemies never exceed cap (`500`), pickup merge triggers above `250`, no negative HP/XP overflow, Reaper/climax fires cleanly at `30:00` |
| **4. Save Migration Matrix** | Every legacy fixture `v1..vN-1` | All historical golden save fixtures migrate cleanly, checksum passes, unknown legacy IDs remap gracefully, corrupt-byte test triggers backup fallback |

---

## 5. Storage Architecture Boundary: Local vs. Cloud Sync

| Data Type | Where It Lives | Conflict Resolution Strategy |
| :--- | :--- | :--- |
| Audio volumes, pixel filter, keybinds, Reduced Motion | `localStorage` only (device-specific) | Never sync desktop keybinds over mobile touch prefs |
| Single-player offline saves & run snapshots | `localStorage` / IndexedDB (with rolling `.bak`) | Immediate zero-latency atomic writes |
| Optional cross-device cloud saves / accounts | Authenticated cloud database (e.g., Firestore / Steam Cloud) | Compare `updatedAtIso` + `playtimeSec`; **prompt user** on genuine divergence rather than silently clobbering a newer/longer save |
| Fuzz replay crash dumps | Optional downloadable JSON file | Local diagnostic export; never upload without user consent |

---

## 6. Sources & Related Guides

- [06 — Spatial Partitioning & Fixed-Timestep Simulation](06-spatial-partitioning-and-fixed-timestep-sim.md) (headless `simStep` architecture)
- [01 — Tiled JSON to 3D Map Loader](01-tiled-json-to-3d-map-loader.md) (map warp/export validation)
- [Pokémon Red — Technical & Assets](games/pokemon-red/technical-and-assets.md) (SRAM layout, checksums & flag discipline)
- [Vampire Survivors — Technical & Assets](games/vampire-survivors/technical-and-assets.md) (`SaveData.sav` & multi-save backup lessons)
- [Halls of Torment — Gameplay & Systems](games/halls-of-torment/gameplay-and-systems.md) (meta vault vs. run snapshot separation)
- [levy-street/pokemon-claude-red](https://github.com/levy-street/pokemon-claude-red) (reference Node headless simulation & fuzz testing project cited in `hd2d-pokemon-research-and-architecture.md`)
