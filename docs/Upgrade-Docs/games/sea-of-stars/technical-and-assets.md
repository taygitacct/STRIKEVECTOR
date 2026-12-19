# Sea of Stars — Technical and Assets

> Last reviewed: 2026-12-19

## Disclosed Technology

- **Engine:** **Unity** with a **custom-made render pipeline** (`corroborated`).
- **Lighting Architecture:** Dynamic real-time sun/moon directional lighting, pixel-aligned normal/elevation rendering, full day/night cycle tied directly to gameplay time-shift puzzles, live spell glow pools, torches, and dynamic cast shadows sweeping across 2D pixel surfaces.
- **Asset Philosophy:** Purely handcrafted pixel sprites and multi-layered parallax tilesets without heavy tilt-shift DoF blur—relying instead on **light-angle readability and shadow separation**.

## Official PC System Requirements (Steam) (`confirmed`)

| Tier | OS | CPU | RAM | GPU | API / Storage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Minimum** | Win 7 / 10 | Intel Core 2 Duo E8600 / AMD Phenom II X4 945 | 4 GB | AMD Radeon R5 230 / NVIDIA GeForce GT 520 | DirectX 11, 5 GB |
| **Recommended** | Win 7 / 10 64-bit | Intel Core i3-2120 / AMD FX-4300 | 8 GB | NVIDIA GeForce GTS 450 / AMD Radeon R5 340X | DirectX 11, 5 GB |

## Transferable Engineering Notes (Web / Three.js + PixiJS v8)

- **Why low specs work so well:** Clean crisp pixel art paired with dynamic lighting requires far less fill-rate than heavy volumetric fog + ultra-high-res PBR maps — **5 GB install and 2010-era GPUs run smoothly**.
- **In-place battle staging saves WebGL memory:** Reusing the active Three.js scene chunk for turn-based battles eliminates double scene graphs and shader compilation hitches.
- **Time-shift sun puzzle tip:** Keep sun azimuth/elevation stored in a single uniform (`uSunDir`) shared across directional shadows and any painted floor/cliff shader (see [08](../../08-palette-luts-and-day-night-lighting-spec.md)).
- **Rights note:** Do not store extracted Unity asset bundles, sprites, or screenshots in this repository; link official pages only.
