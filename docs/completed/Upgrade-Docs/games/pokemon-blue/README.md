# Pokémon Blue

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: RPG/Survival (Classic Turn-Based Monster-Catching RPG / Dual-Version Architecture Reference)  
> Coverage note: Emphasizes what *Pokémon Blue* uniquely teaches beyond [Pokémon Red](../pokemon-red/README.md): version-exclusive encounter balancing, trade-evolution social incentives, JP *Blue* as the "third version" upgrade patch (sprites, tiles, Cerulean Cave, Game Corner, in-game trades), foundational RPG state flags, and data-driven multi-edition parity.

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Kanto route-by-route encounter tables (Red vs. Blue)](../pokemon-red/kanto-encounter-tables.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/pokemon-blue-dataset.json)
- [Kanto encounter tables dataset (JSON)](../pokemon-red/data/kanto-encounter-tables.json)

## Summary

*Pokémon Blue* carries a unique dual identity in gaming history: in Japan (*Pocket Monsters: Blue*, 1996-10-15), it launched as a **refined upgraded edition** with redrawn Pokémon sprites, cleaned-up overworld tiles, a smaller/redesigned Cerulean Cave, shifted Game Corner prizes, and rebalanced in-game trades. When Nintendo localized Gen I internationally (NA 1998-09-28), **both *Red* and *Blue* were built atop JP *Blue*'s updated engine and sprites**, while pairing JP *Red* and *Green*'s version-exclusive wild encounter tables to preserve the dual-version trading incentive.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Version-exclusive encounter balancing:** 6 symmetrical exclusive wild families (*Sandshrew, Vulpix, Meowth, Bellsprout, Pinsir, Magmar* vs. *Red*'s 6 counterparts) plus Game Corner prize split (*Pinsir* vs. *Scyther*).
- **Trade / evolution incentives:** 4 Link Cable trade evolutions (*Kadabra, Machoke, Graveler, Haunter*) with zero held-item friction, pushing social cooperation to complete the 151 roster.
- **Foundational RPG state flags:** Persistent binary flags governing trainer defeats, legendary encounters, item pickups, NPC gift state, key-door unlocks, and Pokédex seen/caught bitfields — mirroring modern `localStorage`/JSON state-flag architecture.
- **Engine-revision lessons (JP *Blue* vs. *Red/Green*):** Demonstrates how **decoupling data tables (encounters, trades, shop prizes, map layouts) from core engine code** allowed Nintendo to ship two distinct Western editions cleanly from one patched JP *Blue* codebase.

## Design observations

*Analysis:* The most transferable pattern from *Pokémon Blue* isn't forcing players to buy two copies — it's **data-driven edition/biome/seed parameterization**. By putting encounter tables, prize shops, dungeon layouts, and NPC trade offers into clean JSON configs swapped by a single `rulesetId` or `worldSeed`, an indie HD-2D RPG can deliver replayability, seasonal variants, or optional co-op trading pools with **zero duplicate engine code**.

## Status and gaps

- **Completed areas:** Dual-identity timeline (JP *Blue* vs. NA *Blue*), symmetrical 6-line version-exclusive matrix, Game Corner & Safari Zone parity notes, trade-evolution incentive analysis, JP *Blue* structural delta table (sprites, tiles, Cerulean Cave, in-game trades), foundational RPG state-flag taxonomy, HD-2D config-driven adaptation brief, and structured JSON dataset.
- **In progress:** Exact coin-cost deltas between JP *Red/Green*, JP *Blue*, and International *Blue* Game Corner lineups.
- **Not researched:** Complete NPC in-game trade-offer matrix comparing all 4 Gen 1 Japanese/international ROM revisions side-by-side.
- **Major uncertainties:** Exact JP *Blue* CoroCoro mail-order distribution numbers vs. later retail print figures.
- **Next review:** Add exact Celadon Game Corner coin-price table and Cerulean Cave floor-by-floor delta notes from `pokered`/Bulbapedia.
