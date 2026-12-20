import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  auditProgressionGraph,
  ENCOUNTER_SLOT_WEIGHTS_256,
  ENCOUNTER_STEP_CHECK_MAX,
  normalizeEncounterSlots,
  rollWildEncounter,
  type TrainerAuditMeta,
} from './routeProgressionAudit.ts';
import { vectormonMapToTileMapData } from './vectormonMapAdapter.ts';
import { ALL_MAP_IDS, VECTORMON_MAPS } from '../game/vectormonWorld.ts';

const FORBIDDEN_IMPORTS = /\bfrom\s+['"](three|pixi\.js|react|react-dom)['"]|\b(window|document|localStorage)\b/;
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('routeProgressionAudit.ts stays strictly pure headless TypeScript', () => {
  const src = stripComments(fs.readFileSync(path.join(import.meta.dirname, 'routeProgressionAudit.ts'), 'utf8'));
  assert.equal(FORBIDDEN_IMPORTS.test(src), false);
});

test('10-slot encounter table weights sum to 256 and roll deterministically', () => {
  const weightSum = ENCOUNTER_SLOT_WEIGHTS_256.reduce((a, b) => a + b, 0);
  assert.equal(weightSum, ENCOUNTER_STEP_CHECK_MAX);

  const slots = normalizeEncounterSlots([
    { speciesId: 'scout_a', minLevel: 2, maxLevel: 5, pct: 50 },
    { speciesId: 'scout_b', minLevel: 2, maxLevel: 4, pct: 50 },
  ]);
  assert.equal(slots.length, 10);
  assert.equal(slots.reduce((a, s) => a + s.weightOutOf256, 0), 256);

  // rngCheck above rate threshold returns null (no encounter).
  assert.equal(rollWildEncounter(slots, 25, 0.5, 0.2, 0.5), null);

  // rngCheck inside rate returns valid slot and level range.
  const hit = rollWildEncounter(slots, 25, 0.01, 0.1, 0.99);
  assert.ok(hit !== null);
  assert.ok(hit.level >= 2 && hit.level <= 5);
});

test('All 42 real Vectormon maps pass warp, reachability, trainer flag & pacing audit', () => {
  const mapDims = Object.fromEntries(
    ALL_MAP_IDS.map((id) => {
      const m = VECTORMON_MAPS[id]!;
      return [id, { width: m.width, height: m.height }];
    }),
  );
  const tileMaps = ALL_MAP_IDS.map((id) => vectormonMapToTileMapData(VECTORMON_MAPS[id]!, 1, mapDims));
  const trainers: TrainerAuditMeta[] = [];
  for (const id of ALL_MAP_IDS) {
    const map = VECTORMON_MAPS[id]!;
    for (const npc of map.npcs) {
      if (npc.role === 'trainer' || npc.role === 'gym_leader') {
        trainers.push({
          id: npc.id,
          mapId: map.id,
          sightRange: npc.sightRange ?? 2,
          teamMaxLevel: Math.max(...(npc.trainerTeam?.map((t) => t.level) ?? [1])),
          badgeId: npc.badgeId,
        });
      }
    }
  }

  const orderedRoutes = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `route_${i}`);
  const report = auditProgressionGraph(tileMaps, 'bedroom', trainers, orderedRoutes);

  console.log(
    `[Phase 4 Map Audit] maps=${report.mapCount} warps=${report.warpCount} reachable=${report.reachableMapIds.length} trainers=${report.trainerCount} encounters=${report.encounterZoneCount} issues=${report.issues.length}`,
  );
  if (report.issues.length > 0) {
    console.log('[Phase 4 Map Audit Issues]', report.issues);
  }

  const errors = report.issues.filter((i) => i.severity === 'error');
  assert.equal(errors.length, 0, `expected 0 critical map progression errors, got ${JSON.stringify(errors)}`);
  assert.equal(report.ok, true);
  assert.equal(report.unreachableMapIds.length, 0);
});
