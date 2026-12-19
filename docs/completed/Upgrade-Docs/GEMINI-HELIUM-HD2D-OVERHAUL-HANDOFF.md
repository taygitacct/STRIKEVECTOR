# Gemini-Helium Handoff — HD-2D Overhaul Research & Integration Plan

> **Audience:** Incoming **Gemini-Helium** instance working inside the user's *separate* HD-2D game project codebase.  
> **Prepared:** 2026-12-19  
> **Source Library:** `GameResearch` (40 total game folders; **8 core HD-2D/arena benchmark dossiers + 10 engineering guides + 9 JSON datasets** bundled for this overhaul).  
> **Target Stack Assumed by Research:** TypeScript + **Three.js** (3D diorama world, lighting, billboards, post-processing) + **PixiJS v8** (crisp `roundPixels: true` 2D HUD/dialog layer sharing the WebGL2 context) + headless pure-TS simulation runnable in Node.js.

---

## 1. Summary of Research Completed

All research in this bundle was synthesized specifically to inform a **Pokémon-meets-Vampire-Survivors / modern HD-2D hybrid RPG overhaul** — combining classic tile/route exploration, turn-based or active tactical combat, and high-density reverse bullet-hell swarm arenas inside a single WebGL2 diorama renderer.

### A. Guiding Architecture & Methodology Docs
- **`hd2d-pokemon-research-and-architecture.md`** — Master architecture blueprint, Three.js + PixiJS v8 dual-pass WebGL2 starter architecture, research log, and verified track index.
- **`game-research-to-production-framework-v3.md`** — Research-to-production discipline, confidence labeling (`confirmed`, `corroborated`, `community-reported`, `estimated`, `unknown`), and IP-safe design translation rules.
- **`AGENTS.md` / `RESEARCH-PLAN.md` / `Games-Research.txt`** — Library conventions, citation standards, and catalog index (updated through all 40 folders).

### B. Numbered HD-2D Engineering Guides (`01`–`10`)

| File | Core Systems Covered | Key Engineering Payoff |
| :--- | :--- | :--- |
| **`01-tiled-json-to-3d-map-loader.md`** | Tiled JSON → 3D block/chunk loader, batching/chunk merging, half-texel UV inset/extrusion, separate cliff caps vs. walls, cross-game Tiled layers (`Encounters`, `Gates`, `WaveAnchors`, `AtmosphereZones`, `Warps`), stairs/one-way ledges, headless export | Fast draw calls, zero texture-atlas bleeding, single map format serving both RPG exploration and swarm arenas |
| **`02-sprite-sheet-animation-and-facing.md`** | Cylindrical vs. spherical billboarding, `InstancedBufferAttribute aUvRect` for 500-entity animation, zero-alloc camera basis vectors, ±5–8° facing hysteresis, atlas gutters, tall-grass depth masking, hit-flash/invuln blink, shadow sync | Eliminates the shared `THREE.Texture.offset` swarm bug and keeps 500 animated pixel billboards silky smooth |
| **`03-post-processing-tiltshift-dof-and-bloom.md`** | Tilt-shift DoF halo mitigation, tiered HDR bloom budgets (`luminanceThreshold: 1.0`), `Cinematic` / `Balanced` / `Performance` tiers, SGB/biome LUTs, storm vignette, photosensitivity toggles, shared WebGL2 state-leak resets, `EffectPass` ordering | Crisp diorama miniature feel without blinding neon bloom or blurred HUD text |
| **`04-adaptive-audio-and-polyphony-throttling.md`** | Web Audio / Howler.js bus topology + `DynamicsCompressorNode`, mobile gesture unlock, equal-power parallel stem crossfades (day↔night), battle snapshot/resume, pitch-escalating pickup chains with strict voice caps, spatialized storm-edge audio, visual sound indicators | Zero clipping at 500 kills/sec and seamless musical mood transitions |
| **`05-hd2d-camera-choreography-and-battle-transitions.md`** | Named camera state presets (`explore_town`, `explore_route`, `swarm_arena`, `battle_idle`, `battle_closeup`), in-place vs. curtain battle transitions, hitstop freeze frames, trauma-based shake, DoF focus locking on *unshaken* pivot, Bayer 4×4 occlusion dithering | Theatrical HD-2D combat feel with zero camera-induced sprite blur |
| **`06-spatial-partitioning-and-fixed-timestep-sim.md`** | Fixed `1/60 s` accumulator + render interpolation, zero-GC intrusive linked-list uniform spatial hash grid (`Int32Array`), swept segment-vs-circle tunneling prevention, collision layer bitmasks, headless Node parity | Reduces ~224k brute-force checks/tick to `< 4k` checks (`< 1.5 ms` desktop) |
| **`07-enemy-ai-swarm-steering-and-boss-telegraphs.md`** | *Pokémon* tile-raycast trainer LoS & patrol scripts, swarm separation steering (capped 6–8 neighbors preventing 1-pixel stacks), knockback exponential decay, coarse BFS flow-fields for indoor mazes, fair grounded spawn telegraphs, boss telegraph FSM | Fair, readable enemies across both linear routes and chaotic arena waves |
| **`08-palette-luts-and-day-night-lighting-spec.md`** | Unified `PaletteLut` & lighting preset JSON schema, 4-band time-of-day table (interpolated in linear RGB), composable biome/storm overrides, warm practical vs. cool ambient rules, `readabilityFloor` guardrail, point-light budgets | One data-driven lighting preset drives sun, hemi, fog, lanterns, bloom, and LUTs |
| **`09-pixel-ui-hud-and-dialog-architecture.md`** | Integer virtual pixel scaling, PixiJS v8 `NineSliceSprite` frames, word-wrap pre-layout typewriter text pacing, 6+6 slot trays, explicit gamepad/keyboard focus graphs, `150–220 ms` modal confirm lockout, colorblind-safe rarity/status badges | Razor-sharp native-res UI over soft 3D diorama worlds with ≥ 4.5:1 contrast |
| **`10-save-migrations-checksums-and-fuzz-testing.md`** | Versioned `SaveEnvelope` + checksum + rolling `.bak`, pure forward-only migration pipeline, deprecated ID aliases, Mulberry32/SFC32 deterministic PRNG + replay logs, 4 automated headless Node fuzz suites, local vs. cloud sync boundaries | Prevents corrupt saves, soft-locks, and irreproducible combat bugs |

