# Initial Splash Screen — Design & Technical Plan

A cinematic, self-skipping startup splash screen displayed on **cold launch** of the Electron `.exe` or initial load/refresh of `http://localhost:3000`. It showcases the project's evolving multi-genre identity by pairing a random flagship acronym title from `/docs/TITLES.md` with a live, Canvas 2D animated parody scene performed by boss rigs in custom set dressing.

---

## 1. Boot Flow & Entry Rules

| Entry Path | Plays Splash? | Reason |
| --- | --- | --- |
| Electron desktop `.exe` launch | **Yes** | Plays fresh random title, bottom tagline, and parody scene on startup. |
| Browser connect / reload (`http://localhost:3000`) | **Yes** | Plays once on initial React mount. |
| Returning to Main Menu from a game mode | **No** | `splashActive` lives in session React state; never interrupts play loops. |
| Electron Bongo Boss overlay (`?bongoPet=1`) | **No** | Frameless transparent desktop pet must appear immediately without full-screen takeover. |
| Deep-link autostart (`?autostart=1`) | **No** | Automated mode launches jump directly into the requested mode. |
| Demo Mode loop | **No** | Demo cycles directly through playable modes without replaying boot splash. |

---

## 2. Typography & Composition Layout

- **Full-Viewport Stage**: High-DPI `<canvas>` fills `100vw × 100vh` with subtle cinematic letterbox bars (`clamp(28px, 6vh, 64px)`) so action reads cleanly at 16:9, ultrawide, and laptop aspect ratios.
- **Main Title (Front & Center)**:
  - Randomly selected from the **12 Favorites** in `/docs/TITLES.md`.
  - Oversized geometric display typography for the acronym (`W.T.F.`, `O.M.G.`, `F.M.L.`, `S.L.O.P.`, `J.A.N.K.`, `S.T.F.U.`, `G.T.F.O.`, `T.M.G.`, `B.O.S.S.`, `N.S.F.W.`, `R.P.G.`, `C.A.O.S.`) with crisp subtitle expansion directly beneath.
  - Backed by a soft radial dark contrast scrim so the title stays 100% legible over bright scenes (e.g., *Couch Gag*, *Office Printer Rage*) and high-glow scenes (e.g., *Beam Struggle Crater*).
- **Bottom Tagline (Bottom Center, Smaller Font)**:
  - Randomly selected from **all 4 categories (42 entries)** in `/docs/TITLES.md`:
    1. *Mildly Sarcastic / Dev Humor* (17)
    2. *Playfully Rude / Toilet Humor* (9)
    3. *Blue / Slightly Vulgar (Surprisingly Accurate)* (11)
    4. *Sneaky Backronyms for the Current Name* (5)
  - Selection always enforces `bottomTagline.acronym !== mainTitle.acronym` so the screen never repeats itself.
  - Subtle category micro-label sits just above or beside the skip hint (`Press any key or click to skip`).
- **Progress Hairline**: A slim `2px` bottom progress bar tinted with the active scene's `accentHex` fills smoothly from `0%` to `100%` over the scene's runtime (`24.0s–30.0s`).

---

## 3. Title & Tagline Pools (Synced with `/docs/TITLES.md`)

### Main Title Pool (12 Favorites)
- **W.T.F.** — *We Tried Focusing*
- **O.M.G.** — *One More Genre*
- **F.M.L.** — *Fifty Modes Later*
- **S.L.O.P.** — *Seriously Lavish Overkill Project*
- **J.A.N.K.** — *Jukebox, Arena, Nonsense, Keys*
- **S.T.F.U.** — *Stickfigures? That’s Fundamentally Unrelated*
- **G.T.F.O.** — *Genres Totally Fused Outright*
- **T.M.G.** — *Too Many Genres*
- **B.O.S.S.** — *Bloated Overkill Scope Syndrome*
- **N.S.F.W.** — *Not Stick-Fighting Whatsoever*
- **R.P.G.** — *Relentlessly Pivoting Genres*
- **C.A.O.S.** — *Chess, Arena, Opera, Slaps*

### Bottom Tagline Pool (42 Entries Across 4 Categories)
Exact entries drawn verbatim from `/docs/TITLES.md` across *Mildly Sarcastic / Dev Humor*, *Playfully Rude / Toilet Humor*, *Blue / Slightly Vulgar (Surprisingly Accurate)*, and *Sneaky Backronyms for the Current Name*.

---

## 4. Zero-Spoiler Boss Casting Policy

