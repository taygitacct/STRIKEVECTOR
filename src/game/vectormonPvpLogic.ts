/**
 * Vectormon PvP Bridge — Turn-Based Link Battle Logic (Section 1.6)
 * - Imports saved local Vectormon parties or SVTM1: share codes
 * - Curated preset squads for instant hot-seat or solo testing
 * - Pure deterministic turn resolver reusing vectormonLogic damage & type math
 */

import { VECTORMON_DEX, VECTORMON_MOVES } from './vectormonData';
import { decodeTeamExportCode, type ExportedPartyMon } from './vectormonEndgame';
import {
  calculateMoveDamage,
  computeEffectiveSpeed,
  computeStatusChipDamage,
  createVectormonInstance,
  getTypeEffectiveness,
} from './vectormonLogic';
import type {
  VectormonInstance,
  VectormonMove,
  VectormonSpecies,
} from './vectormonTypes';

export const VECTORMON_PVP_STORAGE_KEY = 'strikevector_vectormon_pvp_v1';

export type PvpTurnAction =
  | { kind: 'move'; moveIndex: number }
  | { kind: 'switch'; partyIndex: number };

export interface PvpPresetTeam {
  id: string;
  label: string;
  trainer: string;
  accentHex: string;
  speciesIds: string[];
  level: number;
}

export interface PvpTeamRecords {
  p1Wins: number;
  p2Wins: number;
  matches: number;
  lastOpponent: string;
}

export interface PvpTurnEvent {
  actorSide: 'p1' | 'p2' | 'system';
  text: string;
  effectiveness?: number;
  critical?: boolean;
  faintedSide?: 'p1' | 'p2';
  damageDealt?: number;
  moveType?: VectormonMove['type'];
}

export interface PvpBattleState {
  p1Name: string;
  p2Name: string;
  p1Party: VectormonInstance[];
  p2Party: VectormonInstance[];
  p1ActiveIdx: number;
  p2ActiveIdx: number;
  turn: number;
  winner: 'p1' | 'p2' | null;
  log: string[];
}

export function getSpeciesById(id: string): VectormonSpecies {
  return VECTORMON_DEX.find((s) => s.id === id) ?? VECTORMON_DEX[0]!;
}

/** Curated PvP link teams using real Vectormon Dex species. */
export function buildPvpPresets(): PvpPresetTeam[] {
  const pick = (ids: string[], fallbackOffset: number): string[] => {
    const valid = ids.filter((id) => VECTORMON_DEX.some((s) => s.id === id));
    if (valid.length >= 3) return valid.slice(0, 3);
    const extra = VECTORMON_DEX.slice(fallbackOffset, fallbackOffset + 3).map((s) => s.id);
    return [...valid, ...extra].slice(0, 3);
  };
  return [
    {
      id: 'starters',
      label: 'Starter Trio',
      trainer: 'RED VECTOR',
      accentHex: '#ef4444',
      speciesIds: pick(['bowser', 'metal_sonic', 'hollow_knight'], 0),
      level: 50,
    },
    {
      id: 'abyss_lords',
      label: 'Abyss Legends',
      trainer: 'SOUL KEEPER',
      accentHex: '#f59e0b',
      speciesIds: pick(['artorias', 'vaelor', 'malakor'], 4),
      level: 50,
    },
    {
      id: 'anime_apex',
      label: 'Anime Apex',
      trainer: 'SHONEN ACE',
      accentHex: '#a855f7',
      speciesIds: pick(['sukuna', 'aizen', 'kaido'], 10),
      level: 50,
    },
    {
      id: 'creator_allstars',
      label: 'Creator Icons',
      trainer: 'STREAM VIP',
      accentHex: '#ec4899',
      speciesIds: pick(['ironmouse', 'shoe0nhead', 'adam_smasher'], 16),
      level: 50,
    },
  ];
}

