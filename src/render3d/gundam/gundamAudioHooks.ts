/**
 * Project G-COMMAND (Mobile Suit Command) — M1.6 Audio Adapter
 * (`src/render3d/gundam/gundamAudioHooks.ts`)
 *
 * Thin, null-safe adapter mapping G-COMMAND combat, thruster, shield, melee,
 * and orbital-dive camera cues onto STRIKEVECTOR's shared `AudioEngine` without
 * allocating oscillators directly or leaking boss theme overrides on unmount.
 */

import type { AudioEngine } from '../../game/audio.ts';
import type { AudioStemState } from '../../game/audioDynamic.ts';
import type { GundamBoltStyle } from './gundamVfx.ts';

export interface GundamAudioHooks {
  readonly setStem: (state: AudioStemState) => void;
  readonly onWeaponFire: (style: GundamBoltStyle) => void;
  readonly onMeleeSlash: (comboStep: 0 | 1 | 2) => void;
  readonly onBoost: () => void;
  readonly onLand: () => void;
  readonly onShieldBlock: () => void;
  readonly onExplosion: (heavy?: boolean) => void;
  readonly onStagger: () => void;
  readonly onCameraDive: (enteringCockpit: boolean) => void;
  readonly teardown: () => void;
}

export function createGundamAudioHooks(audio: AudioEngine | null): GundamAudioHooks {
  const safe = (fn: (a: AudioEngine) => void): void => {
    if (!audio) return;
    try {
      fn(audio);
    } catch {
      // Audio context may be suspended or unavailable in headless tests
    }
  };

  return {
    setStem: (state) => {
      safe((a) => a.setAudioStemState(state));
    },
    onWeaponFire: (style) => {
      safe((a) => {
        if (style === 'mega_cyan') {
          a.playSpecial();
          a.playImpact(true, false);
        } else if (style === 'bazooka_amber') {
          a.playImpact(true, false);
          a.playWhoosh(0.68, 0.36);
        } else if (style === 'beam_pink') {
          a.playWhoosh(1.42, 0.32);
        } else {
          a.playWhoosh(1.85, 0.16);
        }
      });
    },
    onMeleeSlash: (comboStep) => {
      safe((a) => {
        const pitch = comboStep === 0 ? 1.15 : comboStep === 1 ? 1.32 : 0.92;
        a.playWhoosh(pitch, comboStep === 2 ? 0.42 : 0.28);
      });
    },
    onBoost: () => {
      safe((a) => a.playDash());
    },
    onLand: () => {
      safe((a) => a.playLand());
    },
    onShieldBlock: () => {
      safe((a) => {
        a.playBlock();
        a.playParry();
      });
    },
    onExplosion: (heavy = false) => {
      safe((a) => a.playImpact(heavy, heavy));
    },
    onStagger: () => {
      safe((a) => {
        a.playParry();
        a.playImpact(true, true);
      });
    },
    onCameraDive: (enteringCockpit) => {
      safe((a) => a.playWhoosh(enteringCockpit ? 0.85 : 1.25, 0.22));
    },
    teardown: () => {
      safe((a) => {
        a.setBossThemeOverride(null);
        a.setAudioStemState('calm');
      });
    },
  };
}
