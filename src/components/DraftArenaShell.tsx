import { useEffect, useRef, useState } from 'react';
import { Ban, Check, Crown, RotateCcw, Shield, Swords, Trophy, Users } from 'lucide-react';
import type { AudioEngine } from '../game/audio';
import type { FighterAction } from '../game/types';
import { RigCache, drawRigToCanvas } from '../rendering/canvas2dRigAdapter';
import {
  applyDraftSelection,
  computeDraftFighterStats,
  createInitialDraftBoard,
  DRAFT_PERK_POOL,
  getCurrentDraftStep,
  getDraftPerkById,
  getRankBadgeForRating,
  isPerkUnavailable,
  loadDraftArenaRecords,
  pickAiDraftChoice,
  saveDraftArenaResult,
  type AggregatedDraftStats,
  type DraftArenaFormat,
  type DraftArenaRecords,
  type DraftBoardState,
  type DraftPerkId,
  type DraftPhase,
  type DraftTeamSide,
} from '../game/draftArenaLogic';

import { useCpuAutoPlay } from './CpuAutoPlayToggle';
import type { AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
  runScaledSubsteps,
} from '../game/modeShellChrome';
import { buildModeGlassPanelStyle } from '../game/menuColorSystem';

const DA_ACCENT_HEX = '#60a5fa';
const DA_SECONDARY_HEX = '#6366f1';

interface DraftArenaShellProps {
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

interface ArenaFighter {
  id: string;
  label: string;
  team: DraftTeamSide;
  isHuman: boolean;
  playerSlot: 1 | 2 | 0;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  hp: number;
  maxHp: number;
  stats: AggregatedDraftStats;
  atkCooldown: number;
  boltCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  atkAnimTimer: number;
  hitFlash: number;
  aiThinkTimer: number;
  alive: boolean;
  color: string;
}

interface ArenaBolt {
  x: number;
  y: number;
  vx: number;
  team: DraftTeamSide;
  ownerId: string;
  damage: number;
  lifesteal: number;
  critChance: number;
  life: number;
  color: string;
}

interface ArenaSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface ArenaFloatText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

const ARENA_W = 1040;
const ARENA_H = 520;
const GROUND_Y = 440;
const GRAVITY = 1720;

export function DraftArenaShell({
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
}: DraftArenaShellProps) {
  const [cpuEnabled, setCpuEnabled] = useCpuAutoPlay(demoMode);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const exitConfirmRef = useRef(exitConfirmOpen);
  exitConfirmRef.current = exitConfirmOpen;
  const [format, setFormat] = useState<DraftArenaFormat>('1v1');
  const [localTwoPlayer, setLocalTwoPlayer] = useState(false);
  const [phase, setPhase] = useState<DraftPhase>('setup');
  const [board, setBoard] = useState<DraftBoardState>(() => createInitialDraftBoard());
  const [blueWins, setBlueWins] = useState(0);
  const [redWins, setRedWins] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundWinner, setRoundWinner] = useState<DraftTeamSide | null>(null);
  const [matchWinner, setMatchWinner] = useState<DraftTeamSide | null>(null);
  const [records, setRecords] = useState<DraftArenaRecords>(() => loadDraftArenaRecords());
  const [lastEloDelta, setLastEloDelta] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rigCacheRef = useRef<RigCache>(new RigCache());
  const audioRef = useRef(audio);
  const cpuEnabledRef = useRef(cpuEnabled);
  cpuEnabledRef.current = cpuEnabled;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  audioRef.current = audio;
  const reducedRef = useRef(reducedFlashing);
  reducedRef.current = reducedFlashing;

  const isDraftActive = phase === 'ban' || phase === 'pick' || phase === 'fight';
  const clock = useGameClockControl({
    modeId: 'draft_arena',
    paused,
    isRunActive: isDraftActive,
    demoMode,
    onAutoPause: () => setPaused(true),
  });
  const speedRef = clock.speedRef;

  const currentStep = getCurrentDraftStep(board);
  const rankBadge = getRankBadgeForRating(records.rating);
  const isRunActive = phase !== 'setup' && phase !== 'match_over';

  const startDraft = (nextFormat = format) => {
    setPaused(false);
    setExitConfirmOpen(false);
    setFormat(nextFormat);
    setBoard(createInitialDraftBoard());
    setBlueWins(0);
    setRedWins(0);
    setRoundNumber(1);
    setRoundWinner(null);
    setMatchWinner(null);
    setLastEloDelta(0);
    setPhase('ban');
    audioRef.current?.playSlotTick();
  };

  // Auto-start in Demo Mode
  const demoStartedRef = useRef(false);
  useEffect(() => {
    if (!demoMode || demoStartedRef.current) return;
    demoStartedRef.current = true;
    startDraft(Math.random() < 0.5 ? '1v1' : '2v2');
  }, [demoMode]);

