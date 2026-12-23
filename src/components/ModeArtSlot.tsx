import { useEffect, useState } from 'react';
import {
  Compass,
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Hammer,
  Layers,
  Music2,
  Play,
  Shield,
  Smile,
  Skull,
  Sparkles,
  Swords,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import type { ModeCatalogEntry, ModeIconKey } from '../game/modeCatalog';

/** Caches missing drop-in PNG URLs so wireframe placeholders never flicker or re-probe. */
const failedModeArtUrls = new Set<string>();

export function ModeGlyph({
  icon,
  className,
  style,
}: {
  icon: ModeIconKey;
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (icon) {
    case 'swords':
      return <Swords className={className} style={style} />;
    case 'play':
      return <Play className={className} style={style} />;
    case 'sparkles':
      return <Sparkles className={className} style={style} />;
    case 'users':
      return <Users className={className} style={style} />;
    case 'gamepad':
      return <Gamepad2 className={className} style={style} />;
    case 'globe':
      return <Globe className={className} style={style} />;
    case 'flame':
      return <Flame className={className} style={style} />;
    case 'smile':
      return <Smile className={className} style={style} />;
    case 'skull':
      return <Skull className={className} style={style} />;
    case 'zap':
      return <Zap className={className} style={style} />;
    case 'music':
      return <Music2 className={className} style={style} />;
    case 'crown':
      return <Crown className={className} style={style} />;
    case 'hammer':
      return <Hammer className={className} style={style} />;
    case 'shield':
      return <Shield className={className} style={style} />;
    case 'compass':
      return <Compass className={className} style={style} />;
    case 'waves':
      return <Waves className={className} style={style} />;
    case 'layers':
    default:
      return <Layers className={className} style={style} />;
  }
}

interface ModeArtSlotProps {
  mode: ModeCatalogEntry;
  variant: 'portrait' | 'tile' | 'hero' | 'backdrop';
  /** Disables subtle sheen/glow gradients when South Park matte mode is active. */
  matte?: boolean;
  className?: string;
  showSlotHint?: boolean;
}

/**
 * Drop-in PNG art slot with an intentional blueprint wireframe fallback.
 * Place real artwork at `public/assets/modes/<id>.png` (3:4 portrait) or
 * `public/assets/modes/<id>-hero.png` (16:9 hero backdrop) and it auto-loads.
 */
export function ModeArtSlot({
  mode,
  variant,
  matte = false,
  className = '',
  showSlotHint = true,
}: ModeArtSlotProps) {
  const [heroFailed, setHeroFailed] = useState(() => failedModeArtUrls.has(mode.heroPath));
  const [portraitFailed, setPortraitFailed] = useState(() => failedModeArtUrls.has(mode.portraitPath));

  useEffect(() => {
    setHeroFailed(failedModeArtUrls.has(mode.heroPath));
    setPortraitFailed(failedModeArtUrls.has(mode.portraitPath));
  }, [mode.heroPath, mode.portraitPath]);

  const isHero = variant === 'hero';
  const isBackdrop = variant === 'backdrop';
  const usesHeroArt = isHero || isBackdrop;
  const src = usesHeroArt
    ? (!heroFailed ? mode.heroPath : mode.portraitPath)
    : mode.portraitPath;
  const failed = usesHeroArt ? (heroFailed && portraitFailed) : portraitFailed;

  const handleImgError = () => {
    failedModeArtUrls.add(src);
    if (usesHeroArt && !heroFailed) {
      setHeroFailed(true);
    } else {
      setPortraitFailed(true);
    }
  };

  if (isBackdrop) {
    if (matte || failed) return null;
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        aria-hidden="true"
      >
        <img
          key={`backdrop-${mode.id}-${src}`}
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="h-full w-full scale-[1.06] object-cover object-center blur-[10px] opacity-[0.28] sm:opacity-[0.34] sv-hero-fade-in"
        />
      </div>
    );
  }

  if (isHero) {
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        aria-hidden="true"
      >
        {!failed && (
          <img
            key={`${mode.id}-${src}`}
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            onError={handleImgError}
            className={`h-full w-full object-cover opacity-44 ${matte ? '' : 'sv-hero-fade-in'}`}
          />
        )}

        {/* Dual-tone @property-interpolated ambient backdrop wash (strictly matte in South Park mode) */}
        <div
          className={`absolute inset-0 ${matte ? 'transition-colors duration-300' : 'sv-hero-wash'}`}
          style={matte ? { backgroundColor: '#171f2b' } : undefined}
        />

        {/* Subtle blueprint wireframe grid when hero PNG is absent */}
        {failed && (
          <div
            key={`wire-${mode.id}`}
            className={`absolute inset-0 flex items-start justify-end pt-[68px] sm:pt-[76px] lg:pt-[84px] pr-[4%] md:pr-[6%] ${
              matte ? '' : 'sv-hero-fade-in'
            }`}
          >
            <div
              data-sv-hero-preview="true"
              className="relative hidden sm:flex h-[27%] sm:h-[29%] lg:h-[31%] min-h-[156px] max-h-[260px] aspect-[16/9] items-center justify-center rounded-2xl border-2 border-dashed opacity-95 transition-colors duration-500"
              style={{
                borderColor: `${mode.accentHex}66`,
                backgroundImage: matte
                  ? undefined
                  : `radial-gradient(80% 90% at 50% 50%, ${mode.accentHex}1c 0%, transparent 72%)`,
              }}
            >
              {/* Corner crop brackets */}
              <span
                className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2"
                style={{ borderColor: `${mode.accentHex}cc` }}
              />
              <span
                className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2"
                style={{ borderColor: `${mode.accentHex}cc` }}
              />
              <span
                className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2"
                style={{ borderColor: `${mode.accentHex}cc` }}
              />
              <span
                className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2"
                style={{ borderColor: `${mode.accentHex}cc` }}
              />
              <svg
                className="absolute inset-0 h-full w-full opacity-[0.14]"
                viewBox="0 0 160 100"
                preserveAspectRatio="none"
              >
                <line x1="0" y1="0" x2="160" y2="100" stroke={mode.accentHex} strokeWidth="0.6" />
                <line x1="160" y1="0" x2="0" y2="100" stroke={mode.accentHex} strokeWidth="0.6" />
              </svg>
              <div className="flex flex-col items-center gap-2 text-center px-4">
                <ModeGlyph
                  icon={mode.icon}
                  className="h-12 w-12 lg:h-16 lg:w-16 opacity-85"
                  style={{ color: mode.accentHex }}
                />
                <span className="font-mono-num text-[11px] lg:text-xs text-slate-200/85">
                  {mode.id}-hero.png
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Measured readability scrim keeping foreground text crisp while letting atmosphere shine through */}
        <div
          className="absolute inset-0"
          style={
            matte
              ? { backgroundImage: 'linear-gradient(90deg, rgba(11,13,18,0.88) 0%, rgba(11,13,18,0.62) 55%, rgba(11,13,18,0.28) 100%)' }
              : {
                  backgroundImage:
                    'linear-gradient(90deg, rgba(8,10,16,0.9) 0%, rgba(8,10,16,0.56) 48%, rgba(8,10,16,0.16) 100%)',
                }
          }
        />
        <div
          className="absolute inset-0"
          style={
            matte
              ? { backgroundImage: 'linear-gradient(0deg, rgba(11,13,18,0.92) 0%, transparent 52%, rgba(11,13,18,0.52) 100%)' }
              : {
                  backgroundImage:
                    'linear-gradient(0deg, rgba(8,10,16,0.92) 0%, rgba(8,10,16,0.18) 48%, rgba(8,10,16,0.5) 100%)',
                }
          }
        />

        {/* Crisp full-art 16:9 showcase frame in the upper right when hero PNG is present */}
        {!failed && (
          <div
            key={`frame-${mode.id}`}
            className={`absolute inset-0 flex items-start justify-end pt-[68px] sm:pt-[76px] lg:pt-[84px] pr-[4%] md:pr-[6%] ${
              matte ? '' : 'sv-hero-fade-in'
            }`}
          >
            <div
              data-sv-hero-preview="true"
              className="relative hidden sm:block h-[27%] sm:h-[29%] lg:h-[31%] min-h-[156px] max-h-[260px] aspect-[16/9] overflow-hidden rounded-2xl border-2 bg-[#070b14]"
              style={{
                borderColor: `${mode.accentHex}99`,
                boxShadow: matte
                  ? '0 20px 36px -14px rgba(0,0,0,0.85)'
                  : `0 24px 52px -12px rgba(0,0,0,0.88), 0 0 32px -6px ${mode.accentHex}55`,
              }}
            >
              <img
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              {/* Centered mode name overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/34 px-4">
                <span className="font-display text-center text-lg sm:text-xl lg:text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]">
                  {mode.title}
                </span>
              </div>
              {/* Subtle corner brackets echoing the blueprint frame */}
              <span
                className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2"
                style={{ borderColor: `${mode.accentHex}dd` }}
              />
              <span
                className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2"
                style={{ borderColor: `${mode.accentHex}dd` }}
              />
              <span
                className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2"
                style={{ borderColor: `${mode.accentHex}dd` }}
              />
              <span
                className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2"
                style={{ borderColor: `${mode.accentHex}dd` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  const isTile = variant === 'tile';
  return (
    <div
      className={`relative overflow-hidden bg-[#0e1118] ${
        isTile ? 'flex-1 min-h-0 w-full' : 'aspect-[3/4] w-full'
      } ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={mode.title}
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="relative flex h-full w-full flex-col items-center justify-center p-3"
          style={
            matte
              ? { backgroundColor: '#192231' }
              : {
                  backgroundImage: `linear-gradient(155deg, ${mode.accentHex}22 0%, #0e1118 52%, #090b10 100%)`,
                }
          }
        >
          {/* Drafting diagonal wireframe crosshairs */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
            viewBox="0 0 120 160"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="8" y1="8" x2="112" y2="152" stroke={mode.accentHex} strokeWidth="0.7" />
            <line x1="112" y1="8" x2="8" y2="152" stroke={mode.accentHex} strokeWidth="0.7" />
            <rect
              x="8"
              y="8"
              width="104"
              height="144"
              fill="none"
              stroke={mode.accentHex}
              strokeWidth="0.6"
              strokeDasharray="3 3"
            />
          </svg>

          {/* Corner crop marks */}
          <span
            className={`pointer-events-none absolute left-2.5 top-2.5 border-l-2 border-t-2 ${
              isTile ? 'h-4 w-4' : 'h-3 w-3 border-l border-t'
            }`}
            style={{ borderColor: `${mode.accentHex}aa` }}
            aria-hidden="true"
          />
          <span
            className={`pointer-events-none absolute right-2.5 top-2.5 border-r-2 border-t-2 ${
              isTile ? 'h-4 w-4' : 'h-3 w-3 border-r border-t'
            }`}
            style={{ borderColor: `${mode.accentHex}aa` }}
            aria-hidden="true"
          />
          <span
            className={`pointer-events-none absolute bottom-2.5 left-2.5 border-b-2 border-l-2 ${
              isTile ? 'h-4 w-4' : 'h-3 w-3 border-b border-l'
            }`}
            style={{ borderColor: `${mode.accentHex}aa` }}
            aria-hidden="true"
          />
          <span
            className={`pointer-events-none absolute bottom-2.5 right-2.5 border-b-2 border-r-2 ${
              isTile ? 'h-4 w-4' : 'h-3 w-3 border-b border-r'
            }`}
            style={{ borderColor: `${mode.accentHex}aa` }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col items-center gap-3 text-center">
            <ModeGlyph
              icon={mode.icon}
              className={isTile ? 'h-14 w-14 sm:h-16 sm:w-16 lg:h-[72px] lg:w-[72px] opacity-95' : 'h-12 w-12 opacity-95'}
              style={{ color: mode.accentHex }}
            />
            <span
              className={`font-display font-bold tracking-wider text-slate-100/95 leading-none ${
                isTile ? 'text-2xl sm:text-3xl' : 'text-xl'
              }`}
            >
              {mode.monogram}
            </span>
          </div>

          {!isTile && showSlotHint && (
            <span className="pointer-events-none absolute bottom-3 inset-x-3 truncate text-center font-mono-num text-[10px] text-slate-400/90">
              3:4 · {mode.id}.png
            </span>
          )}
        </div>
      )}
    </div>
  );
}
