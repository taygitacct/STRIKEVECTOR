# Vectormon HD-2D Mode — Major Overhaul Plan

> **Purpose:** Blueprint to evolve Vectormon's current opt-in HD-2D preview modal (`src/render3d/Hd2dDioramaPreview.tsx`) into a **fully playable, flagship HD-2D RPG edition** powered by the new 3D, lighting, sprite, simulation, weather, audio, and haptics tooling already built inside **STRIKEVECTOR**.

---

## 1. Current State & Gap Audit

Today, clicking **HD-2D** in `VectormonShell.tsx` suspends `VectormonEngine` and opens `src/render3d/Hd2dDioramaPreview.tsx` — a standalone visual sandbox rather than the live game:

| Area | Current HD-2D Preview | Target Overhaul |
| --- | --- | --- |
| **Gameplay Coupling** | Disconnected from `VectormonEngine`; suspends input and cannot progress saves, talk to NPCs, heal, shop, catch, or battle | Drives the **live** `VectormonEngine` state and shared `strikevector_vectormon_save_v1` save envelope |
| **Map Coverage** | Only **5** hardcoded preview maps (`town_1`, `route_1`, `town_2`, `town_3`, `town_5`) | All **42 connected maps** (10 towns, 9 routes, 10 V-Centers, 10 Gyms, Battle Tower, interiors) |
| **Sprites & Companions** | Generic placeholder 4-dir sheet (`atlas.characterTexture`); no bespoke sprites, no follower | Dynamic GPU atlases baked from all **127 bespoke namesake sprites** (`vectormonSprites*.ts`) + shiny variants + live lead companion |
| **Battles & 3D Bosses** | No battle loop at all; `Finale3DBossLayer` unused | Full turn-based & tactical HD-2D battles with **all 14 procedural PBR Three.js bosses** (plus `.glb` auto-upgrade) |
| **Occlusion & Depth** | `src/render3d/bayerOcclusion.ts` exists but is **never imported anywhere** | Active 4×4 Bayer screen-door dither fade on roofs, tree canopies, and pillars occluding the player |
| **World Art & Atmosphere** | Basic 16×16 tiles; `stormActive` only dims light & wind multiplier | Feature parity with `vectormonWorldArt.ts` micro-details + `environmentalWeather.ts` 3D particles & wet sheen |
| **Overworld AI & Feel** | Static NPCs; no trainer sight rays, no voice blips, no haptics | Live `overworldAi.ts` NPC routines & `!` sight rays, `audioDynamic.ts` stems/blips, `gamepadHaptics.ts` rumble |
| **Pass 2 PixiJS HUD** | Minimal top corner title/stats box only | Complete crisp pixel-locked dialog boxes, battle menus, party/bag/PC UI, and minimap radar inside Pass 2 |

### 1.1 Live Playtest Findings (2026-12-19 Screenshots)

Reviewing two live HD-2D captures confirmed three blocking classes of bugs that must be solved directly in the overhaul:

- **Exterior capture (`Screenshot_2026-12-19_201106_d89ee499.png` — *New Vector Town*)**
- **Interior capture (`Screenshot_2026-12-19_201017_ed7e308f.png` — Indoor room)**

1. **Zero Interactions Work (NPCs, Doors, Signs, Heals, Items, Warps)**
   - `VectormonShell.tsx:185` calls `engineRef.current?.setInputSuspended(hd2dPreviewOpen)`, freezing the real game while HD-2D is open.
   - `Hd2dDioramaPreview.tsx:179–206` only listens for `Escape`, `KeyH`, and `WASD`/`Arrow` keys — there is **no** interact handler (`Space` / `Enter` / `KeyE` / `KeyZ`), and gamepad polling (`line 322`) only checks `bPressed` / `startPressed` to close.
   - `Hd2dDioramaPreview.tsx:249–266` strips `role`, `facing`, `dialog`, `warps`, `encounters`, `signs`, `heal_pad`, `pc`, and item balls when building `npcActors`, hardcoding every NPC to `moveX: 0, moveZ: 1`.
   - `Hd2dDioramaPreview.tsx:337–348` calls `resolveAabbMovement()` without ever testing `activeMapData.warps`, `encounters`, or proximity interact targets; only 5 preview maps are wired anyway (`PREVIEW_MAPS`).
   - **Hidden Warp Coordinate Bug (`vectormonMapAdapter.ts:319–329`):** `warp.x`/`warp.z` subtract the **current** map's `halfW`/`halfH`, while `targetX`/`targetZ` store raw grid coordinates (`w.toX * tileSize`, `w.toY * tileSize`) without subtracting the **target** map's `halfW`/`halfH` or centering (`+ 0.5`). Once warps are enabled, entering any door would spawn the player off-center or outside the room.

