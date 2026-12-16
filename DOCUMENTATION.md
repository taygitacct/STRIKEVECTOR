# STRIKEVECTOR — Repository & Collaboration Guide

This document is the architectural reference for both human engineers and AI coding agents working on **STRIKEVECTOR**. It maps the codebase layout, rendering and simulation architecture, persistence layers, packaging pipelines, and critical invariants.

---

## 1. High-Level Architecture

STRIKEVECTOR splits cleanly into two runtime layers inside a single Vite + Express application:

1. **Imperative Simulation & Renderer (`src/game/`)**:
   - Owns the fixed/variable-timestep `requestAnimationFrame` loop, PixiJS v8 WebGL2/WebGPU canvas scene graph, procedural inverse-kinematics (IK) character rigs, physics, AI, hitboxes, particles, Web Audio synthesizer, and gamepad polling.
   - Publishes throttled, read-only `HudSnapshot` and `GameState` events out to React via callbacks (`onHudUpdate`, `onStateChange`, `onGameOver`, `onDraftGamepadNav`).
   - **Rule of thumb**: High-frequency per-frame state (positions, animations, hitboxes, projectiles, timers) lives in `StickFighterEngine` (`src/game/engine.ts`), never in React state.

2. **Declarative UI Shell & Persistence (`src/App.tsx`, `src/components/`, `server.ts`, `src/db/`)**:
   - Renders the title menu, HUD overlays, boss bars, pause/game-over screens, daily challenges casino modal, boss avatar/stats modals, theme customizer, and online lobby.
   - Communicates user actions back to the engine via public methods on `StickFighterEngine` (`setPreviewAppearance`, `startRun`, `selectDraftChoice`, `togglePause`, `quitToTitle`, etc.).
   - Optional backend (`server.ts`) serves Vite dev middleware / static builds, WebSocket online co-op/PvP rooms, Drizzle + PostgreSQL global leaderboards, Firebase token verification, and release zip downloads (`/api/export/itch`).

---

## 2. Repository Directory Map

### Root Files
| File | Purpose |
| --- | --- |
| `server.ts` | Express + HTTP + WebSocket entry point (`port 3000`). Serves `/api/health`, `/api/rooms`, `/api/export/itch`, `/api/shutdown`, leaderboard/profile endpoints, and mounts Vite in dev or `dist/` in prod. |
| `package.json` | Scripts (`dev`, `build`, `build:server`, `lint`, `package:itch`, `package:win`) and dependencies. |
| `CHANGELOG.md` | Date-stamped log of additions, changes, and bug fixes. |
| `README.md` | Player-facing overview, roster summary, controls, and quick-start commands. |
| `DOCUMENTATION.md` | This engineering & AI collaboration guide. |
| `vite.config.ts` | Vite + React + Tailwind v4 build config (`base` uses `./` when `VITE_ITCH_STATIC=true`). |
| `firebase-applet-config.json` | Client Firebase project config for optional auth/leaderboard sign-in. |

