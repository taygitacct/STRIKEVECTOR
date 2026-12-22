/**
 * Project G-COMMAND (Mobile Suit Command) — M4c Hangar Collapsible Bottom Dock
 * (`src/components/GundamHangarDock.tsx`)
 *
 * Clean, zero-pill matte dock hosting all 7 Gunpla Breaker & G Generation meta tabs:
 * - Assemble (chassis, 6 body + 3 weapon sockets, loadouts, compiled stats)
 * - Paint (4-channel live swatches, livery presets, 4 Builder Part slots)
 * - Workshop (Enhance Alloy, Evolve 1★–4★, Inherit Trait, EX Mastery training)
 * - EX Skills (equip up to 2 universally mastered EX/OP skills)
 * - Crew (Active pilot, 6-slot Bridge Crew assignments, Pilot recruitment)
 * - Dev Tree (zero-spoiler UC 1979 evolution links)
 * - Dispatch (offline `Date.now()` patrol timers + idempotent claims)
 *
 * Zero `backdrop-filter` blur over WebGL, zero static pills, zero pulsing dots.
 */

import { ChevronDown, ChevronUp, Plus, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GUNDAM_UNITS } from '../gundam/gundamCatalog';
import {
  AFFIX_LABELS,
  BUILDER_PART_MAP,
  DISPATCH_MISSION_MAP,
  EX_MASTERY_MAX,
  EX_SKILL_MAP,
  GUNDAM_BRIDGE_SEATS,
  GUNDAM_BUILDER_PARTS,
  GUNDAM_CARTRIDGES,
  GUNDAM_DISPATCH_MISSIONS,
  GUNDAM_EX_SKILLS,
  GUNDAM_RECRUITABLE_PILOTS,
  MAX_BUILDER_PARTS,
  MAX_EQUIPPED_CARTRIDGES,
  MAX_EQUIPPED_EX_SKILLS,
  RARITY_TIER_LABELS,
  RARITY_TRAIT_SLOTS,
  UC_DEV_TREE,
  WARSHIP_LINK_BASE_COOLDOWN_SEC,
  assignBridgeCrew,
  compileActiveLoadoutModifiers,
  computeBridgeCrewBonuses,
  craftCartridge,
  developUnit,
  enhancePartWithAlloy,
  evolvePartRarity,
  formatAffix,
  getActiveLoadout,
  getDispatchProgress,
  getEvolveRequirement,
  inheritPartTrait,
  isDevUnitDiscovered,
  isPilotOnDispatch,
  isUnitOnDispatch,
  recruitPilot,
  startDispatch,
  claimDispatch,
  trainPartMastery,
  xpForPartLevel,
} from '../gundam/gundamMeta';
import { computePartStats, type GundamPartInstance, type GundamSaveDataV1 } from '../gundam/gundamSave';
import type { GundamFactionPalette, GundamSocketSlot } from '../gundam/gundamTypes';
import { isMsChassisClass } from '../render3d/gundam/gundamCompositeMath';

export type HangarDockTab =
  | 'assemble'
  | 'paint'
  | 'workshop'
  | 'ex_skills'
  | 'crew'
  | 'dev_tree'
  | 'dispatch';

const DOCK_TABS: ReadonlyArray<{ id: HangarDockTab; label: string }> = [
  { id: 'assemble', label: 'Assemble' },
  { id: 'paint', label: 'Paint' },
  { id: 'workshop', label: 'Workshop' },
  { id: 'ex_skills', label: 'EX & Chips' },
  { id: 'crew', label: 'Crew' },
  { id: 'dev_tree', label: 'Dev Tree' },
  { id: 'dispatch', label: 'Dispatch' },
];

const SOCKET_LABELS: ReadonlyArray<{ slot: GundamSocketSlot; label: string }> = [
  { slot: 'head', label: 'Head' },
  { slot: 'torso', label: 'Torso' },
  { slot: 'left_arm', label: 'L-Arm' },
  { slot: 'right_arm', label: 'R-Arm' },
  { slot: 'legs', label: 'Legs' },
  { slot: 'backpack', label: 'Backpack' },
  { slot: 'left_weapon', label: 'L-Weapon' },
  { slot: 'right_weapon', label: 'R-Weapon' },
  { slot: 'shield', label: 'Shield' },
];

const PAINT_PRESETS: ReadonlyArray<{ name: string; paint: GundamFactionPalette }> = [
  {
    name: 'RX-78 Classic',
    paint: { primary: '#e5ecf5', secondary: '#1e4ea8', accent: '#d93829', visor: '#ffe04d' },
  },
  {
    name: 'Red Comet',
    paint: { primary: '#c73a32', secondary: '#6e1e26', accent: '#f2c84b', visor: '#ff4fc8' },
  },
  {
    name: 'Gouf Azure',
    paint: { primary: '#2d62a6', secondary: '#1c3a66', accent: '#f28b30', visor: '#ff4f9a' },
  },
  {
    name: 'Titans Night',
    paint: { primary: '#1e293b', secondary: '#0f172a', accent: '#eab308', visor: '#ef4444' },
  },
  {
    name: 'G-3 Low-Vis',
    paint: { primary: '#cbd5e1', secondary: '#475569', accent: '#334155', visor: '#38bdf8' },
  },
  {
    name: 'Hyaku Gold',
    paint: { primary: '#d4a017', secondary: '#1e293b', accent: '#b91c1c', visor: '#38bdf8' },
  },
];