export function instantiatePresetParty(preset: PvpPresetTeam, seedPrefix: string): VectormonInstance[] {
  return preset.speciesIds.map((spId, idx) =>
    createVectormonInstance(
      getSpeciesById(spId),
      preset.level,
      VECTORMON_MOVES,
      `${seedPrefix}_${idx}`,
      idx === 2,
    ),
  );
}

/** Hydrate a portable SVTM1: export code into playable PvP Vectormon instances. */
export function instantiateExportedParty(
  code: string,
  normalizeLevel = true,
  seedPrefix = 'imp',
): { ok: true; party: VectormonInstance[] } | { ok: false; error: string } {
  const decoded: ExportedPartyMon[] | null = decodeTeamExportCode(code);
  if (!decoded || decoded.length === 0) {
    return { ok: false, error: 'Invalid SVTM1: team code.' };
  }
  const party = decoded.slice(0, 6).map((entry, idx) => {
    const species = getSpeciesById(entry.s);
    const lv = normalizeLevel ? 50 : Math.max(1, Math.min(100, Math.round(entry.l)));
    const inst = createVectormonInstance(
      species,
      lv,
      VECTORMON_MOVES,
      `${seedPrefix}_${idx}`,
      entry.sh === 1,
    );
    inst.nickname = entry.n.slice(0, 14) || species.name;
    const validMoves = entry.m
      .map((mId) => VECTORMON_MOVES[mId])
      .filter((m): m is VectormonMove => Boolean(m));
    if (validMoves.length > 0) {
      inst.moves = validMoves.slice(0, 4).map((m) => ({
        moveId: m.id,
        pp: m.maxPp,
        maxPp: m.maxPp,
      }));
    }
    return inst;
  });
  return { ok: true, party };
}

/** Clone and full-heal a party for fair PvP link play. */
export function clonePartyForPvp(
  party: readonly VectormonInstance[],
  normalizeLevel = true,
): VectormonInstance[] {
  return party.slice(0, 6).map((mon, idx) => {
    const sp = getSpeciesById(mon.speciesId);
    const inst = createVectormonInstance(
      sp,
      normalizeLevel ? 50 : mon.level,
      VECTORMON_MOVES,
      `pvp_${idx}_${mon.uid}`,
      Boolean(mon.shiny),
    );
    inst.nickname = mon.nickname || sp.name;
    const validMoves = mon.moves
      .map((slot) => VECTORMON_MOVES[slot.moveId])
      .filter((m): m is VectormonMove => Boolean(m));
    if (validMoves.length > 0) {
      inst.moves = validMoves.slice(0, 4).map((m) => ({
        moveId: m.id,
        pp: m.maxPp,
        maxPp: m.maxPp,
      }));
    }
    return inst;
  });
}

export function findFirstAliveIndex(party: readonly VectormonInstance[], skipIdx = -1): number {
  const idx = party.findIndex((m, i) => i !== skipIdx && m.hp > 0);
  if (idx >= 0) return idx;
  return party.findIndex((m) => m.hp > 0);
}

export function createPvpBattleState(
  p1Name: string,
  p1Party: VectormonInstance[],
  p2Name: string,
  p2Party: VectormonInstance[],
): PvpBattleState {
  const p1Clone = p1Party.map((m) => ({ ...m, moves: m.moves.map((mv) => ({ ...mv })) }));
  const p2Clone = p2Party.map((m) => ({ ...m, moves: m.moves.map((mv) => ({ ...mv })) }));
  const p1ActiveIdx = Math.max(0, findFirstAliveIndex(p1Clone));
  const p2ActiveIdx = Math.max(0, findFirstAliveIndex(p2Clone));
  return {
    p1Name: p1Name.trim() || 'PLAYER 1',
    p2Name: p2Name.trim() || 'PLAYER 2',
    p1Party: p1Clone,
    p2Party: p2Clone,
    p1ActiveIdx,
    p2ActiveIdx,
    turn: 1,
    winner: null,
    log: [
      `LINK BATTLE: ${p1Name} vs ${p2Name}!`,
      `${p1Clone[p1ActiveIdx]?.nickname ?? 'P1'} faces ${p2Clone[p2ActiveIdx]?.nickname ?? 'P2'}!`,
    ],
  };
}

