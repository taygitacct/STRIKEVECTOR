import { Graphics } from 'pixi.js';
import type { BossAccessoryKind } from './bosses';
import { getTransformSpecByTier } from './transformations';
import type { EnemyArchetype, FighterAction } from './types';
import type { MeleeWeaponId, RangedWeaponId } from './weapons';

export interface Vec2 {
  x: number;
  y: number;
}

export interface RigPose {
  pelvisOffsetY: number;
  torsoLean: number; // radians, positive tilts forward
  headTilt: number;
  frontHand: Vec2; // relative to pelvis, in facing-right space
  backHand: Vec2;
  frontFoot: Vec2;
  backFoot: Vec2;
}

export interface StickAppearance {
  primaryColor: number;
  glowColor: number;
  lineWidth: number;
  scale: number;
  archetype?: EnemyArchetype | 'player';
  meleeWeapon?: MeleeWeaponId;
  rangedWeapon?: RangedWeaponId;
  gunFlashTimer?: number;
  transformTier?: number;
  bossAccessory?: BossAccessoryKind;
  isDarkSouls?: boolean;
  reducedFlashing?: boolean;
}

function shiftHexHue(hex: number, hueDelta: number): number {
  const r0 = ((hex >> 16) & 255) / 255;
  const g0 = ((hex >> 8) & 255) / 255;
  const b0 = (hex & 255) / 255;
  const max = Math.max(r0, g0, b0);
  const min = Math.min(r0, g0, b0);
  const d = max - min;
  let h = 0;
  if (d > 0.0001) {
    if (max === r0) h = ((g0 - b0) / d + (g0 < b0 ? 6 : 0)) / 6;
    else if (max === g0) h = ((b0 - r0) / d + 2) / 6;
    else h = ((r0 - g0) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  const v = Math.max(0.82, max);
  const hh = (((h + hueDelta) % 1) + 1) % 1;
  const i = Math.floor(hh * 6);
  const f = hh * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r = 0;
  let g = 0;
  let b = 0;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return ((Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)) >>> 0;
}

export interface RigState {
  pose: RigPose;
  scarfNodes: Vec2[];
  scarfPrev: Vec2[];
  trailPoints: { x: number; y: number; life: number }[];
  worldJoints: {
    pelvis: Vec2;
    chest: Vec2;
    head: Vec2;
    frontElbow: Vec2;
    frontHand: Vec2;
    backElbow: Vec2;
    backHand: Vec2;
    frontKnee: Vec2;
    frontFoot: Vec2;
    backKnee: Vec2;
    backFoot: Vec2;
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendDir: number,
): { mid: Vec2; end: Vec2 } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);
  const maxDist = Math.max(0.001, len1 + len2 - 0.01);
  const minDist = Math.abs(len1 - len2) + 0.01;
  const dist = Math.max(minDist, Math.min(maxDist, rawDist));

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle =
    (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist);
  const clampedCos = Math.max(-1, Math.min(1, cosAngle));
  const offsetAngle = Math.acos(clampedCos) * bendDir;
  const jointAngle = baseAngle + offsetAngle;

  const mid: Vec2 = {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };

  const endScale = rawDist > 0.0001 ? dist / rawDist : 1;
  const end: Vec2 = {
    x: root.x + dx * endScale,
    y: root.y + dy * endScale,
  };

  return { mid, end };
}

export function createInitialRigState(x: number, y: number): RigState {
  const scarfNodes: Vec2[] = [];
  const scarfPrev: Vec2[] = [];
  for (let i = 0; i < 6; i++) {
    scarfNodes.push({ x: x - i * 7, y: y - 56 });
    scarfPrev.push({ x: x - i * 7, y: y - 56 });
  }
  return {
    pose: {
      pelvisOffsetY: -34,
      torsoLean: 0.1,
      headTilt: 0,
      frontHand: { x: 18, y: -14 },
      backHand: { x: -10, y: -12 },
      frontFoot: { x: 10, y: 34 },
      backFoot: { x: -12, y: 34 },
    },
    scarfNodes,
    scarfPrev,
    trailPoints: [],
    worldJoints: {
      pelvis: { x, y: y - 34 },
      chest: { x, y: y - 56 },
      head: { x, y: y - 68 },
      frontElbow: { x, y: y - 48 },
      frontHand: { x, y: y - 46 },
      backElbow: { x, y: y - 48 },
      backHand: { x, y: y - 46 },
      frontKnee: { x, y: y - 16 },
      frontFoot: { x, y },
      backKnee: { x, y: y - 16 },
      backFoot: { x, y },
    },
  };
}

export function computeTargetPose(
  action: FighterAction,
  actionProgress: number,
  runPhase: number,
  vy: number,
  time: number,
): { target: RigPose; activeLimb: 'frontHand' | 'backHand' | 'frontFoot' | null } {
  const breath = Math.sin(time * 4.5) * 1.6;
  let activeLimb: 'frontHand' | 'backHand' | 'frontFoot' | null = null;

  switch (action) {
    case 'idle': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -33 + breath * 0.6,
          torsoLean: 0.12 + Math.sin(time * 2.5) * 0.03,
          headTilt: 0.04,
          frontHand: { x: 20, y: -18 + breath },
          backHand: { x: 4, y: -22 - breath * 0.6 },
          frontFoot: { x: 12, y: 33 - breath * 0.6 },
          backFoot: { x: -13, y: 33 - breath * 0.6 },
        },
      };
    }

    case 'run': {
      const s = Math.sin(runPhase);
      const c = Math.cos(runPhase);
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -31 + Math.abs(c) * 4,
          torsoLean: 0.38,
          headTilt: -0.1,
          frontHand: { x: 14 - s * 18, y: -14 + c * 6 },
          backHand: { x: 14 + s * 18, y: -14 - c * 6 },
          frontFoot: { x: s * 22, y: 28 - Math.max(0, c) * 13 },
          backFoot: { x: -s * 22, y: 28 - Math.max(0, -c) * 13 },
        },
      };
    }

    case 'jump':
    case 'fall': {
      const rising = vy < 0;
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -32,
          torsoLean: rising ? 0.18 : 0.28,
          headTilt: rising ? -0.15 : 0.15,
          frontHand: { x: 16, y: rising ? -28 : -22 },
          backHand: { x: -12, y: rising ? -22 : -26 },
          frontFoot: { x: 14, y: rising ? 20 : 28 },
          backFoot: { x: -14, y: rising ? 26 : 18 },
        },
      };
    }

    case 'dash': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -28,
          torsoLean: 0.72,
          headTilt: -0.22,
          frontHand: { x: -18, y: -14 },
          backHand: { x: -24, y: -10 },
          frontFoot: { x: 18, y: 24 },
          backFoot: { x: -24, y: 26 },
        },
      };
    }

    case 'backstep': {
      const arc = Math.sin(actionProgress * Math.PI);
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -31 - arc * 10,
          torsoLean: -0.34,
          headTilt: 0.14,
          frontHand: { x: 20, y: -20 },
          backHand: { x: -18, y: -16 },
          frontFoot: { x: 16, y: 24 },
          backFoot: { x: -20, y: 28 },
        },
      };
    }

    case 'roll': {
      const tuck = Math.sin(actionProgress * Math.PI);
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -20 - tuck * 6,
          torsoLean: 0.95,
          headTilt: 0.45,
          frontHand: { x: 14, y: 6 },
          backHand: { x: 10, y: 8 },
          frontFoot: { x: 12, y: 18 },
          backFoot: { x: -12, y: 18 },
        },
      };
    }

    case 'flask': {
      const sip = Math.sin(actionProgress * Math.PI);
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -32,
          torsoLean: -0.14 * sip,
          headTilt: -0.26 * sip,
          frontHand: { x: 8, y: -38 - sip * 6 },
          backHand: { x: -10, y: -14 },
          frontFoot: { x: 12, y: 33 },
          backFoot: { x: -12, y: 33 },
        },
      };
    }

    case 'block': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -29,
          torsoLean: -0.06,
          headTilt: 0.08,
          frontHand: { x: 18, y: -24 },
          backHand: { x: 15, y: -17 },
          frontFoot: { x: 15, y: 29 },
          backFoot: { x: -15, y: 29 },
        },
      };
    }

    case 'light1': {
      const punch = Math.sin(Math.min(1, actionProgress * 1.45) * Math.PI);
      activeLimb = actionProgress > 0.15 && actionProgress < 0.75 ? 'frontHand' : null;
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -32,
          torsoLean: 0.25 + punch * 0.22,
          headTilt: -0.06,
          frontHand: { x: 12 + punch * 34, y: -21 },
          backHand: { x: -4, y: -16 },
          frontFoot: { x: 16 + punch * 4, y: 32 },
          backFoot: { x: -16, y: 32 },
        },
      };
    }

    case 'light2': {
      const punch = Math.sin(Math.min(1, actionProgress * 1.4) * Math.PI);
      activeLimb = actionProgress > 0.15 && actionProgress < 0.78 ? 'backHand' : null;
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -31,
          torsoLean: 0.3 + punch * 0.28,
          headTilt: -0.08,
          frontHand: { x: -6, y: -17 },
          backHand: { x: 10 + punch * 38, y: -23 - punch * 4 },
          frontFoot: { x: 18 + punch * 6, y: 31 },
          backFoot: { x: -18, y: 31 },
        },
      };
    }

    case 'light3': {
      const kick = Math.sin(Math.min(1, actionProgress * 1.25) * Math.PI);
      activeLimb = actionProgress > 0.2 && actionProgress < 0.8 ? 'frontFoot' : null;
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -34,
          torsoLean: -0.35 * kick,
          headTilt: 0.1,
          frontHand: { x: -16 * kick + 10, y: -22 },
          backHand: { x: -18, y: -16 },
          frontFoot: { x: 10 + kick * 42, y: 18 - kick * 42 },
          backFoot: { x: -6, y: 34 },
        },
      };
    }

    case 'heavy': {
      const up = Math.sin(Math.min(1, actionProgress * 1.3) * Math.PI);
      activeLimb = actionProgress > 0.22 && actionProgress < 0.8 ? 'frontHand' : null;
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -30 - up * 8,
          torsoLean: 0.18 - up * 0.35,
          headTilt: -0.18,
          frontHand: { x: 16 + up * 22, y: -10 - up * 42 },
          backHand: { x: -12, y: -14 },
          frontFoot: { x: 16, y: 30 + up * 4 },
          backFoot: { x: -14, y: 30 + up * 4 },
        },
      };
    }

    case 'airSlam': {
      const slam = Math.min(1, actionProgress * 1.5);
      activeLimb = 'frontFoot';
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -30,
          torsoLean: 0.55,
          headTilt: 0.2,
          frontHand: { x: -14, y: -28 },
          backHand: { x: -20, y: -24 },
          frontFoot: { x: 16 + slam * 10, y: 26 + slam * 14 },
          backFoot: { x: -10, y: 12 },
        },
      };
    }

    case 'special': {
      const surge = Math.sin(actionProgress * Math.PI);
      activeLimb = 'frontHand';
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -36,
          torsoLean: -0.15 + surge * 0.45,
          headTilt: -0.25,
          frontHand: { x: 24 + surge * 24, y: -22 },
          backHand: { x: -24 - surge * 20, y: -22 },
          frontFoot: { x: 20, y: 34 },
          backFoot: { x: -20, y: 34 },
        },
      };
    }

    case 'riposte': {
      const thrust = Math.sin(Math.min(1, actionProgress * 1.25) * Math.PI);
      activeLimb = actionProgress > 0.2 && actionProgress < 0.85 ? 'frontHand' : null;
      return {
        activeLimb,
        target: {
          pelvisOffsetY: -31,
          torsoLean: 0.55 * thrust,
          headTilt: -0.15,
          frontHand: { x: 18 + thrust * 44, y: -22 },
          backHand: { x: -18, y: -16 },
          frontFoot: { x: 24, y: 31 },
          backFoot: { x: -22, y: 32 },
        },
      };
    }

    case 'staggered': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -25,
          torsoLean: -0.58,
          headTilt: 0.35,
          frontHand: { x: -18, y: -12 },
          backHand: { x: -22, y: -8 },
          frontFoot: { x: 18, y: 25 },
          backFoot: { x: -16, y: 27 },
        },
      };
    }

    case 'windup': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -30,
          torsoLean: -0.28,
          headTilt: 0.14,
          frontHand: { x: -22, y: -28 },
          backHand: { x: -14, y: -18 },
          frontFoot: { x: 14, y: 30 },
          backFoot: { x: -18, y: 30 },
        },
      };
    }

    case 'hitstun': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -32,
          torsoLean: -0.45,
          headTilt: -0.3,
          frontHand: { x: -14, y: -30 },
          backHand: { x: 12, y: -28 },
          frontFoot: { x: 12, y: 32 },
          backFoot: { x: -15, y: 32 },
        },
      };
    }

    case 'downed': {
      return {
        activeLimb: null,
        target: {
          pelvisOffsetY: -14,
          torsoLean: 0.65,
          headTilt: 0.35,
          frontHand: { x: 16, y: 12 },
          backHand: { x: -8, y: 12 },
          frontFoot: { x: 14, y: 14 },
          backFoot: { x: -18, y: 14 },
        },
      };
    }
  }
}

