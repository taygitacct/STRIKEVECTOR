# HD-2D Post-Processing Stack (Tilt-Shift Depth of Field + Selective Bloom)

To achieve the signature HD-2D miniature diorama aesthetic (*Octopath Traveler* / *Triangle Strategy*) without blurring your crisp 2D PixiJS v8 HUD, run **`pmndrs/postprocessing`** on the Three.js 3D pass **before** rendering the PixiJS v8 overlay.

---

## 1. Installation

```bash
npm install postprocessing
```

---

## 2. `src/hd2dPostProcessing.ts`

This module sets up a multi-effect `EffectComposer` with:
1. **`DepthOfFieldEffect`**: Blurs distant mountains and close foreground objects based on the player's distance from the camera, creating a tilt-shift miniature look.
2. **`SelectiveBloomEffect` / `BloomEffect`**: Adds a warm HDR glow to torches, fire spells, and emissive crystals (`luminanceThreshold: 1.0` so normal diffuse terrain does not glow).
3. **`VignetteEffect` & `ToneMappingEffect`**: Cinematic contrast and dark edges.

```typescript
import * as THREE from 'three';
import {
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';

export interface HD2DPostProcessing {
  composer: EffectComposer;
  dofEffect: DepthOfFieldEffect;
  bloomEffect: BloomEffect;
  setFocusTarget: (worldPos: THREE.Vector3) => void;
  resize: (width: number, height: number) => void;
}

export function createHD2DPostProcessing(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
): HD2DPostProcessing {
  // Use HalfFloatType for HDR bloom values above 1.0
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
  });

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // 1. Tilt-Shift Miniature Depth of Field
  const dofEffect = new DepthOfFieldEffect(camera, {
    focusDistance: 0.0,
    focalLength: 0.045,
    bokehScale: 3.2,
    height: 480,
  });

  // 2. Selective HDR Bloom (only pixels with luminance > 1.0 glow)
  const bloomEffect = new BloomEffect({
    intensity: 1.35,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.15,
    mipmapBlur: true,
  });

  // 3. Subtle Diorama Vignette
  const vignetteEffect = new VignetteEffect({
    eskil: false,
    offset: 0.22,
    darkness: 0.45,
  });

  // 4. ACES Filmic Tone Mapping inside the post-processing chain
  const toneMappingEffect = new ToneMappingEffect({
    mode: ToneMappingMode.ACES_FILMIC,
  });

  const effectPass = new EffectPass(
    camera,
    dofEffect,
    bloomEffect,
    vignetteEffect,
    toneMappingEffect
  );
  composer.addPass(effectPass);

  // Reusable target vector for dynamic focus tracking
  const focusTarget = new THREE.Vector3();
  dofEffect.target = focusTarget;

  return {
    composer,
    dofEffect,
    bloomEffect,
    setFocusTarget: (worldPos: THREE.Vector3) => {
      // Smoothly track the player's chest height so they stay razor-sharp
      focusTarget.set(worldPos.x, worldPos.y + 0.6, worldPos.z);
    },
    resize: (width: number, height: number) => {
      composer.setSize(width, height);
    },
  };
}
```

---

## 3. Making Fire, Magic & Crystals Trigger HDR Bloom

Because `luminanceThreshold` is set to `1.0`, standard lit sprites and terrain stay crisp without blooming. To make specific elements (such as torch flames, fire attacks, or glowing runes) emit bloom, set their material color multiplier above `1.0` (`toneMapped: false`):

```typescript
// Emissive HDR Flame Material that triggers Selective Bloom
const hdrFlameMaterial = new THREE.MeshBasicMaterial({
  map: flameTex,
  alphaTest: 0.5,
  transparent: false,
  side: THREE.DoubleSide,
  // Values > 1.0 push brightness above the bloom threshold
  color: new THREE.Color(2.2, 1.4, 0.6),
  toneMapped: false,
});
```

---

## 4. Integrating With the Shared Three.js + PixiJS v8 Loop

When using `EffectComposer`, set `threeRenderer.toneMapping = THREE.NoToneMapping` on the base renderer (since `ToneMappingEffect` handles it at the end of `EffectPass`), and keep `pixiRenderer.render()` **after** `composer.render(dt)` so UI text stays 100% immune to Depth of Field blur:

