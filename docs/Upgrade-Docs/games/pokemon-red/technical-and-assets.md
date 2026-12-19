# Pokémon Red — Technical and Assets

> Last reviewed: 2026-12-19 | Reference only: documents public hardware specs and `pret/pokered` structural patterns; zero ROMs or extracted assets stored.

## Original Game Boy Hardware Specifications (`confirmed` / `corroborated`)

| Subsystem | Specification |
| :--- | :--- |
| **CPU** | Sharp LR35902 (~4.19 MHz; Z80/8080 hybrid, 16-bit / 64 KB address bus) |
| **Display** | `160 × 144` px (`20 × 18` grid of `8×8` px tiles), 4-shade monochrome (2bpp planar graphics) |
| **Color Enhancement** | Super Game Boy custom palettes mapped to screens & species |
| **Battle Sprites** | Up to **`56 × 56` px** (`7 × 7` tiles), 2bpp planar (4 color indices) |
| **Memory Map** | `$0000–$7FFF` ROM (Bank 0 fixed + MBC switchable), `$8000–$9FFF` VRAM, `$A000–$BFFF` SRAM (cartridge), `$C000–$DFFF` WRAM, `$FE00–$FE9F` OAM, `$FF80–$FFFF` HRAM |
| **Build Tooling (`pokered`)** | RGBDS (`rgbasm` + `rgblink`) assembling `data/`, `engine/`, `ram/`, `constants/` |

## Battery-Backed SRAM Save Layout (32 KB / Four 8 KB Banks)

| Bank | Offset | Contents | Confidence |
| :---: | :--- | :--- | :--- |
| **Bank 0** | `$0000–$1FFF` | Scratch space, decompression buffers, Hall of Fame array (`$1F00+`) | `corroborated` |
| **Bank 1** | `$2000–$3FFF` | **Main Save Data:** Player name, money, options, party, items, Pokédex flags, active PC box, **Event Flags bitfield** | `corroborated` |
| **Bank 2** | `$4000–$5FFF` | PC Boxes 1–6 (storage structs + checksums) | `corroborated` |
| **Bank 3** | `$6000–$7FFF` | PC Boxes 7–12 | `corroborated` |

- **Integrity Check:** Protected by 8-bit additive checksums across Main Data and individual PC Boxes (`corroborated`).

## Event-Flag State Architecture (`pokered` Pattern)

Overworld state (defeated trainers, picked-up items, cleared trees, caught static legendaries, unlocked gym doors) uses a compact **persistent bitfield** queried and mutated via `CheckEvent`, `SetEvent`, and `ResetEvent` helpers defined against `constants/event_constants.asm`.

## Direct Application to Our HD-2D Pipeline (`01` / `02` / `03`)

1. **Tiled Map Conversion (`01-tiled-json-to-3d-map-loader.md`):** Map Kanto's 2D layers directly to `Ground` (instanced grass/path quads), `Water` (scrolling plane at `y = -0.15`), `Cliffs` (extruded 3D boxes with `elevation` custom property), `Collision` (AABB wall/bush blockers), and `Entities` (NPCs, signs, cut trees, warps).
2. **Camera-Relative Character Facing (`02-sprite-sheet-animation-and-facing.md`):** Upgrade 4-direction Game Boy walk sheets into `SpriteSheetAnimator` with `directionMode: 4` (or `8`), automatically synchronizing `customDepthMaterial` silhouette shadows.
3. **Tilt-Shift Miniature Framing (`03-post-processing-tiltshift-dof-and-bloom.md`):** Frame `16×16`-style tiles at FOV `32°` with subtle DoF + PixiJS v8 crisp dialogue/battle panels drawn post-composer so pixel text never blurs.
4. **Headless Fuzz Testing (`hd2d-pokemon-research-and-architecture.md` §2.3):** Mirror `levy-street/pokemon-claude-red` by keeping encounter RNG, HM gating, battle events, and event-flag bitfields in pure TypeScript testable in Node.
