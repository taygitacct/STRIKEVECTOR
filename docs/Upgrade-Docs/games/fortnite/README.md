# Fortnite

> Research status: Research complete — sourced baseline (extended visual & media reference pack)  
> Last reviewed: 2026-12-19  
> Categories: Extraction / Battle Royale / Open World Platform (HD-2D Visual Readability & Lighting Research Target)  
> Coverage note: Emphasizes visual readability at distance, vibrant color grading, dynamic lighting/skyboxes (Lumen/Nanite/VSM & Day Sequence), UI clarity, 12-phase storm/zone boundary VFX, environmental storytelling across Chapters 4–7 (Oninoshima & Pacific Break), and PC rendering tiers. Individual cosmetic/shop catalogs and UEFN Verse API internals remain outside baseline scope.

## Research index

- [Overview](overview.md)
- [Gameplay and systems](gameplay-and-systems.md)
- [World and characters](world-and-characters.md)
- [Technical and assets](technical-and-assets.md)
- [Art direction and visual references (extended media pack)](art-direction-and-visual-references.md)
- [Sources](sources.md)
- [Implementation prompt dossier](prompts.md)
- [Research questions](research-questions.md)
- [Structured research dataset (JSON)](data/fortnite-dataset.json)

## Summary

*Fortnite* is a live-service multiplayer ecosystem developed and published by **Epic Games**, encompassing Battle Royale, Zero Build, Creative/UEFN, and companion modes. Beyond its core last-squad-standing loop, *Fortnite* serves as Epic's live production showcase for **Unreal Engine 5** (Nanite, Lumen, Virtual Shadow Maps, TSR, and Verse/Scene Graph heading toward UE6). Its stylized visual pipeline balances bold, saturated cinematography with strict competitive readability across hardware ranging from mobile Performance Mode to DX12 RTX-class PCs.

## HD-2D Research Focus (`hd2d-pokemon-research-and-architecture.md`)

- **Visual readability at distance:** High-contrast character silhouettes, simplified low-noise ground textures, and atmospheric perspective separating foreground POIs from distant ridges.
- **Vibrant color grading:** Intentional shift away from dark/gritty survival tones to hyper-saturated, biome-tuned color grades with restrained dark shadows so combat never disappears into black crush.
- **Atmospheric lighting & skyboxes:** Transition from baked stylized lighting to real-time Lumen GI + Day Sequence procedural/art-directed sky domes (long soft twilight shadows, painterly clouds, rim visibility).
- **UI clarity:** Clean spatial storm-line vectors on the minimap, color-shifting countdown timers (white → yellow → red), and non-cluttered status overlays that stay readable during camera whips.
- **Storm / zone boundary VFX:** High-contrast purple/electric volumetric/refractive boundary wall readable across the entire island, paired with escalating screen-edge chromatic/audio cues and Storm Sickness warnings.
- **Environmental storytelling:** Distinct silhouette landmarks per biome (e.g., *Chapter 6: Oninoshima*'s shrines/span/twilight forests; *Chapter 7: Pacific Break*'s Hollywood/coastal/desert/snowy regions) orient players without consulting a map.

## Design observations

*Analysis:* For an HD-2D Three.js + PixiJS v8 RPG, *Fortnite* proves you do **not** need hyper-realistic PBR noise to achieve rich atmosphere. Three patterns transfer directly: (1) **biome color-temperature shifts** paired with exponential distance fog (`THREE.FogExp2`) give instant landmark orientation; (2) **stylized non-pitch-black shadow fill** via `THREE.HemisphereLight` keeps silhouettes readable at twilight; and (3) **high-contrast moving boundary VFX** (a tinted wall + edge vignette + PixiJS v8 directional arrow) communicates dangerous zones without heavy tutorial text. Trade-off: aggressive cinematic lighting/fog hurts competitive silhouette reading unless paired with a tunable contrast/exposure floor.

## Status and gaps

- **Completed areas:** Identity and Chapter 4–7 evolution, UE 5.1–5.6+ Nanite/Lumen/VSM tech milestones, official Epic PC requirement tiers (Minimum/Recommended/Epic + DX12/Performance Mode), Battle Royale storm phase timings & Storm Sickness (3× multiplier), Zero Build vs. Build dynamics, HUD/UI clarity cues, extended art-direction & verified publisher media/discovery pack, safe HD-2D prompt brief, and structured JSON dataset.
- **In progress:** Direct screenshot-by-screenshot verification of Chapter 7 Season 2 snowy/beach biomes and specific ArtStation shader-graph breakdowns.
- **Not researched:** Exact server tick-rate/netcode numbers, full weapon loot-table DPS spreadsheets, Save the World / LEGO / Festival / Racing mode-specific specs.
- **Major uncertainties:** Exact storm wait/resize/radius tables shift per sub-season and competitive tournament playlist; baseline table records corroborated Battle Royale wiki figures rather than one permanent global constant.
- **Next review:** Collect verified direct official URLs for specific Chapter 7 Season 2 gameplay stills and Epic GDC lighting slide decks.
