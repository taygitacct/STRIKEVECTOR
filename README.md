# STRIKEVECTOR

**Author:** Gemini

High-FPS WebGL2 procedural vector stick-figure fighting game built with React 19, PixiJS 8, and TypeScript. Features inverse-kinematics stick rigs, hitstop combat juice, 8 game modes, 4 difficulty tiers, 10 transformation forms, creator & Dark Souls boss encounters, live MMTM reactive visuals, and full main-menu UI color theming.

---

## Game Modes

- **Story** — Endless stage progression across themed arenas with escalating wave density, stage-changing procedural graffiti backdrops, and creator boss encounters.
- **Survival** — Continuous multi-wave arena endurance with progressive enemy scaling and jackpot drops.
- **Roguelike** — Draftable perks, stat upgrades, and weapon/trigger synergies between escalating combat stages.
- **Dark Souls Mode** — 30-floor Diablo-style darker procedural dungeon gauntlet facing 1–2 high-threat Abyssal foes per floor (Hollows, Dread Knights, Gargoyles) and major bosses on Floors 10, 20, and 30. Ranged weapons are disabled; features stamina management, Estus Flasks, Parries, Ripostes, Jump Back / Backstep-or-Roll dodges, and a dynamically escalating Symphonic OST.
- **Local Co-op (Story / Survival / Roguelike)** — Two-player shared-screen co-op with revive mechanics and controller/keyboard split bindings.
- **Versus (PvP)** — Local or online head-to-head stick-fighter rounds.
- **Online Multiplayer** — Room creation, public lobby browser, WebSocket match sync, and Firebase-backed profiles/leaderboards.

---

## Difficulty & Scaling

- **4 Difficulty Tiers**:
  - **Easy** — Original baseline HP and damage (`1.0x` HP / `1.0x` DMG)
  - **Medium** — `+35%` enemy HP, `+25%` damage, brisker windups
  - **Hard** — `+85%` enemy HP, `+60%` damage, aggressive elites
  - **Impossible** — `+165%` enemy HP, `+115%` damage, relentless AI
- **Alternating 5/8 Threat Scaling (All Modes)** — Every alternating 5 and 8 levels/stages (`5, 13, 18, 26, 31, 39...`), enemies gain **`+5%` HP** and **`+7%` Damage** with **no speed bump**, announced by a `THREAT TIER UP` callout.
- **Longer Story & Roguelike Waves** — Enemy counts scale upward per level for denser, longer combat encounters.

---

## Combat, Weapons & Transformations

- **Melee Weapons**: `Katana Blade`, `Kinetic Bo Staff`, `Storm Parasol`, `Twin Vector Daggers`, `Vector Fists`.
- **Ranged Weapons** *(disabled in Dark Souls Mode)*: `Dual Vector Pistols`, `Pulse Submachine Gun`, `Scatter Vector Shotgun`.
- **10 DBZ-Style Transformation Modes** — As your fighter grows in level, stage, kills, perks, and stats, a dramatic transformation sequence pauses action as you ascend from **I: Base Vector** through **II: Latent Spark**, **III: Kaioken Surge**, **IV–VI: Super Vector I–III**, **VII: Vector Mystic**, **VIII: Prism God**, **IX: Ultra Instinct**, and **X: Omni Ascendant** with growing glowing hair, color-matched or prism-shifting ki auras, bio-electric lightning arcs, orbiting orbs, and halo wings.
- **Anime Stick Fighter Outlines** — Medium black ink borders applied across all player rigs, limbs, heads, and enemy silhouettes.
- **Floating Damage Indicators** — Plain numbers for standard hits, `!` for critical hits, `!!` for overcrits, and `>>` for piercing attacks/projectiles.
- **Milestone Jackpot Color Explosions** — Hitting random kill, HP, armor, and combo milestones triggers an expanded slot-machine jackpot celebration with a multi-color burst and foreground color rain.

---

## Boss Roster

