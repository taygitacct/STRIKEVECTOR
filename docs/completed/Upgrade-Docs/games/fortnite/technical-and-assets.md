# Fortnite — Technical and Assets

> Last reviewed: 2026-12-19 | Note: Official PC requirements sourced from Epic Games help documentation; no proprietary assets copied.

## Official PC System Requirements (`confirmed` via Epic Games)

| Component | Minimum | Recommended | Epic Quality Presets |
| :--- | :--- | :--- | :--- |
| **OS** | Windows 10 64-bit (22H2) | Windows 10/11 64-bit | Windows 10/11 64-bit |
| **CPU** | Intel Core i3-3225 @ 3.3 GHz | Intel Core i5-7300U @ 3.5 GHz / AMD Ryzen 3 3300U | Intel Core i7-8700 / AMD Ryzen 7 3700X |
| **GPU** | Intel HD 4000 / AMD Radeon Vega 8 | Nvidia GTX 960 / AMD R9 280 (DX11/DX12 capable) | Nvidia RTX 3070 / AMD RX 6700 XT (or equiv.) |
| **VRAM** | Integrated OK | 2 GB VRAM | 8 GB+ VRAM |
| **RAM** | 8 GB | 16 GB+ | 16 GB+ |
| **Storage** | HDD/SSD (~30 GB+ typical minimum footprint) | NVMe SSD | NVMe SSD |

## Rendering Pipeline Evolution (UE 5.1 → 5.6+)

- **Nanite (Virtualized Micropolygon Geometry):** Expanded in UE 5.1 (Chapter 4) with a programmable rasterizer supporting *World Position Offset*, *Pixel Depth Offset*, custom UVs, two-sided materials, and masked foliage materials (~300k-poly trees rendered smoothly at 60 FPS on consoles) (`confirmed` via Unreal Engine blog).
- **Lumen (Dynamic Global Illumination & Reflections):** Replaced legacy SSR and Distance Field AO; dynamically bounces colored sky/sunlight across destructible structures and interiors while maintaining 60 FPS targets (`confirmed` via Unreal Engine blog).
- **Virtual Shadow Maps (VSM):** High-resolution consistent shadow filtering across rapidly built/destroyed player structures (`corroborated`).
- **Day Sequence Plugin:** Replaced legacy monolithic Time-of-Day Blueprint managers with modular, art-directable skybox/sun/cloud tracks (`corroborated`).
- **DX12 vs. Performance Mode:** DX12 unlocks Nanite, Lumen, and hardware RT; **Performance Mode** strips heavy shaders/foliage for esports 240+ FPS (heavily CPU-bound in crowded endgames; legacy DX11 phased out) (`corroborated`).

## Direct Application to Our HD-2D Pipeline (`Three.js + PixiJS v8`)

1. **Scalable Graphics Tiers:** Mirror Epic's DX12-vs-Performance philosophy by exposing a lightweight toggle for `DepthOfFieldEffect` resolution/bokeh, shadow map size (`1024` vs `2048`), and `BloomEffect` mipmap passes (`03-post-processing-tiltshift-dof-and-bloom.md`).
2. **Color-Keyed Time-of-Day Rig:** Drive `DirectionalLight` angle/color, `HemisphereLight` sky/ground bounce, `scene.fog` hue (`THREE.FogExp2`), and `toneMappingExposure` from one centralized `DaySequenceProfile` JSON table.
3. **Stylized Storm / Zone Wall Shader:** Combine a semi-transparent cylindrical/annular mesh scrolling noise + fresnel rim shader (`toneMapped: false` purple/cyan edge glow) with a PixiJS v8 edge vignette and safe-zone directional arrow.
4. **Low-Frequency Surface Discipline:** Keep tiled pixel ground textures restrained in local contrast so billboarded characters, loot pickups, and projectiles always pop clearly at any camera distance.

## Gaps

- Exact UE minor version shipped in the latest 2026-12 patch build (`unknown`).
- Exact VRAM/draw-call budgets for mobile vs. Switch vs. PS5 Performance modes (`unknown`).