### C. Core Benchmark Game Dossiers (8 Full Folders + 9 JSON Datasets)

Each folder contains the 8 core Markdown pages (`README.md`, `overview.md`, `gameplay-and-systems.md`, `world-and-characters.md`, `technical-and-assets.md`, `art-direction-and-visual-references.md`, `sources.md`, `prompts.md`), `research-questions.md`, and `data/<slug>-dataset.json`.

| Dossier Folder | Primary Overhaul Role | Extra Files / Highlights |
| :--- | :--- | :--- |
| **`games/octopath-traveler-ii/`** | Canonical HD-2D lighting, Day/Night toggle, camera swings, BP/Break/Latent Power UI | `data/octopath-traveler-ii-dataset.json` (UE4 specs, Day/Night + 16 Path Actions) |
| **`games/sea-of-stars/`** | Crisp pixel dynamic sun lighting (no heavy DoF), seamless in-place battles, Locks/Live Mana/Timed Hits, elevation puzzles | `data/sea-of-stars-dataset.json` (Unity custom pipeline, *Throes of the Watchmaker* DLC) |
| **`games/vampire-survivors/`** | Escalating 30-min wave pacing, 6+6 weapon/passive evolution matrix, Curse/Charm axes, 500-enemy cap, v1.14/v1.15 online co-op | **`wave-and-arcana-tables.md`** (all 22 Arcanas `0`–`XXI`, *Mad Forest* & *Inlaid Library* timelines, all 8 DLC dates 2022–2026) + `data/vampire-survivors-dataset.json` |
| **`games/halls-of-torment/`** | Dark-fantasy value restraint (muted terrain vs. crisp telegraphs), toggleable manual aim, Account Vault extraction vs. ephemeral run | `data/halls-of-torment-dataset.json` (Godot 4, Lord fights, Torment Shards) |
| **`games/brotato/`** | Compact 20–90 s wave breathers, inter-wave lock/merge shop, transparent trade-off item math, fair `×` spawn markers | `data/brotato-dataset.json` (Armor `1/(1+Armor/15)`, Harvesting `+5%` / `−20%` Endless, `60%` Dodge cap) |
| **`games/pokemon-red/`** | Classic Kanto route progression, Gen 1 state flags, trainer LoS pacing, SRAM checksum discipline | **`kanto-encounter-tables.md`** + **`data/kanto-encounter-tables.json`** (Routes 1–25 + major dungeons, Red vs. Blue deltas) |
| **`games/pokemon-blue/`** | Version-exclusive deltas, trade evolutions, JP vs. International lineage, paired data structure design | Cross-links to `pokemon-red/kanto-encounter-tables.*` + `data/pokemon-blue-dataset.json` |
| **`games/fortnite/`** | Biome lighting curves, storm-ring escalation (incl. 3× Storm Sickness), spatial danger cues, storm vignette grading | Extended visual/media pack + `data/fortnite-dataset.json` |

