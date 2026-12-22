/**
 * Project G-COMMAND — M3c Tactical Briefing Bar (`src/components/GundamBriefingBar.tsx`)
 *
 * Compact matte briefing overlay shown over the live 3D arena preview before launch:
 * - Lists all 3 UC 1979 theaters with theater rules, best rank/time/clears, Rival Ace intel,
 *   and featured GET Gauge progress toward permanent suit unlock.
 * - Zero `backdrop-filter` blur over active WebGL, zero pulsating dots, zero pill clutter,
 *   and >= 44px mobile touch targets on primary actions.
 */

import { Play } from 'lucide-react';
import { GUNDAM_SCENARIOS, GUNDAM_UNITS } from '../gundam/gundamCatalog';
import type { GundamAiDifficulty } from '../gundam/gundamCommanderAi';
import {
  getGetGaugeProgress,
  SCENARIO_FEATURED_GET_UNIT,
  type GundamSaveDataV1,
} from '../gundam/gundamSave';

export interface GundamBriefingBarProps {
  selectedScenarioId: string;
  difficulty: GundamAiDifficulty;
  saveData: GundamSaveDataV1;
  onSelectScenario: (scenarioId: string) => void;
  onChangeDifficulty: (diff: GundamAiDifficulty) => void;
  onLaunch: () => void;
}

const THEATER_RULE_SUMMARY: Readonly<Record<string, string>> = {
  oneill_colony: 'Colony Gravity · Hull Integrity · Breached Airlocks',
  zero_g_space: 'Zero-G · Asteroid Cover · Ambient Broadside Lane',
  earth_gravity: 'Earth Gravity · Landing Lag · Minovsky Valley',
};

function formatTimeShort(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GundamBriefingBar({
  selectedScenarioId,
  difficulty,
  saveData,
  onSelectScenario,
  onChangeDifficulty,
  onLaunch,
}: GundamBriefingBarProps) {
  const activeScenario =
    GUNDAM_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? GUNDAM_SCENARIOS[0]!;
  const rivalAceDef = activeScenario.rivalAceUnitId
    ? GUNDAM_UNITS[activeScenario.rivalAceUnitId]
    : undefined;

  return (
    <div
      className="fixed inset-x-0 bottom-3 z-40 mx-auto w-[min(96vw,1080px)] rounded-xl border border-slate-700 bg-slate-950/95 p-4 text-slate-100 shadow-2xl"
      role="region"
      aria-label="Theater Briefing"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-bold tracking-tight text-white">
            UC 1979 Operations Briefing
          </h2>
          <p className="text-xs text-slate-400">
            Select a theater to preview live terrain, Rival Ace intel, and GET Gauge unlock progress.
          </p>
        </div>
        <div className="text-xs text-slate-400 tabular-nums">
          Victories {saveData.totalVictories} · Credits {saveData.credits} · Parts {saveData.partsInventory.length}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {GUNDAM_SCENARIOS.map((sc, idx) => {
          const isSelected = sc.id === selectedScenarioId;
          const rec = saveData.completedScenarios[sc.id];
          const featuredId = SCENARIO_FEATURED_GET_UNIT[sc.id];
          const featuredDef = featuredId ? GUNDAM_UNITS[featuredId] : undefined;
          const getPct = featuredId ? getGetGaugeProgress(saveData, featuredId) : 0;
          const unlocked = featuredId ? saveData.unlockedUnits.includes(featuredId) : false;

          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              className={`flex flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-sky-400 bg-slate-900'
                  : 'border-slate-800 bg-slate-950 hover:border-slate-600'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-white whitespace-nowrap truncate">
                  {String(idx + 1).padStart(2, '0')}. {sc.title}
                </span>
                <span
                  className={`text-xs font-bold tabular-nums shrink-0 ${
                    rec ? 'text-sky-300' : 'text-slate-500'
                  }`}
                >
                  {rec ? `Rank ${rec.bestRank}` : 'Unplayed'}
                </span>
              </div>

              <div className="text-[11px] text-slate-400">
                {THEATER_RULE_SUMMARY[sc.theaterId] ?? sc.subtitle}
              </div>

              <div className="text-[11px] text-slate-400 tabular-nums">
                {rec
                  ? `Best ${formatTimeShort(rec.bestTimeSec)} · Clears ${rec.clears}`
                  : `Par ${formatTimeShort(sc.parTimeSec)}`}
              </div>

              {featuredDef && (
                <div className="mt-1 pt-1.5 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px] tabular-nums">
                    <span className="text-slate-300 truncate">
                      GET: {featuredDef.modelCode}
                    </span>
                    <span className={unlocked ? 'font-bold text-yellow-300' : 'text-slate-400'}>
                      {unlocked ? 'Unlocked' : `${getPct}%`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all ${unlocked ? 'bg-yellow-300' : 'bg-sky-400'}`}
                      style={{ width: `${Math.max(0, Math.min(100, getPct))}%` }}
                    />
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
        <div className="text-xs text-slate-300 tabular-nums">
          Rival Ace:{' '}
          <span className="font-semibold text-amber-300">
            {rivalAceDef ? `${rivalAceDef.modelCode} ${rivalAceDef.name}` : 'Unknown Ace'}
          </span>
          <span className="mx-2 text-slate-600">·</span>
          <span>Par {formatTimeShort(activeScenario.parTimeSec)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="AI Difficulty"
            value={difficulty}
            onChange={(ev) => onChangeDifficulty(ev.target.value as GundamAiDifficulty)}
            className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <option value="recruit">AI: Recruit</option>
            <option value="regular">AI: Regular</option>
            <option value="ace">AI: Ace</option>
            <option value="newtype">AI: Newtype</option>
          </select>

          <button
            type="button"
            onClick={onLaunch}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-400 bg-sky-500/20 px-5 text-xs font-bold text-white hover:bg-sky-500/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Launch Sortie</span>
          </button>
        </div>
      </div>
    </div>
  );
}
