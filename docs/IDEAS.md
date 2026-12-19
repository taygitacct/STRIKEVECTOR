# STRIKEVECTOR — Ideas & Next Upgrades Backlog

> Living backlog created **2026-12-19** after completing the original master plan.
> Completed planning & upgrade logs have been archived to [`docs/completed/`](./completed/):
> - `docs/completed/ACTION-PLAN.md` *(Priority Top 3, Sections 1.1–1.7, 2.1–2.7, 3.1–3.8)*
> - `docs/completed/current-upgrade.md`
> - `docs/completed/upgrades-changelog.md`

---

## Status Legend
- `[x]` Complete & verified
- `[~]` In progress
- `[ ]` Proposed / ready to pick up
- `[!]` Deferred / waiting on external setup (e.g. hosting)

---

## 1. Interactive Training Lab Upgrades
**Status:** `[ ]` · **Impact:** High · **Effort:** Medium
**Files:** `src/components/BossTrainingLab.tsx`, `src/rendering/canvas2dRigAdapter.ts`, `src/rendering/Finale3DBossViewer.tsx`
- [ ] **Real Boss AI / Attack Practice:** Add a *Parry Practice* and *Dodge Timing* mode where the selected boss actively telegraphs (`windup`) and swings with its own moveset so players can train real timing windows.
- [ ] **Customizable Player Loadout:** Let players swap melee/ranged weapons, transformation tiers, and South Park / Themed hero skins directly inside the lab.
- [ ] **3D Boss Toggle:** Add a `2D Rig / 3D .GLB` toggle for the 7 flagship 3D bosses inside the lab viewport.
- *Notes:* Builds directly on the real in-game rig wiring shipped in `BossTrainingLab.tsx` (`canvas2dRigAdapter.ts`).

---

## 2. Unified In-Game Boss Rigs Across All Modes
**Status:** `[x]` Complete · **Impact:** Very High · **Effort:** Medium
**Shared Adapter:** `src/rendering/canvas2dRigAdapter.ts` (`RigCache` + `drawRigToCanvas`, rendering all 324+ Creator, Dark Souls, matte South Park paper cutout, and Themed Universe bosses directly via `src/game/rig.ts`)
- [x] **Vector Chess** (`src/components/VectorChessShell.tsx`) — Replaced generic circle tokens on both prep and battle boards with live animated in-game boss rigs reacting with `light1`, `special`, `hitstun`, star scaling, caller `globalAlpha` fade-out on defeat, and fallback monogram safety.
- [x] **Be the Boss** (`src/components/BossPlayShell.tsx`) — Replaced placeholder boss and hero shapes with real playable Vault boss rigs and distinct Scout/Knight/Champion rigs, including Phase II enrage scaling, white hit flash, and South Park cardboard flap knockback wobble.
- [x] **Draft Arena** (`src/components/DraftArenaShell.tsx`) — Replaced abstract stick fighters in the Bo3 combat canvas with live animated Blue/Red Striker rigs (`run`/`dash`/`jump`/`fall`/`light1`/`hitstun`) respecting `reducedFlashing`.
- [x] **Rhythm Boss Duel** (`src/components/RhythmBossShell.tsx`) — Added flanking beat-reactive live boss rig (left wing) and Striker rig (right wing) reacting to `PERFECT`/`GREAT`/`GOOD` hits (`hitstun` + white flash) and `MISS` (`heavy` boss taunt) without restarting the song timer (`selectedEntryRef`).
- *Notes:* Zero additive glow on South Park cutouts (strict matte paper rule). `drawRigToCanvas` now preserves caller `ctx.globalAlpha` when compositing HiDPI scratch layers.

---