export function updateRigAndDraw(
  g: Graphics,
  glowG: Graphics,
  rig: RigState,
  x: number,
  y: number,
  facing: 1 | -1,
  action: FighterAction,
  actionProgress: number,
  runPhase: number,
  vy: number,
  time: number,
  dt: number,
  appearance: StickAppearance,
  flashWhite: boolean,
  isBlocking: boolean,
  isWindup: boolean,
): void {
  const s = appearance.scale;
  const { target, activeLimb } = computeTargetPose(action, actionProgress, runPhase, vy, time);
  const blend = Math.min(1, dt * 24);

  rig.pose.pelvisOffsetY = lerp(rig.pose.pelvisOffsetY, target.pelvisOffsetY, blend);
  rig.pose.torsoLean = lerp(rig.pose.torsoLean, target.torsoLean, blend);
  rig.pose.headTilt = lerp(rig.pose.headTilt, target.headTilt, blend);
  rig.pose.frontHand.x = lerp(rig.pose.frontHand.x, target.frontHand.x, blend);
  rig.pose.frontHand.y = lerp(rig.pose.frontHand.y, target.frontHand.y, blend);
  rig.pose.backHand.x = lerp(rig.pose.backHand.x, target.backHand.x, blend);
  rig.pose.backHand.y = lerp(rig.pose.backHand.y, target.backHand.y, blend);
  rig.pose.frontFoot.x = lerp(rig.pose.frontFoot.x, target.frontFoot.x, blend);
  rig.pose.frontFoot.y = lerp(rig.pose.frontFoot.y, target.frontFoot.y, blend);
  rig.pose.backFoot.x = lerp(rig.pose.backFoot.x, target.backFoot.x, blend);
  rig.pose.backFoot.y = lerp(rig.pose.backFoot.y, target.backFoot.y, blend);

  const pelvis: Vec2 = { x, y: y + rig.pose.pelvisOffsetY * s };
  const torsoLen = 23 * s;
  const leanAngle = -Math.PI / 2 + rig.pose.torsoLean * facing;
  const chest: Vec2 = {
    x: pelvis.x + Math.cos(leanAngle) * torsoLen,
    y: pelvis.y + Math.sin(leanAngle) * torsoLen,
  };
  const neckAngle = leanAngle + rig.pose.headTilt * facing;
  const head: Vec2 = {
    x: chest.x + Math.cos(neckAngle) * (12 * s),
    y: chest.y + Math.sin(neckAngle) * (12 * s),
  };

  const upperArm = 14 * s;
  const lowerArm = 14 * s;
  const thigh = 17 * s;
  const shin = 17 * s;

  const fhTarget: Vec2 = {
    x: pelvis.x + rig.pose.frontHand.x * facing * s,
    y: pelvis.y + rig.pose.frontHand.y * s,
  };
  const bhTarget: Vec2 = {
    x: pelvis.x + rig.pose.backHand.x * facing * s,
    y: pelvis.y + rig.pose.backHand.y * s,
  };
  const ffTarget: Vec2 = {
    x: pelvis.x + rig.pose.frontFoot.x * facing * s,
    y: pelvis.y + rig.pose.frontFoot.y * s,
  };
  const bfTarget: Vec2 = {
    x: pelvis.x + rig.pose.backFoot.x * facing * s,
    y: pelvis.y + rig.pose.backFoot.y * s,
  };

  const frontArm = solveTwoBoneIK(chest, fhTarget, upperArm, lowerArm, facing);
  const backArm = solveTwoBoneIK(chest, bhTarget, upperArm, lowerArm, facing);
  const frontLeg = solveTwoBoneIK(pelvis, ffTarget, thigh, shin, -facing);
  const backLeg = solveTwoBoneIK(pelvis, bfTarget, thigh, shin, -facing);

  rig.worldJoints = {
    pelvis,
    chest,
    head,
    frontElbow: frontArm.mid,
    frontHand: frontArm.end,
    backElbow: backArm.mid,
    backHand: backArm.end,
    frontKnee: frontLeg.mid,
    frontFoot: frontLeg.end,
    backKnee: backLeg.mid,
    backFoot: backLeg.end,
  };

  // Update trailing headband / scarf Verlet ribbon
  if (appearance.archetype === 'player' || appearance.archetype === 'boss') {
    const anchorX = head.x - facing * 5 * s;
    const anchorY = head.y - 2 * s;
    rig.scarfNodes[0].x = anchorX;
    rig.scarfNodes[0].y = anchorY;
    for (let i = 1; i < rig.scarfNodes.length; i++) {
      const cur = rig.scarfNodes[i];
      const prev = rig.scarfPrev[i];
      const vx = (cur.x - prev.x) * 0.85 - facing * 0.45;
      const vy = (cur.y - prev.y) * 0.85 + 0.16;
      prev.x = cur.x;
      prev.y = cur.y;
      cur.x += vx;
      cur.y += vy;
    }
    const segLen = 6.2 * s;
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 1; i < rig.scarfNodes.length; i++) {
        const a = rig.scarfNodes[i - 1];
        const b = rig.scarfNodes[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - segLen) / d;
        b.x -= dx * diff;
        b.y -= dy * diff;
      }
    }
  }

  // Update limb motion-blur trail
  if (activeLimb) {
    const pt = rig.worldJoints[activeLimb];
    rig.trailPoints.unshift({ x: pt.x, y: pt.y, life: 1 });
    if (rig.trailPoints.length > 9) rig.trailPoints.pop();
  }
  for (let i = rig.trailPoints.length - 1; i >= 0; i--) {
    rig.trailPoints[i].life -= dt * 7.5;
    if (rig.trailPoints[i].life <= 0) {
      rig.trailPoints.splice(i, 1);
    }
  }

  // Draw glow ribbon trail on additive layer
  if (rig.trailPoints.length > 1) {
    for (let i = 0; i < rig.trailPoints.length - 1; i++) {
      const p0 = rig.trailPoints[i];
      const p1 = rig.trailPoints[i + 1];
      const alpha = Math.max(0, p0.life * 0.65);
      const width = (1 - i / rig.trailPoints.length) * (8.5 * s);
      glowG.moveTo(p0.x, p0.y);
      glowG.lineTo(p1.x, p1.y);
      glowG.stroke({
        width,
        color: appearance.glowColor,
        alpha,
        cap: 'round',
      });
    }
  }

  const col = flashWhite ? 0xffffff : appearance.primaryColor;
  const backCol = flashWhite ? 0xffffff : col;
  const lw = appearance.lineWidth * s;
  const inkCol = 0x05070c;
  const outlinePad = 4.6 * s;
  const headR = 8.5 * s;
  const reducedFlash = Boolean(appearance.reducedFlashing);
  const glowIntensity = reducedFlash ? 0.42 : 1;

  // --- PLAYER DBZ TRANSFORMATION AURA (Modes 2..10, rendered behind/around stick body) ---
  const transformSpec =
    appearance.archetype === 'player'
      ? getTransformSpecByTier(appearance.transformTier ?? 1)
      : null;
  const activeAuraColor =
    transformSpec && transformSpec.shiftAuraColors
      ? shiftHexHue(appearance.glowColor, time * transformSpec.shiftSpeed)
      : appearance.glowColor;
  const auraCoreColor =
    transformSpec && transformSpec.whiteTipHighlight ? 0xf8fafc : activeAuraColor;

  if (transformSpec && transformSpec.tier >= 2) {
    const auraAlpha = transformSpec.auraIntensity * 0.46 * glowIntensity;
    const pulse = 1 + Math.sin(time * 9.5) * 0.1;

    // Ground ki ring halo (Mode 3+)
    if (transformSpec.tier >= 3) {
      glowG.ellipse(x, y - 2 * s, 28 * s * pulse, 7 * s).stroke({
        width: (2.2 + transformSpec.tier * 0.25) * s,
        color: activeAuraColor,
        alpha: Math.min(0.85, auraAlpha * 1.25),
      });
    }

    // Flame aura pillar silhouette around torso & head
    const flameH = (42 + transformSpec.tier * 4.5) * s * pulse;
    const flameW = (18 + transformSpec.tier * 2.2) * s * pulse;
    const sway = Math.sin(time * 13) * 4 * s;
    glowG
      .poly([
        x - flameW,
        y - 4 * s,
        x - flameW * 0.85 + sway * 0.4,
        chest.y - 6 * s,
        x + sway,
        head.y - flameH * 0.52,
        x + flameW * 0.85 - sway * 0.4,
        chest.y - 6 * s,
        x + flameW,
        y - 4 * s,
      ])
      .fill({ color: activeAuraColor, alpha: Math.min(0.55, auraAlpha * 0.72) });

    if (transformSpec.tier >= 6) {
      // Inner superheated core flame
      glowG
        .poly([
          x - flameW * 0.52,
          y - 6 * s,
          x - sway * 0.5,
          head.y - flameH * 0.36,
          x + flameW * 0.52,
          y - 6 * s,
        ])
        .fill({ color: auraCoreColor, alpha: Math.min(0.42, auraAlpha * 0.52) });
    }

    // Mode 10 Cosmic Halo Wings
    if (transformSpec.haloWings) {
      const wingAlpha = 0.58 * glowIntensity;
      for (const side of [-1, 1] as const) {
        glowG
          .poly([
            chest.x,
            chest.y,
            chest.x + side * 44 * s,
            chest.y - 34 * s + Math.sin(time * 5) * 4 * s,
            chest.x + side * 34 * s,
            chest.y + 8 * s,
          ])
          .fill({ color: shiftHexHue(activeAuraColor, side * 0.14), alpha: wingAlpha });
      }
      glowG.circle(head.x, head.y - 26 * s, 14 * s).stroke({
        width: 2.5 * s,
        color: 0xfef9c3,
        alpha: 0.75 * glowIntensity,
      });
    }

    // Orbiting ki orbs (Modes 6..10)
    if (transformSpec.orbitOrbs > 0) {
      for (let oi = 0; oi < transformSpec.orbitOrbs; oi++) {
        const ang = time * 3.8 + (oi * Math.PI * 2) / transformSpec.orbitOrbs;
        const ox = chest.x + Math.cos(ang) * (24 + transformSpec.tier * 1.1) * s;
        const oy = chest.y - 6 * s + Math.sin(ang * 1.4) * 18 * s;
        const orbCol = transformSpec.shiftAuraColors
          ? shiftHexHue(activeAuraColor, oi * 0.12)
          : activeAuraColor;
        glowG.circle(ox, oy, 3.2 * s).fill({ color: orbCol, alpha: 0.85 * glowIntensity });
      }
    }

    // Bio-electric lightning arcs (Modes 4..10)
    if (transformSpec.lightningCount > 0 && !reducedFlash) {
      for (let li = 0; li < transformSpec.lightningCount; li++) {
        const seed = Math.floor(time * 22 + li * 7);
        const a0 = ((seed * 1.7) % (Math.PI * 2));
        const r0 = (16 + (seed % 14)) * s;
        const lx0 = chest.x + Math.cos(a0) * r0;
        const ly0 = chest.y - 8 * s + Math.sin(a0) * r0 * 1.3;
        const lx1 = lx0 + Math.cos(a0 + 0.6) * 12 * s;
        const ly1 = ly0 + Math.sin(a0 - 0.5) * 12 * s;
        const lx2 = lx1 + Math.cos(a0 - 0.8) * 10 * s;
        const ly2 = ly1 + Math.sin(a0 + 0.7) * 10 * s;
        glowG.moveTo(lx0, ly0).lineTo(lx1, ly1).lineTo(lx2, ly2);
        glowG.stroke({
          width: 1.9 * s,
          color: transformSpec.whiteTipHighlight ? 0xffffff : activeAuraColor,
          alpha: 0.82,
          cap: 'round',
        });
      }
    }
  }

  // --- ANIME BLACK OUTLINE PASS (underneath all character & enemy limbs/heads) ---
  const strokeOutlineBone = (a: Vec2, b: Vec2, width: number) => {
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke({ width: width + outlinePad, color: inkCol, alpha: 0.96, cap: 'round', join: 'round' });
  };
  strokeOutlineBone(pelvis, backLeg.mid, lw * 0.9);
  strokeOutlineBone(backLeg.mid, backLeg.end, lw * 0.9);
  strokeOutlineBone(chest, backArm.mid, lw * 0.85);
  strokeOutlineBone(backArm.mid, backArm.end, lw * 0.85);
  strokeOutlineBone(pelvis, chest, lw * 1.15);
  strokeOutlineBone(pelvis, frontLeg.mid, lw * 0.96);
  strokeOutlineBone(frontLeg.mid, frontLeg.end, lw * 0.96);
  strokeOutlineBone(chest, frontArm.mid, lw * 0.92);
  strokeOutlineBone(frontArm.mid, frontArm.end, lw * 0.92);
  g.circle(head.x, head.y, headR + outlinePad * 0.52).fill({ color: inkCol, alpha: 0.96 });

  // Helper to stroke colored bone over anime ink border
  const strokeBone = (a: Vec2, b: Vec2, width: number, alpha = 1) => {
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke({ width, color: col, alpha, cap: 'round', join: 'round' });
  };

  // Back limbs slightly dimmer for crisp silhouette readability
  g.moveTo(pelvis.x, pelvis.y);
  g.lineTo(backLeg.mid.x, backLeg.mid.y);
  g.lineTo(backLeg.end.x, backLeg.end.y);
  g.stroke({ width: lw * 0.9, color: backCol, alpha: 0.78, cap: 'round', join: 'round' });

  g.moveTo(chest.x, chest.y);
  g.lineTo(backArm.mid.x, backArm.mid.y);
  g.lineTo(backArm.end.x, backArm.end.y);
  g.stroke({ width: lw * 0.85, color: backCol, alpha: 0.78, cap: 'round', join: 'round' });

  // Torso
  strokeBone(pelvis, chest, lw * 1.15, 1);

  // Front leg
  g.moveTo(pelvis.x, pelvis.y);
  g.lineTo(frontLeg.mid.x, frontLeg.mid.y);
  g.lineTo(frontLeg.end.x, frontLeg.end.y);
  g.stroke({ width: lw * 0.96, color: col, alpha: 1, cap: 'round', join: 'round' });

  // Front arm
  g.moveTo(chest.x, chest.y);
  g.lineTo(frontArm.mid.x, frontArm.mid.y);
  g.lineTo(frontArm.end.x, frontArm.end.y);
  g.stroke({ width: lw * 0.92, color: col, alpha: 1, cap: 'round', join: 'round' });

  // Head + archetype silhouette details
  g.circle(head.x, head.y, headR).fill({ color: col, alpha: 1 });

  if (appearance.archetype === 'player') {
    // Subtle neon outer aura along torso & limbs so each neon color reads clearly
    glowG.moveTo(pelvis.x, pelvis.y);
    glowG.lineTo(chest.x, chest.y);
    glowG.moveTo(chest.x, chest.y);
    glowG.lineTo(frontArm.mid.x, frontArm.mid.y);
    glowG.lineTo(frontArm.end.x, frontArm.end.y);
    glowG.moveTo(pelvis.x, pelvis.y);
    glowG.lineTo(frontLeg.mid.x, frontLeg.mid.y);
    glowG.lineTo(frontLeg.end.x, frontLeg.end.y);
    glowG.stroke({ width: lw * 2.1, color: activeAuraColor, alpha: 0.28 * glowIntensity, cap: 'round', join: 'round' });
    glowG.circle(head.x, head.y, headR * 1.25).fill({ color: activeAuraColor, alpha: 0.25 * glowIntensity });

    // DBZ-style Growing Glowing Hair across Transformation Modes 2..10
    if (transformSpec && transformSpec.hairStyle !== 'none') {
      const hairCol = transformSpec.whiteTipHighlight ? 0xf1f5f9 : activeAuraColor;
      const spikes: number[] = [];
      const dir = facing;
      if (transformSpec.hairStyle === 'spark_tuft') {
        spikes.push(
          head.x - dir * 2 * s, head.y - headR * 0.85,
          head.x - dir * 4 * s, head.y - headR * 1.85,
          head.x + dir * 3 * s, head.y - headR * 0.95,
        );
      } else if (transformSpec.hairStyle === 'kaioken_swept') {
        spikes.push(
          head.x - dir * 5 * s, head.y - headR * 0.5,
          head.x - dir * 13 * s, head.y - headR * 1.6,
          head.x - dir * 3 * s, head.y - headR * 1.15,
          head.x - dir * 6 * s, head.y - headR * 2.2,
          head.x + dir * 2 * s, head.y - headR * 1.1,
          head.x + dir * 6 * s, head.y - headR * 1.5,
          head.x + dir * 5 * s, head.y - headR * 0.75,
        );
      } else if (transformSpec.hairStyle === 'ssj3_mane' || transformSpec.hairStyle === 'omni_ascendant') {
        const maneLen = transformSpec.hairStyle === 'omni_ascendant' ? 32 * s : 26 * s;
        spikes.push(
          head.x + dir * 5 * s, head.y - headR * 0.8,
          head.x + dir * 7 * s, head.y - headR * 2.5,
          head.x - dir * 1 * s, head.y - headR * 1.5,
          head.x - dir * 6 * s, head.y - headR * 2.9,
          head.x - dir * 8 * s, head.y - headR * 1.4,
          head.x - dir * maneLen, chest.y + 6 * s,
          head.x - dir * (maneLen * 0.68), chest.y - 2 * s,
          head.x - dir * (maneLen * 0.85), pelvis.y - 4 * s,
          head.x - dir * 5 * s, head.y + 2 * s,
        );
      } else {
        const spikeTall =
          transformSpec.hairStyle === 'ssj_spikes'
            ? 2.2
            : transformSpec.hairStyle === 'ssj2_tall'
              ? 2.75
              : transformSpec.hairStyle === 'mystic_crown'
                ? 2.6
                : 2.9;
        spikes.push(
          head.x - dir * 7 * s, head.y - headR * 0.45,
          head.x - dir * 15 * s, head.y - headR * (spikeTall * 0.85),
          head.x - dir * 6 * s, head.y - headR * 1.15,
          head.x - dir * 9 * s, head.y - headR * spikeTall,
          head.x - dir * 1 * s, head.y - headR * 1.3,
          head.x + dir * 2 * s, head.y - headR * (spikeTall * 1.04),
          head.x + dir * 5 * s, head.y - headR * 1.25,
          head.x + dir * 9 * s, head.y - headR * (spikeTall * 0.72),
          head.x + dir * 6 * s, head.y - headR * 0.7,
        );
      }
      if (spikes.length >= 6) {
        g.poly(spikes).stroke({ width: 3.4 * s, color: inkCol, alpha: 0.95, join: 'round' });
        g.poly(spikes).fill({ color: hairCol, alpha: 0.98 });
        glowG.poly(spikes).fill({ color: activeAuraColor, alpha: 0.62 * glowIntensity });
      }
    }

    // Crisp glowing visor eye + headband scarf (outlined in black)
    g.circle(head.x + facing * 3.5 * s, head.y - 1 * s, 2.3 * s).fill({
      color: activeAuraColor,
      alpha: 1,
    });
    g.moveTo(rig.scarfNodes[0].x, rig.scarfNodes[0].y);
    for (let i = 1; i < rig.scarfNodes.length; i++) {
      g.lineTo(rig.scarfNodes[i].x, rig.scarfNodes[i].y);
    }
    g.stroke({ width: 6.2 * s, color: inkCol, alpha: 0.9, cap: 'round', join: 'round' });
    g.moveTo(rig.scarfNodes[0].x, rig.scarfNodes[0].y);
    for (let i = 1; i < rig.scarfNodes.length; i++) {
      g.lineTo(rig.scarfNodes[i].x, rig.scarfNodes[i].y);
    }
    g.stroke({ width: 3.4 * s, color: activeAuraColor, alpha: 0.98, cap: 'round', join: 'round' });

    glowG.moveTo(rig.scarfNodes[0].x, rig.scarfNodes[0].y);
    for (let i = 1; i < rig.scarfNodes.length; i++) {
      glowG.lineTo(rig.scarfNodes[i].x, rig.scarfNodes[i].y);
    }
    glowG.stroke({ width: 6.8 * s, color: activeAuraColor, alpha: 0.42 * glowIntensity, cap: 'round' });
  } else if (appearance.archetype === 'brute') {
    g.moveTo(head.x - 4 * s, head.y - 5 * s);
    g.lineTo(head.x - 9 * s, head.y - 14 * s);
    g.moveTo(head.x + 4 * s, head.y - 5 * s);
    g.lineTo(head.x + 9 * s, head.y - 14 * s);
    g.stroke({ width: 5.4 * s, color: inkCol, alpha: 0.9, cap: 'round' });
    g.moveTo(head.x - 4 * s, head.y - 5 * s);
    g.lineTo(head.x - 9 * s, head.y - 14 * s);
    g.moveTo(head.x + 4 * s, head.y - 5 * s);
    g.lineTo(head.x + 9 * s, head.y - 14 * s);
    g.stroke({ width: 2.8 * s, color: appearance.glowColor, alpha: 1, cap: 'round' });
    g.circle(chest.x, chest.y, 4.5 * s).fill({ color: col });
  } else if (appearance.archetype === 'striker') {
    g.moveTo(head.x - facing * 2 * s, head.y - 1 * s);
    g.lineTo(head.x + facing * 8 * s, head.y - 2 * s);
    g.stroke({ width: 2.8 * s, color: appearance.glowColor, alpha: 1, cap: 'round' });
  } else if (
    appearance.archetype === 'hollow' ||
    appearance.archetype === 'dread_knight' ||
    appearance.archetype === 'gargoyle'
  ) {
    // Dark Souls demonic minions: jagged horns, ember eyes, tattered wings/greatsword
    const eyeCol = 0xff3b30;
    g.circle(head.x + facing * 3.8 * s, head.y - 1 * s, 2.1 * s).fill({ color: eyeCol });
    glowG.circle(head.x + facing * 3.8 * s, head.y - 1 * s, 4.5 * s).fill({ color: eyeCol, alpha: 0.72 * glowIntensity });
    g.moveTo(head.x - 3 * s, head.y - 6 * s).lineTo(head.x - 10 * s, head.y - 17 * s);
    g.moveTo(head.x + 3 * s, head.y - 6 * s).lineTo(head.x + 10 * s, head.y - 17 * s);
    g.stroke({ width: 2.6 * s, color: appearance.glowColor, alpha: 0.95, cap: 'round' });

    if (appearance.archetype === 'gargoyle') {
      // Demon bat wings
      for (const side of [-1, 1] as const) {
        g.poly([
          chest.x, chest.y,
          chest.x + side * 26 * s, chest.y - 22 * s,
          chest.x + side * 20 * s, chest.y + 4 * s,
        ]).stroke({ width: 2.4 * s, color: inkCol, alpha: 0.95 });
        g.poly([
          chest.x, chest.y,
          chest.x + side * 26 * s, chest.y - 22 * s,
          chest.x + side * 20 * s, chest.y + 4 * s,
        ]).fill({ color: 0x3b0764, alpha: 0.85 });
      }
    } else if (appearance.archetype === 'dread_knight') {
      // Heavy iron greatsword + spiked pauldrons
      const fh = frontArm.end;
      const fe = frontArm.mid;
      const bladeAngle = Math.atan2(fh.y - fe.y, fh.x - fe.x) - facing * 0.25;
      const tipX = fh.x + Math.cos(bladeAngle) * 38 * s;
      const tipY = fh.y + Math.sin(bladeAngle) * 38 * s;
      g.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      g.stroke({ width: 7.5 * s, color: inkCol, alpha: 0.95, cap: 'round' });
      g.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      g.stroke({ width: 4.5 * s, color: 0x94a3b8, alpha: 0.96, cap: 'round' });
    }
  } else if (appearance.archetype === 'boss') {
    const acc = appearance.bossAccessory;
    // Flowing boss cape (black-outlined)
    g.moveTo(rig.scarfNodes[0].x, rig.scarfNodes[0].y + 8 * s);
    for (let i = 1; i < rig.scarfNodes.length; i++) {
      g.lineTo(rig.scarfNodes[i].x, rig.scarfNodes[i].y + 8 * s + i * 2.5);
    }
    g.stroke({ width: 8.5 * s, color: inkCol, alpha: 0.92, cap: 'round', join: 'round' });
    g.moveTo(rig.scarfNodes[0].x, rig.scarfNodes[0].y + 8 * s);
    for (let i = 1; i < rig.scarfNodes.length; i++) {
      g.lineTo(rig.scarfNodes[i].x, rig.scarfNodes[i].y + 8 * s + i * 2.5);
    }
    g.stroke({ width: 5 * s, color: appearance.glowColor, alpha: 0.88, cap: 'round', join: 'round' });

    if (acc === 'devil_wings') {
      // Ironmouse: Pink bat wings + twin devil horns
      for (const side of [-1, 1] as const) {
        g.poly([
          chest.x, chest.y,
          chest.x + side * 32 * s, chest.y - 24 * s,
          chest.x + side * 24 * s, chest.y + 8 * s,
        ]).fill({ color: 0xec4899, alpha: 0.85 });
      }
      g.moveTo(head.x - 4 * s, head.y - 7 * s).lineTo(head.x - 9 * s, head.y - 18 * s);
      g.moveTo(head.x + 4 * s, head.y - 7 * s).lineTo(head.x + 9 * s, head.y - 18 * s);
      g.stroke({ width: 3.2 * s, color: 0xf472b6, alpha: 1, cap: 'round' });
    } else if (acc === 'cyber_dragon') {
      // Zentreya: Dragon horns + glowing orange visor + tail
      g.moveTo(head.x - 5 * s, head.y - 6 * s).lineTo(head.x - 14 * s, head.y - 20 * s);
      g.moveTo(head.x + 5 * s, head.y - 6 * s).lineTo(head.x + 14 * s, head.y - 20 * s);
      g.stroke({ width: 3.2 * s, color: 0xf97316, alpha: 1, cap: 'round' });
      g.moveTo(head.x - facing * 2 * s, head.y - 1 * s).lineTo(head.x + facing * 9 * s, head.y - 2 * s);
      g.stroke({ width: 3 * s, color: 0xfef08a, alpha: 1, cap: 'round' });
    } else if (acc === 'orca_fins') {
      // Shylily: Sleek black & white orca fins
      g.poly([head.x - 7 * s, head.y - 6 * s, head.x - 13 * s, head.y - 20 * s, head.x - 1 * s, head.y - 9 * s]).fill({ color: 0x0f172a });
      g.poly([head.x + 7 * s, head.y - 6 * s, head.x + 13 * s, head.y - 20 * s, head.x + 1 * s, head.y - 9 * s]).fill({ color: 0x38bdf8 });
    } else if (acc === 'bald_crown_greatsword') {
      // Asmongold: Shiny bald head glint + crooked gold crown + giant greatsword
      g.arc(head.x - 2 * s, head.y - 3 * s, 4 * s, -2.5, -0.7).stroke({ width: 2 * s, color: 0xffffff, alpha: 0.95 });
      g.poly([
        head.x - 6 * s, head.y - 8 * s,
        head.x - 7 * s, head.y - 16 * s,
        head.x - 2 * s, head.y - 11 * s,
        head.x + 1 * s, head.y - 18 * s,
        head.x + 6 * s, head.y - 10 * s,
      ]).fill({ color: 0xfacc15 });
      const fh = frontArm.end;
      g.moveTo(fh.x, fh.y).lineTo(fh.x + facing * 44 * s, fh.y - 24 * s);
      g.stroke({ width: 5.5 * s, color: 0xe2e8f0, alpha: 0.95, cap: 'round' });
    } else if (acc === 'fedora_chain') {
      // Lord Kebun: Fedora brim + gold chain
      g.moveTo(head.x - 12 * s, head.y - 7 * s).lineTo(head.x + 12 * s, head.y - 7 * s);
      g.stroke({ width: 2.8 * s, color: 0xf43f5e, alpha: 1, cap: 'round' });
      g.rect(head.x - 7 * s, head.y - 15 * s, 14 * s, 8 * s).fill({ color: 0x1e293b });
      g.circle(chest.x, chest.y + 4 * s, 3.2 * s).stroke({ width: 2 * s, color: 0xfacc15 });
    } else if (acc === 'shades_rooster') {
      // Buddha: Sunglasses + red rooster crest
      g.rect(head.x + facing * 1 * s, head.y - 3.5 * s, facing * 7 * s, 3.5 * s).fill({ color: 0x090d14 });
      g.poly([
        head.x - 4 * s, head.y - 8 * s,
        head.x - 2 * s, head.y - 17 * s,
        head.x + 2 * s, head.y - 14 * s,
        head.x + 5 * s, head.y - 18 * s,
        head.x + 6 * s, head.y - 8 * s,
      ]).fill({ color: 0xef4444 });
    } else if (acc === 'peanut_shell') {
      // BurntPeanut: Golden peanut shell crest + goofy wide eyes
      g.ellipse(head.x, head.y - 11 * s, 6.5 * s, 8.5 * s).fill({ color: 0xd97706 });
      g.circle(head.x + facing * 2 * s, head.y - 2 * s, 2.5 * s).fill({ color: 0xffffff });
      g.circle(head.x + facing * 5.2 * s, head.y - 2 * s, 2.5 * s).fill({ color: 0xffffff });
    } else if (acc === 'abyss_demon_lord' || acc === 'abyss_gatekeeper' || acc === 'abyss_executioner') {
      // Dark Souls bosses: huge curved obsidian horns + demon wings + flaming greatsword
      g.moveTo(head.x - 5 * s, head.y - 6 * s).lineTo(head.x - 16 * s, head.y - 24 * s);
      g.moveTo(head.x + 5 * s, head.y - 6 * s).lineTo(head.x + 16 * s, head.y - 24 * s);
      g.stroke({ width: 3.8 * s, color: appearance.glowColor, alpha: 1, cap: 'round' });
      g.circle(head.x + facing * 3.8 * s, head.y - 1 * s, 2.5 * s).fill({ color: 0xfef08a });
      if (acc === 'abyss_demon_lord') {
        for (const side of [-1, 1] as const) {
          g.poly([
            chest.x, chest.y,
            chest.x + side * 42 * s, chest.y - 34 * s,
            chest.x + side * 30 * s, chest.y + 12 * s,
          ]).fill({ color: 0x7f1d1d, alpha: 0.9 });
        }
      }
      const fh = frontArm.end;
      const fe = frontArm.mid;
      const ba = Math.atan2(fh.y - fe.y, fh.x - fe.x) - facing * 0.2;
      g.moveTo(fh.x, fh.y).lineTo(fh.x + Math.cos(ba) * 46 * s, fh.y + Math.sin(ba) * 46 * s);
      g.stroke({ width: 5.8 * s, color: 0xfef2f2, alpha: 0.96, cap: 'round' });
      glowG.moveTo(fh.x, fh.y).lineTo(fh.x + Math.cos(ba) * 46 * s, fh.y + Math.sin(ba) * 46 * s);
      glowG.stroke({ width: 10 * s, color: appearance.glowColor, alpha: 0.65 * glowIntensity, cap: 'round' });
    } else {
      // Default crown horns for creator bosses (CaseOh, IShowSpark, Mr. Checkbook, X-Elixir, Moist-Blade)
      g.moveTo(head.x - 5 * s, head.y - 6 * s);
      g.lineTo(head.x - 12 * s, head.y - 18 * s);
      g.moveTo(head.x + 5 * s, head.y - 6 * s);
      g.lineTo(head.x + 12 * s, head.y - 18 * s);
      g.stroke({ width: 3 * s, color: appearance.glowColor, alpha: 1, cap: 'round' });
      g.circle(head.x + facing * 3.5 * s, head.y - 1 * s, 2.4 * s).fill({ color: appearance.glowColor });
    }
  }

  // Equipped Melee & Ranged Weapons for players
  if (appearance.archetype === 'player') {
    const mw = appearance.meleeWeapon ?? 'sword';
    const rw = appearance.rangedWeapon ?? 'dual_handguns';
    const shootingNow = (appearance.gunFlashTimer ?? 0) > 0;
    const isMeleeSwinging =
      action === 'light1' ||
      action === 'light2' ||
      action === 'light3' ||
      action === 'heavy' ||
      action === 'airSlam' ||
      action === 'riposte';
    const fh = frontArm.end;
    const fe = frontArm.mid;
    const bh = backArm.end;
    const be = backArm.mid;
    const handAngle = Math.atan2(fh.y - fe.y, fh.x - fe.x);
    const backAngle = Math.atan2(bh.y - be.y, bh.x - be.x);

    if (action === 'flask') {
      // Glowing amber Crimson Estus Flask held up near mouth
      g.circle(fh.x, fh.y - 4 * s, 5.5 * s).fill({ color: 0xf59e0b, alpha: 0.96 });
      g.circle(fh.x, fh.y - 4 * s, 5.5 * s).stroke({ width: 2.2 * s, color: inkCol });
      glowG.circle(fh.x, fh.y - 4 * s, 12 * s).fill({ color: 0xfbbf24, alpha: 0.72 * glowIntensity });
    } else if (shootingNow && !appearance.isDarkSouls) {
      // Draw ranged weapon aim & bright muzzle flash
      const muzzleDist = rw === 'machine_gun' ? 24 * s : rw === 'fast_shotgun' ? 26 * s : 14 * s;
      const mx = fh.x + facing * muzzleDist;
      const my = fh.y - 2 * s;

      g.moveTo(fh.x, fh.y - 2 * s).lineTo(mx, my);
      g.stroke({
        width: (rw === 'fast_shotgun' ? 4.4 : rw === 'machine_gun' ? 3.8 : 3.0) * s,
        color: 0xe2e8f0,
        alpha: 0.98,
        cap: 'round',
      });

      if (rw === 'dual_handguns') {
        const bmx = bh.x + facing * 13 * s;
        const bmy = bh.y - 2 * s;
        g.moveTo(bh.x, bh.y - 2 * s).lineTo(bmx, bmy);
        g.stroke({ width: 2.8 * s, color: 0xe2e8f0, alpha: 0.92, cap: 'round' });
        glowG.circle(bmx, bmy, 7 * s).fill({ color: 0xfef08a, alpha: 0.72 * glowIntensity });
      }

      glowG.circle(mx, my, 9 * s).fill({ color: 0xfef08a, alpha: 0.82 * glowIntensity });
      glowG.moveTo(mx, my).lineTo(mx + facing * 14 * s, my);
      glowG.stroke({ width: 3 * s, color: activeAuraColor, alpha: 0.75 * glowIntensity, cap: 'round' });
    } else if (mw === 'sword') {
      const bladeAngle = isMeleeSwinging ? handAngle - facing * 0.15 : handAngle - facing * 0.45;
      const tipX = fh.x + Math.cos(bladeAngle) * 34 * s;
      const tipY = fh.y + Math.sin(bladeAngle) * 34 * s;
      g.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      g.stroke({ width: 5.6 * s, color: inkCol, alpha: 0.95, cap: 'round' });
      g.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      g.stroke({ width: 2.8 * s, color: 0xf8fafc, alpha: 0.98, cap: 'round' });
      glowG.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      glowG.stroke({ width: 6.2 * s, color: activeAuraColor, alpha: (isMeleeSwinging ? 0.85 : 0.42) * glowIntensity, cap: 'round' });
      const gx = Math.cos(bladeAngle + Math.PI / 2) * 5.5 * s;
      const gy = Math.sin(bladeAngle + Math.PI / 2) * 5.5 * s;
      g.moveTo(fh.x - gx, fh.y - gy).lineTo(fh.x + gx, fh.y + gy);
      g.stroke({ width: 2.4 * s, color: activeAuraColor, alpha: 0.95, cap: 'round' });
    } else if (mw === 'staff') {
      const staffAngle = isMeleeSwinging
        ? action === 'light3'
          ? time * 26 * facing
          : handAngle
        : -0.55 * facing;
      const halfLen = 28 * s;
      const ax = fh.x - Math.cos(staffAngle) * halfLen * 0.72;
      const ay = fh.y - Math.sin(staffAngle) * halfLen * 0.72;
      const bx = fh.x + Math.cos(staffAngle) * halfLen * 1.15;
      const by = fh.y + Math.sin(staffAngle) * halfLen * 1.15;
      g.moveTo(ax, ay).lineTo(bx, by);
      g.stroke({ width: 6.2 * s, color: inkCol, alpha: 0.95, cap: 'round' });
      g.moveTo(ax, ay).lineTo(bx, by);
      g.stroke({ width: 3.2 * s, color: 0xe2e8f0, alpha: 0.96, cap: 'round' });
      glowG.moveTo(ax, ay).lineTo(bx, by);
      glowG.stroke({ width: 6.5 * s, color: activeAuraColor, alpha: (isMeleeSwinging ? 0.8 : 0.36) * glowIntensity, cap: 'round' });
      glowG.circle(ax, ay, 4.2 * s).fill({ color: activeAuraColor, alpha: 0.85 * glowIntensity });
      glowG.circle(bx, by, 4.8 * s).fill({ color: activeAuraColor, alpha: 0.9 * glowIntensity });
    } else if (mw === 'umbrella') {
      const openCanopy = isMeleeSwinging || action === 'fall' || action === 'block';
      const uAngle = openCanopy
        ? action === 'fall'
          ? -Math.PI / 2
          : handAngle
        : handAngle - facing * 0.25;
      const tipX = fh.x + Math.cos(uAngle) * 32 * s;
      const tipY = fh.y + Math.sin(uAngle) * 32 * s;
      g.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      g.stroke({ width: 5.2 * s, color: inkCol, alpha: 0.95, cap: 'round' });
      g.moveTo(fh.x, fh.y).lineTo(tipX, tipY);
      g.stroke({ width: 2.5 * s, color: 0xf1f5f9, alpha: 0.96, cap: 'round' });

      if (openCanopy) {
        const perp = uAngle + Math.PI / 2;
        const ribBaseX = fh.x + Math.cos(uAngle) * 20 * s;
        const ribBaseY = fh.y + Math.sin(uAngle) * 20 * s;
        const span = 18 * s;
        const leftEdgeX = ribBaseX + Math.cos(perp) * span;
        const leftEdgeY = ribBaseY + Math.sin(perp) * span;
        const rightEdgeX = ribBaseX - Math.cos(perp) * span;
        const rightEdgeY = ribBaseY - Math.sin(perp) * span;
        g.poly([tipX, tipY, leftEdgeX, leftEdgeY, rightEdgeX, rightEdgeY]).fill({
          color: activeAuraColor,
          alpha: 0.72,
        });
        g.poly([tipX, tipY, leftEdgeX, leftEdgeY, rightEdgeX, rightEdgeY]).stroke({
          width: 2.4 * s,
          color: inkCol,
          alpha: 0.95,
        });
        glowG.poly([tipX, tipY, leftEdgeX, leftEdgeY, rightEdgeX, rightEdgeY]).fill({
          color: activeAuraColor,
          alpha: 0.45 * glowIntensity,
        });
      } else {
        glowG.moveTo(fh.x + Math.cos(uAngle) * 14 * s, fh.y + Math.sin(uAngle) * 14 * s).lineTo(tipX, tipY);
        glowG.stroke({ width: 5.5 * s, color: activeAuraColor, alpha: 0.65 * glowIntensity, cap: 'round' });
      }
    } else if (mw === 'dual_daggers') {
      const fTipX = fh.x + Math.cos(handAngle) * 17 * s;
      const fTipY = fh.y + Math.sin(handAngle) * 17 * s;
      const bTipX = bh.x + Math.cos(backAngle) * 16 * s;
      const bTipY = bh.y + Math.sin(backAngle) * 16 * s;
      g.moveTo(fh.x, fh.y).lineTo(fTipX, fTipY);
      g.moveTo(bh.x, bh.y).lineTo(bTipX, bTipY);
      g.stroke({ width: 5.2 * s, color: inkCol, alpha: 0.95, cap: 'round' });
      g.moveTo(fh.x, fh.y).lineTo(fTipX, fTipY);
      g.moveTo(bh.x, bh.y).lineTo(bTipX, bTipY);
      g.stroke({ width: 2.5 * s, color: 0xf8fafc, alpha: 0.98, cap: 'round' });
      glowG.moveTo(fh.x, fh.y).lineTo(fTipX, fTipY);
      glowG.moveTo(bh.x, bh.y).lineTo(bTipX, bTipY);
      glowG.stroke({ width: 5.4 * s, color: activeAuraColor, alpha: (isMeleeSwinging ? 0.9 : 0.46) * glowIntensity, cap: 'round' });
    }
  }

  // Subtle weapon/fist highlight on active attack frames
  if (activeLimb) {
    const pt = rig.worldJoints[activeLimb];
    glowG.circle(pt.x, pt.y, 8 * s).fill({ color: activeAuraColor, alpha: 0.7 * glowIntensity });
  }

  // Telegraph glow during windup
  if (isWindup) {
    const pulse = (0.55 + Math.sin(time * 32) * 0.35) * glowIntensity;
    glowG.circle(head.x, head.y - 14 * s, 5 * s).fill({ color: 0xff3b30, alpha: pulse });
    glowG.circle(frontArm.end.x, frontArm.end.y, 9 * s).fill({ color: appearance.glowColor, alpha: pulse });
  }

  // Staggered/Parry-Vulnerable Golden Halo over head in Dark Souls Mode
  if (action === 'staggered') {
    const ringAlpha = 0.85 + Math.sin(time * 24) * 0.15;
    glowG.circle(head.x, head.y - 16 * s, 10 * s).stroke({ width: 3 * s, color: 0xfacc15, alpha: ringAlpha });
    g.circle(head.x, head.y - 16 * s, 7 * s).stroke({ width: 2 * s, color: 0xfef08a, alpha: 0.95 });
  }

  // Energy parry/block shield (Dark Souls kite shield or neon parry arc)
  if (isBlocking) {
    const shieldX = chest.x + facing * 18 * s;
    const shieldY = chest.y + 2 * s;
    if (appearance.isDarkSouls) {
      g.poly([
        shieldX - facing * 4 * s, shieldY - 17 * s,
        shieldX + facing * 10 * s, shieldY - 14 * s,
        shieldX + facing * 10 * s, shieldY + 6 * s,
        shieldX + facing * 1 * s, shieldY + 19 * s,
        shieldX - facing * 4 * s, shieldY + 6 * s,
      ]).fill({ color: 0x334155, alpha: 0.95 });
      g.poly([
        shieldX - facing * 4 * s, shieldY - 17 * s,
        shieldX + facing * 10 * s, shieldY - 14 * s,
        shieldX + facing * 10 * s, shieldY + 6 * s,
        shieldX + facing * 1 * s, shieldY + 19 * s,
        shieldX - facing * 4 * s, shieldY + 6 * s,
      ]).stroke({ width: 2.6 * s, color: 0x94a3b8, alpha: 0.95 });
    } else {
      glowG.arc(shieldX, shieldY, 24 * s, facing > 0 ? -1.1 : Math.PI - 1.1, facing > 0 ? 1.1 : Math.PI + 1.1);
      glowG.stroke({ width: 4 * s, color: activeAuraColor, alpha: 0.85 * glowIntensity, cap: 'round' });
      g.arc(shieldX, shieldY, 24 * s, facing > 0 ? -1.1 : Math.PI - 1.1, facing > 0 ? 1.1 : Math.PI + 1.1);
      g.stroke({ width: 2.2 * s, color: 0xe0f2fe, alpha: 0.95, cap: 'round' });
    }
  }
}

