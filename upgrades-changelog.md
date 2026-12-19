# STRIKEVECTOR — Visual & Lighting Upgrades Changelog

> Separate from the main `CHANGELOG.md` to track all phased visual fidelity, rendering pipeline, shader, model, and map upgrades cleanly. See `current-upgrade.md` for the full plan.

---

## [Phase 1 / PR 1] — 2026-12-18 (Complete)
### Added
- `current-upgrade.md`: Full phased visual fidelity, model, map, and lighting upgrade plan (including technical audit notes on starter shader/pipeline/exporter files).
- `upgrades-changelog.md`: Dedicated upgrade changelog separate from `CHANGELOG.md`.
- `src/rendering/RenderLayers.ts`: Three-channel scene-graph manager (`albedoContainer`, `normalContainer` with neutral `0x8080ff` flat-normal backdrop, `emissiveOccluderContainer` with solid-occluder/emissive sub-layers & debug checkerboard backdrop, `postEffectsContainer` mounted above the future GI darkening boundary), camera-transform syncing, `.destroy()`, and **`F1`/`F2`/`F3`** debug view toggles with debug-only overlay badge.
- `src/rendering/MeshRopeTrails.ts`: Zero-allocation pooled GPU `MeshRope` ribbon system (procedural tapered gradient texture) driving melee slash arcs and projectile ribbons across both additive post-FX and emissive GI layers.
- `src/rendering/vector25d.ts`: Modular Tier 1/2 helpers for 2.5D layered capsules (shadow core + key-lit inner core + rim-light stroke), shaded head spheres with specular rim arcs, pseudo tangent-space capsule/dome normal drawing, solid black occluder drawing, and fallback proxies for South Park paper cutouts & Themed Universe rigs.

### Changed
- `src/game/rig.ts`: Added optional `RigChannelSink` parameter to `updateRigAndDraw(...)`; upgraded core stick fighters to layered 2.5D capsules and shaded heads; wired `MeshRope` motion ribbons; emitted normal, solid occluder, and emissive proxies (player visor/scarf/aura, brute horns/core, striker visor, dark-souls ember eyes); preserved strict South Park matte construction-paper isolation (flat normal, solid occluder, zero emissive).
- `src/game/engine.ts`: Mounted `RenderLayers` and `MeshRopeTrailPool`; moved `worldTextContainer`, `glowBlurContainer`, `trailGraphics`, and `fxGraphics` into `postEffectsContainer` above the albedo/GI boundary; mirrored static arena floor/platforms into normal + occluder buffers; mirrored dynamic hazards, projectiles, chain lightning bolts, and `MeshRope` ribbons into `emissiveDynamicGraphics` (gated off in South Park and scaled under Reduced Flashing); wired `F1`/`F2`/`F3` debug buffer hotkeys (working on both Title Menu preview and active gameplay); updated `renderOnlineFrame()` buffer clears and teardown inside `destroy()`.

### Fixed (Post-Screenshot Verification)
- `src/rendering/RenderLayers.ts` & `src/game/engine.ts`: Moved the `F1`/`F2`/`F3` debug buffer badge from top-left `(16, 16)` (partially clipped behind the top-left React HUD card) to bottom-center (`layoutDebugBadge(vw, vh)`).
- `src/game/rig.ts`: Mirrored core weapons (`sword`, `staff`, `twin_daggers`, `greatsword`, `chain_whip`) and muzzle flashes into `normalG`, `occluderG`, and `emissiveG` so blades and gun flashes appear cleanly in `F2` and `F3`.

## [Phase 2] — 2026-12-18 (Complete)
### Added
- `src/rendering/StageRenderer.ts`: Multi-plane parallax depth renderer (`farPlane`, `midPlane`, `nearPlane`), biome architecture resolver (`dojo`, `foundry`, `spire`, `citadel`, `sanctum`, `souls`, `cyberpunk`, `matrix`, `dragon_ball`, `south_park`, `arena`), deterministic stage lighting anchor generator (`lantern`, `brazier`, `neon_sign`, `coil`, `ember_vent`, `sky_flare`), upgraded architectural 2.5D floor/platform slab builder (masonry seams, beveled fascia, rivets, under-lip glow trim, support brackets, matching normal/occluder/emissive maps), fluted framing pillars with capitals and plinth bases, and `renderDynamicAnchors(...)` for flickering biome light sources synced with `nearPlane` parallax offsets.

