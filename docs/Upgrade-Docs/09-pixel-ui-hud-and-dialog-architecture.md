# 09 — Pixel-Art UI, HUD & Dialog Architecture (PixiJS v8)

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md) and [05-hd2d-camera-choreography-and-battle-transitions.md](05-hd2d-camera-choreography-and-battle-transitions.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D project. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Core Hybrid Rule: Crisp 2D HUD Over Soft 3D World

In the shared WebGL2 canvas pipeline:
- **Pass 1 (Three.js):** 3D diorama world, tilt-shift DoF, bloom, atmospheric fog.
- **Pass 2 (PixiJS v8):** `clearBeforeRender: false`, `roundPixels: true`, `PIXI.TextureSource.defaultOptions.scaleMode = 'nearest'`.
- **Golden UI invariant:** Text, pixel frames, minimaps, party bars, and evolution trays MUST render in **Pass 2** so they remain razor-sharp at native resolution and never suffer tilt-shift blur or bloom bleed.

### Virtual Pixel Scaling Strategy
Choose an integer UI scale factor derived from viewport height so pixel borders stay uniform without fractional shimmer:
- `< 540px` height → `uiScale = 1`
- `540–899px` height → `uiScale = 2`
- `900–1349px` height → `uiScale = 3`
- `≥ 1350px` height → `uiScale = 4`
- Clamp container positions using `Math.round()` and ensure every bitmap font glyph advances by exact integer pixels.

---

## 2. Nine-Slice Pixel Dialog Boxes (`NineSliceSprite`)

Classic stretched PNG borders distort corners horribly. Use **PixiJS v8 `NineSliceSprite`** with integer corner margins (`leftWidth`, `topHeight`, `rightWidth`, `bottomHeight`):

- **Typical pixel box texture:** `24×24` or `32×32` PNG with `8px` corners and flat/patterned interior tile.
- **Border styles by context (inspired by *Octopath II*, *Sea of Stars*, and *Pokémon*):**
  - *Dialogue / Story:* Warm dark navy-slate (`#0f172a`, 90% opacity) with crisp parchment/gold beveled border (`#e2c792`).
  - *System / Shop / Level-up:* Cool steel slate with bright crisp highlight edge.
  - *Boss / Danger Toast:* Deep crimson outer bevel with icon + short crisp copy.
- **Safe-zone margins:** Keep all HUD panels at least `5%` inset from screen edges (tvOS/console/mobile-notch safe margins) and cap dialog width at `62–72` characters per line for effortless reading.

---

## 3. Typewriter Text Pacing & Dialog State Machine

Poor typewriter pacing makes RPGs feel sluggish; good pacing makes them sparkle:

1. **Speed Tiers (User-Configurable):**
   - `Slow`: `30 chars/sec`
   - `Normal` (default): `55 chars/sec`
   - `Fast`: `110 chars/sec`
   - `Instant`: full page rendered immediately
2. **Micro-Punctuation Pauses:**
   - `,` or `;` → `+90 ms`
   - `.`, `!`, `?` → `+180 ms`
   - `...` → `+260 ms`
3. **Skip / Advance UX (Standard JRPG Contract):**
   - Pressing `Confirm` while text is **still typing** finishes revealing the current page instantly (never skips unread text!).
   - Pressing `Confirm` once **complete** advances to next page or opens choice buttons.
   - Bouncing pixel caret (`▼`) in the bottom-right corner signals ready-to-advance.
   - Support **inline rich tokens** (parsed ahead of render so words never wrap awkwardly mid-word!): `{color:#fde047}Key Item{/color}`, `{shake}Danger!{/shake}`, `{icon:coin}`.
4. **Word-Wrap Pre-Layout Rule:** Pre-compute line breaks on the *entire* visible string before animating character index `0 → N`. Never stream characters into an unwrapped box, or words will jump from line 1 to line 2 mid-animation!

---

## 4. HUD Layout Archetypes & The "6+6 Slot Tray" (*Vampire Survivors* × JRPG)

| HUD Region | Exploration Mode | Swarm Arena Mode | Battle Mode |
| :--- | :--- | :--- | :--- |
| **Top-Left** | Compact area toast (fades out after `3 s`) / mini-clock (Time Band) | **6 Active Weapon + 6 Passive Item Tray** (`2×6` tiny crisp `16×16` pixel icons + level pips) | Compact enemy turn/Break order strip |
| **Top-Center** | Optional compass / objective blip | **Full-width slim XP bar + Timer (`MM:SS`)** | Boss HP bar + Lock/Shield counter icons |
| **Top-Right** | Minimap toggle / currency counter | Kill count + Gold + Pause button | Minimal settings/audio icon |
| **Bottom-Center / Corners** | Minimalist (clear diorama view!) | Player compact HP bar tucked under sprite *plus* corner fallback | Party cards (HP, MP/SP, Boost pips, Latent gauge) + crisp command box |

> **Zero-Clutter Mandate:** During calm exploration, keep **≥ 85% of the viewport completely clear** of permanent HUD widgets so the HD-2D lighting, foliage, and architecture shine.

---

## 5. Gamepad, Keyboard & Mouse Focus Graphs

Never trap keyboard/controller players on hover-only mouse layouts:

- Build a tiny explicit **focus node graph** (`{ id, up, down, left, right, onConfirm, onCancel }`) per screen/modal rather than guessing DOM tab order inside WebGL.
- **Input Auto-Switch:** Track last-used input device (`'keyboard' | 'gamepad' | 'pointer'`). Show matching button glyphs dynamically (`[E]` / `[Z]` vs. `[A]` / `[✕]` vs. Click prompt).
- **Hold-to-Repeat Delay:** D-pad/Arrow menu navigation fires immediately on press, pauses `320 ms`, then repeats every `85 ms`.
- **Confirm / Cancel Safety:** Lock modal input for **`150–220 ms`** when a level-up draft or chest modal opens! (*Vampire Survivors* critical UX lesson — prevents accidental instant-clicking of Slot 1 while dodging/holding keys during combat!)
- **Directional Deadzone:** Apply `0.25` radial deadzone for analog sticks navigating menus so slight drift never flips choices.

---

## 6. Colorblind-Safe Rarity, Element & Status Signifiers

**Rule: Never encode meaning with color alone.** Pair every color band with a **distinct shape/silhouette + short letter/symbol badge**:

| Rarity / State | Color Hex (High Contrast) | Shape / Border Motif | Badge Glyph |
| :--- | :--- | :--- | :--- |
| Common | `#cbd5e1` (cool slate) | Thin 1px flat border | `●` / none |
| Uncommon | `#34d399` (emerald) | Notched corner frame | `◆` |
| Rare | `#60a5fa` (sky blue) | Double-bevel frame | `▲` |
| Epic / Synergy | `#c084fc` (violet) | Ornate corner studs | `★` |
| Legendary / Evolution | `#fbbf24` (gold) | Animated sheen + crown corner | `♛` / `EVO` |
| Poison / Hazard | `#a855f7` | Bubble icon + dashed bar | `PSN` |
| Burn / Fire | `#f97316` | Flame icon | `BRN` |
| Shield / Guard | `#38bdf8` | Shield outline + integer pip count | `SHD` |

Include a concise **Contrast Check**: HUD text luminance contrast against its panel fill should remain **`≥ 4.5:1`** (`#f8fafc` on `#0f172a` ≈ `17.4:1`).

---

## 7. Sources & Related Guides

- [04 — Adaptive Audio & Polyphony Throttling](04-adaptive-audio-and-polyphony-throttling.md) (monophonic dialog blips & mute toggles)
- [05 — HD-2D Camera Choreography](05-hd2d-camera-choreography-and-battle-transitions.md) (battle letterbox bars & HUD wipes)
- [Vampire Survivors — Art Direction & Visuals](games/vampire-survivors/art-direction-and-visual-references.md) (6+6 slot tray & level-up draft cards)
- [Octopath Traveler II — Art Direction & Visuals](games/octopath-traveler-ii/art-direction-and-visual-references.md) (BP pips, Break shields & ornate parchment frames)
- [PixiJS v8 Documentation — NineSliceSprite](https://pixijs.com/8.x/guides) (`confirmed` API reference)
