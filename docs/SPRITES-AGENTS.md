# STRIKEVECTOR — 4× Bespoke Sprite Guide (`SPRITES-AGENTS.md`)

> Standalone instruction file for creating drop-in **4× HTML5 Canvas 2D bespoke sprites** in **STRIKEVECTOR**.
> Give this file + access to the repository folder to any coding assistant or artist — no other context required.

---

## 1. Architecture Summary (Read First)

- **Authoring API:** Plain **HTML5 Canvas 2D** (`CanvasRenderingContext2D`). **Do NOT write PixiJS or Three.js code** for sprites.
- One Canvas 2D draw function automatically powers every renderer in the game:
  1. **Core Arena (PixiJS v8):** `src/rendering/bespokeBossSprite.ts` rasterizes 2 idle frames onto a **`256 × 256 px`** square texture (`drawScale = 2.75`, `scaleMode = 'nearest'`, feet at `x = 128, y = 215`).
  2. **Vectormon HD-2D (Three.js):** `src/render3d/vectormonSpriteAtlasCache.ts` bakes 2 idle frames onto **`64 × 64 px`** cells (`66 × 66` w/ `1 px` extruded gutter, `drawScale = 0.92`, `NearestFilter`, `SRGBColorSpace`).
  3. **Classic 2D / Lookbook / PvP / Portraits / Vampire Survivors:** Call `drawVectormonSpriteV2()` directly on Canvas 2D at display scale.
- **Note on Overworld Walking NPCs:** Overworld player/NPC sprites use a separate **`24 × 24 px`** 4-direction grid (`drawCharacterSpriteV2` in `src/game/vectormonSprites.ts`). This guide covers **character / boss / Vectormon battle & showcase sprites** only.

---

## 2. Files to Read in the Repo (in Order)

| Priority | File Path | Why to Read It |
| --- | --- | --- |
| **1. Required** | `src/game/vectormonSpritePrimitives.ts` | Shared cel-shading & outline helpers (`spPx`, `spVbox`, `spPoly`, `spEllipse`, `spLine`, `spGroundShadow`, `spGlowAura`, `spFourPointStar`, `spAdj`, `spMix`). |
| **2. Required** | `src/game/vectormonSpritesExtra.ts` | Defines `ExtraSpritePalette` and `BespokeSpriteDrawer` types + top-tier examples (`drawRebecca`, `drawShylily`, `drawZentreya`). |
| **3. Required** | `src/game/vectormonSpritesBatch10.ts` | Style benchmark examples (`drawPokimane`, `drawEmiru`, `drawIronmouseUpgraded`, `drawFuslie`, `drawDokibird`). |
| **4. Required** | `src/game/vectormonSprites.ts` | Master registry (`BESPOKE_SPRITES`) and `drawVectormonSpriteV2()` wrapper (handles automatic 2-frame idle bounce & shiny sparkles). |
| **5. Context** | `src/rendering/bespokeBossSprite.ts` | Shows how sprites are rasterized to **`256 × 256 px`** for PixiJS v8 and scaled to Stickfighter height (`~86 px`). |
| **6. Context** | `src/render3d/vectormonSpriteAtlasCache.ts` | Shows how sprites are baked to **`64 × 64 px`** cells for Three.js HD-2D (`NearestFilter`, matte-paper flag). |
| **7. Validation** | `src/game/vectormonSprites.test.ts` | Enforces exact per-pack counts, zero duplicate IDs, and zero dead keys missing from `VECTORMON_DEX`. |
| **8. Roster** | `src/game/vectormonData.ts` | Canonical `VECTORMON_DEX` species IDs and names. |

---

## 3. Exact Dimensions & 4× Coordinate System

Standard engine sprites live in a **`68 × 66`** logical coordinate box. When authoring at **4× resolution** for richer curves and detail, draw inside a **`272 × 264`** grid and scale down cleanly with `ctx.scale(0.25, 0.25)`.

| Metric | 1× Standard (Engine Space) | **4× Authoring Space (Recommended)** |
| --- | --- | --- |
| **Full Bounding Box** | `68 × 66 px` | **`272 × 264 px`** |
| **Origin `(0, 0)`** | Center torso / waist | Center torso / waist |
| **X Bounds** | `-34` to `+34` | **`-136` to `+136`** |
| **Y Top (head / hair / halo / props)** | `-40` | **`-160`** |
| **Y Ground Line (feet flush)** | **`+25` to `+26`** | **`+100` to `+104`** |
| **Bottom-Center Anchor** | `(0, 26)` | **`(0, 104)`** |
| **Ink Outline Color** | `#0d111b` | `#0d111b` |
| **Ink Outline Stroke Width** | `1.0 – 1.4 px` | **`4.0 – 5.6 px`** |
| **Minimum Feature Width** | `1 px` | **`3 – 4 px`** *(survives `64×64` downscale)* |

