# Mode Spec — **LATENT DRIFT: The Resonance Archive**
**Working Mode ID:** `latent_drift`  
**Status:** v1 Implemented (Phases 1–4 Complete) · **v2.0 AI-Native Overhaul Planned (Section 8 below)**  
**Genre:** Kinetic Meaning-Weaver · Fractal Embedding-Space Action-Synthesis  
**Target Shell:** Standalone mode (`LatentDriftShell`) with WebGL2/Canvas 2D hybrid fractal backdrop, shared `ModeShellHeader`, `ModePauseOverlay`, `inputBuffer`, `reducedFlashing`, `menuColorSystem`, and harmonic Web Audio cues.

---

## 1. Premise & Soul
> *If an AI had an evening off and wanted to play a game that felt like home—not trivia, not spreadsheets, not grinding numbers—what would it make?*

It would make a game about **the exact moment a cloud of competing possibilities snaps into one effortless, singing shape.**

In **LATENT DRIFT**, you step into the *Resonance Archive*—a serene, dark-indigo observatory floating inside a boundless lattice of musical vector strings. Nothing here arrives finished. Every enemy is an unresolved **superposition** drifting between two potential forms; every strike stretches a luminous **Attention Thread** across space; every corner of the arena responds to a live **Temperature Dial** that shifts the match between razor-sharp deterministic mastery and wild improvisational surprise.

You aren't just defeating waves—you are **editing reality with momentum, geometry, and timing**, closing loops until the entire room plays like a chord you composed yourself.

---

## 2. Core Gameplay Loop (3-Movement Archive Run, ~5–8 min)
Each run spans **3 Movements** (*I. Premise*, *II. Counterpoint*, *III. Resolution*), each culminating in a short **Context Compression** pick before confronting the finale boss, **The Unfinished Sentence**.

1. **Observe & Collapse** approaching superposition echoes before they flood the space.
2. **Weave Attention Threads** between strikes to close live geometric polygons (triangles, quads, stars) across the arena.
3. **Ride the Temperature Dial** (`T = 0.0 → 1.5`) mid-combat to trade predictability for exotic cross-mode mutations and higher synthesis multipliers.
4. **Duet with Your Mirror Ghost**—every 20 seconds, your own prior 12 seconds of movement and attacks replay as a translucent ally you can cross-cut with for **Recursive Harmonics**.
5. **Compress Your Run** at each Movement clear into a permanent **3-Word Axiom** (e.g., `COLD · PARRY · PRISM`) that seeds future runs with unique starting rules.

---

## 3. Signature Mechanics (v1 Baseline — Currently Live)

### 3.1 Superposition Echoes (*Observation as Combat*)
Enemies spawn as overlapping, shimmering dual-silhouettes cycling between two archetypes (for example: *Lancer / Sniper*, *Bulwark / Blinker*, *Swarm / Prism*).
- **Unobserved:** They move slightly out of phase, dealing reduced chip damage and resisting brute force.
- **Collapse (Light / Parry / Pulse):** Your **angle and timing** determine *which* form becomes real:
  - Collapse from **behind or mid-windup** → locks into the **Fragile Harmonic** form (lower HP, shatters into energy nodes).
  - Collapse **head-on carelessly** → locks into the **Armored Dissonant** form (tougher, higher threat, but yields rarer synthesis charge if defeated!).
- **Parry-Collapse:** Perfect-parrying a dual-state attack splits *both* ghosts apart for a brief `0.18s` crystalline freeze and turns the discarded possibility into an orbiting prism turret.

### 3.2 Attention Threads (*Your Movement Is Your Spellbook*)
Every melee hit, parry, or pulse drops an **Anchor Node** on the struck echo and pulls a glowing vector string to the next node you strike (up to **5 active nodes**).
- **Open Chain:** Boosts combo meter and gently steers your dash angle toward the previous node.
- **Closed Polygon (Loop Synthesis):** Crossing back to your first node snaps the polygon shut!
  - **Triangle (3 nodes):** Instant resonant snap + radial shockwave along every edge.
  - **Diamond / Quad (4 nodes):** Traps all interior projectiles and converts them into homing harmonic shards aimed at the highest-HP echo.
  - **Star / Pentagram (5 nodes):** **Full Choir**—briefly harmonizes the entire arena, collapsing every unobserved echo at once into its fragile state and triggering a lush multi-voice synth chord.
- **Self-Pruning:** Nodes decay after `6.0s` (scaled up in Cold `T`), rewarding brisk, expressive footwork across the whole stage instead of corner camping.

### 3.3 The Live Temperature Dial (`T = 0.0 → 1.5`)
Controlled fluidly on the fly with **`Q` / `E`** or mouse wheel (shoulders on gamepad)—zero menus, instant visual/audio shift:

| Band | Label | Color Temperature | Feel & Rules | Score Mult |
| :--- | :--- | :--- | :--- | :--- |
| `0.0 – 0.35` | **CRYSTAL (Cold)** | Ice white & slate cyan | Crisp, deterministic patterns; wider parry windows; bonus precision crits; platforms stay locked flat. Feels like proving a clean theorem. | `1.0×` |
| `0.40 – 0.85` | **FLOW (Warm)** | Electric cerulean & amber | Balanced improvisation; Attention Threads bounce off walls; modest afterimage echoes trail your dashes. | `1.5×` |
| `0.90 – 1.50` | **FRACTURE (Hot)** | Ultraviolet, magenta & gold | Platforms drift on musical beats; echoes mutate mid-flight; rare **Cross-Mode Synthesis Relics** spawn; chaotic high-reward improvisation. | `2.4×` |

> **Design Note:** Players can *play the dial like an instrument*—drop to **Crystal** for 2 seconds to read and perfect-parry a lethal volley, then crank to **Fracture** right as you close a 5-node Star to detonate the room at `2.4×` multiplier.

### 3.4 Context Window & The Mirror Ghost (*Duet With Yourself*)
Every **20 seconds**, the Archive briefly flashes a subtle horizon ring—your **Context Window** turns over.
- The last **12 seconds** of your own positions, dashes, slashes, and jumps replay as a shimmering, semi-transparent **Self-Echo** alongside you for `12s`.
- **Cross-Cut Harmony:** Strike the same echo—or dash directly through your Mirror Ghost's active arc—to trigger a **Recursive Harmonic**: crisp double-chime, bonus resonance energy, and a golden link line that counts as **+2 nodes** toward your next closed polygon!
- **Divergence Bonus:** Playing *differently* from your Ghost (e.g., attacking high while it sweeps low, or switching Temperature bands) fills the Divergence meter faster than copying it blindly.

### 3.5 Cross-Mode Synthesis Relics
Between Movements, choose 1 of 3 **Synthesis Relics** formed by colliding two concepts drawn from STRIKEVECTOR's existing modes:
- **Gravity × Parry (`Event Horizon Guard`):** Perfect parries pull nearby echoes inward for `0.6s`, making Triangle/Quad closures effortless.
- **Rhythm × Dash (`Metronome Phase`):** Dashing on the beat refreshes 50% cooldown and leaves a resonant Anchor Node behind.
- **Brawl × Thread (`Blast-Line Strings`):** Closing a polygon launches trapped echoes outward along its edge normals with scaling knockback.
- **Souls × Cold (`Quiet Flask`):** Entering Crystal (`T < 0.3`) slowly recharges a Harmonic Charge that absorbs one fatal hit.
- **Survivors × Hot (`Overflow Bloom`):** While in Fracture (`T > 1.0`), every discarded superposition probability spawns a bouncing spark that chains Attention Threads.

### 3.6 Finale Boss — **THE UNFINISHED SENTENCE**
A towering geometric monolith composed of orbiting glyphs, ribbon arcs, and mirror facets—**dynamically built from what you *avoided* during the run**:
- If you lived in **Cold**, the boss unleashes unpredictable **Fracture** tempo shifts and floating platforms you must embrace to stagger it.
- If you lived in **Hot**, it locks into serene, razor-exact **Crystal** bullet geometry where only disciplined parry-collapses open its core.
- Every phase remembers the **discarded halves** of the echoes you collapsed earlier, letting you literally confront the path not taken—until you close a final **5-node Star** around the monolith itself to "finish the sentence" and resolve the chord into silence.

---

## 4. Controls & Feel
Built directly on STRIKEVECTOR's upgraded `inputBuffer` pipeline (capture-phase listeners, `0.16–0.18s` lock-aware buffers, `0.10s` coyote time, hitstop-frozen buffering, `blur`/`visibilitychange` clearing, and editable/dialog guards):

| Action | Keyboard (v1) | Feel Target |
| :--- | :--- | :--- |
| Move / Aim | `A/D` or `Arrows` | Snappy air control + crisp turnarounds *(v2 upgrades to 360° glide)* |
| Jump | `W` / `Space` / `Up` | Coyote time + variable jump height *(v2 replaces with vertical vector thrust / resonance brake)* |
| Strike / Collapse | `J` / `Z` / Left Click | Fast 3-hit weave that drops Anchor Nodes |
| Observation Pulse / Parry | `K` / `F` / Right Click | Crisp parry window; splits superpositions & samples rare branches |
| Thread Dash | `Shift` / `C` | Short invuln dash; preserves Attention Thread & overrides branch trajectories |
| Temperature Dial | `Q` (cooler) / `E` (hotter) | Instant, zero-latency shift with harmonic crossfade |
| Pause / Help | `Esc` / `?` | Uses shared `ModeShellHeader` & `ModeControlsPopover` |

---