2. **Broken 3D Door & Building Placement Geometry (Exterior)**
   - `drawBuilding()` (`src/game/vectormonWorld.ts:70–81`) writes a `w × 2` `roof_*` rectangle plus a `w × 1` front row of `wall` tiles with a single `door` tile cut into that front row (`grid[y + 2][x + doorOffsetX] = 'door'`).
   - `vectormonMapAdapter.ts:100–118` assigns `roof_*` = `2.0–2.5`, `wall` = `1.5`, and **`door` = `0`** (no elevation).
   - Because `door` sits in the `Ground` layer at `y = 0` while adjacent `wall` tiles extrude to `1.5` and `roof_*` to `2.0–2.5`, every building produces:
     - **A flat brown horizontal door lying on the ground** like a doormat recessed inside a 1-tile-deep U-shaped canyon/shaft.
     - **Two protruding stepped brick "wing" ledges** sticking out past the roof line with **vertical glowing yellow windows stamped onto the horizontal flat top caps** (`TileChunkBuilder.ts:229` maps `topUv` to `VECTOR_TILE_GID.wall`).
     - **Window spam on every wall face** because `VECTOR_TILE_GID.wall` and `EXTRA_WALL_GIDS.buildingBrick` (`proceduralPixelAtlas.ts:187–201`) bake two glowing yellow windows into the single shared brick texture used by **all** vertical and horizontal faces of `wall` and `roof_*`.
   - Minor UI overlap visible in the exterior capture: a stray `Preview` label peeks behind the bottom-right building, and bottom-row flower props sit behind the `Hide Controls` dock.

3. **Broken Interior Walls, Foreground Occlusion & Missing Furniture Art**
   - **Exterior brick-and-window texture reused indoors:** All 4 interior perimeter walls — including the flat wall top caps — display repeating glowing yellow exterior windows.
   - **Foreground south wall hides the exit:** `home_downstairs` (`vectormonWorld.ts:195–197`) and other interiors place `wall` tiles (`elev 1.5`) along `y = height - 1` with `rug` exit mats cut into the middle. Extruding that south wall to full height clips the red exit rug in half and hides the doorway exit from the camera.
   - **Interior furniture renders as flat gray squares:** `proceduralPixelAtlas.ts:298–301` falls through to a generic `#94a3b8` square for `pc`, `table`, `bed`, `ball_stand`, `counter`, `stairs_up`, `stairs_down`, and `statue` — leaving bare gray tiles on the floor (and placing an NPC right on top of one).
   - **No distinct sprites or facing:** Both actors in the interior capture share the identical blue-capped placeholder sheet (`buildCharacterSpriteSheet()`).

---

## 2. Ready-to-Use Repo Tooling Inventory

Every building block below already exists in this repository and should be **reused, not rebuilt**:

- **Dual-Pass WebGL2 Core (`src/render3d/`)**
  - `DualPassRenderer.ts` — Shared WebGL2 context combining Three.js Pass 1 (`ACESFilmicToneMapping`, `RoomEnvironment` PMREM, pooled lantern `PointLight`s, linear-space TOD/biome/storm interpolation) + PixiJS v8 Pass 2 (`clear: false`, `roundPixels: true`, `scaleMode = 'nearest'`).
  - `Hd2dPostProcessing.ts` — Tiered `EffectComposer` (`cinematic` / `balanced` / `performance`) with selective HDR `UnrealBloomPass` (`threshold > 1.0`), merged halo-safe tilt-shift DoF, split-tone LUTs (`standard_hd2d`, `warm_nostalgia`, `crisp_daylight`, `high_contrast_night`, `classic_4shade`), and storm-reactive vignette.
  - `TileChunkBuilder.ts` — `16×16` chunk-merged `BufferGeometry`, separate top-cap/side-wall UVs, repeating animated water UVs, and `InstancedMesh` props with wind sway.
  - `InstancedBillboardLayer.ts` — Zero-GC cylindrical Y-axis billboards with per-instance `aUvRect`/`aTint`/`aHitFlash`, shadow-matched `customDepthMaterial`, `±6°` facing hysteresis, and grounded contact shadows.
  - `bayerOcclusion.ts` — Ready-made `patchMaterialWithBayerOcclusion()` 4×4 screen-door `discard` shader preserving `alphaTest` depth sorting (**currently unwired**).
  - `proceduralPixelAtlas.ts` — Zero-404 procedural `CanvasTexture` generator with 1 px extruded gutters.
- **HD 3D Flagship Boss Engine (`src/rendering/`)**
  - `Finale3DBossLayer.ts` & `finale3DBossManifest.ts` — **14** procedural PBR Three.js bosses (*Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, *Adam Smasher*, *Ryomen Sukuna*, *The Hollow Knight*, *Metal Sonic*, *Frieza*, *Dr. Eggman*, *Lord Hades*, *Muzan*) with relative-path `.glb` auto-upgrade (`docs/GLB-3D-MODEL-SPEC.md`) and pre-allocated Phase II enrage shockwave ring + pillar + camera shake VFX.
  - `environmentalWeather.ts` — Rain, ash, snow, and embers particle rules plus wet-floor reflection gating.
  - `renderEdition.ts` & `graphicsQuality.ts` — Shared `classic` / `hd2d` toggle, LUT/TOD persistence, and South Park matte guardrail (`resolveEffectiveRenderEdition`).
- **Pure Simulation & Gameplay Modules (`src/sim/`, `src/game/`)**
  - `cameraRig.ts` — `CameraChoreographyRig`, hitstop weights, arena clamping, transition easing.
  - `lightingMath.ts` — Linear-space TOD/biome/storm math, bloom attenuation, shadow-angle hysteresis (`>= 0.5°`), tier budgets.
  - `tacticalCombat.ts` — Charge pips (`MAX_CHARGE_PIPS = 5`), shield-break multipliers (`2.0×`), and timed-hit evaluation.
  - `overworldAi.ts` — Patrol movement, trainer sight-ray casting (`castTrainerSightRay`), defeat locking, and aggro/leash FSM.
  - `vectormonMapAdapter.ts` — Tilemap conversion, safe spawn lookup, and AABB collision.
  - `vectormonSprites*.ts` — **127 bespoke 1:1 pixel sprites** (`drawVectormonSpriteV2`, `drawCharacterSpriteV2`, `drawBattlePortraitCard`, `drawVectorBallTileV2`).
  - `vectormonWorldArt.ts` — Canonical micro-detail visual standard (cobblestones, lily pads, lava bubbles, chimney smoke, sakura petals, dusk fireflies, reflections).
  - `audioDynamic.ts`, `gamepadHaptics.ts`, `saveEnvelope.ts`, `audioThrottle.ts`, `spatialHash.ts`.
- **Offline Asset Pipeline (`tools/`)**
  - `tools/render_spritesheet_passes.py` — Optional Blender 4.x/5.x 3-pass albedo/normal/emissive sprite-sheet baking for future Tier 3/4 upgrades.

---

## 3. Target Architecture: Single Simulation Core, Dual Renderers