Per `AGENTS.md` §4E, **undefeated Boss Vault bosses must never have their names or metadata leaked** before the player defeats them.

`castSplashActors(compendium, count, rng)`:
1. Collects all **unlocked Boss Vault entries** (`compendium.defeated[id].kills > 0`) resolved via `BOSS_CATALOG`.
2. Includes the house prototype **Vector Overlord** (`PROTOTYPE_PLAYABLE_BOSS`).
3. Shuffles eligible real bosses without duplicates and draws up to `count`.
4. If the player has a fresh save or fewer unlocked bosses than `count`, fills remaining slots with **unnamed stylized stunt actors** (*Crimson Ronin*, *Cyan Striker*, *Gold Sovereign*, *Paper Guest* matte-paper style) so every scene still has a full, lively 2–3 actor cast with **zero spoilers**.

Visual rules:
- All actors render through the shared `RigCache` + `drawRigToCanvas` adapter (`src/rendering/canvas2dRigAdapter.ts`) using the real in-game IK stickfighter / South Park / themed rigs.
- Actors carrying `southParkSpec` always render strictly **matte** (`glowAlpha: 0`).
- Speech bubbles / comic SFX stamps adapt to matte paper styling when spoken by a South Park actor.

---

## 5. Parody Scene Storyboards (8 Scenes)

Each scene runs `24.0s–30.0s` (with `0.45s` fade-in and `0.5s` fade-out) and is driven by normalized progress `t = elapsed / duration` (`0 → 1`):

### 1. Bullet Time Rooftop (`matrix_rooftop` — *The Matrix* homage, `28.0s`, 2 actors)
- **Set Dressing**: Rain-slick emerald-black skyline, blinking red rooftop beacons, chunky AC condenser unit, parapet ledge, rooftop vent pipe, falling vertical digital rain.
- **Choreography**:
  - `0.00–0.22`: Both actors face off across the wet rooftop.
  - `0.22–0.65`: Right actor fires golden bullet bursts with expanding concentric slow-mo air ripples; left actor drops into dramatic backwards-lean bullet-time sway dodging each tracer.
  - `0.65–1.00`: Left actor snaps upright, charges forward, and launches skyward as green rain flares around the silhouette.
- **Reduced Flashing**: Softens muzzle flash and disables screen tremor.

### 2. Beam Struggle Crater (`dbz_beam_clash` — *Dragon Ball Z* homage, `30.0s`, 2 actors)
- **Set Dressing**: Cracked desert canyon walls, stratified mesa pillars, scorched crater rim, hovering dust rocks/pebbles, speed-horizon streaks.
- **Choreography**:
  - `0.00–0.20`: Both actors float/brace on opposite crater ledges powering up (`powerup`).
  - `0.20–0.78`: Twin giant energy beams (cyan left vs magenta right) fire and collide into a churning central sphere that oscillates left/right while pebbles levitate upward.
  - `0.78–1.00`: Central clash pushes toward center-right, swells into a stylized shockwave ring, and settles into drifting sparks.
- **Reduced Flashing**: Replaces harsh strobe orb pulsing with steady softened opacity.

### 3. The High Ground (`star_wars_lava` — *Star Wars* homage, `27.0s`, 2 actors)
- **Set Dressing**: Glowing molten lava river with animated current ripples, rising orange embers, stepped dark basalt cliff ledge on the left elevated clearly above the right bank.
- **Choreography**:
  - `0.00–0.25`: High-ground actor stands heroically elevated with a glowing cyan blade; low-ground actor paces below with a crimson blade (`"HIGH GROUND!"` micro-callout).
  - `0.25–0.72`: Low-ground actor leaps upward attempting a slash; mid-air saber clash sparks burst across the gap.
  - `0.72–1.00`: High-ground actor blocks calmly as the challenger lands back down in a crouch waving a shaking fist.
- **Reduced Flashing**: Keeps ember glow steady without white-frame impact flashes.

### 4. Crosswalk Showdown (`jojo_crosswalk` — *JoJo's Bizarre Adventure* homage, `25.0s`, 2 actors)
- **Set Dressing**: Golden-hour amber/violet sky, crisp striped urban crosswalk, utility poles, angled manga speedlines, floating violet stylized `ゴ` (*MENACING*) glyphs.
- **Choreography**:
  - `0.00–0.30`: Both actors march steadily across the crosswalk toward each other (`run`), glyphs rising around their silhouettes.
  - `0.30–0.70`: Both freeze in exaggerated mirrored power poses (`powerup` / `block`), manga radial speedlines blooming softly behind them.
  - `0.70–1.00`: Micro-camera push-in while `ゴ` glyphs intensify and drift upward with golden sunset dust.
