# Vampire Survivors — Technical and Assets

> Last reviewed: 2026-12-19 | Platform scope: Steam PC/macOS baseline; Unity migration noted. No extracted assets or binaries stored.

## Engine & Runtime History

| Era | Technology | Notes | Confidence |
| :--- | :--- | :--- | :--- |
| Early Access → ~v1.5 (2021–2023) | **Phaser** (HTML5 / JavaScript / Electron desktop wrapper) | Solo-dev rapid iteration; became CPU/GC-bottlenecked at extreme enemy/projectile density and complicated console ports. | `confirmed` / `corroborated` |
| ~v1.6+ (mid-2023–2026) | **Unity** (C#) | Full rewrite for console/mobile parity, smoother frame pacing under thousands of entities/FX, and long-term DLC maintenance. | `corroborated` |

## Official Steam System Requirements

### Windows (`confirmed` via Steam Store)
- **OS:** Windows 10 64-bit
- **Processor:** x64 architecture with SSE2 instruction set support
- **Memory:** 1 GB RAM
- **Graphics:** DX11, DX12 capable
- **Storage:** 2.5 GB (2500 MB) available space

### macOS (`confirmed` via Steam Store)
- **OS:** macOS 10.14 (Mojave) or later
- **Processor:** Apple Silicon or Intel x64
- **Graphics:** Metal capable

## Save Data & File Locations (`corroborated`)

- **Save filename:** `SaveData.sav`
- **Steam (Windows):** `C:\Program Files (x86)\Steam\userdata\[STEAM ID]\1794680\remote`
- **Epic Games Store (Windows):** `C:\Users\[USERNAME]\AppData\Roaming\Vampire_Survivors_EGS\[Unique ID]`
- **Xbox App (PC Game Pass):** Encrypted under WindowsApps / SystemAppData `wgs` directories.
- **Multi-save support:** Patch v1.15 added multiple save slots (`confirmed` via Steam News summary).
- **Cloud Cross-Save:** Manual push/load via free poncle account (Steam, EGS, Xbox, Switch, Android, iOS excluding Apple Arcade); PlayStation remains restricted (`corroborated`).

## Performance & Entity-Budget Patterns

- **Hard 500-enemy screen cap:** Caps simulation + collision pair count regardless of Curse/Charm values (`corroborated`).
- **Gem/pickup consolidation:** When ground XP drops climb too high, engines like *Vampire Survivors* merge off-screen or excess gems into higher-value red/green gems to avoid O(N) pickup entity blowup (`community-reported`).
- **Audio polyphony throttling:** Rapid simultaneous gem pickups and hit sounds scale pitch sequentially rather than stacking unconstrained distortion.

## Direct Application to Our HD-2D Pipeline (`Three.js + PixiJS v8`)

1. **Nearest-Neighbor Crispness:** Use `THREE.NearestFilter` + `generateMipmaps = false` (`hd2d-pokemon-research-and-architecture.md` §5.2) so dense pixel swarms never shimmer or blur.
2. **Alpha Cutout Over Alpha Blending:** Use `alphaTest: 0.5, transparent: false` on opaque billboarded enemies so 500 overlapping sprites write cleanly to the Z-buffer with zero sorting flicker.
3. **Instancing & Particle Budgeting:** For 500+ enemies and hundreds of projectiles/XP gems, prefer `THREE.InstancedMesh` (for 3D scene) or PixiJS v8 `ParticleContainer` (for flat HUD/VFX layer) over 500 individual draw-call meshes.
4. **Selective HDR Bloom Threshold:** Keep diffuse ground and swarm sprites `< 1.0` luminance, pushing only evolved projectiles, lightning, fire, and chest bursts above `1.0` (`toneMapped: false` in `03-post-processing-tiltshift-dof-and-bloom.md`) so chaos pops cleanly without washing out the screen.
5. **HUD Isolation:** Render timer, XP bar, weapon/passive slots, and level-up draft cards in **PixiJS v8** *after* `composer.render(dt)` so Tilt-Shift DoF never blurs combat counters.

## Gaps

- Exact Unity version string used in current 2026 Steam builds (`unknown`).
- Exact serialized JSON/encryption schema of modern Unity `SaveData.sav` (`unknown` — do not attempt reverse-engineering copyrighted files).
- Exact GC/draw-call telemetry across Switch vs. PS5 vs. Steam Deck (`unknown`).
