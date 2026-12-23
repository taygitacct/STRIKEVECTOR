import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, RefreshCw, Shield, Swords, Trophy, Users } from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import { VECTORMON_MOVES } from '../game/vectormonData';
import { loadVectormonSave } from '../game/vectormonEngine';
import { encodeTeamExportCode } from '../game/vectormonEndgame';
import { ELEMENT_COLORS, getTypeEffectiveness } from '../game/vectormonLogic';
import { drawBattlePortraitCard, drawVectormonSpriteV2 } from '../game/vectormonSprites';
import type { VectormonInstance } from '../game/vectormonTypes';
import {
  buildPvpPresets,
  choosePvpAiAction,
  clonePartyForPvp,
  createPvpBattleState,
  getSpeciesById,
  instantiateExportedParty,
  instantiatePresetParty,
  loadPvpRecords,
  recordPvpMatch,
  resolvePvpTurn,
  type PvpBattleState,
  type PvpTurnAction,
} from '../game/vectormonPvpLogic';

import { useCpuAutoPlay } from './CpuAutoPlayToggle';
import type { AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';

interface VectormonPvpShellProps {
  audio: AudioEngine | null;
  muted?: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  onToggleMute?: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onNextTrack?: () => void;
  onExit: () => void;
  demoMode?: boolean;
}

type BattleUiStep = 'setup' | 'p1_pick' | 'handoff' | 'p2_pick' | 'resolving' | 'finished';

export function VectormonPvpShell({
  audio,
  muted = false,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  onToggleMute,
  onChangeVolumes,
  onToggleReducedFlashing,
  onNextTrack,
  onExit,
  demoMode = false,
}: VectormonPvpShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const exitConfirmRef = useRef(exitConfirmOpen);
  exitConfirmRef.current = exitConfirmOpen;
  const presets = useMemo(() => buildPvpPresets(), []);
  const savedGame = useMemo(() => loadVectormonSave(), []);
  const savedParty = savedGame?.party ?? [];

  const [hotSeat2P, setHotSeat2P] = useState(false);
  const [equalizeLv50, setEqualizeLv50] = useState(true);
  const [p1Source, setP1Source] = useState<string>(savedParty.length > 0 ? 'saved' : presets[0]!.id);
  const [p2Source, setP2Source] = useState<string>(presets[1]!.id);
  const [p1Code, setP1Code] = useState('');
  const [p2Code, setP2Code] = useState('');
  const [p1Name, setP1Name] = useState('PLAYER 1');
  const [p2Name, setP2Name] = useState('RIVAL AI');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [battle, setBattle] = useState<PvpBattleState | null>(null);
  const [step, setStep] = useState<BattleUiStep>('setup');
  const [pendingP1, setPendingP1] = useState<PvpTurnAction | null>(null);
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);
  const [records, setRecords] = useState(() => loadPvpRecords());
  const [copiedCode, setCopiedCode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shakeRef = useRef(0);
  const audioRef = useRef(audio);
  audioRef.current = audio;
  const stepRef = useRef(step);
  stepRef.current = step;
  const isPvpActive = step !== 'setup' && step !== 'finished';
  const clock = useGameClockControl({
    modeId: 'vectormon_pvp',
    paused,
    isRunActive: isPvpActive,
    demoMode,
    onAutoPause: () => setPaused(true),
  });
  const isRunActive = step !== 'setup' && step !== 'finished';

  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused: isRunActive && paused,
        isGameOver: step === 'finished',
        isRunActive,
      }),
    );
  }, [isRunActive, paused, step]);

  useEffect(() => {
    return () => applyBodyGameState('title');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const active = stepRef.current !== 'setup' && stepRef.current !== 'finished';
        const action = resolveModeEscapeAction({
          hasNestedOverlay: false,
          exitConfirmOpen: exitConfirmRef.current,
          paused: pausedRef.current,
          isRunActive: active,
          demoMode,
        });
        if (action === 'cancel_exit_confirm') setExitConfirmOpen(false);
        else if (action === 'resume') setPaused(false);
        else if (action === 'pause') setPaused(true);
        else onExit();
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [demoMode, onExit]);

  const resolveParty = (
    sourceId: string,
    code: string,
    prefix: string,
  ): { ok: true; party: VectormonInstance[] } | { ok: false; error: string } => {
    if (sourceId === 'saved') {
      if (savedParty.length === 0) {
        return { ok: false, error: 'No saved Vectormon party found yet. Play Vectormon or pick a preset.' };
      }
      return { ok: true, party: clonePartyForPvp(savedParty, equalizeLv50) };
    }
    if (sourceId === 'code') {
      return instantiateExportedParty(code, equalizeLv50, prefix);
    }
    const preset = presets.find((p) => p.id === sourceId) ?? presets[0]!;
    return { ok: true, party: instantiatePresetParty(preset, prefix) };
  };

  const startBattle = () => {
    setErrorMsg(null);
    const p1Res = resolveParty(p1Source, p1Code, 'p1');
    if (!p1Res.ok) {
      setErrorMsg(`P1: ${p1Res.error}`);
      return;
    }
    const p2Res = resolveParty(p2Source, p2Code, 'p2');
    if (!p2Res.ok) {
      setErrorMsg(`P2: ${p2Res.error}`);
      return;
    }
    const next = createPvpBattleState(
      p1Name || 'PLAYER 1',
      p1Res.party,
      p2Name || (hotSeat2P ? 'PLAYER 2' : 'RIVAL AI'),
      p2Res.party,
    );
    setBattle(next);
    setPaused(false);
    setExitConfirmOpen(false);
    setPendingP1(null);
    setShowSwitchMenu(false);
    setStep('p1_pick');
    audioRef.current?.playSlotTick();
  };

  const executeTurn = (p1Act: PvpTurnAction, p2Act: PvpTurnAction) => {
    if (!battle) return;
    setStep('resolving');
    const result = resolvePvpTurn(battle, p1Act, p2Act);
    if (!reducedFlashing && result.events.some((ev) => (ev.damageDealt ?? 0) > 0)) {
      shakeRef.current = 0.35;
      audioRef.current?.playImpact(
        result.events.some((ev) => Boolean(ev.critical)),
        false,
      );
    }
    setBattle(result.state);
    setPendingP1(null);
    setShowSwitchMenu(false);
    if (result.state.winner) {
      const updated = recordPvpMatch(result.state.winner, result.state.p2Name);
      setRecords(updated);
      audioRef.current?.playStageClear();
      setStep('finished');
    } else {
      window.setTimeout(() => setStep('p1_pick'), 280);
    }
  };

  const handleActionSelect = (action: PvpTurnAction) => {
    if (!battle || pausedRef.current) return;
    audioRef.current?.playSlotTick();
    if (step === 'p1_pick') {
      if (hotSeat2P) {
        setPendingP1(action);
        setShowSwitchMenu(false);
        setStep('handoff');
      } else {
        const aiAct = choosePvpAiAction(
          battle.p2Party,
          battle.p2ActiveIdx,
          battle.p1Party[battle.p1ActiveIdx]!,
        );
        executeTurn(action, aiAct);
      }
    } else if (step === 'p2_pick' && pendingP1) {
      executeTurn(pendingP1, action);
    }
  };

  // Auto-start random preset exhibition in Demo Mode
  const demoStartedRef = useRef(false);
  useEffect(() => {
    if (!demoMode || demoStartedRef.current || presets.length < 2) return;
    demoStartedRef.current = true;
    const i1 = Math.floor(Math.random() * presets.length);
    const i2 = (i1 + 1 + Math.floor(Math.random() * (presets.length - 1))) % presets.length;
    const pr1 = presets[i1]!;
    const pr2 = presets[i2]!;
    setP1Source(pr1.id);
    setP2Source(pr2.id);
    const next = createPvpBattleState(
      `AI · ${pr1.trainer}`,
      instantiatePresetParty(pr1, 'p1'),
      `AI · ${pr2.trainer}`,
      instantiatePresetParty(pr2, 'p2'),
    );
    setBattle(next);
    setPendingP1(null);
    setShowSwitchMenu(false);
    setStep('p1_pick');
  }, [demoMode, presets]);

  // CPU Auto-Play: drive both sides smoothly through turns and rematches.
  useEffect(() => {
    if (!cpuEnabled || !battle || paused) return;
    if (step === 'p1_pick') {
      const id = window.setTimeout(() => {
        const p1Act = choosePvpAiAction(
          battle.p1Party,
          battle.p1ActiveIdx,
          battle.p2Party[battle.p2ActiveIdx]!,
        );
        const p2Act = choosePvpAiAction(
          battle.p2Party,
          battle.p2ActiveIdx,
          battle.p1Party[battle.p1ActiveIdx]!,
        );
        executeTurn(p1Act, p2Act);
      }, Math.max(250, Math.round(950 / clock.speed)));
      return () => window.clearTimeout(id);
    }
    if (step === 'finished') {
      const id = window.setTimeout(() => {
        if (demoMode && presets.length >= 2) {
          const i1 = Math.floor(Math.random() * presets.length);
          const i2 = (i1 + 1 + Math.floor(Math.random() * (presets.length - 1))) % presets.length;
          const pr1 = presets[i1]!;
          const pr2 = presets[i2]!;
          const next = createPvpBattleState(
            `AI · ${pr1.trainer}`,
            instantiatePresetParty(pr1, 'p1'),
            `AI · ${pr2.trainer}`,
            instantiatePresetParty(pr2, 'p2'),
          );
          setBattle(next);
          setPendingP1(null);
          setShowSwitchMenu(false);
          setStep('p1_pick');
        } else {
          startBattle();
        }
      }, Math.max(800, Math.round(2100 / clock.speed)));
      return () => window.clearTimeout(id);
    }
  }, [cpuEnabled, battle, paused, step, demoMode, presets, clock.speed]);

  // Crisp pixel-art canvas renderer for active battle matchup
  useEffect(() => {
    if (!battle || step === 'setup') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const draw = (ts: number) => {
      const t = ts / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - 0.016);
      }
      const sx = !reducedFlashing && shakeRef.current > 0 ? Math.sin(t * 95) * 6 * shakeRef.current : 0;
      const sy = !reducedFlashing && shakeRef.current > 0 ? Math.cos(t * 80) * 4 * shakeRef.current : 0;

      ctx.save();
      ctx.translate(sx, sy);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.65, '#1e293b');
      grad.addColorStop(1, '#0b1220');
      ctx.fillStyle = grad;
      ctx.fillRect(-10, -10, w + 20, h + 20);

      // Battle platforms
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.ellipse(150, 212, 86, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
      ctx.beginPath();
      ctx.ellipse(490, 146, 82, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      const p1Mon = battle.p1Party[battle.p1ActiveIdx]!;
      const p2Mon = battle.p2Party[battle.p2ActiveIdx]!;
      const p1Sp = getSpeciesById(p1Mon.speciesId);
      const p2Sp = getSpeciesById(p2Mon.speciesId);

      // Sprites
      if (p1Mon.hp > 0) {
        drawVectormonSpriteV2(ctx, p1Sp, 150, 178, 3.0, true, Boolean(p1Mon.shiny), t);
      }
      if (p2Mon.hp > 0) {
        drawVectormonSpriteV2(ctx, p2Sp, 490, 116, 2.8, false, Boolean(p2Mon.shiny), t);
      }

      // Corner collector portraits
      drawBattlePortraitCard(ctx, p1Sp, 14, 14, 48, Boolean(p1Mon.shiny), t, ELEMENT_COLORS[p1Sp.type]);
      drawBattlePortraitCard(ctx, p2Sp, w - 62, 14, 48, Boolean(p2Mon.shiny), t, ELEMENT_COLORS[p2Sp.type]);

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [battle, step]);

  const activeSide: 'p1' | 'p2' = step === 'p2_pick' ? 'p2' : 'p1';
  const activeMon = battle
    ? activeSide === 'p1'
      ? battle.p1Party[battle.p1ActiveIdx]!
      : battle.p2Party[battle.p2ActiveIdx]!
    : null;
  const foeMon = battle
    ? activeSide === 'p1'
      ? battle.p2Party[battle.p2ActiveIdx]!
      : battle.p1Party[battle.p1ActiveIdx]!
    : null;
  const activeParty = battle ? (activeSide === 'p1' ? battle.p1Party : battle.p2Party) : [];

  const copySavedCode = () => {
    if (savedParty.length === 0) return;
    const code = encodeTeamExportCode(savedParty);
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div
      data-sv-menu-overlay="true"
      className="fixed inset-0 z-50 bg-[#070b14] text-slate-100 flex flex-col overflow-hidden"
    >
      <ModeShellHeader
        modeTitle="Vectormon PvP"
        phaseLabel={step === 'setup' ? 'Link Bridge' : `Turn ${battle?.turn ?? 1}`}
        demoMode={demoMode}
        paused={paused}
        canPause={isRunActive}
        onExit={() => {
          if (isRunActive && !demoMode) {
            setPaused(true);
            setExitConfirmOpen(true);
            return;
          }
          onExit();
        }}
        onTogglePause={() => {
          setExitConfirmOpen(false);
          setPaused((v) => !v);
        }}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onSpeedClick={clock.cycleSpeed}
        cpuAutoPlay={cpuEnabled}
        onToggleCpuAutoPlay={setCpuEnabled}
        cpuDisabled={demoMode}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute ?? (() => {})}
        onChangeVolumes={onChangeVolumes}
        helpModeId="vectormon_pvp"
        accentHex="#ef4444"
        extraRightSlot={
          <div className="hidden md:flex items-center gap-1.5 font-mono-num text-[11px] text-slate-300 px-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>
              P1 {records.p1Wins} – {records.p2Wins} P2/AI
            </span>
          </div>
        }
      />

      <main className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center">
        {step === 'setup' && (
          <div className="w-full max-w-4xl rounded-2xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">Import Teams &amp; Link Battle</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Battle with your saved Vectormon party, paste any <code className="text-sky-300">SVTM1:</code> share code, or pick a rival squad.
                </p>
              </div>
              {savedParty.length > 0 && (
                <button
                  type="button"
                  onClick={copySavedCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedCode ? 'Copied SVTM1!' : 'Copy My SVTM1 Code'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* P1 Picker */}
              <div className="p-4 rounded-xl border border-sky-900/70 bg-slate-950/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-400 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> PLAYER 1
                  </span>
                  <input
                    value={p1Name}
                    onChange={(e) => setP1Name(e.target.value.slice(0, 14))}
                    className="w-32 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <select
                  value={p1Source}
                  onChange={(e) => setP1Source(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="saved">
                    My Saved Vectormon Party ({savedParty.length} mons)
                  </option>
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      Preset: {p.label} ({p.trainer})
                    </option>
                  ))}
                  <option value="code">Paste SVTM1: Export Code</option>
                </select>
                {p1Source === 'code' && (
                  <textarea
                    value={p1Code}
                    onChange={(e) => setP1Code(e.target.value)}
                    placeholder="SVTM1:..."
                    rows={3}
                    className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-sky-200"
                  />
                )}
              </div>

              {/* P2 Picker */}
              <div className="p-4 rounded-xl border border-rose-900/70 bg-slate-950/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-rose-400 flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" /> {hotSeat2P ? 'PLAYER 2' : 'OPPONENT AI'}
                  </span>
                  <input
                    value={p2Name}
                    onChange={(e) => setP2Name(e.target.value.slice(0, 14))}
                    className="w-32 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <select
                  value={p2Source}
                  onChange={(e) => setP2Source(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      Preset: {p.label} ({p.trainer})
                    </option>
                  ))}
                  {savedParty.length > 0 && (
                    <option value="saved">Mirror: My Saved Party</option>
                  )}
                  <option value="code">Paste SVTM1: Export Code</option>
                </select>
                {p2Source === 'code' && (
                  <textarea
                    value={p2Code}
                    onChange={(e) => setP2Code(e.target.value)}
                    placeholder="SVTM1:..."
                    rows={3}
                    className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-rose-200"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hotSeat2P}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setHotSeat2P(next);
                      setP2Name(next ? 'PLAYER 2' : 'RIVAL AI');
                    }}
                    className="accent-sky-400"
                  />
                  <Users className="w-3.5 h-3.5 text-slate-300" />
                  Hot-Seat 2P (Blind Picks)
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={equalizeLv50}
                    onChange={(e) => setEqualizeLv50(e.target.checked)}
                    className="accent-sky-400"
                  />
                  Equalize Lv.50
                </label>
              </div>
              <button
                type="button"
                onClick={startBattle}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                Start Link Battle
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg border border-rose-500/50 bg-rose-950/50 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}
          </div>
        )}

        {battle && step !== 'setup' && (
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[1fr_270px] gap-4 items-start">
            <div className="space-y-3">
              {/* Top HP strip */}
              <div className="grid grid-cols-2 gap-3">
                {(['p1', 'p2'] as const).map((side) => {
                  const party = side === 'p1' ? battle.p1Party : battle.p2Party;
                  const idx = side === 'p1' ? battle.p1ActiveIdx : battle.p2ActiveIdx;
                  const mon = party[idx]!;
                  const pct = Math.round((mon.hp / Math.max(1, mon.maxHp)) * 100);
                  return (
                    <div
                      key={side}
                      className={`p-3 rounded-xl border bg-slate-900/90 ${
                        side === 'p1' ? 'border-sky-700/70' : 'border-rose-700/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="truncate text-white">
                          {mon.shiny ? '★ ' : ''}
                          {mon.nickname} <span className="text-slate-400">Lv.{mon.level}</span>
                        </span>
                        <span className="font-mono text-slate-300">
                          {mon.hp}/{mon.maxHp}
                        </span>
                      </div>
                      <div className="h-2 mt-1.5 rounded bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            pct > 50 ? 'bg-emerald-400' : pct > 22 ? 'bg-amber-400' : 'bg-rose-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400">
                        <span>
                          {side === 'p1' ? battle.p1Name : battle.p2Name}{' '}
                          {mon.status ? `· [${mon.status}]` : ''}
                        </span>
                        <span className="flex gap-1">
                          {party.map((pm) => (
                            <span
                              key={pm.uid}
                              className={`w-2 h-2 rounded-full ${
                                pm.hp > 0 ? 'bg-emerald-400' : 'bg-slate-700'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pixel Canvas */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950">
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={250}
                  className="w-full h-auto block touch-none select-none"
                />
                {step === 'handoff' && (
                  <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center gap-3 p-4">
                    <div className="text-lg font-black text-white">
                      PASS CONTROLS TO {battle.p2Name}
                    </div>
                    <p className="text-xs text-slate-400">{battle.p1Name}&apos;s move is locked in secretly.</p>
                    <button
                      type="button"
                      onClick={() => setStep('p2_pick')}
                      className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs cursor-pointer"
                    >
                      Ready ({battle.p2Name})
                    </button>
                  </div>
                )}
                {step === 'finished' && (
                  <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center gap-3">
                    <Trophy className="w-9 h-9 text-amber-400" />
                    <div className="text-2xl font-black text-white">
                      {battle.winner === 'p1' ? battle.p1Name : battle.p2Name} WINS!
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={startBattle}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Rematch
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep('setup')}
                        className="px-4 py-2 rounded-xl border border-slate-600 bg-slate-900 text-white font-bold text-xs cursor-pointer"
                      >
                        Change Teams
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Command Deck */}
              {(step === 'p1_pick' || step === 'p2_pick') && activeMon && foeMon && (
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/95 space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-black ${
                        activeSide === 'p1' ? 'text-sky-400' : 'text-rose-400'
                      }`}
                    >
                      TURN {battle.turn} · {activeSide === 'p1' ? battle.p1Name : battle.p2Name} ({activeMon.nickname})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSwitchMenu((s) => !s)}
                      className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      {showSwitchMenu ? 'Back to Moves' : 'Switch Mon'}
                    </button>
                  </div>

                  {!showSwitchMenu ? (
                    <div className="grid grid-cols-2 gap-2">
                      {activeMon.moves.map((slot, idx) => {
                        const mv = VECTORMON_MOVES[slot.moveId];
                        if (!mv) return null;
                        const foeSp = getSpeciesById(foeMon.speciesId);
                        const eff =
                          mv.power > 0
                            ? getTypeEffectiveness(mv.type, foeSp.type, foeSp.secondaryType)
                            : 1;
                        return (
                          <button
                            key={slot.moveId}
                            type="button"
                            disabled={slot.pp <= 0}
                            onClick={() => handleActionSelect({ kind: 'move', moveIndex: idx })}
                            className="p-3 rounded-xl border border-slate-700 bg-slate-950/80 hover:border-white text-left cursor-pointer disabled:opacity-40"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-white truncate">
                                {mv.name}
                              </span>
                              <span
                                className="text-[10px] font-bold shrink-0"
                                style={{ color: ELEMENT_COLORS[mv.type] }}
                              >
                                {mv.type}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                              <span>
                                PWR {mv.power || '—'} · PP {slot.pp}/{slot.maxPp}
                              </span>
                              {eff > 1.05 && <span className="text-emerald-400 font-bold">2x</span>}
                              {eff < 0.9 && <span className="text-amber-400">0.65x</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {activeParty.map((pm, idx) => {
                        const isActive =
                          idx === (activeSide === 'p1' ? battle.p1ActiveIdx : battle.p2ActiveIdx);
                        return (
                          <button
                            key={pm.uid}
                            type="button"
                            disabled={isActive || pm.hp <= 0}
                            onClick={() => handleActionSelect({ kind: 'switch', partyIndex: idx })}
                            className="p-2.5 rounded-lg border border-slate-700 bg-slate-950/80 hover:border-sky-400 text-left text-xs disabled:opacity-40 cursor-pointer"
                          >
                            <div className="font-bold text-white truncate">{pm.nickname}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              HP {pm.hp}/{pm.maxHp}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Battle Log */}
            <aside className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 max-h-[460px] flex flex-col">
              <h3 className="text-xs font-black tracking-wide text-slate-300 mb-2">
                BATTLE LOG
              </h3>
              <div className="flex-1 overflow-auto space-y-1.5 text-xs font-mono text-slate-300">
                {battle.log.slice(-14).map((line, idx) => (
                  <div key={`${idx}-${line.slice(0, 8)}`} className="border-b border-slate-800/70 pb-1">
                    {line}
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
      </main>

      <ModePauseOverlay
        open={isRunActive && paused}
        modeTitle="Vectormon PvP"
        accentHex="#ef4444"
        phaseLabel={`Turn ${battle?.turn ?? 1}`}
        isRunActive={isRunActive}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => {
          setExitConfirmOpen(false);
          setPaused(false);
        }}
        onRestart={startBattle}
        restartLabel="Restart Match"
        onExit={() => {
          setPaused(false);
          setExitConfirmOpen(false);
          onExit();
        }}
        speedValue={clock.speed}
        speedSupport={clock.speedSupport}
        onChangeSpeed={clock.setSpeed}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute ?? (() => {})}
        onChangeVolumes={onChangeVolumes}
        onNextTrack={onNextTrack}
        reducedFlashing={reducedFlashing}
        onToggleReducedFlashing={onToggleReducedFlashing}
      />
    </div>
  );
}
