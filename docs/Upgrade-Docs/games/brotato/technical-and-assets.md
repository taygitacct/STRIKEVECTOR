# Brotato — Technical and Assets

> Last reviewed: 2026-12-19

## Disclosed Technology

- **Engine:** **Godot Engine** (`confirmed`).
- **Architecture:** Lightweight 2D sprite arena, clean UI panels for shop/stats, compact data-driven item/character definitions, ultra-fast load times and tiny disk footprint.

## Official PC System Requirements (Steam) (`confirmed`)

| Tier | OS | CPU | RAM | GPU | Storage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Minimum** | Win 7+ (Steam client Win 10+) | 2 GHz CPU | 4 GB | 128 MB OpenGL 3+ capable | 200 MB |

## Transferable Engineering Notes (Web / Three.js + PixiJS v8)

- **Ultra-lean asset footprint:** `< 200 MB` PC build proves tightly drawn expressive vector/pixel-style icons and clean arena tiling can look charismatic and run effortlessly in any browser tab.
- **Stat modifier pipeline:** Implement character/item stats as a pure numeric reducer (`recomputeStats(base, items, traits)`) clamping hard caps (`dodge <= 0.60`) and evaluating linear EHP armor mitigation (`1 / (1 + armor / 15)`).
- **Rights note:** Do not store extracted Godot assets, sprites, or screenshots in this repository; link official pages only.
