import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock3,
  FilePlus2,
  Image as ImageIcon,
  Monitor,
  Printer,
  Settings,
  Shuffle,
  Sparkles,
  Wand2,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { FullscreenMode } from '../hooks/useFullscreen';
import type { LicenseState, ThemeId, WindowsPrinter } from '../types/print';
import { THEMES, getThemeMeta } from '../themes/themes';
import { BrandMark, algBannerSrc } from './BrandMark';
import { FullscreenButton } from './FullscreenButton';

interface HeroBannerProps {
  themeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  onCycleTheme: () => void;
  license: LicenseState;
  trialDays: number;
  onOpenLifetimeActivation: () => void;
  fullscreenMode: FullscreenMode;
  onToggleFullscreen: () => void;
  activePrinter: WindowsPrinter | null;
  isLiveWindows: boolean;
  hasSumatra: boolean;
  isScanningPrinters: boolean;
  onAddFiles: () => void;
  onOpenBrandShowcase: () => void;
  onOpenAdmin: () => void;
  importing: boolean;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  themeId,
  onSelectTheme,
  onCycleTheme,
  license,
  trialDays,
  onOpenLifetimeActivation,
  fullscreenMode,
  onToggleFullscreen,
  activePrinter,
  isLiveWindows,
  hasSumatra,
  isScanningPrinters,
  onAddFiles,
  onOpenBrandShowcase,
  onOpenAdmin,
  importing,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sparkling, setSparkling] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const currentTheme = getThemeMeta(themeId);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  const triggerSparkle = () => {
    setSparkling(false);
    requestAnimationFrame(() => setSparkling(true));
    window.setTimeout(() => setSparkling(false), 560);
  };

  const handleMagicShuffle = () => {
    triggerSparkle();
    onCycleTheme();
  };

  return (
    <header className="relative z-30 shrink-0 border-b shadow-[0_10px_32px_rgba(0,0,0,0.34)]" style={{ borderColor: 'var(--panel-header-border)' }}>
      {/* Big Panoramic Banner Artwork Layer */}
      <div className="relative overflow-hidden">
        <img
          src={algBannerSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover object-left select-none pointer-events-none scale-[1.02]"
        />
        {/* Dynamic Theme-Harmonized Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: 'var(--banner-overlay)' }}
        />
        {/* Subtle CMYK / Accent luminous top bar */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[3px]"
          style={{ background: 'var(--panel-header-stripe)' }}
        />

        {/* Banner Content */}
        <div className="studio-banner-inner relative z-10 max-w-[1680px] mx-auto px-3.5 sm:px-6 py-4 sm:py-5 lg:py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* RIGHT (RTL Primary Brand Block): Big Logo + App Name + Live Badges */}
            <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
              <div className="relative group shrink-0">
                <div
                  aria-hidden="true"
                  className="absolute -inset-1.5 rounded-[22px] opacity-55 blur-md transition-opacity group-hover:opacity-90"
                  style={{ background: 'var(--panel-header-stripe)' }}
                />
                <BrandMark
                  size="lg"
                  onClick={onOpenBrandShowcase}
                  title="اضغط لعرض اللوجو والبانر بالحجم الكامل وتحميلهما"
                  className="studio-banner-logo relative w-[68px] h-[68px] sm:w-[82px] sm:h-[82px] rounded-[18px] sm:rounded-[22px]"
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <div
                    dir="ltr"
                    className="inline-flex items-center gap-2 text-2xl sm:text-3xl lg:text-[36px] font-black tracking-tight text-white leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                  >
                    <span>ALG</span>
                    <span
                      className="inline-block w-[3px] h-6 sm:h-8 rounded-full"
                      style={{ background: 'var(--accent)' }}
                    />
                    <span style={{ color: 'var(--accent)' }}>PRINT</span>
                  </div>

                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[10.5px] font-black tracking-wider border"
                    style={{
                      background: 'rgba(255,255,255,0.12)',
                      borderColor: 'var(--accent)',
                      color: '#FFFFFF',
                    }}
                  >
                    <Monitor className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                    <span>{isLiveWindows ? 'WINDOWS EXE' : 'DESKTOP STUDIO'}</span>
                  </span>

                  {license.type === 'lifetime' ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-extrabold">
                      مفعّل مدى الحياة
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="trial-upgrade-button tnum"
                      onClick={onOpenLifetimeActivation}
                      title="تفعيل البرنامج مدى الحياة"
                    >
                      <Clock3 size={13} aria-hidden="true" />
                      <span>تجريبي</span>
                      <span>متبقي {trialDays} {trialDays === 1 ? 'يوم' : 'أيام'}</span>
                    </button>
                  )}
                </div>

                <p className="studio-banner-detail mt-1.5 text-[12.5px] sm:text-[14px] font-bold text-slate-100/92 truncate">
                  محطة الطباعة المباشرة السريعة والتجميع الاحترافي (PDF • Word • Excel • PowerPoint • صور)
                </p>

                {/* Status Telemetry Chips */}
                <div className="studio-banner-detail mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10.5px] sm:text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 border border-white/15 text-white backdrop-blur-sm">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isScanningPrinters
                          ? 'bg-amber-400 animate-ping'
                          : activePrinter?.isOnline
                            ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                            : 'bg-rose-400'
                      }`}
                    />
                    <Printer className="w-3 h-3 text-slate-300" />
                    <span className="truncate max-w-[190px] sm:max-w-[260px]">
                      {isScanningPrinters
                        ? 'جاري البحث عن طابعات ويندوز...'
                        : activePrinter
                          ? activePrinter.name
                          : 'لا توجد طابعة محددة'}
                    </span>
                  </span>

                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/35 border border-white/15 text-sky-200 backdrop-blur-sm">
                    <Zap className="w-3 h-3 text-amber-300" />
                    <span>
                      {isLiveWindows
                        ? hasSumatra
                          ? 'محرك SumatraPDF السريع مُفعّل'
                          : 'Windows Spooler المباشر'
                        : 'طباعة فائقة السرعة • معاينة ويب'}
                    </span>
                  </span>

                  <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/55 border border-emerald-400/30 text-emerald-200 backdrop-blur-sm">
                    <WifiOff className="w-3 h-3" />
                    <span>100% أوفلاين</span>
                  </span>
                </div>
              </div>
            </div>

            {/* LEFT (Action Cluster including MAGIC 5-THEME BUTTON + Logo/Banner Preview!) */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* ✨ MAGIC 5-THEME SWITCHER BUTTON */}
              <div className="relative flex items-center" ref={popoverRef}>
                <div className="inline-flex items-stretch magic-theme-btn p-[2px]">
                  <button
                    type="button"
                    onClick={handleMagicShuffle}
                    title="تبديل سحري فوري للثيم التالي (Ctrl+T)"
                    className="h-9 sm:h-10 px-3 sm:px-3.5 rounded-[inherit] flex items-center gap-2 text-[12px] sm:text-[12.5px] font-extrabold text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Wand2
                      className={`w-4 h-4 shrink-0 ${sparkling ? 'animate-sparkle-burst' : ''}`}
                      style={{ color: 'var(--accent)' }}
                    />
                    <span>الزر السحري</span>
                    <span
                      className="hidden sm:inline-block w-2.5 h-2.5 rounded-full border border-white/60"
                      style={{ background: currentTheme.swatch.accent }}
                    />
                  </button>
                  <div className="w-px my-2 bg-white/20" />
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    title="اختر من بين 5 ثيمات احترافية"
                    aria-label="فتح قائمة الثيمات الخمسة"
                    aria-expanded={menuOpen}
                    className="h-9 sm:h-10 px-2.5 rounded-[inherit] flex items-center gap-1 text-[11px] font-bold text-slate-100 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <span className="hidden xl:inline max-w-[92px] truncate">
                      {currentTheme.name}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        menuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {/* 5-Theme Visual Popover Dropdown */}
                {menuOpen && (
                  <div
                    className="fixed sm:absolute left-3 right-3 sm:right-auto sm:left-0 top-[140px] sm:top-[calc(100%+10px)] sm:w-[340px] z-50 studio-panel animate-modal-in shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                  >
                    <div className="studio-panel-header flex items-center justify-between gap-2 py-2.5 px-3.5">
                      <div className="flex items-center gap-2">
                        <Sparkles
                          className="w-4 h-4"
                          style={{ color: 'var(--accent)' }}
                        />
                        <div>
                          <div className="text-[12.5px] font-extrabold leading-tight">
                            اختر مظهر البرنامج (5 ثيمات)
                          </div>
                          <div className="text-[10px] studio-panel-sub">
                            يغيّر الألوان وشكل الأزرار والبارات والأنيميشن
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleMagicShuffle}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                        title="تبديل عشوائي/تالي"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>تالي</span>
                      </button>
                    </div>

                    <div className="p-2.5 space-y-1.5 max-h-[65dvh] overflow-y-auto">
                      {THEMES.map((t) => {
                        const active = t.id === themeId;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              triggerSparkle();
                              onSelectTheme(t.id);
                              setMenuOpen(false);
                            }}
                            className={`w-full p-2.5 text-right flex items-center gap-3 cursor-pointer studio-card ${
                              active ? 'studio-card-active' : 'studio-card-hover'
                            }`}
                          >
                            {/* Mini 3-column live layout thumbnail showing darker header bars! */}
                            <div
                              className="w-16 h-11 rounded-lg p-1 grid grid-cols-3 gap-0.5 shrink-0 border border-black/25 shadow-inner overflow-hidden"
                              style={{ background: t.swatch.canvas }}
                            >
                              {[0, 1, 2].map((col) => (
                                <div
                                  key={col}
                                  className="rounded-[3px] overflow-hidden flex flex-col border border-black/15"
                                  style={{ background: t.swatch.panel }}
                                >
                                  <div
                                    className="h-2.5 w-full"
                                    style={{ background: t.swatch.headerBar }}
                                  />
                                  <div className="flex-1 p-0.5 flex flex-col justify-end">
                                    {col === 1 && (
                                      <div
                                        className="h-1.5 w-full"
                                        style={{
                                          background: t.swatch.accent,
                                          borderRadius: `${Math.min(6, t.buttonRadiusPx / 2)}px`,
                                        }}
                                      />
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className="text-[12.5px] font-extrabold truncate"
                                  style={{ color: 'var(--ink-primary)' }}
                                >
                                  {t.name}
                                </span>
                                {active && (
                                  <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}>
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </span>
                                )}
                              </div>
                              <div
                                className="text-[10.5px] truncate mt-0.5"
                                style={{ color: 'var(--ink-secondary)' }}
                              >
                                {t.tagline}
                              </div>
                              <div className="mt-1 flex items-center gap-1.5">
                                <span
                                  className="inline-block px-1.5 py-[1px] text-[9.5px] font-bold rounded border"
                                  style={{
                                    background: 'var(--input-bg)',
                                    borderColor: 'var(--card-border)',
                                    color: 'var(--ink-muted)',
                                  }}
                                >
                                  {t.styleTag}
                                </span>
                                <span className="text-[9.5px] font-bold" style={{ color: t.swatch.accent }}>
                                  ●
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Brand Showcase (Inspect & Download Logo + Banner) */}
              <button
                type="button"
                onClick={onOpenBrandShowcase}
                title="عرض وتحميل تصميم اللوجو والبانر"
                className="h-10 px-3 rounded-[var(--btn-radius)] bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[12px] font-bold inline-flex items-center gap-1.5 backdrop-blur-sm transition-all cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <span className="hidden sm:inline">اللوجو والبانر</span>
              </button>

              {/* Quick Add Files CTA */}
              <button
                type="button"
                onClick={onAddFiles}
                disabled={importing}
                title="إضافة ملفات للطباعة (Ctrl+O)"
                className="studio-btn-primary h-10 px-3.5 sm:px-4 text-[12px] sm:text-[12.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>إضافة ملفات</span>
              </button>

              <FullscreenButton mode={fullscreenMode} onToggle={onToggleFullscreen} />

              {/* Admin Price Settings (PIN: 1234) */}
              <button
                type="button"
                onClick={onOpenAdmin}
                title="إعدادات أسعار الإدارة (PIN)"
                aria-label="إعدادات أسعار الإدارة"
                className="w-10 h-10 rounded-[var(--btn-radius)] bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-all cursor-pointer"
              >
                <Settings className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>
        </div>

        {/* Subtle glowing lower accent edge */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full opacity-75"
          style={{ background: 'var(--panel-header-stripe)' }}
        />
      </div>
    </header>
  );
};