---

## 2. Exact Bundle Manifest (Included in `hd2d-overhaul-research-bundle.zip`)

### Included (Required Core — 96 files, pure text/JSON, ~197 KB)
- `GEMINI-HELIUM-HD2D-OVERHAUL-HANDOFF.md` *(this document)*
- `hd2d-pokemon-research-and-architecture.md`
- `game-research-to-production-framework-v3.md`
- `01-tiled-json-to-3d-map-loader.md`
- `02-sprite-sheet-animation-and-facing.md`
- `03-post-processing-tiltshift-dof-and-bloom.md`
- `04-adaptive-audio-and-polyphony-throttling.md`
- `05-hd2d-camera-choreography-and-battle-transitions.md`
- `06-spatial-partitioning-and-fixed-timestep-sim.md`
- `07-enemy-ai-swarm-steering-and-boss-telegraphs.md`
- `08-palette-luts-and-day-night-lighting-spec.md`
- `09-pixel-ui-hud-and-dialog-architecture.md`
- `10-save-migrations-checksums-and-fuzz-testing.md`
- `games/octopath-traveler-ii/` *(all files + `data/`)*
- `games/sea-of-stars/` *(all files + `data/`)*
- `games/vampire-survivors/` *(all files + `wave-and-arcana-tables.md` + `data/`)*
- `games/halls-of-torment/` *(all files + `data/`)*
- `games/brotato/` *(all files + `data/`)*
- `games/pokemon-red/` *(all files + `kanto-encounter-tables.md` + `data/`)*
- `games/pokemon-blue/` *(all files + `data/`)*
- `games/fortnite/` *(all files + `data/`)*

### Optional Supplemental Folders (NOT bundled — pull only if needed later)
- `games/pokemon-champions/` — Useful only if adding competitive arena regulations, team-rental loops, or modern 3D battle framing.
- `games/pokemon-legends-z-a/` — Useful only if transitioning battle mechanics toward real-time spatial cooldowns & Mega/burst gauges.
- `games/pokemon-pokopia/` — Useful only if adding cozy base/habitat building systems.

### Safe to Exclude for This Overhaul
- The other 29 catalog folders (FPS, driving, open-world AAA, extraction shooters, MMORPGs — unrelated to HD-2D pixel-art RPG architecture).
- `projects/`, `scripts/`, `templates/`, and unrelated agent-persona files (`CLAUDE.md`, `QWEN.md`, `COPILOT-FUSION.md`, `GEMINI-HYDROGEN.md`).

> **IP & Asset Safety Rule:** This bundle contains **zero copyrighted images, ROM data, or proprietary assets**. Every `prompts.md` and art visual brief uses original protected-expression-safe attributes. Do **not** copy trademarked character names, franchise lore, logos, or sprites into the production game.

---

## 3. Verified Gotchas & Fact Corrections (Read Before Coding!)

The research phase already caught and fixed several subtle bugs that commonly sabotage HD-2D web projects:

1. **`waterMat` no-op UV offset (`01`):** Do not animate UV offsets on a flat `MeshStandardMaterial` color with no repeating `map` texture — attach a seamless repeating water texture (`wrapS = wrapT = RepeatWrapping`) or animated normal map.
2. **Shared `THREE.Texture.offset` bug (`02`):** Updating `texture.offset` for animation causes *all* billboards sharing that atlas material to jump to the same frame. For swarms (> 20 actors), use `InstancedMesh` + per-instance `InstancedBufferAttribute('aUvRect', 4)` in a custom shader chunk or cloned textures strictly for unique hero sprites.
3. **WebGL2 shared-context state leaks (`03`, `09`):** Always call `threeRenderer.resetState()` before Pass 1 and `pixiRenderer.resetState()` before Pass 2, with `clearBeforeRender: false` on PixiJS v8 so Pass 2 never wipes the 3D scene.
4. **DoF focus blur on screen shake (`05`):** Lock `depthOfField.target` to the **unshaken camera pivot**, never the raw shaken camera position. Relax DoF blur to `~0.3×` during `swarm_arena` mode so edge spawns stay readable.
5. **Linear vs. sRGB color blending (`08`):** Interpolate Day/Night lighting RGB values in **linear color space** (`THREE.Color.lerp`) to avoid muddy gray dusk transitions.
6. **Verified numeric corrections already applied in datasets:**
   - *Vampire Survivors* Reaper HP base = **`655,350`** (`0xFFFF × 10`, *not* `655,530`).
   - *Vampire Survivors* Arcana `XIX` = **Heart of Fire** (*not* *Heart of Stone*).
   - *Vampire Survivors* native 4-player free-roam online co-op launched in **v1.14 (2025-10-31)** and was polished in **v1.15 (2026-06)**.
   - *Pokémon Red/Blue* Route 4 has no *Mankey*, Route 7 *Red* has no *Meowth*, and Route 22 swaps *Nidoran♂/♀* (`40%/5%`) cleanly between *Red* and *Blue*.