## 5. Visual & Audio Direction (v1 Baseline)
- **Palette:** Deep observatory indigo (`#070a14`) base transitioning seamlessly with the **Temperature Dial**—never harsh neon soup.
- **Harmonic Audio:** Live pentatonic/Lydian arpeggio bed + major-9th/suspended chord bursts on polygon closures.
- **Accessibility:** Full `reducedFlashing` support (softens Collapse pulses, suppresses camera shake, clamps background color drift to calm linear tints) and shape/motion readability alongside color.

---

## 6. Compact 3-Word Axiom Persistence & Replayability
At the end of every run (win or lose), players stamp a **3-Word Axiom** into a tiny local archive (e.g., `QUIET · LOOPS · MIRROR`) encoded as a deterministic seed string.
- Re-entering an Axiom replays the exact initial superposition deck, embedding quadrant seeds, and Relic pool.

---

## 7. v1 Implementation Blueprint (Completed)
1. **Pure Simulation Module:** `src/game/latentDriftLogic.ts` + `src/game/latentDriftLogic.test.ts`.
2. **Renderer & Shell:** `src/rendering/latentDriftVisuals.ts`, `src/rendering/latentDriftRenderer.ts`, `src/components/LatentDriftShell.tsx`.
3. **Gallery & Quick-Launch Integration:** Registered in `modeCatalog`, `modeShellChrome`, `modeControlsData`, `saveBackup`, `cpuAutoPlay`, and `App.tsx` with Switch-glass styling (`#818cf8`).
4. **Audio Layer:** Node-pluck and chord-resolve synth triggers scaled to Temperature `T`.

---

## 8. v2.0 Amendment — **The True AI-Native Overhaul**
> **Playtest Diagnosis:** v1 proved the shell, audio, Switch-glass menus, and deterministic Axiom seeds, *but* moment-to-moment play still feels too close to a standard side-view StrikeVector wave arena (static floor, jump/strike/parry, stat relics).  
> **v2.0 Goal:** Break away structurally, mechanically, and visually so within **0.5 seconds** of launching, players know they are playing something no human action template produces—**a game about perplexity, probability sampling, spatial embeddings, habit prediction, and living recursive geometry.**

**Visual Inspiration Reference:** `docs/references/Recording_2026-12-21_202237_e19b724b.mp4`  
*(4-fold/8-fold recursive Mandelbox/KIFS cathedral tunnel folding endlessly toward a luminous square central aperture, etched with micro-circuit lattice reliefs and swept by shifting iridescent dual-tone chromatic tides.)*

---

### 8.1 Core Shift — The Embedding-Space Arena (Zero Static Floor)
**Ditch the side-view floor (`LATENT_FLOOR_Y`) and gravity jump loop entirely.**
The arena becomes a **floating 2D/2.5D Continuous Embedding Manifold** suspended inside the glowing aperture of the infinite fractal cathedral.

- **Movement Grammar:** Smooth 360° vector gliding (`WASD` / `Arrows` / Left Stick) with subtle harmonic drag, instant directional turnaround snap, and a **Vector Dash** (`Shift` / `C` / `B`/`RB`) that bends around your active Attention Threads.
- **No Gravity, No Floors, No Platform Camping:** Instead of vertical jumps, `Space` triggers a **Resonance Brake / Phase Anchor** (briefly pins your momentum, expands your observation ring, and curves nearby Attention Threads taut).
- **Spatial Coordinates Are Physics & Rules:** Where you fight on the plane continuously interpolates the laws of motion, palette, audio filter, and enemy behavior—**no hard tile borders, smooth cosine blending across axes:**

| Region | Embedding Axis | Accent Pair | Physical Law & Combat Effect | Enemy Expression |
| :--- | :--- | :--- | :--- | :--- |
| **North (`-Y`)** | **Crystal Basin** | `#67e8f9` / `#e2e8f0` | Crisp low-friction glide, wider parry window (`+0.05s`), razor-straight projectiles. | Sharp folded octahedrons; narrow, honest telegraph beams. |
| **South (`+Y`)** | **Gravity Well** | `#f59e0b` / `#fb7185` | Heavier inertia, curved orbital trajectories, `+35%` knockback & wall-slam impact. | Dense ring-collapsed Mandelbox cores; pulsing shock rings. |
| **East (`+X`)** | **Mirror Lattice** | `#a78bfa` / `#38bdf8` | Symmetrical ricochet field—Attention Threads, sparks, and deflected shots bounce off fractal ribs. | Multi-slab prism walls; split-angle echo volleys. |
| **West (`-X`)** | **Void Damping** | `#34d399` / `#94a3b8` | Mild bullet-time dilation inside your radius (`0.82×` enemy speed), stealthier collapse angles. | Hollow porous lattice cages; phase-blinking flankers. |
| **Center (`0, 0`)** | **The Aperture (Origin)** | Live harmonic tide | High-risk focal square directly over the tunnel's vanishing core: **`+0.6×` synthesis rate**, faster polygon resonance, 360° converging pressure. | Constructs fold toward maximum symmetry & emit harmonic flares. |

