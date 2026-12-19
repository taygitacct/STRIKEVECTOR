# Vampire Survivors — Implementation Dossier (HD-2D Adaptation)

## Purpose & Evidence Boundary

Original, IP-clean implementation dossier translating *Vampire Survivors*' wave pacing, auto-fire ergonomics, evolution synergy matrix, and low-res chaos readability into our **Three.js + PixiJS v8 HD-2D hybrid engine**. Does **not** reuse poncle names, sprites, audio, DLC IP, or gothic vampire branding.

- **Verified baseline inputs:** 30-minute run structure, 6 active + 6 passive slot cap, 500-enemy cap, Curse (4-axis scaling) vs. Charm (2-axis density), deterministic evolution gate (`Max Weapon + Catalyst + Post-10:00 Chest`), Gold Fever accelerating decay, Reaper hard-clock scaling (`Level × K`).
- **Original tuning values:** All numeric DPS values, cooldowns, creature names, and wave curves below are original config-driven defaults for prototyping.

## 1. Guardrails & Architecture Contracts

- Keep **simulation/wave state headless** in pure TypeScript (compatible with Node fuzz testing inspired by `levy-street/pokemon-claude-red` from `hd2d-pokemon-research-and-architecture.md` §2.3).
- Drive waves, weapons, passives, evolutions, and modifiers from external JSON configs — never hardcode recipes inside render loops.
- Enforce an explicit `maxActiveEnemies` budget (default `500`) and a pickup-merge threshold (default `250` active gems → consolidate distant gems into high-tier crystals).
- Keep diffuse arena floors `< 1.0` luminance; trigger selective HDR bloom strictly on high-priority player FX, evolved attacks, and chest bursts.
- Separate **3D scene rendering (Three.js)** from **HUD/draft cards (PixiJS v8)** so Tilt-Shift DoF never blurs timers, XP bars, or choice cards.

## 2. Core Data Schemas (TypeScript Starter Contracts)

```typescript
export interface WaveEntry {
  startSec: number;
  endSec: number;
  enemyId: string;
  spawnIntervalSec: number;
  batchSize: number;
  formation: 'ring' | 'cluster' | 'edge_stream' | 'corridor_wall';
  isMiniBoss?: boolean;
}

export interface EvolutionRule {
  id: string;
  requiredWeapons: Array<{ id: string; minLevel: number }>;
  requiredPassives: Array<{ id: string; minLevel: number }>;
  minElapsedSec: number; // e.g., 600 for 10:00 standard gate
  consumeWeapons: string[];
  consumePassives: string[]; // false / [] for standard persistent passives
  resultWeaponId: string;
}

export interface RunModifiers {
  curse: number; // scales enemy speed, maxHp, spawnFreq, batchSize
  charm: number; // scales spawnFreq and batchSize ONLY
  greed: number; // scales gold & fever payout
  growth: number; // scales XP value
  endless: boolean;
  limitBreak: boolean;
}
```

## 3. HD-2D Visual-Chaos Rules

1. **Z-Layer Discipline:** Ground (`y = 0.0`) → XP Gems / Ground Hazards (`y = 0.04`) → Enemy Billboards (`alphaTest: 0.5`, Y-cylindrical facing) → Player Hero Billboard (subtle rim/shadow anchor) → High-luminance Evolved VFX (`toneMapped: false`, `color > 1.0`).
2. **Dynamic Color Separation:** Mute floor saturation during peak waves so players spot low-HP warnings and incoming elites instantaneously.
3. **Reward Micro-Pauses:** Freeze physics during Level-Up Draft and Treasure Chest Fanfare; dim the 3D scene slightly underneath crisp PixiJS v8 UI cards.
4. **Input Accessibility:** Support WASD/Arrows, single-stick gamepad, and optional pointer-follow; include flashes/shake reduction toggles from Day 1.

## 4. QA Acceptance Tests

1. Wave director never exceeds `maxActiveEnemies` even at `+200%` Curse + `+100%` Charm.
2. Evolution resolver triggers reliably only when all weapon/passive level gates and `minElapsedSec` pass; passive catalyst persists unless `consumePassives` specifies otherwise.
3. Pickup consolidation merges excess XP gems without losing total XP value (`sumBefore === sumAfter`).
4. 30:00 hard-clock boss spawns cleanly with scaled HP (`level × bossHpMultiplier`); Endless mode loops wave index and increments cycle multiplier instead.
5. Headless Node simulation completes 1,000 randomized 30-minute runs with zero `NaN` stats, zero soft-locks, and bounded memory.

## 5. Phased Implementation Prompts

- **Phase 1 — Headless Wave & Synergy Engine:** "Build a deterministic TypeScript wave director, XP gem merger, 6+6 slot inventory, and JSON-driven evolution resolver with unit tests and a 1,000-run headless fuzz harness."
- **Phase 2 — HD-2D Swarm Renderer:** "Integrate `InstancedMesh` or pooled pixel-art billboards (`alphaTest: 0.5`, `NearestFilter`) into the Three.js + PixiJS v8 starter loop supporting 500 enemies, 300 pickups, and 200 projectiles at 60 FPS."
- **Phase 3 — Juice, Chest Fanfare & Selective Bloom:** "Add HDR emissive projectiles (`luminanceThreshold: 1.0`), damage popups in PixiJS v8, Gold Fever decay bar, audio pitch-escalating pickup chains, and VFX-reduction accessibility toggles."
- **Phase 4 — Meta-Progression & Dual-Save Schema:** "Add versioned save serialization supporting multiple save slots, unlock flags, permanent stat upgrades, and Relic toggles."