  // Auto-advance round/match overlays when CPU Auto-Play is active
  useEffect(() => {
    if (!cpuEnabled || paused) return;
    if (phase === 'round_over') {
      const timer = window.setTimeout(() => {
        setRoundNumber((r) => r + 1);
        setPhase('fight');
      }, 1400);
      return () => window.clearTimeout(timer);
    }
    if (phase === 'match_over') {
      const timer = window.setTimeout(() => {
        startDraft(format);
      }, 2000);
      return () => window.clearTimeout(timer);
    }
  }, [cpuEnabled, paused, phase, format]);

  // Auto-run CPU draft turns when Red is AI controlled (or both sides in CPU Auto-Play)
  useEffect(() => {
    if (paused || (phase !== 'ban' && phase !== 'pick')) return;
    const step = getCurrentDraftStep(board);
    if (!step) {
      setPhase('fight');
      return;
    }
    const isAiTurn = cpuEnabled || (step.side === 'red' && !localTwoPlayer);
    if (!isAiTurn) {
      if (step.phase !== phase) setPhase(step.phase);
      return;
    }
    const timer = window.setTimeout(() => {
      const choice = pickAiDraftChoice(board, Math.random);
      if (!choice) return;
      const next = applyDraftSelection(board, choice);
      if (!next) return;
      audioRef.current?.playSlotTick();
      setBoard(next);
      const upcoming = getCurrentDraftStep(next);
      setPhase(upcoming ? upcoming.phase : 'fight');
    }, Math.max(180, Math.round((cpuEnabled ? 360 : 520) / clock.speed)));
    return () => window.clearTimeout(timer);
  }, [board, cpuEnabled, localTwoPlayer, paused, phase, clock.speed]);

  const handleSelectPerk = (perkId: DraftPerkId) => {
    const step = getCurrentDraftStep(board);
    if (!step) return;
    if (step.side === 'red' && !localTwoPlayer) return;
    const next = applyDraftSelection(board, perkId);
    if (!next) return;
    audioRef.current?.playSlotTick();
    setBoard(next);
    const upcoming = getCurrentDraftStep(next);
    setPhase(upcoming ? upcoming.phase : 'fight');
  };