- **Reduced Flashing**: Uses calm static radial lines instead of rapid speedline rotation.

### 5. Couch Gag Living Room (`sitcom_couch` — *The Simpsons* / animated sitcom homage, `24.0s`, 3 actors)
- **Set Dressing**: Warm salmon-pink matte living room wall, crooked framed sailboat painting, teal baseboards, chunky orange-brown sofa centered over a green oval rug, standing floor lamp, boxy wooden CRT TV on the side. Crisp thick black outlines emulate classic cel animation.
- **Choreography**:
  - `0.00–0.28`: Empty room holds for a beat with gentle lamp glow.
  - `0.28–0.60`: Actor 1 dashes in from left, Actor 2 sprints in from right, Actor 3 drops straight down from above through a puffs-of-dust burst.
  - `0.60–1.00`: All three bounce onto the couch together (`idle`/`flask`/`block` comic tableau) while the crooked sailboat painting tilts another 8° and dust clouds settle.
- **Reduced Flashing**: Fully matte flat fills, zero bloom/flash.

### 6. Bonfire Rest (`souls_bonfire` — *Dark Souls* homage, `29.0s`, 2 actors)
- **Set Dressing**: Gothic ruined cathedral arches in moonlit indigo haze, cracked flagstones, drifting pale ash, towering pale full moon, flickering coiled-sword bonfire right at center stage casting warm amber light.
- **Choreography**:
  - `0.00–0.35`: Actor 1 rests quietly beside the coiled sword bonfire (`block`/`downed` calm pose) watching embers spiral upward.
  - `0.35–0.72`: Actor 2 stalks in from the shadows menacingly wielding a heavy windup stance (`run` → `windup`).
  - `0.72–1.00`: Actor 2 abruptly lowers weapon, sits awkwardly beside the fire on the opposite side, and both gaze peacefully into the flames (`"BONFIRE LIT"` stamp).
- **Reduced Flashing**: Smooth gentle fire flicker only, no sharp light jumps.

### 7. Throne of Blades (`throne_blades` — *Game of Thrones* homage, `28.0s`, 3 actors)
- **Set Dressing**: Towering stone hall pillars, crimson cloth banners drifting lightly, slanted cold spotlight shaft from high window, falling snow motes, unmistakable fanned-blade silhouette throne mounted atop three stone steps.
- **Choreography**:
  - `0.00–0.30`: Actor 1 struts up the dais to claim the throne silhouette under the spotlight.
  - `0.30–0.68`: Actor 2 enters from left and bows/kneels in fealty (`downed`/`block` crouch pose).
  - `0.68–1.00`: Actor 3 sneaks directly behind the throne fanning arms wildly (`jump` / `flask` photobomb) while snow drifts across the beam.
- **Reduced Flashing**: Calm drifting snow and steady shaft light.

### 8. Office Printer Rage (`office_printer` — *Office Space* homage, `26.0s`, 2 actors)
- **Set Dressing**: Bright sunny sky with puffy stylized clouds, rolling grassy meadow field, distant suburban tree line, chunky beige office printer sitting center-stage on the grass with blinking green/red fault LEDs and drifting black smoke curls.
- **Choreography**:
  - `0.00–0.20`: Printer chugs and flashes `"PC LOAD LETTER"` paper jam bubble.
  - `0.20–0.80`: Two actors flank the printer and unleash synchronized `heavy`, `light3`, and `airSlam` beatdowns as crisp white paper sheets spin and flutter out across the sky.
  - `0.80–1.00`: Printer slumps slightly smoking with final floating paper confetti drifting lazily across the meadow.
- **Reduced Flashing**: Removes red LED strobe flicker and impact flash frames.

---

## 5b. Extended Parody Scene Pool (25 Additional Scenes — 33 Total)

Implemented across `src/rendering/splashScenesExtraA.ts` (13 Movie & TV Classics) and `src/rendering/splashScenesExtraB.ts` (12 Anime, Sci-Fi & Gaming Cinema) sharing helpers from `src/rendering/splashSceneShared.ts`. Every scene runs `24.0s–30.0s`, casts 2–3 zero-spoiler actors via `drawSplashActor()`, and honors Reduced Flashing and South Park matte-paper rules.

