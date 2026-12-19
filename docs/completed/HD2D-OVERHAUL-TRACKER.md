# STRIKEVECTOR — HD-2D Overhaul Tracker & Handoff Log

> **Purpose:** Single living source of truth for planning, auditing, tracking progress, recording architectural decisions, and handing off the **HD-2D Overhaul** cleanly between work sessions or AI coding instances.
> **Companion Plans:** [`docs/TODO.md`](TODO.md) (feature backlog) · [`AGENTS.md`](../AGENTS.md) (non-negotiable invariants & repo map) · [`docs/Upgrade-Docs/GEMINI-HELIUM-HD2D-OVERHAUL-HANDOFF.md`](Upgrade-Docs/GEMINI-HELIUM-HD2D-OVERHAUL-HANDOFF.md) (master overhaul handoff)

---

## 1. Handoff Snapshot (Update at the End of Every Session!)

| Field | Value |
| :--- | :--- |
| **Last Updated** | 2026-12-19 |
| **Active Phase** | **Phase 6 — Versioned Saves, Checksums & Headless CI Fuzzing** *(Complete — Phases 0–6 All Complete!)* |
| **Current Slice** | Phase 6 complete: `src/sim/saveEnvelope.ts` (pure headless `SaveEnvelope<T>`, FNV-1a checksums, rolling `.bak`, atomic `.tmp` write-swap, forward-only migration pipeline, future-version write guard, `DEPRECATED_MAP_REDIRECTS` / `ITEM_ALIAS_TABLE`), wired into `src/game/vectormonEngine.ts` and `src/game/storage.ts`, plus all 4 headless Node.js CI invariant & fuzz suites (`fuzzSuite1MapCrawler.test.ts`, `fuzzSuite2Exploration.test.ts`, `fuzzSuite3SwarmStress.test.ts`, `fuzzSuite4SaveMatrix.test.ts`) |
| **Next Recommended Slice** | Optional post-overhaul polish: browser spot-check across `Classic` vs `HD-2D` editions, `1280×720` / `21:9` / mobile viewports, and expanding HD-2D diorama mode from preview to live Vectormon gameplay |
| **Known Blockers** | None — Phases 0–6 complete with all automated suites, `compile_applet`, and `tsc --noEmit` passing |
| **Last Verified Baseline** | `npm run lint` (`0` errors) · `npm run build` (passing) · Phase 6 CI suites: `8/8` pass (42 maps, 2M exploration ticks, 108k swarm ticks, save migration matrix) |