> **Core Design Rule:** Never fork gameplay logic into a second HD-2D engine. `VectormonEngine` stays the single source of truth for movement, maps, encounters, battles, AI, save data, Nuzlocke, Randomizer Seed, Battle Tower, and `SVTM1:` Team Export.

```text
VectormonEngine (Authoritative State & Rules — src/game/vectormonEngine.ts)
   ├── Classic Mode  → 320×288 Pixel Canvas 2D (vectormonWorldArt.ts + vectormonSprites.ts)
   └── HD-2D Mode    → Read-only Render Snapshot Stream
                         ├── Pass 1: DualPassRenderer (Three.js 3D Diorama)
                         │     ├── Chunked 3D Map (TileChunkBuilder + bayerOcclusion)
                         │     ├── Dynamic Bespoke Billboard Atlas (127 sprites + companion)
                         │     ├── 3D Weather & Ambient Particles (environmentalWeather)
                         │     ├── Selective HDR 3D Boss Rig (Finale3DBossLayer, 14 bosses)
                         │     └── Tiered EffectComposer (Hd2dPostProcessing)
                         └── Pass 2: PixiJS v8 Crisp Pixel HUD / Dialogs / Battle UI
```

Switching between **Classic** and **HD-2D** inside `VectormonShell.tsx` (or via the global Visuals & Audio `renderEdition` setting) swaps the active renderer seamlessly **without reloading the map, losing a battle turn, or touching the save file**.

---

## 4. Six-Phase Overhaul Roadmap

### Phase 1 — Live State Bridge & Full 42-Map Parity
**Goal:** Replace the isolated 5-map preview sandbox with a live playable HD-2D viewport over all 42 maps.

- **Deliverables:**
  1. Add a lightweight read-only snapshot getter (`getRenderSnapshot()`) on `VectormonEngine` exposing current `mapId`, player tile/interpolated position & facing, follower position/species, active NPCs, footprints, rustle particles, active dialog, menus, and full `BattleState`.
  2. Rename/promote `src/render3d/Hd2dDioramaPreview.tsx` into `src/render3d/VectormonHd2dViewport.tsx` (keeping the preview controls tucked inside a collapsible `H` camera/TOD/LUT/tier dock).
  3. Feed all **42 maps** in `VECTORMON_MAPS` through `vectormonMapToTileMapData()` + `buildTileMap3D()`, adding dedicated indoor diorama templates (warm oak floors + sunlit windows for *Bedroom*, *Lab*, *V-Center*, *Mart*, and themed *Gym* arenas).
  4. **Fix Warp Target Coordinates (`src/sim/vectormonMapAdapter.ts:319–329`):** Compute `targetX`/`targetZ` in the **target map's** centered world space (`(w.toX + 0.5 - targetMap.width * 0.5) * tileSize`) instead of raw grid units so entering/exiting doors lands precisely on the paired tile/rug mat.
  5. **Forward Full Gameplay Input & Interactions:** Route keyboard (`Space` / `Enter` / `KeyE` / `KeyZ` interact, `Escape` cancel/menu, `WASD`/Arrows), touch D-pad/A/B, and Gamepad (`A` interact, `B`/`Start` menu/cancel) directly to `VectormonEngine` so NPC talk, door warps, signs, heal pads, beds, PC Box, shops, item/starter balls, and wild encounters work identically in HD-2D. Remove the stray `Preview` badge overlap and ensure camera framing keeps bottom-row props/doors clear of the collapsible dock.
  6. Keep `DualPassRenderer` mounted across map transitions using a crisp fade/curtain wipe and deterministic `builtMap.dispose()` on exit.
- **Exit Criteria:** Walk from Bedroom → Home 1F → Town 1 → Route 1 → V-Center → Gym 1 entirely inside HD-2D, interact with Mom, Prof. Mon, starter balls, signs, heal pad, and doors, save/reload, and toggle Classic ↔ HD-2D mid-route with zero state drift.

---

### Phase 2 — Bespoke 127-Sprite Billboard Atlas & Follow-Along Companion
**Goal:** Replace the placeholder character sheet with every real Vectormon and trainer sprite in crisp 3D space.

