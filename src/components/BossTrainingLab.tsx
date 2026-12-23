import {
  Box,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
  Volume2,
  Wind,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BossCatalogEntry } from '../game/bossCatalog';
import { triggerGamepadRumble } from '../game/gamepadHaptics';
import {
  TRAINING_LAB_BUFFER_SEC,
  hasActiveDomDialog,
  isEditableKeyboardTarget,
} from '../game/inputBuffer';
import type { RigState, StickAppearance } from '../game/rig';
import { SOUTH_PARK_BOYS, type SouthParkCharacterSpec } from '../game/southPark';
import { computeCardboardFlapOffset } from '../game/southParkExtras';
import { THEMED_UNIVERSES, type UniverseCharacterSpec } from '../game/themedUniverses';
import {
  buildLabBossMoveset,
  evaluateLabDefenseTiming,
  getLabMeleeTuning,
  getLabRangedTuning,
  getLabTransformDamageMult,
  mapLabBossActionTo3DClip,
  type LabBossAttackDef,
  type LabPracticeMode,
} from '../game/trainingLabLogic';
import { getTransformAudioProfile } from '../game/transformAudioProfile';
import { PLAYER_TRANSFORMATION_MODES } from '../game/transformations';
import type { FighterAction } from '../game/types';
import {
  MELEE_WEAPONS,
  RANGED_WEAPONS,
  type MeleeWeaponId,
  type RangedWeaponId,
} from '../game/weapons';
import {
  buildBossRigAppearance,
  buildPlayerRigAppearance,
  createSettledRig,
  drawRigToCanvas,
} from '../rendering/canvas2dRigAdapter';
import {
  matchFinale3DBossId,
  type Finale3DClipName,
} from '../rendering/finale3DBossManifest';

const LazyFinale3DBossViewer = lazy(() =>
  import('../rendering/Finale3DBossViewer').then((m) => ({ default: m.Finale3DBossViewer })),
);

import type { AudioVolumesPatch } from './VolumeControlButton';
import { ModeShellHeader } from './ModeShellHeader';
import { ModePauseOverlay } from './ModePauseOverlay';
import { useGameClockControl } from '../hooks/useGameClockControl';
import {
  applyBodyGameState,
  resolveBodyGameState,
  resolveModeEscapeAction,
} from '../game/modeShellChrome';

interface BossTrainingLabProps {
  boss: BossCatalogEntry | null;
  availableBosses: BossCatalogEntry[];
  onSelectBoss: (bossId: string) => void;
  onPlayTransformSfx?: (tier: number) => void;
  muted?: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedFlashing?: boolean;
  onToggleMute?: () => void;
  onChangeVolumes?: (patch: AudioVolumesPatch) => void;
  onToggleReducedFlashing?: () => void;
  onNextTrack?: () => void;
  onExitToGallery?: () => void;
}

interface LabSkinOption {
  id: string;
  label: string;
  group: 'Core' | 'South Park' | 'Themed';
  primaryColor: number;
  glowColor: number;
  southParkSpec?: SouthParkCharacterSpec;
  themedSpec?: UniverseCharacterSpec;
}