### Batch A — Movies & TV Classics (`src/rendering/splashScenesExtraA.ts`)
1. **Golden Briefcase Glow** (`pulp_briefcase`, `26.0s`, 2 actors) — *Pulp Fiction* trunk glow
2. **Rippling Water Cup** (`jurassic_cup`, `27.0s`, 2 actors) — *Jurassic Park* trembling cup
3. **Hex Carpet Corridor** (`shining_hallway`, `28.0s`, 2 actors) — *The Shining* hallway symmetry
4. **Flaming Tire Tracks** (`back_future_delorean`, `26.0s`, 2 actors) — *Back to the Future* 88 MPH tracks
5. **Proton Stream Chaos** (`ghostbusters_crossing`, `27.0s`, 2 actors) — *Ghostbusters* crossed streams
6. **Museum Steps Sunrise** (`rocky_steps`, `25.0s`, 2 actors) — *Rocky* steps climb
7. **Skyline Demolition** (`fight_club_windows`, `29.0s`, 2 actors) — *Fight Club* window silhouette
8. **Desert RV Cook** (`breaking_rv`, `28.0s`, 2 actors) — *Breaking Bad* desert RV
9. **Alphabet Fairy Lights** (`stranger_lights`, `29.0s`, 2 actors) — *Stranger Things* light wall
10. **Corner Diner Booth** (`seinfeld_diner`, `25.0s`, 3 actors) — *Seinfeld* diner booth
11. **Conference Room Panic** (`office_pretzel`, `24.0s`, 3 actors) — *The Office* whiteboard panic
12. **Twin Suns Dune Walk** (`mandalorian_pod`, `27.0s`, 2 actors) — *The Mandalorian* twin suns walk
13. **Red Light Courtyard** (`squid_red_light`, `30.0s`, 3 actors) — *Squid Game* freeze courtyard

### Batch B — Anime, Sci-Fi & Gaming Cinema (`src/rendering/splashScenesExtraB.ts`)
14. **Midnight Bike Slide** (`akira_slide`, `26.0s`, 2 actors) — *Akira* crimson bike slide
15. **Hex Warning Sync** (`evangelion_sync`, `28.0s`, 2 actors) — *Neon Genesis Evangelion* warning grid
16. **Twin Statue Waterfall** (`naruto_valley`, `29.0s`, 2 actors) — *Naruto* Final Valley clash
17. **Grand Horizon Bow** (`one_piece_going`, `26.0s`, 3 actors) — *One Piece* ocean deck
18. **Bastion Wall Swing** (`aot_wall`, `28.0s`, 2 actors) — *Attack on Titan* grapple swing
19. **Night Locomotive Clash** (`demon_slayer_train`, `27.0s`, 2 actors) — *Demon Slayer* train roof
20. **Crimson Moon Shrine** (`jjk_domain`, `30.0s`, 2 actors) — *Jujutsu Kaisen* moonlit shrine
21. **Rainy Neon Back-Alley** (`chainsaw_alley`, `26.0s`, 2 actors) — *Chainsaw Man* neon alley
22. **Cobalt Shoji Duel** (`kill_bill_hall`, `27.0s`, 2 actors) — *Kill Bill* cobalt backlit duel
23. **Rainy Forest Bus Stop** (`totoro_bus_stop`, `28.0s`, 2 actors) — *My Neighbor Totoro* umbrella stop
24. **Hologram Rain Balcony** (`blade_runner_rain`, `29.0s`, 2 actors) — *Blade Runner* neon rain
25. **Misty Alpine Wagon** (`skyrim_cart`, `27.0s`, 3 actors) — *Skyrim* awakening wagon

---

## 5c. HD 3D PBR Showcase Scenes (5 Additional Scenes — 38 Total)

Implemented in `src/rendering/splashScenesHd.ts` paired with the **lazy-loaded Three.js `Finale3DBossLayer`** overlay (`vendor-three` loads only when one of these 5 scenes is selected, and disposes its WebGL context immediately on exit). Uses real ACES Filmic PBR lighting, RoomEnvironment reflections, choreographed 3D poses, and Phase II shockwave ring + pillar VFX (disabled in Reduced Flashing):