function cloneSave(save: GundamSaveDataV1): GundamSaveDataV1 {
  return JSON.parse(JSON.stringify(save)) as GundamSaveDataV1;
}

function formatRemainingTime(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface GundamHangarDockProps {
  save: GundamSaveDataV1;
  dockOpen: boolean;
  activeTab: HangarDockTab;
  nowMs: number;
  onToggleOpen: () => void;
  onSelectTab: (tab: HangarDockTab) => void;
  onCommitSave: (next: GundamSaveDataV1, toastMsg: string, isError?: boolean) => void;
  onLivePaintPreview: (paint: GundamFactionPalette) => void;
  onPersistPaint: (paint: GundamFactionPalette) => void;
}

export function GundamHangarDock({
  save,
  dockOpen,
  activeTab,
  nowMs,
  onToggleOpen,
  onSelectTab,
  onCommitSave,
  onLivePaintPreview,
  onPersistPaint,
}: GundamHangarDockProps) {
  const loadout = getActiveLoadout(save);
  const compiled = useMemo(() => compileActiveLoadoutModifiers(save), [save]);
  const crewBonus = useMemo(() => computeBridgeCrewBonuses(save), [save]);
  const baseUnitDef = GUNDAM_UNITS[loadout.baseUnitId];
  const baseIsMs = baseUnitDef ? isMsChassisClass(baseUnitDef.unitClass) : true;

  // Workshop selection state
  const [selectedPartId, setSelectedPartId] = useState<string>(
    save.partsInventory[0]?.instanceId ?? '',
  );
  const [donorPartId, setDonorPartId] = useState<string>('');
  const [donorAffixIdx, setDonorAffixIdx] = useState<number>(0);

  // Dispatch selection state
  const [dispatchUnitId, setDispatchUnitId] = useState<string>(
    save.unlockedUnits[0] ?? 'eff_rx78_2',
  );
  const [dispatchPilotId, setDispatchPilotId] = useState<string>(
    Object.keys(save.pilots)[0] ?? 'amuro_ray',
  );

  const selectedPart: GundamPartInstance | undefined = useMemo(() => {
    return (
      save.partsInventory.find((p) => p.instanceId === selectedPartId) ??
      save.partsInventory[0]
    );
  }, [save.partsInventory, selectedPartId]);

  const donorCandidates = useMemo(() => {
    if (!selectedPart) return [];
    return save.partsInventory.filter(
      (p) => p.instanceId !== selectedPart.instanceId && p.affixes.length > 0,
    );
  }, [save.partsInventory, selectedPart]);

  const activeDonor = useMemo(() => {
    return (
      donorCandidates.find((p) => p.instanceId === donorPartId) ??
      donorCandidates[0]
    );
  }, [donorCandidates, donorPartId]);

  const updateLoadout = (
    mutator: (draft: GundamSaveDataV1) => void,
    msg: string,
  ) => {
    const next = cloneSave(save);
    mutator(next);
    next.updatedAtMs = Date.now();
    onCommitSave(next, msg);
  };

  const handleBuyOrToggleBuilderPart = (bpId: string) => {
    const bp = BUILDER_PART_MAP[bpId];
    if (!bp) return;
    const next = cloneSave(save);
    const active = getActiveLoadout(next);
    const idx = active.builderParts.indexOf(bpId);
    if (idx >= 0) {
      active.builderParts.splice(idx, 1);
      onCommitSave(next, `Removed ${bp.name}`);
      return;
    }
    if (active.builderParts.length >= MAX_BUILDER_PARTS) {
      onCommitSave(save, `Maximum ${MAX_BUILDER_PARTS} Builder Parts equipped`, true);
      return;
    }
    if (bp.creditCost > 0) {
      if (next.credits < bp.creditCost) {
        onCommitSave(save, `Need ${bp.creditCost} GP for ${bp.name}`, true);
        return;
      }
      next.credits -= bp.creditCost;
    }
    active.builderParts.push(bpId);
    next.updatedAtMs = Date.now();
    onCommitSave(next, `Mounted ${bp.name}`);
  };

  const handleNewLoadout = () => {
    const next = cloneSave(save);
    const id = `loadout_${Date.now()}`;
    const base = GUNDAM_UNITS[loadout.baseUnitId] ?? GUNDAM_UNITS.eff_rx78_2!;
    next.loadouts.push({
      loadoutId: id,
      name: `Custom Unit ${next.loadouts.length + 1}`,
      baseUnitId: base.id,
      parts: {
        head: null,
        torso: null,
        left_arm: null,
        right_arm: null,
        legs: null,
        backpack: null,
        left_weapon: null,
        right_weapon: null,
        shield: null,
      },
      builderParts: [],
      equippedExSkillIds: [],
      equippedCartridges: [],
      paint: { ...base.palette },
      updatedAtMs: Date.now(),
    });
    next.activeLoadoutId = id;
    onCommitSave(next, 'Created new loadout preset');
  };

  return (
    <div className="pointer-events-auto absolute bottom-0 left-0 right-0 z-30 flex flex-col items-center">
      {/* Dock collapse toggle tab */}
      <button
        type="button"
        onClick={(ev) => {
          ev.currentTarget.blur();
          onToggleOpen();
        }}
        className="inline-flex h-7 items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-700 bg-slate-950/95 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:border-sky-400 hover:text-white cursor-pointer"
      >
        {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
        <span>{dockOpen ? 'Hide Hangar Dock (H)' : 'Open Hangar Dock (H)'}</span>
      </button>

      {dockOpen && (
        <div className="w-full max-w-[1280px] border-t border-x border-slate-700/90 bg-slate-950/95 shadow-2xl">
          {/* Segmented Tab Bar */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-slate-800 px-3 py-1.5">
            <div className="flex items-center gap-1">
              {DOCK_TABS.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTab(t.id)}
                    className={`h-8 shrink-0 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                        : 'border border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="hidden items-center gap-2 text-[11px] text-slate-400 tabular-nums md:flex">
              <span>HP +{compiled.hpBonusFlat}</span>
              <span aria-hidden="true">·</span>
              <span>ARM +{compiled.armorBonusFlat}</span>
              <span aria-hidden="true">·</span>
              <span>DMG {Math.round(compiled.beamDmgMult * 100)}%</span>
              <span aria-hidden="true">·</span>
              <span>SPD {Math.round(compiled.boostSpeedMult * 100)}%</span>
            </div>
          </div>

          {/* Tab Body — Fixed compact height keeping center 3D model wide open */}
          <div className="h-[198px] overflow-y-auto px-4 py-3 text-xs text-slate-200 sm:h-[208px]">
            {/* ── 1. ASSEMBLE TAB ─────────────────────────────────────────── */}
            {activeTab === 'assemble' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>Loadout</span>
                    <select
                      value={save.activeLoadoutId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        updateLoadout((d) => {
                          d.activeLoadoutId = nextId;
                        }, 'Switched active loadout');
                      }}
                      className="h-8 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                    >
                      {save.loadouts.map((l) => (
                        <option key={l.loadoutId} value={l.loadoutId}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <input
                    type="text"
                    value={loadout.name}
                    maxLength={28}
                    onChange={(e) => {
                      const val = e.target.value;
                      const next = cloneSave(save);
                      getActiveLoadout(next).name = val;
                      onCommitSave(next, '');
                    }}
                    aria-label="Loadout name"
                    className="h-8 w-40 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={handleNewLoadout}
                    className="inline-flex h-8 items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200 hover:border-sky-400 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Preset</span>
                  </button>

                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400 ml-auto">
                    <span>Base Chassis</span>
                    <select
                      value={loadout.baseUnitId}
                      onChange={(e) => {
                        const nextUnit = e.target.value;
                        updateLoadout((d) => {
                          getActiveLoadout(d).baseUnitId = nextUnit;
                        }, `Base chassis set to ${GUNDAM_UNITS[nextUnit]?.name ?? nextUnit}`);
                      }}
                      className="h-8 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                    >
                      {save.unlockedUnits.map((uid) => {
                        const u = GUNDAM_UNITS[uid];
                        if (!u) return null;
                        return (
                          <option key={uid} value={uid}>
                            {u.modelCode} {u.name}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </div>

                {!baseIsMs && (
                  <p className="text-[11px] text-amber-300">
                    Non-Mobile Suit hull selected — body socket swaps and MS Builder Parts apply only to bipedal Mobile Suits.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {SOCKET_LABELS.map(({ slot, label }) => {
                    const options = save.partsInventory.filter((p) => p.slot === slot);
                    const currentVal = loadout.parts[slot] ?? '';
                    return (
                      <label
                        key={slot}
                        className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400"
                      >
                        <span>{label}</span>
                        <select
                          value={currentVal}
                          onChange={(e) => {
                            const val = e.target.value || null;
                            updateLoadout((d) => {
                              getActiveLoadout(d).parts[slot] = val;
                            }, val ? `Equipped ${label}` : `Cleared ${label}`);
                          }}
                          className="h-8 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] font-medium normal-case tracking-normal text-slate-100 focus:border-sky-400 focus:outline-none"
                        >
                          <option value="">Stock ({baseUnitDef?.modelCode ?? 'Base'})</option>
                          {options.map((p) => {
                            const src = GUNDAM_UNITS[p.sourceUnitId]?.modelCode ?? p.sourceUnitId;
                            return (
                              <option key={p.instanceId} value={p.instanceId}>
                                {src} · Lv.{p.level} · {RARITY_TIER_LABELS[p.rarity].split(' ')[0]}
                              </option>
                            );
                          })}
                        </select>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── 2. PAINT & BUILDER PARTS TAB ────────────────────────────── */}
            {activeTab === 'paint' && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="flex flex-col gap-2.5 lg:col-span-5">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(
                      [
                        ['primary', 'Primary'],
                        ['secondary', 'Secondary'],
                        ['accent', 'Accent'],
                        ['visor', 'Visor'],
                      ] as const
                    ).map(([channel, label]) => (
                      <label
                        key={channel}
                        className="flex flex-col gap-1 text-[10px] uppercase tracking-wider text-slate-400"
                      >
                        <span>{label}</span>
                        <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-1.5 py-1">
                          <input
                            type="color"
                            value={loadout.paint[channel]}
                            onInput={(e) => {
                              const hex = (e.currentTarget as HTMLInputElement).value;
                              onLivePaintPreview({ ...loadout.paint, [channel]: hex });
                            }}
                            onChange={(e) => {
                              const hex = e.target.value;
                              onPersistPaint({ ...loadout.paint, [channel]: hex });
                            }}
                            className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
                          />
                          <span className="text-[10px] text-slate-300 tabular-nums">
                            {loadout.paint[channel].toUpperCase()}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[10px] uppercase tracking-wider text-slate-400">
                      Presets
                    </span>
                    {PAINT_PRESETS.map((pr) => (
                      <button
                        key={pr.name}
                        type="button"
                        onClick={() => {
                          onLivePaintPreview(pr.paint);
                          onPersistPaint(pr.paint);
                        }}
                        className="inline-flex h-7 items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2 text-[10px] font-semibold text-slate-200 hover:border-sky-400 cursor-pointer"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-sm border border-slate-500"
                          style={{ backgroundColor: pr.paint.primary }}
                        />
                        <span>{pr.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2 lg:col-span-7 border-t border-slate-800 pt-2 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-200">
                      Builder Parts
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {loadout.builderParts.length} / {MAX_BUILDER_PARTS} Equipped
                      {!baseIsMs ? ' · MS Only' : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {GUNDAM_BUILDER_PARTS.map((bp) => {
                      const mounted = loadout.builderParts.includes(bp.id);
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() => handleBuyOrToggleBuilderPart(bp.id)}
                          className={`flex flex-col items-start rounded border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                            mounted
                              ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                              : 'border-slate-700/80 bg-slate-900 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span className="truncate w-full text-[11px] font-semibold">{bp.name}</span>
                          <span className="text-[10px] text-slate-400 tabular-nums">
                            {bp.mount.replace('_', ' ')} ·{' '}
                            {mounted ? 'Mounted' : bp.creditCost > 0 ? `${bp.creditCost} GP` : 'Free'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── 3. WORKSHOP TAB (Enhance / Evolve / Inherit / Mastery) ──── */}
            {activeTab === 'workshop' && (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                <div className="max-h-[172px] overflow-y-auto divide-y divide-slate-800/90 border border-slate-800 bg-slate-900/70 lg:col-span-5">
                  {save.partsInventory.map((part) => {
                    const active = selectedPart?.instanceId === part.instanceId;
                    const src = GUNDAM_UNITS[part.sourceUnitId]?.modelCode ?? part.sourceUnitId;
                    return (
                      <button
                        key={part.instanceId}
                        type="button"
                        onClick={() => {
                          setSelectedPartId(part.instanceId);
                          setDonorAffixIdx(0);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[11px] cursor-pointer ${
                          active ? 'bg-sky-500/20 text-white' : 'hover:bg-slate-800/70 text-slate-300'
                        }`}
                      >
                        <span className="truncate font-semibold">
                          {src} {part.slot.replace('_', ' ')}
                        </span>
                        <span className="ml-2 shrink-0 text-[10px] text-slate-400 tabular-nums">
                          {RARITY_TIER_LABELS[part.rarity].split(' ')[0]} · Lv.{part.level}
                          {part.exSkillId ? (part.mastered ? ' · EX★' : ` · ${part.masteryXp}%`) : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedPart && (() => {
                  const st = computePartStats(selectedPart);
                  const evReq = getEvolveRequirement(selectedPart.rarity);
                  const exDef = selectedPart.exSkillId ? EX_SKILL_MAP[selectedPart.exSkillId] : null;
                  const traitCap = RARITY_TRAIT_SLOTS[selectedPart.rarity];
                  return (
                    <div className="flex flex-col justify-between gap-2 lg:col-span-7">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-1.5">
                        <div>
                          <span className="text-sm font-bold text-white">
                            {GUNDAM_UNITS[selectedPart.sourceUnitId]?.name ?? selectedPart.sourceUnitId}{' '}
                            {selectedPart.slot.replace('_', ' ')}
                          </span>
                          <span className="ml-2 text-[11px] text-slate-400 tabular-nums">
                            {RARITY_TIER_LABELS[selectedPart.rarity]} · Lv.{selectedPart.level} ({selectedPart.xp}/{xpForPartLevel(selectedPart.level)} XP)
                          </span>
                        </div>
                        <span className="text-[11px] text-sky-300 tabular-nums">
                          HP +{st.hpBonus} · ARM +{st.armorBonus} · EN +{st.enBonus}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                        <span className="text-slate-400 tabular-nums">
                          Traits ({selectedPart.affixes.length}/{traitCap}):
                        </span>
                        {selectedPart.affixes.length === 0 ? (
                          <span className="text-slate-500">None</span>
                        ) : (
                          selectedPart.affixes.map((af, idx) => (
                            <span key={`${af.id}_${idx}`} className="tabular-nums">
                              {formatAffix(af)}
                              {idx < selectedPart.affixes.length - 1 ? ' ·' : ''}
                            </span>
                          ))
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = cloneSave(save);
                            const res = enhancePartWithAlloy(next, selectedPart.instanceId, 60);
                            if (!res.ok) {
                              onCommitSave(save, res.reason ?? 'Cannot enhance', true);
                              return;
                            }
                            onCommitSave(next, `Enhanced +${res.xpGained} XP (+${res.levelsGained} Lv)`);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded border border-sky-500/60 bg-sky-950/60 px-3 text-[11px] font-semibold text-sky-100 hover:border-sky-300 cursor-pointer tabular-nums"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>Enhance (60 Alloy)</span>
                        </button>

                        <button
                          type="button"
                          disabled={!evReq.nextRarity}
                          onClick={() => {
                            const next = cloneSave(save);
                            const res = evolvePartRarity(next, selectedPart.instanceId);
                            if (!res.ok) {
                              onCommitSave(save, res.reason ?? 'Cannot evolve', true);
                              return;
                            }
                            onCommitSave(next, `Evolved to ${RARITY_TIER_LABELS[res.newRarity!]}`);
                          }}
                          className="h-8 rounded border border-amber-500/60 bg-amber-950/50 px-3 text-[11px] font-semibold text-amber-100 hover:border-amber-300 disabled:opacity-40 cursor-pointer tabular-nums"
                        >
                          {evReq.nextRarity
                            ? `Evolve (${evReq.creditCost} GP · ${evReq.alloyCost} Alloy · Lv.${evReq.minLevel})`
                            : 'Max Prototype Tier'}
                        </button>

                        {exDef && (
                          <button
                            type="button"
                            disabled={selectedPart.mastered}
                            onClick={() => {
                              const next = cloneSave(save);
                              const res = trainPartMastery(next, selectedPart.instanceId, 35, 75);
                              if (!res.ok) {
                                onCommitSave(save, res.reason ?? 'Cannot train mastery', true);
                                return;
                              }
                              onCommitSave(
                                next,
                                res.masteredNow
                                  ? `Mastered ${exDef.name}! Universally equippable`
                                  : `Trained ${exDef.name} (+35 Mastery)`,
                              );
                            }}
                            className="h-8 rounded border border-emerald-500/60 bg-emerald-950/50 px-3 text-[11px] font-semibold text-emerald-100 hover:border-emerald-300 disabled:opacity-40 cursor-pointer tabular-nums"
                          >
                            {selectedPart.mastered
                              ? `${exDef.name} Mastered`
                              : `Train ${exDef.name} (${selectedPart.masteryXp}/${EX_MASTERY_MAX} · 75 GP)`}
                          </button>
                        )}
                      </div>

                      {/* Trait Inheritance row */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400">
                          Inherit Trait
                        </span>
                        <select
                          value={activeDonor?.instanceId ?? ''}
                          onChange={(e) => {
                            setDonorPartId(e.target.value);
                            setDonorAffixIdx(0);
                          }}
                          className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-100"
                        >
                          {donorCandidates.length === 0 ? (
                            <option value="">No spare donor parts</option>
                          ) : (
                            donorCandidates.map((dp) => {
                              const src = GUNDAM_UNITS[dp.sourceUnitId]?.modelCode ?? dp.sourceUnitId;
                              return (
                                <option key={dp.instanceId} value={dp.instanceId}>
                                  {src} {dp.slot.replace('_', ' ')} (Lv.{dp.level})
                                </option>
                              );
                            })
                          )}
                        </select>
                        {activeDonor && (
                          <select
                            value={donorAffixIdx}
                            onChange={(e) => setDonorAffixIdx(Number(e.target.value))}
                            className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-100"
                          >
                            {activeDonor.affixes.map((af, idx) => (
                              <option key={`${af.id}_${idx}`} value={idx}>
                                {AFFIX_LABELS[af.id]} ({formatAffix(af)})
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          disabled={!activeDonor}
                          onClick={() => {
                            if (!activeDonor) return;
                            const next = cloneSave(save);
                            const res = inheritPartTrait(
                              next,
                              selectedPart.instanceId,
                              activeDonor.instanceId,
                              donorAffixIdx,
                            );
                            if (!res.ok) {
                              onCommitSave(save, res.reason ?? 'Cannot inherit trait', true);
                              return;
                            }
                            onCommitSave(next, 'Inherited trait & consumed donor part (-100 GP)');
                          }}
                          className="h-7 rounded border border-slate-600 bg-slate-800 px-2.5 text-[11px] font-semibold text-slate-100 hover:border-sky-400 disabled:opacity-40 cursor-pointer tabular-nums"
                        >
                          Transfer (100 GP)
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* ── 4. EX SKILLS & ABILITY CARTRIDGES TAB ──────────────────── */}
            {activeTab === 'ex_skills' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-300">
                    Equip up to 2 mastered EX/OP skills for live combat (<span className="font-semibold text-sky-300">[Z]</span> / <span className="font-semibold text-sky-300">[X]</span>) plus your Bridge-scaled <span className="font-semibold text-cyan-300">[C] Warship Link</span>.
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    EX {loadout.equippedExSkillIds.length}/{MAX_EQUIPPED_EX_SKILLS} · Link{' '}
                    {Math.round(240 * (1 + 0.14 * crewBonus.filledSeats) * compiled.warshipLinkPowerMult)} DMG ·{' '}
                    {Math.max(
                      10,
                      Math.round(
                        WARSHIP_LINK_BASE_COOLDOWN_SEC *
                          Math.max(0.75, 1 - Math.min(6, crewBonus.filledSeats) * 0.03) *
                          compiled.warshipLinkCooldownMult,
                      ),
                    )}
                    s CD
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {GUNDAM_EX_SKILLS.map((sk) => {
                    const mastered = save.masteredExSkills.includes(sk.id);
                    const slotIdx = loadout.equippedExSkillIds.indexOf(sk.id);
                    const equipped = slotIdx >= 0;
                    const effCd = Math.max(2, Math.round(sk.cooldownSec * compiled.exCooldownMult * 10) / 10);
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={!mastered && !equipped}
                        onClick={() => {
                          const next = cloneSave(save);
                          const active = getActiveLoadout(next);
                          const idx = active.equippedExSkillIds.indexOf(sk.id);
                          if (idx >= 0) {
                            active.equippedExSkillIds.splice(idx, 1);
                            onCommitSave(next, `Unequipped ${sk.name}`);
                            return;
                          }
                          if (active.equippedExSkillIds.length >= MAX_EQUIPPED_EX_SKILLS) {
                            onCommitSave(save, `Maximum ${MAX_EQUIPPED_EX_SKILLS} EX/OP skills equipped`, true);
                            return;
                          }
                          active.equippedExSkillIds.push(sk.id);
                          onCommitSave(next, `Equipped ${sk.name}`);
                        }}
                        className={`flex flex-col items-start rounded border px-3 py-2 text-left transition-colors ${
                          equipped
                            ? 'border-sky-400 bg-sky-500/15 text-white cursor-pointer'
                            : mastered
                              ? 'border-emerald-500/50 bg-slate-900 text-slate-200 hover:border-emerald-400 cursor-pointer'
                              : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between text-[11px] font-semibold">
                          <span>{sk.name}</span>
                          <span className="text-[10px] uppercase tracking-wider tabular-nums">
                            {equipped ? `[${slotIdx === 0 ? 'Z' : 'X'}] Active` : mastered ? 'Mastered' : `${sk.kind} · Locked`}
                          </span>
                        </div>
                        <span className="mt-0.5 text-[10px] text-slate-300">{sk.activeDesc}</span>
                        <span className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                          CD {effCd}s · {sk.enCost} EN · Passive: {sk.shortDesc}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Ability Cartridges */}
                <div className="border-t border-slate-800 pt-2.5">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase tracking-wider text-slate-200">
                      Ability Cartridges
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {loadout.equippedCartridges.length} / {MAX_EQUIPPED_CARTRIDGES} Equipped
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {GUNDAM_CARTRIDGES.map((chip) => {
                      const owned = save.ownedCartridges.includes(chip.id);
                      const equipped = loadout.equippedCartridges.includes(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => {
                            if (!owned) {
                              const next = cloneSave(save);
                              const res = craftCartridge(next, chip.id);
                              if (!res.ok) {
                                onCommitSave(save, res.reason ?? 'Cannot craft cartridge', true);
                                return;
                              }
                              const active = getActiveLoadout(next);
                              if (active.equippedCartridges.length < MAX_EQUIPPED_CARTRIDGES) {
                                active.equippedCartridges.push(chip.id);
                              }
                              onCommitSave(next, `Crafted ${chip.name}`);
                              return;
                            }
                            const next = cloneSave(save);
                            const active = getActiveLoadout(next);
                            const idx = active.equippedCartridges.indexOf(chip.id);
                            if (idx >= 0) {
                              active.equippedCartridges.splice(idx, 1);
                              onCommitSave(next, `Removed ${chip.name}`);
                              return;
                            }
                            if (active.equippedCartridges.length >= MAX_EQUIPPED_CARTRIDGES) {
                              onCommitSave(save, `Maximum ${MAX_EQUIPPED_CARTRIDGES} cartridges equipped`, true);
                              return;
                            }
                            active.equippedCartridges.push(chip.id);
                            onCommitSave(next, `Slotted ${chip.name}`);
                          }}
                          className={`flex flex-col items-start rounded border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            equipped
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : owned
                                ? 'border-slate-600 bg-slate-900 text-slate-200 hover:border-amber-300'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-sky-400'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between text-[11px] font-semibold">
                            <span>{chip.name}</span>
                            <span className="text-[10px] uppercase tracking-wider tabular-nums">
                              {equipped ? 'Active' : owned ? 'Owned' : 'Craft'}
                            </span>
                          </div>
                          <span className="mt-0.5 text-[10px] text-slate-400">{chip.shortDesc}</span>
                          {!owned && (
                            <span className="mt-0.5 text-[10px] text-sky-300 tabular-nums">
                              {chip.creditCost} GP · {chip.alloyCost} Alloy
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── 5. CREW TAB (6-Slot Bridge + Active Pilot + Recruit) ────── */}
            {activeTab === 'crew' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-200">
                    <span>Active Sortie Pilot</span>
                    <select
                      value={save.activePilotId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        updateLoadout((d) => {
                          d.activePilotId = pid;
                        }, `Assigned ${save.pilots[pid]?.name ?? pid} to sortie cockpit`);
                      }}
                      className="h-8 rounded border border-slate-700 bg-slate-900 px-2 text-xs text-white"
                    >
                      {Object.values(save.pilots).map((p) => (
                        <option key={p.pilotId} value={p.pilotId}>
                          {p.name} · Lv.{p.level}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="text-[11px] text-sky-300 tabular-nums">
                    HP {Math.round(crewBonus.fleetHpMult * 100)}% · ARM +{crewBonus.fleetArmorFlat} · Radar{' '}
                    {Math.round(crewBonus.radarMult * 100)}% · SPD {Math.round(crewBonus.fleetSpeedMult * 100)}% · EN{' '}
                    {Math.round(crewBonus.enRegenMult * 100)}% · XP {Math.round(crewBonus.xpMult * 100)}%
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {GUNDAM_BRIDGE_SEATS.map((s) => (
                    <label
                      key={s.seat}
                      className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400"
                    >
                      <span>{s.label}</span>
                      <select
                        value={save.bridgeCrew[s.seat] ?? ''}
                        onChange={(e) => {
                          const pid = e.target.value || null;
                          const next = cloneSave(save);
                          const res = assignBridgeCrew(next, s.seat, pid);
                          if (!res.ok) {
                            onCommitSave(save, res.reason ?? 'Cannot assign crew', true);
                            return;
                          }
                          onCommitSave(next, `${s.label} updated`);
                        }}
                        className="h-8 rounded border border-slate-700 bg-slate-900 px-1.5 text-[11px] normal-case tracking-normal text-slate-100"
                      >
                        <option value="">Empty</option>
                        {Object.values(save.pilots).map((p) => (
                          <option key={p.pilotId} value={p.pilotId}>
                            {p.name} (Lv.{p.level})
                          </option>
                        ))}
                      </select>
                      <span className="text-[9px] font-normal normal-case tracking-normal text-slate-500">
                        {s.bonusLabel}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Recruit</span>
                  {GUNDAM_RECRUITABLE_PILOTS.map((rp) => {
                    const owned = Boolean(save.pilots[rp.pilotId]);
                    return (
                      <button
                        key={rp.pilotId}
                        type="button"
                        disabled={owned}
                        onClick={() => {
                          const next = cloneSave(save);
                          const res = recruitPilot(next, rp.pilotId);
                          if (!res.ok) {
                            onCommitSave(save, res.reason ?? 'Cannot recruit pilot', true);
                            return;
                          }
                          onCommitSave(next, `Recruited ${rp.name}`);
                        }}
                        className="h-7 rounded border border-slate-700 bg-slate-900 px-2.5 text-[11px] text-slate-200 hover:border-sky-400 disabled:opacity-40 cursor-pointer tabular-nums"
                      >
                        {owned ? `${rp.name} · Hired` : `${rp.name} · ${rp.creditCost} GP`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── 6. DEV TREE TAB (Zero-Spoiler UC 1979) ──────────────────── */}
            {activeTab === 'dev_tree' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {UC_DEV_TREE.map((node) => {
                  const fromDef = GUNDAM_UNITS[node.fromUnitId];
                  const toDef = GUNDAM_UNITS[node.toUnitId];
                  const unlocked = save.unlockedUnits.includes(node.toUnitId);
                  const discovered = isDevUnitDiscovered(save, node.toUnitId);
                  const hasFrom = save.unlockedUnits.includes(node.fromUnitId);
                  const toLabel = discovered ? `${toDef?.modelCode ?? ''} ${toDef?.name ?? node.toUnitId}` : '???';
                  return (
                    <div
                      key={`${node.fromUnitId}_${node.toUnitId}`}
                      className="flex flex-col justify-between gap-1.5 rounded border border-slate-800 bg-slate-900/75 px-3 py-2"
                    >
                      <div>
                        <div className="text-[10px] text-slate-400">{node.branchLabel}</div>
                        <div className="text-[11px] font-bold text-white">
                          {fromDef?.modelCode ?? node.fromUnitId} → {toLabel}
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          {node.creditCost} GP · {node.alloyCost} Alloy
                          {node.requiredVictories > 0 ? ` · ${node.requiredVictories} Wins` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={unlocked || !hasFrom}
                        onClick={() => {
                          const next = cloneSave(save);
                          const res = developUnit(next, node);
                          if (!res.ok) {
                            onCommitSave(save, res.reason ?? 'Cannot develop unit', true);
                            return;
                          }
                          onCommitSave(next, `Developed ${toDef?.name ?? node.toUnitId}!`);
                        }}
                        className="h-7 w-full rounded border border-sky-500/60 bg-sky-950/50 text-[11px] font-semibold text-sky-100 hover:border-sky-300 disabled:border-slate-700 disabled:bg-slate-900 disabled:text-slate-500 cursor-pointer"
                      >
                        {unlocked ? 'Unlocked' : hasFrom ? 'Develop' : 'Locked Source'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── 7. DISPATCH TAB (Offline Patrol Timers) ─────────────────── */}
            {activeTab === 'dispatch' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>Unit</span>
                    <select
                      value={dispatchUnitId}
                      onChange={(e) => setDispatchUnitId(e.target.value)}
                      className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-white"
                    >
                      {save.unlockedUnits.map((uid) => {
                        const busy = isUnitOnDispatch(save, uid);
                        return (
                          <option key={uid} value={uid}>
                            {GUNDAM_UNITS[uid]?.modelCode ?? uid} {busy ? '(On Patrol)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>Pilot</span>
                    <select
                      value={dispatchPilotId}
                      onChange={(e) => setDispatchPilotId(e.target.value)}
                      className="h-7 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-white"
                    >
                      {Object.values(save.pilots).map((p) => {
                        const busy = isPilotOnDispatch(save, p.pilotId);
                        return (
                          <option key={p.pilotId} value={p.pilotId}>
                            {p.name} {busy ? '(On Patrol)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {GUNDAM_DISPATCH_MISSIONS.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-col justify-between gap-1.5 rounded border border-slate-800 bg-slate-900/70 px-3 py-2"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-white">{m.title}</div>
                        <div className="text-[10px] text-slate-400">{m.subtitle}</div>
                        <div className="mt-0.5 text-[10px] text-sky-300 tabular-nums">
                          {Math.round(m.durationMs / 60_000)}m · {m.creditReward} GP · {m.alloyReward} Alloy · {m.lootRank}-Rank Part
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = cloneSave(save);
                          const res = startDispatch(next, m.id, dispatchUnitId, dispatchPilotId);
                          if (!res.ok) {
                            onCommitSave(save, res.reason ?? 'Cannot launch patrol', true);
                            return;
                          }
                          onCommitSave(next, `Launched ${m.title}`);
                        }}
                        className="h-7 w-full rounded border border-sky-500/60 bg-sky-950/50 text-[11px] font-semibold text-sky-100 hover:border-sky-300 cursor-pointer"
                      >
                        Launch Patrol
                      </button>
                    </div>
                  ))}
                </div>

                {save.dispatches.some((d) => !d.claimed) && (
                  <div className="flex flex-col gap-1.5 border-t border-slate-800/80 pt-2">
                    {save.dispatches
                      .filter((d) => !d.claimed)
                      .map((dsp) => {
                        const mission = DISPATCH_MISSION_MAP[dsp.missionId];
                        const prog = getDispatchProgress(dsp, nowMs);
                        return (
                          <div
                            key={dsp.dispatchId}
                            className="flex items-center justify-between gap-3 rounded border border-slate-800 bg-slate-900 px-3 py-1.5 text-[11px]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold text-slate-100">
                                {mission?.title ?? dsp.missionId} ·{' '}
                                <span className="font-normal text-slate-400">
                                  {GUNDAM_UNITS[dsp.unitId]?.modelCode ?? dsp.unitId} /{' '}
                                  {save.pilots[dsp.pilotId]?.name ?? dsp.pilotId}
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className={prog.ready ? 'h-full bg-emerald-400' : 'h-full bg-sky-400'}
                                  style={{ width: `${Math.round(prog.progress01 * 100)}%` }}
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!prog.ready}
                              onClick={() => {
                                const next = cloneSave(save);
                                const res = claimDispatch(next, dsp.dispatchId);
                                if (!res.ok) {
                                  onCommitSave(save, res.reason ?? 'Patrol not ready', true);
                                  return;
                                }
                                onCommitSave(
                                  next,
                                  `Claimed +${res.credits} GP, +${res.alloy} Alloy${res.lootPart ? ' + 1 Part' : ''}`,
                                );
                              }}
                              className="h-7 shrink-0 rounded border border-emerald-500/60 bg-emerald-950/60 px-3 text-[11px] font-semibold text-emerald-100 hover:border-emerald-300 disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-400 cursor-pointer tabular-nums"
                            >
                              {prog.ready ? 'Claim' : formatRemainingTime(prog.remainingMs)}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
