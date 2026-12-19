# Sea of Stars

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: JRPG / Turn-Based RPG / Pixel-Art Dynamic Lighting Benchmark  
> Coverage note: Covers 2023 PC/console launch, *Dawn of Equinox* update, free DLC *Throes of the Watchmaker*, and April 2026 iOS/Android release. Exact internal Unity custom render pipeline shader graphs remain proprietary (`unknown`).

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/sea-of-stars-dataset.json)

## Summary

*Sea of Stars* is a retro-inspired turn-based RPG developed and published by **Sabotage Studio**. Built in **Unity** with a **custom-made render pipeline**, it demonstrates how crisp classic 2D pixel sprites come alive under true dynamic lighting, sweeping sun/moon cycles, spell illumination, and layered elevation traversal (climbing, vaulting, jumping, swimming). Combat blends classic turn-based tactics with **Timed Hits**, **Locks**, **Live Mana** orb absorption, and **Combo Points (CP)**—all staged seamlessly on the exploration map itself with zero jarring arena loading screens.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Seamless in-place battle transitions:** Party fans out directly on the current tile geometry without hard scene cuts (see [05 — Camera Choreography](../../05-hd2d-camera-choreography-and-battle-transitions.md)).
- **Dynamic sun/moon lighting over pixel art:** Sweeping directional angles, real-time torch bounce, and spell-cast light pools (see [08 — Palette LUTs & Lighting](../../08-palette-luts-and-day-night-lighting-spec.md)).
- **Tactile verticality on tile grids:** Ledge hopping, rope/wall climbing, and multi-tier elevation puzzles informing Tiled metadata (see [01 — Tiled to 3D Map Loader](../../01-tiled-json-to-3d-map-loader.md)).
- **Active turn-based UX:** Crisp diegetic Timed Hit timing cues and Lock damage-type icons floating directly above channeling enemies (see [09 — Pixel UI & HUD](../../09-pixel-ui-hud-and-dialog-architecture.md)).

## Design observations

*Analysis (separate from sourced facts):* *Sea of Stars* solves the classic "pixel art looks flat" problem *without* heavy Depth of Field blur: dynamic directional light angle + real-time cast shadows + specular rim highlights make crisp pixel islands feel lush and sculptural while preserving 100% razor-sharp readability at every distance. Its **Live Mana** loop is also a standout combat economy lesson: basic attacks generate visible orbs that players immediately funnel into elemental Lock breaking, keeping basic turns purposeful rather than throwaway "Attack" spam.

## Status and gaps

- **Completed areas:** Release timeline (including 2026 mobile ports), Unity custom pipeline notes, Steam PC specs, Timed Hits / Locks / Live Mana / CP systems, *Throes of the Watchmaker* DLC summary, dynamic lighting breakdown, sources, IP-clean prompts, and JSON dataset.
- **Not researched:** Exact frame-window milliseconds for every Timed Hit animation and complete recipe/collectible spreadsheets.
- **Major uncertainties:** Internal Unity URP/custom shader lighting math and post-2026 mobile touch-control tuning details (`unknown`).