---

## 4. Phased Integration Plan for the Separate HD-2D Game Project

Work through these phases **one verifiable slice at a time**, keeping the existing game runnable after every milestone:

### Phase 0 — Codebase Audit & Data Contracts *(No Big Rewrites)*
1. Map the existing project's renderer, loop, map format, entity state, HUD, audio, and save storage against guides `01`–`10`.
2. Lock down core TypeScript interfaces first (pure data, zero `three`/`pixi.js` imports inside `sim/`):
   - `TileMapData` (`01`), `PalettePreset` (`08`), `CameraPreset` (`05`), `SaveEnvelope<T>` (`10`), `EntitySoA` (`06`).
3. **Exit gate:** Existing app compiles cleanly; target folder boundaries (`src/sim/`, `src/render3d/`, `src/hud2d/`, `src/audio/`, `src/data/`) are documented.

### Phase 1 — Dual-Pass Renderer, Tiled 3D World & Crisp Billboards (`01`, `02`)
1. Verify Three.js (Pass 1) + PixiJS v8 (Pass 2, `clearBeforeRender: false`, `roundPixels: true`, `scaleMode = 'nearest'`) with explicit `resetState()` calls.
2. Build/upgrade Tiled JSON map loader:
   - Chunk-merged geometry, separate cliff caps vs. walls, half-texel UV inset.
   - Standard object layers: `Collision`, `Encounters`, `Warps`, `Gates`, `WaveAnchors`, `AtmosphereZones`.
3. Implement instanced pixel billboard renderer using `aUvRect` + cylindrical Y-axis billboarding + zero-alloc basis vectors + ±5–8° facing hysteresis + tall-grass depth mask.
4. **Exit gate:** One playable Tiled map renders at solid 60 FPS with zero atlas bleeding, crisp shadows, animated sprites, and sharp HUD text.

### Phase 2 — Lighting, LUTs & Tiered Post-Processing (`03`, `08`)
1. Author a single `src/data/lighting-presets.json` implementing the 4-band Time-of-Day table (`morning`, `day`, `dusk`, `night`) + biome/storm overrides + `readabilityFloor`.
2. Wire `EffectComposer` with `ACESFilmicToneMapping`, clamped HDR bloom (`luminanceThreshold: 1.0`, `toneMapped: false` strictly on glowing spells/pickups), tilt-shift DoF with halo-safe alpha (`alphaTest: 0.5`), and optional LUT pass.
3. Add user quality toggles (`Cinematic` / `Balanced` / `Performance`) + photosensitivity/reduced-motion toggle.
4. **Exit gate:** Smooth linear-space Day↔Night transition + warm lantern vs. cool moonlight contrast + zero blown-out white screens during combat bursts.

### Phase 3 — Headless Fixed-Timestep Sim, Spatial Grid & AI (`06`, `07`)
1. Extract gameplay logic into a pure fixed `1/60 s` accumulator (`dt` clamped to `0.1 s`, `maxStepsPerFrame = 5`, `prev→curr` render interpolation) with seeded Mulberry32/SFC32 PRNG.
2. Implement the zero-GC intrusive linked-list `Int32Array` uniform spatial hash grid (`cellSize ≈ 2.0–2.5` units) + swept projectile-vs-circle tests.
3. Wire dual AI behaviors:
   - Overworld: *Pokémon*-style tile-raycast trainer LoS + patrol waypoints + persistent defeat flags.
   - Swarm/Arena: seek + capped separation steering (max 6–8 neighbors) + exponential knockback decay + grounded spawn telegraphs (`0.9–1.4 s`) + coarse BFS flow-field for pillared rooms + boss Telegraph FSM (`IDLE → TELEGRAPH → ACTIVE → RECOVERY`).