1. **Giant Glove Arena** (`hd_master_gloves`, `29.0s`, `master_hand`) — *Platform Fighter* floating prism arena
2. **Kiln Eclipse Vigil** (`hd_cinder_eclipse`, `30.0s`, `malakor_soul_of_cinder`) — *Dark Fantasy* solar eclipse ash hill
3. **Neon Megastructure** (`hd_cyber_overdrive`, `28.0s`, `adam_smasher`) — *Cyberpunk Anime* wet neon canyon
4. **Crimson Moon Domain** (`hd_shrine_domain`, `30.0s`, `jjk_boss_sukuna`) — *Cursed Anime* mirrored crimson water
5. **Orbital Speedway** (`hd_mecha_skyline`, `28.0s`, `sg_boss_metal_sonic`) — *Retro Sci-Fi* chrome horizon speedway

---

## 6. Skip & Accessibility Mechanics

- **Any Keyboard Key**: Capture-phase `window.addEventListener('keydown', ..., true)` calling `e.preventDefault()` and `e.stopImmediatePropagation()` so the skip key never leaks into Main Menu hotkeys.
- **Pointer Click / Tap**: Clicking or tapping anywhere on the splash overlay dismisses immediately.
- **Gamepad Support**: `requestAnimationFrame` polls `navigator.getGamepads()` for newly pressed buttons (`button.pressed`) after an initial **`350ms` arming delay** so held inputs from desktop launch do not accidentally skip frame 1.
- **Fade Transition**: Manual skip triggers a crisp `0.22s` fade-out (or immediate exit on second press); natural completion plays a smooth `0.5s` fade-out before calling `onComplete()`.
- **Reduced Flashing**: Passed directly from `records.reducedFlashing` in `App.tsx`, softening intense beams, strobe LEDs, impact flashes, camera shake, and disabling 3D Phase II enrage flashes across all **38 scenes**.

---

## 7. Architecture & File Map

| File | Responsibility |
| --- | --- |
| `docs/TITLES.md` | Canonical source for the 12 favorite main titles and 42 categorized taglines. |
| `docs/SPLASHSCREEN.md` | This design specification, storyboard catalog, and boot-flow contract. |
| `src/game/splashScreenData.ts` | Pure, unit-testable data pools (`SPLASH_MAIN_TITLES`, `SPLASH_TAGLINES`, `SPLASH_SCENES` — **38 scenes**), `pickRandomSplashSelection()`, `createSplashSessionForScene()`, `createRandomSplashSession()`, and zero-spoiler `castSplashActors()`. |
| `src/rendering/splashSceneShared.ts` | Shared Canvas 2D drawing helpers (`drawSkyGradient`, `drawComicBubble`, `drawGroundShadow`, `drawSplashActor`) and math utilities. |
| `src/rendering/splashSceneRenderer.ts` | Core 8 parody scenes plus dispatcher routing all 38 scene IDs, vignette scrim, and letterbox bars. |
| `src/rendering/splashScenesExtraA.ts` | 13 movie and TV parody scenes (Batch A). |
| `src/rendering/splashScenesExtraB.ts` | 12 anime, sci-fi, and gaming cinema parody scenes (Batch B). |
| `src/rendering/splashScenesHd.ts` | 5 atmospheric backdrops paired with the lazy-loaded Three.js `Finale3DBossLayer` HD 3D PBR overlay. |
| `src/components/SplashScreenOverlay.tsx` | Full-viewport `z-[120]` React overlay managing `requestAnimationFrame`, high-DPI canvas sizing, lazy Three.js 3D layer mounting/teardown, title/tagline scrim typography, capture-phase skip listeners, gamepad polling, fades, and optional `sessionOverride` replay mode. |
| `src/components/MusicJukeboxModal.tsx` | Houses the **Splash Scenes (38)** replay tab with `All` / `2D Parodies` / `HD 3D PBR` filters, search input, and **Random Splash** launcher. |
| `src/game/splashScreenData.test.ts` | Unit tests locking 12 main titles, 42 categorized taglines, 38 scene uniqueness & durations (including 5 HD 3D scenes), non-repeating tagline selection, replay session helpers, and zero-spoiler casting guarantees. |
| `src/App.tsx` | Mounts `<SplashScreenOverlay />` on cold boot unless `?bongoPet=1` or `?autostart=1` is present, and mounts on-demand Jukebox replays via `sessionOverride`. |

---

## 8. Future Enhancements (Backlog)

- **Optional Splash Audio Sting**: Subtle per-scene Web Audio foley sting (rain wash, lightsaber hum, bonfire crackle, printer crunch) gated behind the user's global Mute preference and browser autoplay unlock.
- **Unlocked Scene Gallery**: Track which parody scenes the player has seen in `localStorage`.
