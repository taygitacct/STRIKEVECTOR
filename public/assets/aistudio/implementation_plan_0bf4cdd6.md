# Mode Drop-In Intro Splashes

Add snappy, selection-aware **`2–8s` launch intros** whenever a player starts an eligible game mode—wired cleanly into the existing launch sequence as **preview image zoom → intro splash → game mode menu**. *Mega & Sonic Boss Rush* debuts as the full flagship **HD 3D Three.js showcase** starring all 3 PBR bosses (*Dr. Eggman*, *Metal Sonic*, and *Chaos Zero*), while every other eligible game mode plays a cohesive themed placeholder card and audio sting.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Confirmed choices from clarification are locked below, with one subtle default called out for your review before execution.

- **Confirmed Decision 1 — Flagship HD 3D Showcase:** **Mega & Sonic Boss Rush** gets the full high-end engine showcase using all **3 live HD 3D PBR boss rigs** (*Chaos Zero*, *Metal Sonic*, and *Dr. Eggman*) inside a dedicated, lazy-loaded **Three.js WebGL2** diorama scene paired with a crisp **Canvas 2D** kinetic stage layer.
- **Confirmed Decision 2 — Settings Placement:** The persisted **Mode Intros** preference (`Full 2–8s` / `Quick 2s` / `Off`) lives inside **Settings → Display & Themes**, right beside *Graphics Quality* and *Reduced Flashing*.
- **Confirmed Decision 3 — Placeholder Intros for Other Modes:** Every other eligible game mode plays a **sleek themed placeholder card + procedural audio sting** tailored to that mode's accent palette, tagline, and active selection so the `preview image → intro splash → game mode menu` rhythm feels unified everywhere.
- **Default Note — Zero-Spoiler Handling on the Flagship Showcase:** For *Mega & Sonic*, all 3 iconic 3D boss models appear in the dramatic showcase formation immediately—if a boss has not yet been defeated in the Boss Vault, its nameplate reads `???` and its rim lighting shifts to a tense dark silhouette contour so it looks unmistakable and exciting without leaking Vault record details.
- **Default Note — South Park & Reduced Flashing Compliance:** Whenever *South Park* is active, the intro renders strictly as **flat matte construction paper** with zero glow, blur, or drop-shadow sheen. Whenever *Reduced Flashing* (or OS `prefers-reduced-motion`) is enabled, strobes, white flashes, camera whips, and rapid speedlines calm down to smooth fade/slide choreography while keeping full scene readability.

---

### 1. Overview & Core Concept

- **What It Does:** Intercepts mode launches immediately after the home-shelf preview box zooms full screen, plays a short `2.0–8.0s` skippable intro splash reflecting the active mode and player choices, then smoothly dissolves right into the destination game mode menu (pre-mounted underneath so there is zero black flash or loading seam).
- **Target Audience & Context:** Players moving from the Switch-style home shelf or **All Modes** gallery into any playable mode who want arcade-cabinet theatrical hype on their first launch—without slowing down speedrunners or repeat retries.
- **Key Value:** Elevates the moment you click a game mode from an instant screen swap into a cohesive console-grade reveal while demonstrating STRIKEVECTOR's full Three.js PBR + Canvas 2D + Web Audio capabilities.
- **Strict Mode Eligibility (Gaming Modes Only):**
  - *Included:* Core (*Survival*, *Story*, *Roguelike*, *Local Co-Op*, *Local PvP*, *Online*), *Dark Souls Gauntlet*, *South Park*, all **19 Themed Universes**, *Mega & Sonic Boss Rush* (**Flagship HD 3D**), *Vampire Survivors*, *Vectormon*, *Vectormon PvP*, *Vector Chess*, *Vector Brawl*, *Be the Boss*, *Core Siege*, *Draft Arena*, *Rhythm Boss Duel*, and *LATENT DRIFT*.
  - *Excluded:* Editors/utilities/companions (*Arena Forge*, *Bongo Boss*, *Training Lab*, *Boss Gallery*), dock modals (*Jukebox*, *Daily Challenges*, *Leaderboard*, *Settings*), **Demo Mode** rotation loops, instant **Retry / Rematch** restarts, and `?autostart=1` / `?bongoPet=1` deep links.

---

### 2. User Experience & Visual Design

#### Key Launch Sequence
1. **Preview Zoom Portal (`~380ms`):** The focused hero preview box expands from the Switch shelf (or **All Modes** gallery) directly to full viewport as it does today.
2. **Pre-Mounted Mode + Intro Splash (`2.0–8.0s` Full / `2.0s` Quick / `0s` Off):** The real mode menu mounts underneath immediately while the intro overlay plays seamlessly on top with zero frame seam.
3. **Instant Skip Anytime:** Any key press, click/tap, or gamepad button triggers a clean `0.2s` fade using capture-phase event gating so inputs never leak into the mode menu on frame 1.
4. **Pause Awareness:** If the tab blurs or loses visibility mid-intro, the intro timeline and audio sting pause cleanly until focus returns (or can be skipped immediately on click).
5. **Crossfade Dissolve (`0.45s`):** The final wipe clears cleanly onto the ready game mode menu or lobby screen with zero black frame.