> **Why multiply outlines by 4?**
> `ctx.scale(0.25, 0.25)` shrinks every line width by 4×. A `1.2 px` stroke in 4× space becomes `0.3 px` and vanishes in the `64 × 64` HD-2D atlas. Always use **`4.0 – 5.6 px`** primary outlines and **`2.8 – 3.6 px`** inner detail lines in 4× space.

### Alternative: Square Raster PNG Export (for external pixel artists)
If painting a PNG instead of writing a TypeScript function:
- **Best PixiJS-native 4× PNG:** **`1024 × 1024 px`** transparent PNG, feet centered horizontally at **`x = 512`**, standing at **`y = 860`** (`84%` down), ink outlines `3–4 px` minimum.
- **Exact bounding-box 4× PNG:** **`272 × 264 px`** transparent PNG, feet flush at bottom center (`x = 136, y = 260–264`).
- **Overworld walking NPC 4× PNG:** **`96 × 96 px`** (`24×4 × 24×4`), feet at `y = 84`.

---

## 4. Non-Negotiable Quality & Style Rules

1. **Both Views Required:** Implement both **front (`isBack === false`)** and a genuinely distinct **back (`isBack === true`)** view (e.g., back hair cascade, jacket/strap/bow details, rear weapon/prop silhouettes — never just erase the eyes!).
2. **Shiny Variant Required:** Honor `pal.shiny` with a clearly distinct alternate palette/outfit (for creator/female Lookbook characters, see the shiny beachwear/bikini convention noted in `docs/TODO.md` §15). Note: **shiny sparkles are added automatically** by `drawVectormonSpriteV2()` — do not spam extra screen-filling particles.
3. **Smooth Idle Animation:** Drive subtle breathing bob, hair/cloth sway, and prop float using `t` (seconds), e.g. `const bob = Math.sin(t * 2.8) * 3.6;` (4× units). `drawVectormonSpriteV2()` already applies a subtle 2-frame vertical bounce every ~0.42s.
4. **Grounded Contact Shadow:** Always draw a soft contact shadow beneath the feet at `y ≈ 101` (`spGroundShadow(ctx, 74, 19, 101, accentHex)` in 4× space).
5. **Readable Silhouette at 1×:** Keep head, hair, eyes, outfit waist/hips, props, and limbs cleanly separated with **3-tone cel shading** (base + shadow + specular highlight) and crisp `#0d111b` outer contours.
6. **South Park Exception:** If drawing a South Park boss (`bossKind === 'south_park'`), use **strictly flat matte construction-paper colors** — **no** glossy specular bands, **no** `spGlowAura`, **no** neon glow, **no** wet highlights.
7. **Zero Unused Variables / Clean TypeScript:** Project checks strict `tsc --noEmit`. Never leave unused imports or unused local color constants.
8. **No `ctx.scale` Leaks:** Always wrap the 4× block in `ctx.save()` ... `ctx.restore()` (never leave transform state mutated).

---

## 5. Exact TypeScript 4× Sprite Template

Drop this pattern into a sprite batch module (or a brand-new batch file if creating a new pack — see Section 6).

