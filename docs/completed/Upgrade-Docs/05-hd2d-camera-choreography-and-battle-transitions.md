# 05 — HD-2D Camera Choreography, Battle Transitions & Game Feel

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md) and [03-post-processing-tiltshift-dof-and-bloom.md](03-post-processing-tiltshift-dof-and-bloom.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D project. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Canonical HD-2D Camera Benchmarks

| Game Benchmark | Overworld Camera | Battle / Action Transition | Key Takeaway |
| :--- | :--- | :--- | :--- |
| ***Octopath Traveler II*** | Elevated 3/4 diorama (`~30°–38°` pitch), subtle parallax tilt, soft foreground & background DoF blur | Rapid smooth dolly-in + slight yaw angle toward combatants; dramatic zoom-in on Boosted / Latent Power breaks | Dynamic camera **tracks action weight**: wider for exploration clarity, tighter & lower-angle for theatrical hits |
| ***Sea of Stars*** | Fixed clean top-angled orthographic-feel perspective with readable elevation layers and zero disorienting spin | Seamless **in-place battle staging** (party fans out directly on the current tile geometry — no jarring loading room cut) | In-world battles maximize immersion and save loading/scene-rebuild stalls |
| ***Pokémon Red & Blue*** | Strict orthographic top-down grid locked to player center; crisp room-to-room black wipes | Full-screen flash/shatter/spiral curtain transition into isolated side-view battle arena | High readability + distinct psychological shift between exploration mode and decision mode |
| ***Vampire Survivors*** | Locked overhead framing with generous sightline buffer in all 4 directions | No camera cuts; micro-zoom & brief hit-freeze/flash reserved for chest opens, evolutions, and boss kills | Never wrestle control of the camera away during dense swarm navigation |

---

## 2. Camera State Machine & Framing Envelopes

Model the Three.js `PerspectiveCamera` as a **named state rig** interpolating smoothly via critically damped springs (never raw frame-rate-dependent `lerp(a, b, 0.1)`):

| Camera State | Pitch (deg) | FOV (deg) | Distance (world units) | Look-At Offset | DoF Focus Mode |
| :--- | ---: | ---: | ---: | :--- | :--- |
| `explore_town` | `32°` | `32°–36°` | `12–14` | Player `(0, 0.6, -0.5)` | Locked to player focal plane |
| `explore_route` | `38°` | `36°–40°` | `15–18` | Player + velocity look-ahead (`0.8 u`) | Locked to player focal plane |
| `swarm_arena` | `46°–52°` | `40°–44°` | `20–24` | Player + gentle drift clamped to arena | Reduced blur strength (`0.3×`) for peripheral threat visibility |
| `battle_idle` | `18°–24°` | `30°` | `10–12` | Midpoint between party & enemy row | Tight hero/enemy band (`focusRange` wider enough to hold both sides crisp) |
| `battle_closeup` | `14°–18°` | `26°` | `6.5–8.0` | Active attacker / Break target | Shallow dramatic DoF on attacker/target |
| `cutscene_vista` | `12°–22°` | `34°–42°` | Scripted spline | Landmark anchor | Wide scenic focus |

> **Why narrow FOV (`30°–40°`) matters for HD-2D:** Lower FOV compresses Z-depth toward a tabletop miniature / telephoto look, keeping flat pixel billboards proportionally consistent from front to back while making tilt-shift DoF look intentional rather than fisheye-distorted.

---

## 3. Seamless Exploration ↔ Battle Transition Patterns

Choose **one primary pattern** per mode rather than mixing jarring cuts:

### Pattern A — In-Place Diorama Shift (*Sea of Stars* / *Chrono Trigger* feel)
1. **Trigger (0–120 ms):** Soft radial hit flash or exclamation icon pops above enemy/trainer.
2. **Freeze & Fan-out (120–650 ms):** World NPCs pause; party sprites hop into formation positions while camera glides from `explore_route` to `battle_idle` (ease-out cubic).
3. **HUD Wipe (350–700 ms):** PixiJS v8 slim cinematic letterbox bars slide in (`6–8%` viewport height top/bottom) and combat command tray fades up with `roundPixels: true`.
4. **Exit (0–500 ms):** Enemies dissolve into pixels/sparkles, XP tally pops, letterbox retracts, camera returns to `explore_route` with zero scene reload.

### Pattern B — Dedicated Arena Wipe (*Pokémon* / *Octopath* encounter feel)
1. **Trigger (0–180 ms):** Brief white/gold flash (limit to `≤ 2` flashes per second for photosensitivity safety).
2. **Curtain Wipe (180–550 ms):** PixiJS diagonal shutter, radial iris, or pixel-dissolve mask covers the screen while Three.js swaps or activates the hidden battle arena layer (pre-allocated in memory to prevent WebGL shader compilation hitch!).
3. **Reveal & Camera Swing (550–1100 ms):** Curtain clears while camera completes the final 30% of its dramatic sweep toward the party/boss lineup.

---

## 4. Hitstop (Freeze Frames) & Trauma-Based Screen Shake

Game feel in pixel-art RPGs and swarm games depends on **tiny, disciplined timing envelopes** rather than chaotic constant vibration.

### Hitstop Durations (Pause Gameplay Sim, Keep Particles/Shake Subtle)
| Impact Weight | Freeze Duration (`ms`) | Notes |
| :--- | ---: | :--- |
| Normal light attack / bullet | `0 ms` | Never freeze during high-RPS auto-fire swarms |
| Heavy / critical / super-effective hit | `35–55 ms` | Noticeable crunch without sluggishness |
| Shield Break (*Octopath* / *Sea of Stars* Lock break) | `80–120 ms` | Pair with white sprite flash + radial glass/shard burst |
| Boss phase transition / final KO | `150–250 ms` | Optional slow-mo tail (`timeScale = 0.25` for `300 ms`) |

### Trauma-Based Shake (Squirrel Eiserloh Model)
Instead of summing random jitter offsets every frame:
- Maintain scalar `trauma` clamped in `[0, 1]`.
- Decay linearly over time: `trauma = Math.max(0, trauma - decayPerSec * dt)` (typical `decayPerSec = 1.8–2.5`).
- Compute actual shake amplitude **quadratically** (or cubically): `shake = trauma * trauma`.
  - Light hit adds `+0.18` trauma → subtle `0.032` amplitude.
  - Break/explosion adds `+0.55` trauma → punchy `0.30` amplitude.
- Drive offsets with continuous smooth **1D Perlin/simplex noise** (or deterministic multi-sine) rather than frame-to-frame `Math.random()`.
- **Accessibility slider:** Expose `Screen Shake: 0% / 50% / 100%` (default 100%, zeroed smoothly if user enables Reduced Motion).

---

## 5. Preserving Pixel Crispness & DoF Focus Locks

1. **DoF Focus Lock Rule:** Update `depthOfField.target` (or focus distance shader uniform) from the **unshaken camera pivot** (`lookTarget`), *never* from the raw shaken camera position — otherwise every hit blurs the protagonist!
2. **Swarm Edge Readability:** During `swarm_arena` mode, dynamically relax DoF blur intensity (`0.25×–0.35×` of town mode) so enemies spawning along top/bottom viewport borders remain crisp silhouettes.
3. **Texel Snapping vs. Smooth Pan:** Smoothly interpolated 3D cameras avoid harsh 1-pixel crawl on the ground plane, while **PixiJS HUD elements** MUST stay integer-snapped (`roundPixels: true`). Avoid snapping the 3D camera itself to integer pixels unless using a strictly orthographic virtual-pixel-buffer pipeline (like *A Short Hike* / *Prodeus*).
4. **Camera Obstruction (Tall Cliffs & Trees):** When a player walks behind a cliff or foreground tree canopy between camera and protagonist:
   - Either dither-fade the occluding object (Bayer 4×4 screen-door transparency — preserves `alphaTest` depth sorting and classic pixel feel!) or reveal a crisp silhouette outline behind the occluder.
5. **Arena Clamping:** Use soft camera look-ahead clamping within room/map boundaries so the void outside the Tiled map chunk never leaks into viewport corners during wide screens (`21:9` ultrawide check).

---

## 6. Reference Camera Rig Schema (JSON-Friendly)

```ts
export interface CameraPreset {
  id: string;
  pitchDeg: number;
  yawDeg: number;
  fovDeg: number;
  distance: number;
  lookOffset: [number, number, number];
  dofEnabled: boolean;
  dofBlurScale: number;        // 0.0 (sharp swarm) -> 1.0 (full diorama miniature)
  letterboxRatio: number;      // 0.0 (none) -> 0.08 (cinematic bars top/bottom)
  springStiffness: number;     // critically damped follow speed (e.g., 8–14)
}
```

---

## 7. Sources & Related Guides

- [03 — Post-Processing: Tilt-Shift DoF & Bloom](03-post-processing-tiltshift-dof-and-bloom.md) (focus bands, Performance Mode presets, halo mitigation)
- [02 — Sprite Sheet Animation & Facing](02-sprite-sheet-animation-and-facing.md) (cylindrical vs. spherical billboarding & hysteresis during camera yaw)
- [Octopath Traveler II — Gameplay & Systems](games/octopath-traveler-ii/gameplay-and-systems.md) (Break/Boost cadence & day/night mood)
- [Sea of Stars — Gameplay & Systems](games/sea-of-stars/gameplay-and-systems.md) (in-place battle staging & Timed Hit readability)
- [GDC Talk: Math for Game Programmers — Juicing Your Cameras With Math (Squirrel Eiserloh)](https://www.youtube.com/watch?v=tu-Qe66AvtY) (`confirmed` trauma-shake reference)