#### Flagship Showcase: *Mega & Sonic Boss Rush* (`~5.8s` Full / `2.0s` Quick)
- **Stage Composition:** Full-bleed **Three.js WebGL2 PBR diorama** filling 100% of the viewport behind a crisp, unobstructed semantic DOM title overlay and thin bottom skip hint—never crowding the center silhouette zone.
- **Act-by-Act Choreography:**
  - *0.0s – 1.2s · Act shutter & Orbital Steel Stage:* Brushed dark slate hexagonal deck platform slides forward beneath warm/cool studio softboxes (`RoomEnvironment` reflections + horizon-matched deep cobalt fog), golden ring silhouettes sweep horizontally in parallax, and a subtle `ACT 1` shutter unlocks.
  - *1.2s – 2.8s · Trio Lock-In (3 HD 3D Bosses):* All three composite PBR models emerge with damped spring motion: **Dr. Ivo Eggman** hovering left-rear with amber cockpit speculars, **Metal Sonic** banking in right-center with cyan rim light and thruster glow, and **Chaos Zero** surging center-back with translucent aquatic cyan sheen—cycling through their native `windup` → `idle` animation poses.
  - *2.8s – 4.8s · Hero Accent Beat & Title Lockup:* Subtle FOV widen and smooth orbital camera arc frame the trio in a wide boss-rush formation while the crisp *Mega & Sonic Boss Rush* wordmark and `3-Act Rush · HD 3D Showcase` unboxed metadata line settle in over a soft measured gradient scrim (no pill badges, no floating side cards, no pulsating dots).
  - *4.8s – 5.8s · Clean Wipe Out:* Smooth vertical shutter reveal drops directly onto the mode's ready menu beneath.
