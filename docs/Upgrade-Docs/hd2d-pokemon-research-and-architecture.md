# Game Research & HD-2D Technical Reference

> **Purpose:** Consolidated research catalog, architectural patterns, VFX/lighting repositories, and starter implementation templates to directly upgrade our HTML5 pixel-art RPG project (PixiJS v8 + Three.js HD-2D hybrid).

---

## Research Goals & Target Games

### Primary Games to Research
* **Vampire Survivors** — Escalating wave pacing, dopamine-driven feedback loops, screen-clearing particle density, weapon evolution synergies, and readable low-res chaos.
* **Fortnite** *(Collect extra screenshots and media resources)* — Visual readability at distance, vibrant color grading, atmospheric lighting/skyboxes, UI clarity, storm/zone boundary VFX, and environmental storytelling.
* **Pokémon Red** — Core monster-catching progression, Kanto pacing, encounter tables, HM obstacle gating, and classic 8-bit loop structure.
* **Pokémon Blue** — Version-exclusive encounter balancing, trade/evolution incentives, and foundational RPG state flags.

### Project Research Notes
* **Core Focus:** Synthesizing an **HD-2D pixel-art RPG hybrid** (Three.js 3D world + PixiJS v8 HUD) combining *Pokémon Red/Blue*'s grid exploration, 256-weight encounter tables, HM/badge gating, and bitfield state flags with *Vampire Survivors*' auto-fire wave escalation, 6+6 evolution synergies, and 500-entity readability, framed by *Fortnite*'s vibrant color grading, Day Sequence skybox lighting, UI clarity, and Storm boundary VFX.
* **New Sourced Dossiers & JSON Datasets (added 2026-12-19):**
  * [Vampire Survivors](games/vampire-survivors/README.md) — [JSON dataset](games/vampire-survivors/data/vampire-survivors-dataset.json)
  * [Fortnite (extended media pack)](games/fortnite/README.md) — [JSON dataset](games/fortnite/data/fortnite-dataset.json)
  * [Pokémon Red](games/pokemon-red/README.md) — [JSON dataset](games/pokemon-red/data/pokemon-red-dataset.json)
  * [Pokémon Blue](games/pokemon-blue/README.md) — [JSON dataset](games/pokemon-blue/data/pokemon-blue-dataset.json)
* **Mechanics / Features to Adapt:**
  * *Vampire Survivors:* 500-enemy cap, pickup consolidation, Curse (4-axis) vs. Charm (2-axis), deterministic `Max Weapon + Catalyst + 10:00 Chest` evolution matrix, Gold Fever accelerating decay, Reaper hard-clock (`Level × 655,350`).
  * *Fortnite:* Multi-phase shrinking Storm (`3×` Storm Sickness), minimap safe-zone path vector, white→yellow→red timer escalation, non-black `HemisphereLight` twilight fill, Performance vs. Cinematic rendering presets.
  * *Pokémon Red & Blue:* 256-byte step + 10-slot `[51,51,39,25,25,25,13,13,11,3]` encounter roller, HM+Badge dual-gate puzzles, persistent `EventFlagStore` bitfield, single-codebase dual-edition JSON overrides.
* **Visual / Media References to Gather:** Direct canonical slugs on `fortnite.com/news`, `unrealengine.com/en-US/tech-blog`, and ArtStation storm-wall / Day Sequence shader portfolios (logged in `games/fortnite/research-questions.md`).
* **Action Items:** Wire `01-tiled-json-to-3d-map-loader.md` + `02-sprite-sheet-animation-and-facing.md` + `03-post-processing-tiltshift-dof-and-bloom.md` into Milestone 1 greybox with JSON encounter/wave/lighting presets from the four new datasets.

---

## 1. Open-Source Pokémon Remake & Framework Repositories

