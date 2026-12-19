# 04 — Adaptive Audio, Stem Crossfades & Polyphony Throttling

> Companion research guide to [hd2d-pokemon-research-and-architecture.md](hd2d-pokemon-research-and-architecture.md).  
> Scope: **Research & architecture specification only** for a separate Three.js + PixiJS v8 HD-2D RPG / survivors-hybrid project. No application code is implemented in this repository.  
> Last reviewed: 2026-12-19

---

## 1. Cross-Game Audio Benchmarks

| Game Benchmark | Signature Audio Pattern | Primary Engineering Lesson |
| :--- | :--- | :--- |
| ***Octopath Traveler II*** | Seamless town/field day↔night motif swaps and battle intro stingers layered over shared harmonic keys | Keep **aligned BPM / bar grids** and swap parallel stems rather than stopping and restarting tracks |
| ***Pokémon Red & Blue*** | Iconic route themes, instant encounter jingle cut, low-HP warning beep, distinct item-get fanfare | Separate **priority stingers** from looping music beds; duck music cleanly during reward fanfares |
| ***Vampire Survivors*** | Rapid XP-gem pickup pitch climbs, chest multi-item casino fanfares, Reaper tolling bell | **Hard polyphony caps + per-SFX cooldowns + soft clipping limiter** prevent distortion at 500 kills/sec |
| ***Fortnite*** | Directional storm wall rumble, distant gunfire distance rolloff, safe-zone shrink alert, lobby music | **Distance-attenuated spatial buses** (PannerNode / stereo pan + low-pass occlusion) communicate threat off-screen |
| ***Sea of Stars*** | Dynamic day/night acoustic↔ambient shifts and timed-hit audio confirmation chimes | Pair tight **animation-frame input windows** with crisp transient SFX (`< 15 ms` latency) |

---

## 2. Bus Topology (Web Audio API / Howler.js)

Route all game audio through a strict **gain + dynamics hierarchy** rather than connecting sources directly to `audioContext.destination`:

```
[SFX Voices] ─┬─> sfxPickups (rate-limited, pitch chain) ──┐
              ├─> sfxCombat  (hit/spell/telegraph) ─────────┼─> sfxBus ──┐
              └─> sfxSpatial (PannerNode / storm edge) ─────┘            │
[UI Voices]  ───> uiBus (dialog blips, menu ticks, zero DoF duck) ───────┼─> masterBus ─> DynamicsCompressorNode ─> destination
[Music]      ─┬─> musicExploration (day/night stems) ───────┐            │
              └─> musicBattle / musicSwarm ─────────────────┴─> musicBus ┘
[Ambience]   ───> ambienceBus (rain, fire crackle, storm wind) ──────────┘
```

### Recommended Master Limiter Defaults (Web Audio `DynamicsCompressorNode`)
- `threshold`: `-6 dB` (catches summed gem pickups and multi-hit boss bursts before hard clipping at `0 dBFS`)
- `knee`: `12 dB`
- `ratio`: `12`
- `attack`: `0.003 s`
- `release`: `0.15 s`
- **Critical Web rule:** Expose separate user volume sliders for `Master`, `Music`, `SFX`, and `Ambience`, persisting preferences in `localStorage` and applying volume changes via `linearRampToValueAtTime` (`20–50 ms`) to avoid zipper noise.

---

## 3. Mobile & Browser Autoplay Unlock

Modern browsers start `AudioContext` in `'suspended'` state until a trusted user gesture (`pointerdown`, `keydown`, or `touchend`).

1. Show a clean "Press Any Key / Tap to Start" title gate or unlock silently on the first canvas interaction.
2. Call `await ctx.resume()` inside the synchronous gesture handler (do not delay behind `fetch`).
3. Play a 1-sample silent buffer on iOS Safari once unlocked to warm the audio graph.
4. Suspend/resume gracefully on `document.visibilitychange` so background browser tabs stop consuming CPU and battery.
5. Pre-decode tiny critical SFX (`gem_pickup`, `hit_soft`, `ui_confirm`, `dialog_blip`) into `AudioBuffer` memory up front; stream long OGG/MP3 music loops (`HTMLAudioElement` or chunked fetch + `decodeAudioData`) so boot remains fast.