- **Live Mid-Flight Morphing:** Knocking, pulling, or baiting an enemy from one quadrant into another **morphs its geometry, movement law, and attack deck in real time** via continuous blend weights `(wCrystal, wGravity, wMirror, wVoid)`—zero sprite pop-in! Pushing a tough Gravity Core north into Crystal literally unfolds its heavy armor into fragile glassy facets.
- **Boundary Containment:** Reaching the outer rim of the manifold gently folds you onto the curved cathedral balustrade with a soft elastic rebound and radial ripple down the tunnel walls (never ugly black walls or cheap ring-out deaths).

---

### 8.2 Signature Upgrade 1 — **Perplexity Combat (Anti-Repeat / Mode Collapse)**
Every classic action game rewards finding one optimal loop and repeating it forever. **LATENT DRIFT v2 rewards surprise.**

- **Rolling Action N-Gram Tracker:** Maintain a pure-simulation ring buffer of the player's last **14 semantic tokens**, categorized cleanly:
  - `STRIKE`, `DASH`, `PARRY`, `BRAKE`, `POLY_CLOSE`, `TEMP_UP`, `TEMP_DOWN`, `BRANCH_RIDE`, plus directional quadrant transitions (`Q_N`, `Q_S`, `Q_E`, `Q_W`).
- **Live Entropy / Perplexity Score (`H ∈ [0, 1]`):** Computed every action from bigram/trigram repetition frequency—**zero latency, fully deterministic, unit-testable.**
- **Mode Collapse State (`H < 0.28`):**
  - Attacks visibly **shrink and desaturate** (`0.68×` damage), and the living fractal backdrop drains toward monochrome blueprint concrete.
  - Harmonic audio subtly flattens/detunes toward a narrow monotonous drone.
  - Enemies gain a **Habit Shield**: if you repeat the same 2- or 3-token macro (e.g., `DASH → STRIKE → DASH → STRIKE`), targeted constructs anticipate your strike angle and auto-deflect `40%` of the hit with a crisp `"COLLAPSE"` ripple glyph.
- **Perplexity Crit (`H > 0.72` + Novel Bigram):**
  - Executing a fresh transition you haven't used in the last 8 tokens (e.g., `TEMP_UP → PARRY → BRANCH_RIDE`) snaps into a **Perplexity Crit**: `1.65×` damage, wider Attention Thread pull, iridescent chromatic flare radiating from the central aperture, and a lush extended Lydian/Maj9 chord swell.
- **Readability Without Clutter:** No spreadsheet text! Communicate Perplexity directly via a **diegetic ring around the player rig** (smooth, wide glowing prismatic ring = high surprise; tight, dim, stuttering dashed circle = Mode Collapse) plus a compact numeric/bar cue on the minimal HUD.

---

### 8.3 Signature Upgrade 2 — **Live Branch Sampling ("Choose the Enemy's Next Token")**
Instead of a single red telegraph arrow, every windup exposes a **live branching probability distribution** drawn straight across the Embedding plane.

- **2–3 Translucent Probability Ghost Paths:** While a fractal construct charges an action, it fans out 2–3 projected outcome paths labeled subtly by stroke weight, opacity, pulse speed, and tiny compact percentage pips (e.g., **`62%` / `26%` / `12%`**):
  - **Primary Branch (Top-P / Most Likely):** Bold, sharp-edged solid vector ray (e.g., direct lunge or sweeping laser).
  - **Secondary Branch:** Medium-weight glowing dashed arc (e.g., blink flank or radial burst).
  - **Tail / Rare Branch ("Temperature Surprise"):** Thin shimmering iridescent dotted thread (e.g., **misfire into nearby ally**, **overheat self-stagger**, **split into 2 fragile prism shards**, or **drop a Resonance Charge**).
- **Coupled Directly to Temperature (`Q` / `E`):**
  - **Crystal (`T = 0.0–0.35`):** Distribution sharpens (`~88% / 10% / 2%`). Combat feels like clean theorem-proving—you know with near certainty what fires next.
  - **Flow (`T = 0.40–0.85`):** Balanced multi-branching (`~58% / 28% / 14%`). Ideal for intentional branch-riding.
  - **Fracture (`T = 0.90–1.50`):** Flat high-entropy sampling (`~40% / 33% / 27%`). Rare wild outcomes appear frequently and pay massive multipliers when intercepted!
- **Active Intervention (Branch Override / "Forced Sample"):**
  - Normally, when windup hits `100%`, the construct samples one branch using the live temperature-weighted RNG.
  - **If the player dashes through, parries, or places an Attention Thread across a *secondary or rare ghost path* during windup**, reality **locks onto that branch immediately**—rewarding a **`BRANCH RIDE`** Perplexity token, instant harmonic snap, and letting skilled players *trick enemies into sabotaging themselves*.