### Changed
- `src/game/types.ts`: Added `StageArchitectureKind`, `StageLightAnchorKind`, `StageLightAnchor`, and optional `architecture` / `lightAnchors` metadata fields on `StageConfig`.
- `src/game/engine.ts`: Mounted `StageRenderer` parallax planes (`farPlane`, `midPlane`, `bgGraphics`, `nearPlane`) inside `backdropContainer`; updated `updateCamera(...)` to drive gentle depth-stratified parallax on both normal and cutscene cameras; removed redundant opaque sky fills and flat pillars from `drawStaticArena()` and delegated slab/pillar/fixture/three-channel map rebuilds to `stageRenderer.rebuildStage(...)`; wired `stageRenderer.renderDynamicAnchors(...)` into both `renderFrame(...)` and `renderOnlineFrame(...)` (strictly disabled in South Park Mode and attenuated by Reduced Flashing); added `stageRenderer.destroy()` teardown.

## [Phase 3 / PR 2] — 2026-12-18 (Complete)
### Added
- `src/rendering/shaders/fullscreenQuad.vert`: Direct NDC fullscreen-quad vertex shader eliminating PixiJS v8 `FilterSystem` pool overhead, padding, and Y-flip mismatches across offscreen passes.
- `src/rendering/shaders/sdfDebug.frag`: Dedicated **`F4`** Euclidean SDF visualizer with tonal distance gradient, anti-aliased iso-distance contour rings, and crisp zero-contour outlines around occluders and emitters.

### Changed
- `src/rendering/shaders/jfaSeed.frag`: Seeds both opaque solid occluders (`alpha > 0.5`) and translucent glowing emitters (`max(r,g,b) > 0.05 && alpha > 0.12`), with automatic 16-bit RG/BA packed fallback when float render targets are unavailable.
- `src/rendering/shaders/jfaStep.frag`: Switched to flat GLSL 300 es uniforms with aspect-corrected isotropic Euclidean squared distance (`uAspect`) and 16-bit packed fallback decoding.
- `src/rendering/shaders/sdfGenerate.frag`: Outputs height-normalized Euclidean distance in `.r` and nearest-seed UV in `.gb` (ready for Phase 4 GI raymarching and surface shading), with 16-bit packed fallback decoding.
- `src/rendering/LightingPipeline.ts`: Upgraded to direct `Mesh` + `Shader` NDC quad passes at `resolutionScale: 0.5`, native `rgba16float` targets with WebGL2 float capability detection and `rgba8unorm` 16-bit packed fallback, `1+JFA` extra step-1 polish pass, camera-transform-locked offscreen capture (`captureMatrix`), neutral `(0.5, 0.5, 1.0)` `normalRT` clear, automatic viewport resize detection with explicit shader texture rebinding, on-demand `F4` debug pass (`renderSdfDebug`), and full `.destroy()` GPU cleanup.
- `src/rendering/RenderLayers.ts`: Added `'sdf'` debug view mode, optional `sdfDebugSprite` visibility handling in `applyToScene(...)`, and `[F4] EUCLIDEAN SDF (HALF-RES JFA)` badge label.
- `src/game/engine.ts`: Initialized `LightingPipeline` safely inside `init()`, mounted `sdfDebugSprite` beneath `debugBadge`, wired **`F4`** hotkey toggling and live SDF updates in both `renderFrame(...)` and `renderOnlineFrame(...)` when `F4` is active (zero extra cost during normal composite gameplay until Phase 4 enables GI), and added `.destroy()` teardown.