### Incoming Instance Quick-Start Checklist
When picking up this work in a fresh session:
1. Read **this file** first (Sections 1, 4, 5, and 8).
2. Read **`AGENTS.md` §4** (non-negotiable invariants: per-frame state outside React, South Park strictly matte paper, zero-spoiler Boss Vault masking, PixiJS v8 `beginPath()` rule, `VITE_ITCH_STATIC` gating).
3. Before touching code in a phase, read **only the numbered guide(s) & `games/*/data/*.json` files** listed for that phase in Section 3 below (don't try to load all 96 files at once).
4. Before writing any Three.js scene/material/shader code, load `/skills/system_skills/threejs/SKILL.md`.
5. At the end of your turn/session: tick completed checkboxes, update **Section 1 (Handoff Snapshot)**, append a concise entry to **Section 8 (Work Log)**, and record any design choices in **Section 7 (Decision Log)**.

---

## 2. Engineering Thoughts & Architectural Assessment

STRIKEVECTOR is **not** a greenfield Three.js + PixiJS app—it is a rich multi-engine game where **4 separate engines** already run side by side:
- `src/game/engine.ts` — **PixiJS v8** WebGL2 arena + Radiance Cascades GI (`LightingPipeline.ts`) + lazy transparent **Three.js** overlay (`Finale3DBossLayer.ts`) for 14 flagship bosses.
- `src/game/vectormonEngine.ts` — **HTML5 Canvas 2D** (`320×288` crisp pixel art) handheld RPG across **42** connected maps and **324** bosses (`127` bespoke sprites).
- `src/game/vampireSurvivorsEngine.ts` — **HTML5 Canvas 2D** (`1.25×` zoom) horde auto-battler with `SpatialHashGrid` (`96 px` cells, `Map<number, T[]>`).
- `src/game/sideScrollEngine.ts` — **HTML5 Canvas 2D** side-scrolling boss rush across 324 procedural stages.

### Key Strategic Takeaways
1. **Adopt incrementally behind feature flags — do NOT rewrite all 4 engines at once.**
   The biggest risk is tearing down working, polished modes (`Vectormon`, `Vampire Survivors`, `Core Stickfighter`) to force a monolithic engine. The cleanest path is **shared pure-data contracts in `src/sim/`** first, then an **opt-in HD-2D vertical slice** (start with **1 Vectormon map** rendered in Three.js diorama + PixiJS v8 crisp HUD overlay, keeping the classic Canvas 2D handheld view selectable as a fallback / `Performance` mode!).
2. **Reuse what STRIKEVECTOR already nailed.**
   Several guide recommendations *already exist in part* and should be upgraded rather than duplicated:
   - `src/game/seededChallenges.ts` already implements `hashSeedCode` (FNV-1a 32-bit) and `createSeededRng` (**Mulberry32**)! Reuse that pattern across `src/sim/` instead of inventing a second PRNG.
   - `src/game/audio.ts` already has a `4×` soft clipper + **`DynamicsCompressorNode` brickwall limiter** (`threshold: -10, knee: 14, ratio: 8`) + `AnalyserNode`. Focus audio upgrades on **per-category buses, pickup pitch-chain voice throttling (`max 4`, `45 ms`), and battle resume offset**.
   - `src/game/audioDynamic.ts` already implements `AudioStemState` (`calm`/`combat`/`tension`/`victory`), equal-power `resolveCrossfadeGains()`, and 10 voice-blip archetypes!
   - `src/game/spatialGrid.ts` already provides a reusable `SpatialHashGrid<T>`, though it uses `Map<number, T[]>` object buckets instead of the flat zero-GC `Int32Array` linked list recommended in Guide `06`. Upgrading it inside `src/sim/` keeps API parity while removing bucket overhead.
   - `src/lib/safeStorage.ts` already wraps `localStorage` safely, and `src/lib/cloudSaveLogic.ts` already defines `CLOUD_SAVE_SCHEMA_VERSION = 1` + sanitization. Wrap local saves in `SaveEnvelope<T>` (checksum + `.bak` + forward-only migrations) cleanly on top.
3. **Strict Context-Sharing Discipline (Three.js + PixiJS v8).**
   Today, `Finale3DBossLayer.ts` creates a **second transparent `<canvas>` WebGL context** layered *over* PixiJS (`zIndex: 2`). That works fine for occasional flagship boss fights, **but** an HD-2D world needs a **single shared WebGL2 context** (Pass 1: Three.js diorama → `pixiRenderer.resetState()` → Pass 2: PixiJS v8 with `clearBeforeRender: false`, `roundPixels: true`, `scaleMode = 'nearest'`). During Phase 1, keep `Finale3DBossLayer.ts` untouched until the shared-context path is proven stable on both desktop and low-end/software WebGL.
4. **Honoring Existing Project Invariants Over Generic Research Defaults.**
   - **South Park mode (`south_park`)** stays **strictly matte construction paper** (zero bloom, zero GI, zero 3D diorama upgrade, zero DoF/shockwaves/RGB split).
   - **Boss Vault** zero-spoiler masking (`??? · Undiscovered Boss`) stays enforced everywhere via `getModeBossStats()`.
   - **Existing Roster vs. IP-Safe Research Docs:** The research docs in `/docs/Upgrade-Docs/` use IP-clean notes because they come from a separate research library. Inside STRIKEVECTOR, use the research purely for **architecture, math, shaders, camera feel, audio engineering, and UI/save discipline**—do not unexpectedly remove or rename STRIKEVECTOR's existing modes/bosses unless the user asks to.
5. **Biggest Immediate Wins (High ROI, Low Risk):**
   - `src/sim/contracts.ts` (done in Phase 0) — unifies map, palette, camera, save, and SoA contracts with zero rendering imports.
   - **Vectormon 1-map HD-2D diorama slice** (Phase 1) — immediate jaw-dropping visual payoff using existing 42-map data converted cleanly via a `VectormonMapDef → TileMapData` adapter (no manual re-authoring required!).
   - **Fixed `1/60 s` accumulator + `Int32Array` spatial hash grid** (Phase 3) — eliminates frame-rate variance across `vectormonEngine.ts`, `vampireSurvivorsEngine.ts`, and `engine.ts` while cutting GC pressure in swarm waves.
   - **SaveEnvelope + Checksum + `.bak` + 4 headless CI fuzz suites** (Phase 6) — huge reliability boost for 42-map warps, 324-boss compendium unlocks, and legacy `localStorage` saves.

---

## 3. How to Interact with the Research Library (`/docs/Upgrade-Docs/`)

### Bundle Map & When to Read Each File
| Location | Contents | When to Pull In |
| :--- | :--- | :--- |
| `hd2d-pokemon-research-and-architecture.md` | Master HD-2D blueprint, dual-pass Three.js + PixiJS v8 pattern, track index | Reference during Phase 1 & Phase 2 architecture decisions |
| `GEMINI-HELIUM-HD2D-OVERHAUL-HANDOFF.md` | Phased plan (0–6), verified gotchas, bundle manifest | Read at phase transitions *(note uppercase filename)* |
| `game-research-to-production-framework-v3.md` | Research discipline, confidence tags, Milestone 1–4 gating | When adding new research, validating numeric formulas, or proposing scope |
| `01-tiled-json-to-3d-map-loader.md` | Chunk merging, half-texel UV inset, cliff caps vs. walls, Tiled layers | **Phase 1** |
| `02-sprite-sheet-animation-and-facing.md` | Cylindrical billboarding, `InstancedMesh` + `aUvRect`, ±5–8° hysteresis, tall-grass depth mask | **Phase 1** |
| `03-post-processing-tiltshift-dof-and-bloom.md` | DoF halo fixes, `luminanceThreshold: 1.0`, quality tiers, WebGL2 resets | **Phase 2** |
| `04-adaptive-audio-and-polyphony-throttling.md` | Audio bus topology, `DynamicsCompressorNode`, pickup pitch chains (`4` voices / `45 ms`) | **Phase 5** |
| `05-hd2d-camera-choreography-and-battle-transitions.md` | `CameraPreset`, hitstop, trauma² shake, unshaken DoF pivot, Bayer 4×4 occlusion | **Phase 5** |
| `06-spatial-partitioning-and-fixed-timestep-sim.md` | Fixed `1/60 s` loop, `Int32Array` intrusive spatial hash, swept segment-circle | **Phase 3** |
| `07-enemy-ai-swarm-steering-and-boss-telegraphs.md` | Trainer LoS, 6–8 neighbor separation, BFS flow-fields, boss telegraph FSM | **Phase 3** |
| `08-palette-luts-and-day-night-lighting-spec.md` | `PalettePreset` JSON, 4-band TOD in **linear RGB**, `readabilityFloor` | **Phase 2** |
| `09-pixel-ui-hud-and-dialog-architecture.md` | Integer virtual scale, `NineSliceSprite`, word-wrap typewriter, focus graphs, colorblind badges | **Phase 5** |
| `10-save-migrations-checksums-and-fuzz-testing.md` | `SaveEnvelope`, `.bak` fallback, Mulberry32 PRNG, 4 Node fuzz suites | **Phase 6** |
| `games/<slug>/` (`octopath-traveler-ii`, `sea-of-stars`, `vampire-survivors`, `halls-of-torment`, `brotato`, `pokemon-red`, `pokemon-blue`, `fortnite`) | 8 dossiers + 9 `data/*.json` quantitative datasets (e.g. `wave-and-arcana-tables.md`, `kanto-encounter-tables.json`) | **Phase 4** (balance, pacing, stat formulas, encounter structures) |

### Research Discipline Rules
- **Confidence Tags:** Treat `confirmed` / `corroborated` facts as authoritative; treat `community-reported` / `estimated` values as starting knobs to playtest and tune.
- **Verified Corrections Already Applied in Bundle:**
  - *Vampire Survivors* Reaper HP base = **`655,350`** (`0xFFFF × 10`, *not* `655,530`).
  - *Vampire Survivors* Arcana `XIX` = **Heart of Fire** (*not* *Heart of Stone*).
  - *Vampire Survivors* native 4-player online co-op launched in **v1.14 (2025-10-31)** and polished in **v1.15 (2026-06)**.
  - *Pokémon Red/Blue* Route 4 has no *Mankey*, Route 7 *Red* has no *Meowth*, Route 22 swaps *Nidoran♂/♀* (`40%/5%`).
- **Don't Blindly Copy Pseudocode:** Always adapt snippets to STRIKEVECTOR's exact dependency versions (`three@0.187.0`, `pixi.js@8.23.0`, `pixi-filters@6.1.5`, `typescript@7.0.2`, `react@19.0.1`).

---

## 4. Phase 0 — Codebase Audit Matrix & Pitfall Check

### Current Codebase Mapped Against Guides `01`–`10`

| Guide | Existing STRIKEVECTOR Module(s) | Current Alignment | Gap / Action Needed |
| :---: | :--- | :--- | :--- |
| **`01`** | `src/game/vectormonWorld.ts`, `src/game/vectormonWorldArt.ts`, `src/game/stageLoader.ts`, `src/game/arenaForgeLogic.ts` | Partial — 42 grid maps (`VectormonMapDef`) & JSON stage loader (`parseJsonStageSpec`) exist | Add pure `VectormonMapDef → TileMapData` adapter + Tiled JSON importer; bake chunked 3D tile geometry with half-texel UV inset & separate cliff caps/walls |
| **`02`** | `src/game/vectormonSprites*.ts` (127 bespoke sprites), `src/rendering/SyncedAnimatedSprite.ts`, `src/rendering/entityAtlasRegistry.ts` | Partial — 2-frame pixel sprites & 3-pass sprite atlas loader exist | Build Three.js `InstancedMesh` cylindrical billboard renderer with `InstancedBufferAttribute('aUvRect', 4)`, zero-alloc basis vectors, ±5–8° facing hysteresis, and tall-grass depth mask |
| **`03`** | `src/rendering/LightingPipeline.ts`, `src/rendering/graphicsQuality.ts`, `src/rendering/CombatJuice.ts`, `src/rendering/Finale3DBossLayer.ts` | Strong (2D) — `Classic`/`High/GI`/`Ultra`, `1+JFA` SDF, Radiance Cascades GI, selective bloom (`0.52`/`0.62` threshold — *note: lower than HDR `1.0`!*), Reduced Flashing | For 3D diorama pass: add `ACESFilmicToneMapping`, HDR `luminanceThreshold: 1.0`, tilt-shift DoF (`alphaTest: 0.5`), LUT pass, and map quality tiers (`Cinematic`/`Balanced`/`Performance`) |
| **`04`** | `src/game/audio.ts`, `src/game/audioDynamic.ts`, `src/game/transformAudioProfile.ts`, `RetroSfx` in `vectormonEngine.ts` | Strong base — already has `DynamicsCompressorNode`, 4× clipper, `AudioStemState`, equal-power crossfades, 10 voice-blip archetypes | Add distinct bus nodes (`sfxPickups`, `sfxCombat`, `sfxSpatial`, `uiBus`, `musicBus`, `ambienceBus`), pickup pitch-chain throttling (`max 4` voices / `45 ms`), battle offset resume, and unify `RetroSfx` into `AudioEngine` |
| **`05`** | `src/game/engine.ts` (`updateCamera`), `src/game/sideScrollLogic.ts` (`computeBossArenaCamera`), `src/rendering/Finale3DBossLayer.ts` | Partial — smooth lerp zoom/offset, hitstop (`hitstopTimer`), and boss camera shake exist | Define named `CameraPreset`s, trauma² shake with accessibility slider, lock DoF target to **unshaken pivot**, relax DoF in swarm mode (`0.3×`), and add Bayer 4×4 occlusion fade for 3D trees/cliffs |
| **`06`** | `src/game/spatialGrid.ts`, `src/game/vampireSurvivorsEngine.ts`, `src/game/engine.ts`, `src/game/vectormonEngine.ts`, `src/game/sideScrollEngine.ts` | Partial — `SpatialHashGrid` exists (`Map<number, T[]>`); all engines clamp variable `dt` (`0.05 s`) instead of fixed `1/60 s` accumulator | Upgrade to zero-GC `Int32Array` intrusive linked-list spatial grid, add fixed `1/60 s` accumulator + `prev→curr` interpolation, swept segment-vs-circle projectile tests, and `EntitySoA` typed arrays |
| **`07`** | `src/game/vectormonEngine.ts`, `src/game/vampireSurvivorsEngine.ts`, `src/game/vsHelpers.ts`, `src/game/engine.ts` | Partial — tile trainers, furthest-perimeter VS spawning, and boss AI exist | Standardize tile-raycast trainer LoS, capped 6–8 neighbor swarm separation steering, exponential knockback decay, `0.9–1.4 s` grounded spawn telegraphs, coarse BFS flow-fields, and explicit Boss Telegraph FSM (`IDLE → TELEGRAPH → ACTIVE → RECOVERY`) |
| **`08`** | `src/game/vectormonEngine.ts` (`renderOverworldLightingV2` + lines 3076–3085 clock wash), `src/rendering/StageRenderer.ts` | Minimal — Vectormon uses flat 2D `fillRect` RGBA tints for dusk (`18–21h`) / night (`21–6h`) | Author `src/data/lighting-presets.json` with 4-band TOD (`morning`/`day`/`dusk`/`night`), biome/storm modifiers, **linear RGB** `THREE.Color.lerp`, `readabilityFloor` (`minSpriteAmbient >= 0.40`), and point-light budget (`1–2` shadow, `6–8` non-shadow) |
| **`09`** | `src/App.tsx`, `src/components/VectormonShell.tsx`, `src/lib/gamepadMenuNav.ts`, `src/game/vectormonEngine.ts` (`dialogCharIdx`) | Partial — React/Tailwind HUD + gamepad spatial focus (`data-sv-menu-overlay`) + typewriter dialog exist | For HD-2D canvas HUD: integer-scaled PixiJS v8 `NineSliceSprite` boxes, word-wrap-first typewriter with punctuation pauses, `150–220 ms` modal confirm lockout, colorblind-safe shape+color+glyph badges |
| **`10`** | `src/game/storage.ts`, `src/game/vectormonEngine.ts` (`SAVE_KEY`), `src/lib/safeStorage.ts`, `src/lib/cloudSaveLogic.ts`, `src/game/seededChallenges.ts` | Partial — `safeStorage` + `cloudSaveLogic` (`schemaVersion: 1`) + `createSeededRng` (Mulberry32) exist; **23** files call `localStorage` directly | Wrap persisted saves in `SaveEnvelope<T>` (checksum + rolling `.bak` + forward-only migrations + deprecated ID redirects); replace sim `Math.random()` with seeded `simRng`; add 4 headless Node fuzz suites |

### Verified 5-Point HD-2D Gotcha Audit
| # | Pitfall | Status in STRIKEVECTOR Today | Guardrail Rule Going Forward |
| :---: | :--- | :--- | :--- |
| 1 | **`waterMat` no-op UV offset** (`01`) | Clean (no 3D water mesh yet) | Every 3D water surface must bind a seamless repeating `map`/normal texture (`wrapS = wrapT = RepeatWrapping`) before animating UV offset |
| 2 | **Shared `THREE.Texture.offset` swarm bug** (`02`) | Clean (`Finale3DBossLayer` uses individual boss rigs) | Any 3D billboard batch `> 20` actors must use `InstancedMesh` + `InstancedBufferAttribute('aUvRect', 4)` |
| 3 | **WebGL2 shared-context state leaks** (`03`, `09`) | N/A today (separate canvases in `Finale3DBossLayer` vs PixiJS) | For shared-context HD-2D pass: always call `threeRenderer.resetState()` before Pass 1 and `pixiRenderer.resetState()` before Pass 2 with `clearBeforeRender: false` |
| 4 | **DoF focus blur on screen shake** (`05`) | Clean (no DoF pass yet) | Lock `depthOfField.target` strictly to the **unshaken camera pivot**; scale DoF blur to `~0.3×` in `swarm_arena` |
| 5 | **Linear vs. sRGB color blending** (`08`) | ⚠️ **Applies to Vectormon 2D wash** (raw sRGB RGBA overlays) | All HD-2D TOD/biome light blending must interpolate in **linear color space** (`THREE.Color.lerp`) |

### Target Folder Boundaries (Coexisting Cleanly with Existing `src/`)
```text
src/
  sim/        ← NEW: Pure headless TypeScript simulation & contracts (ZERO three/pixi.js/react/DOM imports!)
  data/       ← NEW: Data-driven JSON tables (lighting-presets.json, camera-presets.json, encounters, etc.)
  render3d/   ← PLANNED (Phase 1+): Three.js diorama map builder, instanced billboards, post-FX, camera rig
  hud2d/      ← PLANNED (Phase 1+/5): Shared-context PixiJS v8 crisp pixel HUD/dialog layer
  game/       ← EXISTING: Current engines stay fully playable while progressively adopting src/sim/
  rendering/  ← EXISTING: PixiJS LightingPipeline, StageRenderer, Finale3DBossLayer (kept intact during migration)
  components/ ← EXISTING: React shells (VectormonShell, VampireSurvivorsShell, App, etc.)
  lib/        ← EXISTING: Storage, cloud save, gamepad nav, cross-mode profile
```

---

## 5. Master Phased Roadmap & Checklists

### Phase 0 — Codebase Audit & Data Contracts *(No Big Rewrites)*
- [x] Create living tracker & handoff doc (`/docs/HD2D-OVERHAUL-TRACKER.md`)
- [x] Audit existing renderers, loops, maps, entities, HUD, audio, and saves against Guides `01`–`10`
- [x] Run 5-point verified HD-2D gotcha audit
- [x] Lock pure-data TypeScript contracts in `src/sim/contracts.ts` (`TileMapData`, `PalettePreset`, `CameraPreset`, `SaveEnvelope<T>`, `EntitySoA`, `CollisionLayerMask`, `SimClockConfig`)
- [x] Add zero-dependency unit tests in `src/sim/contracts.test.ts` verifying headless purity (zero `three`/`pixi.js`/DOM imports), SoA allocation, checksum determinism, and save envelope validation
- [x] Document target folder boundaries (`src/sim/`, `src/data/`, `src/render3d/`, `src/hud2d/`)
- [x] **Exit Gate:** `npm run lint` (`0` errors), `npm run build` succeeds, `contracts.test.ts` passes

### Phase 1 — Dual-Pass Renderer, Tiled 3D World & Crisp Billboards *(Guides `01`, `02`)*
- [x] **Smallest Safe Slice (`1A`):** Build pure `vectormonMapToTileMapData()` + `parseTiledJsonToTileMapData()` adapter (`src/sim/vectormonMapAdapter.ts`) converting all **42** Vectormon maps into `TileMapData` with greedy AABB collider merging, X-then-Z sliding, and unit tests
- [x] Build shared single-canvas WebGL2 dual-pass renderer (`src/render3d/DualPassRenderer.ts`): Three.js Pass 1 → `resetState()` → PixiJS v8 Pass 2 (`clear: false`, `roundPixels: true`, `scaleMode = 'nearest'`) with software-WebGL detection/`afterDraw` & clean teardown
- [x] Implement `16×16` chunk-merged 3D map loader (`src/render3d/TileChunkBuilder.ts` + `proceduralPixelAtlas.ts`) with 1 px extruded gutters, half-texel UV inset, separate cliff caps vs. vertical walls, hidden internal face culling, repeating-texture water animation, and instanced composite 3D props
- [x] Implement `InstancedMesh` cylindrical billboard renderer (`src/render3d/InstancedBillboardLayer.ts`) using `aUvRect`/`aTint`/`aHitFlash` via `onBeforeCompile` + mirrored `customDepthMaterial`, zero-alloc basis vectors, ±6° facing hysteresis, and grounded contact shadows
- [x] Wire behind an opt-in lazy-loaded **HD-2D** preview button in `VectormonShell.tsx` (`src/render3d/Hd2dDioramaPreview.tsx`, keeping the Classic `320×288` engine untouched as default; *note: wire capture-phase input suspend on underlying `VectormonEngine` when promoting preview to live mode in Phase 2/5*)
- [x] **Exit Gate (User Browser Spot-Check):** Verified **HD-2D** button works in a real browser (baseline 3D diorama accepted to advance to Phase 2).

### Phase 2 — Lighting, LUTs & Tiered Post-Processing *(Guides `03`, `08`)*
- [x] Author `src/data/lighting-presets.json` with 4-band Time-of-Day (`morning`, `day`, `dusk`, `night`), composable biome/storm overrides, and `readabilityFloor` (`minSpriteAmbient >= 0.40`)
- [x] Wire linear-space RGB interpolation (`src/sim/lightingMath.ts` + `THREE.Color.lerp`) + shadow direction update threshold (`>= 0.5°` delta) + point-light distance pooling (`1–2` shadow, `6–8` non-shadow)
- [x] Wire Three.js built-in `EffectComposer` (`Hd2dPostProcessing.ts`) with `OutputPass` `ACESFilmicToneMapping` (no double tone mapping), clamped HDR bloom (`luminanceThreshold: 1.0`, `toneMapped: false` strictly on HDR emissives), halo-safe tilt-shift blur, storm vignette, and LUT pass (`Standard HD-2D` / `Warm Nostalgia` / `Crisp Daylight` / `High-Contrast Night` / `Classic 4-Shade`)
- [x] **Project-Wide Edition Toggle (`New / HD-2D` vs. `Classic`):** Persisted global `renderEdition: 'classic' | 'hd2d'` (`src/rendering/renderEdition.ts`) wired into `VisualsAudioHub` / `App.tsx` / `VectormonShell.tsx`, keeping `south_park` strictly locked to `classic` matte construction paper!
- [x] Hook up quality tiers (`Cinematic` / `Balanced` / `Performance`) synced with existing `graphicsQuality.ts` and `reducedFlashing` accessibility toggle (plus capture-phase key isolation on `Hd2dDioramaPreview`)
- [x] **Exit Gate (User Browser Spot-Check):** Verified Day↔Night transitions, bloom/exposure/environment lighting balance, indoor & outdoor sprite readability, and user approved advancing to Phase 3.

### Phase 3 — Headless Fixed-Timestep Sim, Spatial Grid & AI *(Guides `06`, `07`)*
- [x] Implement reusable fixed-timestep accumulator (`FIXED_DT = 1/60`, `dt` clamp `0.1 s`, `maxStepsPerFrame = 5`, `prev→curr` render interpolation) in `src/sim/simClock.ts`
- [x] Reuse Mulberry32/SFC32 `simRng` pattern from `seededChallenges.ts` inside `src/sim/simClock.ts` (separating `simRng` from cosmetic `fxRng`)
- [x] Implement zero-GC intrusive linked-list `Int32Array` uniform spatial hash grid (`src/sim/spatialHash.ts`, `bucketStamp` dedupe, `BossColliderList`) + swept segment-vs-circle projectile collision tests
- [x] Wire dual AI modules in `src/sim/`:
  - Overworld (`src/sim/overworldAi.ts`): tile-raycast trainer LoS, patrol waypoints, persistent defeat flags, 3-radius aggro/attack/leash FSM
  - Swarm/Arena (`src/sim/swarmAi.ts`): center-first seek + capped separation steering (`6–8` neighbors) with overlap depenetration, exponential knockback decay, grounded spawn telegraphs (`0.9–1.4 s`), coarse `BfsFlowField` for pillared rooms, explicit `BossTelegraphFsm` (`IDLE → TELEGRAPH → ACTIVE → RECOVERY`)
- [x] Migrate `src/game/spatialGrid.ts` & `src/game/vampireSurvivorsEngine.ts` onto fixed-step accumulator + zero-GC `Int32Array` grid + swept projectile tests with benchmark runner (`src/sim/swarmBench.ts`)
- [x] **Exit Gate:** 500 enemies + 200 projectiles + 250 pickups simulate in **`0.938 ms/tick` avg** (`< 1.5 ms/tick` target), `minDist = 0.297` (zero 1-pixel enemy stacking), `11,539` swept hits with zero tunneling, zero `NaN`, and deterministic replay checksum

### Phase 4 — Content Progression, Hybrid Combat & Economy *(Dossiers `games/*/data/*.json`)*
- [x] Audit/normalize Vectormon route & encounter data against `kanto-encounter-tables.json` patterns (`src/sim/routeProgressionAudit.ts` — 10-slot `[51,51,39,25,25,25,13,13,11,3]` weights summing to `256`; **42 maps / 119 warps / 43 trainers / 731 encounter zones verified with `0` issues**)
- [x] Extract/verify VS + arena pure stat reducer (`src/sim/arenaProgression.ts` — `1 / (1 + Armor / 15)` EHP curve, `≤ 60%` Dodge cap, Harvesting `+5%/-20%`, Reaper HP `655,350`, 6+6 evolution triggers, XP gem merge above `250` pickups) and wire EHP armor + gem merge into `vampireSurvivorsEngine.ts`
- [x] Maintain strict boundary between permanent **Meta/Vault** unlocks and ephemeral **Run Snapshots** (`src/sim/metaRunBoundary.ts` — immutable commit + inter-wave dual-stat shop draft)
- [x] Optional tactical RPG combat slice (`src/sim/tacticalCombat.ts`): BP/Charge pips (`+1/turn`, max `5`, spend `3`), visible Guard/Lock Shield Break (`2.0×` dmg + turn skip), optional Timed Hit window (with accessibility toggle)
- [x] **Exit Gate:** Complete playable loop (`hub/town → route → wave/tactical encounter → reward draft/shop → meta save`) verified with deterministic unit tests (`12/12` pass)

### Phase 5 — Camera Choreography, Adaptive Audio & PixiJS v8 UI *(Guides `04`, `05`, `09`)*
- [x] Author `src/data/camera-presets.json` (`explore_town`, `explore_route`, `explore_interior`, `swarm_arena`, `battle_idle`, `battle_closeup`) with spring-damped rig (`src/sim/cameraRig.ts`), unshaken DoF focus lock, hitstop (`35–55 ms` heavy / `80–120 ms` break / `200 ms` boss KO slow-mo tail), trauma² shake + slider, and Bayer 4×4 occlusion fade (`src/render3d/bayerOcclusion.ts`), wired into `DualPassRenderer.ts` & `Hd2dDioramaPreview.tsx`
- [x] Upgrade `src/game/audio.ts` bus topology (`sfxPickups`, `sfxCombat`, `sfxSpatial`, `uiBus`, `musicBus`, `ambienceBus` → existing `DynamicsCompressorNode`), pause low-pass muffle (`20000 ↔ 1050 Hz`), battle playback-offset resume, and pentatonic pickup pitch-chain throttling (`max 4` voices / `45 ms` cooldown via `src/sim/audioThrottle.ts`)
- [x] Build PixiJS v8 crisp pixel HUD/dialog helpers (`src/hud2d/dialogAndHudMath.ts`, `src/hud2d/pixelHudPrimitives.ts`): integer virtual scaling, procedural `NineSliceSprite` frames (zero external PNGs), word-wrap-first typewriter with punctuation pauses, `6+6` slot tray, explicit focus graph (`0.25` deadzone, `320/85 ms` repeat, `180 ms` modal confirm lock), Pass 2 cinema letterbox bars, and colorblind-safe WCAG `>= 4.5:1` shape+color+glyph badges
- [x] **Exit Gate:** Verified Phase 5 tests (`16/16` pass), `compile_applet` build pass, and `lint_applet` (`tsc --noEmit` `0` errors)

### Phase 6 — Versioned Saves, Checksums & Headless CI Fuzzing *(Guide `10`)*
- [x] Wrap `vectormonEngine.ts` (`strikevector_vectormon_save_v1`) and core `storage.ts` records (`strikevector_records_v1`, `strikevector_local_runs_v1`) in `SaveEnvelope<T>` via `src/sim/saveEnvelope.ts` (`schemaVersion: 2`, FNV-1a checksum, rolling `.bak`, atomic `.tmp` write-swap, forward-only migration pipeline, future-version write guard, `DEPRECATED_MAP_REDIRECTS` / `ITEM_ALIAS_TABLE`)
- [x] Build **4 headless Node.js CI invariant suites**:
  1. **Map Warp & Soft-Lock Crawler** (`src/sim/fuzzSuite1MapCrawler.test.ts` — all 42 real Vectormon maps, reciprocal return paths, edge containment)
  2. **Random-Walk Exploration Fuzz** (`src/sim/fuzzSuite2Exploration.test.ts` — `100` seeds × `20,000` ticks = `2,000,000` ticks, zero `NaN`/modal locks, deterministic replay checksum)
  3. **30-Minute Swarm Stress Sim** (`src/sim/fuzzSuite3SwarmStress.test.ts` — `108,000` ticks, `<= 500` enemy cap, `> 250` gem merge with 100% XP conserved, Reaper climax `level * 655,350` at `30:00`)
  4. **Save Migration & Corrupt-Byte Matrix** (`src/sim/fuzzSuite4SaveMatrix.test.ts` — legacy `v1` wrap + `v1→v2→v3` chain, deprecated ID redirects, checksum mismatch → `.bak` fallback, future-version guard, `.tmp` cleanup)
- [x] **Exit Gate:** All 4 automated Node CI suites (`8/8`), full `src/sim` + `src/hud2d` + `spatialGrid` regression sweep, `compile_applet`, and `lint_applet` (`tsc --noEmit` `0` errors) passed cleanly

---

## 6. Recommended Smallest Safe Phase 1 Milestone

To minimize risk and get visual proof fast before scaling across all 42 maps:
- **Goal:** Render **1 existing Vectormon outdoor map** (`starter` town or Route 1) as a **live Three.js diorama** with a **shared-context PixiJS v8 HUD overlay** behind an opt-in toggle inside `VectormonShell.tsx`, while keeping the existing `320×288` Canvas 2D engine untouched as the default fallback.
- **Concrete Deliverables:**
  1. `src/sim/vectormonMapAdapter.ts` (+ unit tests) translating `VectormonMapDef` → `TileMapData`.
  2. `src/render3d/DualPassRenderer.ts` proving single WebGL2 `<canvas>` Three.js Pass 1 + PixiJS v8 Pass 2 (`resetState()`, `clearBeforeRender: false`, `roundPixels: true`).
  3. `src/render3d/TileChunkBuilder.ts` + `src/render3d/InstancedBillboardLayer.ts` (`aUvRect`, cylindrical Y-axis billboarding, half-texel UV inset, repeating water texture).
  4. User browser verification of console warnings (0 Pixi/Three errors) & FPS before expanding to Phase 2 lighting/post-processing.

---

## 7. Decision Log & Open Questions

### Decisions Made
| Date | Decision | Rationale |
| :--- | :--- | :--- |
| 2026-12-19 | Create `src/sim/contracts.ts` as pure TypeScript with zero `three`/`pixi.js`/DOM imports | Enforces headless Node.js testability & fuzzing without dragging WebGL into CI |
| 2026-12-19 | Keep existing 4 engines operational and migrate incrementally via feature flags | Protects existing playable content (324 bosses, 42 Vectormon maps, 127 sprites, 14 3D bosses) |
| 2026-12-19 | Reuse FNV-1a + Mulberry32 pattern from `src/game/seededChallenges.ts` for checksums/sim RNG | Avoids duplicate hash/PRNG utilities while matching repo conventions |
| 2026-12-19 | Keep `south_park` mode strictly matte 2D paper (excluded from HD-2D bloom/GI/3D/DoF) | Non-negotiable `AGENTS.md` §4F invariant |
| 2026-12-19 | Use built-in `three/addons/postprocessing/*` (`EffectComposer`, `UnrealBloomPass`, merged `ShaderPass`, `OutputPass`) instead of installing `pmndrs/postprocessing` | Zero extra dependencies, guaranteed `three@0.187.0` TS/WebGL2 compatibility, and single merged grade+tilt-shift+LUT+vignette pass |
| 2026-12-19 | Add `bucketStamp` deduplication to `Int32SpatialHashGrid` queries and center-first `(0,0)` cell scan + capped positional depenetration in `stepSwarmSteering` | Prevents duplicate hits on rare hash-bucket collisions with zero heap churn and stops 500 converging enemies from starving home-cell separation (`minDist` `0.005 → 0.297`) |
| 2026-12-19 | Back `src/game/spatialGrid.ts` internally with `Int32SpatialHashGrid` rather than rewriting all `EnemyEntity[]` callsites in `vampireSurvivorsEngine.ts` | Delivers zero-GC `Int32Array` spatial hashing to Vampire Survivors while keeping full API parity and zero regression risk |
| 2026-12-19 | Convert warp destination tile coords against target map centered collider space in `auditProgressionGraph` | `vectormonMapToTileMapData` centers `colliders` around `(0,0)` while keeping `warps.targetX/Z` as tile indices; audit confirmed all 119 warps across 42 real maps are safe |
| 2026-12-19 | Generate `24×24` PixiJS v8 9-slice HUD frame textures procedurally on Canvas (`scaleMode = 'nearest'`) and draw cinema letterbox bars in Pass 2 | Eliminates external PNG 404s across subpath/static builds and keeps letterbox bars crisp & immune to Pass 1 bloom/DoF |
| 2026-12-19 | Wrap legacy raw `v1` JSON in `SaveEnvelope` v2 (`schemaVersion: 2`) while preserving existing inner payload shapes (`VectormonSaveData`, `LocalRecords`, `LocalRunEntry[]`) | Zero breaking changes to callers or existing browser saves, with seamless auto-migration, FNV-1a checksums, rolling `.bak` recovery, and future-version write protection |

### Open Questions for User (Resolve Before / During Phase 1)
1. **First HD-2D vertical slice target:** Should Phase 1 showcase **Vectormon** (Route 1 / starter town diorama — strongest classic *Pokémon → HD-2D* payoff) or a **Vampire Survivors** horde arena first? *(Tracker currently recommends Vectormon Route 1 / starter town first, then VS in Phase 3.)*
2. **Retro fallback:** Keep the classic `320×288` Canvas 2D Game Boy / Game Gear view selectable as the **`Classic` / `Performance`** toggle even after HD-2D ships? *(Recommended: yes.)*
3. **Browser testing:** Since no headless browser is in this container, user spot-checks in Chrome/Edge will confirm WebGL2 `resetState()` behavior and frame pacing at the end of Phase 1 and Phase 2.

---

## 8. Session Work Log

| Date | Phase | Summary of Work | Verification |
| :--- | :---: | :--- | :--- |
| 2026-12-19 | **Phase 0** | Created `/docs/HD2D-OVERHAUL-TRACKER.md`, completed codebase audit against Guides `01`–`10` + 5 verified HD-2D gotchas, locked pure-data contracts in `src/sim/contracts.ts`, added unit tests in `src/sim/contracts.test.ts` | Verified: `contracts.test.ts` `6/6` pass, `compile_applet` pass, `tsc --noEmit` `0` errors |
| 2026-12-19 | **Phase 1** | Slotted project-wide **New (HD-2D) / Classic** toggle under Phase 2. Built `src/sim/vectormonMapAdapter.ts` (+ tests across all 42 maps), `src/render3d/proceduralPixelAtlas.ts`, `TileChunkBuilder.ts`, `InstancedBillboardLayer.ts` (fixed GLSL `step()` ternary), `DualPassRenderer.ts` (PixiJS v8 `clear: false` + `resetState()`), and lazy-loaded `Hd2dDioramaPreview.tsx` wired to the **HD-2D** button in `VectormonShell.tsx` | Verified: `17/17` tests pass, `compile_applet` pass, `tsc --noEmit` `0` errors · User browser check passed |
| 2026-12-19 | **Phase 2** | Added `src/data/lighting-presets.json`, pure headless `src/sim/lightingMath.ts` (+ tests), global `renderEdition` persistence (`src/rendering/renderEdition.ts` + tests with `south_park` paper lock), `src/render3d/Hd2dPostProcessing.ts` (HalfFloat `EffectComposer`, HDR bloom `>= 1.0`, halo-safe tilt-shift, LUTs incl. `classic_4shade`, storm vignette, `OutputPass` ACES), pooled lantern `PointLight`s & `>= 0.5°` shadow angle threshold in `DualPassRenderer.ts`, lantern/wind/ambient-floor hooks, capture-phase key isolation & Phase 2 dock controls in `Hd2dDioramaPreview.tsx`, and global Edition toggle in `MainMenuHub.tsx`/`App.tsx`/`VectormonShell.tsx` | Verified: `23/23` tests pass, `compile_applet` pass, `tsc --noEmit` `0` errors · Bloom/sprite fine-tuning signed off |
| 2026-12-19 | **Phase 3** | Built pure headless `src/sim/simClock.ts`, `src/sim/spatialHash.ts` (`Int32SpatialHashGrid` + `bucketStamp` + swept segment-circle + `BossColliderList`), `src/sim/overworldAi.ts` (patrol/LoS/defeat flag/3-radius leash), `src/sim/swarmAi.ts` (center-first separation + depenetration, knockback decay, `BfsFlowField`, `SpawnTelegraphQueue`, `BossTelegraphFsm`), and `src/sim/swarmBench.ts`; backed `src/game/spatialGrid.ts` with `Int32SpatialHashGrid` and wired `FixedTimestepAccumulator` + `sweptSegmentCircleT` into `src/game/vampireSurvivorsEngine.ts` | Verified: Phase 3 bench `0.938 ms/tick` avg (`minDist=0.297`, `sweptHits=11,539`, deterministic), all Phase 3 + related suites pass, `compile_applet` + `tsc --noEmit` `0` errors |
| 2026-12-19 | **Phase 4** | Built pure headless `src/sim/routeProgressionAudit.ts`, `src/sim/arenaProgression.ts`, `src/sim/metaRunBoundary.ts`, and `src/sim/tacticalCombat.ts`; wired EHP armor mitigation (`1/(1+Armor/15)`) and XP gem consolidation (`> 250` pickups) into `src/game/vampireSurvivorsEngine.ts`; audited all 42 real Vectormon maps (`119` warps, `43` trainers, `731` encounter zones, `0` issues) | Verified: Phase 4 tests `12/12` pass, `compile_applet` pass, `tsc --noEmit` `0` errors |
| 2026-12-19 | **Phase 5** | Added `src/data/camera-presets.json` (6 modes), `src/sim/cameraRig.ts`, `src/sim/audioThrottle.ts`, `src/hud2d/dialogAndHudMath.ts`, `src/hud2d/pixelHudPrimitives.ts`, and `src/render3d/bayerOcclusion.ts`; upgraded `src/game/audio.ts` sub-buses/muffle/resume/pickup throttling; wired camera rig, letterbox bars, Battle preset, Calm Shake toggle, and Impact Test into `DualPassRenderer.ts` & `Hd2dDioramaPreview.tsx` | Verified: Phase 5 tests `16/16` pass, `compile_applet` pass, `tsc --noEmit` `0` errors |
| 2026-12-19 | **Phase 6** | Built pure headless `src/sim/saveEnvelope.ts` (checksums, rolling `.bak`, atomic `.tmp` swap, forward-only migrations, future-version guard, deprecated ID redirects); wired into `src/game/vectormonEngine.ts` & `src/game/storage.ts`; added all 4 headless Node.js CI invariant/fuzz suites (`fuzzSuite1`–`fuzzSuite4`) | Verified: CI Suites `8/8` pass (42 maps, 2M explore ticks, 108k swarm ticks, save matrix), `compile_applet` pass, `tsc --noEmit` `0` errors |