---

## 4. Seamless Town ↔ Battle & Day ↔ Night Crossfades

### A. Parallel Stem Crossfade (*Octopath Traveler II* / *Sea of Stars* pattern)
- Export paired stems (e.g., `town_day.ogg` and `town_night.ogg`, or `route_calm.ogg` and `route_swarm.ogg`) at **exact identical duration, BPM, and sample rate (48 kHz recommended)**.
- Start all stems in the zone at the exact same `audioContext.currentTime + 0.05` offset.
- Crossfade using **equal-power curves** (`cos(t * π/2)` and `sin(t * π/2)`) over `1.2–2.5 s` so perceived loudness never dips in the middle (`-3 dB` problem with linear fades).

### B. Exploration ↔ Battle Snapshot & Resume (*Pokémon* / JRPG pattern)
- Store `musicExploration.playbackOffset` (in seconds modulo loop length) when entering a battle or scripted boss encounter.
- Trigger a short **1-shot encounter stinger** (`0.8–1.5 s`) while ramping `musicExploration` down over `0.15 s`.
- Start `musicBattle` at beat 0 after the stinger lead-in.
- On victory: play victory fanfare, pause `musicBattle`, and fade `musicExploration` back in from its **saved `playbackOffset`** (with a `1.0 s` ramp-in).

### C. Low-Pass Muffle for Pause / Dialog Menus
- Insert a `BiquadFilterNode` (`type: 'lowpass'`) on `musicBus` + `ambienceBus`.
- Normal play: `frequency = 20000 Hz`.
- Paused / level-up draft / modal card overlay: ramp down to `900–1200 Hz` over `0.18 s` and duck gain by `-4 dB` (keeps continuity without jarring silence).

---

## 5. Polyphony Throttling & Pitch-Escalating Pickup Chains (*Vampire Survivors* Pattern)

Without explicit caps, collecting 80 XP gems or killing 40 enemies in one frame causes harsh clipping, distorted crackle, and main-thread GC spikes.

| SFX Class | Max Simultaneous Voices | Per-Sound Cooldown | Pitch Behavior | Stealing Policy |
| :--- | ---: | ---: | :--- | :--- |
| **XP / Currency Pickup** | `4` | `45 ms` | Step up semitones (`+0` to `+12` semitones) while pickup chain active; reset after `350 ms` idle | Drop oldest / merge into higher-pitch ping |
| **Enemy Hit (Normal)** | `6` | `35 ms` | Random micro-detune `±6%` (`playbackRate: 0.94..1.06`) to kill machine-gun fatigue | Skip new hit if pool full |
| **Enemy Death Pop** | `4` | `50 ms` | Slight pitch variation by enemy tier (low pitch for elites) | Skip normal if elite queued |
| **Critical / Break / Evolution** | `2` (reserved) | `0 ms` | Fixed crisp harmonic transient | Never stolen by normal SFX |
| **UI / Typewriter Dialog Blip** | `1` (monophonic) | `40–65 ms` | Voice-type base pitch + `±4%` jitter | Retrigger cleanly on vowel/non-space chars |
| **Boss Telegraph / Warning** | `2` (reserved) | `200 ms` | Rising sweep matching visual telegraph duration | High priority; ducks ambience `-3 dB` |

