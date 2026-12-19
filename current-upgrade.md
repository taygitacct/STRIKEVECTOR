# STRIKEVECTOR — Visual Fidelity & Lighting Upgrade Plan

> Dedicated upgrade roadmap tracked separately from `CHANGELOG.md`. Progress for each phase is logged in `upgrades-changelog.md`.
> Companion specs: `docs/visual-lighting-spec/`, `GEMINI-HYDROGEN.md`, `AGENTS.md`.

---

## Architecture Principles
- **Three-Channel Visual Contract:** Every visual entity renders across synchronized `albedo`, `normal`, and `emissiveOccluder` layers decoupled from gameplay physics and hitboxes.
- **Hybrid Asset Strategy:** All 323 bosses, minions, and stages receive immediate **Tier 1/2 procedural 2.5D upgrades + procedural normal relief** so static bundles (`package:itch`, `package:exe` with `base=./`) stay lean. **Tier 3/4 baked Blender atlases** target flagship heroes, portrait-featured bosses, and reusable arena props.
- **Strict Mode & Accessibility Guardrails:**
  - **South Park Mode (`south_park`):** Strictly matte construction paper, white snowflakes, zero neon glow/GI/DBZ/lasers.
  - **Reduced Flashing:** Automatically attenuates emissive/bloom intensity and suppresses heavy screen-flash shaders.
  - **PixiJS v8 Safety:** Always call `.beginPath()` before standalone `.arc(...)` draws.
  - **Simulation Isolation:** Keep all per-frame render state inside imperative engines (`src/game/`, `src/rendering/`), never in React state.

---

## Known Audit Fixes Required Across Starter Files
| File | Issue | Target Phase |
| --- | --- | --- |
| `src/rendering/LightingPipeline.ts` | Uses 8-bit `rgba8unorm` RTs (clamps JFA `-1` sentinel to `0`, quantizes SDF, clips HDR emissive `> 1.0`). | Phase 3 |
| `src/rendering/LightingPipeline.ts` | `resize()` recreates RTs without rebinding filter texture sources; missing `.destroy()`; `normalRT` lacks neutral `(0.5, 0.5, 1.0)` clear; `emissiveOccluderContainer` ignores `worldContainer` camera transform. | Phase 3 |
| `src/rendering/shaders/radianceCascade.frag` & `lightComposite.frag` | Missing `Yaazarai` 4-probe bilinear-fix upper merge and Cascade-0 angular resolve pass into full-screen irradiance. | Phase 4 |
| `src/rendering/SyncedAnimatedSprite.ts` | Needs relative `./assets/entities/<id>/` paths for `base=./`, full transform/visibility/flip sync, and safe animation frame-count guards. | Phase 5 |
| `tools/render_spritesheet_passes.py` | World-space vs camera-space normal conversion, HDR `emissiveScale` export (or EXR), multi-Action export, `DIRECTIONS=1|2|8`, and `numpy` sheet packing. | Phase 5 |
| Uninstalled optional packages | Only add `pixi-filters` (v6.x for PixiJS v8) and optional dev-only `lil-gui`. Keep existing `src/game/audio.ts` (skip `zzfx`). | Phase 4 / 6 |

---

## Phased Roadmap

### Phase 1 — Three-Channel Layers & Tier 1/2 Procedural Models (PR 1) `[COMPLETE]`
- Create `src/rendering/RenderLayers.ts` managing `albedoContainer`, `normalContainer`, and `emissiveOccluderContainer` (with neutral flat-normal background `0x8080ff`, camera-transform mirroring, separate occluder + HDR emissive sub-layers, and clean `.destroy()`).
- Create `src/rendering/MeshRopeTrails.ts` for smooth GPU-batched PixiJS v8 `MeshRope` ribbons on melee slash arcs, dash ribbons, and glowing projectile trails.
- Upgrade `src/game/rig.ts` to Tier 1/2 **stylized 2.5D layered vector models**:
  - Replace single-stroke limbs/torso/head/weapons with tapered filled silhouettes, inner shadow shading, and crisp rim-light strokes (`1.5–2px`).
  - Keep **South Park Mode** strictly flat matte construction paper with zero neon/emissive glow.
  - Populate `emissiveOccluder` proxies (solid dark silhouettes for occlusion + bright glowing accents for eyes, blades, aura cores) and `normal` proxies (capsule/relief geometry with `vectorBevel` filter support).
