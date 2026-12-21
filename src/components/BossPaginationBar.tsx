import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { buildPaginationTokens } from '../game/bossGalleryHelpers';

interface BossPaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  onPageChange: (nextPage: number) => void;
  /** Matches Boss Gallery (stone/amber museum), Boss Selector (slate/amber), or Switch glass. */
  tone?: 'museum' | 'slate' | 'switch';
  itemLabel?: string;
  /** Optional left-aligned console legend glyphs or controls inside the Switch bar. */
  footerLeft?: React.ReactNode;
}

export function BossPaginationBar({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  onPageChange,
  tone = 'museum',
  itemLabel = 'bosses',
  footerLeft,
}: BossPaginationBarProps) {
  if (totalItems === 0) return null;

  const isMuseum = tone === 'museum';
  const isSwitch = tone === 'switch';
  const tokens = buildPaginationTokens(page, totalPages);

  const wrapperCls = isSwitch
    ? 'border-t border-slate-800/90 bg-[#0d1017] px-5 sm:px-7 py-3'
    : isMuseum
      ? 'border-t border-stone-800/90 bg-[#101015] px-6 py-3'
      : 'border-t border-slate-800/90 bg-slate-950/60 px-5 py-2.5';

  const metaTextCls = isMuseum ? 'text-stone-400' : 'text-slate-400';
  const metaStrongCls = isMuseum ? 'text-stone-100' : 'text-slate-100';

  const navBtnCls = isSwitch
    ? 'rounded-full border-slate-700/90 bg-slate-900 text-slate-200 hover:border-slate-500 hover:bg-slate-800 hover:text-white disabled:border-slate-800/80 disabled:bg-slate-950 disabled:text-slate-600'
    : isMuseum
      ? 'rounded-lg border-stone-800 bg-stone-950 text-stone-300 hover:border-amber-200/55 hover:text-amber-100 disabled:border-stone-900 disabled:text-stone-700'
      : 'rounded-lg border-slate-800 bg-slate-900 text-slate-300 hover:border-amber-400/60 hover:text-amber-200 disabled:border-slate-900 disabled:text-slate-700';

  const pageActiveCls = isSwitch
    ? 'rounded-full border-sky-400/70 bg-sky-500/20 text-sky-200'
    : isMuseum
      ? 'rounded-lg border-amber-200/70 bg-amber-200/18 text-amber-100'
      : 'rounded-lg border-amber-400/75 bg-amber-500/20 text-amber-200';

  const pageIdleCls = isSwitch
    ? 'rounded-full border-slate-800/90 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-100'
    : isMuseum
      ? 'rounded-lg border-stone-800 bg-stone-950/80 text-stone-400 hover:border-stone-600 hover:text-stone-100'
      : 'rounded-lg border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-600 hover:text-slate-100';

  const ellipsisCls = isMuseum ? 'text-stone-600' : 'text-slate-600';

  const label = totalItems === 1 ? itemLabel.replace(/es$/, '').replace(/s$/, '') : itemLabel;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 shrink-0 ${wrapperCls}`}
      role="navigation"
      aria-label="Pagination"
    >
      <div className="flex flex-wrap items-center gap-4 min-w-0">
        {footerLeft}
        <div className={`text-xs font-mono-num tabular-nums whitespace-nowrap ${metaTextCls}`}>
          Showing <span className={`font-semibold ${metaStrongCls}`}>{startIndex}–{endIndex}</span> of{' '}
          <span className={`font-semibold ${metaStrongCls}`}>{totalItems}</span> {label}
          {totalPages > 1 && (
            <>
              <span className="mx-1.5 opacity-40" aria-hidden="true">·</span>
              <span>
                Page <span className={`font-semibold ${metaStrongCls}`}>{page}</span> of{' '}
                <span className={`font-semibold ${metaStrongCls}`}>{totalPages}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={page <= 1}
            aria-label="First page"
            title="First page"
            className={`flex h-8 w-8 items-center justify-center border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${navBtnCls}`}
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            title="Previous page"
            className={`flex h-8 items-center gap-1 border px-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${navBtnCls}`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="mx-0.5 flex items-center gap-1">
            {tokens.map((token, idx) =>
              token === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className={`flex h-8 w-5 items-center justify-center text-xs select-none ${ellipsisCls}`}
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={token}
                  type="button"
                  onClick={() => onPageChange(token)}
                  aria-label={`Page ${token}`}
                  aria-current={token === page ? 'page' : undefined}
                  className={`flex h-8 min-w-[2rem] items-center justify-center border px-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    token === page ? pageActiveCls : pageIdleCls
                  }`}
                >
                  {token}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            title="Next page"
            className={`flex h-8 items-center gap-1 border px-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${navBtnCls}`}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={page >= totalPages}
            aria-label="Last page"
            title="Last page"
            className={`flex h-8 w-8 items-center justify-center border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${navBtnCls}`}
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