// Verlet Ragdoll for defeated fighters
interface RagdollNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

interface RagdollLink {
  a: number;
  b: number;
  len: number;
}

export class VerletRagdoll {
  private nodes: RagdollNode[];
  private links: RagdollLink[];
  public life = 2.6;
  public readonly maxLife = 2.6;
  private color: number;
  private lineWidth: number;
  private scale: number;

  constructor(rig: RigState, impulseVx: number, impulseVy: number, color: number, lineWidth: number, scale: number) {
    this.color = color;
    this.lineWidth = lineWidth;
    this.scale = scale;

    const j = rig.worldJoints;
    const pts = [
      j.head, // 0
      j.chest, // 1
      j.pelvis, // 2
      j.frontElbow, // 3
      j.frontHand, // 4
      j.backElbow, // 5
      j.backHand, // 6
      j.frontKnee, // 7
      j.frontFoot, // 8
      j.backKnee, // 9
      j.backFoot, // 10
    ];

    this.nodes = pts.map((p, idx) => {
      const jitterX = (Math.random() - 0.5) * 4;
      const jitterY = (Math.random() - 0.5) * 4;
      const mult = idx === 0 ? 1.25 : 1;
      return {
        x: p.x,
        y: p.y,
        ox: p.x - (impulseVx * 0.016 * mult + jitterX),
        oy: p.y - (impulseVy * 0.016 * mult + jitterY),
      };
    });

    const pairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
      [1, 5],
      [5, 6],
      [2, 7],
      [7, 8],
      [2, 9],
      [9, 10],
      // Structural spine/hip stability links
      [0, 2],
    ];