/** Pick smart CPU move/switch favoring super-effective attacks. */
export function choosePvpAiAction(
  myParty: readonly VectormonInstance[],
  myActiveIdx: number,
  foeMon: VectormonInstance,
): PvpTurnAction {
  const active = myParty[myActiveIdx];
  if (!active || active.hp <= 0) {
    const nextIdx = findFirstAliveIndex(myParty);
    return { kind: 'switch', partyIndex: Math.max(0, nextIdx) };
  }
  const foeSp = getSpeciesById(foeMon.speciesId);
  let bestIdx = 0;
  let bestScore = -1;
  active.moves.forEach((slot, idx) => {
    const mv = VECTORMON_MOVES[slot.moveId];
    if (!mv || slot.pp <= 0) return;
    if (mv.effect === 'heal' && active.hp / active.maxHp < 0.45) {
      bestIdx = idx;
      bestScore = 999;
      return;
    }
    const eff = getTypeEffectiveness(mv.type, foeSp.type, foeSp.secondaryType);
    const score = mv.power * eff * (0.85 + Math.random() * 0.3);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });
  return { kind: 'move', moveIndex: bestIdx };
}

/** Resolve one simultaneous turn in a Vectormon PvP Link Battle. */
export function resolvePvpTurn(
  prev: PvpBattleState,
  p1Action: PvpTurnAction,
  p2Action: PvpTurnAction,
  rng: () => number = Math.random,
): { state: PvpBattleState; events: PvpTurnEvent[] } {
  const state: PvpBattleState = {
    ...prev,
    p1Party: prev.p1Party.map((m) => ({ ...m, moves: m.moves.map((mv) => ({ ...mv })) })),
    p2Party: prev.p2Party.map((m) => ({ ...m, moves: m.moves.map((mv) => ({ ...mv })) })),
    log: [...prev.log],
  };
  const events: PvpTurnEvent[] = [];

  if (state.winner) return { state, events };

  const pushEvent = (ev: PvpTurnEvent) => {
    events.push(ev);
    state.log.push(ev.text);
    if (state.log.length > 24) state.log = state.log.slice(-24);
  };

  // Switches happen first
  const handleSwitch = (side: 'p1' | 'p2', targetIdx: number) => {
    const party = side === 'p1' ? state.p1Party : state.p2Party;
    const currentIdx = side === 'p1' ? state.p1ActiveIdx : state.p2ActiveIdx;
    const mon = party[targetIdx];
    if (!mon || mon.hp <= 0 || targetIdx === currentIdx) return false;
    if (side === 'p1') state.p1ActiveIdx = targetIdx;
    else state.p2ActiveIdx = targetIdx;
    pushEvent({ actorSide: side, text: `${side === 'p1' ? state.p1Name : state.p2Name} sent out ${mon.nickname}!` });
    return true;
  };

  let p1Switched = false;
  let p2Switched = false;
  if (p1Action.kind === 'switch') p1Switched = handleSwitch('p1', p1Action.partyIndex);
  if (p2Action.kind === 'switch') p2Switched = handleSwitch('p2', p2Action.partyIndex);

  const p1Mon = state.p1Party[state.p1ActiveIdx]!;
  const p2Mon = state.p2Party[state.p2ActiveIdx]!;
  const p1Spd = computeEffectiveSpeed(p1Mon);
  const p2Spd = computeEffectiveSpeed(p2Mon);
  const order: Array<'p1' | 'p2'> =
    p1Spd > p2Spd ? ['p1', 'p2'] : p2Spd > p1Spd ? ['p2', 'p1'] : rng() < 0.5 ? ['p1', 'p2'] : ['p2', 'p1'];

  const executeMove = (side: 'p1' | 'p2', moveIndex: number) => {
    const atkMon = side === 'p1' ? state.p1Party[state.p1ActiveIdx]! : state.p2Party[state.p2ActiveIdx]!;
    const defSide: 'p1' | 'p2' = side === 'p1' ? 'p2' : 'p1';
    const defMon = defSide === 'p1' ? state.p1Party[state.p1ActiveIdx]! : state.p2Party[state.p2ActiveIdx]!;
    if (atkMon.hp <= 0 || defMon.hp <= 0) return;

    const slot = atkMon.moves[moveIndex] ?? atkMon.moves[0];
    const mv = slot ? VECTORMON_MOVES[slot.moveId] : undefined;
    if (!slot || !mv) return;
    if (slot.pp > 0) slot.pp -= 1;

    if (atkMon.status === 'PRZ' && rng() < 0.25) {
      pushEvent({ actorSide: side, text: `${atkMon.nickname} is paralyzed and can't move!` });
      return;
    }

    if (mv.effect === 'heal') {
      const healAmt = Math.max(12, Math.round(atkMon.maxHp * 0.4));
      atkMon.hp = Math.min(atkMon.maxHp, atkMon.hp + healAmt);
      pushEvent({ actorSide: side, text: `${atkMon.nickname} used ${mv.name} (+${healAmt} HP)!`, moveType: mv.type });
      return;
    }
    if (mv.effect === 'buff_atk') {
      atkMon.atkStage = Math.min(6, atkMon.atkStage + 1);
      pushEvent({ actorSide: side, text: `${atkMon.nickname} used ${mv.name} — ATK rose!`, moveType: mv.type });
      return;
    }
    if (mv.effect === 'buff_def') {
      atkMon.defStage = Math.min(6, atkMon.defStage + 1);
      pushEvent({ actorSide: side, text: `${atkMon.nickname} used ${mv.name} — DEF rose!`, moveType: mv.type });
      return;
    }
    if (mv.effect === 'debuff_def') {
      defMon.defStage = Math.max(-6, defMon.defStage - 1);
      pushEvent({ actorSide: side, text: `${atkMon.nickname} used ${mv.name} — foe DEF fell!`, moveType: mv.type });
      return;
    }

    const atkSp = getSpeciesById(atkMon.speciesId);
    const defSp = getSpeciesById(defMon.speciesId);
    const dmg = calculateMoveDamage(atkMon, atkSp, defMon, defSp, mv, rng, 1);

    if (!dmg.hit) {
      pushEvent({ actorSide: side, text: `${atkMon.nickname} used ${mv.name}, but missed!`, moveType: mv.type });
      return;
    }

    defMon.hp = Math.max(0, defMon.hp - dmg.damage);
    const tag =
      dmg.effectiveness > 1.05
        ? ' Super effective!'
        : dmg.effectiveness < 0.9
          ? ' Not very effective.'
          : '';
    const critTag = dmg.critical ? ' CRIT!' : '';
    pushEvent({
      actorSide: side,
      text: `${atkMon.nickname} used ${mv.name} for ${dmg.damage} DMG!${critTag}${tag}`,
      effectiveness: dmg.effectiveness,
      critical: dmg.critical,
      damageDealt: dmg.damage,
      moveType: mv.type,
    });

    if (defMon.hp > 0 && !defMon.status) {
      if (mv.effect === 'status_psn' && rng() < 0.5) {
        defMon.status = 'PSN';
        pushEvent({ actorSide: 'system', text: `${defMon.nickname} was poisoned!` });
      } else if (mv.effect === 'status_brn' && rng() < 0.45) {
        defMon.status = 'BRN';
        pushEvent({ actorSide: 'system', text: `${defMon.nickname} was burned!` });
      } else if (mv.effect === 'status_prz' && rng() < 0.45) {
        defMon.status = 'PRZ';
        pushEvent({ actorSide: 'system', text: `${defMon.nickname} was paralyzed!` });
      }
    }

    if (defMon.hp <= 0) {
      pushEvent({
        actorSide: 'system',
        text: `${defMon.nickname} fainted!`,
        faintedSide: defSide,
      });
    }
  };

  for (const side of order) {
    if (side === 'p1' && !p1Switched && p1Action.kind === 'move') {
      executeMove('p1', p1Action.moveIndex);
    } else if (side === 'p2' && !p2Switched && p2Action.kind === 'move') {
      executeMove('p2', p2Action.moveIndex);
    }
  }

  // End-of-turn status chip
  for (const side of ['p1', 'p2'] as const) {
    const mon = side === 'p1' ? state.p1Party[state.p1ActiveIdx]! : state.p2Party[state.p2ActiveIdx]!;
    if (mon.hp > 0 && (mon.status === 'PSN' || mon.status === 'BRN')) {
      const chip = computeStatusChipDamage(mon);
      mon.hp = Math.max(0, mon.hp - chip);
      pushEvent({
        actorSide: 'system',
        text: `${mon.nickname} took ${chip} ${mon.status} damage!`,
        faintedSide: mon.hp <= 0 ? side : undefined,
      });
    }
  }

  // Auto-advance fainted slot or declare winner
  const p1Alive = findFirstAliveIndex(state.p1Party);
  const p2Alive = findFirstAliveIndex(state.p2Party);
  if (p1Alive < 0) {
    state.winner = 'p2';
    pushEvent({ actorSide: 'system', text: `${state.p2Name} wins the Link Battle!` });
  } else if (p2Alive < 0) {
    state.winner = 'p1';
    pushEvent({ actorSide: 'system', text: `${state.p1Name} wins the Link Battle!` });
  } else {
    if (state.p1Party[state.p1ActiveIdx]!.hp <= 0) {
      state.p1ActiveIdx = p1Alive;
      pushEvent({ actorSide: 'p1', text: `${state.p1Name} sends out ${state.p1Party[p1Alive]!.nickname}!` });
    }
    if (state.p2Party[state.p2ActiveIdx]!.hp <= 0) {
      state.p2ActiveIdx = p2Alive;
      pushEvent({ actorSide: 'p2', text: `${state.p2Name} sends out ${state.p2Party[p2Alive]!.nickname}!` });
    }
    state.turn += 1;
  }

  return { state, events };
}