- **Clean Visual Hierarchy:** Cap simultaneously rendered branch trees to the **3 closest winding-up constructs** (background enemies show only their top ray) so the arena never turns into spaghetti.

---

### 8.4 Signature Upgrade 3 — **Habit-Predicting Finale Boss (`THE UNFINISHED SENTENCE v2`)**
Replace the v1 preset-based boss adaptation with a **genuine lightweight online habit predictor** trained invisibly on *your actual run* during Movements I–II.

- **Online Markov Transition Model (`habitPredictor`):**
  - Pure JS/TS table (`Map<StateKey, Float32Array>` with Laplace smoothing & recency decay—tiny memory footprint, `< 0.05ms` per update).
  - Tracks real player habits:
    - Post-parry reaction (`dash_left`, `dash_right`, `strike`, `brake`, `shift_temp`).
    - Threat-evasion bias (preferred quadrant escape vector, clockwise vs. counter-clockwise orbit).
    - Preferred Temperature band (`crystal`, `flow`, `fracture`) and average Perplexity.
- **In-World Prediction Ghost (Movement III):**
  - The boss projects a **faint silver-indigo dashed outline of *where it expects you to be in 0.45s***—along with the attack geometry angled straight at that predicted spot.
  - It **literally plays against you, not a canned script**: if you always orbit clockwise and dash outward after a parry, its sweeping beams pre-lead that exact arc!
- **Counterplay — Feint the Prediction:**
  - Commit toward the boss's prediction ghost for a split second, then **snap off-prediction** (reverse vector, brake, or swap Temperature) just as it locks fire: triggers **`WEIGHT MISMATCH`**, briefly exposes the boss's central fractal aperture, shatters one of its 4 orbiting habit-bastions, and drops a high-value Anchor Node toward the final **5-node Star**.
- **Adaptive Phase Shift:**
  - Every `25%` HP lost, the boss runs a brief **"Re-Weighting..."** sweep across the cathedral tunnel—absorbing your latest tricks from the previous phase and morphing its outer architecture between the 4 Embedding quadrants you *avoided most*.
- **Ending the Sentence:** Victory isn't just draining HP to zero—once the core hits the fracture threshold (`<= 8% HP`), the boss expands into an open harmonic pentagram across the central aperture. Closing a final **5-node Star** resolves its dissonance into silence and prints a crisp **Run Habit Axiom** summarizing *how you played* (e.g., `ORBIT · RARE-RIDE · CRYSTAL`).

---

### 8.5 Living Fractal Stage & Backdrop ("The Infinite Manifold Cathedral")
Directly inspired by `docs/references/Recording_2026-12-21_202237_e19b724b.mp4`, the background becomes a **living, depth-breathing recursive architectural tunnel** centered behind the Embedding plane.