### Core Game Engine (`src/game/`)
| Module | Responsibility |
| --- | --- |
| `engine.ts` | `StickFighterEngine` class: arena rendering, stage themes, player/enemy state machines, melee/ranged combat, hitstop/slow-mo/shake, boss decks & cinematics, spawn shields, pickups, perks, City Surge / Vector Surge, and `HudSnapshot` emission. |
| `rig.ts` | Procedural character rendering on PixiJS `Graphics` + `VerletRagdoll`. Contains `updateRigAndDraw` (stick fighters, DBZ transformation aura/hair/orbs, Creator/Souls boss capes & accessories) and `drawSouthParkCharacter` (construction-paper renderer). |
| `types.ts` | Shared game TypeScript contracts (`GameMode`, `GameState`, `RunOptions`, `HudSnapshot`, `PlayerHudInfo`, `RunSummary`, `LocalRecords`, etc.). |
| `bosses.ts` | `CREATOR_BOSSES` (`12` YouTube/Twitch/Kick bosses), `DARK_SOULS_BOSSES` (Floors 10, 20, 30), `BossProfileDef`, and `BossAccessoryKind`. |
| `southPark.ts` | `SOUTH_PARK_BOYS` (Stan, Kyle, Cartman, Kenny), `71` regular townsfolk/enemy specs, `25` Celebrity Mini-Bosses (`SOUTH_PARK_CELEBRITY_MINI_BOSSES`), `42` Bosses (`SOUTH_PARK_BOSSES`), and `10` South Park stages. |
| `bossCatalog.ts` | Unified `57`-boss catalog (`BOSS_CATALOG`), `localStorage` persistence (`strikevector_boss_compendium_v1`), kill tracking per `BossGameModeCategory`, and zero-spoiler `getModeBossStats` masking. |
| `weapons.ts` | Standard weapons (`MELEE_WEAPONS`, `RANGED_WEAPONS`) and South Park episode weapons (`SOUTH_PARK_MELEE_WEAPONS`, `SOUTH_PARK_RANGED_WEAPONS`, `SOUTH_PARK_BOY_SIGNATURE_LOADOUTS`). |
| `combat.ts` | Frame data, hitboxes, knockback, and combo attack curves (`PLAYER_MOVES`). |
| `stages.ts` | Arena builders (`buildPvpStage`, `buildDarkSoulsStage`, `buildSouthParkStage`, Survival/Story stage palettes, `STAGE_THEMES`). |
| `transformations.ts` | 10-tier DBZ-style transformation definitions (thresholds, multipliers, aura colors, hair spikes, wings). |
| `perks.ts` | Roguelike/Story/Dark Souls perk database and draft card rollers (`rollDraftChoices`, `rollSoulsDraftChoices`). |
| `stats.ts` | Stat modifier aggregation (`StatBlock` with `flatAdd` / `percentAdd` / `mult`) and rarity colors. |
| `difficulty.ts` | `DIFFICULTY_CONFIGS`, Dark Souls control presets (`DEFAULT_DARK_SOULS_CONTROLS`), and Threat Tier scaling. |
| `dailyChallenges.ts` | Seeded daily mission generator, 60-day history archive, and 3-reel casino gacha reward payouts (`localStorage`). |
| `audio.ts` | `AudioEngine`: Web Audio procedural SFX + BGM synthesizers (`arcade`, `ironmouse` 136 BPM gothic opera, `dark_souls` symphonic gauntlet, `south_park` 130 BPM banjo groove). |
| `colors.ts` | `FIGHTER_COLORS` definitions (neon hex + name). |
| `gamepad.ts` | XInput / standard browser Gamepad API polling, deadzones, and slot mapping. |
| `menuTheme.ts` | Customizable menu background/border/CTA color themes (`localStorage`). |
| `mmtm.ts` | Audio-reactive MMTM background settings (`localStorage`). |
| `storage.ts` | General user preferences & local run history persistence (`localStorage`). |

### React UI Components (`src/`)
| Component / File | Responsibility |
| --- | --- |
| `App.tsx` | Top-level screen router (`TITLE_MENU`, active HUD, `PAUSED`, `LEVEL_UP_DRAFT`, `GAME_OVER`), `PlayerVitalCard`, mode configuration tabs, controller slot pickers, and online lobby UI. |
| `components/BossAvatarModal.tsx` | Unlocked boss model selector across all modes (never displays unkilled bosses). |
| `components/BossStatsModal.tsx` | Per-mode boss kill tracker showing `defeated / max` per mode with undefeated bosses masked as `???`. |
| `components/DailyChallengesModal.tsx` | Daily quests, 60-day unclaimed archive, and animated 3-reel gacha point bank. |
| `components/ArcadeRewardOverlay.tsx` | In-game milestone/jackpot/City Wok celebration slot overlay. |
| `components/LeaderboardModal.tsx` | Local run history + cloud leaderboard browser & Google sign-in sync. |
| `components/MenuThemeModal.tsx` | Menu palette customization modal. |
| `components/MmtmBackground.tsx` & `MmtmControlsPanel.tsx` | Audio-reactive visualizer canvas and settings controls. |

### Networking, Database & Build Scripts
| Path | Responsibility |
| --- | --- |
| `src/server/multiplayer.ts` | Authoritative WebSocket room manager (`createRoom`, `joinRoom`, `startMatch`, tick relay). |
| `src/shared/multiplayer-types.ts` | Shared client/server WebSocket message & room state types. |
| `src/lib/multiplayer.ts` | Browser `OnlineClient` WebSocket wrapper. |
| `src/lib/api.ts` | REST client for `/api/health`, `/api/rooms`, `/api/leaderboard`, `/api/profile`, `/api/shutdown`. |
| `src/lib/firebase.ts` & `firebase-admin.ts` | Firebase client auth & server admin token verification. |
| `src/middleware/auth.ts` | Express middleware attaching authenticated Firebase UID to requests. |
| `src/db/schema.ts`, `index.ts`, `leaderboards.ts`, `drizzle.config.ts` | Drizzle ORM PostgreSQL schema and leaderboard query helpers. |
| `scripts/package-itch.mjs` | Builds static itch.io HTML5 bundle (`VITE_ITCH_STATIC=true`, `base=./`), prunes non-runtime assets, and outputs `release/strikevector-itch-html5.zip`. |
| `scripts/package-windows.mjs` | Packages standalone Windows build artifacts under `release/`. |

