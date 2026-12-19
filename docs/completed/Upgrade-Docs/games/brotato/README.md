# Brotato

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: RPG Action Games (Arena Shooter Roguelike / Math & Density Contrast Benchmark)  
> Coverage note: Covers Steam EA (2022-09-27), v1.0 (2023-06-23), console/mobile ports through 2024, and *Abyssal Terrors* DLC context. Verified formulas (Armor EHP, Harvesting compounding vs. Endless decay, Dodge cap) sourced from corroborated wiki/community documentation.

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/brotato-dataset.json)

## Summary

*Brotato* is a compact, top-down arena shooter roguelike developed by **Blobfish Games** (solo creator Thomas Gervraud) in the **Godot Engine**. Instead of *Vampire Survivors*' open scrolling 30-minute marathon, *Brotato* slices runs into **20 tight waves (20–90 seconds each)** inside a single bordered arena, equipping up to **6 simultaneous auto-firing weapons** and buying **trade-off stat items** inside a crisp inter-wave shop. Its transparent, tightly balanced economy math—Armor EHP, Harvesting growth/decay, and a hard Dodge cap—makes it an indispensable reference for RPG itemization and arena pacing.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Compact arena spawn fairness:** Grounded `×` spawn markers appearing `~1.0–1.5 s` before enemies materialize (see [07 — AI & Telegraphs](../../07-enemy-ai-swarm-steering-and-boss-telegraphs.md)).
- **Transparent trade-off item math:** Positive + negative modifiers per item create real build tension (see `gameplay-and-systems.md` below).
- **Tight 60-second dopamine loop:** Inter-wave shop breathers prevent sensory fatigue compared to uninterrupted 30-minute swarms.
- **High-density lightweight simulation:** Compact Godot footprint proving crisp readable arenas need `< 200 MB` and modest GPU hardware (see [06 — Spatial Partitioning](../../06-spatial-partitioning-and-fixed-timestep-sim.md)).

## Design observations

*Analysis (separate from sourced facts):* *Brotato*'s **trade-off shop rhythm** is one of the smartest anti-bloat adaptations of the survivors-like genre. Breaking action into 20–90 s surges followed by a calm shop gives players regular micro-pauses to examine builds, sell weapons, merge pairs, and gamble rerolls—and keeping one screen-sized bordered arena removes off-screen confusion while keeping enemy density thrilling.

## Status and gaps

- **Completed areas:** Identity/release dates, Godot Engine specs, 20-wave structure, Armor/Harvesting/Dodge formulas, trade-off item design, contrast vs. *Vampire Survivors*, sources, IP-clean prompts, and JSON dataset.
- **Not researched:** Complete roster of all 40+ characters, *Abyssal Terrors* full weapon synergy tables, and exact enemy spawn weight curves per Danger level (`0–5`).
- **Major uncertainties:** Exact RNG weights for shop tier rolls and crate luck scaling per patch (`community-reported`).
