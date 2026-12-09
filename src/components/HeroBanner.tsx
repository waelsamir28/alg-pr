import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock3,
  FilePlus2,
  Image as ImageIcon,
  Maximize,
  Minimize,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Wand2,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { FullscreenMode } from '../hooks/useFullscreen';
import type { LicenseState, ThemeId, WindowsPrinter } from '../types/print';
import { THEMES, getThemeMeta } from '../themes/themes';
import { algBannerSrc } from './BrandMark';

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
  onRescanPrinters: () => void;
  onOpenBrandShowcase: () => void;
  onOpenAdmin: () => void;
  onPrintNow: () => void;
  canPrint: boolean;
  queueCount: number;
  importing: boolean;
}

interface ToolbarIconProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

const ToolbarIcon = React.forwardRef<HTMLButtonElement, ToolbarIconProps>(
  ({ label, className = '', children, ...buttonProps }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={`studio-icon-btn ${className}`}
      {...buttonProps}
    >
      {children}
      <span className="studio-icon-tooltip" role="tooltip">
        {label}
      </span>
    </button>
  )
);
ToolbarIcon.displayName = 'ToolbarIcon';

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
  onRescanPrinters,
  onOpenBrandShowcase,
  onOpenAdmin,
  onPrintNow,
  canPrint,
  queueCount,
  importing,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sparkling, setSparkling] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const currentTheme = getThemeMeta(themeId);
  const fullscreenActive = fullscreenMode !== 'windowed';
  const fullscreenLabel =
    fullscreenMode === 'expanded'
      ? 'إنهاء العرض الموسّع (F11)'
      : fullscreenActive
        ? 'الخروج من ملء الشاشة (F11)'
        : 'ملء الشاشة (F11)';
  const FullscreenIcon = fullscreenActive ? Minimize : Maximize;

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
    <header
      className="relative z-30 shrink-0 border-b shadow-[0_10px_32px_rgba(0,0,0,0.34)]"
      style={{ borderColor: 'var(--panel-header-border)' }}
    >
      {/* Clean panoramic banner artwork — the artwork already contains the brand. */}
      <div className="studio-banner-art relative w-full overflow-hidden bg-[#021135]">
        <img
          src={algBannerSrc}
          alt="ALG PRINT — محطة الطباعة المباشرة"
          draggable={false}
          className="block w-full h-auto select-none pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[3px]"
          style={{ background: 'var(--panel-header-stripe)' }}
        />
      </div>

      {/* Thin toolbar: printer, status and all quick actions moved below the banner. */}
      <div className="studio-toolbar relative z-20">
        <div className="max-w-[1680px] mx-auto flex flex-wrap items-center gap-1.5 px-2.5 sm:px-4 py-1.5">
          <div className="flex flex-1 min-w-0 items-center gap-1.5">
            <ToolbarIcon
              label={
                isScanningPrinters
                  ? 'جاري البحث عن طابعات ويندوز...'
                  : activePrinter
                    ? `الطابعة المستخدمة: ${activePrinter.name}`
                    : 'لا توجد طابعة محددة'
              }
              className="cursor-default"
            >
              <Printer className="w-4 h-4" />
              <span
                className={`absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full ${
                  isScanningPrinters
                    ? 'bg-amber-400 animate-ping'
                    : activePrinter?.isOnline
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : 'bg-rose-400'
                }`}
              />
            </ToolbarIcon>

            <ToolbarIcon
              label="إعادة البحث عن الطابعات"
              onClick={onRescanPrinters}
              disabled={isScanningPrinters}
            >
              <RefreshCw
                className={`w-4 h-4 ${isScanningPrinters ? 'animate-spin' : ''}`}
              />
            </ToolbarIcon>

            <span
              className="studio-toolbar-chip hidden sm:inline-flex"
              title={
                isLiveWindows
                  ? hasSumatra
                    ? 'محرك SumatraPDF السريع مُفعّل'
                    : 'Windows Spooler المباشر'
                  : 'طباعة فائقة السرعة • معاينة ويب'
              }
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
            </span>

            <span
              className="studio-toolbar-chip hidden md:inline-flex"
              title="100% أوفلاين"
            >
              <WifiOff className="w-3.5 h-3.5 text-emerald-300" />
            </span>

            {license.type === 'lifetime' ? (
              <span
                className="studio-toolbar-chip"
                title="مفعّل مدى الحياة"
                aria-label="مفعّل مدى الحياة"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              </span>
            ) : (
              <ToolbarIcon
                label={`تفعيل البرنامج مدى الحياة — متبقي ${trialDays} ${
                  trialDays === 1 ? 'يوم' : 'أيام'
                }`}
                onClick={onOpenLifetimeActivation}
                className="relative"
              >
                <Clock3 className="w-4 h-4" />
                <span className="studio-icon-badge tnum">{trialDays}</span>
              </ToolbarIcon>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Magic 5-theme switcher */}
            <div className="relative flex items-center gap-1" ref={popoverRef}>
              <ToolbarIcon
                label="الزر السحري — تبديل الثيم التالي (Ctrl+T)"
                onClick={handleMagicShuffle}
              >
                <Wand2
                  className={`w-4 h-4 ${
                    sparkling ? 'animate-sparkle-burst' : ''
                  }`}
                  style={{ color: 'var(--accent)' }}
                />
              </ToolbarIcon>
              <ToolbarIcon
                label={`اختيار الثيم — الحالي: ${currentTheme.name}`}
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/60"
                  style={{ background: currentTheme.swatch.accent }}
                />
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </ToolbarIcon>

              {menuOpen && (
                <div
                  className="fixed sm:absolute left-3 right-3 sm:right-auto sm:left-0 top-[190px] sm:top-[calc(100%+8px)] sm:w-[340px] z-50 studio-panel animate-modal-in shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                  role="menu"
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
                    {THEMES.map((theme) => {
                      const active = theme.id === themeId;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            triggerSparkle();
                            onSelectTheme(theme.id);
                            setMenuOpen(false);
                          }}
                          className={`w-full p-2.5 text-right flex items-center gap-3 cursor-pointer studio-card ${
                            active ? 'studio-card-active' : 'studio-card-hover'
                          }`}
                        >
                          <div
                            className="w-16 h-11 rounded-lg p-1 grid grid-cols-3 gap-0.5 shrink-0 border border-black/25 shadow-inner overflow-hidden"
                            style={{ background: theme.swatch.canvas }}
                          >
                            {[0, 1, 2].map((col) => (
                              <div
                                key={col}
                                className="rounded-[3px] overflow-hidden flex flex-col border border-black/15"
                                style={{ background: theme.swatch.panel }}
                              >
                                <div
                                  className="h-2.5 w-full"
                                  style={{ background: theme.swatch.headerBar }}
                                />
                                <div className="flex-1 p-0.5 flex flex-col justify-end">
                                  {col === 1 && (
                                    <div
                                      className="h-1.5 w-full"
                                      style={{
                                        background: theme.swatch.accent,
                                        borderRadius: `${Math.min(
                                          6,
                                          theme.buttonRadiusPx / 2
                                        )}px`,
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
                                {theme.name}
                              </span>
                              {active && (
                                <span
                                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                                  style={{
                                    background: 'var(--accent)',
                                    color: 'var(--accent-fg)',
                                  }}
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                              )}
                            </div>
                            <div
                              className="text-[10.5px] truncate mt-0.5"
                              style={{ color: 'var(--ink-secondary)' }}
                            >
                              {theme.tagline}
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
                                {theme.styleTag}
                              </span>
                              <span
                                className="text-[9.5px] font-bold"
                                style={{ color: theme.swatch.accent }}
                              >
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

            <ToolbarIcon
              label="عرض البانر والهوية"
              onClick={onOpenBrandShowcase}
            >
              <ImageIcon className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon
              label={importing ? 'جاري إضافة الملفات...' : 'إضافة ملفات للطباعة (Ctrl+O)'}
              onClick={onAddFiles}
              disabled={importing}
            >
              <FilePlus2 className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon label={fullscreenLabel} onClick={onToggleFullscreen}>
              <FullscreenIcon className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon label="إعدادات أسعار الإدارة" onClick={onOpenAdmin}>
              <Settings className="w-4 h-4" />
            </ToolbarIcon>

            <span className="print-cta-wrap relative inline-flex shrink-0">
              <button
                type="button"
                disabled={!canPrint}
                onClick={onPrintNow}
                aria-label="معالجة وطباعة كل الطابور الآن (Ctrl+P)"
                className="print-cta w-9 h-9 sm:w-10 sm:h-10 rounded-[var(--btn-radius)] inline-flex items-center justify-center cursor-pointer"
              >
                <Printer className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                {queueCount > 0 && (
                  <span className="print-cta-count tnum">
                    {queueCount > 99 ? '99+' : queueCount}
                  </span>
                )}
              </button>
              <span className="studio-icon-tooltip" role="tooltip">
                معالجة وطباعة الآن{queueCount > 1 ? ` (${queueCount})` : ''}
              </span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};