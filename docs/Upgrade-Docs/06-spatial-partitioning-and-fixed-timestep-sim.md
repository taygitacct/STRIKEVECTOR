# 06 — Spatial Partitioning & Fixed-Timestep Simulation

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md) and [02-sprite-sheet-animation-and-facing.md](02-sprite-sheet-animation-and-facing.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D project supporting both RPG exploration and 500-enemy swarm arenas. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Why Decouple Simulation From Render FPS

Browser players run at **30 Hz** (low-power mobile/battery saver), **60 Hz** (standard laptop), **120 Hz** (modern phones/ProMotion), and **144–240 Hz** (gaming monitors). Using raw `requestAnimationFrame` `dt` directly in movement, knockback, cooldowns, and collisions creates:
- Different jump/knockback distances across refresh rates.
- Projectiles tunneling straight through enemies after a tab switch or GC stall (`dt = 1.2 s`).
- Non-deterministic bug reports that cannot be reproduced or fuzz-tested headlessly in Node.js.

### Standard Fixed-Timestep Accumulator (`1/60 s` = `16.6667 ms`)
- Clamp raw incoming frame delta: `frameDt = Math.min(rawDt, 0.1)` (prevents the "spiral of death" after tab backgrounding).
- Add `frameDt` to `accumulator`.
- Step pure TypeScript simulation while `accumulator >= FIXED_DT` (`maxStepsPerFrame = 5` safeguard).
- Save `prevX / prevZ` and `currX / currZ` per entity.
- Compute render interpolation factor `alpha = accumulator / FIXED_DT` (`0..1`) and pass interpolated transform positions into Three.js `InstancedMesh` / billboard matrices.
- **Headless advantage:** Because `simStep(state, input, FIXED_DT)` has zero imports from `three`, `pixi.js`, or `window`, the exact same simulation loop runs at **thousands of ticks per second inside Node.js** for automated balance simulations and fuzz testing (see [10-save-migrations-checksums-and-fuzz-testing.md](10-save-migrations-checksums-and-fuzz-testing.md)).

---

## 2. Collision Complexity: Brute Force vs. Spatial Structures

At peak *Vampire Survivors*-style pressure (`500` active enemies + `200` player projectiles + `250` XP gems):
- **Brute force all-pairs:** `500 × 200 = 100,000` projectile checks + `500 × 499 / 2 = 124,750` enemy separation checks = **~224,750 checks every 16 ms** (~13.5M/sec), killing mobile CPUs.
- **Uniform Spatial Hash Grid:** `O(N)` rebuild per tick + `O(1)` neighborhood queries over the 3×3 adjacent cells → typically **`< 4,000` checks per tick** (50× reduction) with zero pointer-chasing GC pressure.

### Uniform Grid vs. Quadtree vs. Sweep-and-Prune

| Structure | Rebuild Cost (500–1,000 moving entities) | Query Cost (small radius) | Memory / GC Profile | Recommendation for HD-2D Swarm/RPG |
| :--- | :--- | :--- | :--- | :--- |
| **Uniform Spatial Hash Grid** | **Very Low** (`O(N)` flat array clear + insert) | **Constant `O(k)`** (`3×3` cells) | **Best** (pre-allocated `Int32Array` linked lists / pooled cell arrays) | **Primary pick** — enemies and projectiles share uniform scale |
| **Quadtree** | Medium (node split/merge churn every tick) | Good for varied sizes | Worse GC unless heavily pooled | Only needed if world mixes giant boss walls (`10×`) with tiny bullets (`0.1×`) |
| **Sweep-and-Prune (1D/2D)** | Very fast on sorted coherent scenes | Good | Low | Strong alternative for RPG overworld AABBs; degrades slightly with dense circular clusters |

---

## 3. Choosing Optimal Cell Size & Zero-GC Linked-List Grid

### Cell Size Rule of Thumb
Set `cellSize = 2 × maxCommonEntityDiameter` (typical HD-2D values: enemies `0.8–1.2` world units wide → **`cellSize = 2.0` or `2.5` world units**).
- Too small (`0.5`): entities straddle many cells and queries scan `25+` buckets.
- Too large (`10.0`): hundreds of enemies pile into 1 bucket, degenerating toward brute force.
- **Oversized Boss Rule:** Track `<= 8` large bosses/walls in a separate tiny `bossList[]` array checked directly instead of bloating grid cell sizes for the entire swarm.

### Zero-Allocation Grid Design (Typed Arrays)
Avoid creating `new Map()` or `[]` bucket arrays each tick. Use a classic **head/next intrusive linked list** backed by flat `Int32Array` buffers:
- `cellHead`: `Int32Array(gridW * gridH)` filled with `-1` via `.fill(-1)` each tick (ultra-fast `memset`).
- `entityNext`: `Int32Array(MAX_ENTITIES)`.
- To insert entity `i` at `(gx, gz)`:
  ```ts
  const cell = gz * gridW + gx;
  entityNext[i] = cellHead[cell];
  cellHead[cell] = i;
  ```
- For open/unbounded maps (*Vampire Survivors* infinite scrolling planes), hash `(gx, gz)` via `(gx * 73856093 ^ gz * 19349663) >>> 0` modulo a power-of-two table size (`1024` or `2048` buckets) and verify exact `(gx, gz)` equality on lookup (or accept occasional false-positive distance checks, which is even simpler).

---

## 4. Preventing High-Speed Projectile Tunneling

Fast projectiles (e.g., *Knife* / *Thousand Edge* / sniper bolts moving `25–40 units/s` = `0.42–0.67 units/tick`) can jump past a thin `0.3`-radius enemy between fixed ticks.

| Mitigation | Cost | When to Use |
| :--- | :--- | :--- |
| **Swept segment-vs-circle test** (`prevPos → currPos` closest point vs. `r_proj + r_enemy`) | Tiny (+8 float ops) | **Default for all fast projectiles** |
| **Sub-stepping** (split tick into 2 half-steps for projectiles > `0.8 × minEnemyRadius / tick`) | Low (only fast entities) | Piercing lasers, dashing bosses |
| **Expanded capsule hitbox** | Negligible | Short-lived slash arcs / whips / melee sweeps |
| **Strict grid movement snap** | Zero | Overworld RPG player/NPC tile collision (*Pokémon* style) |

---

## 5. Dual-Mode Collision Layer Matrix (Exploration vs. Swarm)

Keep collision bitmasks clean and data-driven so one simulation engine serves both JRPG exploration and action-swarm waves:

| Layer Bit | Represents | Queries Against | Notes |
| :---: | :--- | :--- | :--- |
| `1 << 0` | `WALL_SOLID` | Player, Enemies, Non-piercing Projectiles | Baked from Tiled `Collision` / `Cliffs` layers (see [01](01-tiled-json-to-3d-map-loader.md)) |
| `1 << 1` | `ONE_WAY_LEDGE` | Player (directional drop only) | Only blocks upward/side entry; allows southward hop |
| `1 << 2` | `PLAYER` | Enemies, Enemy Projectiles, Pickups, Triggers | Hurtbox slightly **smaller** (`~0.7×`) than visual sprite width for fair "bullet-hell" feel |
| `1 << 3` | `ENEMY` | Player Weapons, Enemy Separation | Hurtbox slightly **larger** (`~1.05×`) than sprite for generous hit satisfaction |
| `1 << 4` | `TRIGGER_ZONE` | Player | Warps, trainer line-of-sight cones, tall grass patches, town gates |
| `1 << 5` | `PICKUP` | Player Magnet Radius | Consolidated XP gems / gold coins (merge excess > 250 pickups into higher-value tiers) |

---

## 6. Performance Targets & Budget Checklist

| Metric | Desktop 60 Hz Target | Mid-Range Mobile 60 Hz Target |
| :--- | ---: | ---: |
| Fixed simulation step (`simStep`) | `< 1.5 ms` | `< 3.5 ms` |
| Spatial grid rebuild (1,000 entities) | `< 0.15 ms` | `< 0.4 ms` |
| Active enemy cap | `500` (hard cap, recycle weakest distant) | `350–500` (adaptive tier) |
| Active pickup cap (before merge) | `250` | `150` |
| Per-tick JS heap allocations | `0` objects (all pooled / SoA typed arrays) | `0` objects |

---

## 7. Sources & Related Guides

- [01 — Tiled JSON to 3D Map Loader](01-tiled-json-to-3d-map-loader.md) (collision tiles, one-way ledges, headless map export)
- [02 — Sprite Sheet Animation & Facing](02-sprite-sheet-animation-and-facing.md) (instanced rendering synced with SoA simulation arrays)
- [Vampire Survivors — Technical & Assets](games/vampire-survivors/technical-and-assets.md) (500-enemy cap, pickup consolidation, engine migration)
- [Brotato — Technical & Assets](games/brotato/technical-and-assets.md) (compact high-density arena pacing in Godot)
- [Glenn Fiedler — *Fix Your Timestep!*](https://gafferongames.com/post/fix_your_timestep/) (`confirmed` industry canonical reference)