- **Deliverables:**
  1. Create `src/render3d/vectormonSpriteAtlasCache.ts` that lazily renders `drawVectormonSpriteV2()` (both idle frames + shiny palette variant) and `drawCharacterSpriteV2()` onto an LRU-cached `NearestFilter` offscreen `CanvasTexture` sheet with 1 px extruded gutters.
  2. Bind real per-instance UV rects for Player, NPCs, Gym Leaders, Rival Kai, wild overworld encounters, and the **hopping follow-along lead companion** inside `InstancedBillboardLayer`.
  3. Preserve **exact South Park matte-paper rules** (`south_park` bosses/NPCs tag `aEmissiveScale = 0`, flat matte diffuse, zero bloom halo, and flat paper shadow decals).
  4. Keep dark outlines crisp at night/dusk by respecting `minSpriteAmbient` albedo-modulated lift already built into `InstancedBillboardLayer`.
- **Exit Criteria:** Every one of the 127 bespoke sprites + procedural fallbacks renders cleanly on billboards, shiny companions tint accurately (honoring the 3× Shiny Charm perk), and texture VRAM stays bounded by the LRU cache.

---

### Phase 3 — Hybrid HD 3D Flagship Boss Battles & Tactical Combat FX
**Goal:** Make HD-2D battles unforgettable by pairing dynamic diorama battle cameras with real Three.js 3D flagship boss models.

- **Deliverables:**
  1. Add a dedicated **battle camera rig state** via `CameraChoreographyRig` (`battle_idle`, attack lunge zoom-in, catch ball focus, Gym Boss dramatic low-angle sweep).
  2. When facing any of the **14 flagship bosses** registered in `FINALE_3D_BOSS_SPECS` (*Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, *Adam Smasher*, *Ryomen Sukuna*, *The Hollow Knight*, *Metal Sonic*, *Frieza*, *Dr. Eggman*, *Lord Hades*, *Muzan*), mount the matching **PBR Three.js 3D boss rig** right on the enemy battle pedestal (reusing `createProceduralFinale3DBoss` + silent `.glb` probe directly inside `DualPassRenderer` — single WebGL2 context, zero second-canvas overhead!).
  3. Wire optional HD-2D **Tactical Battle Mode** toggle backed by `src/sim/tacticalCombat.ts` (`MAX_CHARGE_PIPS = 5`, shield-break stagger state, `2.0×` broken damage, and timed-hit confirm ring on attacks).
  4. Render 3D **Vector Ball** arc throws with bounce/shake physics, elemental hit sparks (fire embers, frost shards, lightning arcs, water splashes), floating damage numbers in Pass 2, and **Collector Battle Portrait Cards** (`drawBattlePortraitCard`) on battle intro.
  5. Trigger Phase II 3D enrage shockwave ring + energy pillar + decaying camera shake when a Gym Leader / Battle Tower / Flagship boss drops below `50%` HP (gated behind `!reducedFlashing`).
- **Exit Criteria:** Battle a regular route wild Vectormon (crisp 2D pixel billboard) and a Gym / Flagship 3D boss (full PBR 3D rig with Phase II VFX and `.glb` probe) smoothly within the same WebGL2 context.

---

### Phase 4 — Architectural Building Geometry, World Art Parity, Bayer Occlusion & Atmosphere
**Goal:** Fix the broken door/roof/interior geometry seen in the 2026-12-19 playtest captures, bring every micro-detail from `vectormonWorldArt.ts` into the 3D diorama, and eliminate roof/tree player occlusion.