### 1.1 Godot Engine Projects (GDScript)
* **[SlayHorizon/pokemon-fireleaf-godot](https://github.com/SlayHorizon/pokemon-fireleaf-godot)** — MIT-licensed remake of FireRed and LeafGreen built in Godot 4.4.1. Features a clean modular breakdown of overworld map warpers, tall grass triggers, global state autoloads, and item systems.
* **[blakeccross/Pokemon-Firered-Remake](https://github.com/blakeccross/Pokemon-Firered-Remake)** — Godot 4 recreation of FireRed/LeafGreen designed with reusable framework architecture (event and micro-quest handling).
* **[Eyefyre/PokemonGodot](https://github.com/Eyefyre/PokemonGodot)** — Godot recreation of Kanto (Yellow/Red overworld) useful for studying grid-based movement, tilemaps, and building transitions.
* **[TheRayquaza/Pokemon_Bleu_Eau](https://github.com/TheRayquaza/Pokemon_Bleu_Eau)** — Archived Godot GDScript implementation of Pokémon FireRed/Blue mechanics.

### 1.2 Unity & C# Projects
* **[CelestialAmber/Pokemon-Red-Unity](https://github.com/CelestialAmber/Pokemon-Red-Unity)** — Unity remake of Pokémon Red built using `pokered` disassembly logic and Dragonfly Cave encounter tables as structural references.
* **[PokemonUnity](https://github.com/PokemonUnity)** — Modular open-source C# framework and collection of repositories for building Pokémon-style RPGs in Unity, covering battle engines, monster data schemas, and overworld state.

### 1.3 Web & Python Projects
* **[ViktorHek/vikimon](https://github.com/ViktorHek/vikimon)** — Browser-based remake of Pokémon Red/Blue written from scratch in JavaScript (React) using CSS and SVG without a traditional game engine.
* **[dhirennjaypal/pokemon-pyred](https://github.com/dhirennjaypal/pokemon-pyred)** — Python 3 / Pygame FireRed remake featuring TMX map loading (`pytmx`/`pyscroll`), NPC scripting, dialog/choice boxes, and JSON/file save states.

### 1.4 RPG Maker / Ruby Framework Projects
* **[zeak6464/Fire-Red](https://github.com/zeak6464/Fire-Red)** — Work-in-progress FireRed recreation built on Pokémon Essentials v21 (Ruby/RGSS), incorporating expanded Gen 1–9 battle systems and sprite/cry integrations.
* **[Maruno17/pokemon-essentials](https://github.com/Maruno17/pokemon-essentials)** — Core open-source script repository for Pokémon Essentials (with extracted `.rb` files), useful for studying battle state machines, trainer AI, and data schemas.

### Notes — Gameplay & Data Architecture
* **Systems to Inspect:**
* **Code / Data Schemas to Salvage:**

---

## 2. HTML5, PixiJS & TypeScript RPG References

### 2.1 Overworld & RPG Architecture
* **[volodalexey/simple-html5-pokemon-game](https://github.com/volodalexey/simple-html5-pokemon-game)** — Built with PixiJS and TypeScript, using Tiled Map Editor (`src-tiled`), TexturePacker (`src-texture`), GSAP for screen transitions, and Howler.js for audio. Ideal reference for structuring PixiJS containers, tile collisions, and scene transitions.
* **[beater-studios/pokemmo](https://github.com/beater-studios/pokemmo)** — TypeScript + Pixi.js 2D monster-tamer RPG with client/server architecture, map instances, and real-time player movement.
* **[FullScreenShenanigans/FullScreenPokemon](https://github.com/FullScreenShenanigans/FullScreenPokemon)** — Complete, modular TypeScript HTML5 remake of Pokémon Red/Blue built on the `EightBittr` engine (decoupled maps, menus, input piping, and object factories).
* **[devshareacademy/monster-tamer](https://github.com/devshareacademy/monster-tamer)** — Complete HTML5 monster-tamer RPG in JavaScript (Phaser 3) with clean JSON-driven data schemas, NPC line-of-sight detection, event zone triggers, and UI state machines.

### 2.2 Battle Engines & Data Schemas
* **[pkmn/ps](https://github.com/pkmn/ps)** — Modularized TypeScript packages (`@pkmn/sim`, `@pkmn/dex`, `@pkmn/types`) extracted from `smogon/pokemon-showdown`. Provides complete, typed JSON data for every species, move, ability, item, and type chart.
* **[pkmn/engine](https://github.com/pkmn/engine)** — Minimal, high-speed Gen 1–2 battle engine compiled to WebAssembly with a TypeScript driver (`@pkmn/engine`) and raw JSON dumps in `src/data`.
* **[mattbruv/pokered.ts](https://github.com/mattbruv/pokered.ts)** — Faithful TypeScript implementation of Pokémon Red mechanics for comparing exact Gen 1 state transitions and formulas.

### 2.3 Procedural Rendering, Testing & Tooling Upgrades
* **[levy-street/pokemon-claude-red](https://github.com/levy-street/pokemon-claude-red)** — Browser-based Pokémon Red rebuild featuring two standout tooling concepts:
  * **Headless Fuzz Testing (`tools/headless.js` & `tools/fuzzbattle.js`)** — Runs the game loop in Node without a browser to walk maps, trigger NPC dialogue, and simulate thousands of battles to catch soft-locks.
  * **Disassembly Data Converters (`tools/convert_maps.js`, `convert_data.js`)** — Parses map, warp, trainer, and encounter definitions into clean JavaScript modules.

### 2.4 High-Impact Patterns for PixiJS v8 Pixel-Art RPGs
* **Crisp Pixel Rendering:** Set `TextureSource.defaultOptions.scaleMode = 'nearest'` globally and enable `roundPixels: true` on the renderer/containers so tile seams and sub-pixel camera movement never shimmer or blur.
* **Decoupled Battle State Machine:** Keep combat math in pure TypeScript emitting an event queue (`DAMAGE_DEALT`, `STAT_CHANGED`, `FAINTED`) so the PixiJS battle scene consumes and animates events sequentially.
* **Data-Driven Maps & Event Triggers:** Export Tiled maps as JSON with separate layers for `Ground`, `Fringe` (above player), `Collision`, and an `Objects` layer for warps, signs, tall grass encounter zones, and NPC patrol paths.
* **2D Lighting & Atmosphere:** Use PixiJS v8 `RenderTexture` layers with `ADD` or `MULTIPLY` blend modes (or custom GLSL filters) for day/night color grading, cave flash-radius masking, and glowing battle particles.

### Notes — HTML5 / PixiJS v8 Upgrades
* **Selected Repos to Clone:**
* **Refactoring Targets:**

---

## 3. 2D Lighting, Shaders, Atmosphere & Particle VFX (PixiJS v8)

### 3.1 2D Lighting, Shadows & Global Illumination
* **[dobrado76/pixi-lights-and-shadows](https://github.com/dobrado76/pixi-lights-and-shadows)** — 2.5D lighting and shadow pipeline for PixiJS (TypeScript + GLSL). Supports simultaneous point, spot, and directional lights, normal-mapped sprite surface relief, unified occluder shadow maps, and shaped light masks.
* **[pixijs-userland/lights](https://github.com/pixijs-userland/lights)** — Classic deferred-shading normal-map lighting plugin for PixiJS; clean GLSL shader reference for porting into a PixiJS v8 custom `Filter`.
* **[TarVK/pixi-shadows](https://github.com/TarVK/pixi-shadows)** — 2D dynamic shadow-casting library computing visibility polygons and soft shadow falloff around obstacles.
* **[Yaazarai/RadianceCascades](https://github.com/Yaazarai/RadianceCascades)** & **[Hybrid46/RadianceCascade2DGlobalIllumination](https://github.com/Hybrid46/RadianceCascade2DGlobalIllumination)** — Reference GLSL implementations of 2D Radiance Cascades global illumination using Jump Flood Algorithm (JFA) distance fields and multi-cascade raymarching for multi-bounce colored light and soft shadows.

### 3.2 Filters, Fog, Glow & Atmospheric Shaders
* **[pixijs/filters](https://github.com/pixijs/filters)** — Official filter collection maintained for PixiJS v8:
  * `GodrayFilter` — Animated volumetric sunbeams through forest canopies or cave openings.
  * `AdvancedBloomFilter` & `GlowFilter` — Selective HDR-style glow for fire attacks, crystals, and UI highlights.
  * `SimpleLightmapFilter` & `ColorMapFilter` — Ambient day/dusk/night color grading and 2D lightmap blending.
  * `ReflectionFilter` & `ShockwaveFilter` — Real-time water reflections and radial distortion impact waves.
  * `SimplexNoiseFilter` — Procedural noise base for drifting mist, heat haze, and underwater distortion.

### 3.3 Fire, Smoke, Weather & Battle VFX Particles
* **[spd789562/pixi-v8-particle-emitter](https://github.com/spd789562/pixi-v8-particle-emitter)** — PixiJS v8 rewrite of `@pixi/particle-emitter` built on v8's `ParticleContainer`, including a live browser editor and configs for flames, smoke, sparks, rain, snow, bubbles, and explosions.
* **[azakhary/nixie-fx](https://github.com/azakhary/nixie-fx)** — Open-source particle and VFX runtime with a CLI workflow for PixiJS 2D games supporting multi-layered fire, smoke, and ember bundles.

### 3.4 Pixel-Art + VFX Architecture Tips
* Render lighting/fog at half or native pixel resolution into a `RenderTexture` with `scaleMode: 'nearest'` (or bilinear for smooth light gradients) so shadows and fog blend naturally with the pixel grid.
* Use `Filter.from()` in PixiJS v8 to combine day/night LUT tinting, scrolling noise fog, and bloom in a single full-screen post-processing pass.

### Notes — 2D Shaders & VFX
* **Effects to Prototype:**
* **Performance / Resolution Constraints:**

---

## 4. 2.5D & 3D WebGL/WebGPU Repositories (HD-2D Pipeline)

### 4.1 PixiJS 2.5D & 3D Extensions
* **[pixijs/3d (Pixi3D)](https://github.com/pixijs/3d)** — Official 3D rendering extension for PixiJS (3D perspective camera, PBR materials, dynamic directional/point/spot lights, IBL, depth fog, and `BloomEffect`/`SsaoEffect`/`FxaaEffect`). *(Check version compatibility if pairing with PixiJS v8, or use Three.js + PixiJS v8 on a shared WebGL context).*
* **[dobrado76/pixi-lights-and-shadows](https://github.com/dobrado76/pixi-lights-and-shadows)** — TypeScript/GLSL 2.5D lighting and shadow engine featuring multi-pass lights, PBR normal-map surface relief, and environment reflections.

### 4.2 2.5D Pixel Art + 3D Hybrid Frameworks
* **[spearwolf/twopoint5d](https://github.com/spearwolf/twopoint5d)** — TypeScript 2.5D real-time graphics library built on Three.js (WebGL2 & WebGPU) for instanced pixel-art sprites, billboards, texture atlases, parallax, and Tiled maps in 3D space.
* **[Jiaquarium/unity-URP-2.5D-lit-shader](https://github.com/Jiaquarium/unity-URP-2.5D-lit-shader)** — Reference HLSL vertex depth-offset math (`LitForwardPass.hlsl`) solving tilted 2D pixel sprite clipping into 3D floors/walls while casting and receiving real 3D shadows.
* **[pmndrs/postprocessing](https://github.com/pmndrs/postprocessing)** — Post-processing stack for Three.js providing tilt-shift `DepthOfFieldEffect`, `ToneMappingEffect` (ACES Filmic), selective `BloomEffect`, and `VignetteEffect`.

### 4.3 Volumetric Fire, Smoke & Fluid Simulations
* **[dgreenheck/threejs-fire-pro](https://github.com/dgreenheck/threejs-fire-pro)** — Real-time GPU volumetric fire, smoke, and explosion solver with a visual browser editor simulating temperature, fuel, vorticity, and smoke density around 3D colliders (exports JSON configs).
* **[typeWolffo/THREE.Fire](https://github.com/typeWolffo/THREE.Fire)** — TypeScript raymarched volumetric fire shader supporting both WebGL (GLSL) and WebGPU (TSL).
* **[mattatz/THREE.Fire](https://github.com/mattatz/THREE.Fire)** — Lightweight GLSL raymarching volumetric fire shader driven by 3D simplex noise (`webgl-noise`).
* **[SqrtPapere/SmokeGL](https://github.com/SqrtPapere/SmokeGL)** — WebGL smoke and flame particle system reference demonstrating soft particle depth blending and volumetric billboarding.

### Notes — 3D / HD-2D Upgrades
* **3D Features to Adopt:**
* **Offline Baked Assets vs. Real-Time Shaders:**

---

## 5. Chosen HD-2D Architecture: Three.js 3D World + PixiJS v8 HUD

### 5.1 Shared WebGL2 Canvas Pipeline
Both engines render to the exact same `<canvas>` element in a single `requestAnimationFrame` loop:
1. **3D Pass (Three.js):** Renders 3D terrain, buildings, dynamic 3D shadows, exponential/height fog, post-processing (DoF + Bloom), and billboarded pixel-art characters.
2. **State Reset & 2D Pass (PixiJS v8):** Calls `pixiRenderer.resetState()` and renders crisp pixel-art HUD, battle UI, and dialogue boxes directly on top (`clearBeforeRender: false`).

### 5.2 Solving the 4 Core HD-2D Visual Hurdles

| HD-2D Challenge | Solution in Three.js / GLSL |
| :--- | :--- |
| **1. Blurry Pixel Textures** | Set `texture.magFilter = THREE.NearestFilter`, `texture.minFilter = THREE.NearestFilter`, and `texture.generateMipmaps = false` on every sprite and tile texture. |
| **2. Transparent Pixels Blocking Depth** | Avoid standard alpha blending (`transparent: true`) on opaque pixel sprites; use **alpha cutout** (`alphaTest: 0.5`, `transparent: false`) so sprites write cleanly to the Z-buffer. |
| **3. Sprites Clipping Into Floors/Walls** | Use cylindrical Y-axis billboarding (`Math.atan2(dx, dz)`) and shift geometry pivot to bottom-center (`geometry.translate(0, height * 0.5, 0)`). Add a small `polygonOffset` or vertex Z-bias on slopes/stairs. |
| **4. Flat Sprites Ignoring 3D Shadows** | Use `MeshStandardMaterial` with `castShadow = true` and `receiveShadow = true`, and assign a `customDepthMaterial` (`MeshDepthMaterial` with `alphaTest: 0.5`) so directional lights cast character-shaped silhouettes. |

### 5.3 Built-In 3D Atmosphere Upgrades
* **Exponential Distance Fog:** `scene.fog = new THREE.FogExp2(0x16213e, 0.042)` fades distant cliffs and forest routes into atmospheric haze.
* **Height-Based Ground Mist:** Inject GLSL into terrain `onBeforeCompile` to blend low-lying fog based on world `vWorldPosition.y` inside valleys and riverbeds.
* **Tilt-Shift Miniature Camera:** Use a narrow FOV (`30°–35°`) pulled back (`cameraOffset = (0, 7.5, 11.5)`) paired with `DepthOfFieldEffect` from `pmndrs/postprocessing`.
* **Dynamic 3D Fire & Torches:** Pair a flickering `THREE.PointLight` with an emissive pixel-art flame billboard or `THREE.Fire` volume.

### Notes — Architecture Decisions
* **Target Resolution / Aspect Ratio:**
* **Camera Angle & FOV Tuning:**
* **HUD Layout Plan:**

---

## 6. Runnable HD-2D Starter Template (Three.js + PixiJS v8)

### Installation
```bash
npm install three pixi.js
npm install -D @types/three
```

### 6.1 `index.html`
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>HD-2D Starter (Three.js + PixiJS v8)</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; overflow: hidden; background: #0d1117; }
      canvas { display: block; width: 100vw; height: 100vh; image-rendering: pixelated; }
    </style>
  </head>
  <body>
    <canvas id="game-canvas"></canvas>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

### 6.2 `src/pixelTextures.ts`
```typescript
import * as THREE from 'three';

/** Creates a crisp nearest-neighbor Three.js texture from a pixel grid string array */
export function createPixelTexture(
  rows: string[],
  palette: Record<string, string>,
  scale = 1
): THREE.CanvasTexture {
  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;

  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const key = rows[y][x];
      const color = palette[key];
      if (!color) continue; // Transparent pixel
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStarterTextures() {
  // 16x16 Hero Character Sprite (transparent background '.')
  const heroTex = createPixelTexture(
    [
      '.....RRRRRR.....',
      '....RRRRRRRR....',
      '....RRRRWWWW....',
      '....SSSSSSSS....',
      '....SBBSSBBS....',
      '....SSSSSSSS....',
      '.....SSSSSS.....',
      '...BBBBBBBBBB...',
      '..BBBBWWWWBBBB..',
      '..SSBBBBBBBBSS..',
      '..SSBBBBBBBBSS..',
      '....DDDDDDDD....',
      '....DDD..DDD....',
      '....DDD..DDD....',
      '...KKKK..KKKK...',
      '...KKKK..KKKK...',
    ],
    {
      R: '#d9383a', // Cap
      W: '#f4f6f8', // White trim
      S: '#f1c27d', // Skin
      B: '#2563eb', // Jacket / Eyes
      D: '#1e293b', // Pants
      K: '#451a03', // Boots
    }
  );

  // 8x8 Pixel Torch / Campfire Flame
  const flameTex = createPixelTexture(
    [
      '...YY...',
      '..YYYY..',
      '.YYWWYY.',
      '.YOOWOY.',
      'YOOOWOOY',
      'ROOOWOOR',
      '.ROOOOR.',
      '..RRRR..',
    ],
    {
      W: '#ffffff',
      Y: '#fde047',
      O: '#f97316',
      R: '#dc2626',
    }
  );

  // 16x16 Tiled Grass Ground Texture
  const grassTex = createPixelTexture(
    [
      'GGGGGGGGGGGGGGGG',
      'GGGLGGGGGGGGLGGG',
      'GGGGGGGGGGGGGGGG',
      'GGGGGGGGDGGGGGGG',
      'GGGGGGGGGGGGGGGG',
      'GGLGGGGGGGGGGGGL',
      'GGGGGGGGGGGGGGGG',
      'GGGGGGGLGGGGGGGG',
      'GGGGGGGGGGGGDGGG',
      'GGGGGGGGGGGGGGGG',
      'GGGDGGGGGGGGGGGG',
      'GGGGGGGGGGGLGGGG',
      'GGGGGGGGGGGGGGGG',
      'GGGGGLGGGGGGGGGG',
      'GGGGGGGGGGGGGGGG',
      'GGGGGGGGGGGGDGGG',
    ],
    {
      G: '#3f7d44',
      L: '#529e58',
      D: '#2f6133',
    }
  );
  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(24, 24);

  return { heroTex, flameTex, grassTex };
}
```

### 6.3 `src/hd2dBillboard.ts`
```typescript
import * as THREE from 'three';

export interface BillboardOptions {
  texture: THREE.Texture;
  width: number;
  height: number;
  emissive?: boolean;
}

export function createPixelBillboard(opts: BillboardOptions): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(opts.width, opts.height);
  // Shift pivot to bottom-center (0, 0, 0) so sprite stands cleanly on terrain
  geometry.translate(0, opts.height * 0.5, 0);

  const material = opts.emissive
    ? new THREE.MeshBasicMaterial({
        map: opts.texture,
        alphaTest: 0.5,
        transparent: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshStandardMaterial({
        map: opts.texture,
        alphaTest: 0.5,
        transparent: false, // Prevents 3D depth-sorting glitches
        roughness: 0.85,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = !opts.emissive;
  mesh.receiveShadow = !opts.emissive;

  // Custom depth material ensures 3D directional shadows match the pixel silhouette
  if (!opts.emissive) {
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: opts.texture,
      alphaTest: 0.5,
    });
  }

  return mesh;
}

/** Keeps a billboard facing the camera on the Y-axis without tilting into the floor */
export function faceCameraCylindrical(mesh: THREE.Object3D, camera: THREE.Camera) {
  const dx = camera.position.x - mesh.position.x;
  const dz = camera.position.z - mesh.position.z;
  mesh.rotation.y = Math.atan2(dx, dz);
}
```

### 6.4 `src/main.ts`
```typescript
import * as THREE from 'three';
import * as PIXI from 'pixi.js';
import { createStarterTextures } from './pixelTextures';
import { createPixelBillboard, faceCameraCylindrical } from './hd2dBillboard';

async function bootstrap() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

  // =========================================================================
  // 1. THREE.JS 3D WORLD SETUP (Terrain, Lighting, Fog, Shadows)
  // =========================================================================
  const threeRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // Keep crisp edges for pixel textures
    powerPreference: 'high-performance',
  });
  threeRenderer.setSize(window.innerWidth, window.innerHeight);
  threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  threeRenderer.shadowMap.enabled = true;
  threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
  threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  threeRenderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const skyFogColor = 0x16213e;
  scene.background = new THREE.Color(skyFogColor);
  // Exponential distance fog for instant HD-2D atmospheric depth
  scene.fog = new THREE.FogExp2(skyFogColor, 0.042);

  // HD-2D Angled Diorama Camera (low FOV + pulled back = miniature tilt-shift feel)
  const camera = new THREE.PerspectiveCamera(
    32,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  const cameraOffset = new THREE.Vector3(0, 7.5, 11.5);

  // Ambient + Hemisphere fill light
  const hemiLight = new THREE.HemisphereLight(0x8ecae6, 0x283618, 0.65);
  scene.add(hemiLight);

  // Directional Sun Light casting crisp soft shadows
  const sunLight = new THREE.DirectionalLight(0xfff1d0, 2.0);
  sunLight.position.set(10, 16, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 45;
  const d = 14;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Build 3D Terrain & Elevated Cliff Blocks
  const { heroTex, flameTex, grassTex } = createStarterTextures();

  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.9,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Elevated 3D Cliff / Ruin Blocks to demonstrate 3D elevation & shadow casting
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.85 });
  const cliffPositions = [
    { x: -4, y: 0.75, z: -3, w: 3, h: 1.5, d: 3 },
    { x: 4.5, y: 1.0, z: -4, w: 4, h: 2.0, d: 2.5 },
    { x: 0, y: 0.4, z: -6.5, w: 6, h: 0.8, d: 2 },
  ];
  for (const c of cliffPositions) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), cliffMat);
    block.position.set(c.x, c.y, c.z);
    block.castShadow = true;
    block.receiveShadow = true;
    scene.add(block);
  }

  // Player Pixel Billboard
  const player = createPixelBillboard({
    texture: heroTex,
    width: 1.25,
    height: 1.25,
  });
  player.position.set(0, 0, 1);
  scene.add(player);

  // Flickering 3D Torch / Campfire + Dynamic Point Light
  const torchPos = new THREE.Vector3(2.4, 0, 0.5);
  const torchBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21 })
  );
  torchBase.position.set(torchPos.x, 0.3, torchPos.z);
  torchBase.castShadow = true;
  scene.add(torchBase);

  const flameBillboard = createPixelBillboard({
    texture: flameTex,
    width: 0.7,
    height: 0.7,
    emissive: true,
  });
  flameBillboard.position.set(torchPos.x, 0.55, torchPos.z);
  scene.add(flameBillboard);

  const fireLight = new THREE.PointLight(0xff7b00, 5.5, 9, 1.5);
  fireLight.position.set(torchPos.x, 1.2, torchPos.z);
  fireLight.castShadow = true;
  scene.add(fireLight);

  // =========================================================================
  // 2. PIXIJS V8 2D HUD OVERLAY (Sharing the same WebGL2 context)
  // =========================================================================
  PIXI.TextureSource.defaultOptions.scaleMode = 'nearest';

  const pixiRenderer = new PIXI.WebGLRenderer();
  await pixiRenderer.init({
    context: threeRenderer.getContext() as WebGL2RenderingContext,
    width: window.innerWidth,
    height: window.innerHeight,
    clearBeforeRender: false, // Critical: preserve Three.js 3D frame underneath!
    roundPixels: true,
  });

  const hudStage = new PIXI.Container();

  // Retro Pixel Dialog / Status Box
  const hudBox = new PIXI.Graphics()
    .roundRect(20, 20, 320, 76, 6)
    .fill({ color: 0x0f172a, alpha: 0.85 })
    .stroke({ width: 3, color: 0xe2e8f0 });
  hudStage.addChild(hudBox);

  const titleText = new PIXI.Text({
    text: 'ROUTE 01 — TWILIGHT WOODS',
    style: {
      fontFamily: 'monospace',
      fontSize: 15,
      fontWeight: 'bold',
      fill: '#fde047',
    },
  });
  titleText.position.set(34, 32);

  const subText = new PIXI.Text({
    text: 'Move: WASD / Arrows | 3D + Pixi v8',
    style: {
      fontFamily: 'monospace',
      fontSize: 13,
      fill: '#f8fafc',
    },
  });
  subText.position.set(34, 58);
  hudStage.addChild(titleText, subText);

  // =========================================================================
  // 3. INPUT & UNIFIED RENDER LOOP
  // =========================================================================
  const keys = new Set<string>();
  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    threeRenderer.setSize(window.innerWidth, window.innerHeight);
    pixiRenderer.resize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();

  function animate() {
    const dt = clock.getDelta();
    const elapsed = clock.elapsedTime;

    // Player Movement on XZ Plane
    const speed = 5.0 * dt;
    if (keys.has('w') || keys.has('arrowup')) player.position.z -= speed;
    if (keys.has('s') || keys.has('arrowdown')) player.position.z += speed;
    if (keys.has('a') || keys.has('arrowleft')) player.position.x -= speed;
    if (keys.has('d') || keys.has('arrowright')) player.position.x += speed;

    // Smoothly follow player with HD-2D camera
    const targetCamPos = player.position.clone().add(cameraOffset);
    camera.position.lerp(targetCamPos, 8 * dt);
    camera.lookAt(player.position.x, player.position.y + 0.6, player.position.z);

    // Orient pixel billboards toward camera
    faceCameraCylindrical(player, camera);
    faceCameraCylindrical(flameBillboard, camera);

    // Organic torch flicker
    fireLight.intensity = 5.0 + Math.sin(elapsed * 14) * 0.7 + Math.cos(elapsed * 23) * 0.4;
    flameBillboard.scale.y = 0.95 + Math.sin(elapsed * 18) * 0.1;

    // PASS 1: Render Three.js 3D Scene
    threeRenderer.resetState();
    threeRenderer.render(scene, camera);

    // PASS 2: Render PixiJS v8 2D HUD on top
    pixiRenderer.resetState();
    pixiRenderer.render({ container: hudStage });

    requestAnimationFrame(animate);
  }

  animate();
}

bootstrap();
```

---

## General Scratchpad & Implementation Log

* **Date / Milestone:** 2026-12-19 — Completed all 8 recommended HD-2D research tracks (guides `04`–`10` + 4 benchmark game dossiers), expanding the catalog from 36 → 40 game folders.
* **Completed Upgrades:**
  * Created 4 initial HD-2D target game folders (+ `research-questions.md` + `data/*.json`): *Vampire Survivors*, *Fortnite*, *Pokémon Red*, and *Pokémon Blue* (catalog 32 → 36).
  * Filled Vampire Survivors gaps: all 8 DLC release dates (2022–2026, free/paid), v1.14 online co-op (2025-10-31) + v1.15 polish (2026-06), complete 22 Arcanas (`0`–`XXI`, confirming *XIX – Heart of Fire*), and *Mad Forest*/*Inlaid Library* timelines ([wave-and-arcana-tables.md](games/vampire-survivors/wave-and-arcana-tables.md)).
  * Built Kanto route-by-route *Red* vs. *Blue* encounter tables (Routes 1–25 + major dungeons) in [kanto-encounter-tables.md](games/pokemon-red/kanto-encounter-tables.md) and [kanto-encounter-tables.json](games/pokemon-red/data/kanto-encounter-tables.json).
  * Expanded `01` (chunk batching, texture bleeding, cross-game Tiled layers, stairs/one-way ledges), `02` (instanced UV animation for 500 entities, zero-alloc camera basis, hysteresis, grass depth masking), and `03` (DoF halo fixes, tiered bloom budgets, Performance Mode presets, SGB/biome LUTs, WebGL2 state-leak pitfalls).
  * Authored 7 new numbered HD-2D engineering guides:
    * [04 — Adaptive Audio & Polyphony Throttling](04-adaptive-audio-and-polyphony-throttling.md)
    * [05 — HD-2D Camera Choreography & Battle Transitions](05-hd2d-camera-choreography-and-battle-transitions.md)
    * [06 — Spatial Partitioning & Fixed-Timestep Simulation](06-spatial-partitioning-and-fixed-timestep-sim.md)
    * [07 — Enemy AI, Swarm Steering & Boss Telegraphs](07-enemy-ai-swarm-steering-and-boss-telegraphs.md)
    * [08 — Palette LUTs & Unified Day/Night Lighting Spec](08-palette-luts-and-day-night-lighting-spec.md)
    * [09 — Pixel-Art UI, HUD & Dialog Architecture (PixiJS v8)](09-pixel-ui-hud-and-dialog-architecture.md)
    * [10 — Save Migrations, Checksums & Headless Fuzz Testing](10-save-migrations-checksums-and-fuzz-testing.md)
  * Added 4 new HD-2D/arena benchmark dossiers (catalog 36 → 40, each with 8 required pages + `research-questions.md` + `data/*.json`): [Octopath Traveler II](games/octopath-traveler-ii/README.md), [Sea of Stars](games/sea-of-stars/README.md), [Halls of Torment](games/halls-of-torment/README.md), and [Brotato](games/brotato/README.md).
  * Updated `Games-Research.txt`, `RESEARCH-PLAN.md`, and `AGENTS.md` to track all 40 folders.
* **Bugs / Edge Cases Encountered:** Corrected Reaper HP constant (`655,350 = 0xFFFF × 10`). Caught and excluded inaccurate Gen 1 encounter claims (*Mankey* on Route 4, *Meowth* in Red on Route 7) and reconciled *Route 22* Nidoran♂/♀ 40%/5% swap. Flagged `waterMat` no-op UV offset & shared `Texture.offset` traps in `01`/`02`.
* **Next Steps:** Ready to hand off to your separate HD-2D game codebase; optional deep-dives remain open per each dossier's `research-questions.md`.

---

## Research Tracks Index (Completed 2026-12-19)

1. **Audio & Adaptive Music Architecture:** Completed in [04-adaptive-audio-and-polyphony-throttling.md](04-adaptive-audio-and-polyphony-throttling.md).
2. **HD-2D Camera Choreography & Battle Transitions:** Completed in [05-hd2d-camera-choreography-and-battle-transitions.md](05-hd2d-camera-choreography-and-battle-transitions.md).
3. **2D Spatial Partitioning & Fixed-Timestep Simulation:** Completed in [06-spatial-partitioning-and-fixed-timestep-sim.md](06-spatial-partitioning-and-fixed-timestep-sim.md).
4. **Enemy AI & Swarm Flow-Fields / Steering:** Completed in [07-enemy-ai-swarm-steering-and-boss-telegraphs.md](07-enemy-ai-swarm-steering-and-boss-telegraphs.md).
5. **Procedural Palette & Day/Night Transition Benchmarks:** Completed in [08-palette-luts-and-day-night-lighting-spec.md](08-palette-luts-and-day-night-lighting-spec.md).
6. **Pixel-Art UI/HUD & Dialog System Patterns (PixiJS v8):** Completed in [09-pixel-ui-hud-and-dialog-architecture.md](09-pixel-ui-hud-and-dialog-architecture.md).
7. **Save Migration, Checksums & Headless Fuzz Testing:** Completed in [10-save-migrations-checksums-and-fuzz-testing.md](10-save-migrations-checksums-and-fuzz-testing.md).
8. **Direct Reference Title Additions:** Completed — [Octopath Traveler II](games/octopath-traveler-ii/README.md), [Sea of Stars](games/sea-of-stars/README.md), [Halls of Torment](games/halls-of-torment/README.md), and [Brotato](games/brotato/README.md).
