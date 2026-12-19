import { Pause, Play, RotateCcw, SkipForward, Swords } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { BossCatalogEntry } from '../game/bossCatalog';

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
}

const LAB_MOVES: LabMove[] = [
  { id: 'light', name: 'Light Jab', keyHint: 'Z', damage: 14, startupF: 6, activeF: 5, recoveryF: 9, knockback: 18, color: '#38bdf8' },
  { id: 'heavy', name: 'Heavy Cleave', keyHint: 'X', damage: 38, startupF: 14, activeF: 7, recoveryF: 15, knockback: 46, color: '#f97316' },
  { id: 'beam', name: 'Vector Beam', keyHint: 'C', damage: 28, startupF: 10, activeF: 12, recoveryF: 12, knockback: 26, color: '#a855f7' },
  { id: 'surge', name: 'Surge Nova', keyHint: 'Space', damage: 68, startupF: 16, activeF: 14, recoveryF: 20, knockback: 60, color: '#facc15' },
];

interface SimState {
  frame: number;
  activeMove: LabMove | null;
  moveFrame: number;
  hitAppliedForMove: boolean;
  dummyX: number;
  dummyVx: number;
  dummyFlash: number;
  dummyHp: number;
  dummyMaxHp: number;
  totalDamage: number;
  hits: number;
  combo: number;
  maxCombo: number;
  lastHit: number;
  lastHitTimeSec: number;
  hitLog: Array<{ timeSec: number; dmg: number }>;
  peakDps: number;
  particles: Array<{ x: number; y: number; vx: number; vy: number; color: string; life: number }>;
}

const INITIAL_SIM = (): SimState => ({
  frame: 0,
  activeMove: null,
  moveFrame: 0,
  hitAppliedForMove: false,
  dummyX: 0,
  dummyVx: 0,
  dummyFlash: 0,
  dummyHp: 500,
  dummyMaxHp: 500,
  totalDamage: 0,
  hits: 0,
  combo: 0,
  maxCombo: 0,
  lastHit: 0,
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
  const [paused, setPaused] = useState(false);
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

  const resetDummy = useCallback(() => {
    simRef.current = INITIAL_SIM();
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
  }, []);

  const triggerMove = useCallback((move: LabMove) => {
    const s = simRef.current;
    s.activeMove = move;
    s.moveFrame = 0;
    s.hitAppliedForMove = false;
  }, []);

  const stepOneFrame = useCallback(() => {
    const s = simRef.current;
    const nowSec = s.frame / 60;
    s.frame += 1;

    if (s.dummyFlash > 0) s.dummyFlash = Math.max(0, s.dummyFlash - 1 / 60);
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

    if (s.activeMove) {
      const m = s.activeMove;
      const totalF = m.startupF + m.activeF + m.recoveryF;
      s.moveFrame += 1;
      moveName = m.name;
      moveProgress = Math.min(1, s.moveFrame / totalF);
      if (s.moveFrame <= m.startupF) {
        phaseLabel = `Startup (${s.moveFrame}/${m.startupF}f)`;
      } else if (s.moveFrame <= m.startupF + m.activeF) {
        phaseLabel = `Active (${s.moveFrame - m.startupF}/${m.activeF}f)`;
        if (!s.hitAppliedForMove) {
          s.hitAppliedForMove = true;
          const isCrit = m.id === 'surge' || Math.random() < 0.22;
          const dealt = Math.round(m.damage * (isCrit ? 1.5 : 1));
          s.totalDamage += dealt;
          s.hits += 1;
          s.combo += 1;
          s.maxCombo = Math.max(s.maxCombo, s.combo);
          s.lastHit = dealt;
          s.lastHitTimeSec = nowSec;
          s.dummyHp = s.dummyHp - dealt <= 0 ? s.dummyMaxHp : s.dummyHp - dealt;
          s.dummyFlash = 0.16;
          s.dummyVx = m.knockback * 0.22;
          s.hitLog.push({ timeSec: nowSec, dmg: dealt });
          for (let k = 0; k < (isCrit ? 18 : 10); k += 1) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 5;
            s.particles.push({
              x: 470 + s.dummyX,
              y: 155,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 2,
              color: isCrit ? '#fde047' : m.color,
              life: 14 + Math.floor(Math.random() * 14),
            });
          }
        }
      } else if (s.moveFrame <= totalF) {
        phaseLabel = `Recovery (${s.moveFrame - m.startupF - m.activeF}/${m.recoveryF}f)`;
      } else {
        s.activeMove = null;
        s.moveFrame = 0;
      }
    }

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

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const s = simRef.current;
    const accent = boss?.accentHex ?? '#38bdf8';

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, W, H);

    // Subtle lab grid
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Spotlight + floor
    const spot = ctx.createRadialGradient(470, 110, 16, 470, 140, 220);
    spot.addColorStop(0, `${accent}33`);
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#141a29';
    ctx.fillRect(0, 220, W, H - 220);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 220, W, 2);

    // Striker Avatar (left)
    const lunge = s.activeMove && s.moveFrame > s.activeMove.startupF && s.moveFrame <= s.activeMove.startupF + s.activeMove.activeF ? 165 : 0;
    const px = 210 + lunge;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px, 126, 13, 0, Math.PI * 2);
    ctx.moveTo(px, 139);
    ctx.lineTo(px, 184);
    ctx.moveTo(px, 184);
    ctx.lineTo(px - 14, 218);
    ctx.moveTo(px, 184);
    ctx.lineTo(px + 14, 218);
    ctx.moveTo(px, 152);
    ctx.lineTo(px + (lunge > 0 ? 34 : 18), 148);
    ctx.stroke();

    // Active hitbox visualization during Active frames
    if (s.activeMove && s.moveFrame > s.activeMove.startupF && s.moveFrame <= s.activeMove.startupF + s.activeMove.activeF) {
      ctx.fillStyle = `${s.activeMove.color}44`;
      ctx.strokeStyle = s.activeMove.color;
      ctx.lineWidth = 2;
      ctx.fillRect(px + 20, 120, 105, 62);
      ctx.strokeRect(px + 20, 120, 105, 62);
    }

    // Target Boss / Training Dummy (right)
    const dx = 470 + s.dummyX;
    const bodyCol = s.dummyFlash > 0 ? '#ffffff' : accent;
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dx, 122, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(dx - 16, 140, 32, 50);
    ctx.strokeRect(dx - 16, 140, 32, 50);
    ctx.fillRect(dx - 12, 190, 9, 29);
    ctx.fillRect(dx + 3, 190, 9, 29);

    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(boss ? boss.name.toUpperCase() : 'LAB DUMMY', dx, 95);

    // Floating last hit
    if (s.lastHit > 0 && s.frame / 60 - s.lastHitTimeSec < 0.85) {
      ctx.font = '900 24px ui-monospace, monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`-${s.lastHit}`, dx + 26, 118 - (s.frame / 60 - s.lastHitTimeSec) * 32);
    }

    // Hit particles
    for (const p of s.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
  }, [boss]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (!pausedRef.current) {
        stepOneFrame();
      }
      drawCanvas();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stepOneFrame, drawCanvas]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
            className="rounded-lg border border-stone-600 bg-stone-950 px-2.5 py-1 text-xs font-semibold text-stone-100"
          >
            {availableBosses.slice(0, 80).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.sourceLabel})
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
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
              drawCanvas();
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
          width={680}
          height={250}
          className="w-full h-[250px] sm:h-[290px] rounded-xl object-contain bg-[#090d16]"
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
