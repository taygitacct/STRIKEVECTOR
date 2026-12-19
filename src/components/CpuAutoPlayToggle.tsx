import { Bot } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  isCpuAutoPlayEnabled,
  setCpuAutoPlayEnabled,
  subscribeCpuAutoPlay,
} from '../game/cpuAutoPlay';

export function useCpuAutoPlay(forceOn?: boolean): [boolean, (next: boolean) => void] {
  const [stored, setStored] = useState<boolean>(() => isCpuAutoPlayEnabled());

  useEffect(() => {
    return subscribeCpuAutoPlay((val) => setStored(val));
  }, []);

  const enabled = Boolean(forceOn || stored);
  return [enabled, setCpuAutoPlayEnabled];
}

interface CpuAutoPlayToggleProps {
  enabled: boolean;
  onToggle: (next: boolean) => void;
  compact?: boolean;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export function CpuAutoPlayToggle({
  enabled,
  onToggle,
  compact = false,
  label,
  className = '',
  disabled = false,
}: CpuAutoPlayToggleProps) {
  const text = label ?? (compact ? (enabled ? 'CPU' : 'P1') : enabled ? 'CPU: ON' : 'CPU: OFF');
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={disabled}
      onClick={(e) => {
        e.currentTarget.blur();
        onToggle(!enabled);
      }}
      aria-pressed={enabled}
      aria-label={enabled ? 'Disable CPU Auto-Play' : 'Enable CPU Auto-Play'}
      title={
        enabled
          ? 'CPU Auto-Play Active — Watch the AI play! Click to take manual control.'
          : 'Switch Player to CPU Auto-Play to sit back and watch.'
      }
      className={`h-8 px-2.5 flex items-center gap-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
        enabled
          ? 'bg-emerald-500/20 border-emerald-400/80 text-emerald-200 hover:bg-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
          : 'bg-[#0b1120]/90 border-slate-700 hover:border-sky-400 text-slate-200'
      } ${className}`}
    >
      <Bot className={`w-3.5 h-3.5 shrink-0 ${enabled ? 'text-emerald-300' : 'text-slate-400'}`} />
      <span>{text}</span>
    </button>
  );
}
