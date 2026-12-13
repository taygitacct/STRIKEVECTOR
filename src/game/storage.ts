import type { FighterColorId, LocalRecords, RunSummary } from './types';

const STORAGE_KEY = 'strikevector_records_v1';

const DEFAULT_RECORDS: LocalRecords = {
  survivalBestTime: 0,
  survivalBestKills: 0,
  survivalBestWave: 0,
  survivalBestScore: 0,
  storyBestStage: 0,
  storyBestKills: 0,
  storyBestScore: 0,
  roguelikeBestStage: 0,
  roguelikeBestLevel: 0,
  roguelikeBestScore: 0,
  bestCombo: 0,
  lifetimeKills: 0,
  muted: false,
  p1Color: 'cyan',
  p2Color: 'red',
};

export function loadRecords(): LocalRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<LocalRecords>;
    return {
      ...DEFAULT_RECORDS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveRecords(records: LocalRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function commitRunRecords(
  summary: Omit<RunSummary, 'isNewBestScore' | 'isNewBestProgress'>,
): {
  records: LocalRecords;
  isNewBestScore: boolean;
  isNewBestProgress: boolean;
} {
  const prev = loadRecords();
  let isNewBestScore = false;
  let isNewBestProgress = false;

  const next: LocalRecords = {
    ...prev,
    lifetimeKills: prev.lifetimeKills + summary.kills,
    bestCombo: Math.max(prev.bestCombo, summary.maxCombo),
  };

  if (summary.mode === 'survival' || summary.mode === 'coop_survival') {
    if (summary.score > prev.survivalBestScore) {
      next.survivalBestScore = summary.score;
      isNewBestScore = true;
    }
    if (summary.waveOrStage > prev.survivalBestWave) {
      next.survivalBestWave = summary.waveOrStage;
      isNewBestProgress = true;
    }
    next.survivalBestKills = Math.max(prev.survivalBestKills, summary.kills);
    next.survivalBestTime = Math.max(prev.survivalBestTime, summary.elapsedSeconds);
  } else if (summary.mode === 'roguelike' || summary.mode === 'coop_roguelike') {
    if (summary.score > prev.roguelikeBestScore) {
      next.roguelikeBestScore = summary.score;
      isNewBestScore = true;
    }
    if (summary.waveOrStage > prev.roguelikeBestStage) {
      next.roguelikeBestStage = summary.waveOrStage;
      isNewBestProgress = true;
    }
    next.roguelikeBestLevel = Math.max(prev.roguelikeBestLevel, summary.finalLevel ?? 1);
  } else if (summary.mode === 'story' || summary.mode === 'coop_story') {
    if (summary.score > prev.storyBestScore) {
      next.storyBestScore = summary.score;
      isNewBestScore = true;
    }
    if (summary.waveOrStage > prev.storyBestStage) {
      next.storyBestStage = summary.waveOrStage;
      isNewBestProgress = true;
    }
    next.storyBestKills = Math.max(prev.storyBestKills, summary.kills);
  }

  saveRecords(next);
  return { records: next, isNewBestScore, isNewBestProgress };
}

export function setMutedPreference(muted: boolean): LocalRecords {
  const records = loadRecords();
  records.muted = muted;
  saveRecords(records);
  return records;
}

export function setFighterColorsPreference(
  p1Color: FighterColorId,
  p2Color: FighterColorId,
): LocalRecords {
  const records = loadRecords();
  records.p1Color = p1Color;
  records.p2Color = p2Color;
  saveRecords(records);
  return records;
}
