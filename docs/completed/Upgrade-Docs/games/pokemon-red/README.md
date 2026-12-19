# Pokémon Red

> Research status: Research complete — sourced baseline  
> Last reviewed: 2026-12-19  
> Categories: RPG/Survival (Classic Turn-Based Monster-Catching RPG / HD-2D Core Reference)  
> Coverage note: Covers Game Boy original (JP 1996 *Pocket Monsters: Red*, NA 1998 *Pokémon Red*) and 3DS Virtual Console (2016), focusing on Kanto pacing, 256-byte wild encounter tables, HM/badge obstacle gating, Gen 1 battle quirks, LR35902/SRAM technical layout (`pokered` architecture), and HD-2D conversion patterns. Companion version differences are cross-linked to [Pokémon Blue](../pokemon-blue/README.md).

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Kanto route-by-route encounter tables](kanto-encounter-tables.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/pokemon-red-dataset.json)
- [Kanto encounter tables dataset (JSON)](data/kanto-encounter-tables.json)

## Summary

*Pokémon Red* (Game Freak / Nintendo, directed by Satoshi Tajiri, lead artist Ken Sugimori) is the foundational Generation I monster-catching RPG that established the Kanto region, the 151-species Pokédex, turn-based elemental combat, 8-badge progression, and Link Cable trading. Its Japanese launch (*Pocket Monsters: Red & Green*, 1996-02-27) evolved into the updated Japanese *Blue* engine, which served as the technical foundation for the North American *Pokémon Red & Blue* launch (1998-09-28). Combined original Game Boy sales across *Red, Blue, and Green* are widely cited at ~31.38 million units.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Core monster-catching progression:** Starter choice → catch wild creatures → build 6-slot team → beat 8 Gyms & villain syndicate → clear Elite Four + Champion → post-game cavern.
- **Kanto pacing:** Tight looping map topology radiating from Saffron/Celadon hubs, pairing soft gates (thirsty guards, dark tunnel) with hard item/HM gates (Silph Scope, Poké Flute, Secret Key, Cut, Surf).
- **Encounter tables:** Exact 256-value step check (`random(0..255) < rate`) + 10-slot weighted probability table (`[51, 51, 39, 25, 25, 25, 13, 13, 11, 3]` summing to `256`).
- **HM obstacle gating:** 5 HMs decoupled into two keys — acquiring the HM item and earning the specific Gym Badge that enables its overworld field effect.
- **Classic 8-bit loop structure:** Discrete grid tiles (`8×8` px base, `16×16` macro-blocks), compact state flags in battery-backed SRAM, and crystal-clear modal menu states translating cleanly to our Three.js + PixiJS v8 HD-2D stack.

## Design observations

*Analysis:* Kanto's enduring magic lies in **interlocking loops instead of a straight corridor**: returning to Cerulean, Saffron, Viridian, and Pallet via newly unlocked abilities makes a small tile footprint feel vast. Coupling **encounter tables to pure 256-weight data arrays** and **world state to a flat bitfield of event flags** makes the entire RPG trivially testable headlessly in Node (`levy-street/pokemon-claude-red` pattern from `hd2d-pokemon-research-and-architecture.md` §2.3). Trade-off: Gen 1's famous programming bugs (1/256 miss, unified Special stat, Speed-linked crits, infinite Badge Boost stacking, permanent Freeze) reward deep study as *cautionary invariants* rather than mechanics to copy verbatim.

## Status and gaps

- **Completed areas:** Release/sales baseline, 256-byte wild encounter engine, 5 HM + Badge gate matrix, Kanto 8-phase macro route, *Red* version-exclusive roster (6 lines) + Game Corner *Scyther* delta, Gen 1 battle quirks, LR35902 / 32 KB SRAM 4-bank architecture, 160×144 / 8×8 / 56×56 2bpp visual specs, HD-2D conversion guide mapping directly to `01`/`02`/`03`, safe prompt brief, and structured JSON dataset.
- **In progress:** Complete route-by-route wild encounter table catalog across all Kanto routes and dungeons.
- **Not researched:** Exhaustive move-by-move learnsets for all 151 species, exact RNG seed manipulation mechanics used in speedrunning, and regional European/Australian release dates.
- **Major uncertainties:** Individual official Game Boy screenshot galleries vary across archival Nintendo pages; primary reference links prioritize Bulbapedia, `pret/pokered`, PokémonDB, and Serebii.
- **Next review:** Expand route-level encounter JSON fixtures for *Route 1*, *Viridian Forest*, and *Mt. Moon* as Milestone 1 HD-2D Tiled map test beds.
