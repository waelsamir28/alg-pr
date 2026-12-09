import React from 'react';
import type { ResolvedBannerVariant } from '../types/preferences';
import type { ThemeId } from '../types/print';
import { algBannerSrc, algIconSrc } from './BrandMark';

interface BannerArtworkProps {
  resolvedVariant: ResolvedBannerVariant;
  themeId: ThemeId;
}

export const BANNER_THEME_COLORS: Array<{ id: ThemeId; color: string }> = [
  { id: 'royal', color: '#f5c542' },
  { id: 'dark', color: '#38bdf8' },
  { id: 'light', color: '#0067c0' },
  { id: 'emerald', color: '#059669' },
  { id: 'crimson', color: '#f97316' },
];

const ThemeStrip: React.FC<{ themeId: ThemeId }> = ({ themeId }) => (
  <div className="banner-theme-strip" aria-hidden="true">
    {BANNER_THEME_COLORS.map((entry) => (
      <span
        key={entry.id}
        className={entry.id === themeId ? 'is-active' : ''}
        style={{ '--strip-color': entry.color } as React.CSSProperties}
      />
    ))}
  </div>
);

const BrandLockup: React.FC<{ tone?: 'light' | 'dark' }> = ({
  tone = 'light',
}) => (
  <div className={`banner-brand-lockup banner-tone-${tone}`} dir="ltr">
    <img
      src={algIconSrc}
      alt=""
      draggable={false}
      className="banner-brand-icon"
    />
    <div className="min-w-0 text-left">
      <div className="banner-brand-name">ALG PRINT</div>
      <div className="banner-brand-tagline" dir="rtl">
        محطة الطباعة المباشرة
      </div>
    </div>
  </div>
);

const PrinterLineArt: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 210 92"
    fill="none"
    aria-hidden="true"
    className={`banner-printer-art ${className}`}
  >
    <path d="M55 27V9h65l17 18v14" className="art-line" />
    <path d="M55 27h100v50H55z" className="art-line" />
    <path d="M69 77h70v11H69z" className="art-line" />
    <path d="M68 37h76" className="art-line art-dash" />
    <path d="M77 48h58M77 56h40" className="art-line art-dash" />
    <circle cx="139" cy="35" r="3" className="art-dot" />
    <path d="M31 75h25M23 82h34M35 88h20" className="art-line" />
    <path d="M169 60h22l10 22h-42z" className="art-line" />
    <path d="M15 17h31M19 23h22" className="art-line art-dash" />
    <rect x="12" y="8" width="22" height="22" rx="2" className="art-line" />
    <circle cx="23" cy="19" r="6" className="art-line" />
  </svg>
);

const RegistrationMarks: React.FC = () => (
  <svg
    viewBox="0 0 180 92"
    fill="none"
    aria-hidden="true"
    className="banner-printer-art"
  >
    <circle cx="133" cy="45" r="21" className="cmyk-ring cmyk-c" />
    <circle cx="146" cy="45" r="21" className="cmyk-ring cmyk-m" />
    <circle cx="139.5" cy="56" r="21" className="cmyk-ring cmyk-y" />
    <path d="M34 17h50v58H34z" className="art-line" />
    <path d="M42 28h34M42 37h34M42 46h25M42 55h30" className="art-line" />
    <path d="M20 13v66M14 20h12M14 72h12" className="art-line art-dash" />
  </svg>
);

const FullBanner: React.FC<{
  resolved: Exclude<ResolvedBannerVariant['resolved'], never>;
}> = ({ resolved }) => {
  if (resolved === 'classic') {
    return (
      <div className="banner-classic-full">
        <img
          src={algBannerSrc}
          alt="ALG PRINT — محطة الطباعة المباشرة"
          draggable={false}
          className="banner-classic-image"
        />
      </div>
    );
  }

  return (
    <div className={`banner-designed banner-designed-${resolved}`}>
      <div className="banner-designed-noise" aria-hidden="true" />
      <div className="banner-designed-content">
        <BrandLockup tone={resolved === 'blueprint' ? 'light' : 'dark'} />
        <div className="banner-designed-caption" dir="rtl">
          {resolved === 'light' && 'وضوح نهاري • تباين مريح • هوية ثابتة'}
          {resolved === 'pastel-glass' && 'زجاج ناعم مستوحى من Windows 11'}
          {resolved === 'minimal-gold' && 'بساطة بيضاء بلمسة ذهبية مطبعية'}
          {resolved === 'cmyk' && 'Cyan • Magenta • Yellow • Black'}
          {resolved === 'blueprint' && 'مخطط فني • وحدة الطباعة • أدراج الورق'}
        </div>
      </div>

      {resolved === 'cmyk' ? (
        <RegistrationMarks />
      ) : (
        <PrinterLineArt
          className={resolved === 'blueprint' ? 'blueprint-art' : ''}
        />
      )}

      {resolved === 'pastel-glass' && (
        <div className="pastel-glass-panes" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}

      {resolved === 'cmyk' && (
        <div className="cmyk-drops" aria-hidden="true">
          <span className="drop-c" />
          <span className="drop-m" />
          <span className="drop-y" />
          <span className="drop-k" />
        </div>
      )}
    </div>
  );
};

export const BannerArtwork: React.FC<BannerArtworkProps> = ({
  resolvedVariant,
  themeId,
}) => {
  const resolved = resolvedVariant.resolved;

  return (
    <>
      {/* Mobile uses a purpose-built compact banner instead of shrinking long artwork text. */}
      <div
        className={`banner-mobile-compact banner-mobile-${resolved}`}
        data-banner-variant={resolved}
      >
        <img src={algIconSrc} alt="" draggable={false} />
        <div className="min-w-0">
          <div className="banner-mobile-name" dir="ltr">
            ALG PRINT
          </div>
          <div className="banner-mobile-tagline" dir="rtl">
            محطة الطباعة المباشرة
          </div>
        </div>
        <div className="banner-mobile-dots" aria-hidden="true">
          {BANNER_THEME_COLORS.map((entry) => (
            <span
              key={entry.id}
              className={entry.id === themeId ? 'is-active' : ''}
              style={{ background: entry.color }}
            />
          ))}
        </div>
        <ThemeStrip themeId={themeId} />
      </div>

      <div
        className={`studio-banner-art banner-art-${resolved}`}
        data-banner-variant={resolved}
      >
        <FullBanner resolved={resolved} />
        <ThemeStrip themeId={themeId} />
      </div>
    </>
  );
};

export default BannerArtwork;