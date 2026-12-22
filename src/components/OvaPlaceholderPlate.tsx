import { useEffect, useState } from 'react';
import {
  OVA_CREATOR_GIRLS,
  getOvaPortraitDropInPath,
  type OvaCreatorProfile,
  type OvaEditionDef,
  type OvaMotifKind,
} from '../game/ovaShowcaseData';

// Remember missing drop-in plates per session so rapid flipping never re-triggers 404 requests.
const MISSING_OVA_ASSETS = new Set<string>();
const LOADED_OVA_ASSETS = new Set<string>();

export interface OvaPlaceholderPlateProps {
  creator: OvaCreatorProfile;
  edition: OvaEditionDef;
  compact?: boolean;
  /** Optional bonus classic oil-painting image URL (e.g., Ironmouse Boss Gallery plate). */
  oilSrc?: string | null;
  className?: string;
}

function renderEditionMotifSvg(
  motif: OvaMotifKind,
  accent: string,
  secondary: string,
  creatorAccent: string,
  patternId: string,
) {
  switch (motif) {
    case 'waves':
      return (
        <>
          <circle cx="215" cy="128" r="78" fill={accent} fillOpacity="0.24" />
          <circle cx="215" cy="128" r="56" fill={secondary} fillOpacity="0.18" />
          <path d="M0 245 Q90 218 170 242 T360 232 L360 480 L0 480 Z" fill={secondary} fillOpacity="0.22" />
          <path d="M0 278 Q88 258 188 282 T360 274 L360 480 L0 480 Z" fill={creatorAccent} fillOpacity="0.16" />
          <path d="M0 318 Q100 296 210 320 T360 310 L360 480 L0 480 Z" fill="#09131c" fillOpacity="0.72" />
          <line x1="28" y1="205" x2="332" y2="205" stroke="#f8fafc" strokeOpacity="0.14" strokeWidth="1.5" />
          <path d="M40 120 L78 88 L112 108" fill="none" stroke="#f8fafc" strokeOpacity="0.2" strokeWidth="1.5" />
        </>
      );
    case 'spotlights':
      return (
        <>
          <polygon points="35,0 135,0 245,480 95,480" fill={accent} fillOpacity="0.14" />
          <polygon points="325,0 225,0 115,480 265,480" fill={secondary} fillOpacity="0.12" />
          <circle cx="180" cy="196" r="106" fill="none" stroke={secondary} strokeOpacity="0.26" strokeWidth="1.5" />
          <circle cx="180" cy="196" r="76" fill={creatorAccent} fillOpacity="0.14" />
          <rect x="24" y="24" width="312" height="432" fill={`url(#${patternId})`} opacity="0.22" />
          <line x1="0" y1="322" x2="360" y2="300" stroke={accent} strokeOpacity="0.4" strokeWidth="2" />
          <line x1="0" y1="340" x2="360" y2="322" stroke={secondary} strokeOpacity="0.25" strokeWidth="1" />
        </>
      );
    case 'court':
      return (
        <>
          <rect x="0" y="276" width="360" height="204" fill="#0f1722" fillOpacity="0.78" />
          <line x1="0" y1="276" x2="360" y2="276" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
          <path d="M42 480 L132 276 M318 480 L228 276 M180 480 L180 276" stroke={secondary} strokeOpacity="0.2" strokeWidth="1.5" />
          <circle cx="180" cy="176" r="88" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="2" />
          <path d="M52 176 L308 176" stroke="#f8fafc" strokeOpacity="0.12" strokeWidth="1.2" strokeDasharray="8 8" />
          <polygon points="28,36 108,36 74,98" fill={accent} fillOpacity="0.14" />
          <polygon points="256,36 332,36 300,98" fill={creatorAccent} fillOpacity="0.14" />
        </>
      );
    case 'crescent':
      return (
        <>
          <circle cx="212" cy="146" r="76" fill={secondary} fillOpacity="0.18" />
          <circle cx="236" cy="134" r="68" fill="#130e19" />
          <path d="M36 480 L36 196 Q36 78 180 78 Q324 78 324 196 L324 480" fill="none" stroke={accent} strokeOpacity="0.34" strokeWidth="2" />
          <path d="M62 480 L62 204 Q62 110 180 110 Q298 110 298 204 L298 480" fill={accent} fillOpacity="0.08" />
          <path d="M95 148 Q128 128 148 152 Q166 132 192 146" fill="none" stroke={secondary} strokeOpacity="0.26" strokeWidth="1.6" />
          <circle cx="96" cy="96" r="2.2" fill={secondary} fillOpacity="0.55" />
          <circle cx="282" cy="90" r="1.8" fill={accent} fillOpacity="0.6" />
        </>
      );
    case 'heraldry':
      return (
        <>
          <path d="M36 44 L324 44 L324 436 L36 436 Z" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M48 56 L312 56 L312 424 L48 424 Z" fill="none" stroke={secondary} strokeOpacity="0.2" strokeWidth="1" />
          <polygon points="180,82 222,126 180,170 138,126" fill={accent} fillOpacity="0.2" stroke={accent} strokeOpacity="0.5" strokeWidth="1.5" />
          <path d="M134 114 L152 94 L180 112 L208 94 L226 114 L218 134 L142 134 Z" fill={accent} fillOpacity="0.28" stroke={accent} strokeOpacity="0.6" strokeWidth="1.2" />
          <path d="M48 250 Q116 218 180 250 T312 250 L312 424 L48 424 Z" fill={creatorAccent} fillOpacity="0.14" />
        </>
      );
    case 'prism':
      return (
        <>
          <circle cx="180" cy="192" r="96" fill={accent} fillOpacity="0.16" stroke={secondary} strokeOpacity="0.32" strokeWidth="1.6" />
          <circle cx="180" cy="192" r="68" fill="none" stroke={accent} strokeOpacity="0.38" strokeWidth="1.4" strokeDasharray="6 6" />
          <polygon points="180,88 198,162 272,180 198,198 180,272 162,198 88,180 162,162" fill={secondary} fillOpacity="0.2" stroke="#f8fafc" strokeOpacity="0.32" strokeWidth="1.2" />
          <path d="M30 296 Q128 242 204 294 T342 246" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="3" />
          <path d="M22 318 Q138 268 214 316 T348 274" fill="none" stroke={secondary} strokeOpacity="0.28" strokeWidth="1.8" />
        </>
      );
    case 'sigil':
      return (
        <>
          <circle cx="180" cy="186" r="102" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1.6" />
          <circle cx="180" cy="186" r="82" fill="none" stroke={secondary} strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="10 6" />
          <polygon points="180,96 258,232 102,232" fill={accent} fillOpacity="0.08" stroke={accent} strokeOpacity="0.4" strokeWidth="1.5" />
          <polygon points="180,276 102,140 258,140" fill={secondary} fillOpacity="0.07" stroke={secondary} strokeOpacity="0.32" strokeWidth="1.3" />
          <line x1="20" y1="186" x2="340" y2="186" stroke={accent} strokeOpacity="0.18" strokeWidth="1" />
          <line x1="180" y1="30" x2="180" y2="342" stroke={secondary} strokeOpacity="0.15" strokeWidth="1" />
        </>
      );
  }
}

