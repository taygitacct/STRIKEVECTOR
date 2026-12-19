# Halls of Torment

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: RPG Action Games (Horde-Survival / Action Roguelike / ARPG Contrast Benchmark)  
> Coverage note: Covers Steam Early Access (2023-05-24), v1.0 PC launch (2024-09-24), Steam Deck verification, and Godot 4 technical profile. Exact internal item drop weights and late-endgame Torment Shard curves remain community-reported/build-sensitive.

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/halls-of-torment-dataset.json)

## Summary

*Halls of Torment* is a dark-fantasy horde-survival action roguelike developed and published by **Chasing Carrots** (Stuttgart, Germany) in **Godot 4**. Deliberately evoking late-1990s *Diablo* visual atmosphere—grainy pre-rendered-style 2D sprites, flat-lit stone ruins, and classic glass health/XP orbs—it blends *Vampire Survivors*-style 30-minute survival runs against **Lords** with classic ARPG gear extraction (Vault items usable across hero classes), optional **manual twin-stick aiming**, NPC rescues, and **Torment Shard** permanent tuning.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Tighter ARPG contrast to *Vampire Survivors*:** Demonstrates how muted grainy terrain makes fiery spell telegraphs and loot beams pop effortlessly without neon overload (see [03 — Post-Processing](../../03-post-processing-tiltshift-dof-and-bloom.md)).
- **Boss & elite telegraphing inside dense hordes:** Distinct Lord charge lanes and ground AoE markers keep dodging fair amid swarms (see [07 — AI & Boss Telegraphs](../../07-enemy-ai-swarm-steering-and-boss-telegraphs.md)).
- **Meta-Vault vs. Run Snapshot architecture:** Clean separation between extracted permanent gear and ephemeral 30-minute run state (see [10 — Save Migrations & Testing](../../10-save-migrations-checksums-and-fuzz-testing.md)).

## Design observations

*Analysis (separate from sourced facts):* *Halls of Torment* bridges the exact gap between a **horde-survival run** and a **classic RPG party/gear progression loop**. Adding an extractable gear **Vault** gives players a reason to care about looting chests beyond one-run stat bumps, while optional **manual aiming** restores player agency during dangerous boss fights. Trade-off: muted dark-fantasy palettes risk losing enemy silhouettes inside dense shadows unless ground-contrast separation and rim highlights are carefully tuned.

## Status and gaps

- **Completed areas:** Identity/release timeline, Godot 4 engine, Steam PC specs, core 30-min Lord loop, Vault extraction/meta loop, hero class taxonomy, visual contrast breakdown, sources, IP-clean prompts, and JSON dataset.
- **Not researched:** Full item/ability trait spreadsheets and exact post-1.0 console/mobile patch dates.
- **Major uncertainties:** Internal Godot 4 rendering/batching node counts and exact Torment Shard drop formulas (`unknown`).