- **12 Creator Stage Bosses** (each with custom headgear/gear silhouettes, color palettes, spawn quotes, and signature specials):
  - **Ironmouse** (Twitch) · **Zentreya** (Twitch) · **Shylily** (Twitch) · **Asmongold** (Twitch/Kick) · **Lord Kebun** (Kick/Twitch) · **Buddha** (Kick/Twitch) · **BurntPeanut** (Twitch/YouTube) · **Mr. Checkbook** (YouTube) · **X-Elixir** (Kick/Twitch) · **Queso-Load** (Twitch/YouTube) · **iShowSpark** (YouTube) · **Moist-Blade** (YouTube/Twitch)
- **3 Dark Souls Abyss Bosses**:
  - **Floor 10**: *Vaelor, Ashen Warden*
  - **Floor 20**: *Obsidian Executioner*
  - **Floor 30**: *Malakor, Abyssal Sovereign* (leads into the Dark Souls Mode victory & "More Bosses Coming Soon" epilogue screen)

---

## Visuals, Audio & Customization

### Main Menu Color Theme Customizer
- Accessible via the **Theme** button (`Palette` icon) in the top-right header of the Main Menu.
- **7 Built-in Presets**: `Midnight Vector`, `Obsidian Crimson`, `Cyber Violet`, `Emerald Synth`, `Amber Terminal`, `Glacier Slate`, and `Parchment Daylight`.
- **14 Live Color Controls + Opacity Slider**:
  - *Surfaces & Borders*: Menu Shell, Section Cards, Inputs & Boxes, Borders & Lines + Menu Shell Opacity (`55%–98%`)
  - *Typography*: Headings, Body Labels, Muted Hints
  - *Accents & Actions*: Primary Accent, Primary CTA Text, Secondary Accent
  - *Tabs & Controls*: Active Tab Fill, Active Tab Text, Control Fill, Control Text
- **Randomize** (harmonized procedural palette generator) & **Reset**, persisted automatically in `localStorage` (`strikevector_menu_theme_v1`).

### MMTM Reactive Theater Visuals
- Rendered as a full-screen diffused overlay positioned strictly between the stage backdrop/graffiti and the foreground floor cutoff.
- **Modes**: `Theater` (Ambient Edge Wash, Soft Radial Glow, Solid Diffused), `Music` (20 audio-reactive patterns & spirals), and `VU Meter` (10 styles including LED bars, ribbons, circular meters, and spiral meters).
- **Dynamic Mode Toggle** — Automatically cycles across curated MMTM effects every **2.5 minutes** (`150s`).
- **Continuous Floating Particles** — Color-shifting upward ambient particles rising from the bottom edge of the browser window across menus and arenas.

### Accessibility & Audio
- **Reduced Flashing Toggle** — Strips upward floating particles, disables MMTM overlays, softens bright flashes, and lowers overall arena color intensity/brightness.
- **8-Bit Arcade Playlist (8 Tracks)** — Shuffled playback combining the original tracks plus 6 custom arcade-style MP3 tracks (`arcade-01` through `arcade-06`).
- **Procedural Symphonic OST (Dark Souls Mode)** — Real-time Web Audio orchestral synthesis (strings, brass, timpani, choir swells) that escalates in tempo and intensity from Floor 1 to Floor 30.

---

## Controls

### Standard Modes
- **Move**: `A` / `D` or `←` / `→`
- **Jump**: `W` / `↑` / `Space`
- **Light Attack**: `J`
- **Heavy / Air Slam**: `K`
- **Dash / Dodge**: `L` / `Shift`
- **Block / Parry**: `S` / `↓`
- **Shoot / Ranged**: `I` / `U`
- **Special**: `O`
- *(Full Xbox / PlayStation / Generic Gamepad support included)*

### Dark Souls Mode (Customizable in Main Menu)
- **Schemes**: `Souls Shoulder` or `Classic Backstep`
- **Dodge Style**: `Jump Back Only` or `Backstep + Dodge Roll`
- **Auto-Face Nearest Enemy**: Toggleable
- **Estus Flask Key**: Configurable (`Q`, `R`, or `U`)

---

## Development & Packaging

```bash
npm install
npm run dev          # Starts Vite + Express dev server on port 3000
npm run lint         # TypeScript check (tsc --noEmit)
npm run build        # Production frontend bundle
npm run build:server # Production Express/WebSocket server bundle
npm run package:win  # Builds portable Windows x64 package in release/
```
