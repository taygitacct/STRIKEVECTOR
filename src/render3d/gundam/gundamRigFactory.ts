/**
 * Project G-COMMAND (Mobile Suit Command) — Unified 3D Rig Factory
 * (`src/render3d/gundam/gundamRigFactory.ts`)
 *
 * Single entry point dispatching every UC 1979 unit definition to its flagship
 * articulated rig builder while guaranteeing all 9 Breaker sockets exist.
 */

import type { GundamUnitDef } from '../../gundam/gundamTypes.ts';
import { buildGmRig, buildRx782Rig, type EffRigBuildOptions } from './gundamEffRigs.ts';
import type { GundamArticulatedRig } from './gundamRigBuilderShared.ts';
import {
  buildBallRig,
  buildCoreFighterRig,
  buildMusaiRig,
  buildPilotRig,
  buildWhiteBaseRig,
  buildZakuIRig,
  type SupportRigBuildOptions,
} from './gundamSupportRigs.ts';
import {
  buildCharZakuRig,
  buildGoufRig,
  buildZakuIIRig,
  type ZeonRigBuildOptions,
} from './gundamZeonRigs.ts';

export type UnifiedRigBuildOptions = EffRigBuildOptions & ZeonRigBuildOptions & SupportRigBuildOptions;

export function buildGundamUnitRig(
  unitDef: GundamUnitDef,
  opts: UnifiedRigBuildOptions = {},
): GundamArticulatedRig {
  switch (unitDef.id) {
    case 'eff_rx78_2':
      return buildRx782Rig(unitDef, opts);
    case 'eff_gm':
      return buildGmRig(unitDef, opts);
    case 'eff_white_base':
      return buildWhiteBaseRig(unitDef, opts);
    case 'eff_ball':
      return buildBallRig(unitDef, opts);
    case 'eff_core_fighter':
      return buildCoreFighterRig(unitDef, opts);
    case 'eff_pilot':
    case 'zeon_pilot':
      return buildPilotRig(unitDef, opts);
    case 'zeon_zaku_i':
      return buildZakuIRig(unitDef, opts);
    case 'zeon_zaku_ii':
      return buildZakuIIRig(unitDef, opts);
    case 'zeon_char_zaku':
      return buildCharZakuRig(unitDef, opts);
    case 'zeon_gouf':
      return buildGoufRig(unitDef, opts);
    case 'zeon_musai':
      return buildMusaiRig(unitDef, opts);
    default:
      return unitDef.camp === 'camp_b'
        ? buildZakuIIRig(unitDef, opts)
        : buildGmRig(unitDef, opts);
  }
}
