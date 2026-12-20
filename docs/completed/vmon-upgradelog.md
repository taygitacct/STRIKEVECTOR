# Vectormon HD-2D Overhaul — Active Work Log

> Companion execution log to `/docs/vectormon-upgrade.md`.
> Core rule: **Single authoritative simulation (`VectormonEngine`)** driving both Classic 2D and HD-2D (Three.js + PixiJS v8) renderers with zero breaking changes to `strikevector_vectormon_save_v1` or `SVTM1:`.

---

## Status Summary

| Milestone | Scope | Status |
| --- | --- | --- |
| **Milestone A** | Phase 1 (Live State Bridge, 42 maps, warp centering fix, full input forwarding, inline Classic ↔ HD-2D toggle) + Phase 4.1–4.3 (Parametric 3D building prefabs, upright recessed doors, split wall/window/trim/interior atlas slots, interior south-wall cutaway, 3D furniture props, `bayerOcclusion.ts` wire-up) | Done |
| **Milestone B** | Phase 2 (`vectormonSpriteAtlasCache.ts` 127 bespoke sprites + shiny variants + follower companion + South Park matte guard) + Phase 4.4–4.5 (micro-details, `Hd2dWeatherLayer.ts`, footprints/rustle/wet sheen) | Done |
| **Milestone C** | Phase 3 (Battle camera choreography, 14 procedural PBR Three.js flagship bosses + `.glb` probe in single WebGL2 context, tactical combat HUD, 3D Vector Ball throw arc, Phase II enrage VFX gated by `!reducedFlashing`, collector portrait cards) | Done |
| **Milestone D** | Phase 5 (`gamepadHaptics.ts` dual-rumble, trainer `!` alert callout, corner minimap, crisp solid-rgba overlays across all screens) + Phase 6 (tier budgets, accessibility invariants, `vectormonHd2dAdapter.test.ts`, full 47-test sweep, build/lint & docs sync) | Done |

---

## Chronological Log

### Entry 1 — Plan Audit & Code Inspection (2026-12-19)
- Reviewed `/docs/vectormon-upgrade.md` (6 phases, 4 milestones, live playtest bug findings from exterior/interior captures).
- Audited `VectormonEngine`, `VectormonShell.tsx`, `vectormonWorld.ts`, `vectormonTypes.ts`, `vectormonMapAdapter.ts`, `proceduralPixelAtlas.ts`, `TileChunkBuilder.ts`, `InstancedBillboardLayer.ts`, `bayerOcclusion.ts`, `DualPassRenderer.ts`, `Hd2dDioramaPreview.tsx`, and `vectormonMapAdapter.test.ts`.
- Confirmed concrete root causes:
  1. **Warp target coordinate bug (`src/sim/vectormonMapAdapter.ts`)**: `targetX`/`targetZ` stored raw `w.toX * tileSize` / `w.toY * tileSize` instead of centering in target map world space (`(w.toX + 0.5 - targetWidth * 0.5) * tileSize`).
  2. **Unused Bayer occlusion (`src/render3d/bayerOcclusion.ts`)**: shader patch helper ready to wire into roofs, canopies, and overhangs.
  3. **Broken building/door/interior geometry (`TileChunkBuilder.ts` + `proceduralPixelAtlas.ts`)**: `door` sat at elevation `0` between `wall` (`1.5`) and `roof_*` (`2.0–2.5`); shared brick texture stamped glowing yellow windows onto all wall faces, horizontal caps, and indoor walls; interior south wall extruded to `1.5` hiding exit rugs; furniture rendered as flat `#94a3b8` gray squares.
  4. **Disconnected preview (`Hd2dDioramaPreview.tsx`)**: hardcoded 5-map sandbox suspending `VectormonEngine` with no interact input, no NPC metadata, placeholder character sheet, and no battle/weather/HUD loop.