```ts
import {
  spAdj,
  spEllipse,
  spFourPointStar,
  spGlowAura,
  spGroundShadow,
  spLine,
  spMix,
  spPoly,
  spPx,
  spVbox,
} from './vectormonSpritePrimitives';
import type { BespokeSpriteDrawer, ExtraSpritePalette } from './vectormonSpritesExtra';

/**
 * 4x Authoring Space: 272 x 264 (scaled 0.25x -> 68 x 66 engine grid)
 *   X: -136 .. +136  (center = 0)
 *   Y: -160 .. +104  (feet flush at y = +100 .. +104)
 *   Outlines: 4.0 - 5.6 px (#0d111b)
 */
export const drawExampleCharacter4x: BespokeSpriteDrawer = (
  ctx: CanvasRenderingContext2D,
  pal: ExtraSpritePalette,
  isBack: boolean,
  t: number,
): void => {
  const sh = pal.shiny;
  const bob = Math.sin(t * 2.8) * 3.6;
  const sway = Math.sin(t * 2.0) * 5.2;

  const ink = '#0d111b';
  const skin = sh ? '#f5cfb2' : '#f8d8c2';
  const skinShade = spAdj(skin, 0.84);
  const accent = sh ? '#f472b6' : '#38bdf8';
  const hair = sh ? '#3b0764' : '#312e81';
  const hairHi = spMix(hair, '#ffffff', 0.35);

  ctx.save();
  // Convert 4x coordinates (272x264) cleanly into 1x engine space (68x66)
  ctx.scale(0.25, 0.25);

  // 1. Ground shadow & subtle ambient aura (feet line at y = 101)
  spGroundShadow(ctx, 74, 19, 101, accent);
  spGlowAura(ctx, 0, -8 + bob, 108, accent, 0.16);

  // 2. Back hair / cape / wings layer (sways slightly with `sway`)
  spPoly(
    ctx,
    [
      [-44, -96 + bob],
      [44, -96 + bob],
      [64 + sway, 24 + bob],
      [28 + sway * 0.6, 56 + bob],
      [0, 42 + bob],
      [-28 + sway * 0.6, 56 + bob],
      [-64 + sway, 24 + bob],
    ],
    hair,
    ink,
    4.6,
  );

  // 3. Legs & footwear (soles flush at y = +100 .. +104)
  spPoly(ctx, [[-34, 24 + bob * 0.4], [-10, 24 + bob * 0.4], [-14, 92], [-32, 92]], skinShade, ink, 4.4);
  spPoly(ctx, [[10, 24 + bob * 0.4], [34, 24 + bob * 0.4], [32, 92], [14, 92]], skin, ink, 4.4);
  spVbox(ctx, -38, 88, 24, 12, '#1e293b', ink); // Left shoe bottom at y = 100
  spVbox(ctx, 14, 88, 24, 12, '#1e293b', ink);  // Right shoe bottom at y = 100

  // 4. Torso / outfit silhouette (waist near y = 0 .. +12, hips near y = +24)
  spPoly(
    ctx,
    [
      [-34, -32 + bob],
      [34, -32 + bob],
      [26, 8 + bob * 0.7],
      [40, 28 + bob * 0.4],
      [-40, 28 + bob * 0.4],
      [-26, 8 + bob * 0.7],
    ],
    accent,
    ink,
    4.6,
  );

  // 5. Head
  spEllipse(ctx, 0, -72 + bob, 34, 32, skin, ink, 4.6);

  // 6. Crown hair + glossy highlight arc
  spPoly(
    ctx,
    [
      [-38, -72 + bob],
      [-36, -102 + bob],
      [0, -114 + bob],
      [36, -102 + bob],
      [38, -72 + bob],
      [24, -88 + bob],
      [0, -90 + bob],
      [-24, -88 + bob],
    ],
    hair,
    ink,
    4.4,
  );
  spLine(ctx, -22, -98 + bob, -4, -102 + bob, hairHi, 4.0);
  spLine(ctx, 6, -102 + bob, 22, -98 + bob, hairHi, 4.0);

  // 7. Front face OR distinct back view
  if (isBack) {
    // Back bow / collar / hair clasp detail
    spPoly(ctx, [[-4, -44 + bob], [-26, -54 + bob], [-22, -32 + bob]], accent, ink, 3.6);
    spPoly(ctx, [[4, -44 + bob], [26, -54 + bob], [22, -32 + bob]], accent, ink, 3.6);
    spVbox(ctx, -5, -49 + bob, 10, 10, '#fde047', ink);
  } else {
    // Layered anime eyes + winged lash + blush + smile
    spEllipse(ctx, -15, -67 + bob, 9.5, 9, '#ffffff', ink, 3.4);
    spEllipse(ctx, 15, -67 + bob, 9.5, 9, '#ffffff', ink, 3.4);
    spEllipse(ctx, -15, -66 + bob, 6.5, 7.5, accent, null);
    spEllipse(ctx, 15, -66 + bob, 6.5, 7.5, accent, null);
    spPx(ctx, -19, -71 + bob, 5, 5, '#ffffff');
    spPx(ctx, 11, -71 + bob, 5, 5, '#ffffff');
    spLine(ctx, -26, -74 + bob, -6, -73 + bob, ink, 5.2);
    spLine(ctx, 6, -73 + bob, 26, -74 + bob, ink, 5.2);
    spEllipse(ctx, -22, -55 + bob, 6.5, 3.5, '#f9a8d4', null);
    spEllipse(ctx, 22, -55 + bob, 6.5, 3.5, '#f9a8d4', null);
    spLine(ctx, -6, -52 + bob, 6, -52 + bob, '#9f3a3a', 3.6);
  }

  // 8. Accent charm / star sparkle
  spFourPointStar(ctx, 68, -64 + Math.sin(t * 3.1) * 8, 9, '#fde047');

  ctx.restore();
};
```