- **Deliverables:**
  1. **Replace Naive Tile-Extruded Buildings with Parametric 3D Building Prefabs (`src/render3d/TileChunkBuilder.ts`):**
     - Detect connected `(roof_* + wall + door)` footprints created by `drawBuilding()` (`vectormonWorld.ts:70–81`) and emit a single **flush, cohesive 3D building mesh** spanning the full `w × 3` footprint (instead of a tall `w × 2` roof box + shorter `w × 1` front brick ledge).
     - **Vertical recessed doors (`y = 0 → 1.15`):** Mount doors **upright on the south front wall** with a timber doorframe, threshold step/doormat at `y = 0.02`, subtle awning/overhang, and optional brass handle / warm doorway spill light at Dusk/Night — **never** flat on the ground inside a U-shaped shaft.
     - **Proper sloped/gabled roofs & signage:** Extrude pitched/hipped roof caps colored by building type (`roof_home`, `roof_house`, `roof_lab`, `roof_center`, `roof_gym`), riveted *V-Center* / *Gym* / *Lab* emblems, and **deliberately placed** front/side windows (no baked repeating window tiles on horizontal roofs or wing caps!).
     - **Separate wall atlas slots (`src/render3d/proceduralPixelAtlas.ts`):** Split `buildingBrickPlain` (no windows), `buildingWindow` (dedicated facade overlay), `wallTopTrim` (stone parapet cap, never windows), `interiorWall` (plaster/wainscoting, no exterior night windows), and `interiorWallCap` (dark matte ceiling trim).
  2. **Interior Room Geometry & Real 3D Furniture Props:**
     - **Cutaway south foreground wall:** On `interior`, `center`, and `gym` maps, drop the south perimeter wall (`row === height - 1`) to a low `0.18` baseboard cutaway (keeping collision intact) and render clear **exit doormat / glowing threshold arrows** at warp `rug` tiles so players immediately see where to leave.
     - **Replace flat gray fallback squares** (`proceduralPixelAtlas.ts:298–301`) with real composite 3D `InstancedMesh`/group furniture props grounded at `y = 0`: oak `table`, cozy `bed` with pillow/blanket, glowing `pc` terminal, `ball_stand` tray with Poké-style Vector Balls, reception `counter`, sculpted `statue`, stepped `stairs_up`/`stairs_down`, and animated pink `heal_pad` cross.
  3. **Wire `bayerOcclusion.ts`:** Patch building roofs, tall cliff overhangs, and tree canopies inside `TileChunkBuilder.ts` using `patchMaterialWithBayerOcclusion()`. Each frame, cast a simple camera-to-player ray/cylinder test and smoothly fade only obstructing geometry (`uBayerFade: 0 → 0.72`) with zero transparent sorting flicker.
  4. **Upgrade `proceduralPixelAtlas.ts` & `TileChunkBuilder.ts` Micro-Details:**
     - Rounded auto-tiled cobblestone path corners & beveled curb edges.
     - Animated **lava bubble pops** (Volcanic/Lava towns & gyms), **lily pads & sun glints** on calm water, **window flower boxes**, **riveted Gym/V-Center plaques**, **snow sparkles**, and **Town 8 swaying sakura petals**.
     - Rising **chimney smoke puffs** above residential roofs and soft warm light pools streaming from **real** placed windows at dusk/night.
     - Wet-floor specular sheen on cobblestone & harbor tiles during rain (`shouldEnableWetFloorReflections` from `environmentalWeather.ts`).
  5. **3D Weather & Ground Juice:** Connect `environmentalWeather.ts` to a pooled GPU `InstancedMesh` / `Points` particle system supporting **rain streaks**, **falling snow**, **volcanic ash**, **rising embers**, **dusk fireflies**, **tall-grass rustle bursts**, **drifting cloud shadows**, and fading **sand/snow boot footprints** synced directly from `VectormonEngine`.
- **Exit Criteria:** Walk past every house in *New Vector Town* and verify upright doors flush on the front facade, pitched roofs with zero horizontal window tiling, and clean south-wall cutaway + 3D furniture inside *Home*, *Lab*, *V-Center*, and *Gym 1*; walk behind a house or pine to see the 4×4 Bayer screen-door reveal; toggle `Storm` or `Night` at 60 FPS on `Balanced`.

---