function buildLabSkinOptions(): LabSkinOption[] {
  const options: LabSkinOption[] = [
    {
      id: 'default_striker',
      label: 'Striker (Default)',
      group: 'Core',
      primaryColor: 0x0ea5e9,
      glowColor: 0x38bdf8,
    },
  ];
  for (const boy of Object.values(SOUTH_PARK_BOYS)) {
    options.push({
      id: `sp_${boy.id}`,
      label: boy.name,
      group: 'South Park',
      primaryColor: boy.coatColor,
      glowColor: boy.accentColor,
      southParkSpec: boy,
    });
  }
  for (const uni of Object.values(THEMED_UNIVERSES)) {
    const hero = uni.heroes[0];
    if (!hero) continue;
    options.push({
      id: `uni_${uni.id}_${hero.id}`,
      label: `${hero.name} (${uni.shortLabel})`,
      group: 'Themed',
      primaryColor: hero.primaryColor,
      glowColor: hero.accentColor,
      themedSpec: hero,
    });
  }
  return options;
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

const BASE_LAB_MOVES: LabMove[] = [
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
    name: 'Ranged Burst',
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
  playerFlash: number;
  playerInvulnF: number;
  playerDodgeShiftX: number;
  playerActionOverride: FighterAction | null;
  playerActionOverrideF: number;
  dummyX: number;
  dummyVx: number;
  dummyFlash: number;
  dummyHitstun: number;
  dummyHp: number;
  dummyMaxHp: number;
  // Boss Attack Practice AI state
  bossAttackIdx: number;
  bossAttack: LabBossAttackDef | null;
  bossAttackFrame: number;
  bossAttackResolved: boolean;
  bossCooldownF: number;
  bossStaggerF: number;
  // Defense feedback
  perfectParries: number;
  perfectDodges: number;
  defenseStreak: number;
  hitsTaken: number;
  bannerText: string;
  bannerColor: string;
  bannerLifeF: number;
  // DPS metrics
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
  playerFlash: 0,
  playerInvulnF: 0,
  playerDodgeShiftX: 0,
  playerActionOverride: null,
  playerActionOverrideF: 0,
  dummyX: 0,
  dummyVx: 0,
  dummyFlash: 0,
  dummyHitstun: 0,
  dummyHp: 500,
  dummyMaxHp: 500,
  bossAttackIdx: 0,
  bossAttack: null,
  bossAttackFrame: 0,
  bossAttackResolved: false,
  bossCooldownF: 36,
  bossStaggerF: 0,
  perfectParries: 0,
  perfectDodges: 0,
  defenseStreak: 0,
  hitsTaken: 0,
  bannerText: '',
  bannerColor: '#facc15',
  bannerLifeF: 0,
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
  onPlayTransformSfx,
  muted = false,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedFlashing = false,
  onToggleMute = () => {},
  onChangeVolumes,
  onToggleReducedFlashing,
  onNextTrack,
  onExitToGallery = () => {},
}: BossTrainingLabProps) {
  const skinOptions = useMemo(() => buildLabSkinOptions(), []);
  const [pauseMenuOpen, setPauseMenuOpen] = useState(false);
  const pauseMenuOpenRef = useRef(false);
  pauseMenuOpenRef.current = pauseMenuOpen;
  const reducedFlashingRef = useRef(reducedFlashing);
  reducedFlashingRef.current = reducedFlashing;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimState>(INITIAL_SIM());
  const pausedRef = useRef(false);
  const showHitboxesRef = useRef(true);
  const playerRigRef = useRef<RigState | null>(null);
  const bossRigRef = useRef<RigState | null>(null);
  const bossRigKeyRef = useRef<string>('');

  const [paused, setPaused] = useState(false);
  const labClock = useGameClockControl({
    modeId: 'training_lab',
    paused: paused || pauseMenuOpen,
    isRunActive: true,
    onAutoPause: () => {
      setPauseMenuOpen(true);
    },
  });
  const [showHitboxes, setShowHitboxes] = useState(true);
  const [practiceMode, setPracticeMode] = useState<LabPracticeMode>('sandbox');
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [skinId, setSkinId] = useState<string>('default_striker');
  const [meleeWeapon, setMeleeWeapon] = useState<MeleeWeaponId>('sword');
  const [rangedWeapon, setRangedWeapon] = useState<RangedWeaponId>('beam_laser');
  const [transformTier, setTransformTier] = useState<number>(1);
  const [boss3DClip, setBoss3DClip] = useState<Finale3DClipName>('idle');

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
    perfectParries: 0,
    perfectDodges: 0,
    defenseStreak: 0,
    hitsTaken: 0,
  });

  const practiceModeRef = useRef<LabPracticeMode>(practiceMode);
  practiceModeRef.current = practiceMode;
  pausedRef.current = paused || pauseMenuOpen;
  showHitboxesRef.current = showHitboxes;

  useEffect(() => {
    applyBodyGameState(
      resolveBodyGameState({
        paused: paused || pauseMenuOpen,
        isRunActive: true,
      }),
    );
  }, [paused, pauseMenuOpen]);

  useEffect(() => {
    return () => applyBodyGameState('title');
  }, []);

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (hasActiveDomDialog()) return;
      e.preventDefault();
      e.stopPropagation();
      const action = resolveModeEscapeAction({
        hasNestedOverlay: false,
        exitConfirmOpen: false,
        paused: pauseMenuOpenRef.current,
        isRunActive: true,
      });
      if (action === 'pause') {
        setPauseMenuOpen(true);
      } else if (action === 'resume') {
        setPauseMenuOpen(false);
      } else {
        onExitToGallery();
      }
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [onExitToGallery]);

  const selectedSkin = useMemo(
    () => skinOptions.find((s) => s.id === skinId) ?? skinOptions[0],
    [skinOptions, skinId],
  );
  const isPlayerPaper = Boolean(selectedSkin.southParkSpec);
  const effectiveTransformTier = isPlayerPaper ? 1 : transformTier;

  const matched3DBossId = useMemo(
    () => (boss ? matchFinale3DBossId(boss.id, boss.name) : null),
    [boss],
  );

  // Drop back to 2D automatically if switching to a boss without a 3D showcase model
  useEffect(() => {
    if (!matched3DBossId && viewMode === '3d') {
      setViewMode('2d');
    }
  }, [matched3DBossId, viewMode]);

  const bossMoveset = useMemo(
    () =>
      buildLabBossMoveset({
        kind: boss?.kind ?? 'creator',
        specialStyle: boss?.creatorProfile?.specialStyle,
      }),
    [boss?.id, boss?.kind, boss?.creatorProfile?.specialStyle],
  );
  const bossMovesetRef = useRef(bossMoveset);
  bossMovesetRef.current = bossMoveset;

  const labMoves = useMemo<LabMove[]>(() => {
    const meleeTune = getLabMeleeTuning(meleeWeapon);
    const rangedTune = getLabRangedTuning(rangedWeapon);
    const tfMult = getLabTransformDamageMult(effectiveTransformTier);
    const meleeDef = MELEE_WEAPONS.find((w) => w.id === meleeWeapon);
    const rangedDef = RANGED_WEAPONS.find((w) => w.id === rangedWeapon);

    return BASE_LAB_MOVES.map((m) => {
      if (m.id === 'light' || m.id === 'heavy') {
        return {
          ...m,
          name: m.id === 'light' ? `${meleeDef?.shortLabel ?? 'Blade'} Jab` : `${meleeDef?.shortLabel ?? 'Blade'} Cleave`,
          damage: Math.max(4, Math.round(m.damage * meleeTune.damageMult * tfMult)),
          startupF: Math.max(3, m.startupF + meleeTune.startupDeltaF),
          activeF: Math.max(3, m.activeF + meleeTune.activeDeltaF),
          color: isPlayerPaper ? '#cbd5e1' : meleeTune.color,
        };
      }
      if (m.id === 'beam') {
        return {
          ...m,
          name: rangedDef?.shortLabel ?? m.name,
          damage: Math.max(6, Math.round(m.damage * rangedTune.damageMult * tfMult)),
          startupF: Math.max(4, m.startupF + rangedTune.startupDeltaF),
          activeF: Math.max(4, m.activeF + rangedTune.activeDeltaF),
          color: isPlayerPaper ? '#94a3b8' : rangedTune.color,
        };
      }
      return {
        ...m,
        damage: Math.round(m.damage * tfMult),
        color: isPlayerPaper ? '#e11d48' : m.color,
      };
    });
  }, [meleeWeapon, rangedWeapon, effectiveTransformTier, isPlayerPaper]);

  const playerAppearance = useMemo<StickAppearance>(() => {
    const base = buildPlayerRigAppearance(1.22, false, {
      primaryColor: selectedSkin.primaryColor,
      glowColor: selectedSkin.glowColor,
      meleeWeapon,
    });
    const normScale = selectedSkin.southParkSpec
      ? 1.22 / (selectedSkin.southParkSpec.heightMult || 1)
      : selectedSkin.themedSpec
        ? 1.22 / (selectedSkin.themedSpec.scale || 1)
        : 1.22;
    return {
      ...base,
      scale: normScale,
      rangedWeapon,
      transformTier: isPlayerPaper ? 1 : effectiveTransformTier,
      southParkSpec: selectedSkin.southParkSpec,
      themedSpec: selectedSkin.themedSpec,
    };
  }, [selectedSkin, meleeWeapon, rangedWeapon, effectiveTransformTier, isPlayerPaper]);

  const bossAppearance = useMemo(
    () => (boss ? buildBossRigAppearance(boss, 1.48, false) : null),
    [boss],
  );

  // Initialize settled rigs whenever appearance changes so limbs/scarves never pop on frame 0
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

  const spawnBurst = (x: number, y: number, color: string, count: number) => {
    const s = simRef.current;
    for (let k = 0; k < count; k += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        color,
        life: 14 + Math.floor(Math.random() * 14),
      });
    }
  };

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
    setBoss3DClip('idle');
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
      perfectParries: 0,
      perfectDodges: 0,
      defenseStreak: 0,
      hitsTaken: 0,
    });
  }, [bossAppearance]);

  const pendingMoveRef = useRef<{ move: LabMove; timer: number } | null>(null);
  const pendingDefenseRef = useRef<{ kind: 'parry' | 'dodge'; timer: number } | null>(null);

  const triggerMove = useCallback((move: LabMove) => {
    const s = simRef.current;
    if (s.activeMove) {
      const totalF = s.activeMove.startupF + s.activeMove.activeF + s.activeMove.recoveryF;
      if (totalF - s.moveFrame > 6) {
        pendingMoveRef.current = { move, timer: TRAINING_LAB_BUFFER_SEC.move };
        return;
      }
    }
    pendingMoveRef.current = null;
    s.activeMove = move;
    s.moveFrame = 0;
    s.hitAppliedForMove = false;
  }, []);

  const triggerDefense = useCallback((kind: 'parry' | 'dodge') => {
    const s = simRef.current;
    if (kind === 'dodge') {
      s.playerDodgeShiftX = -54;
      s.playerActionOverride = 'dash';
      s.playerActionOverrideF = 16;
    } else {
      s.playerActionOverride = 'block';
      s.playerActionOverrideF = 18;
    }

    if (practiceModeRef.current === 'sandbox' || !s.bossAttack) {
      s.bannerText = kind === 'parry' ? 'PARRY STANCE' : 'EVADE ROLL';
      s.bannerColor = kind === 'parry' ? '#facc15' : '#38bdf8';
      s.bannerLifeF = 24;
      return;
    }

    const res = evaluateLabDefenseTiming({
      mode: practiceModeRef.current,
      inputKind: kind,
      attack: s.bossAttack,
      moveFrame: s.bossAttackFrame,
    });

    s.bannerText = res.label;
    s.bannerColor = res.color;
    s.bannerLifeF = 44;

    if (res.grade === 'perfect') {
      s.playerInvulnF = Math.max(s.playerInvulnF, res.playerInvulnF);
      s.bossAttackResolved = true;
      s.defenseStreak += 1;
      if (kind === 'parry') {
        s.perfectParries += 1;
        s.bossStaggerF = res.bossStaggerF;
        s.dummyFlash = 0.22;
        s.bossAttack = null;
        s.bossCooldownF = 46;
        triggerGamepadRumble('parry');
        spawnBurst(PLAYER_HOME_X + 64, FLOOR_Y - 62, '#facc15', 22);
      } else {
        s.perfectDodges += 1;
        triggerGamepadRumble('dodge');
        spawnBurst(PLAYER_HOME_X - 18, FLOOR_Y - 52, '#38bdf8', 18);
      }
    } else if (res.grade === 'good') {
      s.playerInvulnF = Math.max(s.playerInvulnF, res.playerInvulnF);
      s.bossAttackResolved = true;
      spawnBurst(PLAYER_HOME_X + 34, FLOOR_Y - 56, '#cbd5e1', 8);
    } else {
      s.defenseStreak = 0;
    }
  }, []);

  const triggerDefenseBuffered = useCallback((kind: 'parry' | 'dodge') => {
    const s = simRef.current;
    // Never delay parry/dodge timing during live boss defense practice.
    const liveBossThreat = practiceModeRef.current !== 'sandbox' && Boolean(s.bossAttack);
    if (!liveBossThreat && s.playerActionOverrideF > 4) {
      pendingDefenseRef.current = { kind, timer: TRAINING_LAB_BUFFER_SEC.defense };
      return;
    }
    pendingDefenseRef.current = null;
    triggerDefense(kind);
  }, [triggerDefense]);

  const handleSelectTransform = (tier: number) => {
    setTransformTier(tier);
    if (!isPlayerPaper) {
      onPlayTransformSfx?.(tier);
      const s = simRef.current;
      s.playerActionOverride = 'powerup';
      s.playerActionOverrideF = 26;
      const profile = getTransformAudioProfile(tier);
      s.bannerText = `${profile.label.toUpperCase()}!`;
      s.bannerColor = tier >= 9 ? '#e2e8f0' : tier >= 7 ? '#38bdf8' : '#facc15';
      s.bannerLifeF = 48;
      triggerGamepadRumble(tier >= 7 ? 'enrage' : 'heavy');
      spawnBurst(PLAYER_HOME_X, FLOOR_Y - 56, s.bannerColor, 18 + tier * 2);
    }
  };

  const boss3DClipRef = useRef<Finale3DClipName>('idle');
  const set3DClipIfChanged = useCallback((next: Finale3DClipName) => {
    if (boss3DClipRef.current !== next) {
      boss3DClipRef.current = next;
      setBoss3DClip(next);
    }
  }, []);

  const stepOneFrame = useCallback(() => {
    const s = simRef.current;
    const dt = 1 / 60;
    const nowSec = s.frame * dt;
    s.frame += 1;
    s.timeSec += dt;

    if (s.dummyFlash > 0) s.dummyFlash = Math.max(0, s.dummyFlash - dt);
    if (s.dummyHitstun > 0) s.dummyHitstun = Math.max(0, s.dummyHitstun - dt);
    if (s.playerFlash > 0) s.playerFlash = Math.max(0, s.playerFlash - dt);
    if (s.playerInvulnF > 0) s.playerInvulnF -= 1;
    if (s.playerActionOverrideF > 0) {
      s.playerActionOverrideF -= 1;
      if (s.playerActionOverrideF === 0) s.playerActionOverride = null;
    }
    if (s.bannerLifeF > 0) s.bannerLifeF -= 1;
    s.playerDodgeShiftX *= 0.86;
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
    let targetPlayerX = PLAYER_HOME_X + s.playerDodgeShiftX;

    // Player attack timeline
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
          if (isCrit) {
            triggerGamepadRumble(m.id === 'surge' ? 'overcrit' : 'crit');
          }
          spawnBurst(BOSS_HOME_X + s.dummyX, FLOOR_Y - 58, isCrit ? '#fde047' : m.color, isCrit ? 18 : 10);
        }
      } else if (s.moveFrame <= totalF) {
        phaseLabel = `Recovery (${s.moveFrame - m.startupF - m.activeF}/${m.recoveryF}f)`;
        targetPlayerX = PLAYER_HOME_X;
      } else {
        s.activeMove = null;
        s.moveFrame = 0;
      }
    }

    // Consume buffered move/defense presses on the first free frame.
    if (pendingMoveRef.current) {
      if (!s.activeMove) {
        const nextMove = pendingMoveRef.current.move;
        pendingMoveRef.current = null;
        s.activeMove = nextMove;
        s.moveFrame = 0;
        s.hitAppliedForMove = false;
      } else {
        pendingMoveRef.current.timer -= dt;
        if (pendingMoveRef.current.timer <= 0) pendingMoveRef.current = null;
      }
    }
    if (pendingDefenseRef.current) {
      if (s.playerActionOverrideF <= 4) {
        const nextKind = pendingDefenseRef.current.kind;
        pendingDefenseRef.current = null;
        triggerDefense(nextKind);
      } else {
        pendingDefenseRef.current.timer -= dt;
        if (pendingDefenseRef.current.timer <= 0) pendingDefenseRef.current = null;
      }
    }

    // Boss Attack Practice AI loop (Parry / Dodge Training)
    let derivedBossAction: FighterAction =
      s.dummyHitstun > 0.28 ? 'staggered' : s.dummyHitstun > 0 ? 'hitstun' : 'idle';

    if (practiceModeRef.current !== 'sandbox') {
      if (s.bossStaggerF > 0) {
        s.bossStaggerF -= 1;
        derivedBossAction = 'staggered';
        phaseLabel = `BOSS STAGGERED (${s.bossStaggerF}f)`;
        moveName = 'Open for Riposte!';
      } else if (s.bossAttack) {
        const atk = s.bossAttack;
        const total = atk.windupF + atk.activeF + atk.recoveryF;
        s.bossAttackFrame += 1;
        moveName = atk.label;
        moveProgress = Math.min(1, s.bossAttackFrame / total);
        if (s.bossAttackFrame <= atk.windupF) {
          derivedBossAction = 'windup';
          const framesToImpact = atk.windupF - s.bossAttackFrame + 1;
          const inWindow = framesToImpact <= atk.perfectWindowF;
          phaseLabel = inWindow
            ? `PRESS ${practiceModeRef.current === 'parry' ? 'F (PARRY)' : 'SHIFT (DODGE)'}!`
            : `Boss Windup (${framesToImpact}f)`;
        } else if (s.bossAttackFrame <= atk.windupF + atk.activeF) {
          derivedBossAction = atk.action;
          phaseLabel = `Boss Active!`;
          if (!s.bossAttackResolved) {
            s.bossAttackResolved = true;
            if (s.playerInvulnF <= 0) {
              s.hitsTaken += 1;
              s.defenseStreak = 0;
              s.playerFlash = 0.2;
              s.bannerText = `HIT! -${atk.damage}`;
              s.bannerColor = '#fb7185';
              s.bannerLifeF = 34;
              spawnBurst(PLAYER_HOME_X, FLOOR_Y - 56, '#fb7185', 14);
            }
          }
        } else if (s.bossAttackFrame <= total) {
          derivedBossAction = atk.action;
          phaseLabel = `Boss Recovery`;
        } else {
          s.bossAttack = null;
          s.bossCooldownF = 44;
        }
      } else {
        s.bossCooldownF -= 1;
        if (s.bossCooldownF <= 0) {
          const moves = bossMovesetRef.current;
          s.bossAttack = moves[s.bossAttackIdx % moves.length] ?? null;
          s.bossAttackIdx += 1;
          s.bossAttackFrame = 0;
          s.bossAttackResolved = false;
        }
      }
    }

    set3DClipIfChanged(mapLabBossActionTo3DClip(derivedBossAction));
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
      perfectParries: s.perfectParries,
      perfectDodges: s.perfectDodges,
      defenseStreak: s.defenseStreak,
      hitsTaken: s.hitsTaken,
    });
  }, [set3DClipIfChanged]);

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

      if (!isPaperCutout) {
        const spot = ctx.createRadialGradient(BOSS_HOME_X, 104, 16, BOSS_HOME_X, 136, 230);
        spot.addColorStop(0, `${accent}30`);
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      ctx.fillStyle = isPaperCutout ? '#252e3a' : '#141a29';
      ctx.fillRect(0, FLOOR_Y, LOGICAL_W, LOGICAL_H - FLOOR_Y);
      ctx.fillStyle = isPaperCutout ? '#475569' : accent;
      ctx.fillRect(0, FLOOR_Y, LOGICAL_W, 2);

      // Compute boss practice lunge offset
      let bossPracticeShiftX = 0;
      let bossAction: FighterAction =
        s.dummyHitstun > 0.28 ? 'staggered' : s.dummyHitstun > 0 ? 'hitstun' : 'idle';
      let bossWindup = false;
      let bossProgress = s.dummyHitstun > 0 ? 0.5 : 0;

      if (s.bossStaggerF > 0) {
        bossAction = 'staggered';
        bossProgress = 0.6;
      } else if (s.bossAttack) {
        const atk = s.bossAttack;
        const total = atk.windupF + atk.activeF + atk.recoveryF;
        bossProgress = Math.min(1, s.bossAttackFrame / total);
        if (s.bossAttackFrame <= atk.windupF) {
          bossAction = 'windup';
          bossWindup = true;
          bossPracticeShiftX = 14;
        } else if (s.bossAttackFrame <= atk.windupF + atk.activeF) {
          bossAction = atk.action;
          bossPracticeShiftX = -152;
        } else {
          bossAction = atk.action;
          bossPracticeShiftX = -60;
        }
      }

      // Contact shadows
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(s.playerX, FLOOR_Y + 3, 28, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const spFlapX = isPaperCutout
        ? computeCardboardFlapOffset(s.dummyHitstun, s.dummyFlash, s.timeSec)
        : 0;
      const dx = BOSS_HOME_X + s.dummyX + bossPracticeShiftX + spFlapX;
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(dx, FLOOR_Y + 3, 38, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boss Windup Telegraph Ring (for Parry / Dodge practice)
      if (bossWindup && s.bossAttack) {
        const framesToImpact = s.bossAttack.windupF - s.bossAttackFrame + 1;
        const pct = 1 - Math.max(0, framesToImpact / Math.max(1, s.bossAttack.windupF));
        const inPerfect = framesToImpact <= s.bossAttack.perfectWindowF;
        ctx.save();
        ctx.strokeStyle = inPerfect ? '#facc15' : s.bossAttack.color;
        ctx.lineWidth = inPerfect ? 3.5 : 2;
        ctx.globalAlpha = inPerfect ? 0.92 : 0.65;
        ctx.beginPath();
        ctx.arc(dx, FLOOR_Y - 62, 68 - pct * 34, 0, Math.PI * 2);
        ctx.stroke();
        if (inPerfect) {
          ctx.font = '900 13px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText(
            practiceModeRef.current === 'parry' ? 'PARRY!' : 'DODGE!',
            dx,
            FLOOR_Y - 134,
          );
        }
        ctx.restore();
      }

      // Determine player animation action
      let playerAction: FighterAction = 'idle';
      let playerProgress = 0;
      let isActivePhase = false;
      let isStartupPhase = false;
      if (s.playerActionOverride) {
        playerAction = s.playerActionOverride;
        playerProgress = 0.55;
      } else if (s.activeMove) {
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

      // Ranged beam visual
      if (isActivePhase && s.activeMove?.id === 'beam') {
        const beamY = FLOOR_Y - 58;
        ctx.fillStyle = `${s.activeMove.color}55`;
        ctx.fillRect(s.playerX + 26, beamY - 12, dx - (s.playerX + 26) + 12, 24);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(s.playerX + 26, beamY - 4, dx - (s.playerX + 26) + 12, 8);
      }

      // Player rig (left)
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
          flashWhite: s.playerFlash > 0 && !reducedFlashingRef.current,
          isBlocking: s.playerActionOverride === 'block',
          isWindup: isStartupPhase,
          glowAlpha: isPlayerPaper ? 0 : reducedFlashingRef.current ? 0.08 : 0.34,
        });
      }

      // Boss rig (right)
      if (bossRigRef.current && bossAppearance) {
        drawRigToCanvas(ctx, {
          rig: bossRigRef.current,
          x: dx,
          y: FLOOR_Y,
          facing: -1,
          action: bossAction,
          actionProgress: bossProgress,
          runPhase: 0,
          vy: 0,
          time: s.timeSec + 0.35,
          dt,
          appearance: bossAppearance,
          flashWhite: s.dummyFlash > 0 && !reducedFlashingRef.current,
          isWindup: bossWindup,
          glowAlpha: isPaperCutout ? 0 : reducedFlashingRef.current ? 0.08 : 0.36,
        });
      }

      // Optional hurtbox & active hitbox overlay
      if (showHitboxesRef.current) {
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(dx - 32, FLOOR_Y - 122, 64, 122);
        ctx.setLineDash([]);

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

        if (
          s.bossAttack &&
          s.bossAttackFrame > s.bossAttack.windupF &&
          s.bossAttackFrame <= s.bossAttack.windupF + s.bossAttack.activeF
        ) {
          ctx.fillStyle = 'rgba(244,63,94,0.28)';
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2;
          ctx.fillRect(dx - 118, FLOOR_Y - 104, 118, 78);
          ctx.strokeRect(dx - 118, FLOOR_Y - 104, 118, 78);
        }
      }

      // Boss nameplate + HP bar
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(boss ? boss.name.toUpperCase() : 'LAB DUMMY', dx, 68);
      const hpBarW = 104;
      const hpPct = Math.max(0, Math.min(1, s.dummyHp / s.dummyMaxHp));
      ctx.fillStyle = 'rgba(9,9,11,0.85)';
      ctx.fillRect(dx - hpBarW / 2, 74, hpBarW, 6);
      ctx.fillStyle = isPaperCutout ? '#e11d48' : accent;
      ctx.fillRect(dx - hpBarW / 2, 74, hpBarW * hpPct, 6);
      ctx.strokeStyle = 'rgba(226,232,240,0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(dx - hpBarW / 2, 74, hpBarW, 6);

      // Callout banner (Perfect Parry / Perfect Dodge / Transform Awaken)
      if (s.bannerLifeF > 0 && s.bannerText) {
        ctx.save();
        ctx.font = '900 18px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.globalAlpha = Math.min(1, s.bannerLifeF / 16);
        ctx.fillStyle = s.bannerColor;
        ctx.fillText(s.bannerText, LOGICAL_W * 0.5, 42);
        ctx.restore();
      }

      // Floating last hit number
      if (s.lastHit > 0 && s.timeSec - s.lastHitTimeSec < 0.85) {
        const age = s.timeSec - s.lastHitTimeSec;
        ctx.font = `900 ${s.lastHitCrit ? 28 : 22}px ui-monospace, monospace`;
        ctx.fillStyle = s.lastHitCrit ? '#fde047' : '#f8fafc';
        ctx.fillText(`-${s.lastHit}${s.lastHitCrit ? '!' : ''}`, dx + 28, FLOOR_Y - 112 - age * 36);
      }

      // Hit particles
      for (const p of s.particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }

      ctx.restore();
    },
    [boss, bossAppearance, playerAppearance, isPlayerPaper],
  );

  useEffect(() => {
    let raf = 0;
    let lastNow = performance.now();
    let accum = 0;
    const FIXED = 1 / 60;
    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      if (pausedRef.current) {
        accum = 0;
        drawCanvas(0);
      } else {
        accum += rawDt * labClock.speedRef.current;
        let stepped = 0;
        while (accum + 1e-6 >= FIXED && stepped < 6) {
          stepOneFrame();
          accum -= FIXED;
          stepped += 1;
        }
        if (accum > FIXED) accum = FIXED;
        drawCanvas(stepped > 0 ? stepped * FIXED : 0);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stepOneFrame, drawCanvas, labClock.speedRef]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target) || hasActiveDomDialog()) return;
      if (pauseMenuOpenRef.current || pausedRef.current) return;
      const k = e.key.toLowerCase();
      if (k === 'z') triggerMove(labMoves[0]);
      else if (k === 'x') triggerMove(labMoves[1]);
      else if (k === 'c') triggerMove(labMoves[2]);
      else if (k === 'f') triggerDefenseBuffered('parry');
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDefenseBuffered('dodge');
      else if (e.code === 'Space') {
        e.preventDefault();
        triggerMove(labMoves[3]);
      }
    };
    const clearBuffers = () => {
      pendingMoveRef.current = null;
      pendingDefenseRef.current = null;
    };
    const onVisibilityChange = () => {
      if (document.hidden) clearBuffers();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    window.addEventListener('blur', clearBuffers);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
      window.removeEventListener('blur', clearBuffers);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [triggerMove, triggerDefenseBuffered, labMoves]);

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
      <ModeShellHeader
        modeTitle="Training Lab"
        phaseLabel={boss ? `${boss.name} · ${practiceMode === 'parry' ? 'Parry' : practiceMode === 'dodge' ? 'Dodge' : 'Sandbox'}` : 'Sandbox'}
        exitLabel="Gallery"
        paused={pauseMenuOpen || paused}
        canPause={true}
        onExit={onExitToGallery}
        onTogglePause={() => {
          if (pauseMenuOpen) {
            setPauseMenuOpen(false);
          } else {
            setPauseMenuOpen(true);
          }
        }}
        speedValue={labClock.speed}
        speedSupport={labClock.speedSupport}
        onSpeedClick={labClock.cycleSpeed}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        helpModeId="training_lab"
        accentHex="#f59e0b"
      />
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
      {/* Top Toolbar: Boss Target, Practice Mode, 2D/3D Toggle & Frame Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-700/80 bg-stone-900/80 p-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Swords className="h-4 w-4 text-amber-300" />
          <span className="text-xs font-bold uppercase tracking-wider text-stone-200">
            Target:
          </span>
          <select
            value={boss?.id ?? ''}
            onChange={(e) => {
              onSelectBoss(e.target.value);
              resetDummy();
            }}
            className="rounded-lg border border-stone-600 bg-stone-950 px-2.5 py-1 text-xs font-semibold text-stone-100 max-w-[260px]"
          >
            {availableBosses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.sourceLabel})
              </option>
            ))}
          </select>

          {matched3DBossId && (
            <div className="inline-flex rounded-lg border border-stone-700 bg-stone-950 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`rounded px-2 py-1 cursor-pointer ${
                  viewMode === '2d'
                    ? 'bg-amber-200/20 text-amber-100'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                2D Rig
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-sky-500/25 text-sky-100'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                <Box className="h-3 w-3" />
                3D .GLB
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'sandbox', label: 'Sandbox' },
              { id: 'parry', label: 'Parry Practice' },
              { id: 'dodge', label: 'Dodge Timing' },
            ] as Array<{ id: LabPracticeMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setPracticeMode(m.id);
                simRef.current.bossAttack = null;
                simRef.current.bossCooldownF = 24;
                simRef.current.bossStaggerF = 0;
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                practiceMode === m.id
                  ? m.id === 'parry'
                    ? 'border-amber-300/70 bg-amber-500/20 text-amber-100'
                    : m.id === 'dodge'
                      ? 'border-sky-300/70 bg-sky-500/20 text-sky-100'
                      : 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100'
                  : 'border-stone-700 bg-stone-950 text-stone-400 hover:border-stone-500 hover:text-stone-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowHitboxes((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-stone-800 px-2.5 py-1.5 text-xs font-semibold text-stone-100 hover:border-amber-300/60 cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Resume' : 'Freeze'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPaused(true);
              stepOneFrame();
              drawCanvas(1 / 60);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
            +1f
          </button>
          <button
            type="button"
            onClick={resetDummy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:border-rose-400/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Customizable Player Loadout Bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-stone-800 bg-stone-950/75 p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
          <span>Fighter Skin</span>
          <select
            value={skinId}
            onChange={(e) => setSkinId(e.target.value)}
            className="w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1.5 text-xs font-semibold text-stone-100 normal-case"
          >
            {(['Core', 'South Park', 'Themed'] as const).map((group) => (
              <optgroup key={group} label={group}>
                {skinOptions
                  .filter((o) => o.group === group)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
          <span>Melee Weapon</span>
          <select
            value={meleeWeapon}
            onChange={(e) => setMeleeWeapon(e.target.value as MeleeWeaponId)}
            className="w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1.5 text-xs font-semibold text-stone-100 normal-case"
          >
            {MELEE_WEAPONS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
          <span>Ranged Weapon</span>
          <select
            value={rangedWeapon}
            onChange={(e) => setRangedWeapon(e.target.value as RangedWeaponId)}
            className="w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1.5 text-xs font-semibold text-stone-100 normal-case"
          >
            {RANGED_WEAPONS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
          <span className="flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-300" />
            Transform Tier {isPlayerPaper ? '(Disabled in SP)' : ''}
          </span>
          <div className="flex items-center gap-1.5">
            <select
              value={effectiveTransformTier}
              disabled={isPlayerPaper}
              onChange={(e) => handleSelectTransform(Number(e.target.value))}
              className="flex-1 min-w-0 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1.5 text-xs font-semibold text-stone-100 normal-case disabled:opacity-45"
            >
              {PLAYER_TRANSFORMATION_MODES.map((t) => (
                <option key={t.tier} value={t.tier}>
                  {t.roman} · {t.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={isPlayerPaper}
              onClick={() => handleSelectTransform(effectiveTransformTier)}
              title="Play anime transformation awaken sound"
              className="inline-flex h-[30px] items-center gap-1 rounded-lg border border-amber-300/50 bg-amber-500/15 px-2 text-[11px] font-bold text-amber-100 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" />
              SFX
            </button>
          </div>
        </div>
      </div>

      {/* Arena Viewport: Full 2D Lab or Split 2D + Live 3D Boss Showcase */}
      <div
        className={`grid gap-3 ${
          viewMode === '3d' && matched3DBossId ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        <div
          className={`rounded-2xl border border-stone-700/90 bg-[#090d16] p-3 shadow-xl ${
            viewMode === '3d' && matched3DBossId ? 'lg:col-span-8' : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-[240px] sm:h-[304px] rounded-xl object-contain bg-[#090d16] touch-none select-none"
          />
          {/* Live Frame Data Timeline */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-300">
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

        {viewMode === '3d' && matched3DBossId && boss && (
          <div className="lg:col-span-4 rounded-2xl border border-sky-500/40 bg-[#0c0c12] p-2.5 flex flex-col">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-sky-300">
              <span>Live 3D Sync · {boss.name}</span>
              <span className="font-mono text-stone-400">{boss3DClip}</span>
            </div>
            <div className="flex-1">
              <Suspense
                fallback={
                  <div className="flex aspect-[3/4] items-center justify-center text-xs text-stone-400">
                    Loading 3D Boss...
                  </div>
                }
              >
                <LazyFinale3DBossViewer
                  bossId={matched3DBossId}
                  bossName={boss.name}
                  compact
                  externalClip={boss3DClip}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>

      {/* Move + Defense Trigger Pads */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {labMoves.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => triggerMove(m)}
            className="sv-btn-bevel min-h-[52px] rounded-xl border bg-stone-900/90 p-3 text-left cursor-pointer hover:brightness-110 transition-all touch-manipulation"
            style={{ borderColor: `${m.color}88` }}
          >
            <div className="flex items-center justify-between gap-1 text-xs font-bold text-white">
              <span className="truncate">{m.name}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-950 border border-stone-700 text-stone-300 shrink-0">
                {m.keyHint}
              </span>
            </div>
            <div className="mt-1 text-[10px] font-mono text-stone-400">
              {m.damage} DMG · {m.startupF}/{m.activeF}/{m.recoveryF}f
            </div>
          </button>
        ))}

        <button
          type="button"
          onClick={() => triggerDefense('parry')}
          className="sv-btn-bevel min-h-[52px] rounded-xl border border-amber-400/60 bg-amber-950/35 p-3 text-left cursor-pointer hover:brightness-110 transition-all touch-manipulation"
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-100">
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" />
              Parry
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-950 border border-amber-400/40 text-amber-200">
              F
            </span>
          </div>
          <div className="mt-1 text-[10px] font-mono text-amber-200/75">
            Staggers boss on window
          </div>
        </button>

        <button
          type="button"
          onClick={() => triggerDefense('dodge')}
          className="sv-btn-bevel min-h-[52px] rounded-xl border border-sky-400/60 bg-sky-950/35 p-3 text-left cursor-pointer hover:brightness-110 transition-all touch-manipulation"
        >
          <div className="flex items-center justify-between text-xs font-bold text-sky-100">
            <span className="inline-flex items-center gap-1">
              <Wind className="h-3.5 w-3.5" />
              Dodge
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-950 border border-sky-400/40 text-sky-200">
              Shift
            </span>
          </div>
          <div className="mt-1 text-[10px] font-mono text-sky-200/75">
            Evade roll + i-frames
          </div>
        </button>
      </div>

      {/* Live DPS & Practice Timing Readout Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-center font-mono">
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
        <div className="rounded-xl border border-amber-400/35 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Parries</div>
          <div className="text-xl font-black text-amber-200">{hud.perfectParries}</div>
        </div>
        <div className="rounded-xl border border-sky-400/35 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Dodges</div>
          <div className="text-xl font-black text-sky-200">{hud.perfectDodges}</div>
        </div>
        <div className="rounded-xl border border-stone-700 bg-stone-900/80 p-3">
          <div className="text-[10px] uppercase text-stone-400">Streak / Hits</div>
          <div className="text-xl font-black text-white">
            {hud.defenseStreak} / {hud.hitsTaken}
          </div>
        </div>
      </div>
      </div>

      <ModePauseOverlay
        open={pauseMenuOpen}
        modeTitle="Training Lab"
        accentHex="#f59e0b"
        phaseLabel={boss ? `${boss.name} · Sandbox` : 'Sandbox'}
        isRunActive={false}
        pauseReason={labClock.pauseReason}
        exitLabel="Gallery"
        onResume={() => setPauseMenuOpen(false)}
        onRestart={() => {
          resetDummy();
          setPaused(false);
          setPauseMenuOpen(false);
        }}
        restartLabel="Reset Dummy"
        onExit={() => {
          setPauseMenuOpen(false);
          onExitToGallery();
        }}
        speedValue={labClock.speed}
        speedSupport={labClock.speedSupport}
        onChangeSpeed={labClock.setSpeed}
        muted={muted}
        masterVolume={masterVolume}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        onToggleMute={onToggleMute}
        onChangeVolumes={onChangeVolumes}
        onNextTrack={onNextTrack}
        reducedFlashing={reducedFlashing}
        onToggleReducedFlashing={onToggleReducedFlashing}
      />
    </div>
  );
}