- Register player, enemies, projectiles, hazards, and arena floor/platforms into all three containers in `src/game/engine.ts` while keeping `worldTextContainer` (damage numbers) and additive post-FX cleanly layered above the albedo/GI boundary.
- Add debug buffer hotkeys: **`F1`** (Albedo), **`F2`** (Normal Buffer), **`F3`** (Emissive / Occluder Buffer) — pressing the active key again (or `F1` when viewing a debug buffer, or toggling off) restores normal composite play.

### Phase 2 — Upgraded Maps, Architecture & Parallax Depth `[COMPLETE]`
- Multi-plane parallax backdrops (sky/horizon gradient, distant silhouettes, midground arches/pillars, foreground framing) reacting gently to camera pan/shake.
- Three-channel architectural platform slabs & pillars (top specular lip, beveled side fascia, underside shadow, struts/chains, hanging banners) registered as real occluders & normal relief.
- Biome-specific lighting anchors in `StageConfig` (`src/game/stages.ts`): foundry vents, storm coils, bonfires/braziers, neon signage, sky flares.
- Mode-authentic South Park layered cut-paper hills/snowbanks with matte drop shadows.

### Phase 3 — Half-Res JFA, SDF & Hardened `LightingPipeline` (PR 2) `[COMPLETE]`
- Upgrade `src/rendering/LightingPipeline.ts` to `rgba16float` / `rg16float` (with capability fallback), fix `resize()` texture rebinding, add `.destroy()`, sync camera transforms, and clear `normalRT` to neutral flat normal.
- Wire `jfaSeed.frag`, `jfaStep.frag`, and `sdfGenerate.frag` at `resolutionScale: 0.5`.
- Exit gate: **`F4`** renders a smooth, flicker-free real-time Euclidean SDF reacting to fighters, projectiles, platforms, and pillars.

### Phase 4 — 2D Radiance Cascades GI, Bilinear Fix & Bloom (PR 3) `[COMPLETE]`
- Port `Yaazarai/GMShaders-Radiance-Cascades` bilinear-fix upper merge and add a Cascade-0 angular resolve pass into full-screen irradiance.
- Composite via `lightComposite.frag` (with `worldTextContainer` & additive VFX outside GI darkening).
- Add `pixi-filters` v6.x `AdvancedBloomFilter`, dev-only `lil-gui` tuning controls, and a `localStorage` Graphics Quality preset (`Classic`, `High / GI`, `Ultra`).

### Phase 5 — Selective Tier 3/4 Multi-Atlas & Blender Pipeline (PR 4) `[COMPLETE]`
- Harden `tools/render_spritesheet_passes.py` (camera-space normals with Y-flip aligned to `vector25d.ts`, multi-Action loop, HDR `emissiveScale` metadata, fast `numpy` packing, `DIRECTIONS=1|2|8`, CLI flags, temp cleanup).
- Harden `src/rendering/SyncedAnimatedSprite.ts` (relative `./assets/entities/<id>/` paths for `base=./`, full transform/visibility/flip sync, frame-count guards, `emissiveScale` support, `south_park` / `reducedFlashing` emission controls, optional `vectorBevel.frag` fallback).
- Add `src/rendering/entityAtlasRegistry.ts` defining flagship pilot targets (core player hero + *Ironmouse*, *Vaelor*, *Trogdor*, *Adam Smasher*, *Sukuna*, *Cyberdemon* + reusable arena prop kits) with non-blocking fallback to Tier 1/2 procedural 2.5D rigs.

### Phase 6 — Combat Juice, Data-Driven Maps & Full UI Visual Fidelity Overhaul (PR 5) `[COMPLETE]`