  // Mirror body dataset state
  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused: isRunActive && paused,
        isGameOver: phase === 'match_over',
        isRunActive,
      }),
    );
  }, [isRunActive, paused, phase]);

  useEffect(() => {
    return () => applyBodyGameState('title');
  }, []);

  // Escape peels nested confirm -> pause/resume -> exit cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const active = phaseRef.current !== 'setup' && phaseRef.current !== 'match_over';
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

  // Imperative live Canvas 2D fight simulation
  useEffect(() => {
    if (phase !== 'fight') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const blueStats = computeDraftFighterStats(board.bluePicks);
    const redStats = computeDraftFighterStats(board.redPicks);

    const fighters: ArenaFighter[] = [
      {
        id: 'blue_1',
        label: 'P1',
        team: 'blue',
        isHuman: true,
        playerSlot: 1,
        x: 220,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        hp: blueStats.maxHp,
        maxHp: blueStats.maxHp,
        stats: blueStats,
        atkCooldown: 0,
        boltCooldown: 0,
        dashCooldown: 0,
        dashTimer: 0,
        atkAnimTimer: 0,
        hitFlash: 0,
        aiThinkTimer: 0,
        alive: true,
        color: '#38bdf8',
      },
      {
        id: 'red_1',
        label: localTwoPlayer ? 'P2' : 'CPU',
        team: 'red',
        isHuman: localTwoPlayer,
        playerSlot: localTwoPlayer ? 2 : 0,
        x: ARENA_W - 220,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: -1,
        grounded: true,
        hp: redStats.maxHp,
        maxHp: redStats.maxHp,
        stats: redStats,
        atkCooldown: 0,
        boltCooldown: 0,
        dashCooldown: 0,
        dashTimer: 0,
        atkAnimTimer: 0,
        hitFlash: 0,
        aiThinkTimer: 0,
        alive: true,
        color: '#fb7185',
      },
    ];

    if (format === '2v2') {
      fighters.push(
        {
          id: 'blue_2',
          label: 'ALLY',
          team: 'blue',
          isHuman: false,
          playerSlot: 0,
          x: 130,
          y: GROUND_Y,
          vx: 0,
          vy: 0,
          facing: 1,
          grounded: true,
          hp: blueStats.maxHp,
          maxHp: blueStats.maxHp,
          stats: blueStats,
          atkCooldown: 0,
          boltCooldown: 0,
          dashCooldown: 0,
          dashTimer: 0,
          atkAnimTimer: 0,
          hitFlash: 0,
          aiThinkTimer: 0.15,
          alive: true,
          color: '#22d3ee',
        },
        {
          id: 'red_2',
          label: 'CPU 2',
          team: 'red',
          isHuman: false,
          playerSlot: 0,
          x: ARENA_W - 130,
          y: GROUND_Y,
          vx: 0,
          vy: 0,
          facing: -1,
          grounded: true,
          hp: redStats.maxHp,
          maxHp: redStats.maxHp,
          stats: redStats,
          atkCooldown: 0,
          boltCooldown: 0,
          dashCooldown: 0,
          dashTimer: 0,
          atkAnimTimer: 0,
          hitFlash: 0,
          aiThinkTimer: 0.25,
          alive: true,
          color: '#f97316',
        },
      );
    }

    const bolts: ArenaBolt[] = [];
    const sparks: ArenaSpark[] = [];
    const texts: ArenaFloatText[] = [];
    const keys = new Set<string>();
    let roundTimer = 60;
    let hitstop = 0;
    let ended = false;
    let rafId = 0;
    let lastTs = performance.now();

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });

    const emitSparks = (x: number, y: number, color: string, count = 8) => {
      if (reducedRef.current) return;
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 220;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          life: 0.24 + Math.random() * 0.2,
          color,
          size: 2 + Math.random() * 3,
        });
      }
    };

    const applyHit = (
      attacker: ArenaFighter,
      target: ArenaFighter,
      baseDmg: number,
      kbX: number,
    ) => {
      if (!target.alive) return;
      const isCrit = Math.random() < attacker.stats.critChance;
      const raw = baseDmg * attacker.stats.damageMult * (isCrit ? 1.55 : 1) * target.stats.damageTakenMult;
      const dmg = Math.max(2, Math.round(raw));
      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlash = 0.14;
      target.vx += kbX * (1 - target.stats.knockbackResist);
      target.vy = -170 * (1 - target.stats.knockbackResist * 0.5);
      target.grounded = false;

      if (attacker.stats.lifestealRatio > 0) {
        const heal = Math.round(dmg * attacker.stats.lifestealRatio);
        if (heal > 0) {
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
        }
      }

      emitSparks(target.x, target.y - 36, isCrit ? '#facc15' : attacker.color, isCrit ? 12 : 7);
      texts.push({
        x: target.x + (Math.random() - 0.5) * 18,
        y: target.y - 72,
        vy: -65,
        text: isCrit ? `${dmg}!` : `${dmg}`,
        color: isCrit ? '#fde047' : '#f8fafc',
        life: 0.65,
      });
      if (isCrit) hitstop = 0.04;
      audioRef.current?.playImpact(isCrit, false);

      if (target.hp <= 0) {
        target.alive = false;
        emitSparks(target.x, target.y - 32, target.color, 18);
      }
    };

    const doMelee = (f: ArenaFighter) => {
      if (f.atkCooldown > 0 || !f.alive) return;
      f.atkCooldown = 0.34 * f.stats.cooldownMult;
      f.atkAnimTimer = 0.18;
      f.vx += f.facing * 95;
      audioRef.current?.playWhoosh(1.1, 0.18);
      for (const foe of fighters) {
        if (!foe.alive || foe.team === f.team) continue;
        const dx = (foe.x - f.x) * f.facing;
        const dy = Math.abs(foe.y - f.y);
        if (dx > -18 && dx < 96 && dy < 72) {
          applyHit(f, foe, 19, f.facing * 260);
        }
      }
    };

    const doBolt = (f: ArenaFighter) => {
      if (f.boltCooldown > 0 || !f.alive) return;
      f.boltCooldown = 0.85 * f.stats.cooldownMult;
      bolts.push({
        x: f.x + f.facing * 24,
        y: f.y - 40,
        vx: f.facing * 590,
        team: f.team,
        ownerId: f.id,
        damage: 14 * f.stats.damageMult,
        lifesteal: f.stats.lifestealRatio,
        critChance: f.stats.critChance,
        life: 1.5,
        color: f.color,
      });
      audioRef.current?.playWhoosh(1.5, 0.14);
    };

    const doDash = (f: ArenaFighter, dir: number) => {
      if (f.dashCooldown > 0 || !f.alive) return;
      f.dashCooldown = 1.05 * f.stats.cooldownMult;
      f.dashTimer = 0.16;
      f.vx = (dir || f.facing) * 620 * f.stats.speedMult;
      emitSparks(f.x, f.y - 26, f.color, 5);
    };

    const finishRound = (winner: DraftTeamSide) => {
      if (ended) return;
      ended = true;
      audioRef.current?.playStageClear();
      const nextBlue = blueWins + (winner === 'blue' ? 1 : 0);
      const nextRed = redWins + (winner === 'red' ? 1 : 0);
      setBlueWins(nextBlue);
      setRedWins(nextRed);
      setRoundWinner(winner);

      if (nextBlue >= 2 || nextRed >= 2) {
        const mw: DraftTeamSide = nextBlue >= 2 ? 'blue' : 'red';
        setMatchWinner(mw);
        if (!localTwoPlayer) {
          const saved = saveDraftArenaResult(mw === 'blue', format);
          setRecords(saved.records);
          setLastEloDelta(saved.delta);
        }
        setPhase('match_over');
      } else {
        setPhase('round_over');
      }
    };

    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const stepArena = (dt: number) => {
        if (ended) return;
        if (hitstop > 0) {
          hitstop -= dt;
        } else {
          roundTimer = Math.max(0, roundTimer - dt);

        for (const f of fighters) {
          if (!f.alive) continue;
          f.atkCooldown = Math.max(0, f.atkCooldown - dt);
          f.boltCooldown = Math.max(0, f.boltCooldown - dt);
          f.dashCooldown = Math.max(0, f.dashCooldown - dt);
          f.dashTimer = Math.max(0, f.dashTimer - dt);
          f.atkAnimTimer = Math.max(0, f.atkAnimTimer - dt);
          f.hitFlash = Math.max(0, f.hitFlash - dt);

          const moveSpd = 310 * f.stats.speedMult;
          const humanActive = f.isHuman && !cpuEnabledRef.current;
          if (humanActive && f.playerSlot === 1) {
            const left = keys.has('KeyA') || (!localTwoPlayer && keys.has('ArrowLeft'));
            const right = keys.has('KeyD') || (!localTwoPlayer && keys.has('ArrowRight'));
            const dir = (right ? 1 : 0) - (left ? 1 : 0);
            if (f.dashTimer <= 0) {
              f.vx = dir !== 0 ? dir * moveSpd : f.vx * 0.8;
            }
            if (dir !== 0) f.facing = dir > 0 ? 1 : -1;
            if ((keys.has('KeyW') || keys.has('Space') || (!localTwoPlayer && keys.has('ArrowUp'))) && f.grounded) {
              f.vy = -660;
              f.grounded = false;
            }
            if (keys.has('KeyJ') || (!localTwoPlayer && keys.has('KeyZ'))) doMelee(f);
            if (keys.has('KeyK') || keys.has('KeyL') || (!localTwoPlayer && keys.has('KeyX'))) doBolt(f);
            if (keys.has('ShiftLeft') || (!localTwoPlayer && keys.has('ShiftRight'))) doDash(f, dir);
          } else if (humanActive && f.playerSlot === 2) {
            const left = keys.has('ArrowLeft');
            const right = keys.has('ArrowRight');
            const dir = (right ? 1 : 0) - (left ? 1 : 0);
            if (f.dashTimer <= 0) {
              f.vx = dir !== 0 ? dir * moveSpd : f.vx * 0.8;
            }
            if (dir !== 0) f.facing = dir > 0 ? 1 : -1;
            if (keys.has('ArrowUp') && f.grounded) {
              f.vy = -660;
              f.grounded = false;
            }
            if (keys.has('Digit1') || keys.has('Numpad1') || keys.has('Slash')) doMelee(f);
            if (keys.has('Digit2') || keys.has('Numpad2') || keys.has('Period')) doBolt(f);
            if (keys.has('Digit3') || keys.has('Numpad3') || keys.has('ShiftRight')) doDash(f, dir);
          } else {
            // Simple smart CPU fighter
            const enemies = fighters.filter((o) => o.alive && o.team !== f.team);
            const target = enemies.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
            if (target) {
              const dx = target.x - f.x;
              const dist = Math.abs(dx);
              f.facing = dx >= 0 ? 1 : -1;
              if (f.dashTimer <= 0) {
                if (dist > 76) f.vx = f.facing * moveSpd * 0.82;
                else f.vx *= 0.82;
              }
              f.aiThinkTimer -= dt;
              if (f.aiThinkTimer <= 0) {
                f.aiThinkTimer = 0.22 + Math.random() * 0.25;
                if (dist < 90) doMelee(f);
                else if (dist > 150 && dist < 560 && Math.random() < 0.6) doBolt(f);
                else if (dist > 260 && Math.random() < 0.28) doDash(f, f.facing);
                if (f.grounded && Math.random() < 0.16) {
                  f.vy = -620;
                  f.grounded = false;
                }
              }
            }
          }

          f.vy += GRAVITY * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.y >= GROUND_Y) {
            f.y = GROUND_Y;
            f.vy = 0;
            f.grounded = true;
          }
          f.x = Math.max(46, Math.min(ARENA_W - 46, f.x));
        }

        // Projectiles
        for (let i = bolts.length - 1; i >= 0; i -= 1) {
          const b = bolts[i]!;
          b.x += b.vx * dt;
          b.life -= dt;
          let hit = false;
          for (const f of fighters) {
            if (!f.alive || f.team === b.team) continue;
            if (Math.abs(b.x - f.x) < 26 && b.y > f.y - 76 && b.y < f.y) {
              const owner = fighters.find((o) => o.id === b.ownerId);
              if (owner) applyHit(owner, f, b.damage / owner.stats.damageMult, Math.sign(b.vx) * 140);
              hit = true;
              break;
            }
          }
          if (hit || b.life <= 0 || b.x < 0 || b.x > ARENA_W) bolts.splice(i, 1);
        }

        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i]!;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 680 * dt;
          s.life -= dt;
          if (s.life <= 0) sparks.splice(i, 1);
        }

        for (let i = texts.length - 1; i >= 0; i -= 1) {
          const t = texts[i]!;
          t.y += t.vy * dt;
          t.life -= dt;
          if (t.life <= 0) texts.splice(i, 1);
        }

        const blueAlive = fighters.filter((f) => f.team === 'blue' && f.alive);
        const redAlive = fighters.filter((f) => f.team === 'red' && f.alive);
        if (redAlive.length === 0) {
          finishRound('blue');
          return;
        }
        if (blueAlive.length === 0) {
          finishRound('red');
          return;
        }
          if (roundTimer <= 0) {
            const bluePct = blueAlive.reduce((s, f) => s + f.hp / f.maxHp, 0);
            const redPct = redAlive.reduce((s, f) => s + f.hp / f.maxHp, 0);
            finishRound(bluePct >= redPct ? 'blue' : 'red');
            return;
          }
        }
      };

      let steppedDt = 0;
      if (pausedRef.current) {
        keys.clear();
      } else {
        steppedDt = runScaledSubsteps(rawDt, speedRef.current, 0.025, stepArena);
        if (ended) return;
      }

      // Draw frame
      const grad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
      grad.addColorStop(0, '#070b14');
      grad.addColorStop(1, '#111b2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Subtle arena grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= ARENA_W; gx += 65) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, GROUND_Y);
        ctx.stroke();
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, GROUND_Y, ARENA_W, ARENA_H - GROUND_Y);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, GROUND_Y, ARENA_W, 3);

      // Fighters (real in-game Striker rigs!)
      for (const f of fighters) {
        if (!f.alive) continue;
        ctx.save();
        // Contact shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 4, 26, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        const isBlue = f.team === 'blue';
        const isMain = f.id.endsWith('_1');
        const primary = isBlue
          ? isMain
            ? 0x0ea5e9
            : 0x0284c7
          : isMain
            ? 0xf43f5e
            : 0xe11d48;
        const glow = isBlue
          ? isMain
            ? 0x7dd3fc
            : 0x38bdf8
          : isMain
            ? 0xfda4af
            : 0xfb7185;
        const fRig = rigCacheRef.current.getHeroRig(
          f.id,
          `${f.id}_${f.team}`,
          f.x,
          f.y,
          f.facing,
          isMain ? 1.18 : 1.05,
          primary,
          glow,
          isMain ? 'player' : 'striker',
        );
        const fAction: FighterAction =
          f.hitFlash > 0
            ? 'hitstun'
            : f.atkAnimTimer > 0
              ? 'light1'
              : f.dashTimer > 0
                ? 'dash'
                : !f.grounded
                  ? f.vy < 0
                    ? 'jump'
                    : 'fall'
                  : Math.abs(f.vx) > 20
                    ? 'run'
                    : 'idle';
        drawRigToCanvas(ctx, {
          rig: fRig.rig,
          x: f.x,
          y: f.y,
          facing: f.facing,
          action: fAction,
          actionProgress: f.atkAnimTimer > 0 ? 1 - Math.min(1, f.atkAnimTimer / 0.22) : 0.4,
          runPhase: performance.now() * 0.012,
          vy: f.vy,
          time: performance.now() * 0.001 + (isBlue ? 0 : 0.7),
          dt: steppedDt,
          appearance: {
            ...fRig.appearance,
            reducedFlashing: reducedRef.current,
          },
          flashWhite: f.hitFlash > 0 && !reducedRef.current,
          glowAlpha: reducedRef.current ? 0.08 : 0.3,
        });

        if (f.atkAnimTimer > 0) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(
            f.x + f.facing * 26,
            f.y - 46,
            34,
            f.facing > 0 ? -0.9 : Math.PI - 0.9,
            f.facing > 0 ? 0.9 : Math.PI + 0.9,
          );
          ctx.stroke();
        }

        // Compact HP bar above head
        ctx.fillStyle = 'rgba(15,23,42,0.85)';
        ctx.fillRect(f.x - 28, f.y - 104, 56, 6);
        ctx.fillStyle = isBlue ? '#38bdf8' : '#fb7185';
        ctx.fillRect(f.x - 28, f.y - 104, 56 * Math.max(0, f.hp / f.maxHp), 6);
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(f.label, f.x, f.y - 110);
        ctx.restore();
      }

      // Bolts
      for (const b of bolts) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparks
      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, s.life * 2.5);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
      ctx.globalAlpha = 1;

      // Floating numbers
      ctx.font = 'bold 18px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      for (const t of texts) {
        ctx.globalAlpha = Math.max(0, t.life * 1.6);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;

      // HUD Timer + Round tracker on canvas
      ctx.fillStyle = 'rgba(15,23,42,0.8)';
      ctx.fillRect(ARENA_W / 2 - 44, 16, 88, 36);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(roundTimer)), ARENA_W / 2, 42);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
    };
  }, [blueWins, board.bluePicks, board.redPicks, format, localTwoPlayer, phase, redWins]);

  return (
    <div
      style={{
        '--sv-hero-accent':
          phase === 'ban' ? '#fb7185' : phase === 'pick' ? '#38bdf8' : DA_ACCENT_HEX,
        '--sv-hero-accent-2': DA_SECONDARY_HEX,
        '--sv-hero-base': '#070b14',
      } as React.CSSProperties}
      className="sv-home-atmosphere fixed inset-0 z-50 bg-[#070b14] text-slate-100 flex flex-col overflow-hidden"
    >
      {/* Shared Switch-Glass Top Bar */}
      <ModeShellHeader
        modeTitle="Draft Arena"
        phaseLabel={
          phase === 'setup'
            ? 'Best of 3'
            : `Bo3 · R${roundNumber} (${blueWins}–${redWins})`
        }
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
        helpModeId="draft_arena"
        accentHex={DA_ACCENT_HEX}
        extraRightSlot={
          <div className="hidden sm:flex items-center gap-1.5 font-mono-num text-[11px] text-slate-300 px-1">
            <Trophy className="w-3.5 h-3.5" style={{ color: rankBadge.colorHex }} />
            <span className="font-semibold" style={{ color: rankBadge.colorHex }}>
              {rankBadge.label}
            </span>
            <span>{records.rating}</span>
          </div>
        }
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4 sm:p-6 flex flex-col items-center justify-center">
        {phase === 'setup' && (
          <div
            data-sv-menu-overlay="true"
            data-gamepad-autofocus="true"
            style={buildModeGlassPanelStyle(DA_ACCENT_HEX, { secondaryHex: DA_SECONDARY_HEX }) as React.CSSProperties}
            className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-2xl rounded-2xl border overflow-hidden"
          >
            <div
              className="h-0.5 w-full"
              style={{
                backgroundImage: `linear-gradient(90deg, transparent 0%, ${DA_ACCENT_HEX} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="p-6 space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-black text-white">Pre-Round Perk Ban/Pick Arena</h2>
              <p className="text-sm text-slate-300">
                Each side bans 1 perk and drafts 2 perks before clashing in a Best-of-3 arena match.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat('1v1')}
                className={`p-4 rounded-xl border text-left cursor-pointer ${
                  format === '1v1'
                    ? 'border-sky-400 bg-sky-500/15'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-white">
                  <Swords className="w-4 h-4 text-sky-400" />
                  1v1 Duel
                </div>
                <p className="text-xs text-slate-400 mt-1">Pure single-frame showdown</p>
              </button>
              <button
                type="button"
                onClick={() => setFormat('2v2')}
                className={`p-4 rounded-xl border text-left cursor-pointer ${
                  format === '2v2'
                    ? 'border-sky-400 bg-sky-500/15'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-white">
                  <Users className="w-4 h-4 text-cyan-400" />
                  2v2 Tag Draft
                </div>
                <p className="text-xs text-slate-400 mt-1">Team synergies shared with your ally</p>
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-800 bg-slate-950/70 cursor-pointer">
              <div>
                <div className="text-sm font-bold text-white">Local 2-Player Control</div>
                <div className="text-xs text-slate-400">
                  P1: WASD + J/K/Shift · P2: Arrows + 1/2/3 (or uncheck for CPU opponent)
                </div>
              </div>
              <input
                type="checkbox"
                checked={localTwoPlayer}
                onChange={(e) => setLocalTwoPlayer(e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
            </label>

            <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-4">
              <span>
                Record: <strong className="text-emerald-400">{records.wins}W</strong> /{' '}
                <strong className="text-rose-400">{records.losses}L</strong> · Best Streak:{' '}
                <strong className="text-amber-300">{records.bestStreak}</strong>
              </span>
              <button
                type="button"
                data-gamepad-initial="true"
                onClick={() => startDraft(format)}
                className="sv-btn-bevel px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                Start Draft ({format.toUpperCase()})
              </button>
            </div>
            </div>
          </div>
        )}

        {(phase === 'ban' || phase === 'pick') && (() => {
          const firstEnabledPerkId =
            DRAFT_PERK_POOL.find(
              (perk) =>
                !isPerkUnavailable(board, perk.id) &&
                !(currentStep?.side === 'red' && !localTwoPlayer),
            )?.id ?? null;
          const phaseAccent = currentStep?.phase === 'ban' ? '#fb7185' : '#38bdf8';
          return (
            <div
              data-sv-menu-overlay="true"
              data-gamepad-autofocus="true"
              className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-5xl rounded-2xl border overflow-hidden"
              style={{
                borderColor: `${phaseAccent}4d`,
                boxShadow: `0 26px 64px -20px rgba(0,0,0,0.9), 0 0 44px -22px ${phaseAccent}55`,
              }}
            >
              <div
                className="h-0.5 w-full"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent 0%, ${phaseAccent} 50%, transparent 100%)`,
                }}
                aria-hidden="true"
              />
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-700/70 bg-slate-950/55">
                  <div className="flex items-center gap-3">
                    {currentStep?.phase === 'ban' ? (
                      <Ban className="w-5 h-5 text-rose-400" />
                    ) : (
                      <Shield className="w-5 h-5 text-sky-400" />
                    )}
                    <div>
                      <div className="text-sm font-black tracking-wide text-white">
                        {currentStep?.label ?? 'FINALIZING...'}
                      </div>
                      <div className="text-xs text-slate-300">
                        {currentStep?.side === 'red' && !localTwoPlayer
                          ? 'Opponent selecting...'
                          : currentStep?.phase === 'ban'
                            ? 'Choose 1 perk to remove from both teams.'
                            : 'Draft 1 perk to empower your fighter for this Bo3 match.'}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-mono-num font-bold text-slate-200 px-2.5 py-1 rounded-full border border-slate-700/80 bg-slate-900/80 self-start sm:self-auto">
                    STEP {Math.min(6, board.stepIndex + 1)} / 6
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {DRAFT_PERK_POOL.map((perk) => {
                    const banned = board.banned.includes(perk.id);
                    const bluePicked = board.bluePicks.includes(perk.id);
                    const redPicked = board.redPicks.includes(perk.id);
                    const unavailable = isPerkUnavailable(board, perk.id);
                    const disabled =
                      unavailable || (currentStep?.side === 'red' && !localTwoPlayer);

                    return (
                      <button
                        key={perk.id}
                        type="button"
                        disabled={disabled}
                        data-gamepad-initial={perk.id === firstEnabledPerkId ? 'true' : undefined}
                        onClick={() => handleSelectPerk(perk.id)}
                        style={
                          !banned && !bluePicked && !redPicked && !disabled
                            ? {
                                borderColor: `${perk.accentHex}66`,
                                backgroundColor: 'rgba(10, 14, 24, 0.84)',
                                backgroundImage: `linear-gradient(155deg, ${perk.accentHex}1a 0%, rgba(10, 14, 24, 0.9) 62%)`,
                              }
                            : undefined
                        }
                        className={`sv-btn-bevel text-left p-4 rounded-xl border transition-[transform,border-color,box-shadow,background-color] duration-200 flex flex-col gap-2 ${
                          banned
                            ? 'border-rose-900/80 bg-rose-950/30 opacity-50 cursor-not-allowed'
                            : bluePicked
                              ? 'border-sky-400 bg-sky-500/18 cursor-default'
                              : redPicked
                                ? 'border-rose-400 bg-rose-500/18 cursor-default'
                                : disabled
                                  ? 'border-slate-800 bg-slate-900/60 opacity-70 cursor-wait'
                                  : 'hover:-translate-y-0.5 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-white">{perk.name}</span>
                          {banned && <span className="text-[10px] font-black text-rose-400">BANNED</span>}
                          {bluePicked && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-sky-300">
                              <Check className="w-3 h-3" /> BLUE
                            </span>
                          )}
                          {redPicked && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-rose-300">
                              <Check className="w-3 h-3" /> RED
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-num font-bold" style={{ color: perk.accentHex }}>
                          {perk.tag}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{perk.description}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl border border-sky-500/35 bg-sky-950/25">
                    <div className="font-bold text-sky-300 mb-1">BLUE DRAFT</div>
                    <div className="flex flex-wrap gap-2 text-slate-200">
                      {board.bluePicks.length === 0
                        ? '—'
                        : board.bluePicks.map((id) => getDraftPerkById(id).name).join(' · ')}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-950/25">
                    <div className="font-bold text-rose-300 mb-1">RED DRAFT</div>
                    <div className="flex flex-wrap gap-2 text-slate-200">
                      {board.redPicks.length === 0
                        ? '—'
                        : board.redPicks.map((id) => getDraftPerkById(id).name).join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-slate-800/75 pt-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      D-Pad
                    </span>
                    <span>Browse</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-1.5 font-mono-num text-[10px] font-bold text-slate-200">
                      A
                    </span>
                    <span>{currentStep?.phase === 'ban' ? 'Ban Perk' : 'Pick Perk'}</span>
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
          );
        })()}

        {(phase === 'fight' || phase === 'round_over' || phase === 'match_over') && (
          <div className="w-full max-w-5xl space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-300 px-1">
              <span>
                <strong className="text-sky-400">BLUE:</strong>{' '}
                {board.bluePicks.map((id) => getDraftPerkById(id).name).join(' · ')}
              </span>
              <span className="text-slate-500 font-mono">
                P1: A/D Move · W Jump · J Melee · K Bolt · Shift Dash
                {localTwoPlayer ? '  |  P2: Arrows · 1/2/3' : ''}
              </span>
              <span>
                <strong className="text-rose-400">RED:</strong>{' '}
                {board.redPicks.map((id) => getDraftPerkById(id).name).join(' · ')}
              </span>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl">
              <canvas
                ref={canvasRef}
                width={ARENA_W}
                height={ARENA_H}
                className="w-full h-auto block touch-none select-none"
              />

              {phase === 'round_over' && (
                <div
                  data-sv-menu-overlay="true"
                  data-gamepad-autofocus="true"
                  className="absolute inset-0 bg-[#050812]/68 backdrop-blur-sm flex items-center justify-center p-4"
                >
                  <div
                    style={buildModeGlassPanelStyle(roundWinner === 'blue' ? DA_ACCENT_HEX : '#fb7185', {
                      secondaryHex: roundWinner === 'blue' ? DA_SECONDARY_HEX : '#f43f5e',
                    }) as React.CSSProperties}
                    className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-md rounded-2xl border overflow-hidden text-center"
                  >
                    <div
                      className="h-0.5 w-full"
                      style={{
                        backgroundImage: `linear-gradient(90deg, transparent 0%, ${roundWinner === 'blue' ? DA_ACCENT_HEX : '#fb7185'} 50%, transparent 100%)`,
                      }}
                      aria-hidden="true"
                    />
                    <div className="p-6 space-y-4">
                      <div className="text-2xl sm:text-3xl font-black tracking-wide text-white">
                        {roundWinner === 'blue' ? 'BLUE TEAM' : 'RED TEAM'} TAKES ROUND {roundNumber}!
                      </div>
                      <div className="text-sm font-mono-num text-slate-300">
                        SERIES: BLUE {blueWins} — {redWins} RED
                      </div>
                      <button
                        type="button"
                        data-gamepad-initial="true"
                        onClick={() => {
                          setRoundNumber((r) => r + 1);
                          setPhase('fight');
                        }}
                        className="sv-btn-bevel px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                      >
                        Next Round
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {phase === 'match_over' && (
                <div
                  data-sv-menu-overlay="true"
                  data-gamepad-autofocus="true"
                  className="absolute inset-0 bg-[#050812]/74 backdrop-blur-sm flex items-center justify-center p-4"
                >
                  <div
                    style={buildModeGlassPanelStyle(matchWinner === 'blue' ? DA_ACCENT_HEX : '#fb7185', {
                      secondaryHex: '#fbbf24',
                    }) as React.CSSProperties}
                    className="sv-surface-glass sv-gallery-wash sv-panel-enter w-full max-w-md rounded-2xl border overflow-hidden text-center"
                  >
                    <div
                      className="h-0.5 w-full"
                      style={{
                        backgroundImage: `linear-gradient(90deg, transparent 0%, ${matchWinner === 'blue' ? DA_ACCENT_HEX : '#fb7185'} 50%, transparent 100%)`,
                      }}
                      aria-hidden="true"
                    />
                    <div className="p-6 space-y-4 flex flex-col items-center">
                      <Crown className="w-10 h-10 text-amber-400" />
                      <div className="text-3xl sm:text-4xl font-black text-white">
                        {matchWinner === 'blue' ? 'BLUE TEAM' : 'RED TEAM'} WINS {blueWins}–{redWins}!
                      </div>
                      {!localTwoPlayer && (
                        <div
                          className={`text-sm font-mono-num font-bold ${
                            lastEloDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          RANKED RATING: {records.rating} ({lastEloDelta >= 0 ? '+' : ''}
                          {lastEloDelta})
                        </div>
                      )}
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          data-gamepad-initial="true"
                          onClick={() => startDraft(format)}
                          className="sv-btn-bevel inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          New Draft
                        </button>
                        <button
                          type="button"
                          onClick={onExit}
                          className="sv-btn-bevel px-5 py-2.5 rounded-xl border border-slate-600 bg-slate-900/85 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer"
                        >
                          Back to Menu
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <ModePauseOverlay
        open={isRunActive && paused}
        modeTitle="Draft Arena"
        accentHex={DA_ACCENT_HEX}
        phaseLabel={`Bo3 · R${roundNumber} (${blueWins}–${redWins})`}
        isRunActive={isRunActive}
        pauseReason={clock.pauseReason}
        demoMode={demoMode}
        exitConfirmOpen={exitConfirmOpen}
        onExitConfirmChange={setExitConfirmOpen}
        onResume={() => {
          setExitConfirmOpen(false);
          setPaused(false);
        }}
        onRestart={() => startDraft(format)}
        restartLabel="New Draft"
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
