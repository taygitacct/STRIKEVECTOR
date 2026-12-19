# Octopath Traveler II

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: JRPG / Turn-Based RPG / Canonical HD-2D Benchmark  
> Coverage note: Covers 2023 PC/Switch/PlayStation release, 2024 Xbox release, and late-2026 Switch 2 edition notes. Exact Unreal Engine 4 shader/post-process parameter values are proprietary (`unknown`); observations reflect disclosed info and visual inspection.

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/octopath-traveler-ii-dataset.json)

## Summary

*Octopath Traveler II* is a turn-based JRPG developed by **Square Enix and Acquire** and published by **Square Enix**. Built in **Unreal Engine 4**, it expands Square Enix's signature **HD-2D** aesthetic—blending hand-crafted pixel-art characters and textures with lit 3D environments, dynamic day/night cycles, reflective water, volumetric light shafts, and tilt-shift Depth of Field. Eight travelers explore the twin continents of Solistia using instant Day/Night switching, dual Path Actions, Boost Points (BP), Shield Break tactics, and Latent Power gauges.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Canonical lighting & depth benchmark:** Warm practical tavern/lantern glow contrasted against cool directional moonlight and crisp water reflections (see [08 — Palette LUTs & Lighting](../../08-palette-luts-and-day-night-lighting-spec.md)).
- **Dynamic camera choreography:** Tighter, lower-angle battle dolly swings and dramatic Boost/Break close-ups (see [05 — Camera Choreography](../../05-hd2d-camera-choreography-and-battle-transitions.md)).
- **Seamless Day/Night audio stems:** Parallel musical arrangements keyed to the instant Day/Night toggle (see [04 — Adaptive Audio](../../04-adaptive-audio-and-polyphony-throttling.md)).
- **Crisp diegetic pixel UI:** Ornate parchment-and-gold nine-slice frames, BP pip indicators, and readable Shield/weakness icon bars above enemies (see [09 — Pixel UI & HUD](../../09-pixel-ui-hud-and-dialog-architecture.md)).

## Design observations

*Analysis (separate from sourced facts):* *Octopath Traveler II*'s greatest upgrade over the original is **lighting temperature discipline** and **temporal agency**. Letting the player flip between day and night instantaneously transforms both mood (warm bustling market vs. cool lantern-lit mystery) and mechanics (swap NPC schedules, shops, and Path Actions) inside the exact same map geometry—effectively doubling content density per Tiled/3D diorama. Trade-off: heavy DoF blur and volumetric bloom can reduce readability on small handheld screens unless paired with explicit quality tiers.

## Status and gaps

- **Completed areas:** Release timeline, platforms, Steam PC specs, core combat mechanics (BP, Break, Latent Power), Day/Night Path Action architecture, HD-2D lighting & UI analysis, sources, original prompt dossier, and JSON dataset.
- **Not researched:** Full chapter-by-chapter boss HP/weakness tables, exact UE4 post-process config values, and soundtrack tracklist breakdown.
- **Major uncertainties:** Exact feature parity/resolution targets for the late-2026 Switch 2 edition (`community-reported` / pending final notes).