### Entry 2 — Milestone A Complete (2026-12-19)
- Fixed `vectormonMapAdapter.ts` warp centering using optional `targetMapDims` lookup and exported `extractBuildingFootprints`, `isRoofTile`, `isInteriorMapKind`, and `isInteriorSouthCutawayTile`.
- Extended `VectormonEngine` with read-only `getRenderSnapshot()`, `getCurrentMapDef()`, and `KeyE` confirm shortcut.
- Split `proceduralPixelAtlas.ts` slots (`buildingBrickPlain`, `buildingWindow`, `wallTopTrim`, `interiorWall`, `interiorWallCap`, `roofTrim`), removed baked windows from base brick, and removed `#94a3b8` furniture squares.
- Rewrote `TileChunkBuilder.ts` with parametric `w × 3` building prefabs (upright recessed doors, threshold steps, awnings, brass knobs, flanking facade windows + flower boxes, pitched colored roofs, plaques, residential chimneys + smoke), interior south-wall cutaway (`0.18` baseboard + exit threshold chevrons), composite 3D furniture props (`table`, `bed`, `pc`, `ball_stand`, `counter`, `statue`, `stairs_up`, `stairs_down`, `heal_pad`, `sign`), `patchMaterialWithBayerOcclusion()` ray-box fade, lily pads, lava bubbles, snow sparkles, and Town 8 sakura petals.
- Created `src/render3d/VectormonHd2dViewport.tsx` and updated `src/components/VectormonShell.tsx` to replace the suspending modal preview with a live inline **Classic ↔ HD-2D** toggle keeping `VectormonEngine` mounted and input active. Added `engineInstance` state so launching directly with `renderEdition === 'hd2d'` mounts immediately.

### Entry 3 — Milestone B Complete (2026-12-19)
- Created `src/render3d/vectormonSpriteAtlasCache.ts` with pure headless `SpriteLruTracker<T>`, `NearestFilter` `SRGBColorSpace` `CanvasTexture` baking with 1 px extruded gutters for `drawCharacterSpriteV2()` and `drawVectormonSpriteV2()` (idle frames + shiny variants + South Park `isMattePaper` flag), plus UV rect helpers.
- Created `src/render3d/Hd2dWeatherLayer.ts` reusing `environmentalWeather.ts` (`getWeatherParticleCount`, `shouldEnableWetFloorReflections`) for pooled GPU `InstancedMesh` rain streaks, snow, ash, rising embers, dusk fireflies, rain wet-floor sheen (strictly off for South Park & Reduced Flashing), 3D boot footprints, and tall-grass rustles.

### Entry 4 — Milestone C & D Complete (2026-12-19)
- Extended `src/render3d/DualPassRenderer.ts` with single-context flagship 3D battle boss mounting (`mountBattleBoss`, `clearBattleBoss`, `mountedBattleBossId`) covering all **14 `FINALE_3D_BOSS_SPECS`**, normalized scale by `naturalHeight`, `updatePose(...)`, silent relative `./assets/models/*.glb` HEAD probe rejecting `text/html` fallback, and pre-allocated Phase II enrage shockwave ring + energy pillar VFX (gated by `!reducedFlashing`).
- Upgraded `src/render3d/VectormonHd2dViewport.tsx` to integrate bespoke LRU-cached billboards (Player, hopping shiny lead companion, Prof. Mon, Gym Leaders, Rival, NPCs), `Hd2dWeatherLayer`, 3D Vector Ball throw arc, `drawBattlePortraitCard` intro, optional Tactical Combat HUD (`MAX_CHARGE_PIPS`, `BROKEN_DAMAGE_MULTIPLIER`), `triggerGamepadRumble` haptics (respecting `reducedFlashing`), trainer `!` alert callout, corner minimap, and zero-spoiler VectorDex.
- Aligned `src/sim/routeProgressionAudit.ts`, `src/sim/fuzzSuite1MapCrawler.test.ts`, and `src/sim/routeProgressionAudit.test.ts` with centered world-space warp coordinates.
- Created `src/render3d/vectormonHd2dAdapter.test.ts` covering all 42 maps, building footprints, LRU eviction, UV gutter bounds, 14/14 flagship 3D boss matches, weather, Reduced Flashing, South Park matte paper, and software WebGL budgets.

### Entry 5 — Verification Results (2026-12-19)
- `npx tsx --test` across 11 suites (`vectormonHd2dAdapter`, `vectormonMapAdapter`, `fuzzSuite1–4`, `routeProgressionAudit`, `lightingMath`, `cameraRig`, `renderEdition`, `vectormonLogic`): **47/47 passed, 0 failed**.
- `[Phase 4 Map Audit] maps=42 warps=119 reachable=42 trainers=43 encounters=731 issues=0`.
- `compile_applet` & `lint_applet` (`tsc --noEmit`): passed with 0 errors.
