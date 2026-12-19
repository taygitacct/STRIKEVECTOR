import {
  Award,
  CheckCircle2,
  Cloud,
  CloudDownload,
  Download,
  Lock,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { loadBossCompendium } from '../game/bossCatalog';
import {
  loadCloudSaveMeta,
  syncCloudSave,
  type CloudSaveMeta,
} from '../lib/cloudSave';
import {
  computeCrossModeProfile,
  type TrophyRarity,
} from '../lib/crossModeProfile';
import { downloadSummaryCardPng } from '../lib/summaryCard';
import type { LocalRecords } from '../game/types';

interface TrophiesPanelProps {
  localRecords: LocalRecords;
  isSignedIn?: boolean;
  authBusy?: boolean;
  onSignIn?: () => void;
  onCloudSyncComplete?: () => void;
}

const RARITY_STYLES: Record<TrophyRarity, { badge: string; border: string; label: string }> = {
  common: {
    badge: 'bg-slate-700/80 text-slate-200 border-slate-500/40',
    border: 'border-slate-700/80',
    label: 'Common',
  },
  rare: {
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    border: 'border-sky-500/35',
    label: 'Rare',
  },
  epic: {
    badge: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
    border: 'border-violet-500/40',
    label: 'Epic',
  },
  legendary: {
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    border: 'border-amber-400/50',
    label: 'Legendary',
  },
};

export function TrophiesPanel({
  localRecords,
  isSignedIn = false,
  authBusy = false,
  onSignIn,
  onCloudSyncComplete,
}: TrophiesPanelProps) {
  const [syncRevision, setSyncRevision] = useState(0);
  const [syncBusy, setSyncBusy] = useState<'merge' | 'pull' | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncTone, setSyncTone] = useState<'ok' | 'warn' | 'err'>('ok');
  const [cloudMeta, setCloudMeta] = useState<CloudSaveMeta | null>(() => loadCloudSaveMeta());

  const profile = useMemo(() => {
    const compendium = loadBossCompendium();
    return computeCrossModeProfile(localRecords, compendium);
    // syncRevision forces refresh after localStorage is updated from cloud merge
  }, [localRecords, syncRevision]);

  const handleCloudAction = async (direction: 'merge' | 'pull') => {
    setSyncBusy(direction);
    setSyncMessage(null);
    try {
      const res = await syncCloudSave(direction);
      setSyncMessage(res.message);
      if (res.meta) setCloudMeta(res.meta);
      if (res.status === 'synced') {
        setSyncTone('ok');
        setSyncRevision((n) => n + 1);
        onCloudSyncComplete?.();
      } else if (res.status === 'offline' || res.status === 'unauthenticated') {
        setSyncTone('warn');
        if (res.mergedPayload) {
          setSyncRevision((n) => n + 1);
          onCloudSyncComplete?.();
        }
      } else {
        setSyncTone('err');
      }
    } finally {
      setSyncBusy(null);
    }
  };

  const xpPct = Math.max(
    4,
    Math.min(100, Math.round((profile.xpIntoLevel / Math.max(1, profile.xpForNextLevel)) * 100)),
  );

  const activePerks = [
    { key: 'shiny', label: 'Vectormon Shiny Charm (3× Odds)', active: profile.perks.shinyCharm },
    { key: 'aura', label: 'Golden Aura', active: profile.perks.goldenAura },
    { key: 'juke', label: 'Jukebox Master Emblem', active: profile.perks.jukeboxMaster },
    { key: 'creator', label: 'Creator Legend Badge', active: profile.perks.creatorLegend },
    { key: 'speed', label: 'Hyper Speed Trail', active: profile.perks.speedrunnerTrail },
    { key: 'crown', label: 'League Champion Banner', active: profile.perks.championBanner },
  ];

  return (
    <div className="space-y-5">
      {/* Unified Player Mastery Header */}
      <div className="sv-surface-card rounded-2xl border border-amber-400/30 bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-indigo-950/70 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-amber-300/90 font-semibold">
                Cross-Mode Mastery Profile
              </div>
              <div className="text-xl font-black text-white tracking-tight">
                Lv.{profile.level} · {profile.rankTitle}
              </div>
              <div className="text-xs text-slate-400">
                {profile.xp.toLocaleString()} total XP · {profile.unlockedBossCount}/
                {profile.totalBossCount} bosses · {profile.unlockedTrophies}/{profile.totalTrophies}{' '}
                trophies
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="sv-surface-inset px-3 py-1.5 rounded-lg border border-slate-700/80 text-slate-200 font-semibold">
              Vectormon: {profile.vectormon.badges}/10 Badges · {profile.vectormon.caughtDex} Dex
            </span>
            <span className="sv-surface-inset px-3 py-1.5 rounded-lg border border-slate-700/80 text-purple-200 font-semibold">
              Rhythm: {profile.rhythmTracksCleared} Tracks · Best{' '}
              {profile.rhythmBestScore.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() =>
                downloadSummaryCardPng(
                  profile,
                  localRecords.lifetimeKills,
                  localRecords.bestCombo,
                )
              }
              className="px-3 py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export PNG Card
            </button>
          </div>
        </div>

        {/* Optional Cloud Save Sync Row (Seamless Local Offline Fallback) */}
        <div className="sv-surface-inset rounded-xl border border-slate-700/70 bg-slate-950/65 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cloud className="w-4 h-4 text-sky-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100">
                Cloud Save Sync
                <span className="ml-2 text-[10px] font-normal text-slate-400">
                  {cloudMeta
                    ? `Last backup ${new Date(cloudMeta.lastSyncedAtIso).toLocaleDateString()} · ${cloudMeta.bossCount} bosses · ${cloudMeta.vmBadges} badges`
                    : 'Local storage active · optional cross-device backup'}
                </span>
              </div>
              {syncMessage && (
                <div
                  className={`text-[11px] truncate ${
                    syncTone === 'ok'
                      ? 'text-emerald-300'
                      : syncTone === 'warn'
                        ? 'text-amber-300'
                        : 'text-rose-300'
                  }`}
                >
                  {syncMessage}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSignedIn ? (
              <>
                <button
                  type="button"
                  disabled={syncBusy !== null}
                  onClick={() => void handleCloudAction('pull')}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-600/80 bg-slate-800/80 hover:bg-slate-700/80 disabled:opacity-50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  {syncBusy === 'pull' ? 'Restoring…' : 'Restore Backup'}
                </button>
                <button
                  type="button"
                  disabled={syncBusy !== null}
                  onClick={() => void handleCloudAction('merge')}
                  className="px-3 py-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-50 text-sky-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncBusy === 'merge' ? 'animate-spin' : ''}`} />
                  {syncBusy === 'merge' ? 'Syncing…' : 'Sync Now'}
                </button>
              </>
            ) : (
              onSignIn && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignIn}
                  className="px-3 py-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-50 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  {authBusy ? 'Signing in…' : 'Sign in to Sync'}
                </button>
              )
            )}
          </div>
        </div>

        {/* Mastery XP Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>LEVEL {profile.level} PROGRESS</span>
            <span>
              {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
            </span>
          </div>
          <div className="sv-bar-track h-2.5 rounded-full overflow-hidden bg-slate-950/90 border border-slate-800">
            <div
              className="sv-bar-fill h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-300 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Active Cross-Mode Unlock Perks */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-1">
          {activePerks.map((perk) => (
            <div
              key={perk.key}
              className={`sv-surface-inset flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                perk.active
                  ? 'border-emerald-400/45 bg-emerald-950/35 text-emerald-100'
                  : 'border-slate-800 bg-slate-950/60 text-slate-500'
              }`}
            >
              {perk.active ? (
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              )}
              <span className="truncate font-medium">{perk.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Trophy & Milestone Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {profile.trophies.map((trophy) => {
          const style = RARITY_STYLES[trophy.rarity];
          const pct = Math.min(100, Math.round((trophy.current / Math.max(1, trophy.target)) * 100));
          return (
            <div
              key={trophy.id}
              className={`sv-surface-card rounded-xl border p-4 space-y-2.5 transition-colors ${
                trophy.unlocked
                  ? `${style.border} bg-slate-900/85`
                  : 'border-slate-800/80 bg-slate-950/55 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center border border-white/10 shrink-0"
                    style={{
                      backgroundColor: trophy.unlocked
                        ? `${trophy.accentHex}24`
                        : 'rgba(15,23,42,0.8)',
                    }}
                  >
                    {trophy.unlocked ? (
                      <CheckCircle2 className="w-4.5 h-4.5" style={{ color: trophy.accentHex }} />
                    ) : (
                      <Award className="w-4.5 h-4.5 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{trophy.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {trophy.category} · Reward:{' '}
                      <span className="text-amber-300 font-semibold">{trophy.rewardLabel}</span>
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider shrink-0 ${style.badge}`}
                >
                  {style.label}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{trophy.description}</p>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>{trophy.unlocked ? 'UNLOCKED' : 'PROGRESS'}</span>
                  <span>
                    {trophy.current} / {trophy.target}
                  </span>
                </div>
                <div className="sv-bar-track h-1.5 rounded-full overflow-hidden bg-slate-950 border border-slate-800/80">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: trophy.unlocked ? trophy.accentHex : '#64748b',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
