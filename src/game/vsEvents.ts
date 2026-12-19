export type VsHazardKind = 'laser' | 'saw' | 'snowdrift';

export interface VsShrineEvent {
  id: number;
  x: number;
  y: number;
  radius: number;
  progress: number; // 0..1
  chargeSeconds: number;
  lifeLeft: number;
  color: string;
}

export interface VsMagnetStormEvent {
  remainingSec: number;
  durationSec: number;
}

export interface VsArenaHazard {
  id: number;
  kind: VsHazardKind;
  angle: number;
  orbitRadius: number;
  x: number;
  y: number;
  radius: number;
  damagePerSec: number;
  lifeLeft: number;
  color: string;
}

export interface VsPulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  duration: number;
  color: string;
  label?: string;
}

export interface VsEventState {
  nextId: number;
  shrine: VsShrineEvent | null;
  magnetStorm: VsMagnetStormEvent | null;
  hazards: VsArenaHazard[];
  pulses: VsPulseWave[];
  nextShrineAtSec: number;
  nextStormAtSec: number;
  nextHazardAtSec: number;
}

export interface VsEventTickInput {
  dt: number;
  elapsedSeconds: number;
  px: number;
  py: number;
  hazardKind?: VsHazardKind;
  isSouthPark?: boolean;
  rng?: () => number;
}

export interface VsEventTickResult {
  shrineCompleted: { x: number; y: number; bonusGold: number; healPct: number; xpOrbs: number } | null;
  magnetStormStarted: boolean;
  shrineSpawned: boolean;
  hazardDamage: number;
  banner: { title: string; subtitle: string; color: string } | null;
}

export function createVsEventState(): VsEventState {
  return {
    nextId: 1,
    shrine: null,
    magnetStorm: null,
    hazards: [],
    pulses: [],
    nextShrineAtSec: 38,
    nextStormAtSec: 65,
    nextHazardAtSec: 28,
  };
}

export function spawnVsPulseWave(
  state: VsEventState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  duration = 0.72,
  label?: string,
): void {
  state.pulses.push({
    x,
    y,
    radius: 14,
    maxRadius,
    life: duration,
    duration,
    color,
    label,
  });
}

