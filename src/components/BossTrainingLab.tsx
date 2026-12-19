import { Box, Pause, Play, RotateCcw, SkipForward, Swords } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BossCatalogEntry } from '../game/bossCatalog';
import type { RigState } from '../game/rig';
import { computeCardboardFlapOffset } from '../game/southParkExtras';
import type { FighterAction } from '../game/types';
import {
  buildBossRigAppearance,
  buildPlayerRigAppearance,
  createSettledRig,
  drawRigToCanvas,
} from '../rendering/canvas2dRigAdapter';
import { matchFinale3DBossId } from '../rendering/finale3DBossManifest';

interface BossTrainingLabProps {
  boss: BossCatalogEntry | null;
  availableBosses: BossCatalogEntry[];
  onSelectBoss: (bossId: string) => void;
}

interface LabMove {
  id: string;
  name: string;
  keyHint: string;
  damage: number;
  startupF: number;
  activeF: number;
  recoveryF: number;
  knockback: number;
  color: string;
  action: FighterAction;
}

const LAB_MOVES: LabMove[] = [
  {
    id: 'light',
    name: 'Light Jab',
    keyHint: 'Z',
    damage: 14,
    startupF: 6,
    activeF: 5,
    recoveryF: 9,
    knockback: 18,
    color: '#38bdf8',
    action: 'light1',
  },
  {
    id: 'heavy',
    name: 'Heavy Cleave',
    keyHint: 'X',
    damage: 38,
    startupF: 14,
    activeF: 7,
    recoveryF: 15,
    knockback: 46,
    color: '#f97316',
    action: 'heavy',
  },
  {
    id: 'beam',
    name: 'Vector Beam',
    keyHint: 'C',
    damage: 28,
    startupF: 10,
    activeF: 12,
    recoveryF: 12,
    knockback: 26,
    color: '#a855f7',
    action: 'special',
  },
  {
    id: 'surge',
    name: 'Surge Nova',
    keyHint: 'Space',
    damage: 68,
    startupF: 16,
    activeF: 14,
    recoveryF: 20,
    knockback: 60,
    color: '#facc15',
    action: 'airSlam',
  },
];

interface SimState {
  frame: number;
  timeSec: number;
  activeMove: LabMove | null;
  moveFrame: number;
  hitAppliedForMove: boolean;
  playerX: number;
  dummyX: number;
  dummyVx: number;
  dummyFlash: number;
  dummyHitstun: number;
  dummyHp: number;
  dummyMaxHp: number;
  totalDamage: number;
  hits: number;
  combo: number;
  maxCombo: number;
  lastHit: number;
  lastHitCrit: boolean;
  lastHitTimeSec: number;
  hitLog: Array<{ timeSec: number; dmg: number }>;
  peakDps: number;
  particles: Array<{ x: number; y: number; vx: number; vy: number; color: string; life: number }>;
}

const LOGICAL_W = 680;
const LOGICAL_H = 264;
const FLOOR_Y = 226;
const PLAYER_HOME_X = 215;
const BOSS_HOME_X = 472;

const INITIAL_SIM = (): SimState => ({
  frame: 0,
  timeSec: 0,
  activeMove: null,
  moveFrame: 0,
  hitAppliedForMove: false,
  playerX: PLAYER_HOME_X,
  dummyX: 0,
  dummyVx: 0,
  dummyFlash: 0,
  dummyHitstun: 0,
  dummyHp: 500,
  dummyMaxHp: 500,
  totalDamage: 0,
  hits: 0,
  combo: 0,
  maxCombo: 0,
  lastHit: 0,
  lastHitCrit: false,
  lastHitTimeSec: -10,
  hitLog: [],
  peakDps: 0,
  particles: [],
});

