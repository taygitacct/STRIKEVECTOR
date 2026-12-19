# GEMINI-HYDROGEN.md — Agent Execution Prompt & PR Handoff

## 1. Agent Role & Context
You are implementing the visual fidelity, 2D Radiance Cascades global illumination, and three-channel asset pipeline for a **PixiJS v8** 2D action game. Follow all architectural rules in `AGENTS.md` and `docs/completed/visual-lighting-spec/`.

## 2. Step-by-Step Execution Protocol
1. **Inspect Existing Codebase:** Locate the main PixiJS `Application` setup, `app.ticker` loop, world container, and entity rendering classes.
2. **Execute Current Milestone Only:** Start with **PR 1** from `docs/completed/visual-lighting-spec/00-OVERVIEW-AND-ROADMAP.md`. Do not jump ahead to Radiance Cascades shaders until `RenderLayers` and the Tier 1/2 three-channel visual proxies are verified at 60 FPS.
3. **Shader & Uniform Compliance:**
   - Ensure every `.frag` file uses `#version 300 es` and declares matching PixiJS v8 uniform blocks (`jfaUniforms`, `sdfUniforms`, `cascadeUniforms`, `compositeUniforms`, `bevelUniforms`) as specified in `02-RADIANCE-CASCADES-SHADERS.md` and `03-LIGHTING-PIPELINE-TS.md`.
   - Run offscreen JFA, SDF, and Radiance Cascade passes at half resolution (`resolutionScale: 0.5`) to preserve 60+ FPS.
4. **Asset Fallback Safety:** Ensure `SyncedAnimatedSprite.ts` falls back cleanly to a black-tinted occluder silhouette and `createVectorBevelFilter()` when an entity lacks `normal.json` or `emissive.json`.

## 3. Milestone Checklist
- [x] **PR 1:** `RenderLayers` (`albedoContainer`, `normalContainer`, `emissiveOccluderContainer`, `postEffectsContainer`), Tier 1/2 stylized 2.5D vector upgrades (`vector25d.ts`), `MeshRope` trails (`MeshRopeTrails.ts`), `StageRenderer` parallax biomes & light anchors, and `F1–F3` debug toggles.
- [x] **PR 2:** `LightingPipeline.ts` half-res `RenderTexture` ping-pong targets (`rgba16float` + packed `rgba8unorm` fallback), `fullscreenQuad.vert`, `jfaSeed.frag`, `jfaStep.frag`, `sdfGenerate.frag`, `sdfDebug.frag`, and `F4` SDF debug toggle.
- [x] **PR 3:** `radianceCascade.frag` with `Yaazarai/GMShaders-Radiance-Cascades` bilinear fix & SDF midpoint visibility gating, `irradianceResolve.frag`, `giDebug.frag`, `lightComposite.frag`, `AdvancedBloomFilter` (`pixi-filters` v6.x), `graphicsQuality.ts` (`Classic / High · GI / Ultra` cycler), and `F5` GI debug toggle.
- [x] **PR 4:** `SyncedAnimatedSprite.ts` multi-atlas loader (`./assets/entities/<id>/`), `entityAtlasRegistry.ts`, hardened Blender 4.x/5.x exporter (`tools/render_spritesheet_passes.py` + `tools/README.md`), and `vectorBevel.frag` procedural normal filter fallback.
- [x] **PR 5 (Phase 6):** `CombatJuice.ts` (`ShockwaveFilter` / `RGBSplitFilter`), lit emissive sparks & rings casting real GI bounce light, validated JSON stage loader (`src/game/stageLoader.ts`), full beveled glass UI overhaul + South Park matte paper mode + Reduced Flashing compliance (`src/index.css`, `src/App.tsx`), and mode/fandom-themed zero-text graffiti (`src/rendering/graffitiArt.ts`).
