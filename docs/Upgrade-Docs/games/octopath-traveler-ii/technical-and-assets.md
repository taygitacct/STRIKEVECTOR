# Octopath Traveler II — Technical and Assets

> Last reviewed: 2026-12-19

## Disclosed Technology

- **Engine:** **Unreal Engine 4** (`confirmed`).
- **Rendering Approach:** 3D low-to-mid-poly world geometry dressed with high-resolution pixel-art textures, crisp nearest-neighbor sprite billboards, dynamic real-time point/directional lights, screen-space/planar water reflections, volumetric dust/god-rays, and tilt-shift Depth of Field.
- **Audio:** Orchestral/acoustic soundtrack with paired day/night arrangements swapped dynamically during time-of-day shifts (`corroborated`).

## Official PC System Requirements (Steam) (`confirmed`)

| Tier | Target | OS | CPU | RAM | GPU | API / Storage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Minimum** | 60 FPS @ 720p Low | Win 10/11 64-bit | AMD Ryzen 3 1200 / Intel Core i3-6100 | 8 GB | AMD Radeon RX 460 / NVIDIA GTX 750 (2 GB) | DirectX 12, 10 GB |
| **Recommended** | 60 FPS @ 1080p Highest | Win 10/11 64-bit | AMD Ryzen 3 1200 / Intel Core i5-6400 | 8 GB (16 GB noted for select Intel setups) | AMD Radeon RX 470 / Intel Arc A750 / NVIDIA GTX 1060 (6 GB) | DirectX 12, 10 GB |

## Transferable Engineering Notes (Web / Three.js + PixiJS v8)

- **Why 10 GB PC install doesn't translate blindly to Web:** Most of UE4's footprint is uncompressed audio, FMVs, and high-res textures/lightmaps. A Web HD-2D build should compress textures via PNG/WebP atlases + KTX2/Basis where appropriate and stream music stems.
- **Water reflections:** Achieve an *Octopath*-inspired water read in Three.js with a subtle animated normal map + tinted reflection/sky cubemap or low-resolution planar mirror pass (toggleable off on Performance tier).
- **God rays / dust motes:** Cheap additive angled quad planes + sparse instanced dust particles deliver ~80% of the *Octopath* atmosphere at a fraction of volumetric raymarch cost.
- **Rights note:** Do not store extracted UE4 pak files, sprites, or screenshots in this repo; link only official store/publisher media.