#### 6A. Combat Juice & Dynamic VFX Lighting
- Integrate `ShockwaveFilter`, `MotionBlurFilter`, and `RGBSplitFilter` (`pixi-filters` v6.x) on heavy hits, transformations, and boss phase breaks — strictly gated by `reducedFlashing` and disabled in `south_park`.
- Dual-write hit sparks, muzzle flashes, and glowing debris into both `albedoContainer` and `emissiveOccluderContainer` so combat sparks cast real dynamic GI bounce light.
- Optional JSON / `LDtk` arena loader into `StageConfig` with automatic validation and fallback to built-in biome stages.

#### 6B. Full UI Visual Fidelity Overhaul (Match In-Game Polish)
- **Unified Glass / Bevel Design Tokens (`src/index.css`):** Establish cohesive dark-arcade layered surfaces, fine beveled hairline borders (`1px` top highlight / dark recessed bottom edge), crisp typography hierarchy (`Barlow Condensed` / `JetBrains Mono`), subtle inner shadows, and biome/mode-aware accent glows — replacing flat rectangular borders across the interface.
- **Main Menu & Hero Staging:** Frame the live animated 2.5D/GI arena preview cleanly behind a refined title lockup, sleek layered mode selector cards with crisp hover elevation & active edge illumination, balanced spacing/breathing room, and polished primary/secondary action buttons (`Play`, `Boss Vault`, `Online`, `Settings`).
- **Hidden / Drawer / Secondary Menus:** Overhaul pause overlays, control drawers, audio/music browser drawer, MMTM customization panel, secret/easter-egg menus, and compact icon toolbars with cohesive surface elevation, clean section dividers, smooth open/close transitions (`motion`), and crisp keyboard/gamepad focus rings.
- **Dropdowns, Selects & Form Controls:** Replace raw browser-default `<select>` / unstyled popovers with custom-styled, keyboard-accessible beveled dropdown menus, tactile toggles, segmented preset pickers (e.g., `Difficulty`, `GFX: Classic / High · GI / Ultra`, `Flash`, `Controls`), and styled sliders with live value chips.
- **Modals, Cards & In-Game HUD:** Polish Perk Draft cards (rarity-coded rim lighting, crisp icon wells, readable stat deltas), Boss Intro / Victory / Game Over modals, Leaderboards, Profile/Stats panels, and P1/P2/Boss HUD bars (layered glass frames, animated damage-drain ghost bars, subtle Surge energy shimmer, crisp weapon tags, and unobstructed sightlines).
- **Mode & Accessibility Fidelity:**
  - **South Park Mode:** Switch UI panels inside South Park mode cleanly to matte construction-paper card styling (flat ink outlines, paper drop shadows, zero neon glows).
  - **Reduced Flashing:** Automatically suppress shimmer/pulse animations, intense hover glows, and animated blur flashes across all UI elements.
  - **Viewport & Input Polish:** Verify crisp scaling at 720p, 1080p, ultrawide, and narrow/split layouts with zero clipped badges, zero overlapping menus, and visible focus states for keyboard + gamepad navigation.

---

## Future Possibilities (Post-Roadmap)
- Interactive rim-lit **Boss Gallery Museum** & Boss Avatar preview lighting.
- Destructible stage props, persistent floor scorch-mark decal buffer, wet-floor specular reflections, and lit weather particles.
- Skeletal 2D modular rigs (**Spine / DragonBones**) with swappable normal-mapped limbs/weapons for broader roster coverage at small file sizes.
- Built-in live arena previewer / moddable JSON stage format.
- Canvas 2D visual upgrades (lightmaps, rim highlights, palette/lantern atmosphere) for **Vampire Survivors**, **Mega & Sonic**, and **Vectormon** — or selective PixiJS migration for VS if horde density demands WebGL batching.
- Real-time 3D `.glb` set-piece bosses (`pixijs/3d`) for colossal encounters (*Master Hand*, *Chaos Zero*, *Soul of Cinder*).
