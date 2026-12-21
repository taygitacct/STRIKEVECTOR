# Mode Spec — **LATENT DRIFT: The Resonance Archive**
**Working Mode ID:** `latent_drift`  
**Status:** Concept / Saved Design Spec (Not Yet Built)  
**Genre:** Kinetic Meaning-Weaver · Geometric Action-Synthesis Arena  
**Target Shell:** Standalone Canvas 2D / PixiJS mode using STRIKEVECTOR's shared `ModeShellHeader`, `inputBuffer`, `reducedFlashing`, and dynamic stem audio pipeline.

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

## 3. Signature Mechanics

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

| Action | Keyboard | Feel Target |
| :--- | :--- | :--- |
| Move / Aim | `A/D` or `Arrows` | Snappy air control + crisp turnarounds |
| Jump | `W` / `Space` / `Up` | Coyote time + variable jump height |
| Strike / Collapse | `J` / `Z` / Left Click | Fast 3-hit weave that drops Anchor Nodes |
| Observation Pulse / Parry | `K` / `F` / Right Click | Crisp parry window; splits superpositions |
| Thread Dash | `Shift` / `C` | Short invuln dash; preserves Attention Thread |
| Temperature Dial | `Q` (cooler) / `E` (hotter) | Instant, zero-latency shift with harmonic crossfade |
| Pause / Help | `Esc` / `?` | Uses shared `ModeShellHeader` & `ModeControlsPopover` |

---

## 5. Visual & Audio Direction
- **Palette:** Deep observatory indigo (`#070a14`) base transitioning seamlessly with the **Temperature Dial**—never harsh neon soup:
  - Cold: alabaster (`#e2e8f0`), frost cyan (`#67e8f9`), hairline blueprint grids.
  - Warm: cobalt (`#38bdf8`), soft gold (`#fbbf24`), crisp vector silhouettes.
  - Hot: twilight plum (`#3b0764` tint), coral-magenta (`#f472b6`), prism highlights.
- **Harmonic Audio:** The soundtrack isn't a fixed loop—it is a **live harmonic bed**:
  - Each active **Anchor Node** adds a note to a pentatonic/Lydian arpeggio.
  - Closing a **Triangle / Quad / Star** resolves the tension into a lush major-9th / suspended chord burst.
  - **Crystal** isolates clean sine/marimba plucks; **Fracture** layers shimmering detuned pads and crisp percussion ticks.
- **Accessibility:** Full `reducedFlashing` support (softens Collapse pulses, suppresses camera shake, clamps background color drift to calm linear tints) and crisp geometric differentiation so Cold/Warm/Hot states are readable by *shape and motion*, not color alone.

---

## 6. Compact 3-Word Axiom Persistence & Replayability
At the end of every run (win or lose), players stamp a **3-Word Axiom** into a tiny local archive (e.g., `QUIET · LOOPS · MIRROR`) encoded as a deterministic seed string.
- Re-entering an Axiom replays the exact initial superposition deck and Relic pool.
- Future expansion could optionally let players keep a personal **Constellation Wall** of their favorite solved sentences in the Gallery.

---

## 7. Implementation Blueprint (If Built Later)
1. **Pure Simulation Module:** `src/game/latentDriftLogic.ts` (zero DOM/Pixi imports; deterministic seeded RNG, superposition collapse rules, polygon closure detection via segment/node matching, Temperature dial parameters, 12s Mirror Ghost ring buffer, boss adaptation generator) + `src/game/latentDriftLogic.test.ts`.
2. **Renderer & Shell:** `src/components/LatentDriftShell.tsx` (Canvas 2D vector renderer with shared `ModeShellHeader`, `ModePauseOverlay`, `reducedFlashing`, `useGameClockControl`, and `inputBuffer`).
3. **Gallery & Quick-Launch Integration:** Register `latent_drift` in `modeShellChrome`, `modeControlsData`, and `menuColorSystem` with a prism-indigo accent (`#818cf8`).
4. **Audio Layer:** Extend `AudioEngine` with lightweight node-pluck and chord-resolve synth triggers scaled to Temperature `T`.