/**
 * Framed `3:4` anime OVA portrait plate. Automatically probes `./assets/ova/<id>/<edition>.png`
 * once per session and gracefully presents a stylized cel-shaded placeholder plate until
 * drop-in artwork is populated.
 */
export function OvaPlaceholderPlate({
  creator,
  edition,
  compact = false,
  oilSrc = null,
  className = '',
}: OvaPlaceholderPlateProps) {
  const dropInPath = getOvaPortraitDropInPath(creator.id, edition.id);
  const effectiveSrc = oilSrc || dropInPath;
  const isOil = Boolean(oilSrc);

  const [status, setStatus] = useState<'loading' | 'loaded' | 'missing'>(() => {
    if (isOil) return 'loaded';
    if (MISSING_OVA_ASSETS.has(effectiveSrc)) return 'missing';
    if (LOADED_OVA_ASSETS.has(effectiveSrc)) return 'loaded';
    return 'loading';
  });

  useEffect(() => {
    if (isOil) {
      setStatus('loaded');
      return;
    }
    if (MISSING_OVA_ASSETS.has(effectiveSrc)) {
      setStatus('missing');
      return;
    }
    if (LOADED_OVA_ASSETS.has(effectiveSrc)) {
      setStatus('loaded');
      return;
    }
    setStatus('loading');
  }, [effectiveSrc, isOil]);

  const patternId = `ova-dots-${creator.id}-${edition.id}`;
  const showPlaceholder = !isOil && status !== 'loaded';

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-slate-700/70 select-none ${className}`}
      style={{
        background: `linear-gradient(155deg, ${edition.backdropTopHex} 0%, ${edition.backdropBottomHex} 100%)`,
      }}
    >
      {/* Probe drop-in image silently; swap to real illustration the moment art exists. */}
      {status !== 'missing' && (
        <img
          src={effectiveSrc}
          alt={`${creator.displayName} — ${edition.label}`}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-200 ${
            showPlaceholder ? 'opacity-0' : 'opacity-100'
          }`}
          onLoad={() => {
            if (!isOil) LOADED_OVA_ASSETS.add(effectiveSrc);
            setStatus('loaded');
          }}
          onError={() => {
            if (!isOil) MISSING_OVA_ASSETS.add(effectiveSrc);
            setStatus('missing');
          }}
        />
      )}

      {/* Bespoke cel-shaded anime OVA placeholder composition */}
      {showPlaceholder && (
        <div className="absolute inset-0 flex flex-col justify-between">
          <svg
            viewBox="0 0 360 480"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            <defs>
              <pattern id={patternId} width="12" height="12" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1.2" fill="#f8fafc" fillOpacity="0.22" />
              </pattern>
              <linearGradient id={`${patternId}-glow`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={creator.accentHex} stopOpacity="0.28" />
                <stop offset="55%" stopColor={edition.accentHex} stopOpacity="0.1" />
                <stop offset="100%" stopColor="#05070c" stopOpacity="0.88" />
              </linearGradient>
            </defs>

            <rect width="360" height="480" fill={`url(#${patternId}-glow)`} />
            <rect width="360" height="210" fill={`url(#${patternId})`} opacity="0.2" />

            {renderEditionMotifSvg(
              edition.motif,
              edition.accentHex,
              edition.secondaryHex,
              creator.accentHex,
              patternId,
            )}

            {/* Subtle stylized fashion bust silhouette emblem */}
            <g opacity="0.82" transform="translate(180 232)">
              <circle cx="0" cy="-76" r="24" fill="#090d16" stroke={creator.accentHex} strokeWidth="2.4" />
              <path
                d="M-38 78 C-34 26 -24 -18 -14 -40 L14 -40 C24 -18 34 26 38 78 Z"
                fill="#090d16"
                stroke={edition.secondaryHex}
                strokeWidth="2"
              />
              <path
                d="M-24 -64 Q0 -116 26 -62 Q18 -36 0 -46 Q-18 -36 -24 -64 Z"
                fill={creator.accentHex}
                fillOpacity="0.28"
              />
            </g>

            {/* Crisp late-90s cel keyline inner frame */}
            <rect
              x="12"
              y="12"
              width="336"
              height="456"
              rx="6"
              fill="none"
              stroke={edition.accentHex}
              strokeOpacity="0.34"
              strokeWidth="1.5"
            />
          </svg>

          {!compact && (
            <div className="relative z-10 flex items-center justify-between px-5 pt-5 text-[11px] font-mono tabular-nums tracking-wider text-slate-200/80">
              <span>Plate {edition.plateNumber} / 07</span>
              <span>{creator.indexLabel} / {String(OVA_CREATOR_GIRLS.length).padStart(2, '0')}</span>
            </div>
          )}

          {!compact && (
            <div className="relative z-10 px-5 pb-5 pt-24 bg-gradient-to-t from-black/90 via-black/58 to-transparent">
              <div className="text-[11px] tracking-wide text-slate-300/90">
                <span>{edition.label}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{creator.emblemLabel}</span>
              </div>
              <div className="mt-1 font-serif text-2xl font-semibold tracking-tight text-stone-100 leading-tight">
                {creator.displayName}
              </div>
              <div className="mt-1 text-xs text-slate-300/85 leading-snug">
                {edition.wardrobeSummary}
              </div>
              <div className="mt-2.5 text-[11px] font-mono text-slate-400">
                Drop-in portrait slot ready
              </div>
            </div>
          )}

          {compact && (
            <div className="relative z-10 mt-auto px-2 pb-1.5 pt-6 bg-gradient-to-t from-black/88 via-black/48 to-transparent">
              <div className="truncate text-[10px] font-medium text-stone-100 leading-tight">
                {creator.displayName}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle caption overlay on real dropped-in / oil artwork */}
      {!showPlaceholder && !compact && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-5 pt-20 bg-gradient-to-t from-black/88 via-black/48 to-transparent">
          <div className="text-[11px] tracking-wide text-slate-200/85">
            <span>{isOil ? 'Classic Oil Archive' : edition.label}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{creator.platformTag}</span>
          </div>
          <div className="mt-0.5 font-serif text-2xl font-semibold tracking-tight text-stone-100">
            {creator.displayName}
          </div>
        </div>
      )}

      {!showPlaceholder && compact && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-2 pb-1.5 pt-6 bg-gradient-to-t from-black/88 via-black/48 to-transparent">
          <div className="truncate text-[10px] font-medium text-stone-100 leading-tight">
            {creator.displayName}
          </div>
        </div>
      )}
    </div>
  );
}
