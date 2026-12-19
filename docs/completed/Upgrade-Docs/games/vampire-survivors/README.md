# Vampire Survivors

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: RPG Action Games (Reverse Bullet-Hell / Action Roguelike / HD-2D Research Target)  
> Coverage note: Covers Steam/PC v1.x (through 2026 updates including patch 1.15 multi-save support and DLC packs), console/mobile ports, Phaser-to-Unity engine migration, wave pacing, evolution synergies, and HD-2D visual-chaos translation. Exact per-second spawn-pool tables for all DLC stages and post-1.15 patch-note internals remain build-sensitive.

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Arcanas & stage wave tables](wave-and-arcana-tables.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/vampire-survivors-dataset.json)

## Summary

*Vampire Survivors* is a gothic-horror reverse bullet-hell ("bullet heaven" / survivors-like) action roguelike developed and published by **poncle** (originally created by Luca Galante). Launched in Steam Early Access on 2021-12-01 and reaching v1.0 on 2022-10-20, it pairs single-stick movement and automatic weapon firing with escalating 30-minute time-locked waves, XP gem vacuum loops, passive-item weapon evolutions, Arcana modifiers, Limit Break scaling, and the 30:00 Reaper execution check. Originally shipped in **Phaser** (HTML5/JS), the game migrated to **Unity** around v1.6 (mid-2023) to support high entity counts, cross-platform console/mobile parity, and ongoing DLC expansions.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

This profile directly serves the repository's HD-2D hybrid RPG mission (Three.js 3D world + PixiJS v8 HUD) in five areas:

- **Escalating wave pacing:** Time-gated spawn pools shifting roughly every 60–90 seconds, balancing quiet onboarding (Min 0–5), swarm stress tests (Min 5–15), convergence pressure (Min 15–29), and a deterministic 30:00 climax.
- **Dopamine-driven feedback loops:** Layered reward cadences — micro (XP gems, kill counters), meso (level-up 3–4 choice drafts, treasure chest multi-item fanfares), and macro (relics, Arcanas, Limit Break, PowerUps, Golden Eggs).
- **Screen-clearing particle density:** Hard 500-enemy active cap on screen, pooled/instanced VFX patterns, and clear layering so bright attacks never obscure the player sprite or lethal enemy silhouettes.
- **Weapon evolution synergies:** 6 active weapon slots + 6 passive catalyst slots creating deterministic combinatorial unlocks (`Max Weapon + Partner Passive + ≥10:00 Boss Chest`), plus Unions and dual-catalyst evolutions.
- **Readable low-res chaos:** High figure-ground contrast between dark muted floor tiles, mid-value enemy swarms, and high-luminance / HDR-bloom-ready player projectiles and XP pickups.

## Design observations

*Analysis (separate from sourced facts):* *Vampire Survivors*' strongest transferable lesson for an HD-2D RPG or hybrid arena game is **input economy paired with output escalation**. Removing manual aim/fire buttons liberates the player's attention for spatial routing, XP-curve optimization, and build synergies. In a Three.js + PixiJS v8 HD-2D pipeline, replicating this feel requires instanced/billboarded sprite batching (`InstancedMesh` or `ParticleContainer`), selective HDR bloom strictly above `luminanceThreshold: 1.0` so only high-value attacks/gems glow, and keeping the PixiJS v8 HUD crisp above the Three.js tilt-shift Depth of Field pass. Trade-off: late-game screen saturation can completely mask terrain geometry and enemy telegraphs unless alpha/luminance throttling and an explicit active-entity cap are enforced.

## Status and gaps

- **Completed areas:** Identity and release timeline, engine migration history (Phaser → Unity), Steam PC/Mac system requirements, core 30-minute loop, 17 classic evolution/union recipes, Curse vs. Charm scaling, Gold Fever decay loop, Reaper HP formula (`Level × 655,350`), Arcana/Limit Break overview, local vs. cloud save architecture (`SaveData.sav`), DLC catalog overview, HD-2D architecture synthesis, and structured JSON dataset.
- **In progress:** Granular minute-by-minute enemy spawn tables per stage and full character/weapon stat spreadsheets for 2025–2026 DLCs.
- **Not researched:** Exact internal Unity pooling/ECS/Burst benchmarks, PlayStation cross-save policy resolution details, and full numeric drop-table weights for 3-item/5-item treasure chests.
- **Major uncertainties:** Exact post-v1.15 patch list and pricing/platform bundle availability for *Legacy of the Bloodmoon*, *Ante Chamber*, and *Emerald Diorama* vary by date/region (`community-reported` / `corroborated`).
- **Next review:** Re-verify official poncle patch notes for v1.15+ online co-op status and complete per-stage wave timelines.