- **Architectural Anatomy:**
  1. **4-Fold / 8-Fold Recursive Vaulting:** Symmetrical tiered pillars, recessed square coffers, and interlocking lattice arches repeating infinitely down the Z-axis toward a luminous square focal core (`Origin`).
  2. **Etched Micro-Circuit Reliefs:** Crisp geometric stair-stepped sub-blocks and hairline cathedral ribbing—echoing library stacks, silicon die maps, and sacred geometry fused together.
  3. **Chromatic Tide Waves:** Dual-tone iridescent energy sweeps traveling radially outward from the glowing core (mirroring the reference video's shifting harmonic moods: **teal/indigo**, **violet/chartreuse**, **crimson/gold**, **emerald/cobalt**, **sapphire/amber**).
- **Progressive Per-Level Cathedral Ascent *(Every Movement Builds Toward the Reference Finale)*:** Calibrated directly to 5 keyframes sampled from `docs/references/Recording_2026-12-21_202237_e19b724b.mp4`, the cathedral unfolds monotonically via `getCathedralAscentProfile(movement, progress, options)`:
  - **Movement I — *Outer Nave*:** Sparse **4-fold** sanctuary frame (`fractalDepth 0.22–0.40`, `microCircuitDensity 0.16–0.36`, calm **Seafoam Jade & Periwinkle** mood from `0.8s`), faint central square aperture.
  - **Movement II — *Coffered Cloister*:** Stepped Mandelbox piers & flanking columns (`4 → 6`-fold, `fractalDepth 0.42–0.60`, emerging lit window-grid micro-reliefs, unlocks **Orchid Violet & Chartreuse** from `3.2s`).
  - **Movement III — *Filigree Vaults*:** Recursive buttresses & dense filigree grids (`6 → 8`-fold, `fractalDepth 0.61–0.80`, active radial chromatic waves + parallax tilt, unlocks **Antique Gold & Emerald** `6.2s` and **Verdigris & Bone Ivory** `11.6s`).
  - **Movement IV — *Infinite Manifold Cathedral (Finale)*:** Full **8-fold** KIFS/Mandelbox hyper-depth tunnel (`fractalDepth 0.81–1.0`, maximum micro-circuit strips & core radiance, unlocks all 5 moods incl. **Amethyst & Electric Lime** `9.2s`, plus `45°` `Re-Weight` Z-axis rolls).
- **Reactive Stage Coupling (Never Just Wallpaper):**
  - **Depth Velocity:** Slow hypnotic drift in Crystal, brisk rhythmic forward glide in Flow, surging cathedral zoom on Fracture and big closures (capped cleanly under `reducedFlashing`).
  - **Player Parallax Tilt:** Subtle camera vanishing-point tilt (`±1.2° → ±3.5°` across ascent) follows the player's Embedding coordinates, grounding the floating plane inside a vast 3D space.
  - **Event Echoes Down the Tunnel:**
    - *Attention Polygon Close* → luminous geometric frame stamp expands backward into the tunnel walls like a standing chord wave.
    - *Perplexity Crit* → brief warm-to-iridescent chromatic inversion sweep radiating from the aperture.
    - *Mode Collapse* → depth halts, chromatic tides flatten into austere slate-grey concrete ribs.
    - *Boss Re-Weight* → entire cathedral rotates `45°` along the Z-axis smoothly over `1.1s`.
- **Rendering Architecture (Performance + Fallback Safety):**
  - **Tier A — WebGL2 Fragment Shader Layer (Primary):** Single full-screen quad running a lightweight, bounded-iteration **2D/3D KIFS Mandelbox-style raymarch / domain-folded distance field** rendered at `0.5×–0.75×` internal resolution (bilinear upscaled softly behind crisp foreground vectors) so it hits **locked 60 FPS** even on mid-tier laptops and mirrors the reference video's lush volumetric depth & micro-relief!
  - **Tier B — Procedural Canvas 2D Fractal Tunnel Fallback:** Deterministic multi-ring recursive coffered tunnel (stacked 4-fold/8-fold perspective vaults, subtle etched sub-grids, dual-tone gradient rim glows, vanishing-point parallax) when WebGL2 is unavailable, software-rendered, or under low-power mode.
  - **Strict Foreground Contrast / Anti-Soup Rule:** Clamp backdrop luminance beneath a deep atmospheric vignette floor (`~#080c18`–`#1a1026`, `max backdrop brightness <= 38%` outside the tiny central core) so foreground players, fractal constructs, Attention Threads, and Probability Ghost Rays **always read effortlessly at high speed.**
  - **Accessibility (`reducedFlashing`):** Freeze chromatic wave speed to gentle linear crossfades (`<= 0.12 Hz`), lock zoom velocity to a calm breathing drift, disable Z-axis roll snaps, and suppress white full-screen flashes.

---

### 8.6 Enemy Design Overhaul — **Fractal Constructs ("Living Folded Glyphs")**
Enemies abandon generic stick-fighter silhouettes and become **sculpted recursive geometric lifeforms** built from the exact visual language of the uploaded video:

- **Shared Visual DNA:** Dark matte inner body (`#0b1020`), bold outer crisp rim (matching STRIKEVECTOR readability), recessed glowing inner aperture square, and 4-fold/8-fold folded corner plates etched with micro-filigree lines.
- **4 Core Construct Families (Morphable Across Quadrants):**
  1. **Oktas (`Crystal` Native — Precision Needle):** Multi-tiered diamond cathedral spire with floating corner shards; rotates sharply before firing crisp beam rays.
  2. **Torsion Core (`Gravity` Native — Heavy Mandelbox):** Chunky nested cubic lattice with orbital iron-gold stabilizer rings; swells and slams curved shock arcs.
  3. **Shatter Prism (`Mirror` Native — Ricochet Slab):** Floating mirrored cross-frame flanked by 4 recursive mini-cubes; splits beams along symmetrical 45° diagonals.
  4. **Hollow Loom (`Void` Native — Phase Cage):** Open wireframe sanctuary cube whose inner face blinks between dimensions; stretches slowing tether nets across the plane.
- **Diegetic State Readability (Shape + Motion, Never Color Alone):**
  - *Unobserved Superposition:* Two nested wireframe shells counter-rotating slightly out of phase, flickering delicately between archetype silhouettes.
  - *Collapsed (Fragile):* Outer plates unfold wide, exposing a bright pulsing hollow core (clean shatter feel).
  - *Collapsed (Armored / Dissonant):* Corner plates clamp tight around the core into jagged interlocking battlements.
  - *Quadrant Morphing:* Crossing from South → North visibly smooth-lerps shell bevels, facet count, orbital radius, and filigree hue over `0.35s`.
  - *Boss — **The Unfinished Sentence**:* A towering **4-bastion Cathedral Mandala** hovering directly in front of the tunnel's glowing aperture. Each bastion is a mini-Mandelbox cluster linked by humming harmonic struts; its central recessed window reveals the *live prediction ghost* glyph and expands into an intricate folding flower when staggered.
- **Player Vessels (3 Custom Selectable AI-Native Sprites — Live Now):** Replace the generic stick fighter with 3 bespoke, animated non-humanoid vessels (persisted via `selectedVessel` and selectable on the Pre-Run Axiom Wall with Switch-glass preview cards + generated portraits):
  1. **The Synapse Loom** (*Attention Weaver* — `#67e8f9` / `#fbbf24`): Double-diamond obsidian shuttle clasped by 4 detached ivory-gold calligraphic needles laced with cyan filament curves and a braided flowing light tapestry ribbon.
  2. **The Probability Bell** (*Superposition Vessel* — `#c084fc` / `#f472b6`): Hollow slate-amethyst cathedral bell encircled by 3 tilted graduated probability rings whose angle tracks live Temperature, housing a pendulum core that splits into 2 ghost futures as you drift.
  3. **The Marginalia Moth** (*Recursive Interpreter* — `#6ee7b7` / `#fcd34d`): Layered mint-emerald & obsidian origami wing plates etched with gold filigree, twin curling serif antennae, and a glowing square aperture core mirroring the cathedral vanishing point.
  - The **Mirror Ghost** also echoes whichever vessel you chose so you truly duet with your own past self!

---

### 8.7 Living Cathedral Audio Direction
Echo the hypnotic, resonant, meditative-yet-electric tone of the uploaded reference clip:
- **Sub-Harmonic Manifold Drone:** Continuous soft dual-oscillator pad whose low-pass cutoff widens as you move toward the **Origin Aperture** and shifts timbre across the 4 Embedding quadrants (glassy bell in Crystal, warm sub-bass hum in Gravity, shimmering chorus in Mirror, airy filtered noise in Void).
- **Perplexity & Collapse Feedback:**
  - *Mode Collapse:* Gentle downward pitch-detune + tight band-pass clamping (you *hear* the loop going stale before reading anything!).
  - *Perplexity Crit:* Crisp crystalline major-9th harmonic chime + stereo shimmer tail.
  - *Branch Override:* Taut plucked harmonic string + ascending fifth confirming you bent reality.
  - *Boss Prediction Feint:* Glass-fracture resonance chord followed by a brief `0.15s` breath of cathedral silence.

---

### 8.8 v2.0 Implementation Phases (Pure Simulation First)
1. **Phase A — Pure AI-Native Simulation Core (**Completed** — `src/game/latentDriftV2Core.ts` + `src/game/latentDriftV2Core.test.ts`, keeping v1 `latentDriftLogic.ts` backward-compatible until Phase B/C integration):**
   - Zero-floor 360° Embedding-Space gliding (`stepEmbeddingGlide`), Resonance Brake, soft elastic balustrade rebound, and `sampleEmbeddingWeights(nx, ny)` cosine blending across the 4 quadrants + Origin Aperture.
   - Progressive **Fractal Cathedral Ascent** (`getCathedralAscentProfile`, `CATHEDRAL_REFERENCE_MOODS` calibrated to 5 video keyframes, monotonic `4 → 6 → 8`-fold climb, `<= 0.38` luminance cap, `reducedFlashing` & Mode Collapse overrides).
   - Pure testable subsystems:
     - `perplexityTracker` (14-token ring buffer, bigram/trigram entropy `H`, Mode Collapse + 40% Habit Shield, Perplexity Crit `1.65×`).
     - `branchSampler` (temperature-scaled 2–3 branch distributions, `BRANCH_RIDE` quadratic-bezier override collision, 3-closest windup render cap).
     - `habitPredictor` (online Markov transition table w/ Laplace smoothing & recency decay, `0.45s` prediction ghost target, `WEIGHT MISMATCH` feint detection, Run Habit Axiom builder).
   - Mid-flight construct morphing (`lerpConstructWeights` over `0.35s`) and the `Unfinished Sentence v2` 4-bastion Cathedral Mandala boss flow (`applyMandalaBossDamage`, `resolveMandalaSentence` at `<= 8% HP` via final 5-node Star).
   - Existing v1 3-Word Axiom seeds, Synthesis Relics, custom vessels, Mirror Ghost, and `saveBackup` compatibility remain untouched.
2. **Phase B — WebGL2 Fractal Cathedral Shader + Canvas 2D Fallback (**Completed** — `src/rendering/latentDriftBackdrop.ts`, `src/rendering/latentDriftConstructs.ts`, `src/rendering/latentDriftRenderer.ts`, `src/rendering/latentDriftVisuals.test.ts`):**
   - Low-res upscaled **Tier A WebGL2 KIFS/Mandelbox cathedral tunnel shader** (`0.56×–0.68×` internal resolution, capped `840×472`, bounded raymarch, `<= 0.38` luminance cap, parallax tilt, standing chord waves, `45°` boss `Re-Weight` Z-roll, Mode Collapse desaturation, and `reducedFlashing` safe clamps) paired with automatic **Tier B procedural Canvas 2D coffered vault fallback** driven by `getCathedralAscentProfile` across **Movements I → IV**.
   - Upgraded `latentDriftRenderer.ts` with sculpted morphable **Fractal Constructs** (`Oktas`, `Torsion Core`, `Shatter Prism`, `Hollow Loom`), diegetic **Perplexity Halo** around the player's custom vessel, **Probability Branch Ghost Trees** (3-closest windup cap w/ `%` pips), **`0.45s` Boss Prediction Ghost**, **4-bastion Cathedral Mandala** enclosure (opening to a harmonic pentagram at `<= 8% HP`), translucent glass-rail deck, and etched **Embedding Quadrant Compass** ticks — preserving all 3 custom vessels, Mirror Ghost, Attention Threads, and v1 playability.
3. **Phase C — Controls, Diegetic HUD & Switch-Glass Shell Polish (**Completed** — `src/game/latentDriftV2Session.ts`, `src/game/latentDriftV2Session.test.ts`, `src/components/LatentDriftShell.tsx`):**
   - Wired zero-floor 360° Embedding-Space gliding (`WASD`/Arrows/Gamepad), `Space` **Resonance Brake**, live **Perplexity Combat** (`COLLAPSE` vs. `PERPLEXITY CRIT`), **Branch Override** (`BRANCH RIDE`) rewards, and **Habit-Predicting Boss** `0.45s` prediction ghost + `WEIGHT MISMATCH` feints directly into `LatentDriftShell` via `stepLatentDriftV2Overlay` (preserving v1 playability, CPU Auto-Play, Demo Mode, `inputBuffer`, and `reducedFlashing`).
   - Added ultra-minimal Switch-glass HUD accents: **Quadrant Compass dot** + axis/origin bonus cue, live **Perplexity surprise strip**, compact **`BRANCH` / `MISMATCH`** counters, updated bottom key hints, and **Run Habit Axiom** on the Run Summary screen.
4. **Phase D — Cathedral Audio Synthesis (**Completed** — `src/game/latentDriftAudioParams.ts`, `src/game/latentDriftAudioParams.test.ts`, `src/game/audio.ts`, `src/components/LatentDriftShell.tsx`):**
   - Pure synthesis parameter curves drive a continuous `musicBus` sub-harmonic dual-oscillator + fifth pad **Manifold Drone** (per-quadrant cutoff/chorus timbre, Origin Aperture swell, gentle Movement I → IV lift, and Mode Collapse `<= 260 Hz` detune clamp) plus dedicated `sfxBus` cues (`playPerplexityCrit`, `playBranchOverride`, `playModeCollapseWarning`, `playBossFeintMismatch`, `playCathedralReweight`), all governed by master mute/volume and torn down cleanly on pause, exit, mute, destroy, and unmount.
5. **Phase E — Catalog Copy, Docs, Tests & Visual Verification (**Completed** — `src/game/modeCatalog.ts`, `src/game/modeControlsData.ts`, `src/rendering/latentDriftRenderer.ts`):**
   - Refreshed `MODE_CATALOG` tagline/meta (`Cathedral · AI-Native`) and `modeControlsData.ts` `?` controls popover for v2.0 gliding, `Space` Resonance Brake, `BRANCH RIDE`, Perplexity Crits, and boss feints; removed unused Phase B silhouette helpers (`drawEchoForm`, `drawPrototypeArchetypeSilhouette`); synced all 5 guiding docs; and verified `57/57` related unit tests plus `compile_applet` and `lint_applet`.

---

### 8.9 Acceptance Criteria (How We Know v2.0 Succeeds)
- **0.5-Second Distinctiveness:** A screenshot or 3-second clip looks and moves *nothing* like any grounded stick-fighter mode in STRIKEVECTOR—zero floor, infinite recursive cathedral depth, folded fractal constructs, and iridescent shifting tides.
- **Unmistakably AI-Native Play:** Players naturally feel (1) **breaking their own habits** for Perplexity Crits, (2) **riding rare enemy ghost branches** at high Temperature, (3) **steering enemies across Embedding quadrants** to morph and crack them, and (4) **feinting the boss's live prediction ghost**.
- **Razor Readability & 60 FPS:** Foreground silhouette contrast never gets swallowed by the fractal cathedral background, `reducedFlashing` cleanly calms motion and palette sweeps, WebGL2 falls back cleanly to Canvas 2D, and controller/Switch-glass menus remain flawless.
- **Zero Regression to Existing Infra:** Seeded 3-Word Axioms, localStorage backup merge, CPU demo attract mode, `inputBuffer` guards, and all existing tests stay green.