- **Lighting & Material Craft:** Three-point studio rig (warm directional key light casting soft contact shadows on the GPU path, cool `HemisphereLight` fill, electric cyan & amber rim accents matching each boss's manifest palette), `ACESFilmicToneMapping`, `SRGBColorSpace`, and soft radial contact shadows grounding the deck.
- **Software WebGL & Fallback Safety:** Reads the actual GPU renderer string (`isSoftwareGl`) strictly to tune cost (pixel ratio `1.0`, shadows off, `afterDraw` pacing—identical scene composition, models, and layout). If WebGL2 is unavailable or loses context, automatically drops to an illustrated Canvas 2D trio silhouette stage so no void ever appears.

#### Sleek Placeholder Card for All Other Eligible Modes (`2.4–3.4s` Full / `2.0s` Quick)
- **Visual Direction:** Switch-glass inspired edge-to-edge full-screen card tailored dynamically with each mode's accent hue, subtle dual-tone ambient wash, mode icon crest, crisp display title, concise tagline, unboxed selection summary (`·` separators, zero pills), and a sleek timed progress hairline along the bottom edge alongside a quiet `Press any key to skip` cue.
- **South Park Override:** Flat matte `#171f2b` / construction-paper palette, hard-edged cutout title frame, zero gradients/glow/blur.
- **Typography & Cleanliness:** Reuses the project's existing display + body pairing with `tabular-nums` pacing, zero watermark ghost text, zero decorative pulsing dots, and zero fake status labels.

---

### 3. Key Product Decisions & Trade-Offs

- **Dedicated Multi-Boss Three.js Showcase Overlay vs. Reusing Single-Boss Layer:**
  - *Chosen Approach:* Build a dedicated, lazy-loaded multi-boss showcase renderer that reuses the project's existing procedural 3D boss builders (*Eggman*, *Metal Sonic*, *Chaos Zero*) and manifest specs directly inside one shared WebGL2 scene, then disposes all geometries, materials, textures, and the renderer immediately on unmount.
  - *Why:* The existing in-game 3D layer only mounts one boss at a time. Hosting all 3 in one scene delivers true studio inter-reflection, unified lighting, a single WebGL context, and zero duplicate GPU overhead.
  - *Alternatives Considered:* Three stacked WebGL canvases (heavy memory/context waste, especially on software WebGL) or a pre-rendered video (large asset weight, not selection-aware or zero-spoiler reactive).
- **Separate `ModeIntroOverlay` Above Mode Content (`z-[115]`) vs. Modifying Cold-Boot Splash:**
  - *Chosen Approach:* Keep mode drop-in intros strictly separate from the cold-boot parody splash screen so cold-boot scenes, Jukebox replays, and mode launch intros never share tangled state.
  - *Why:* Preserves zero regression on the existing 38 parody splash scenes and lets the destination mode menu pre-mount underneath cleanly.
- **Standalone Mode Intro Preference Store (`localStorage`):**
  - *Chosen Approach:* Persist the **Mode Intros** tier (`full` / `quick` / `off`, defaulting to `full`) in its own tiny `localStorage` module and expose it in **Settings → Display & Themes**.
  - *Why:* Keeps the global save schema untouched, allows instant headless unit testing of eligibility/duration math, and defaults gracefully if storage is unavailable.
- **Procedural Web Audio Sting Routed Through Global Buses:**
  - *Chosen Approach:* Synthesize a short, mode-matched launch sting (metallic ring arpeggio + sub-boom for *Mega & Sonic*, crisp chord shimmer for *LATENT DRIFT*, dry comic snare-pop for *South Park*, muted chime for others) routed cleanly through existing `sfxBus` / `master` so *Master*, *SFX*, and *Mute* govern it automatically with immediate cancel on skip.
  - *Why:* Zero external MP3 loading delays or 404 risks, and zero clash with background music tracks.

---

### 4. Technical Architecture & Data Strategy

```
┌──────────────────────────────────────────────────────────────────────┐
│                   Switch Home Shelf / All Modes                      │
│          (Preview Image Zoom Portal — 380ms sv-launch-portal)        │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ onLaunchMode(mode)
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│                 Mode Intro Orchestrator & Gate (App)                 │
│  • Checks Eligibility (gaming modes only; skips tools/demo/retries)  │
│  • Reads persisted preference: Full (2–8s) | Quick (2s) | Off        │
│  • Pre-mounts destination mode screen immediately underneath         │
└──────────────┬───────────────────────────────────────┬───────────────┘
               │                                       │
       [Mega & Sonic]                         [All Other Modes]
               ▼                                       ▼
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ Flagship HD 3D Diorama Layer │        │ Themed Placeholder Card View │
│ • Three.js WebGL2 (lazy)     │        │ • Mode accent dual-tone wash │
│ • Eggman + Metal + Chaos 0   │        │ • Crest + title + selection  │
│ • RoomEnvironment + 3-pt rig │        │ • Strict South Park matte    │
│ • Software-GL pacing & 2D FB │        │ • Reduced-flashing safe      │
└──────────────┬───────────────┘        └──────────────┬───────────────┘
               └───────────────────┬───────────────────┘
                                   ▼
                 ┌───────────────────────────────────┐
                 │  Unified ModeIntroOverlay (z-115) │
                 │  • Capture-phase instant skip     │
                 │  • Tab-blur pause & resume        │
                 │  • Procedural audio sting (sfxBus)│
                 │  • Clean dispose on exit / skip   │
                 └─────────────────┬─────────────────┘
                                   │ 0.45s dissolve (or 0.2s skip)
                                   ▼
                 ┌───────────────────────────────────┐
                 │   Destination Game Mode Menu      │
                 │   (Pre-mounted, zero frame seam)  │
                 └───────────────────────────────────┘
```

- **Data Model & State:**
  - `ModeIntroPreference`: `'full' | 'quick' | 'off'` (persisted locally; default `'full'`).
  - `ModeIntroPlan`: Resolved deterministically per launch from mode ID, preference tier, *Reduced Flashing*, *South Park* mode, and optional unlocked boss IDs → `{ eligible, kind: 'hd3d_mega_sonic' | 'placeholder_card', durationSec, title, kicker, subtitle, accentHex, mattePaper, audioProfile, bosses[] }`.
  - Pure unit tests cover: eligibility filtering (excluding *Arena Forge*, *Bongo Boss*, *Training Lab*, *Demo Mode*, retries, deep links), duration scaling across `full` / `quick` / `off`, *South Park* matte flag enforcement, *Reduced Flashing* flags, and zero-spoiler `???` naming for undefeated bosses.
- **Interactive Component & State Mapping:**
  - **Settings → Display & Themes:** Clicking the *Mode Intros* row cycles `Full (2–8s) → Quick (2s) → Off` and saves immediately.
  - **Launch Trigger (Home Shelf & All Modes):** After the preview zoom completes, the orchestrator evaluates the plan; if `'off'` or ineligible, enters the mode immediately; otherwise sets `activeModeIntro` while also mounting/switching to the mode underneath.
  - **Skip / Finish / Unmount:** Any capture-phase key/click/gamepad event calls `skip()` (`0.2s` fade, stops sting, prevents input leak); natural timer completion triggers the `0.45s` wipe; unmount cancels `requestAnimationFrame` / `afterDraw` timers, stops audio, and fully disposes Three.js geometries, materials, environment maps, and renderer context.
  - **Error & Context-Loss Recovery:** Listeners for `webglcontextlost` and `webglcontextrestored` (plus try/catch around WebGL2 creation) seamlessly fall back to a stylized Canvas 2D showcase backdrop if WebGL2 fails—zero black void and zero uncaught errors.
- **Documentation Sync:** Upon completion of implementation, update `docs/TODO.md` (§10 Phase 5), `README.md`, `CHANGELOG.md`, and `AGENTS.md` to document the new Mode Drop-In Intro pipeline and flagship *Mega & Sonic* HD 3D showcase.