export function stepVsEvents(state: VsEventState, input: VsEventTickInput): VsEventTickResult {
  const { dt, elapsedSeconds, px, py, hazardKind, isSouthPark = false } = input;
  const rng = input.rng ?? Math.random;
  const res: VsEventTickResult = {
    shrineCompleted: null,
    magnetStormStarted: false,
    shrineSpawned: false,
    hazardDamage: 0,
    banner: null,
  };

  // 1. Expanding radial shockwave pulses (evolution bursts, chest jackpots, shrine completions)
  for (let i = state.pulses.length - 1; i >= 0; i--) {
    const p = state.pulses[i];
    p.life -= dt;
    const progress = 1 - Math.max(0, p.life / Math.max(0.01, p.duration));
    p.radius = 14 + (p.maxRadius - 14) * (1 - Math.pow(1 - progress, 3));
    if (p.life <= 0) state.pulses.splice(i, 1);
  }

  // 2. Magnet Storm countdown & spawn
  if (state.magnetStorm) {
    state.magnetStorm.remainingSec -= dt;
    if (state.magnetStorm.remainingSec <= 0) {
      state.magnetStorm = null;
    }
  } else if (elapsedSeconds >= state.nextStormAtSec) {
    state.magnetStorm = { remainingSec: 6.0, durationSec: 6.0 };
    state.nextStormAtSec = elapsedSeconds + 85;
    res.magnetStormStarted = true;
    res.banner = {
      title: 'MAGNET STORM!',
      subtitle: 'All XP gems & gold pull straight to you for 6s!',
      color: isSouthPark ? '#cbd5e1' : '#22d3ee',
    };
    spawnVsPulseWave(
      state,
      px,
      py,
      260,
      isSouthPark ? '#94a3b8' : '#22d3ee',
      0.8,
      'MAGNET STORM',
    );
  }

  // 3. Capture-Circle Shrine spawn & progress
  if (state.shrine) {
    const sh = state.shrine;
    sh.lifeLeft -= dt;
    const dist = Math.hypot(px - sh.x, py - sh.y);
    if (dist <= sh.radius) {
      sh.progress = Math.min(1, sh.progress + dt / sh.chargeSeconds);
    } else {
      sh.progress = Math.max(0, sh.progress - dt * 0.14);
    }

    if (sh.progress >= 1) {
      const bonusGold = Math.round(140 + elapsedSeconds * 0.65);
      res.shrineCompleted = {
        x: sh.x,
        y: sh.y,
        bonusGold,
        healPct: 0.28,
        xpOrbs: 10,
      };
      spawnVsPulseWave(state, sh.x, sh.y, 320, sh.color, 0.9, 'SHRINE CHARGED!');
      res.banner = {
        title: 'SHRINE CAPTURED!',
        subtitle: `+${bonusGold} Gold, +28% HP & XP Nova!`,
        color: sh.color,
      };
      state.shrine = null;
    } else if (sh.lifeLeft <= 0) {
      state.shrine = null;
    }
  } else if (elapsedSeconds >= state.nextShrineAtSec) {
    const angle = rng() * Math.PI * 2;
    const dist = 210 + rng() * 140;
    const color = isSouthPark ? '#94a3b8' : '#a855f7';
    state.shrine = {
      id: state.nextId++,
      x: px + Math.cos(angle) * dist,
      y: py + Math.sin(angle) * dist,
      radius: 108,
      progress: 0,
      chargeSeconds: 4.5,
      lifeLeft: 32,
      color,
    };
    state.nextShrineAtSec = elapsedSeconds + 68;
    res.shrineSpawned = true;
    res.banner = {
      title: 'SHRINE APPEARED',
      subtitle: 'Stand inside the circle for 4.5s for a reward nova!',
      color,
    };
  }

  // 4. Moving Biome Hazards (orbiting saws / sweeping lasers / South Park matte snowdrifts)
  if (hazardKind && elapsedSeconds >= state.nextHazardAtSec && state.hazards.length < 3) {
    const count = hazardKind === 'saw' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2 + i * Math.PI;
      const orbitRadius = hazardKind === 'laser' ? 190 : 210 + rng() * 80;
      state.hazards.push({
        id: state.nextId++,
        kind: hazardKind,
        angle: a,
        orbitRadius,
        x: px + Math.cos(a) * orbitRadius,
        y: py + Math.sin(a) * orbitRadius,
        radius: hazardKind === 'snowdrift' ? 38 : 28,
        damagePerSec: hazardKind === 'snowdrift' ? 8 : 16,
        lifeLeft: 14,
        color:
          hazardKind === 'snowdrift'
            ? '#cbd5e1'
            : hazardKind === 'laser'
              ? '#f43f5e'
              : '#fbbf24',
      });
    }
    state.nextHazardAtSec = elapsedSeconds + 26;
  }

  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const h = state.hazards[i];
    h.lifeLeft -= dt;
    h.angle += dt * (h.kind === 'saw' ? 1.15 : h.kind === 'laser' ? 0.72 : 0.45);
    if (h.kind === 'snowdrift') {
      h.x += Math.cos(h.angle * 0.6) * 58 * dt;
      h.y += Math.sin(h.angle * 0.4) * 32 * dt;
    } else {
      h.x = px + Math.cos(h.angle) * h.orbitRadius;
      h.y = py + Math.sin(h.angle) * h.orbitRadius;
    }
    if (Math.hypot(px - h.x, py - h.y) <= h.radius + 12) {
      res.hazardDamage += h.damagePerSec * dt;
    }
    if (h.lifeLeft <= 0) state.hazards.splice(i, 1);
  }

  return res;
}

export function getActiveVsEventBadge(state: VsEventState): string | null {
  if (state.magnetStorm) {
    return `MAGNET STORM ${Math.ceil(state.magnetStorm.remainingSec)}s`;
  }
  if (state.shrine) {
    return `SHRINE ${Math.round(state.shrine.progress * 100)}%`;
  }
  if (state.hazards.length > 0) {
    const k = state.hazards[0].kind;
    return k === 'snowdrift' ? 'BLIZZARD DRIFT' : k === 'laser' ? 'LASER SWEEP' : 'SAW ORBIT';
  }
  return null;
}

export function computeChestJackpotPulse(tier: 1 | 3 | 5): {
  damage: number;
  maxRadius: number;
  healPct: number;
  bonusGold: number;
} {
  if (tier === 5) return { damage: 240, maxRadius: 420, healPct: 0.35, bonusGold: 220 };
  if (tier === 3) return { damage: 130, maxRadius: 300, healPct: 0.15, bonusGold: 95 };
  return { damage: 65, maxRadius: 210, healPct: 0, bonusGold: 0 };
}