```typescript
// Base renderer setup
threeRenderer.toneMapping = THREE.NoToneMapping;

const postFX = createHD2DPostProcessing(threeRenderer, scene, camera);

// Inside window resize listener
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  threeRenderer.setSize(w, h);
  postFX.resize(w, h);
  pixiRenderer.resize(w, h);
});

// Inside animate() loop
function animate() {
  const dt = clock.getDelta();

  // Keep Depth of Field locked onto the player
  postFX.setFocusTarget(player.position);

  // PASS 1: Three.js 3D Scene + DoF + HDR Bloom
  threeRenderer.resetState();
  postFX.composer.render(dt);

  // PASS 2: Crisp 2D PixiJS v8 HUD on top (unaffected by DoF blur)
  pixiRenderer.resetState();
  pixiRenderer.render({ container: hudStage });

  requestAnimationFrame(animate);
}
```

---

## 5. Research Deep-Dive: Tilt-Shift DoF & Selective Bloom Pitfalls

> **Scope note:** Architectural research reference only for your separate HD-2D game project (no code changes made in this workspace).

### 5.1 DoF Halo Bleeding on Alpha-Cutout Pixel Billboards
When `DepthOfFieldEffect` samples a sharp foreground character standing in front of a blurred cliff/sky, low-resolution bokeh taps (`height: 480`) can **smear background colors across crisp pixel sprite edges**, creating fuzzy halos around the hero.
- **Mitigation 1 — Conservative Focus Band:** Widen the sharp focal plane by lowering `focalLength` (`0.025–0.04`) and keeping `bokehScale` restrained (`1.8–2.8`) during gameplay; save heavier diorama blur (`3.5+`) for cutscenes, towns, or title screens.
- **Mitigation 2 — Separate Foreground-Edge Check:** Test narrow FOV (`28°–34°`) at camera offset `(0, 7.5, 11.5)` — narrow FOV naturally compresses depth so the combat ring stays razor sharp while only far horizon cliffs and very near foreground props blur.
- **Mitigation 3 — Keep UI Strictly Out of `EffectComposer`:** Rendering **PixiJS v8** *after* `composer.render(dt)` guarantees dialog boxes, HP bars, damage numbers, and minimaps stay 100% immune to DoF blur and vignette darkening.

### 5.2 Controlling Bloom in *Vampire Survivors*-Level Chaos
With `luminanceThreshold: 1.0`, **if too many attacks emit HDR values simultaneously**, `mipmapBlur` Bloom fuses them into an unreadable white blob that hides enemy silhouettes and player hitboxes.
- **Tiered HDR Luminance Budget (Recommended):**
  | Layer / Element | Target RGB Multiplier (`toneMapped: false`) | Visual Intent |
  | :--- | :---: | :--- |
  | Terrain / Cliffs / Foliage | Lit standard (`< 0.85` effective) | Zero bloom — calm dark canvas |
  | Common Enemies / Projectiles | Standard lit (`0.9–1.0`) | Crisp silhouette, no halo glare |
  | XP Crystals / Rare Pickups | `1.15–1.35` | Subtle inviting twinkle |
  | Torches / Magic / Storm Rim | `1.6–2.2` | Signature HD-2D glow |
  | Evolved Super-Weapons / Chest Burst | `2.0–2.8` (brief peaks only!) | Peak dopamine punctuation |
- **Dynamic Bloom Clamping:** When active HDR projectiles exceed a threshold (e.g., `> 40` on screen), smoothly attenuate `bloomEffect.intensity` down by `25–45%` so readability never collapses!

---

## 6. Performance vs. Cinematic Presets (*Fortnite* Scalability Pattern)

Mirror Epic's **DX12 vs. Performance Mode** philosophy from `games/fortnite/technical-and-assets.md` by exposing 3 explicit user-selectable tiers in settings:

| Preset Tier | DoF (`DepthOfFieldEffect`) | Bloom (`mipmapBlur`) | Shadow Map | Pixel Ratio Cap | Target Hardware |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Cinematic (High)** | On (`height: 480`, `bokeh: 2.6`) | On (`intensity: 1.25`) | `2048×2048` PCFSoft | `min(dpr, 2.0)` | Desktop GPU / M-series |
| **Balanced (Medium)** | Half-res / light (`height: 360`) | On (reduced levels) | `1024×1024` PCFSoft | `min(dpr, 1.5)` | Laptops / Steam Deck |
| **Performance (Low)** | **Bypassed** (raw crisp 3D) | Optional / disabled | `1024` or baked blob | `1.0` | Integrated GPU / Mobile |