### Phase 5 — Living Overworld AI, Dynamic Audio, Haptics & Full Pass 2 HUD
**Goal:** Make towns feel alive and move 100% of gameplay UI crisply inside the shared PixiJS v8 Pass 2 layer.

- **Deliverables:**
  1. **Overworld AI (`src/sim/overworldAi.ts`)**: Animate wandering town NPCs smoothly along patrol loops, render floating `!` exclamation popups on `castTrainerSightRay()` encounters, and rotate trainers cleanly toward the player before triggering battle swoops.
  2. **Dynamic Audio (`src/game/audioDynamic.ts`)**: Crossfade layered `calm` / `tension` / `combat` music stems during town → trainer-spot → battle → Gym Leader transitions, and play per-speaker procedural voice blips inside HD-2D dialog boxes (throttled via `audioThrottle.ts`).
  3. **Gamepad Haptics (`src/game/gamepadHaptics.ts`)**: Fire subtle dual-rumble feedback for grass encounters, Vector Ball shakes, critical hits, shield breaks, badge victories, and catch celebrations (respecting `reducedMotion` / `reducedFlashing`).
  4. **Complete Pass 2 Pixel UI (`src/hud2d/`)**: Move dialog boxes, move-select grids, party/bag/PC Box panels, battle HP/XP bars, trainer alerts, toast banners, and an optional compact corner minimap into crisp integer-snapped PixiJS v8 primitives (`pixelHudPrimitives.ts`) so there are zero blurry scaled DOM overlays over the 3D canvas.
- **Exit Criteria:** Playable start-to-finish on keyboard, touch, or gamepad with zero DOM-modal interruptions outside the collapsible `H` camera/display dock and shell header.

---

### Phase 6 — Performance Budgets, Accessibility, Tests & Optional Art Upgrades
**Goal:** Guarantee silky frame rates across desktop `.exe`, browser, itch.io, and software WebGL while honoring every repository invariant.

- **Tiered Performance Budgets:**
  | Tier | DPR Cap | Shadow Map | Post-FX | Weather Cap | Target |
  | --- | :---: | :---: | --- | :---: | --- |
  | `Cinematic` (`Ultra`) | `2.0` | `2048²` | Selective HDR Bloom + Tilt-Shift DoF + LUT + Vignette + Wet Sheen | `125%` | Dedicated GPU Desktop |
  | `Balanced` (`High`) | `1.5` | `1024²` | Selective HDR Bloom + Tilt-Shift DoF + LUT + Vignette | `100%` | Laptop / Integrated GPU |
  | `Performance` (`Classic`) | `1.0` | Off / Contact decals only | Grade LUT + Vignette only | `50%` | Weak GPU / Electron VM |
  | Software WebGL Fallback | `1.0` | Off | Bypass heavy passes; frame pacing guard (`64ms`) | `35%` | Headless / VDI |

- **Accessibility & Repo Invariants (`AGENTS.md` §4):**
  - **Reduced Flashing**: Disables Phase II white/strobe flashes, lowers bloom & storm lightning, softens rain/ember opacity, respects `calmShake`, and caps camera shake to `0`.
  - **South Park Matte Paper**: Any South Park boss/companion/stage forces strictly matte rendering (`glowAlpha = 0`, `emissive = 0`, zero specular/wet sheen).
  - **Zero-Spoiler Boss Vault**: `VECTORMON_DEX` and HD-2D battle silhouettes/cards never reveal undefeated Vault boss metadata prior to encounter/unlock.
  - **Zero-404 Assets**: All `.glb` models and optional Blender 3-pass atlases load via silent relative `./assets/...` `HEAD` probes and fall back gracefully to procedural rigs/sprites.
  - **Save Compatibility**: Zero breaking changes to `strikevector_vectormon_save_v1` or `SVTM1:` team export codes.