---

## 3. Key Architectural Invariants & Gotchas

Read these carefully before editing game rendering, bosses, modes, or UI:

1. **PixiJS v8 `Graphics` Path Chaining (`arc()` after `ellipse()` / `roundRect()`)**:
   - In PixiJS v8, `.arc()` appends to the active path using `_initNextPathLocation()`, which can draw an unintended straight line from `(0, 0)` or the previous subpath endpoint across the screen if not explicitly reset.
   - **Rule**: Always call `.beginPath()` immediately before standalone `.arc(...)` calls inside `rig.ts` and `engine.ts`.

2. **South Park Mode Visual & Feature Isolation**:
   - South Park Mode is intentionally stylized as clean construction-paper cutouts.
   - Keep **MMTM backgrounds**, **DBZ transformations**, **Dark Souls stamina/Estus**, and **neon sparks / laser windup lines** disabled in `south_park` mode.
   - Use white snowflake particles (`snowParticles` / `emitSnowBurst`) and matte paper weapon/projectile colors in South Park Mode.
   - HUD/Surge terminology in South Park Mode uses **City Surge** and the active boy's full name (or equipped Boss Avatar name).

3. **Boss Compendium Zero-Spoiler Contract (`bossCatalog.ts` & `BossStatsModal.tsx`)**:
   - Undefeated boss names must **never** appear in `BossAvatarModal` or `BossStatsModal`.
   - `getModeBossStats()` separates defeated slots (with `entry` populated) from undefeated slots (`entry: undefined`), so the UI renders `#N · ???` / `Undiscovered Boss` for locked slots. Keep any new stats views using `getModeBossStats()` rather than reading `BOSS_CATALOG` directly for locked items.
   - The **Boss Avatar** and **Boss Kill Stats** menu buttons must remain hidden while `unlockedBossCount === 0`.

4. **Randomized Boss Spawns Without Back-to-Back Repeats**:
   - `engine.ts` uses Fisher-Yates shuffled decks (`creatorBossDeck`, `southParkBossDeck`, `southParkMiniBossDeck`) instead of sequential modulo counters, ensuring immediate reshuffles swap out the previously spawned boss ID if it lands on top of the deck.
   - All newly added bosses must assign `catalogBossId` in `spawnEnemy` so `killEnemy` -> `recordBossDefeat(catalogBossId, this.mode)` unlocks them in `bossCatalog.ts`.

5. **Static itch.io Compatibility (`VITE_ITCH_STATIC=true`)**:
   - When `import.meta.env.VITE_ITCH_STATIC === 'true'`, `App.tsx` skips backend `/api/*` health checks and online room polling so the game runs cleanly offline on itch.io with zero network console spam. Keep any new server-backed features gated behind `IS_STATIC_ITCH` checks.

---

## 4. Common Extension Playbooks

### Adding a New Boss
1. **Creator / Dark Souls Boss**: Add a `BossProfileDef` entry to `CREATOR_BOSSES` or `DARK_SOULS_BOSSES` in `src/game/bosses.ts` (and optionally a matching `accessory` branch in `src/game/rig.ts`).
2. **South Park Boss**: Add a `SouthParkCharacterSpec` entry to `SOUTH_PARK_BOSSES` in `src/game/southPark.ts`.
3. **Catalog & Unlocks**: Because `src/game/bossCatalog.ts` maps directly from `CREATOR_BOSSES`, `DARK_SOULS_BOSSES`, and `SOUTH_PARK_BOSSES`, the new boss is automatically added to `BOSS_CATALOG`, unlock tracking, playable Boss Avatars, and Boss Kill Stats totals. Just ensure `spawnEnemy` sets `catalogBossId` to the boss's `id`.

### Adding a New Weapon
1. Add the weapon ID and stats definition in `src/game/weapons.ts` (either `MELEE_WEAPONS`/`RANGED_WEAPONS` or `SOUTH_PARK_MELEE_WEAPONS`/`SOUTH_PARK_RANGED_WEAPONS`).
2. Add the visual draw routine in `src/game/rig.ts` (`drawSouthParkWeapon` or standard stick weapon draw) and projectile/attack behavior in `src/game/engine.ts`.

### Updating & Exporting Builds
Always verify changes with TypeScript type-checking and Vite build before packaging:

```bash
npm run lint          # Runs tsc --noEmit (catches missing imports/types)
npm run build         # Builds production client bundle into dist/
npm run package:itch  # Rebuilds static HTML5 export -> release/strikevector-itch-html5.zip
```

When the dev/prod server (`server.ts`) is running, the built zip is downloadable directly at `/api/export/itch`.
