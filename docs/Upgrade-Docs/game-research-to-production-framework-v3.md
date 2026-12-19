# GameResearch-to-Production Framework (Agent-Driven Ideation & Production Pipeline)

> **Purpose:** An end-to-end operational pipeline for an AI agent to ingest a user's raw game idea, proactively propose the game pitch, genre blend, best-fit reference titles from the 32-game `GameResearch` library, target engine, and realistic scope, perform live goal-focused web research to fill gaps or refresh reference data, and output an actionable production plan.

---

## 1. Repository Schema & Asset Baseline

The AI agent operates directly on the `GameResearch` repository (`C:\Users\etgam\Desktop\AI\Projects\GameResearch` [cite: 2]) across **32 unique game folders** spanning 7 catalog categories (*RPG Action Games, Gacha Games, RPG/Survival, Extraction, Open World, Driving, MMORPG*) [cite: 1, 3].

### Standard Folder & File Contract (`games/<game-slug>/`)
Every reference entry in `games/` contains **8 core pages** [cite: 1, 3]:
1. `README.md` — Status, categories, coverage notes, design observations, and gap register [cite: 4].
2. `overview.md` — Identity, release timeline, platforms, business model, and scope [cite: 3, 4].
3. `gameplay-and-systems.md` — Core/secondary loops, combat/movement math, progression, economy, multiplayer, and UX [cite: 3, 4].
4. `world-and-characters.md` — Setting, factions, cast roles, and narrative structures [cite: 3, 4].
5. `technical-and-assets.md` — Engine/APIs, hardware requirements, patch/build identifiers, modding, and save/file formats [cite: 3, 4].
6. `art-direction-and-visual-references.md` — Shape language, lighting, materials, UI cues, linked media, and protected-expression-safe prompt briefs [cite: 3, 4].
7. `prompts.md` — Implementation-oriented build dossier separating confirmed facts, unknown values, and proposed implementation decisions [cite: 3].
8. `sources.md` — Claim-linked bibliography with confidence tags (`confirmed`, `corroborated`, `community-reported`, `estimated`, `unknown`) [cite: 3, 4].
*(Optional)* `research-questions.md` & `assets/manifest.json` — Open research backlog and localized public-media provenance records [cite: 2, 3].

---

## 2. Phase 1: Agent-Driven Concept Proposal & Repository Mapping

When the user provides an initial game request (whether a rough spark, a single mechanic, or a broad theme), **the AI agent must take the initiative** rather than leaving blanks for the user to fill. The agent scans `Games-Research.txt`, `RESEARCH-PLAN.md`, `AGENTS.md`, and the 32 `games/<slug>/` folders [cite: 1, 3], then generates a complete **Agent Concept & Scope Proposal (`CONCEPT_BRIEF.md`)** for user approval:

| Proposal Element | Agent Responsibility (Proactive Output) | Repository & Technical Basis |
| :--- | :--- | :--- |
| **1. Refined Game Pitch** | Draft a sharp 1–2 sentence hook, core fantasy, camera perspective, and primary player loop based on the user's original request. | Grounded in user intent + proven loop patterns from `overview.md` [cite: 3]. |
| **2. Genre Blending** | Propose the exact hybrid blend across the 7 catalog categories (*RPG Action, Gacha, RPG/Survival, Extraction, Open World, Driving, MMORPG*) [cite: 3] and explain why the genres reinforce each other. | Cross-category synthesis from `RESEARCH-PLAN.md` [cite: 3]. |
| **3. Recommended Reference Games** | Select the **2–4 strongest reference titles** from the 32 available folders in `games/`, explicitly stating what each game contributes (e.g., *Combat/Movement*, *Stat/Skill Math*, *Extraction/Loop*, *Art Atmosphere*). | Matched against `gameplay-and-systems.md`, `README.md` (`## Design observations`), and `prompts.md` [cite: 3, 4]. |
| **4. Engine & Tech Stack Suggestion** | Recommend the best-fit engine/framework (e.g., Godot 4, Unity, Unreal Engine 5, or WebGL/TypeScript/PixiJS) with clear trade-offs tailored to the game's perspective, physics/rendering needs, and AI-assisted development workflow. | Informed by `technical-and-assets.md` and target platform constraints [cite: 3]. |
| **5. Realistic Scope & MVP Guardrails** | Propose a tiered scope (e.g., *Solo + AI Coding Agents*, target timeline, core MVP feature cutlist vs. post-MVP deferrals) so the project remains finishable. | Prevents AAA feature bloat while preserving the core hook. |

