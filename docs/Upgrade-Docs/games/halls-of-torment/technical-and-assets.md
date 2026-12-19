# Halls of Torment — Technical and Assets

> Last reviewed: 2026-12-19

## Disclosed Technology

- **Engine:** **Godot 4** (`confirmed`).
- **Visual Pipeline:** Pre-rendered-style grainy 2D sprites (giving faux-3D volumetric silhouettes), flat-lit textured terrain tiles, crisp projectile highlights, and classic dark-fantasy UI framing.
- **Performance Target:** Smooth Steam Deck Verified handheld play with hundreds of active enemies on screen.

## Official PC System Requirements (Steam) (`confirmed`)

| Tier | OS | CPU | RAM | GPU | Storage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Minimum** | Win 10/11 64-bit or Linux | Dual Core 2.4 GHz | 4 GB | NVIDIA GTX 950 / equivalent | ~2 GB |

## Transferable Engineering Notes (Web / Three.js + PixiJS v8)

- **Value-band restraint:** Keeping terrain textures in low saturation/mid-dark luminance (`0.12–0.30`) allows **subtle firelight, poison pools, and golden item drops** to read unmistakably even without cranking HDR bloom high.
- **Save boundary discipline:** Separately serializing `vaultItems[]` + `tormentShards` (permanent account save) from `activeRunState` ensures run crashes or balance patches never corrupt extracted gear (see [10](../../10-save-migrations-checksums-and-fuzz-testing.md)).
- **Rights note:** Do not store extracted sprites, audio, or screenshots inside this repo; use official links only.
