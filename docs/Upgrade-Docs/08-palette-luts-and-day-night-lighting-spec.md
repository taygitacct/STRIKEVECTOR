# 08 — Palette LUTs & Unified Day/Night Lighting Spec

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md) and [03-post-processing-tiltshift-dof-and-bloom.md](03-post-processing-tiltshift-dof-and-bloom.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D project. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Cross-Game Lighting & Palette Benchmarks

| Game Benchmark | Time / Biome Color Strategy | Key Architectural Takeaway |
| :--- | :--- | :--- |
| ***Pokémon Gold / Silver / Crystal*** | 4 discrete time-of-day bands (**Morning, Day, Evening, Night**) shifting tile palettes systematically | Even simple **4-keyframe palette/light shifts** dramatically elevate place attachment and world life |
| ***Pokémon Red & Blue* (SGB)** | Single Super Game Boy 4-color monochrome-to-tint remap per route/town | Optional **retro LUT filter** delivers instant nostalgia with negligible runtime cost |
| ***Octopath Traveler II*** | Instant Day/Night toggle contrasting **cool directional moonlight** against **warm localized tavern/lantern bounce** | Strong **color-temperature split** (warm practical `2700K–3200K` vs. cool ambient `6500K–9500K`) prevents muddy flat nights |
| ***Sea of Stars*** | Dynamic sun-angle rotation across voxel/pixel architecture driving live shadow direction and spell light pools | Sweeping sun elevation angles make flat 2D facades read like sculpted miniature dioramas |
| ***Fortnite* (Day Sequence)** | Continuous TOD interpolation across sun pitch, sky dome gradient, exponential height fog, and post-exposure | Storing all lighting, fog, and post parameters in **one interpolated preset object** guarantees smooth transitions across biomes |

---

## 2. The Unified `PaletteLut` & Lighting Preset JSON Schema

Drive Three.js directional/hemisphere lights, practical lanterns, fog, bloom ceiling, and optional color-grading LUT weights from **one data-driven JSON preset table**:

```json
{
  "id": "route_night_lantern",
  "biome": "woodland",
  "timeBand": "night",
  "sun": {
    "color": "#89a8e8",
    "intensity": 0.95,
    "azimuthDeg": 225,
    "elevationDeg": 34,
    "castShadow": true
  },
  "hemisphere": {
    "skyColor": "#334d80",
    "groundColor": "#1d2430",
    "intensity": 0.85
  },
  "fog": {
    "type": "FogExp2",
    "color": "#1a243b",
    "density": 0.022
  },
  "practicalLights": {
    "lanternColor": "#ff9e42",
    "lanternIntensityMultiplier": 1.35,
    "emissiveWindowMultiplier": 1.25
  },
  "grading": {
    "exposure": 1.05,
    "contrast": 1.06,
    "saturation": 0.94,
    "lutTexture": "luts/night_cool_warm.png",
    "lutStrength": 0.65,
    "shadowTint": "#182442",
    "highlightTint": "#ffe3b8"
  },
  "bloom": {
    "luminanceThreshold": 1.0,
    "intensity": 0.48
  },
  "readabilityFloor": {
    "minSpriteAmbient": 0.42,
    "playerRimLightIntensity": 0.25
  }
}
```

### Key Guardrail: `readabilityFloor`
Never let night scenes collapse into unreadable black silhouettes. Maintain a minimum ambient floor (`minSpriteAmbient >= 0.40` linear equivalent or subtle unshaded player rim/lantern aura) so pixel sprites always stand clear of muted ground geometry during night exploration and storm events.

---

## 3. Canonical 4-Band Time-of-Day Table (Interpolated Smoothly)

| Time Band | Clock Range (In-Game) | Key Light Color & Pitch | Hemisphere Sky / Ground | Fog Tint & Mood | Lanterns / Windows |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **Morning** | `05:00 – 09:59` | Warm peach `#ffd3a8`, low `22°–32°` | `#8fb8e6` / `#4a5240` | Soft misty gold `#cfd7e3` | Off / dimming (`0.2×`) |
| **Day** | `10:00 – 16:59` | Crisp neutral `#fff6e5`, high `48°–62°` | `#99c9ff` / `#55624a` | Light sky haze `#bfd6ea` | Off (`0.0×`) |
| **Dusk / Evening** | `17:00 – 19:59` | Deep amber `#ff9452`, low `14°–24°` | `#6d5285` / `#3f2f38` | Violet-amber `#5d4661` | Turning on (`0.85×`) |
| **Night** | `20:00 – 04:59` | Cool moon `#89a8e8`, mid `30°–40°` | `#2b416e` / `#1b212e` | Deep indigo `#1a243b` | Full glow (`1.35×`) |

- **Transition Blending:** Smoothly interpolate RGB values in **linear color space** (never raw sRGB bytes — blending sRGB causes muddy desaturated mid-tones!). Interpolate `sun.elevationDeg` along a smooth arc and update shadow camera direction sparingly (`>= 0.5°` delta threshold) to prevent shadow-map shimmer.

---

## 4. Biome & Storm Override Stack (Priority Order)

Rather than authoring `Biomes × TimeBands × Events` as a giant flat matrix, stack **composable overrides**:

1. **Base Layer:** Time-of-Day preset (`morning` / `day` / `dusk` / `night`)
2. **Biome Modifier:** Multiplies saturation, fog density, and ambient hue (e.g., *Swamp* +30% fog density + olive shift; *Snow* +15% hemisphere lift + cool cyan fill; *Dungeon/Cavern* locks sun intensity to `0.15` and relies on practical torches)
3. **Weather / Storm Override:** (*Fortnite* storm-circle lesson) Blends directional light down `-35%`, shifts fog to high-contrast magenta/slate, cranks wind sway uniforms on foliage billboards
4. **Retro / Accessibility LUT (Optional):** User-selectable toggle (`Standard HD-2D`, `Warm Nostalgia`, `Crisp Daylight`, `High-Contrast Night`, `Classic 4-Shade Handheld`)

---

## 5. Practical Lighting Rules for Pixel-Art Dioramas

- **Warm-vs-Cool Separation:** Pair orange/gold torches (`#ff9e42`) against cool blue moon shadows (`#2b416e`) so every building corner and cliff edge pops in depth.
- **Point-Light Budget:** Cap shadow-casting `PointLight`s to **`1–2` nearest** to the player (or **0** in Performance Mode, using baked emissive puddles / additive ground glow decals instead). Limit non-shadow `PointLight`s to `6–8` active pooled lights shuffled smoothly by distance to the camera target.
- **Pixel-Sprite Shading Balance:** For billboard sprites (`MeshStandardMaterial` with `alphaTest: 0.5`), avoid pitch-black side normals when lit from behind — bias billboard normals slightly upward `(0, 0.7, 0.7)` or add subtle emissive ambient lift so sprites stay charming and legible like *Octopath* / *Paper Mario* cards.
- **Tone Mapping Choice:** `THREE.ACESFilmicToneMapping` (exposure `1.0–1.1`) prevents bright magic spells from clipping flat white, while leaving `toneMapped: false` strictly on HDR emissives intended to cross the `1.0` bloom threshold (see [03](03-post-processing-tiltshift-dof-and-bloom.md)).

---

## 6. Sources & Related Guides

- [03 — Post-Processing: Tilt-Shift DoF & Bloom](03-post-processing-tiltshift-dof-and-bloom.md) (bloom clamps, LUT integration, Performance tiers)
- [Octopath Traveler II — Art Direction & Visuals](games/octopath-traveler-ii/art-direction-and-visual-references.md) (canonical HD-2D day/night lighting & lantern bounce)
- [Sea of Stars — Art Direction & Visuals](games/sea-of-stars/art-direction-and-visual-references.md) (dynamic sun-angle sprite lighting)
- [Fortnite — Art Direction & Visuals](games/fortnite/art-direction-and-visual-references.md) (biome lighting presets & storm mood shifts)
- [Pokémon Red — Art Direction & Visuals](games/pokemon-red/art-direction-and-visual-references.md) (Gen 1 / SGB monochrome & tint palettes)