## [Phase 4 / PR 3] — 2026-12-18 (Complete)
### Added
- `pixi-filters` (`^6.1.5`) for PixiJS v8 `AdvancedBloomFilter`.
- `src/rendering/graphicsQuality.ts`: `localStorage`-persisted Graphics Quality presets (`Classic`, `High / GI`, `Ultra`) controlling Radiance Cascades count (`0` / `4` / `5`), ambient/GI balance, emissive gain, tangent-space normal relief, and bloom tuning.
- `src/rendering/shaders/irradianceResolve.frag`: Cascade-0 angular resolve shader converting packed directional radiance probes into smooth full-screen irradiance with a `2x2` spatial filter.
- `src/rendering/shaders/giDebug.frag`: Dedicated **`F5`** tone-mapped GI irradiance visualizer shader.

### Changed
- `src/rendering/shaders/radianceCascade.frag`: Implemented spatial-first packed probe layout (`4 / 16 / 64 / 256 / 1024` rays across geometric 4× intervals), isotropic SDF raymarching, and **Yaazarai bilinear-fix** upper cascade merging with 4-tap midpoint SDF visibility weighting to prevent light leaking around thin platforms.
- `src/rendering/shaders/lightComposite.frag`: Added PixiJS v8 premultiplied-alpha handling, viewport-normalized `vScreenUV` lookup (locked across camera zoom, pan, and shake), tangent-space normal relief, readable combat ambient floor, and gentle filmic shoulder on colored GI bounce light.
- `src/rendering/LightingPipeline.ts`: Added `cascadeRT_A/B`, `irradianceRT`, `giDebugRT` / `giDebugSprite`, `compositeFilter`, `bloomFilter`, full resize texture rebinding, and `.destroy()` cleanup.
- `src/rendering/RenderLayers.ts`: Added `'gi'` debug view mode, optional `giDebugSprite` visibility handling, and `[F5] RADIANCE CASCADES GI IRRADIANCE` badge label.
- `src/game/engine.ts`: Isolated additive post-FX (`glowBlurContainer`, `trailGraphics`, `trailPool.container`, `fxGraphics`) into `bloomFxContainer` so damage numbers (`worldTextContainer`) stay razor-sharp outside bloom; wired `applyLightingPass(...)` across local and online frames, **`F5`** hotkey toggling, and Graphics Quality runtime switching; strictly disabled GI and bloom in South Park Mode and attenuated both under Reduced Flashing.
- `src/App.tsx`: Added compact **`GFX: Classic / High · GI / Ultra`** cycler button beside `Flash` / `MMTM` controls persisted via `localStorage`.

## [Phase 5 / PR 4] — 2026-12-18 (Complete)
### Added
- `src/rendering/entityAtlasRegistry.ts`: Flagship Tier 3/4 pilot registry (`player_hero`, `ironmouse`, `vaelor`, `trogdor`, `adam_smasher`, `sukuna`, `cyberdemon`, `arena_brazier_kit`, `arena_pillar_kit`) with non-blocking `HEAD`-probed cached loading and zero-error fallback to Tier 1/2 procedural 2.5D vector rigs.
- `tools/README.md`: Headless CLI export guide covering single-timeline, multi-Action, normal-space alignment, and HDR `emissiveScale` workflows.

### Changed
- `tools/render_spritesheet_passes.py`: Hardened for Blender 4.x/5.x with CLI flags (`--entity`, `--out`, `--frame-size`, `--frame-step`, `--directions`, `--pitch`, `--ortho-scale`, `--actions`, `--armature`, `--keep-temp`), 16-bit EXR float intermediate normal & emissive passes, camera-space Y-down normal conversion aligned to `vector25d.ts`, multi-Action export loop, sheet-wide HDR `meta.emissiveScale` measurement/normalization, fast `numpy` atlas packing (with pure-Python fallback), and temp frame cleanup.
- `src/rendering/SyncedAnimatedSprite.ts`: Added relative `./assets/entities/<id>/` path normalization for `base=./` static builds (`package:itch` / `package:exe`), separate solid black `occluderSprite` + additive `emissiveSprite` synced with frame-count guards, `meta.emissiveScale` parsing, `setEmissiveEnabled(...)` (South Park zero-glow safety) and `setEmissiveAlpha(...)` (Reduced Flashing attenuation), visibility/flip transform sync, and optional `vectorBevel.frag` fallback when `normal.json` is omitted.
- `current-upgrade.md`: Expanded **Phase 6** with Track **6B — Full UI Visual Fidelity Overhaul** covering unified design tokens, main menu staging, hidden/drawer menus, custom dropdowns/controls, modals/cards/HUD bars, and South Park / Reduced Flashing UI fidelity.