> **Tip about `spVbox` at 4×:** `spVbox` draws a **1 px** border and 1 px bevel in the *current* coordinate system, which becomes `0.25 px` after `ctx.scale(0.25, 0.25)`. Prefer `spPoly`, `spEllipse`, and `spLine` (with `4.0–5.6 px` strokes) for outer silhouettes, and reserve `spPx` / `spVbox` for crisp interior patches or shapes at least `8–12 px` wide in 4× space.

---

## 6. How to Register a New Sprite Safely

1. **Verify the exact species ID** exists in `src/game/vectormonData.ts` (`VECTORMON_DEX`). Every key in `BESPOKE_SPRITES` **must** match a real `VECTORMON_DEX` entry (dead keys fail tests).
2. **Choose where to place it:**
   - **Replacing an existing bespoke sprite:** Edit its existing drawer function in place (e.g. `src/game/vectormonSpritesBatch10.ts`, `Batch8`, `Batch4`, `Extra`). Do **not** move IDs between packs or duplicate them.
   - **Adding a brand-new bespoke sprite (not yet in any pack):**
     - Create a new pack file (e.g. `src/game/vectormonSpritesBatch11.ts`) exporting `BESPOKE_SPRITES_BATCH11: Record<string, BespokeSpriteDrawer>`.
     - Spread `...BESPOKE_SPRITES_BATCH11` into `BESPOKE_SPRITES` in `src/game/vectormonSprites.ts`.
     - Update `src/game/vectormonSprites.test.ts` to assert `BESPOKE_SPRITES_BATCH11`'s exact count and include its keys in `combined` (zero overlaps across packs).
3. **Never touch `metadata.json`** or unrelated files when adding/upgrading a sprite.

### Sample Unfinished Boss IDs Ready to Build (for quick testing)
These species already exist in `VECTORMON_DEX` and currently fall back to procedural sprites:
- `cp_boss_kiwi` — Kiwi (*Cyberpunk: Edgerunners*)
- `cp_boss_misty` — Misty Olszewski (*Cyberpunk 2077*)
- `cp_boss_rogue` — Rogue Amendiares (*Cyberpunk 2077*)
- `cp_boss_songbird` — Song So Mi / Songbird (*Cyberpunk 2077: Phantom Liberty*)
- `kny_boss_shinobu` — Shinobu Kocho (*Demon Slayer*)
- `csm_boss_quanxi` — Quanxi (*Chainsaw Man*)
- `hh_boss_rosie` — Rosie (*Hazbin Hotel*)
- `hh_boss_carmilla` — Carmilla Carmine (*Hazbin Hotel*)
- `hd_boss_hecate` — Headmistress Hecate (*Hades II*)
- `bl_boss_unohana` — Yachiru Unohana (*Bleach*)

---

## 7. Required Verification Commands

Run all three before finishing any sprite change:

```bash
npx tsc --noEmit
npm run build
npx --yes tsx --test src/game/vectormonSprites.test.ts src/rendering/bespokeBossSprite.test.ts src/game/ovaShowcaseData.test.ts
```

### Quick Self-Check Before Returning
- [ ] Drawn inside `272 × 264` (`x: -136..+136`, `y: -160..+104`) wrapped in `ctx.save(); ctx.scale(0.25, 0.25); ... ctx.restore();`
- [ ] Feet rest flush on `y = +100..+104` with a `spGroundShadow` at `y ≈ 101`
- [ ] Outlines are `4.0–5.6 px` (`#0d111b`) so nothing disappears in the `64 × 64` HD-2D atlas
- [ ] Distinct **back view** (`isBack === true`) and distinct **shiny palette/outfit** (`pal.shiny === true`)
- [ ] Smooth `t`-driven idle animation (bob / hair / prop sway)
- [ ] No unused variables, zero TypeScript errors, build succeeds, and all 3 test files pass
