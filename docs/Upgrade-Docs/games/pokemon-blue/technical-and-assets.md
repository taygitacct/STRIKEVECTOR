# Pokémon Blue — Technical and Assets

> Last reviewed: 2026-12-19 | Hardware baseline (Sharp LR35902, `160×144`, `8×8` tiles, `56×56` 2bpp sprites, 32 KB 4-bank SRAM) is shared with [Pokémon Red](../pokemon-red/technical-and-assets.md).

## Single-Codebase Dual-Build Architecture (`pret/pokered` Lesson)

- **Conditional Compilation Flags (`_RED` vs. `_BLUE`):** In `pokered`, both international editions compile from the **exact same engine, UI, graphics, and map scripts**, swapping only small data blocks (title screen logo/creature, wild encounter tables, Game Corner prize entry, version strings).
- **JP *Blue* as Stability Patch:** Rebuilding international *Red & Blue* atop JP *Blue* eliminated dozens of early sprite/map roughness points while keeping Western launch scope tight (`corroborated`).
- **Western Localization Sprite Tweaks:** Minor edits removed/adjusted culturally sensitive pixels (e.g., Fisherman sprite detail tweaks) (`community-reported`).

## Direct Application to Our HD-2D Pipeline (`Three.js + PixiJS v8`)

1. **Data-Driven World Variants:** Add a `rulesetId: 'edition_a' | 'edition_b'` selector to our Tiled JSON map loader (`01-tiled-json-to-3d-map-loader.md`) so the same 3D Kanto-style diorama loads swapped encounter pools, shop prizes, and NPC trade offers dynamically.
2. **Versioned State-Flag Store:** Pair our `EventFlagStore` bitfield (trainer, item, badge, static boss, Pokédex seen/caught) with a versioned save header + checksum inspired by SRAM Bank 1 — stored in `localStorage` for offline prototypes or cloud DB if accounts are added later.
3. **Sprite Quality Pass Discipline:** Mirror JP *Blue*'s sprite overhaul by keeping **texture atlas references decoupled from logic** (`SpriteSheetAnimator.ts` in `02`), allowing full art upgrades without touching battle or map code.