> **Approval Gate:** Present this proposal clearly so the user can approve, tweak, or swap any suggested reference game, engine, or scope constraint before deep synthesis begins.

---

## 3. Phase 2: Goal-Focused Live Research & Catalog Refresh

Because the repository sits at ~48% scope coverage [cite: 1, 3] and games receive ongoing patches, **the AI agent is explicitly authorized and expected to run targeted web searches** during this phase—strictly scoped to the user's game goals:

### Step 2.1: Reference Game Refresh & Gap Resolution
1. **Audit Selected Reference Folders:** Inspect `## Status and gaps` in each chosen game's `README.md`, `AGENTS.md`, and `research-questions.md` [cite: 1, 3, 4].
2. **Search for Missing or Updated Mechanics:** Execute targeted web searches for any mechanics required by the user's game that are currently marked `unknown`, `in progress`, or outdated in the selected reference profiles (e.g., *ARC Raiders* extraction rules, *Anarchy Online* IP/implant math, *Palworld* v1.1+ mechanics, *Wuthering Waves* Echo rules) [cite: 1, 3].
3. **Update the Repository:** Log verified findings back into the reference game's topic pages (`gameplay-and-systems.md`, `technical-and-assets.md`, `sources.md`, `README.md`) and `RESEARCH-PLAN.md` following `AGENTS.md` evidence rules (first-party priority, version/date tagging, confidence labels) [cite: 1, 3, 4].

### Step 2.2: User-Request Domain & Competitive Research
1. **Search New Mechanics/Sub-Genres:** If the user's game request introduces a mechanic, niche sub-genre, or technical requirement not covered by the 32 catalog entries, run focused web searches on proven implementations, math models, or engine-specific best practices.
2. **Stay Goal-Focused:** Avoid broad, unfocused catalog crawling. Every search query must directly serve a system, formula, or technical decision needed for the user's defined game.

---

## 4. Phase 3: System Synthesis & Original Game Design Docs

Combine the repository's existing `prompts.md` implementation dossiers [cite: 3] with the newly refreshed research to generate four original, IP-clean design documents in the new game's project workspace:

### 1. `01-CORE-LOOP-AND-UX.md`
* **Moment-to-Moment Loop:** Player verbs, camera/lock-on rules, input buffering, and HUD/UX conventions synthesized from `gameplay-and-systems.md` [cite: 3].
* **Macro Session Loop:** Hub/base loop $ightarrow$ Active run/mission $ightarrow$ Extraction/completion $ightarrow$ Progression/crafting sink.
* **Conflict Resolution:** Explicit design rules resolving friction between blended genres (e.g., balancing permanent RPG character progression against high-stakes extraction loot loss).