## 3. Boss Gallery Polish
**Status:** `[ ]` · **Impact:** Medium · **Effort:** Low–Medium
**Files:** `src/components/BossGalleryModal.tsx`, `src/components/BossGalleryPortrait.tsx`
- [ ] **Pose / Action Picker:** Add action buttons (`Idle`, `Attack`, `Windup`, `Powerup`, `Staggered`) inside the enlarged picture frame.
- [ ] **Side-by-Side Comparison:** For bosses with multiple representations (`In-Game` vs `Oil Painting` vs `3D / .GLB`), offer a split compare view.
- [ ] **Trading Card Snapshot Export:** One-click button that renders the framed exhibit (accession number, boss rig, quote, kills) to a downloadable PNG card.
- *Notes:* `BossGalleryPortrait.tsx` already supports live `rAF` breathing on the enlarged view and static one-shot renders on the wall.

---

## 4. 3D & `.GLB` Flagship Pipeline Expansion
**Status:** `[ ]` · **Impact:** High · **Effort:** Medium–High
**Files:** `src/rendering/finale3DBossManifest.ts`, `src/rendering/finale3DBossModelsExtra.ts`, `src/rendering/Finale3DBossLayer.ts`, `scripts/check-3d-models.mjs`
- [ ] Expand the 3D flagship roster beyond the current 7 bosses (*Master Hand*, *Chaos Zero*, *Malakor*, *Knight Artorias*, *Bowser*, *Cyberdemon*, *Adam Smasher*).
- [ ] Add **3D attack VFX & camera shake** hooks during Phase II enrage transitions inside `Finale3DBossLayer.ts`.
- [ ] Drop custom Blender `.glb` exports into `public/assets/models/<id>.glb` and validate with `npm run check:models` + live drag-and-drop preview inside **Boss Gallery → 3D / .GLB**.
- *Notes:* See `docs/GLB-3D-MODEL-SPEC.md` for clip triggers, triangle budgets, and anchor node naming.

---

## 5. Expand Bespoke Vectormon 1:1 Pixel Sprites
**Status:** `[ ]` · **Impact:** Medium · **Effort:** Medium
**Files:** `src/game/vectormonSprites.ts`, `src/game/vectormonSpritesExtra.ts`, `src/game/vectormonSprites.test.ts`
- [ ] Expand beyond the current **52** bespoke 1:1 sprites to cover more fan-favorite bosses across the remaining themed universes.
- *Notes:* Remember to keep `vectormonSprites.test.ts` green and avoid dead legacy keys.

---

## 6. Playtest & Game-Feel Polish Pass
**Status:** `[ ]` · **Impact:** High · **Effort:** Medium
- [ ] **Mobile / Touch Controls:** Sweep canvas shells and modals for comfortable thumb reach and responsive breakpoints.
- [ ] **Gamepad Menu Navigation & Rumble:** Add focus rings / D-pad navigation inside Gallery, Training Lab, Arena Forge, and Vector Chess, plus subtle rumble hooks on crits/parries.
- [ ] **Per-Mode Balance & Difficulty Tuning:** Audit wave pacing, rewards, and boss HP curves across all modes.

---

## External / Deferred Items
- `[!]` **Section 3.4 — Deploy `firestore.rules`:** Intentionally deferred until hosting is ready (documented in `docs/completed/ACTION-PLAN.md`).

---

## Work Log
### 2026-12-19 — Archived Completed Docs & Started Option 2
- Moved `current-upgrade.md`, `upgrades-changelog.md`, and `docs/ACTION-PLAN.md` into `docs/completed/`.
- Created `docs/IDEAS.md` with structured notations and status tracking.
- Completed **Option 2** (*Unified In-Game Boss Rigs Across All Modes*): added `RigCache`, optional hero overrides, and `globalAlpha` preservation to `src/rendering/canvas2dRigAdapter.ts`, and wired live rigs into `VectorChessShell.tsx`, `BossPlayShell.tsx`, `DraftArenaShell.tsx`, and `RhythmBossShell.tsx`.
- Verified: `15/15` unit tests passing (`canvas2dRigAdapter`, `vectorChessLogic`, `bossPlayLogic`, `draftArenaLogic`), `compile_applet` build OK, `lint_applet` (`tsc --noEmit`) 0 errors, and dev server returning HTTP `200`.
