# 07 — Enemy AI, Swarm Steering & Boss Telegraph State Machines

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md) and [06-spatial-partitioning-and-fixed-timestep-sim.md](06-spatial-partitioning-and-fixed-timestep-sim.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D project bridging classic JRPG encounters and reverse bullet-hell swarms. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Contrasting AI Archetypes Across Our Benchmarks

| Game Benchmark | AI Style | Spatial Intelligence | Why It Works |
| :--- | :--- | :--- | :--- |
| ***Pokémon Red & Blue*** | Scripted idle / spin / patrol + **straight-line LoS trainer trigger** | Tile-grid raycast (`4–6 tiles` cardinal sightline), blocked by walls/NPCs | Creates predictable risk-reward sightline puzzles on linear routes |
| ***Vampire Survivors*** | Stateless seek player + soft separation + timed wave-pattern movers (walls, rings, sine bats) | Minimal wall pathfinding (open plane or corridor); relies on **high quantity + distinct formation geometry** | Instant visual readability; hundreds of enemies run in `< 1 ms` CPU |
| ***Halls of Torment*** | ARPG horde seek + elite ranged casters, chargers, and multi-phase Lords | Clear ground-projected telegraph shapes before charge/AoE strikes | Blends swarm pressure with tactical positioning and readable dodging |
| ***Brotato*** | Compact arena archetypes: chasers, ranged spitters, chargers (telegraphed line), healers, egg-layers | Wave spawn telegraph marks (`×` appearing `~1.0–1.5 s` before enemy materializes) | **Zero unfair instant spawns** under the player's feet |

---

## 2. Overworld JRPG AI: Trainer LoS, Patrols & Leashing

For the *Pokémon* / *Octopath* exploration layer, encode NPC/trainer behavior declaratively in Tiled object properties rather than hardcoded scripts:

1. **Idle / Spin / Patrol Scripts:**
   - `static_face` (`dir: 'down' | 'up' | 'left' | 'right'`)
   - `look_around` (cycles cardinal headings every `1.5–3.0 s`)
   - `patrol_loop` (follows Tiled polyline waypoints, pauses `0.8 s` at corners)
   - **Rule:** Pause NPC patrol timers whenever a dialog box, battle transition, or menu is open.
2. **Line-of-Sight (LoS) Trigger:**
   - Cast a tile-aligned ray along trainer's facing vector up to `sightRange` tiles (`3–6`).
   - Abort ray immediately on `WALL_SOLID`, tall elevation cliffs, or another solid NPC.
   - When player steps onto any visible tile: lock player input, display crisp `!` emote bubble (`0.45 s`), play trainer stinger, step trainer toward player stopping `1` tile away, start battle.
   - Persist defeated flag (`trainer_<id>_defeated = true`) in save state so beaten trainers never re-trigger.
3. **Aggressive Overworld Encounters (Optional Action Fields):**
   - Use **3-radius state machine**: `aggroRadius` (enter chase), `attackRadius` (lunge/transition), `leashRadius` (`> 1.6 × aggroRadius`, return smoothly to spawn home + reset HP). Prevents pulling enemies across entire maps.

---

## 3. Swarm Separation Steering (Preventing the "1-Pixel Stack" Collapse)

Without separation steering, 300 enemies chasing `(player.x, player.z)` quickly collapse onto the exact same coordinate — destroying visual depth, making 50 enemies look like 1 blinking sprite, and trivializing area-of-effect aiming.

### Lightweight Separation Force (Using the Spatial Grid from `06`)
Every tick, each active enemy `i` combines:
1. **Seek vector:** `dir = normalize(player - pos_i)` weighted by `1.0`.
2. **Separation vector:** Query `3×3` neighbor cells in the uniform grid; **cap checked neighbors to `6–8`** closest enemies (even inside huge crowds!) to guarantee constant CPU time:
   ```ts
   // For each neighbor j within minDist = r_i + r_j:
   const inv = (minDist - dist) / (dist + 0.0001);
   sepX += dx * inv;
   sepZ += dz * inv;
   ```
3. **Formation Override (Wave Flavor):**
   - `ring_surround`: spawn evenly around circle at radius `R` outside camera frustum; move inward linearly with zero separation for clean dramatic closing wall (*Vampire Survivors* plant/skeleton ring).
   - `sine_flock`: fly along constant horizontal heading `±X` with vertical `sin(t * freq + phase)` wave (bat/ghost crossing squad).
   - `wall_march`: march straight along corridor axis ignoring player dodge.
4. **Knockback Decay:** Apply hit impulse `kbVel` separately from steering velocity (`kbVel *= Math.exp(-knockbackDrag * dt)` with `knockbackDrag ≈ 10–14`), weighted by `1 - enemy.knockbackResist` (bosses typically `0.85–1.0`). Prevents hits from permanently stalling swarms or breaking steering normalization.

### When Flow-Fields Are Worth Adding
If your HD-2D arenas have **complex indoor mazes, pillars, or multi-room walls**, pure seek steering pins enemies against corners. Solve this with a **coarse 2D BFS flow-field**:
- Compute **one** Dijkstra/BFS distance grid starting from the player's current tile (`1×` per player tile change, or every `10–15` ticks — NOT every frame!).
- Grid resolution matches the Tiled collision grid (e.g., `48×36 = 1,728` cells → BFS completes in **`< 0.08 ms`** in JS!).
- Store `(dirX, dirZ)` unit gradient vector per tile; all 500 enemies sample their current tile in `O(1)` and smoothly flow around walls and pillars toward the player!
- Fall back to direct seek when line-of-sight is clear (faster, cleaner diagonal motion).

---

## 4. Fair Spawn Telegraphs (*Brotato* / *Halls of Torment* Rule)

1. **Off-screen Ring Spawn (Default Swarm):** Spawn strictly `1.5–3.0` world units **outside** the visible camera frustum rectangle (adjusted for wide aspect ratios like `16:9` and `21:9`!).
2. **In-Arena Spawn (Enclosed Arenas / Ambush Rooms):** Never pop an enemy instantaneously onto the map. Show a grounded pixel marker (`spawn_telegraph` decal pulsing red/amber) for **`0.9–1.4 s`**, reject spawn coordinates closer than `3.0` world units to the player, then materialize with a tiny smoke puff and `0.15 s` spawn-invulnerability/inactive-hitbox grace period.
3. **Recycle Distant Stragglers:** If an enemy falls further than `1.8×` view diagonal behind a sprinting player, seamlessly teleport/recycle it ahead of the player's velocity vector so the 500-enemy cap is always invested inside or just beyond the active screen.

---

## 5. Boss Telegraph Finite State Machine (FSM)

Bosses and elites need **readable anticipation → commitment → recovery** windows so players can dodge using skill rather than passive stat checks:

```
[IDLE / APPROACH]
       │ (cooldown ready & range OK)
       ▼
[TELEGRAPH]  ── Ground decal fills 0→100% + rising audio cue + boss flashes/pulls back (0.65–1.30 s)
       │ (lock target snapshot at ~80% telegraph so late sidestep actually dodges!)
       ▼
[ACTIVE]     ── Hitbox live; dash / slam / radial burst / summon (0.20–0.90 s)
       │
       ▼
[RECOVERY]   ── Vulnerable punish window; subtle panting/cooldown pose (0.80–1.50 s)
       │
       └─► (if HP <= phaseThreshold: emit roar, brief invuln, swap attack deck, trigger [IDLE])
```

### Design Invariants for Fair Telegraphs
- **Lock Aim Before Execution:** Freeze the dash/AoE target location `150–250 ms` *before* the active strike hits; perfect-tracking attacks feel cheap.
- **Shape Language Matches Hitbox:**
  - *Line arrow* = dash / laser beam
  - *Expanding inner circle inside fixed outer ring* = slam / meteor (triggers right as inner fill hits outer border)
  - *Rotating pie sectors* = cone cleave / bullet fan
- **High-Contrast Colorblind-Safe Indicator:** Pair crimson/amber ground fill with crisp animated dashed border (`toneMapped: false`, moderate emissive `~0.9–1.1` so it stays readable without blowing out bloom).
- **Deterministic Phase Thresholds:** Define boss phases declaratively (e.g., `100% → 66% → 33%`) so headless fuzz tests and balance runs can verify every attack pattern triggers reliably.

---

## 6. Sources & Related Guides

- [06 — Spatial Partitioning & Fixed-Timestep Simulation](06-spatial-partitioning-and-fixed-timestep-sim.md) (grid queries & collision masks)
- [Vampire Survivors — Wave & Arcana Tables](games/vampire-survivors/wave-and-arcana-tables.md) (swarm formations, bosses & Reaper milestone)
- [Halls of Torment — Gameplay & Systems](games/halls-of-torment/gameplay-and-systems.md) (Lord fights & ground telegraph contrast)
- [Brotato — Gameplay & Systems](games/brotato/gameplay-and-systems.md) (spawn markers & compact arena archetypes)
- [Pokémon Red — Gameplay & Systems](games/pokemon-red/gameplay-and-systems.md) (trainer LoS & route pacing)
- [Craig Reynolds — *Steering Behaviors For Autonomous Characters*](https://www.red3d.com/cwr/steer/) (`confirmed` classic steering reference)