- **Automated Verification & Tests:**
  - Add `src/render3d/vectormonHd2dAdapter.test.ts` covering Bayer occlusion trigger math, sprite atlas LRU eviction, flagship 3D boss ID matching (`14/14` slots), indoor vs outdoor diorama biome mapping across all **42 maps**, **building-footprint extraction (flush vertical door anchor, zero horizontal window top caps)**, **target-map centered warp coordinates across all 42 maps**, **interior south-wall cutaway detection**, and Reduced Flashing / South Park matte guards.
  - Re-run `src/sim/fuzzSuite1MapCrawler.test.ts` through `fuzzSuite4SaveMatrix.test.ts`, `src/sim/lightingMath.test.ts`, `src/sim/cameraRig.test.ts`, `src/rendering/renderEdition.test.ts`, and `src/game/vectormonLogic.test.ts`.
  - Optional future art path: run `tools/render_spritesheet_passes.py` to export normal/emissive 3-pass sheets for starter & Gym Leader hero billboards so lantern light wraps convincingly around pixel bodies.

---

## 5. Planned File Matrix

| File | Action | Purpose |
| --- | --- | --- |
| `src/game/vectormonEngine.ts` | Extend | Add read-only `getRenderSnapshot()` getter + optional tactical battle state hook |
| `src/render3d/VectormonHd2dViewport.tsx` | New (replaces modal role of `Hd2dDioramaPreview.tsx`) | Live playable HD-2D shell binding `VectormonEngine` to `DualPassRenderer` |
| `src/render3d/vectormonSpriteAtlasCache.ts` | New | LRU-cached GPU sprite-sheet baker for all 127 bespoke sprites, shiny variants & companions |
| `src/render3d/Hd2dWeatherLayer.ts` | New | Pooled 3D particle system driven by `environmentalWeather.ts` (rain/snow/ash/embers/fireflies/footprints) |
| `src/render3d/DualPassRenderer.ts` | Extend | Single-context optional flagship 3D boss mount, battle camera state, expanded Pass 2 HUD primitives |
| `src/sim/vectormonMapAdapter.ts` | Extend | Fix `targetX`/`targetZ` warp centering using target map dimensions; expose extracted building footprints (`roof + wall + door`) |
| `src/render3d/TileChunkBuilder.ts` | Extend | Parametric 3D building prefabs with upright recessed doors & pitched roofs, interior south-wall cutaway, real 3D furniture props, `bayerOcclusion.ts`, chimney smoke, sakura, lava bubbles & plaques |
| `src/render3d/proceduralPixelAtlas.ts` | Extend | Split plain brick, windows, stone wall cap, and interior wall/trim tiles; remove gray furniture fallbacks; add rounded cobblestone corners, lily pads, flower boxes, snow sparkles & harbor wet roughness |
| `src/components/VectormonShell.tsx` | Extend | Seamless inline **Classic ↔ HD-2D** live toggle (no state loss, preserves `sv-menu-themed` shell, clears overlapping `Preview` badge) |
| `src/render3d/vectormonHd2dAdapter.test.ts` | New | Unit tests for 42-map adapter parity, building/door footprint geometry, target-map warp centering, Bayer math, LRU cache, 3D boss slots & safety invariants |
| `docs/vectormon-upgrade.md` | Updated | This roadmap document + 2026-12-19 live playtest findings |

---

## 6. Recommended Execution Order

1. **Milestone A (Core Playability):** Phase 1 (Live State Bridge + 42 maps + inline toggle) + Phase 4.1 (`bayerOcclusion.ts` wire-up — huge instant visual win, tiny diff).
2. **Milestone B (Visual Identity):** Phase 2 (127 bespoke sprites + shiny follower companion) + Phase 4.2/4.3 (world micro-details + 3D weather/footprints).
3. **Milestone C (Showstopper Battles):** Phase 3 (14 PBR 3D flagship bosses inside single WebGL2 context + camera swoops + optional `tacticalCombat.ts` break/charge loop).
4. **Milestone D (Polish & Release):** Phase 5 (overworld AI, dynamic stems/voice blips, haptics, full Pass 2 HUD) + Phase 6 (tier profiling, fuzz tests, docs sync).