export function BossTrainingLab({
  boss,
  availableBosses,
  onSelectBoss,
}: BossTrainingLabProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimState>(INITIAL_SIM());
  const pausedRef = useRef(false);
  const showHitboxesRef = useRef(true);
  const playerRigRef = useRef<RigState | null>(null);
  const bossRigRef = useRef<RigState | null>(null);
  const bossRigKeyRef = useRef<string>('');
  const [paused, setPaused] = useState(false);
  const [showHitboxes, setShowHitboxes] = useState(true);
  const [hud, setHud] = useState({
    frame: 0,
    dps: 0,
    peakDps: 0,
    totalDamage: 0,
    hits: 0,
    combo: 0,
    maxCombo: 0,
    lastHit: 0,
    moveName: 'Idle',
    phaseLabel: 'Ready',
    moveProgress: 0,
    dummyHpPct: 100,
  });

  pausedRef.current = paused;
  showHitboxesRef.current = showHitboxes;

  const has3DModel = useMemo(
    () => (boss ? matchFinale3DBossId(boss.id, boss.name) !== null : false),
    [boss],
  );

  const playerAppearance = useMemo(() => buildPlayerRigAppearance(1.22, false), []);
  const bossAppearance = useMemo(
    () => (boss ? buildBossRigAppearance(boss, 1.48, false) : null),
    [boss],
  );

  // Initialize settled rigs whenever boss changes so limbs/scarves never pop on frame 0
  useEffect(() => {
    playerRigRef.current = createSettledRig(
      PLAYER_HOME_X,
      FLOOR_Y,
      1,
      playerAppearance,
      'idle',
      0.2,
    );
  }, [playerAppearance]);

  useEffect(() => {
    const key = boss?.id ?? '__none__';
    if (bossRigKeyRef.current !== key && bossAppearance) {
      bossRigKeyRef.current = key;
      bossRigRef.current = createSettledRig(
        BOSS_HOME_X,
        FLOOR_Y,
        -1,
        bossAppearance,
        'idle',
        0.5,
      );
    }
  }, [boss?.id, bossAppearance]);

  const resetDummy = useCallback(() => {
    simRef.current = INITIAL_SIM();
    if (bossAppearance) {
      bossRigRef.current = createSettledRig(
        BOSS_HOME_X,
        FLOOR_Y,
        -1,
        bossAppearance,
        'idle',
        0.5,
      );
    }
    setHud({
      frame: 0,
      dps: 0,
      peakDps: 0,
      totalDamage: 0,
      hits: 0,
      combo: 0,
      maxCombo: 0,
      lastHit: 0,
      moveName: 'Idle',
      phaseLabel: 'Ready',
      moveProgress: 0,
      dummyHpPct: 100,
    });
  }, [bossAppearance]);

  const triggerMove = useCallback((move: LabMove) => {
    const s = simRef.current;
    s.activeMove = move;
    s.moveFrame = 0;
    s.hitAppliedForMove = false;
  }, []);

  const stepOneFrame = useCallback(() => {
    const s = simRef.current;
    const dt = 1 / 60;
    const nowSec = s.frame * dt;
    s.frame += 1;
    s.timeSec += dt;

    if (s.dummyFlash > 0) s.dummyFlash = Math.max(0, s.dummyFlash - dt);
    if (s.dummyHitstun > 0) s.dummyHitstun = Math.max(0, s.dummyHitstun - dt);
    s.dummyX += s.dummyVx;
    s.dummyVx *= 0.84;
    s.dummyX *= 0.9;

    // Update particles
    for (let i = s.particles.length - 1; i >= 0; i -= 1) {
      const p = s.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.3;
      p.life -= 1;
      if (p.life <= 0) s.particles.splice(i, 1);
    }

    // Drop combo after 1.8s idle
    if (nowSec - s.lastHitTimeSec > 1.8 && s.combo > 0) {
      s.combo = 0;
    }

    let phaseLabel = 'Ready';
    let moveName = 'Idle';
    let moveProgress = 0;
    let targetPlayerX = PLAYER_HOME_X;

    if (s.activeMove) {
      const m = s.activeMove;
      const totalF = m.startupF + m.activeF + m.recoveryF;
      s.moveFrame += 1;
      moveName = m.name;
      moveProgress = Math.min(1, s.moveFrame / totalF);
      if (s.moveFrame <= m.startupF) {
        phaseLabel = `Startup (${s.moveFrame}/${m.startupF}f)`;
        targetPlayerX = PLAYER_HOME_X - 10;
      } else if (s.moveFrame <= m.startupF + m.activeF) {
        phaseLabel = `Active (${s.moveFrame - m.startupF}/${m.activeF}f)`;
        targetPlayerX = m.id === 'beam' ? PLAYER_HOME_X + 24 : PLAYER_HOME_X + 165;
        if (!s.hitAppliedForMove) {
          s.hitAppliedForMove = true;
          const isCrit = m.id === 'surge' || Math.random() < 0.22;
          const dealt = Math.round(m.damage * (isCrit ? 1.5 : 1));
          s.totalDamage += dealt;
          s.hits += 1;
          s.combo += 1;
          s.maxCombo = Math.max(s.maxCombo, s.combo);
          s.lastHit = dealt;
          s.lastHitCrit = isCrit;
          s.lastHitTimeSec = nowSec;
          s.dummyHp = s.dummyHp - dealt <= 0 ? s.dummyMaxHp : s.dummyHp - dealt;
          s.dummyFlash = 0.14;
          s.dummyHitstun = m.id === 'surge' ? 0.42 : m.id === 'heavy' ? 0.3 : 0.2;
          s.dummyVx = m.knockback * 0.22;
          s.hitLog.push({ timeSec: nowSec, dmg: dealt });
          for (let k = 0; k < (isCrit ? 18 : 10); k += 1) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 5;
            s.particles.push({
              x: BOSS_HOME_X + s.dummyX,
              y: FLOOR_Y - 58,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 2,
              color: isCrit ? '#fde047' : m.color,
              life: 14 + Math.floor(Math.random() * 14),
            });
          }
        }
      } else if (s.moveFrame <= totalF) {
        phaseLabel = `Recovery (${s.moveFrame - m.startupF - m.activeF}/${m.recoveryF}f)`;
        targetPlayerX = PLAYER_HOME_X;
      } else {
        s.activeMove = null;
        s.moveFrame = 0;
      }
    }

    s.playerX += (targetPlayerX - s.playerX) * 0.32;

    // Prune rolling 3s DPS window
    s.hitLog = s.hitLog.filter((entry) => nowSec - entry.timeSec <= 3);
    const dmg3s = s.hitLog.reduce((sum, entry) => sum + entry.dmg, 0);
    const dps = Math.round(dmg3s / 3);
    if (dps > s.peakDps) s.peakDps = dps;

    setHud({
      frame: s.frame,
      dps,
      peakDps: s.peakDps,
      totalDamage: s.totalDamage,
      hits: s.hits,
      combo: s.combo,
      maxCombo: s.maxCombo,
      lastHit: s.lastHit,
      moveName,
      phaseLabel,
      moveProgress,
      dummyHpPct: Math.max(0, Math.round((s.dummyHp / s.dummyMaxHp) * 100)),
    });
  }, []);

  const drawCanvas = useCallback(
    (dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pixelW = Math.round(LOGICAL_W * dpr);
      const pixelH = Math.round(LOGICAL_H * dpr);
      if (canvas.width !== pixelW) canvas.width = pixelW;
      if (canvas.height !== pixelH) canvas.height = pixelH;

      const s = simRef.current;
      const accent = boss?.accentHex ?? '#38bdf8';
      const isPaperCutout = Boolean(boss?.southParkSpec);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Matte arena backdrop
      ctx.fillStyle = isPaperCutout ? '#1e293b' : '#090d16';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle lab grid
      ctx.strokeStyle = isPaperCutout
        ? 'rgba(203,213,225,0.08)'
        : 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < LOGICAL_W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_H);
        ctx.stroke();
      }
      for (let y = 0; y < LOGICAL_H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_W, y);
        ctx.stroke();
      }

      // Spotlight & floor horizon
      if (!isPaperCutout) {
        const spot = ctx.createRadialGradient(
          BOSS_HOME_X,
          104,
          16,
          BOSS_HOME_X,
          136,
          230,
        );
        spot.addColorStop(0, `${accent}30`);
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      ctx.fillStyle = isPaperCutout ? '#252e3a' : '#141a29';
      ctx.fillRect(0, FLOOR_Y, LOGICAL_W, LOGICAL_H - FLOOR_Y);
      ctx.fillStyle = isPaperCutout ? '#475569' : accent;
      ctx.fillRect(0, FLOOR_Y, LOGICAL_W, 2);

      // Contact shadows under Striker & Boss
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(s.playerX, FLOOR_Y + 3, 28, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const spFlapX = isPaperCutout
        ? computeCardboardFlapOffset(s.dummyHitstun, s.dummyFlash, s.timeSec)
        : 0;
      const dx = BOSS_HOME_X + s.dummyX + spFlapX;
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(dx, FLOOR_Y + 3, 38, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Determine live animation actions for both fighters
      let playerAction: FighterAction = 'idle';
      let playerProgress = 0;
      let isActivePhase = false;
      let isStartupPhase = false;
      if (s.activeMove) {
        const m = s.activeMove;
        const totalF = m.startupF + m.activeF + m.recoveryF;
        playerProgress = Math.min(1, s.moveFrame / totalF);
        if (s.moveFrame <= m.startupF) {
          isStartupPhase = true;
          playerAction = m.id === 'surge' ? 'powerup' : m.action;
        } else if (s.moveFrame <= m.startupF + m.activeF) {
          isActivePhase = true;
          playerAction = m.action;
        } else {
          playerAction = m.action;
        }
      }

      // Draw Vector Beam projectile visual during active frames of Vector Beam
      if (isActivePhase && s.activeMove?.id === 'beam') {
        const beamY = FLOOR_Y - 58;
        ctx.fillStyle = 'rgba(168,85,247,0.34)';
        ctx.fillRect(s.playerX + 26, beamY - 12, dx - (s.playerX + 26) + 12, 24);
        ctx.fillStyle = '#e9d5ff';
        ctx.fillRect(s.playerX + 26, beamY - 4, dx - (s.playerX + 26) + 12, 8);
      }

      // Actual In-Game Player Striker Rig (left)
      if (playerRigRef.current) {
        drawRigToCanvas(ctx, {
          rig: playerRigRef.current,
          x: s.playerX,
          y: FLOOR_Y,
          facing: 1,
          action: playerAction,
          actionProgress: playerProgress,
          runPhase: s.timeSec * 8,
          vy: 0,
          time: s.timeSec,
          dt,
          appearance: playerAppearance,
          isWindup: isStartupPhase,
          glowAlpha: 0.34,
        });
      }

      // Actual In-Game Boss Rig (right)
      if (bossRigRef.current && bossAppearance) {
        const bossAction: FighterAction =
          s.dummyHitstun > 0.28
            ? 'staggered'
            : s.dummyHitstun > 0
              ? 'hitstun'
              : 'idle';
        drawRigToCanvas(ctx, {
          rig: bossRigRef.current,
          x: dx,
          y: FLOOR_Y,
          facing: -1,
          action: bossAction,
          actionProgress: s.dummyHitstun > 0 ? 0.5 : 0,
          runPhase: 0,
          vy: 0,
          time: s.timeSec + 0.35,
          dt,
          appearance: bossAppearance,
          flashWhite: s.dummyFlash > 0,
          glowAlpha: isPaperCutout ? 0 : 0.36,
        });
      }

      // Optional hurtbox & active hitbox overlay for frame-data inspection
      if (showHitboxesRef.current) {
        // Boss hurtbox
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(dx - 32, FLOOR_Y - 122, 64, 122);
        ctx.setLineDash([]);

        // Active attack hitbox
        if (isActivePhase && s.activeMove) {
          const m = s.activeMove;
          const hbX = m.id === 'beam' ? s.playerX + 26 : s.playerX + 18;
          const hbW = m.id === 'beam' ? Math.max(80, dx - (s.playerX + 26) + 20) : 112;
          ctx.fillStyle = `${m.color}38`;
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 2;
          ctx.fillRect(hbX, FLOOR_Y - 102, hbW, 74);
          ctx.strokeRect(hbX, FLOOR_Y - 102, hbW, 74);
        }
      }

      // Boss nameplate above head
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(boss ? boss.name.toUpperCase() : 'LAB DUMMY', dx, 68);

      // Compact HP bar right under nameplate
      const hpBarW = 104;
      const hpPct = Math.max(0, Math.min(1, s.dummyHp / s.dummyMaxHp));
      ctx.fillStyle = 'rgba(9,9,11,0.85)';
      ctx.fillRect(dx - hpBarW / 2, 74, hpBarW, 6);
      ctx.fillStyle = isPaperCutout ? '#e11d48' : accent;
      ctx.fillRect(dx - hpBarW / 2, 74, hpBarW * hpPct, 6);
      ctx.strokeStyle = 'rgba(226,232,240,0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(dx - hpBarW / 2, 74, hpBarW, 6);

      // Floating last hit number
      if (s.lastHit > 0 && s.timeSec - s.lastHitTimeSec < 0.85) {
        const age = s.timeSec - s.lastHitTimeSec;
        ctx.font = `900 ${s.lastHitCrit ? 28 : 22}px ui-monospace, monospace`;
        ctx.fillStyle = s.lastHitCrit ? '#fde047' : '#f8fafc';
        ctx.fillText(
          `-${s.lastHit}${s.lastHitCrit ? '!' : ''}`,
          dx + 28,
          FLOOR_Y - 112 - age * 36,
        );
      }

      // Hit particles
      for (const p of s.particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }

      ctx.restore();
    },
    [boss, bossAppearance, playerAppearance],
  );

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const stepping = !pausedRef.current;
      if (stepping) {
        stepOneFrame();
      }
      drawCanvas(stepping ? 1 / 60 : 0);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stepOneFrame, drawCanvas]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (k === 'z') triggerMove(LAB_MOVES[0]);
      else if (k === 'x') triggerMove(LAB_MOVES[1]);
      else if (k === 'c') triggerMove(LAB_MOVES[2]);
      else if (e.code === 'Space') {
        e.preventDefault();
        triggerMove(LAB_MOVES[3]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerMove]);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-700/80 bg-stone-900/80 p-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Swords className="h-4 w-4 text-amber-300" />
          <span className="text-xs font-bold uppercase tracking-wider text-stone-200">
            Target Dummy:
          </span>
          <select
            value={boss?.id ?? ''}
            onChange={(e) => {
              onSelectBoss(e.target.value);
              resetDummy();
            }}
            className="rounded-lg border border-stone-600 bg-stone-950 px-2.5 py-1 text-xs font-semibold text-stone-100 max-w-[300px]"
          >
            {availableBosses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.sourceLabel})
              </option>
            ))}
          </select>
          {has3DModel && (
            <span className="inline-flex items-center gap-1 rounded border border-sky-400/45 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-200">
              <Box className="h-3 w-3" />
              3D Rig
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowHitboxes((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              showHitboxes
                ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                : 'border-stone-600 bg-stone-900 text-stone-300 hover:border-stone-400'
            }`}
          >
            Hitboxes: {showHitboxes ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-100 hover:border-amber-300/60 cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Resume' : 'Freeze Frame'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPaused(true);
              stepOneFrame();
              drawCanvas(1 / 60);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Step +1f
          </button>
          <button
            type="button"
            onClick={resetDummy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:border-rose-400/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Canvas Arena */}
      <div className="rounded-2xl border border-stone-700/90 bg-[#090d16] p-3 shadow-xl">
        <canvas
          ref={canvasRef}
          className="w-full h-[264px] sm:h-[304px] rounded-xl object-contain bg-[#090d16]"
        />
        {/* Live Frame Data Timeline */}
        <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-stone-300">
          <span>
            Frame #{hud.frame} · <strong className="text-amber-300">{hud.moveName}</strong>
          </span>
          <span className="text-sky-300">{hud.phaseLabel}</span>
          <span>Dummy HP: {hud.dummyHpPct}%</span>
        </div>
        <div className="mt-1.5 h-2 rounded-full bg-stone-950 border border-stone-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-amber-300 to-rose-400 transition-[width] duration-75"
            style={{ width: `${Math.round(hud.moveProgress * 100)}%` }}
          />
        </div>
      </div>

      {/* Move Trigger Pads */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {LAB_MOVES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => triggerMove(m)}
            className="sv-btn-bevel rounded-xl border bg-stone-900/90 p-3 text-left cursor-pointer hover:brightness-110 transition-all"
            style={{ borderColor: `${m.color}88` }}
          >
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>{m.name}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-950 border border-stone-700 text-stone-300">
                {m.keyHint}
              </span>
            </div>
            <div className="mt-1 text-[10px] font-mono text-stone-400">
              {m.damage} DMG · {m.startupF}f / {m.activeF}f / {m.recoveryF}f
            </div>
          </button>
        ))}
      </div>

      {/* Live DPS Readout Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center font-mono">
        <div className="rounded-xl border border-amber-500/35 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Live DPS</div>
          <div className="text-xl font-black text-amber-300">{hud.dps}</div>
        </div>
        <div className="rounded-xl border border-rose-500/35 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Peak DPS</div>
          <div className="text-xl font-black text-rose-300">{hud.peakDps}</div>
        </div>
        <div className="rounded-xl border border-sky-500/35 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Total DMG</div>
          <div className="text-xl font-black text-sky-300">{hud.totalDamage}</div>
        </div>
        <div className="rounded-xl border border-emerald-500/35 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Combo / Max</div>
          <div className="text-xl font-black text-emerald-300">
            {hud.combo} / {hud.maxCombo}
          </div>
        </div>
        <div className="rounded-xl border border-stone-700 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Last Hit</div>
          <div className="text-xl font-black text-white">{hud.lastHit}</div>
        </div>
      </div>
    </div>
  );
}