## [Phase 6 / PR 5] — 2026-12-18 (Complete)
### Added
- `src/rendering/CombatJuice.ts`: Zero-alloc `pixi-filters` v6.x post-FX controller managing brief expanding `ShockwaveFilter` impacts and `RGBSplitFilter` chromatic hit splits on heavy blasts, boss slams, and transformations (strictly suppressed in South Park Mode and Reduced Flashing).
- `src/game/stageLoader.ts`: Validated JSON stage loader (`parseJsonStageSpec`, `loadJsonStage`) converting external stage specs into `StageConfig` with hex palette, geometry, hazard, architecture, and light-anchor validation plus safe fallback to built-in biome stages.

### Changed
- `src/game/engine.ts`: Wired `CombatJuice` lifecycle (`tick`, `applyLightingPass`, `destroy`), zero-alloc viewport coordinate mapping (`worldToScreen`), impact triggers inside `emitRing(...)` (`maxRadius >= 80` shockwave, `maxRadius >= 140` RGB split), and dual-write rendering of combat `'ring'` and `'spark'` particles into `emissiveDynamicGraphics` across both `renderFrame(...)` and `renderOnlineFrame(...)` so sparks cast real dynamic GI bounce light.
- `src/index.css`: Added Phase 6B beveled glass arcade UI design system (`.sv-surface-glass`, `.sv-surface-card`, `.sv-surface-inset`, `.sv-bar-track`, `.sv-bar-fill`, `.sv-btn-bevel`, `.sv-panel-enter`), cohesive modal surface polish across all dialogs, custom SVG-chevron beveled `<select>` dropdowns, styled range sliders, thin dark scrollbars, **South Park Mode** matte construction-paper styling (`.sv-paper-mode` — zero blur, zero neon/glow, crisp ink borders, offset paper drop shadows), and **Reduced Flashing / OS Reduced Motion** attenuation (`.sv-reduced-motion` + `@media (prefers-reduced-motion: reduce)`).
- `src/App.tsx`: Wired root `.sv-ui-shell`, conditional `.sv-paper-mode`, and `.sv-reduced-motion` classes; upgraded `PlayerVitalCard`, center scoreboard & stat wells, Boss HP bar, right telemetry card, Main Menu shell & top utility buttons, Draft Pick cards, Stage Clear / Round Over banners, Pause modal, Game Over modal, and Shutdown Confirm / Complete modals with beveled glass surfaces, bar tracks/fills, crisp hover/press physics, and entrance transitions while preserving `.sv-menu-themed` custom themes and `[data-gamepad-focus="true"]` rings.
- `current-upgrade.md`: Marked **Phase 6** `[COMPLETE]`.

## [Post-Phase 6 — Themed Graffiti & Docs Sync] — 2026-12-18 (Complete)
### Added
- `src/rendering/graffitiArt.ts`: Dedicated mode- and fandom-themed zero-text back-wall graffiti generator covering all **19 Themed Universes**, **Roguelike** rune emblems, **PvP** clash marks, and subtle dusty ember-chalk carvings in **Dark Souls** while preserving **random abstract street art** for Story & Survival modes.

### Changed
- `src/game/engine.ts`: Delegated `drawGraffitiBackdrop(...)` to `drawModeGraffitiBackdrop(...)` and enabled subtle carved sigils for `dark_souls` while keeping `south_park` and `reducedFlashing` strictly clean.
- Synchronized all project markdown docs (`README.md`, `MAINTAINER.md`, `DOCUMENTATION.md`, `AGENTS.md`, `GEMINI-HYDROGEN.md`, `CHANGELOG.md`, `docs/visual-lighting-spec/00-OVERVIEW-AND-ROADMAP.md`, and `docs/visual-lighting-spec/AGENTS.md`) with the completed 6-phase visual upgrade and themed graffiti system.