    this.links = pairs.map(([a, b]) => {
      const dx = this.nodes[b].x - this.nodes[a].x;
      const dy = this.nodes[b].y - this.nodes[a].y;
      return { a, b, len: Math.max(4, Math.hypot(dx, dy)) };
    });
  }

  public update(dt: number, floorY: number, arenaWidth: number): boolean {
    this.life -= dt;
    if (this.life <= 0) return false;

    const gravity = 1550 * dt * dt;
    const damping = 0.985;

    for (const n of this.nodes) {
      const vx = (n.x - n.ox) * damping;
      const vy = (n.y - n.oy) * damping;
      n.ox = n.x;
      n.oy = n.y;
      n.x += vx;
      n.y += vy + gravity;
    }

    for (let iter = 0; iter < 5; iter++) {
      for (const l of this.links) {
        const na = this.nodes[l.a];
        const nb = this.nodes[l.b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - l.len) / d * 0.5;
        na.x += dx * diff;
        na.y += dy * diff;
        nb.x -= dx * diff;
        nb.y -= dy * diff;
      }

      for (const n of this.nodes) {
        if (n.y > floorY) {
          const vx = n.x - n.ox;
          n.y = floorY;
          n.ox = n.x - vx * 0.72; // floor friction
        }
        if (n.x < 24) n.x = 24;
        if (n.x > arenaWidth - 24) n.x = arenaWidth - 24;
      }
    }

    return true;
  }

  public draw(g: Graphics): void {
    const alpha = Math.min(1, this.life / 0.8) * 0.85;
    const lw = this.lineWidth * this.scale;
    const n = this.nodes;

    const seg = (a: number, b: number, w: number) => {
      g.moveTo(n[a].x, n[a].y);
      g.lineTo(n[b].x, n[b].y);
      g.stroke({ width: w + 4.2 * this.scale, color: 0x05070c, alpha, cap: 'round' });
      g.moveTo(n[a].x, n[a].y);
      g.lineTo(n[b].x, n[b].y);
      g.stroke({ width: w, color: this.color, alpha, cap: 'round' });
    };

    seg(1, 2, lw * 1.1);
    seg(1, 3, lw * 0.9);
    seg(3, 4, lw * 0.9);
    seg(1, 5, lw * 0.85);
    seg(5, 6, lw * 0.85);
    seg(2, 7, lw * 0.95);
    seg(7, 8, lw * 0.95);
    seg(2, 9, lw * 0.9);
    seg(9, 10, lw * 0.9);

    g.circle(n[0].x, n[0].y, 8 * this.scale + 2.2 * this.scale).fill({ color: 0x05070c, alpha });
    g.circle(n[0].x, n[0].y, 8 * this.scale).fill({ color: this.color, alpha });
  }
}