*(Important: Because `EffectPass` combines multiple effects into **one merged fragment shader**, toggling `dofEffect` off removes an entire expensive multi-tap pass — big FPS win on integrated GPUs!)*

---

## 7. Cross-Game Mood & Hazard Post-FX Extensions

- **Biome Color Grading & *Pokémon* Retro Palettes (`LUTEffect`):** Insert a tiny 3D/2D `LUTEffect` or `HueSaturationEffect` before `ToneMappingEffect` to shift mood effortlessly across *Fortnite*-inspired biomes (warm golden coast, cool crisp snow, indigo twilight forest) — **and** enable an optional nostalgic *Pokémon Red* (warm crimson) / *Blue* (cool cobalt) Super Game Boy retro filter toggle!
- **Storm / Danger Boundary Feedback (*Fortnite* Storm Sickness):** Drive `VignetteEffect` color/darkness (or a lightweight screen-edge chromatic pulse + shader mask) dynamically when the player steps outside the safe ring, stacking with a PixiJS v8 directional safe-zone arrow so danger reads immediately without text.
- **Photosensitivity & Comfort Toggles (*Vampire Survivors*):** Provide independent user settings for: (1) Reduce Flashing VFX (caps bloom intensity peaks and hit-flash frequency), (2) Screen Shake Scale (`0–100%`), and (3) Tilt-Shift Blur Strength (`0–100%`).

---

## 8. Shared WebGL2 Context Pitfalls (Three.js + PixiJS v8)

| Pitfall | Symptom | Root Cause & Prevention |
| :--- | :--- | :--- |
| **Double Tone Mapping / Gamma Washout** | Colors look excessively bright, faded, or crushed | Keep `threeRenderer.toneMapping = THREE.NoToneMapping` when using `ToneMappingEffect(ACES_FILMIC)` inside `EffectComposer`. Check PixiJS v8 sRGB/color-space output matches the canvas buffer. |
| **Stale GL State Between Engines** | Missing sprites, black HUD, broken depth/scissor tests | Always call `threeRenderer.resetState()` immediately before `composer.render(dt)` and `pixiRenderer.resetState()` immediately before `pixiRenderer.render({ container: hudStage })`. |
| **HalfFloat Bandwidth / Fallback** | Black screen or slowdown on older mobile WebGL drivers | Feature-detect `EXT_color_buffer_float` / `HalfFloatType` support; fall back gracefully to `UnsignedByteType` with non-HDR bloom disabled if unsupported. |
| **Mismatched Canvas Pixel Ratio** | Blurry HUD or clipped corners on Retina/4K displays | Synchronize `threeRenderer.setPixelRatio(pr)`, `composer.setSize(w, h)`, and `pixiRenderer.resize(w, h, pr)` inside one single resize handler. |
| **Depth Clear / Alpha Corruption** | PixiJS clears the 3D scene to black every frame | Keep `clearBeforeRender: false` on PixiJS v8 `WebGLRenderer.init(...)` and never draw an opaque full-screen backdrop in `hudStage` unless intentionally dimming for a modal/pause screen. |
| **Shader Precision Drift (`mediump`)** | Banded fog/bloom or jittery bokeh on mobile GPUs | Prefer `highp` in custom post-FX fragment shaders for UV/depth linearization. |

---

## 9. Recommended EffectPass Ordering

1. `RenderPass` — Three.js 3D world + shadows + exponential/height fog + HDR emissive materials
2. `DepthOfFieldEffect` — subtle diorama tilt-shift locked to player chest height
3. `BloomEffect` — selective HDR glow strictly above `luminanceThreshold: 1.0`
4. `HueSaturation` / `LUT` *(optional)* — biome mood or *Red*/*Blue* retro tinting
5. `VignetteEffect` — framing + dynamic Storm/low-HP pulse
6. `ToneMappingEffect` (`ACES_FILMIC`) — **always last** inside Three.js composer
7. *(Outside composer)* **PixiJS v8 HUD Pass** — crisp timers, XP/HP bars, dialog boxes, minimap safe-zone vector, draft cards

