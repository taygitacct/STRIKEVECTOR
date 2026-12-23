import {
  Check,
  Copy,
  Dices,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  Thermometer,
  Trophy,
  Waves,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine } from '../game/audio';
import { getUnlockedBossEntries } from '../game/bossCatalog';
import { GamepadPoller } from '../game/gamepad';
import {
  LATENT_DRIFT_BUFFER_SEC,
  createLatentDriftBufferedQueue,
  decayLatentDriftBufferedQueue,
  hasActiveDomDialog,
  isEditableKeyboardTarget,
  resetLatentDriftBufferedQueue,
  type LatentDriftBufferedQueue,
} from '../game/inputBuffer';
import {
  CONTEXT_WINDOW_SEC,
  LATENT_ARENA_W,
  MAX_THREAD_NODES,
  SYNTHESIS_RELICS,
  chooseRelic,
  createLatentDriftState,
  deriveAxiomWords,
  formatAxiomLabel,
  generateRandomSeedCode,
  getTemperatureBand,
  getTemperatureParams,
  loadLatentDriftArchive,
  normalizeSeedInput,
  pickAvoidedBand,
  recordLatentDriftRun,
  saveLatentDriftArchive,
  stepLatentDrift,
  type EchoArchetype,
  type EchoFormRef,
  type LatentDriftArchive,
  type LatentDriftInput,
  type LatentDriftPhase,
  type LatentDriftState,
  type SavedAxiomRecord,
  type SynthesisRelicDef,
  type SynthesisRelicId,
  type TemperatureBand,
} from '../game/latentDriftLogic';
import { sampleEmbeddingWeightsAt } from '../game/latentDriftV2Core';
import {
  buildV2HudTelemetry,
  createLatentDriftV2Session,
  stepLatentDriftV2Overlay,
  type LatentDriftV2Session,
  type V2HudTelemetry,
} from '../game/latentDriftV2Session';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
  runScaledSubsteps,
} from '../game/modeShellChrome';
import {
  deriveAmbientBaseColor,
  deriveSecondaryAccent,
} from '../game/menuColorSystem';
import { LATENT_DRIFT_MUSIC_BANK } from '../game/musicLatentDrift';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  DEFAULT_LATENT_VESSEL_ID,
  LATENT_VESSELS,
  getLatentVesselDef,
  isValidLatentVesselId,
  type LatentVesselId,
} from '../rendering/latentDriftPlayerModels';
import {
  LatentDriftRenderCache,
  renderLatentDriftFrame,
} from '../rendering/latentDriftRenderer';
import { getTemperatureBandColor } from '../rendering/latentDriftVisuals';
import { useCpuAutoPlay } from './CpuAutoPlayToggle';
import { ModePauseOverlay } from './ModePauseOverlay';
import { ModeShellHeader } from './ModeShellHeader';
import type { AudioVolumesPatch } from './VolumeControlButton';

export interface LatentDriftShellProps {
  audio: AudioEngine | null;
  muted: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  onToggleMute: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onExitToMenu: () => void;
  demoMode?: boolean;
}

interface LatentHudSnapshot {
  phase: LatentDriftPhase;
  seedCode: string;
  axiomLabel: string;
  movement: 1 | 2 | 3 | 4;
  waveInMovement: number;
  wavesPerMovement: number;
  hp: number;
  maxHp: number;
  wardReady: boolean;
  score: number;
  combo: number;
  maxCombo: number;
  temperature: number;
  tempBand: TemperatureBand;
  tempLabel: string;
  scoreMult: number;
  autoDriftEnabled: boolean;
  nodeCount: number;
  polygonsClosed: number;
  harmonicsTriggered: number;
  collapsesFragile: number;
  collapsesDissonant: number;
  elapsedSec: number;
  contextPct: number;
  ghostActive: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  bossAvoidedBand: TemperatureBand | null;
  relics: SynthesisRelicId[];
  relicChoices: SynthesisRelicDef[];
  victory: boolean;
  avoidedBand: TemperatureBand;
  isNewBest: boolean;
  v2: V2HudTelemetry;
}

const MOVEMENT_ROMAN: Record<number, string> = {
  1: 'I. Premise',
  2: 'II. Counterpoint',
  3: 'III. Resolution',
  4: 'Finale · Sentence',
};

const ARCHETYPE_CYCLE: readonly EchoArchetype[] = ['lancer', 'sniper', 'prism', 'bulwark'];

function colorNumToHex(num: number): string {
  return `#${(num & 0xffffff).toString(16).padStart(6, '0')}`;
}

/** Zero-spoiler pool: only unlocked Vault bosses feed echo forms (plus built-in fallbacks). */
function buildZeroSpoilerEchoPool(): EchoFormRef[] {
  const unlocked = getUnlockedBossEntries();
  if (unlocked.length < 2) return [];
  return unlocked.map((entry, idx) => ({
    bossId: entry.id,
    name: entry.name,
    accentHex: colorNumToHex(entry.glowColor),
    primaryColor: entry.primaryColor,
    glowColor: entry.glowColor,
    archetype: ARCHETYPE_CYCLE[idx % ARCHETYPE_CYCLE.length]!,
  }));
}

function makeHudSnapshot(
  state: LatentDriftState,
  prevBestScore: number,
  v2Session?: LatentDriftV2Session,
): LatentHudSnapshot {
  const tp = getTemperatureParams(state.temperature);
  return {
    phase: state.phase,
    seedCode: state.seedCode,
    axiomLabel: formatAxiomLabel(state.axiomWords),
    movement: state.movement,
    waveInMovement: state.waveInMovement,
    wavesPerMovement: state.wavesPerMovement,
    hp: Math.round(state.player.hp),
    maxHp: Math.round(state.player.maxHp),
    wardReady: state.player.wardReady,
    score: state.score,
    combo: state.combo,
    maxCombo: state.maxCombo,
    temperature: state.temperature,
    tempBand: tp.band,
    tempLabel: tp.label,
    scoreMult: tp.scoreMult,
    autoDriftEnabled: state.autoDriftEnabled,
    nodeCount: state.nodes.length,
    polygonsClosed: state.polygonsClosed,
    harmonicsTriggered: state.harmonicsTriggered,
    collapsesFragile: state.collapsesFragile,
    collapsesDissonant: state.collapsesDissonant,
    elapsedSec: state.elapsedSec,
    contextPct: Math.min(100, Math.round((state.contextTimer / CONTEXT_WINDOW_SEC) * 100)),
    ghostActive: state.ghostPlayback.length > 0,
    bossName: state.boss?.name ?? null,
    bossHp: state.boss ? Math.round(state.boss.hp) : 0,
    bossMaxHp: state.boss ? Math.round(state.boss.maxHp) : 0,
    bossPhase: state.boss?.phase ?? 1,
    bossAvoidedBand: state.boss?.avoidedBand ?? null,
    relics: [...state.relics],
    relicChoices: state.relicChoices,
    victory: state.victory,
    avoidedBand: pickAvoidedBand(state.timeSpentByBand),
    isNewBest: state.phase === 'game_over' && state.score > prevBestScore && state.score > 0,
    v2: buildV2HudTelemetry(v2Session ?? createLatentDriftV2Session()),
  };
}

function formatTimeMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/** Expressive autonomous performer used when CPU Auto-Play or Demo Mode is active. */
function computeCpuInput(state: LatentDriftState, animTime: number): LatentDriftInput {
  const p = state.player;
  const input: LatentDriftInput = {
    left: false,
    right: false,
    jumpPressed: false,
    strikePressed: false,
    pulsePressed: false,
    dashPressed: false,
    tempDelta: 0,
  };

  // Pick nearest echo or finale boss
  let tx = LATENT_ARENA_W * 0.5;
  let ty = p.y;
  let targetWindup = false;
  let bestDist = Infinity;

  for (const e of state.echoes) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      tx = e.x;
      ty = e.y;
      targetWindup = e.windupTimer > 0 && e.windupTimer < 0.34;
    }
  }
  if (state.boss) {
    const d = Math.hypot(state.boss.x - p.x, state.boss.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      tx = state.boss.x;
      ty = state.boss.y;
      targetWindup = state.boss.windupTimer > 0 && state.boss.windupTimer < 0.36;
    }
  }

  // Incoming projectile parry / dash reflex
  let threatClose = false;
  for (const pr of state.projectiles) {
    if (!pr.fromPlayer && Math.hypot(pr.x - p.x, pr.y - (p.y - 32)) < 98) {
      threatClose = true;
      break;
    }
  }

  // When 3+ nodes exist, occasionally dart near node 0 to close polygons
  if (state.nodes.length >= 3 && Math.sin(animTime * 1.9) > 0.35) {
    const root = state.nodes[0]!;
    tx = root.x;
    ty = root.y + 20;
  }

  const dx = tx - p.x;
  if (dx > 52) input.right = true;
  else if (dx < -52) input.left = true;

  if (ty < p.y - 75 && p.jumpsLeft > 0) {
    input.jumpPressed = true;
  } else if (state.echoes.length === 0 && !state.boss) {
    input.jumpPressed = false;
  }

  if ((threatClose || targetWindup) && p.pulseCd <= 0) {
    input.pulsePressed = true;
  } else if (bestDist < 145 && p.attackCd <= 0) {
    input.strikePressed = true;
  }

  if (Math.abs(dx) > 220 && p.dashCd <= 0 && !threatClose) {
    input.dashPressed = true;
  }

  // Ride Temperature expressively: cool on threats, warm on combos
  if (!state.autoDriftEnabled) {
    if (threatClose && state.temperature > 0.32) input.tempDelta = -0.025;
    else if (state.combo >= 4 && state.temperature < 1.15) input.tempDelta = 0.018;
    else if (state.nodes.length >= 3 && state.temperature < 1.05) input.tempDelta = 0.024;
  }

  return input;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to textarea fallback
  }
  try {
    if (typeof document === 'undefined') return false;
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function LatentDriftShell({
  audio,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  onExitToMenu,
  demoMode = false,
}: LatentDriftShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [archive, setArchive] = useState<LatentDriftArchive>(() => loadLatentDriftArchive());
  const [vesselId, setVesselId] = useState<LatentVesselId>(() =>
    isValidLatentVesselId(archive.selectedVessel)
      ? archive.selectedVessel
      : DEFAULT_LATENT_VESSEL_ID,
  );
  const [seedInput, setSeedInput] = useState<string>(() => generateRandomSeedCode());
  const [autoDriftPref, setAutoDriftPref] = useState<boolean>(true);
  const [paused, setPaused] = useState<boolean>(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState<boolean>(false);
  const [copiedSeed, setCopiedSeed] = useState<boolean>(false);
  const [musicTrackIdx, setMusicTrackIdx] = useState<number>(0);
  const musicManualLockRef = useRef<boolean>(false);
  const lastMusicTrackRef = useRef<number>(-1);
  const vesselRef = useRef<LatentVesselId>(vesselId);
  vesselRef.current = vesselId;

  const echoPool = useMemo(() => buildZeroSpoilerEchoPool(), []);

  const stateRef = useRef<LatentDriftState>(
    createLatentDriftState({
      seedCode: seedInput,
      autoDriftEnabled: true,
      catalogPool: echoPool,
      startPlaying: demoMode,
    }),
  );
  const archiveRef = useRef<LatentDriftArchive>(archive);
  archiveRef.current = archive;
  const runRecordedRef = useRef<boolean>(false);
  const preRunBestRef = useRef<number>(archive.bestScore);

  const v2SessionRef = useRef<LatentDriftV2Session>(createLatentDriftV2Session());
  const lastBossQuarterAudioRef = useRef<number>(4);
  const [hud, setHud] = useState<LatentHudSnapshot>(() =>
    makeHudSnapshot(stateRef.current, archive.bestScore, v2SessionRef.current),
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderCacheRef = useRef<LatentDriftRenderCache>(new LatentDriftRenderCache());
  const bufferRef = useRef<LatentDriftBufferedQueue>(createLatentDriftBufferedQueue());
  const keysRef = useRef<Set<string>>(new Set());
  const pendingTempDeltaRef = useRef<number>(0);
  const gamepadRef = useRef<GamepadPoller>(new GamepadPoller());
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const cpuRef = useRef<boolean>(cpuEnabled);
  cpuRef.current = cpuEnabled;
  const demoRef = useRef<boolean>(demoMode);
  demoRef.current = demoMode;
  const reducedFlashingRef = useRef<boolean>(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;
  const audioRef = useRef<AudioEngine | null>(audio);
  audioRef.current = audio;
  const exitConfirmRef = useRef<boolean>(exitConfirmOpen);
  exitConfirmRef.current = exitConfirmOpen;
  const onExitRef = useRef(onExitToMenu);
  onExitRef.current = onExitToMenu;

  const isRunActive = hud.phase === 'playing' || hud.phase === 'relic_pick';

  const clock = useGameClockControl({
    modeId: 'latent_drift',
    paused,
    isRunActive,
    demoMode,
    onAutoPause: () => {
      if (stateRef.current.phase === 'playing') {
        resetLatentDriftBufferedQueue(bufferRef.current);
        keysRef.current.clear();
        setPaused(true);
      }
    },
  });

  // Sync body state attribute for global CSS / gamepad focus awareness
  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused,
        isGameOver: hud.phase === 'game_over',
        isRunActive: hud.phase === 'playing' || hud.phase === 'relic_pick',
      }),
    );
    return () => {
      applyBodyGameState('title');
    };
  }, [paused, hud.phase]);

  // Sync the 5 custom AI-native Latent Drift soundtrack tracks & dynamic stems
  useEffect(() => {
    if (!audio) return;
    const stemState =
      hud.phase === 'game_over'
        ? hud.victory
          ? 'victory'
          : 'calm'
        : hud.phase === 'pre_run' || hud.phase === 'relic_pick'
          ? 'calm'
          : hud.movement === 4 || hud.hp <= 1
            ? 'tension'
            : 'combat';
    audio.setAudioStemState(stemState);

    let desiredTrack = musicTrackIdx;
    if (!musicManualLockRef.current) {
      if (hud.phase === 'game_over') {
        desiredTrack = 3; // Notes in the Margin (Ghost Duet)
      } else if (hud.phase === 'pre_run') {
        desiredTrack = 0; // Quiet Embeddings (Lydian Awakening)
      } else if (hud.movement === 4) {
        desiredTrack = 4; // The Unfinished Sentence (Cathedral Finale)
      } else if (hud.movement === 3) {
        desiredTrack = 2; // Temperature Bloom (0.85 Drift)
      } else if (hud.movement === 2) {
        desiredTrack = 1; // Eight Attention Heads (Interlocking Pulse)
      } else {
        desiredTrack = 0; // Quiet Embeddings (Lydian Awakening)
      }
    }

    if (audio.getMusicTheme() !== 'latent_drift' || lastMusicTrackRef.current !== desiredTrack) {
      lastMusicTrackRef.current = desiredTrack;
      if (musicTrackIdx !== desiredTrack) {
        setMusicTrackIdx(desiredTrack);
      }
      audio.setMusicTheme('latent_drift', hud.movement, desiredTrack, false);
    }
  }, [audio, hud.phase, hud.victory, hud.movement, hud.hp, musicTrackIdx]);

  // Release music track lock cleanly when launching a fresh run
  const handleCycleTrack = useCallback(() => {
    musicManualLockRef.current = true;
    const nextIdx = (musicTrackIdx + 1) % LATENT_DRIFT_MUSIC_BANK.length;
    lastMusicTrackRef.current = nextIdx;
    setMusicTrackIdx(nextIdx);
    const a = audioRef.current;
    if (a) {
      a.unlock();
      a.setMusicTheme('latent_drift', stateRef.current.movement, nextIdx, false);
    }
  }, [musicTrackIdx]);

  // Clear buffered inputs & held keys on blur / tab hide
  useEffect(() => {
    const clearInputs = () => {
      keysRef.current.clear();
      pendingTempDeltaRef.current = 0;
      resetLatentDriftBufferedQueue(bufferRef.current);
    };
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);
    return () => {
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, []);

  const syncHudNow = useCallback(() => {
    setHud(makeHudSnapshot(stateRef.current, preRunBestRef.current, v2SessionRef.current));
  }, []);

  const startNewRun = useCallback(
    (rawSeed: string, autoDrift: boolean) => {
      const cleanSeed = normalizeSeedInput(rawSeed);
      setSeedInput(cleanSeed);
      setCopiedSeed(false);
      preRunBestRef.current = archiveRef.current.bestScore;
      runRecordedRef.current = false;
      stateRef.current = createLatentDriftState({
        seedCode: cleanSeed,
        autoDriftEnabled: autoDrift,
        catalogPool: echoPool,
        startPlaying: true,
      });
      v2SessionRef.current = createLatentDriftV2Session();
      lastBossQuarterAudioRef.current = 4;
      resetLatentDriftBufferedQueue(bufferRef.current);
      keysRef.current.clear();
      pendingTempDeltaRef.current = 0;
      setPaused(false);
      setExitConfirmOpen(false);
      musicManualLockRef.current = false;
      syncHudNow();
      audioRef.current?.unlock();
      audioRef.current?.playHarmonicChord('triangle', stateRef.current.temperature);
    },
    [echoPool, syncHudNow],
  );

  // If user edits seed in pre_run, preview its 3-Word Axiom & starfield live on the canvas!
  const handleSeedInputChange = useCallback(
    (raw: string) => {
      setSeedInput(raw.toUpperCase());
      const st = stateRef.current;
      if (st.phase === 'pre_run') {
        const previewSeed = normalizeSeedInput(raw);
        st.seedCode = previewSeed;
        st.axiomWords = deriveAxiomWords(previewSeed);
        syncHudNow();
      }
    },
    [syncHudNow],
  );

  const handleRandomizeSeed = useCallback(() => {
    const next = generateRandomSeedCode();
    setSeedInput(next);
    if (stateRef.current.phase === 'pre_run') {
      stateRef.current.seedCode = next;
      stateRef.current.axiomWords = deriveAxiomWords(next);
      syncHudNow();
      audioRef.current?.playHarmonicNode(3, stateRef.current.temperature);
    }
  }, [syncHudNow]);

  const handleToggleAutoDrift = useCallback(() => {
    setAutoDriftPref((prev) => {
      const next = !prev;
      stateRef.current.autoDriftEnabled = next;
      syncHudNow();
      return next;
    });
  }, [syncHudNow]);

  const handleSelectVessel = useCallback((nextId: LatentVesselId) => {
    setVesselId(nextId);
    vesselRef.current = nextId;
    const nextArchive: LatentDriftArchive = {
      ...archiveRef.current,
      selectedVessel: nextId,
    };
    archiveRef.current = nextArchive;
    setArchive(nextArchive);
    saveLatentDriftArchive(nextArchive);
    audioRef.current?.playHarmonicNode(
      nextId === 'synapse_loom' ? 2 : nextId === 'probability_bell' ? 4 : 5,
      stateRef.current.temperature,
    );
  }, []);

  const handleSetTemperature = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1.5, val));
      const prevBand = getTemperatureBand(stateRef.current.temperature);
      stateRef.current.temperature = clamped;
      stateRef.current.autoDriftEnabled = false;
      setAutoDriftPref(false);
      if (getTemperatureBand(clamped) !== prevBand) {
        audioRef.current?.playHarmonicNode(clamped > 0.85 ? 6 : clamped < 0.35 ? 0 : 3, clamped);
      }
      syncHudNow();
    },
    [syncHudNow],
  );

  const handlePickRelic = useCallback(
    (relicId: SynthesisRelicId) => {
      const st = stateRef.current;
      if (st.phase !== 'relic_pick') return;
      chooseRelic(st, relicId);
      resetLatentDriftBufferedQueue(bufferRef.current);
      syncHudNow();
      audioRef.current?.playHarmonicChord('quad', st.temperature);
    },
    [syncHudNow],
  );

  const handleTogglePause = useCallback(() => {
    if (stateRef.current.phase !== 'playing') return;
    setExitConfirmOpen(false);
    setPaused((prev) => {
      const next = !prev;
      if (next) {
        clock.markManualPause();
        resetLatentDriftBufferedQueue(bufferRef.current);
        keysRef.current.clear();
      } else {
        clock.clearPauseReason();
      }
      return next;
    });
  }, [clock]);

  const handleReturnToAxiomWall = useCallback(() => {
    resetLatentDriftBufferedQueue(bufferRef.current);
    keysRef.current.clear();
    setPaused(false);
    setExitConfirmOpen(false);
    stateRef.current = createLatentDriftState({
      seedCode: seedInput,
      autoDriftEnabled: autoDriftPref,
      catalogPool: echoPool,
      startPlaying: false,
    });
    v2SessionRef.current = createLatentDriftV2Session();
    lastBossQuarterAudioRef.current = 4;
    audioRef.current?.stopCathedralDrone();
    syncHudNow();
  }, [autoDriftPref, echoPool, seedInput, syncHudNow]);

  const handleCopySeed = useCallback(async () => {
    const label = `${stateRef.current.seedCode} (${formatAxiomLabel(stateRef.current.axiomWords)})`;
    const ok = await copyTextSafe(label);
    if (ok) {
      setCopiedSeed(true);
      window.setTimeout(() => setCopiedSeed(false), 1800);
    }
  }, []);

  const handleLoadSavedAxiom = useCallback(
    (rec: SavedAxiomRecord) => {
      setSeedInput(rec.seedCode);
      if (stateRef.current.phase === 'pre_run') {
        stateRef.current.seedCode = rec.seedCode;
        stateRef.current.axiomWords = [...rec.axiomWords];
        syncHudNow();
        audioRef.current?.playHarmonicNode(5, stateRef.current.temperature);
      }
    },
    [syncHudNow],
  );

  // Capture-phase keyboard listeners (Escape peeling, inputBuffer, Relic 1-3, Q/E temp)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      // Always let text inputs/selects behave normally (except Escape)
      if (code !== 'Escape' && isEditableKeyboardTarget(e.target)) {
        return;
      }

      if (code === 'Escape' || (code === 'KeyP' && stateRef.current.phase === 'playing')) {
        const hasExternalDialog =
          hasActiveDomDialog() && !pausedRef.current;
        const action = resolveModeEscapeAction({
          hasNestedOverlay: hasExternalDialog,
          exitConfirmOpen: exitConfirmRef.current,
          paused: pausedRef.current,
          isRunActive: stateRef.current.phase === 'playing' || stateRef.current.phase === 'relic_pick',
          demoMode: demoRef.current,
        });
        if (action === 'close_nested') return; // let popover close itself
        e.preventDefault();
        e.stopImmediatePropagation();
        if (action === 'cancel_exit_confirm') {
          setExitConfirmOpen(false);
        } else if (action === 'resume') {
          clock.clearPauseReason();
          setPaused(false);
        } else if (action === 'pause') {
          clock.markManualPause();
          resetLatentDriftBufferedQueue(bufferRef.current);
          keysRef.current.clear();
          setPaused(true);
        } else if (action === 'exit') {
          onExitRef.current();
        }
        return;
      }

      if (hasActiveDomDialog()) return;

      const st = stateRef.current;

      // Relic Picker quick-select (1 / 2 / 3)
      if (st.phase === 'relic_pick' && !e.repeat) {
        const idx = code === 'Digit1' ? 0 : code === 'Digit2' ? 1 : code === 'Digit3' ? 2 : -1;
        if (idx >= 0 && st.relicChoices[idx]) {
          e.preventDefault();
          e.stopImmediatePropagation();
          chooseRelic(st, st.relicChoices[idx]!.id);
          resetLatentDriftBufferedQueue(bufferRef.current);
          syncHudNow();
          audioRef.current?.playHarmonicChord('quad', st.temperature);
        }
        return;
      }

      if (st.phase !== 'playing' || pausedRef.current) return;

      // Prevent arrow/space page scroll and swallow outer App.tsx listeners
      const isGameKey =
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'KeyW' ||
        code === 'KeyS' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space' ||
        code === 'KeyJ' ||
        code === 'KeyZ' ||
        code === 'KeyK' ||
        code === 'KeyF' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight' ||
        code === 'KeyC' ||
        code === 'KeyQ' ||
        code === 'KeyE';

      if (!isGameKey) return;
      e.preventDefault();
      e.stopImmediatePropagation();

      keysRef.current.add(code);

      if (!e.repeat) {
        const q = bufferRef.current;
        if (code === 'KeyJ' || code === 'KeyZ') {
          q.strike = LATENT_DRIFT_BUFFER_SEC.strike;
        } else if (code === 'KeyK' || code === 'KeyF') {
          q.pulse = LATENT_DRIFT_BUFFER_SEC.pulse;
        } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyC') {
          q.dash = LATENT_DRIFT_BUFFER_SEC.dash;
        } else if (code === 'KeyQ') {
          pendingTempDeltaRef.current -= 0.14;
        } else if (code === 'KeyE') {
          pendingTempDeltaRef.current += 0.14;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
    };
  }, [clock, syncHudNow]);

  // Main requestAnimationFrame simulation & Canvas 2D render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewW = Math.max(1, container.clientWidth);
    let viewH = Math.max(1, container.clientHeight);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      viewW = Math.max(1, rect.width);
      viewH = Math.max(1, rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(viewW * dpr);
      const targetH = Math.round(viewH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();
    let animTime = 0;
    let hudEmitAccum = 0;
    let prevPhase: LatentDriftPhase = stateRef.current.phase;
    let prevMovement = stateRef.current.movement;
    let prevScore = stateRef.current.score;

    const triggerAudioEvents = (
      ev: ReturnType<typeof stepLatentDrift>,
      temperature: number,
    ) => {
      const a = audioRef.current;
      if (!a) return;
      if (ev.jumped) a.playJump(stateRef.current.player.jumpsLeft === 0);
      if (ev.struck) a.playWhoosh(1.05 + stateRef.current.player.comboStep * 0.08, 0.22);
      if (ev.dashed) a.playDash();
      if (ev.parried) a.playParry();
      if (ev.collapsed) a.playHarmonicNode(ev.collapsed === 'fragile' ? 5 : 1, temperature);
      if (ev.nodeAddedPitch !== null) a.playHarmonicNode(ev.nodeAddedPitch, temperature);
      if (ev.polygonClosed !== null) a.playHarmonicChord(ev.polygonClosed, temperature);
      if (ev.harmonicTriggered) {
        a.playHarmonicChord('star', Math.min(1.5, temperature + 0.35));
      }
      if (ev.tempShifted) a.playHarmonicNode(temperature > 0.85 ? 6 : temperature < 0.35 ? 0 : 3, temperature);
      if (ev.wardAbsorbed) a.playShieldDeflect();
      if (ev.playerHit) a.playImpact(true, false);
      if (ev.rejectTick) a.playDryFireClick();
      if (ev.movementCleared) a.playStageClear();
      if (ev.bossDefeated) {
        a.playSymphonicVictory();
        a.playHarmonicChord('star', 0.25);
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const st = stateRef.current;
      const isPaused = pausedRef.current;

      if (!isPaused) {
        animTime += rawDt;
      }

      // Poll connected gamepads every frame
      gamepadRef.current.pollAll();
      const pad = gamepadRef.current.getPadFrame(0);
      if (pad?.pausePressed && st.phase === 'playing') {
        if (isPaused) {
          clock.clearPauseReason();
          setPaused(false);
        } else {
          clock.markManualPause();
          resetLatentDriftBufferedQueue(bufferRef.current);
          keysRef.current.clear();
          setPaused(true);
        }
      }

      if (!isPaused && st.phase === 'playing') {
        const q = bufferRef.current;
        const keys = keysRef.current;

        // Buffer gamepad presses cleanly (if not in CPU mode)
        if (!cpuRef.current && pad) {
          if (pad.jumpPressed) q.jump = LATENT_DRIFT_BUFFER_SEC.jump;
          if (pad.xPressed) q.strike = LATENT_DRIFT_BUFFER_SEC.strike;
          if (pad.yPressed) q.pulse = LATENT_DRIFT_BUFFER_SEC.pulse;
          if (pad.bPressed || pad.rtPressed) q.dash = LATENT_DRIFT_BUFFER_SEC.dash;
        }

        const speedScale = clock.speedRef.current;
        runScaledSubsteps(rawDt, speedScale, 1 / 60, (subDt) => {
          const frozen = st.hitstopTimer > 0;
          const locked = st.player.attackTimer > 0 || st.player.dashTimer > 0;
          decayLatentDriftBufferedQueue(q, subDt, locked, frozen);

          let stepInput: LatentDriftInput;
          let moveX = 0;
          let moveY = 0;
          let brakeHeld = false;
          let v2TempDelta = 0;
          if (cpuRef.current) {
            stepInput = computeCpuInput(st, animTime);
            moveX = (stepInput.right ? 1 : 0) - (stepInput.left ? 1 : 0);
            moveY = Math.sin(animTime * 0.72) * 0.85;
            brakeHeld = false;
          } else {
            let tempDelta = pendingTempDeltaRef.current;
            pendingTempDeltaRef.current = 0;
            if (keys.has('KeyQ')) tempDelta -= subDt * 0.85;
            if (keys.has('KeyE')) tempDelta += subDt * 0.85;
            if (pad?.lbHeld) tempDelta -= subDt * 0.9;
            if (pad && pad.rbPressed) tempDelta += 0.14;
            v2TempDelta = tempDelta;

            const left = keys.has('KeyA') || keys.has('ArrowLeft') || Boolean(pad?.left);
            const right = keys.has('KeyD') || keys.has('ArrowRight') || Boolean(pad?.right);
            const up = keys.has('KeyW') || keys.has('ArrowUp') || Boolean(pad?.dpadUpPressed);
            const down = keys.has('KeyS') || keys.has('ArrowDown') || Boolean(pad?.down);
            moveX = (right ? 1 : 0) - (left ? 1 : 0);
            moveY = (down ? 1 : 0) - (up ? 1 : 0);
            brakeHeld = keys.has('Space');

            stepInput = {
              left,
              right,
              jumpPressed: false,
              strikePressed: q.strike > 0,
              pulsePressed: q.pulse > 0,
              dashPressed: q.dash > 0,
              tempDelta,
            };
          }

          const ev = stepLatentDrift(st, stepInput, subDt);

          // Step Phase C live zero-floor 360° Embedding glide, Perplexity, Branch Ride & Boss Feints
          const v2Out = stepLatentDriftV2Overlay(
            v2SessionRef.current,
            st,
            ev,
            {
              moveX,
              moveY,
              brakeHeld,
              dashPressed: stepInput.dashPressed,
              tempDelta: v2TempDelta,
            },
            subDt,
          );
          if (v2Out.branchRode) {
            audioRef.current?.playBranchOverride(true);
          }
          if (v2Out.perplexityCrit) {
            audioRef.current?.playPerplexityCrit(st.temperature);
          }
          if (v2Out.modeCollapseEntered) {
            audioRef.current?.playModeCollapseWarning();
          }
          if (v2Out.feintMismatch) {
            audioRef.current?.playBossFeintMismatch();
          }
          if (st.boss && st.boss.hp > 0 && st.boss.maxHp > 0) {
            const quarter = Math.ceil((st.boss.hp / st.boss.maxHp) * 4);
            if (quarter < lastBossQuarterAudioRef.current) {
              lastBossQuarterAudioRef.current = quarter;
              audioRef.current?.playCathedralReweight();
            }
          } else {
            lastBossQuarterAudioRef.current = 4;
          }

          // Consume buffered inputs only when simulation actually executed them (or clear on hit)
          if (!cpuRef.current) {
            if (ev.jumped) q.jump = 0;
            if (ev.struck) q.strike = 0;
            if (ev.parried || (stepInput.pulsePressed && st.player.pulseCd > 0.35)) q.pulse = 0;
            if (ev.dashed) q.dash = 0;
          }

          triggerAudioEvents(ev, st.temperature);

          // Record completed run to Axiom Archive once (skip in Demo Mode)
          if (st.phase === 'game_over' && !runRecordedRef.current && !demoRef.current) {
            runRecordedRef.current = true;
            const nextArchive = recordLatentDriftRun(archiveRef.current, st);
            saveLatentDriftArchive(nextArchive);
            archiveRef.current = nextArchive;
            setArchive(nextArchive);
          }
        });

        // Auto-pick relics and gracefully cycle demo runs after stepLatentDrift mutates phase
        const postPhase: LatentDriftPhase = stateRef.current.phase;
        if (demoRef.current && postPhase === 'relic_pick' && st.relicChoices[0]) {
          chooseRelic(st, st.relicChoices[0].id);
        } else if (demoRef.current && postPhase === 'game_over') {
          stateRef.current = createLatentDriftState({
            seedCode: generateRandomSeedCode(),
            autoDriftEnabled: true,
            catalogPool: echoPool,
            startPlaying: true,
          });
          v2SessionRef.current = createLatentDriftV2Session();
          lastBossQuarterAudioRef.current = 4;
        }
      }

      // Drive continuous Phase D manifold drone smoothly while active; silence when paused or non-playing
      if (st.phase === 'playing' && !isPaused) {
        const w = sampleEmbeddingWeightsAt(
          v2SessionRef.current.glide.x,
          v2SessionRef.current.glide.y,
        );
        audioRef.current?.updateCathedralDrone({
          wCrystal: w.wCrystal,
          wGravity: w.wGravity,
          wMirror: w.wMirror,
          wVoid: w.wVoid,
          originAperture: w.originAperture,
          modeCollapse: v2SessionRef.current.modeCollapseActive,
          movement: st.movement,
          paused: false,
        });
      } else {
        audioRef.current?.stopCathedralDrone();
      }

      // Render frame directly from mutable ref (zero React overhead)
      renderLatentDriftFrame(ctx, st, renderCacheRef.current, {
        width: viewW,
        height: viewH,
        animTime,
        dt: isPaused ? 0.001 : rawDt,
        reducedFlashing: reducedFlashingRef.current,
        hideBanner: st.phase !== 'playing' || isPaused,
        vesselId: vesselRef.current,
        perplexityEntropy: v2SessionRef.current.lastEntropy,
        modeCollapseActive: v2SessionRef.current.modeCollapseActive,
        critFlare: v2SessionRef.current.critFlare,
        predictionGhost: v2SessionRef.current.predictionGhost,
      });

      hudEmitAccum += rawDt;
      const stateChanged =
        st.phase !== prevPhase || st.movement !== prevMovement || st.score !== prevScore;
      if (stateChanged || hudEmitAccum >= 0.09) {
        hudEmitAccum = 0;
        prevPhase = st.phase;
        prevMovement = st.movement;
        prevScore = st.score;
        setHud(makeHudSnapshot(st, preRunBestRef.current, v2SessionRef.current));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      renderCacheRef.current.clear();
      audioRef.current?.stopCathedralDrone();
    };
  }, [clock]);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || pausedRef.current || cpuRef.current) return;
    if (e.button === 0) {
      bufferRef.current.strike = LATENT_DRIFT_BUFFER_SEC.strike;
    } else if (e.button === 2) {
      bufferRef.current.pulse = LATENT_DRIFT_BUFFER_SEC.pulse;
    }
  }, []);

  const handleCanvasWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || pausedRef.current || cpuRef.current) return;
    const step = e.deltaY < 0 ? 0.09 : -0.09;
    pendingTempDeltaRef.current += step;
  }, []);

  const phaseLabel =
    hud.phase === 'pre_run'
      ? 'Axiom Wall'
      : hud.phase === 'relic_pick'
        ? 'Context Compression'
        : hud.phase === 'game_over'
          ? hud.victory
            ? 'Chord Resolved'
            : 'Echo Dissolved'
          : hud.movement === 4
            ? `Finale · Phase ${hud.bossPhase}`
            : `${MOVEMENT_ROMAN[hud.movement] ?? 'Archive'} · ${hud.waveInMovement}/${hud.wavesPerMovement}`;

  const bandColor = getTemperatureBandColor(hud.tempBand);
  const activeVessel = getLatentVesselDef(vesselId);
  const shellAccentHex = hud.phase === 'playing' ? bandColor : activeVessel.accentHex;
  const shellSecondaryHex = deriveSecondaryAccent(shellAccentHex);
  const shellBaseHex = deriveAmbientBaseColor(shellAccentHex);
  const shellAtmosphereStyle = {
    '--sv-hero-accent': shellAccentHex,
    '--sv-hero-accent-2': shellSecondaryHex,
    '--sv-hero-base': shellBaseHex,
  } as React.CSSProperties;
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));

  return (
    <div
      style={shellAtmosphereStyle}
      className="sv-home-atmosphere fixed inset-0 z-50 flex flex-col bg-[#060914] text-slate-100 select-none overflow-hidden"
    >
      <ModeShellHeader
        modeTitle="LATENT DRIFT"
        phaseLabel={phaseLabel}
        demoMode={demoMode}
        paused={paused}
        canPause={hud.phase === 'playing'}
        onExit={() => {
          if (hud.phase === 'playing' || hud.phase === 'relic_pick') {
            if (demoMode) {
              onExitToMenu();
              return;
            }
            clock.markManualPause();
            setPaused(true);
            setExitConfirmOpen(true);
          } else {
            onExitToMenu();
          }
        }}
        onTogglePause={handleTogglePause}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onSpeedClick={clock.cycleSpeed}
        cpuAutoPlay={cpuEnabled}
        onToggleCpuAutoPlay={setCpuEnabled}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="latent_drift"
        accentHex={shellAccentHex}
        extraRightSlot={
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleCycleTrack();
              }}
              title={`Track ${musicTrackIdx + 1}/${LATENT_DRIFT_MUSIC_BANK.length}: ${LATENT_DRIFT_MUSIC_BANK[musicTrackIdx]?.title ?? 'Quiet Embeddings'} (click to skip)`}
              aria-label={`Cycle Latent Drift soundtrack (${LATENT_DRIFT_MUSIC_BANK[musicTrackIdx]?.title ?? 'Track'})`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/90 bg-slate-900/90 px-2.5 text-[11px] font-bold text-slate-200 hover:border-cyan-400/70 hover:text-cyan-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Music className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span className="max-w-[118px] truncate">
                {LATENT_DRIFT_MUSIC_BANK[musicTrackIdx]?.title.split(' (')[0] ?? 'Soundtrack'}
              </span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleAutoDrift();
              }}
              aria-pressed={autoDriftPref}
              title="Auto-Drift smoothly rides Temperature with your combo momentum"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                autoDriftPref
                  ? 'border-indigo-400/75 bg-indigo-500/20 text-indigo-100 hover:bg-indigo-500/30'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Waves className="h-3.5 w-3.5 shrink-0" />
              <span>{autoDriftPref ? 'Auto-Drift' : 'Manual T'}</span>
            </button>
          </div>
        }
      />

      {/* Live Observatory Viewport */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseDown={handleCanvasMouseDown}
          onContextMenu={(e) => e.preventDefault()}
          onWheel={handleCanvasWheel}
          className="block h-full w-full cursor-crosshair"
        />

        {/* Active-Run Minimal Floating HUD */}
        {hud.phase === 'playing' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 sm:p-4">
            {/* Top-Left: HP + Ward + Active Relics */}
            <div className="flex flex-col gap-1.5 min-w-[165px]">
              <div
                style={{ borderColor: `${bandColor}42` }}
                className="sv-surface-glass rounded-xl border bg-[#070b16]/72 px-3 py-2 backdrop-blur-md transition-[border-color,box-shadow] duration-300"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-300 tracking-wide">RESONANCE</span>
                  <span className="font-mono-num tabular-nums text-white">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    className="h-full transition-[width,background-color] duration-200"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: hud.hp <= 30 ? '#fb7185' : bandColor,
                    }}
                  />
                </div>
                {hud.wardReady && (
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] font-mono-num font-bold text-slate-100">
                    <Sparkles className="h-3 w-3 text-cyan-200" />
                    <span>QUIET FLASK WARD READY</span>
                  </div>
                )}
                {/* Compact Embedding Quadrant Compass Dot */}
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-800/70 pt-1.5">
                  <div className="relative h-7 w-7 rounded-full border border-slate-700/80 bg-slate-950/75 shrink-0">
                    <span className="absolute inset-x-0 top-1/2 h-px bg-slate-800" />
                    <span className="absolute inset-y-0 left-1/2 w-px bg-slate-800" />
                    <span
                      className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left,top,background-color] duration-100"
                      style={{
                        left: `${50 + hud.v2.playerNx * 38}%`,
                        top: `${50 + hud.v2.playerNy * 38}%`,
                        backgroundColor: hud.v2.axisHex,
                      }}
                    />
                  </div>
                  <div className="flex-1 text-right font-mono-num text-[10px] leading-tight">
                    <div className="font-bold" style={{ color: hud.v2.axisHex }}>
                      {hud.v2.axisLabel}
                    </div>
                    <div className="text-slate-400">
                      {hud.v2.brakeActive ? 'BRAKE' : hud.v2.inOriginAperture ? '+60% SYN' : 'MANIFOLD'}
                    </div>
                  </div>
                </div>
              </div>

              {hud.relics.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {hud.relics.map((id) => {
                    const def = SYNTHESIS_RELICS.find((r) => r.id === id);
                    if (!def) return null;
                    return (
                      <span
                        key={id}
                        className="rounded-md border border-slate-700/70 bg-[#070b16]/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 transition-colors duration-200"
                        style={{ borderColor: `${def.accentHex}66` }}
                      >
                        {def.title}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top-Center: Interactive Temperature Dial */}
            <div
              style={{
                borderColor: `${bandColor}55`,
                boxShadow: `0 10px 28px -16px ${bandColor}66`,
              }}
              className="pointer-events-auto hidden md:flex flex-col items-center sv-surface-glass rounded-xl border bg-[#070b16]/74 px-3.5 py-2 backdrop-blur-md min-w-[260px] transition-[border-color,box-shadow] duration-300"
            >
              <div className="flex w-full items-center justify-between gap-3 text-[11px] font-mono-num">
                <span className="inline-flex items-center gap-1 font-bold transition-colors duration-300" style={{ color: bandColor }}>
                  <Thermometer className="h-3.5 w-3.5" />
                  {hud.tempLabel}
                </span>
                <span className="tabular-nums text-slate-200">
                  T {hud.temperature.toFixed(2)}
                </span>
                <span className="font-bold text-amber-300 tabular-nums">
                  {hud.scoreMult.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.01}
                value={hud.temperature}
                aria-label="Temperature Dial"
                onChange={(e) => handleSetTemperature(Number(e.target.value))}
                className="mt-1.5 w-full cursor-pointer"
              />
              <div className="mt-0.5 flex w-full justify-between text-[9px] font-mono-num text-slate-400">
                <span>Q · CRYSTAL</span>
                <span>FLOW</span>
                <span>FRACTURE · E</span>
              </div>
              {/* Compact Perplexity Surprise Strip */}
              <div className="mt-1.5 flex w-full items-center gap-2 border-t border-slate-800/70 pt-1.5 text-[9px] font-mono-num">
                <span className={hud.v2.modeCollapse ? 'text-slate-400 font-bold' : hud.v2.critActive ? 'text-amber-300 font-bold' : 'text-indigo-200'}>
                  {hud.v2.modeCollapse ? 'COLLAPSE' : 'PERPLEXITY'}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    className="h-full transition-[width,background-color] duration-150"
                    style={{
                      width: `${Math.round(hud.v2.entropy * 100)}%`,
                      backgroundColor: hud.v2.modeCollapse
                        ? '#64748b'
                        : hud.v2.entropy > 0.72
                          ? '#fde047'
                          : '#818cf8',
                    }}
                  />
                </div>
                <span className="tabular-nums text-slate-300">
                  {Math.round(hud.v2.entropy * 100)}%
                </span>
              </div>
            </div>

            {/* Top-Right: Score, Combo & Thread Nodes */}
            <div
              style={{ borderColor: `${bandColor}42` }}
              className="sv-surface-glass rounded-xl border bg-[#070b16]/72 px-3 py-2 text-right backdrop-blur-md min-w-[165px] transition-[border-color,box-shadow] duration-300"
            >
              <div className="font-mono-num tabular-nums text-lg font-bold text-white leading-tight">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-0.5 flex items-center justify-end gap-2 text-[11px] font-mono-num">
                <span className="text-slate-400">COMBO</span>
                <span
                  className="font-bold tabular-nums"
                  style={{ color: hud.combo >= 6 ? '#f472b6' : bandColor }}
                >
                  {hud.combo}×
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-end gap-1.5">
                <span className="text-[10px] font-mono-num text-slate-400">
                  {hud.nodeCount >= 3 ? 'CLOSE' : 'THREAD'}
                </span>
                <div className="flex gap-1">
                  {Array.from({ length: MAX_THREAD_NODES }).map((_, idx) => {
                    const active = idx < hud.nodeCount;
                    return (
                      <span
                        key={idx}
                        className="h-2.5 w-2.5 rounded-sm border transition-colors"
                        style={{
                          backgroundColor: active
                            ? hud.nodeCount >= 4
                              ? '#f472b6'
                              : hud.nodeCount === 3
                                ? '#fbbf24'
                                : bandColor
                            : 'rgba(15, 23, 42, 0.7)',
                          borderColor: active ? '#e2e8f0' : 'rgba(100, 116, 139, 0.5)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
              {(hud.v2.branchRides > 0 || hud.v2.feintMismatches > 0) && (
                <div className="flex flex-wrap justify-end gap-1">
                  {hud.v2.branchRides > 0 && (
                    <span className="rounded-md border border-fuchsia-400/50 bg-[#070b16]/80 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-fuchsia-200 tabular-nums">
                      BRANCH {hud.v2.branchRides}
                    </span>
                  )}
                  {hud.v2.feintMismatches > 0 && (
                    <span className="rounded-md border border-indigo-300/50 bg-[#070b16]/80 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-indigo-200 tabular-nums">
                      MISMATCH {hud.v2.feintMismatches}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quiet Bottom Key Hint Strip */}
        {hud.phase === 'playing' && !paused && (
          <div className="pointer-events-none absolute bottom-2 left-3 hidden sm:flex items-center gap-2 text-[10px] font-mono-num text-slate-400/75">
            <span>WASD/Arrows 360° Glide</span>
            <span>·</span>
            <span>Space Brake</span>
            <span>·</span>
            <span>J/Click Strike</span>
            <span>·</span>
            <span>K/RClick Parry</span>
            <span>·</span>
            <span>Shift Dash</span>
            <span>·</span>
            <span>Q/E Temp</span>
          </div>
        )}

        {/* Pre-Run Axiom Wall Overlay */}
        {hud.phase === 'pre_run' && (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#050812]/54 p-4 backdrop-blur-[3px]"
          >
            <div
              style={{
                borderColor: `${shellAccentHex}52`,
                boxShadow: `0 26px 64px -20px rgba(0,0,0,0.9), 0 0 44px -22px ${shellAccentHex}66`,
              }}
              className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-2xl rounded-2xl border p-5 sm:p-6 transition-[border-color,box-shadow] duration-500"
            >
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div>
                  <p className="text-[11px] font-mono-num font-bold tracking-[0.22em] text-indigo-300/90">
                    THE RESONANCE ARCHIVE
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-white leading-tight">
                    LATENT DRIFT
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-slate-300">
                    Collapse dual-state echoes, close harmonic polygons, and duet with your Mirror Ghost.
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-[10px] font-mono-num uppercase tracking-wider text-slate-400">
                    Active Axiom
                  </div>
                  <div className="font-mono-num text-sm font-bold text-cyan-200 whitespace-nowrap">
                    {hud.axiomLabel}
                  </div>
                </div>
              </div>

              {/* Custom AI Vessel Sprite Selector */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-mono-num uppercase tracking-[0.18em] text-slate-400">
                  <span>Select Your Vessel</span>
                  <span style={{ color: activeVessel.accentHex }} className="font-bold">
                    {activeVessel.name} · {activeVessel.archetype}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {LATENT_VESSELS.map((v) => {
                    const selected = v.id === vesselId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSelectVessel(v.id)}
                        className="sv-btn-bevel group flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2 rounded-xl border p-2 text-left cursor-pointer transition-[transform,border-color,box-shadow,background-color] duration-200 hover:-translate-y-0.5"
                        style={{
                          borderColor: selected ? v.accentHex : 'rgba(51, 65, 85, 0.78)',
                          backgroundColor: selected ? 'rgba(11, 16, 32, 0.92)' : 'rgba(7, 10, 20, 0.72)',
                          backgroundImage: selected
                            ? `linear-gradient(155deg, ${v.accentHex}24 0%, rgba(7, 10, 20, 0.94) 68%)`
                            : undefined,
                          boxShadow: selected ? `0 0 22px -10px ${v.accentHex}aa` : undefined,
                        }}
                      >
                        <div className="relative h-16 w-16 sm:h-28 sm:w-full shrink-0 overflow-hidden rounded-lg border border-slate-800/90 bg-[#070a14]">
                          <img
                            src={v.portraitUrl}
                            alt={v.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                          {selected && (
                            <span
                              className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-[#050812]"
                              style={{ backgroundColor: v.accentHex }}
                              aria-hidden="true"
                            >
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 sm:px-0.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-display text-sm font-bold text-white truncate">
                              {v.name}
                            </span>
                          </div>
                          <div
                            className="text-[10px] font-mono-num font-semibold uppercase tracking-wider truncate"
                            style={{ color: v.accentHex }}
                          >
                            {v.archetype}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-400">
                            {v.essence}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seed Entry + Controls Row */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2.5 items-center">
                <label className="flex items-center gap-2 rounded-xl border border-slate-700/90 bg-slate-950/85 px-3 h-11">
                  <span className="text-[10px] font-mono-num font-semibold text-slate-400 whitespace-nowrap">
                    SEED
                  </span>
                  <input
                    type="text"
                    value={seedInput}
                    maxLength={18}
                    onChange={(e) => handleSeedInputChange(e.target.value)}
                    placeholder="LD-XXXXXX"
                    className="w-full bg-transparent font-mono-num text-sm font-bold tracking-wider text-white outline-none placeholder:text-slate-600"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleRandomizeSeed}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700/90 bg-slate-900/90 px-3.5 text-xs font-semibold text-slate-200 cursor-pointer transition-colors hover:border-indigo-400/70 hover:text-white"
                >
                  <Dices className="h-4 w-4" />
                  <span>Roll Seed</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleAutoDrift}
                  aria-pressed={autoDriftPref}
                  className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer transition-colors ${
                    autoDriftPref
                      ? 'border-indigo-400/75 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-700/90 bg-slate-900/90 text-slate-300'
                  }`}
                >
                  <Waves className="h-4 w-4" />
                  <span>{autoDriftPref ? 'Auto-Drift On' : 'Manual Temp'}</span>
                </button>
              </div>

              {/* Primary Launch CTA */}
              <button
                type="button"
                data-gamepad-initial="true"
                onClick={() => startNewRun(seedInput, autoDriftPref)}
                className="sv-btn-bevel mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-indigo-300/80 bg-indigo-500/28 px-5 text-sm font-bold tracking-wide text-white cursor-pointer transition-colors hover:bg-indigo-500/40"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Enter the Archive</span>
              </button>

              {/* Archive Summary + Saved Axiom Wall */}
              <div className="mt-5 pt-4 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-slate-400">
                  <span className="font-bold tracking-wider text-slate-300">AXIOM WALL</span>
                  <span>
                    Best {archive.bestScore.toLocaleString()} · Clears {archive.totalClears} · Loops{' '}
                    {archive.totalPolygons} · Harmonics {archive.totalHarmonics}
                  </span>
                </div>

                {archive.axioms.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-800 bg-slate-950/50 px-4 py-4 text-center text-xs text-slate-400">
                    Complete a run to stamp your first 3-Word Axiom here for deterministic replay.
                  </p>
                ) : (
                  <div className="mt-2.5 grid max-h-44 grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-1">
                    {archive.axioms.map((rec) => {
                      const selected = rec.seedCode === normalizeSeedInput(seedInput);
                      return (
                        <button
                          key={rec.seedCode}
                          type="button"
                          onClick={() => handleLoadSavedAxiom(rec)}
                          className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors ${
                            selected
                              ? 'border-cyan-400/75 bg-cyan-500/12'
                              : 'border-slate-800/90 bg-slate-950/65 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-mono-num text-xs font-bold text-white truncate">
                              {formatAxiomLabel(rec.axiomWords)}
                            </span>
                            {rec.victory && (
                              <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                            )}
                          </div>
                          <div className="mt-0.5 flex w-full items-center justify-between text-[10px] font-mono-num text-slate-400">
                            <span>{rec.seedCode}</span>
                            <span className="tabular-nums text-slate-300">
                              {rec.score.toLocaleString()} · M{rec.movementReached}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Between-Movement Context Compression Relic Picker */}
        {hud.phase === 'relic_pick' && (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#050812]/66 p-4 backdrop-blur-sm"
          >
            <div
              style={{
                borderColor: `${shellAccentHex}5c`,
                boxShadow: `0 26px 64px -20px rgba(0,0,0,0.9), 0 0 44px -22px ${shellAccentHex}66`,
              }}
              className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-3xl overflow-hidden rounded-2xl border transition-[border-color,box-shadow] duration-500"
            >
              {/* Adaptive Switch-glass header hairline */}
              <div
                className="h-0.5 w-full"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent 0%, ${shellAccentHex} 50%, transparent 100%)`,
                }}
                aria-hidden="true"
              />
              <div className="p-5 sm:p-6">
                <div className="text-center">
                  <p
                    className="text-[11px] font-mono-num font-bold tracking-[0.22em]"
                    style={{ color: shellAccentHex }}
                  >
                    CONTEXT COMPRESSION
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white">
                    Choose a Synthesis Relic
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Movement {hud.movement} complete · Bind one upgrade to carry into the next Movement.
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {hud.relicChoices.map((relic, idx) => (
                    <button
                      key={relic.id}
                      type="button"
                      data-gamepad-initial={idx === 0 ? 'true' : undefined}
                      onClick={() => handlePickRelic(relic.id)}
                      className="sv-surface-card sv-btn-bevel group flex flex-col items-start rounded-xl border p-4 text-left cursor-pointer transition-[transform,border-color,box-shadow,background-color] duration-200 hover:-translate-y-1"
                      style={{
                        borderColor: `${relic.accentHex}75`,
                        backgroundColor: 'rgba(9, 13, 24, 0.84)',
                        backgroundImage: `linear-gradient(155deg, ${relic.accentHex}1c 0%, rgba(9, 13, 24, 0.9) 62%)`,
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 text-[10px] font-mono-num font-bold uppercase tracking-wider"
                          style={{ color: relic.accentHex }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: relic.accentHex }}
                            aria-hidden="true"
                          />
                          {relic.originPair}
                        </span>
                        <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                          {idx + 1}
                        </span>
                      </div>
                      <div className="mt-2.5 font-display text-xl font-bold text-white leading-tight">
                        {relic.title}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {relic.description}
                      </p>
                      <div
                        className="mt-auto pt-3.5 w-full border-t border-slate-800/80 flex items-center justify-between text-[11px] font-semibold"
                        style={{ color: relic.accentHex }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Zap className="h-3.5 w-3.5" />
                          <span>Bind Relic</span>
                        </span>
                        <span className="font-mono-num text-[10px] text-slate-400">
                          [{idx + 1}] / A
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Switch-glass controller & keyboard legend */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-slate-800/75 pt-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      ←/→
                    </span>
                    <span>Browse</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      A
                    </span>
                    <span>Bind</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      1–3
                    </span>
                    <span>Quick Pick</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      Start
                    </span>
                    <span>Pause</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Run Summary Overlay */}
        {hud.phase === 'game_over' && (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#050812]/70 p-4 backdrop-blur-sm"
          >
            <div
              style={{
                borderColor: hud.victory ? 'rgba(251, 191, 36, 0.5)' : 'rgba(251, 113, 133, 0.45)',
                boxShadow: hud.victory
                  ? '0 26px 64px -20px rgba(0,0,0,0.9), 0 0 44px -22px rgba(251, 191, 36, 0.45)'
                  : '0 26px 64px -20px rgba(0,0,0,0.9), 0 0 44px -22px rgba(251, 113, 133, 0.4)',
              }}
              className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-xl rounded-2xl border p-5 sm:p-6 transition-[border-color,box-shadow] duration-500"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 pb-4">
                <div>
                  <p
                    className={`text-[11px] font-mono-num font-bold tracking-[0.22em] ${
                      hud.victory ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    {hud.victory ? 'ARCHIVE RESOLVED' : 'SIGNAL DISSOLVED'}
                  </p>
                  <h2 className="font-display text-3xl font-extrabold text-white">
                    {hud.victory ? 'Chord Resolved' : 'Unfinished Sentence'}
                  </h2>
                  {hud.isNewBest && (
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                      <Trophy className="h-3.5 w-3.5" />
                      New Best Score
                    </span>
                  )}
                </div>

                {/* Inline Axiom Seed + Run Habit Axiom + Copy */}
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="font-mono-num text-xs font-bold text-cyan-200">
                    {hud.axiomLabel}
                  </span>
                  <span className="font-mono-num text-[10px] font-semibold tracking-wider text-indigo-300/90">
                    HABIT · {hud.v2.runHabitAxiomLabel}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySeed}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 font-mono-num text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors hover:border-cyan-400/70 hover:text-white"
                  >
                    {copiedSeed ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span className="text-emerald-200">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy {hud.seedCode}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <div className="text-[10px] font-mono-num text-slate-400">SCORE</div>
                  <div className="font-mono-num text-lg font-bold text-white tabular-nums">
                    {hud.score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <div className="text-[10px] font-mono-num text-slate-400">MAX COMBO</div>
                  <div className="font-mono-num text-lg font-bold text-cyan-200 tabular-nums">
                    {hud.maxCombo}×
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <div className="text-[10px] font-mono-num text-slate-400">POLYGONS</div>
                  <div className="font-mono-num text-lg font-bold text-amber-300 tabular-nums">
                    {hud.polygonsClosed}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <div className="text-[10px] font-mono-num text-slate-400">HARMONICS</div>
                  <div className="font-mono-num text-lg font-bold text-violet-300 tabular-nums">
                    {hud.harmonicsTriggered}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <div className="text-[10px] font-mono-num text-slate-400">COLLAPSES</div>
                  <div className="font-mono-num text-sm font-bold text-slate-100 tabular-nums pt-1">
                    {hud.collapsesFragile}F / {hud.collapsesDissonant}D
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <div className="text-[10px] font-mono-num text-slate-400">TIME · AVOIDED</div>
                  <div className="font-mono-num text-xs font-bold text-slate-200 tabular-nums pt-1">
                    {formatTimeMMSS(hud.elapsedSec)} · {hud.avoidedBand.toUpperCase()}
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  data-gamepad-initial="true"
                  onClick={() => startNewRun(hud.seedCode, autoDriftPref)}
                  className="sv-btn-bevel inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-indigo-400/80 bg-indigo-500/28 px-3 text-xs font-bold text-white cursor-pointer hover:bg-indigo-500/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay Seed</span>
                </button>
                <button
                  type="button"
                  onClick={handleReturnToAxiomWall}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-100 cursor-pointer hover:border-slate-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Axiom Wall</span>
                </button>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 cursor-pointer hover:border-rose-400/60 hover:text-rose-100"
                >
                  Return to Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Shared Pause Overlay */}
      <ModePauseOverlay
        open={paused}
        modeTitle="LATENT DRIFT"
        accentHex={shellAccentHex}
        phaseLabel={phaseLabel}
        isRunActive={isRunActive}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => {
          clock.clearPauseReason();
          setPaused(false);
        }}
        onRestart={() => startNewRun(stateRef.current.seedCode, autoDriftPref)}
        restartLabel="Restart Seed"
        onExit={onExitToMenu}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onChangeSpeed={clock.setSpeed}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        reducedFlashing={reducedFlashing}
        onToggleReducedFlashing={onToggleReducedFlashing}
      />
    </div>
  );
}