export function loadPvpRecords(): PvpTeamRecords {
  const fallback: PvpTeamRecords = { p1Wins: 0, p2Wins: 0, matches: 0, lastOpponent: '' };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(VECTORMON_PVP_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PvpTeamRecords>;
    return {
      p1Wins: typeof parsed.p1Wins === 'number' ? Math.max(0, Math.floor(parsed.p1Wins)) : 0,
      p2Wins: typeof parsed.p2Wins === 'number' ? Math.max(0, Math.floor(parsed.p2Wins)) : 0,
      matches: typeof parsed.matches === 'number' ? Math.max(0, Math.floor(parsed.matches)) : 0,
      lastOpponent: typeof parsed.lastOpponent === 'string' ? parsed.lastOpponent : '',
    };
  } catch {
    return fallback;
  }
}

export function recordPvpMatch(winner: 'p1' | 'p2', opponentName: string): PvpTeamRecords {
  const prev = loadPvpRecords();
  const next: PvpTeamRecords = {
    p1Wins: prev.p1Wins + (winner === 'p1' ? 1 : 0),
    p2Wins: prev.p2Wins + (winner === 'p2' ? 1 : 0),
    matches: prev.matches + 1,
    lastOpponent: opponentName.slice(0, 24),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(VECTORMON_PVP_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage issues
  }
  return next;
}