### 2. `02-SYSTEMS-AND-MATH.md`
* **Data-Driven Formulas:** Concrete equations and schemas (JSON / TypeScript / GDScript / C#) adapted from `prompts.md` implementation modules [cite: 3] (stat scaling, IP/skill budgets, damage mitigation, loot tables, cooldowns).
* **Evidence Tagging:** Clearly distinguish **verified reference baselines** from **original tuning values** created for this game.

### 3. `03-ART-AND-AUDIO-DIRECTION.md`
* **Broad Visual Translation:** Synthesize palette, lighting, shape language, materials, UI style, and motion cues from the selected `art-direction-and-visual-references.md` files [cite: 3, 4].
* **Protected-Expression Exclusion Gate:** Strictly exclude named characters, copyrighted silhouettes/costumes, logos, signature weapons, and screenshot composition replicas [cite: 1, 3].

### 4. `04-TECHNICAL-ARCHITECTURE.md`
* **Engine & Directory Blueprint:** Concrete folder layout, decoupled data-vs-rendering architecture, save serialization schema, and performance budgets informed by `technical-and-assets.md` [cite: 3].
* **AI Coding Agent Guardrails (`AGENTS.md` / `CLAUDE.md`):** Project-level rules keeping gameplay code modular and driven by external config tables.

---

## 5. Phase 4: Actionable Production Roadmap

Translate the design specs into four gated execution milestones:

### Milestone 1: Mechanical Greybox (Core Loop Proof)
* **Goal:** Prove movement, camera, primary combat/interaction, and win/fail/extraction states feel responsive using untextured primitives.
* **Exit Gate:** Playable at target FPS with zero progression or economy layers attached.

### Milestone 2: Headless Data & Systems Engine
* **Goal:** Implement stat math, skill/perk/implant trees, inventory, crafting, and encounter tables driven by external JSON/config files (`02-SYSTEMS-AND-MATH.md` + `prompts.md` modules [cite: 3]).
* **Exit Gate:** Automated tests/simulations verify progression curves, caps, and save/load serialization.

### Milestone 3: Vertical Slice (1 Complete Loop)
* **Goal:** Integrate original greybox-to-styled assets (via safe attribute prompts [cite: 1, 3]), functional HUD/menus, audio cues, and one complete playable zone/encounter.
* **Exit Gate:** A playtester can complete an entire session loop from start to progression upgrade without developer assistance.

### Milestone 4: Content Expansion & Release Prep
* **Goal:** Scale enemy archetypes, items, biomes, and difficulty tiers using modular templates; complete balance passes and platform packaging.
* **Exit Gate:** Feature-complete MVP ready for closed playtest or public demo release.

---

## 6. Agent Execution Prompt (Paste With Your Game Idea)

Use this prompt to trigger the AI agent to analyze your game request, propose the pitch/blend/references/engine/scope, run goal-focused research, and generate the build plan:

```markdown
**Mission:** Act as my Lead Game Designer and Technical Producer using my `GameResearch` repository (`C:\Users\etgam\Desktop\AI\Projects\GameResearch`).

**My Original Game Request:**
> [Insert your raw game idea, desired mechanics, vibe, or target experience here]

**Step 1 — Propose the Blueprint (Do not ask me to fill blanks; propose concrete options first):**
Scan `Games-Research.txt`, `RESEARCH-PLAN.md`, `AGENTS.md`, and the 32 `games/<slug>/` folders, then propose:
1. **Refined Game Pitch:** A sharp 1–2 sentence hook, perspective, and core gameplay loop.
2. **Genre Blending:** Which catalog categories this blends and why the mechanics complement each other.
3. **Recommended Reference Games (2–4 from `games/`):** Identify the exact folders to pull from and what specific system/math/atmosphere each contributes.
4. **Recommended Engine & Stack:** Suggest the best engine/framework for this game and AI-assisted development, with pros/cons.
5. **Recommended Scope & MVP Guardrails:** Define a realistic MVP cutlist (Solo/AI-assisted) vs. post-MVP features.

**Step 2 — Goal-Focused Live Research & Gap Refresh:**
- Check `README.md`, `gameplay-and-systems.md`, `prompts.md`, and `research-questions.md` for your recommended reference games.
- Run targeted web searches to (a) fill any missing/unknown mechanics or fetch fresh patch/system details for those reference games, and (b) research any new mechanics from my game request not yet in the repo.
- Follow `AGENTS.md` standards: cite primary sources, record dates/versions, use confidence labels, and exclude all protected characters, settings, logos, and direct visual replicas.

**Step 3 — Output the Production Plan:**
Once research is synthesized, generate:
1. `01-CORE-LOOP-AND-UX.md` (including genre conflict resolutions)
2. `02-SYSTEMS-AND-MATH.md` (with data schemas adapted from `prompts.md`)
3. `03-ART-AND-AUDIO-DIRECTION.md` (broad attributes + IP exclusion checklist)
4. `04-TECHNICAL-ARCHITECTURE.md` (engine folder layout + AI coding agent rules)
5. **Milestone 1 Greybox Action Plan:** Exact files, data configs, and step-by-step tasks to build the first playable prototype.
```