### Reference Pickup Chain Rules (Data-Driven)
```ts
export interface PickupAudioConfig {
  cooldownMs: number;          // e.g., 45
  chainResetMs: number;        // e.g., 350
  maxVoices: number;           // e.g., 4
  semitoneSteps: number[];     // e.g., [0, 2, 4, 5, 7, 9, 11, 12] (major scale)
  gainDuckAtCap: number;       // e.g., 0.65 linear multiplier
}
```
- **Musical scale tip:** Stepping pickups along a **major or pentatonic scale** (instead of linear frequency increments) sounds joyful and cohesive even during giant magnet vacuums.
- **Reward consolidation:** When an evolution chest opens or a magnet pulls 150 gems at once, trigger **one** sustained chime + capped ticking cadence rather than 150 discrete buffer sources.

---

## 6. Spatial Threat Audio (*Fortnite* Storm-Edge & Overworld Encounters)

For a tilted 3D HD-2D camera (`+Z` south looking north toward `-Z`), **stereo panning should map to screen-space X relative to the camera**, not arbitrary world axes:

- **Storm / Hazard Ring:** Compute signed distance `d` from player to ring boundary. When `d > -15 m` (approaching edge), smoothly ramp a looped wind/static rumble `GainNode` from `0` to `0.65` and pan it toward the nearest boundary point in camera space. Inside the storm, shift to a darker low-pass filter (`~650 Hz`) + periodic pulse heartbeat on damage ticks.
- **Distance Rolloff:** Use inverse distance clamping (`refDistance = 4`, `maxDistance = 32`, `rolloffFactor = 1.4`) so distant campfires, waterfalls, and wandering NPC trainers crossfade organically across the diorama map.
- **Off-screen Boss Audio Cue:** Give unseen approaching elites a distinct low-frequency thump or chime so players using a narrow tilt-shift frame get early spatial warning.

---

## 7. Format, Memory & Asset-Budget Guidelines

| Asset Type | Recommended Format | Sample Rate / Channels | Target Budget |
| :--- | :--- | :--- | :--- |
| Short SFX (< 2 s) | OGG Vorbis (Opus fallback) + MP3/AAC for older iOS Safari | 44.1 kHz mono (saves 50% RAM) | `< 4 MB` decoded total |
| Ambient Loops | OGG Vorbis / MP3 | 44.1 kHz stereo, seamless zero-crossing loop | `0.5–1.5 MB` compressed each |
| Music Stems | OGG Vorbis / MP3 (streamed) | 48 kHz stereo, `128–160 kbps` | `1.5–3 MB` per stem |
| Web Audio Voice Hard Cap | Runtime software limit | N/A | `≤ 24` active `AudioBufferSourceNode`s (`≤ 16` on low-tier mobile) |

---

## 8. Accessibility & Photosensitivity Parity

- Provide **visual sound-indicator rings / directional edge chevrons** (*Fortnite* "Visualize Sound Effects" lesson) for footsteps, storm boundaries, boss telegraphs, and rare drops so muted/hard-of-hearing players lose zero tactical clarity.
- Avoid sharp, sustained high-pitched `> 3 kHz` warning sirens (low-HP beep fatigue from Gen 1 *Pokémon*): trigger 3 soft warning pulses when crossing `< 25%` HP, then drop to a subtle visual border pulse.
- Keep dialog typewriter blips optional (`Dialog Audio: On / Soft / Off`).

---

## 9. Sources & Related Guides

- [Vampire Survivors — Gameplay & Systems](games/vampire-survivors/gameplay-and-systems.md) (XP vacuum & chest feedback loops)
- [Fortnite — Gameplay & Systems](games/fortnite/gameplay-and-systems.md) (storm phases & danger telemetry)
- [Pokémon Red — Gameplay & Systems](games/pokemon-red/gameplay-and-systems.md) (battle transitions & encounter cadence)
- [Octopath Traveler II — Art Direction & Visuals](games/octopath-traveler-ii/art-direction-and-visual-references.md) (day/night atmospheric shifts)
- [MDN Web Audio API Best Practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) (`confirmed` web platform standard)
- [Howler.js Documentation](https://github.com/goldfire/howler.js) (cross-browser unlock & sprite sheets)