4. **Exit gate:** 500 enemies + 200 projectiles + 250 pickups simulate in `< 1.5 ms/tick` desktop with zero tunneling, zero 1-pixel enemy stacking, and zero heap churn.

### Phase 4 — Content Progression, Hybrid Combat & Economy (`games/*/data/*.json`)
1. **Route & Encounter Data** (adapted from `pokemon-red/data/kanto-encounter-tables.json`): populate *original* biome encounter tables, trainer flags, and safe-warp graphs.
2. **Wave, Synergy & Stat Math** (adapted from `vampire-survivors`, `brotato`, `halls-of-torment`):
   - Support 6 active + 6 passive slots, deterministic evolution triggers (gated by milestone timer/boss chest), XP gem consolidation above 250 pickups.
   - Pure stat reducer using linear EHP Armor (`1 / (1 + Armor / 15)`), capped Dodge (`≤ 60%`), optional Harvesting/greed economy curve, and trade-off items.
   - Separate permanent **Meta/Vault** unlocks from ephemeral **Run Snapshots**.
3. **Tactical RPG Hooks** (optional hybrid battle mode adapted from `octopath-traveler-ii` & `sea-of-stars`): BP/Charge pips (`+1/turn`, max `5`, spend `3`), visible Guard/Lock icons, Live Mana orbs, and optional Timed Hit windows.
4. **Exit gate:** Complete playable loop from hub/town → route exploration → encounter/wave → reward draft/shop → meta save persistence.

### Phase 5 — Camera Choreography, Adaptive Audio & PixiJS v8 UI (`04`, `05`, `09`)
1. Implement spring-damped `CameraPreset` rig + unshaken DoF focus lock + hitstop envelopes (`35–55 ms` heavy, `80–120 ms` break) + trauma-based shake (`trauma²`, accessibility slider) + Bayer 4×4 occlusion fade.
2. Wire Web Audio bus hierarchy (`sfxPickups`, `sfxCombat`, `sfxSpatial`, `uiBus`, `musicBus`, `ambienceBus` → `DynamicsCompressorNode`), gesture unlock, equal-power stem crossfades, battle playback-offset resume, and pentatonic/major pitch-escalating pickup chains (`max 4` voices, `45 ms` cooldown).
3. Build PixiJS v8 UI: integer-scaled `NineSliceSprite` boxes, word-wrap-first typewriter dialog with punctuation pauses, 6+6 slot tray, explicit keyboard/gamepad focus graph with `150–220 ms` modal confirm lock, and colorblind-safe shape+color+glyph rarity/status badges.
4. **Exit gate:** Full keyboard, mouse, and gamepad flow passes smoothly; rapid multi-kills never clip audio; UI remains sharp across `1280×720`, `1920×1080`, `21:9`, and mobile viewports.

### Phase 6 — Versioned Saves, Checksums & Headless CI Fuzzing (`10`)
1. Wrap saves in `SaveEnvelope` (`schemaVersion`, `checksum`, rolling `.bak`, forward-only migration array, `DEPRECATED_*_REDIRECTS`).
2. Stand up the 4 headless Node.js CI suites:
   - Map warp & soft-lock crawler (every Tiled map/warp validated)
   - Random-walk exploration fuzz (`100 seeds × 20,000 ticks`, zero `NaN`/stuck locks)
   - 30-minute swarm stress sim (`108,000 ticks`, caps & climax verified)
   - Save migration & corrupt-byte fallback matrix
3. **Exit gate:** All 4 automated Node test suites pass cleanly in CI before shipping the overhaul milestone.

---

## 5. Starter Prompt for the Receiving Gemini-Helium Instance

Copy and paste this after attaching/unzipping `hd2d-overhaul-research-bundle.zip` into the game repo:

> Read `GEMINI-HELIUM-HD2D-OVERHAUL-HANDOFF.md` first, then inspect `hd2d-pokemon-research-and-architecture.md` and guides `01`–`10` (plus the 8 benchmark dossiers under `games/` as needed). Audit my current game codebase against **Phase 0** of the integration plan—report what already aligns, which verified pitfalls apply (`waterMat` UV offset, shared `Texture.offset`, WebGL2 `resetState`, DoF shake focus lock, linear color blending), and propose the smallest safe PR/milestone for **Phase 1**. Do not copy any copyrighted names, characters, or assets from the reference games; use the research purely for original architecture, math, and game feel.
