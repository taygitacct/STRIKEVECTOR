# Fortnite — Gameplay and Systems

> Last reviewed: 2026-12-19 | Note: Storm parameters vary across standard, Zero Build, Reload, and ranked/tournament playlists; table below captures corroborated Battle Royale reference curves.

## 1. Core Match Loop

1. **Drop & Orient:** Enter island (classic Battle Bus or Chapter 7 *Storm Surf* entry) → read landmarks and flight/surf trajectory visually from altitude.
2. **Loot & Equip:** Scavenge color-coded rarity tiers (visual silhouette + glow beam readability) and shields/healing.
3. **Rotate & Fight:** Engage across shifting sightlines while migrating inward ahead of shrinking Storm phases.
4. **Endgame Resolution:** High-pressure moving circles, verticality/cover control, final duel(s) to #1 Victory Royale.

## 2. Build Mode vs. Zero Build Dynamics

| Mode | Core Spatial Mechanic | Storm / Rotation Implication | Confidence |
| :--- | :--- | :--- | :--- |
| **Battle Royale (Build)** | Harvest materials & construct walls/ramps/floors/cones on a grid | Allows tarping/tunneling through low-damage early storm ticks; heavy late-game vertical box-fights | `corroborated` |
| **Zero Build** | No player-built cover; adds regenerating **Overshield** buffer | Natural terrain, cover silhouettes, Ziplines, Launch Pads, and Shockwave Grenades drive rotations; Overshield does **not** block storm damage | `corroborated` |

## 3. Storm Phase Progression & Damage Curve

A standard Battle Royale match progresses through up to **12 phases** (closing completely in endgame). Baseline Phase 0–7 reference figures (Fortnite Wiki, `corroborated` — exact seconds/meters shift per season patch):

| Phase | Wait / Form Time | Resize (Shrink) Time | Damage / Sec (% Max HP) | Safe Zone Radius | Move Distance |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **0** (Pre-game) | 1:00 | N/A | N/A | 1,500 m | 0 m |
| **1** | 1:50 | 1:25 | 1% | 950 m | 0 m |
| **2** | 1:00 | 1:30 | 1% | 725 m | 0 m |
| **3** | 1:10 | 1:50 | 1% | 500 m | 0 m |
| **4** | 0:50 | 1:20 | 1% | 400 m | 0 m |
| **5** | 0:30 | 1:05 | 1% | 225 m | 0 m |
| **6** | 0:35 | 1:10 | 2% | 120 m | 0 m |
| **7** | 0:35 | 1:10 | 5% | 60 m | 150 m |
| **8–12** (Endgame) | Rapid (patch-tuned) | Moving/closing zones | Escalates **8% → 10%+ / sec** (or heavy flat ticks in competitive) | Closes to 0 m | Dynamic shifting |

### Storm Sickness (Anti-Heal-Off Rule)
- **Trigger:** Spending excessive cumulative time inside the Storm during a match (`corroborated`).
- **Telegraph:** Screen pulses with warning tint/vignette, audio shifts, and character coughs.
- **Penalty:** Base storm damage is **tripled (3×)** (`corroborated`).
- **Reset:** Clears after returning to the safe zone briefly.

## 4. HUD & UI Clarity Patterns

- **Minimap Safe-Zone Vector:** Draws a direct path line from player position to the nearest point inside the next white safe circle when caught outside.
- **Color-Escalating Storm Timer:** Anchored next to the minimap; transitions **white → yellow → red** as shrink deadlines approach.
- **Screen-Edge Danger Feedback:** Dynamic purple/chromatic pulse + crackling audio warn of storm immersion and Storm Sickness without obscuring the central reticle.
- **Rarity & World Signifiers:** Floating light beams, clear geometric icons, and directional sound visualizations aid accessibility and peripheral scanning.
