import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ExternalLink,
  FilePlus2,
  History,
  Image as ImageIcon,
  Loader2,
  Maximize,
  Minimize,
  PanelTopClose,
  PanelTopOpen,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Wand2,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { FullscreenMode } from '../hooks/useFullscreen';
import type {
  LicenseState,
  ThemeId,
  WindowsPrinter,
} from '../types/print';
import type {
  ResolvedBannerVariant,
  ShortcutMap,
  TooltipLanguage,
  WorkspacePreferences,
} from '../types/preferences';
import { THEMES, getThemeMeta } from '../themes/themes';
import { shortcutLabel } from '../utils/preferences';
import { BannerArtwork } from './BannerArtwork';

export type PrintButtonPhase = 'ready' | 'preparing' | 'printing' | 'completed';

interface PrintSummary {
  fileCount: number;
  pageCount: number;
  costLabel: string;
}

interface BannerProgress {
  active: boolean;
  percent: number;
  label: string;
  phase: 'preparing' | 'printing' | 'completed';
}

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
  printers: WindowsPrinter[];
  selectedPrinterName: string;
  onSelectPrinter: (name: string) => void;
  isLiveWindows: boolean;
  hasSumatra: boolean;
  isScanningPrinters: boolean;
  preferences: WorkspacePreferences;
  resolvedBanner: ResolvedBannerVariant;
  onToggleBanner: () => void;
  onOpenWorkspaceSettings: () => void;
  onAddFiles: () => void;
  onRescanPrinters: () => void;
  onOpenDriverProps: () => void;
  onOpenWindowsQueue: () => void;
  onOpenBrandShowcase: () => void;
  onOpenAdmin: () => void;
  onPrintNow: () => void;
  onOpenPrintMonitor: () => void;
  onReprintLast: () => void;
  canReprint: boolean;
  canPrint: boolean;
  queueCount: number;
  importing: boolean;
  printPhase: PrintButtonPhase;
  printSummary: PrintSummary;
  progress: BannerProgress;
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
      <span className="studio-icon-tooltip" role="tooltip" dir="auto">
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
  printers,
  selectedPrinterName,
  onSelectPrinter,
  isLiveWindows,
  hasSumatra,
  isScanningPrinters,
  preferences,
  resolvedBanner,
  onToggleBanner,
  onOpenWorkspaceSettings,
  onAddFiles,
  onRescanPrinters,
  onOpenDriverProps,
  onOpenWindowsQueue,
  onOpenBrandShowcase,
  onOpenAdmin,
  onPrintNow,
  onOpenPrintMonitor,
  onReprintLast,
  canReprint,
  canPrint,
  queueCount,
  importing,
  printPhase,
  printSummary,
  progress,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [printerMenuOpen, setPrinterMenuOpen] = useState(false);
  const [sparkling, setSparkling] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const printerMenuRef = useRef<HTMLDivElement | null>(null);

  const tooltipLanguage: TooltipLanguage = preferences.tooltipLanguage;
  const tr = (ar: string, en: string) => (tooltipLanguage === 'en' ? en : ar);
  const currentTheme = getThemeMeta(themeId);
  const fullscreenActive = fullscreenMode !== 'windowed';
  const fullscreenLabel =
    fullscreenMode === 'expanded'
      ? tr('إنهاء العرض الموسّع (F11)', 'Exit expanded workspace (F11)')
      : fullscreenActive
        ? tr('الخروج من ملء الشاشة (F11)', 'Exit full screen (F11)')
        : tr('ملء الشاشة (F11)', 'Full screen (F11)');
  const FullscreenIcon = fullscreenActive ? Minimize : Maximize;
  const shortcuts: ShortcutMap = preferences.shortcuts;

  useEffect(() => {
    if (!menuOpen && !printerMenuOpen) return;
    const onOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuOpen && popoverRef.current && !popoverRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (
        printerMenuOpen &&
        printerMenuRef.current &&
        !printerMenuRef.current.contains(target)
      ) {
        setPrinterMenuOpen(false);
      }
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setPrinterMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen, printerMenuOpen]);

  const triggerSparkle = () => {
    setSparkling(false);
    requestAnimationFrame(() => setSparkling(true));
    window.setTimeout(() => setSparkling(false), 560);
  };

  const handleMagicShuffle = () => {
    triggerSparkle();
    onCycleTheme();
  };

  const printerWarning = useMemo(() => {
    if (!activePrinter) return null;
    if (activePrinter.status === 'paper-out') {
      return {
        kind: 'danger' as const,
        title: tr('نفاد الورق في الطابعة', 'Printer is out of paper'),
        detail: tr(
          `${activePrinter.displayName} — أعد تعبئة الدرج ثم أعد الفحص.`,
          `${activePrinter.displayName} — refill the tray, then rescan.`
        ),
      };
    }
    if (!activePrinter.isOnline || activePrinter.status === 'offline') {
      return {
        kind: 'warn' as const,
        title: tr('الطابعة غير متصلة', 'Printer is offline'),
        detail: tr(
          `${activePrinter.displayName} — تحقق من الكابل أو الشبكة أو اختر طابعة أخرى.`,
          `${activePrinter.displayName} — check cable/network or choose another printer.`
        ),
      };
    }
    if (activePrinter.status === 'error' || activePrinter.status === 'paused') {
      return {
        kind: 'danger' as const,
        title:
          activePrinter.status === 'paused'
            ? tr('الطابعة متوقفة مؤقتاً', 'Printer is paused')
            : tr('الطابعة تحتاج إلى تدخل', 'Printer needs attention'),
        detail: activePrinter.statusLabel,
      };
    }
    return null;
  }, [activePrinter, tooltipLanguage]);

  const phaseLabel =
    printPhase === 'preparing'
      ? tr('جاري تجهيز الصفحات...', 'Preparing pages...')
      : printPhase === 'printing'
        ? tr('جاري الطباعة...', 'Printing...')
        : printPhase === 'completed'
          ? tr('اكتملت الطباعة', 'Print completed')
          : tr('معالجة وطباعة الآن', 'Process & print now');

  const printDetails = `${tr('الملفات', 'Files')}: ${printSummary.fileCount} • ${tr(
    'الصفحات',
    'Pages'
  )}: ${printSummary.pageCount} • ${tr('التكلفة التقديرية', 'Estimated cost')}: ${
    printSummary.costLabel
  }`;
  const printTooltip = `${phaseLabel} (${shortcutLabel(
    shortcuts.print
  )}) — ${printDetails}`;

  return (
    <header
      className="relative z-30 shrink-0 border-b shadow-[0_10px_32px_rgba(0,0,0,0.34)]"
      style={{ borderColor: 'var(--panel-header-border)' }}
    >
      {!preferences.bannerHidden && (
        <BannerArtwork resolvedVariant={resolvedBanner} themeId={themeId} />
      )}

      {/* Thin toolbar: printer, status and all quick actions moved below the banner. */}
      <div className="studio-toolbar relative z-20">
        <div className="max-w-[1680px] mx-auto flex flex-wrap items-center gap-1.5 px-2.5 sm:px-4 py-1.5">
          <div className="flex flex-1 min-w-0 items-center gap-1.5">
            <div className="relative" ref={printerMenuRef}>
              <ToolbarIcon
                label={
                  isScanningPrinters
                    ? tr('جاري البحث عن طابعات ويندوز...', 'Scanning Windows printers...')
                    : activePrinter
                      ? tr(
                          `اختيار الطابعة — الحالية: ${activePrinter.name}`,
                          `Choose printer — current: ${activePrinter.name}`
                        )
                      : tr('اختيار طابعة', 'Choose a printer')
                }
                onClick={() => setPrinterMenuOpen((open) => !open)}
                aria-expanded={printerMenuOpen}
                aria-haspopup="menu"
                className={
                  preferences.showPrinterName
                    ? 'studio-printer-trigger'
                    : undefined
                }
              >
                <Printer className="w-4 h-4 shrink-0" />
                {preferences.showPrinterName && (
                  <span className="hidden xl:inline max-w-[150px] truncate text-[10px] font-extrabold">
                    {activePrinter?.name ?? tr('اختر طابعة', 'Choose printer')}
                  </span>
                )}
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

              {printerMenuOpen && (
                <div
                  className="fixed sm:absolute left-3 right-3 sm:right-auto sm:left-0 top-[104px] sm:top-[calc(100%+8px)] sm:w-[350px] z-50 studio-panel animate-modal-in shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                  role="menu"
                >
                  <div className="studio-panel-header flex items-center justify-between gap-2 py-2.5 px-3.5">
                    <div>
                      <div className="text-[12px] font-extrabold">
                        {tr('اختيار سريع للطابعة', 'Quick printer selection')}
                      </div>
                      <div className="text-[9.5px] studio-panel-sub">
                        {tr(
                          'اختر الطابعة الافتراضية لكل أمر جديد',
                          'Choose the default printer for new jobs'
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onRescanPrinters}
                      disabled={isScanningPrinters}
                      className="h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isScanningPrinters ? 'animate-spin' : ''}`}
                      />
                      {tr('فحص', 'Rescan')}
                    </button>
                  </div>
                  <div className="p-2 space-y-1.5 max-h-[52dvh] overflow-y-auto">
                    {printers.length === 0 ? (
                      <div className="p-4 text-center text-[11px] studio-panel-sub">
                        {isScanningPrinters
                          ? tr('جاري البحث...', 'Scanning...')
                          : tr('لا توجد طابعات متاحة', 'No printers available')}
                      </div>
                    ) : (
                      printers.map((printer) => {
                        const active = printer.name === selectedPrinterName;
                        return (
                          <button
                            key={printer.name}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active}
                            onClick={() => {
                              onSelectPrinter(printer.name);
                              setPrinterMenuOpen(false);
                            }}
                            className={`w-full p-2.5 text-right flex items-center gap-2.5 cursor-pointer studio-card ${
                              active ? 'studio-card-active' : 'studio-card-hover'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                printer.isOnline ? 'bg-emerald-400' : 'bg-rose-400'
                              }`}
                            />
                            <span className="flex-1 min-w-0">
                              <span className="flex items-center gap-1">
                                {printer.isDefault && (
                                  <Star
                                    className="w-3 h-3 fill-current shrink-0"
                                    style={{ color: 'var(--accent)' }}
                                  />
                                )}
                                <span
                                  className="text-[11px] font-extrabold truncate"
                                  style={{ color: 'var(--ink-primary)' }}
                                >
                                  {printer.name}
                                </span>
                              </span>
                              <span
                                className="block text-[9.5px] mt-0.5"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                {printer.statusLabel}
                              </span>
                            </span>
                            {active && (
                              <Check
                                className="w-4 h-4 shrink-0"
                                style={{ color: 'var(--accent)' }}
                              />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 p-2 border-t" style={{ borderColor: 'var(--panel-border)' }}>
                    <button
                      type="button"
                      onClick={onOpenDriverProps}
                      className="studio-btn-secondary h-8 px-2 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      {tr('خصائص التعريف', 'Driver properties')}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenWindowsQueue}
                      className="studio-btn-secondary h-8 px-2 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {tr('طابور الويندوز', 'Windows queue')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <ToolbarIcon
              label={tr('إعادة البحث عن الطابعات', 'Rescan for printers')}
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
                    ? tr('محرك SumatraPDF السريع مُفعّل', 'SumatraPDF fast engine enabled')
                    : tr('Windows Spooler المباشر', 'Native Windows Spooler')
                  : tr('طباعة فائقة السرعة • معاينة ويب', 'Fast printing • Web preview')
              }
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
            </span>

            <span
              className="studio-toolbar-chip hidden md:inline-flex"
              title={tr('100% أوفلاين', '100% offline')}
            >
              <WifiOff className="w-3.5 h-3.5 text-emerald-300" />
            </span>

            {license.type === 'lifetime' ? (
              <span
                className="studio-toolbar-chip"
                title={tr('مفعّل مدى الحياة', 'Lifetime activated')}
                aria-label={tr('مفعّل مدى الحياة', 'Lifetime activated')}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              </span>
            ) : (
              <ToolbarIcon
                label={tr(
                  `تفعيل البرنامج مدى الحياة — متبقي ${trialDays} ${trialDays === 1 ? 'يوم' : 'أيام'}`,
                  `Activate lifetime — ${trialDays} day(s) remaining`
                )}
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
                label={tr(
                  `الزر السحري — تبديل الثيم التالي (${shortcutLabel(shortcuts.cycleTheme)})`,
                  `Magic button — next theme (${shortcutLabel(shortcuts.cycleTheme)})`
                )}
                onClick={handleMagicShuffle}
              >
                <Wand2
                  className={`w-4 h-4 ${sparkling ? 'animate-sparkle-burst' : ''}`}
                  style={{ color: 'var(--accent)' }}
                />
              </ToolbarIcon>
              <ToolbarIcon
                label={tr(
                  `اختيار الثيم — الحالي: ${currentTheme.name}`,
                  `Choose theme — current: ${currentTheme.englishName}`
                )}
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/60"
                  style={{ background: currentTheme.swatch.accent }}
                />
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
                />
              </ToolbarIcon>

              {menuOpen && (
                <div
                  className="fixed sm:absolute left-3 right-3 sm:right-auto sm:left-0 top-[104px] sm:top-[calc(100%+8px)] sm:w-[340px] z-50 studio-panel animate-modal-in shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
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
                          {tr('اختر مظهر البرنامج (5 ثيمات)', 'Choose appearance (5 themes)')}
                        </div>
                        <div className="text-[10px] studio-panel-sub">
                          {tr(
                            'يغيّر الألوان وشكل الأزرار والبارات والأنيميشن',
                            'Changes colors, buttons, bars and motion'
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleMagicShuffle}
                      className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                      title={tr('تبديل عشوائي/تالي', 'Next theme')}
                    >
                      <Shuffle className="w-3 h-3" />
                      <span>{tr('تالي', 'Next')}</span>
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
                                        borderRadius: `${Math.min(6, theme.buttonRadiusPx / 2)}px`,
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
                                {tooltipLanguage === 'en'
                                  ? theme.englishName
                                  : theme.name}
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
              label={
                preferences.bannerHidden
                  ? tr(
                      `إظهار البانر (${shortcutLabel(shortcuts.toggleBanner)})`,
                      `Show banner (${shortcutLabel(shortcuts.toggleBanner)})`
                    )
                  : tr(
                      `إخفاء البانر وتوسيع مساحة العمل (${shortcutLabel(shortcuts.toggleBanner)})`,
                      `Hide banner and expand workspace (${shortcutLabel(shortcuts.toggleBanner)})`
                    )
              }
              onClick={onToggleBanner}
            >
              {preferences.bannerHidden ? (
                <PanelTopOpen className="w-4 h-4" />
              ) : (
                <PanelTopClose className="w-4 h-4" />
              )}
            </ToolbarIcon>

            <ToolbarIcon
              label={tr(
                'تخصيص المظهر والاختصارات والإتاحة',
                'Customize appearance, shortcuts & accessibility'
              )}
              onClick={onOpenWorkspaceSettings}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon
              label={tr('عرض البانر والهوية', 'View banner and brand identity')}
              onClick={onOpenBrandShowcase}
            >
              <ImageIcon className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon
              label={
                importing
                  ? tr('جاري إضافة الملفات...', 'Adding files...')
                  : tr(
                      `إضافة ملفات للطباعة (${shortcutLabel(shortcuts.addFiles)})`,
                      `Add files to print (${shortcutLabel(shortcuts.addFiles)})`
                    )
              }
              onClick={onAddFiles}
              disabled={importing}
            >
              <FilePlus2 className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon
              label={
                canReprint
                  ? tr(
                      `إعادة طباعة آخر أمر بإعداداته (${shortcutLabel(shortcuts.reprintLast)})`,
                      `Reprint last job with its settings (${shortcutLabel(shortcuts.reprintLast)})`
                    )
                  : tr('لا يوجد أمر سابق لإعادة طباعته', 'No previous job to reprint')
              }
              onClick={onReprintLast}
              disabled={!canReprint}
            >
              <History className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon label={fullscreenLabel} onClick={onToggleFullscreen}>
              <FullscreenIcon className="w-4 h-4" />
            </ToolbarIcon>

            <ToolbarIcon
              label={tr('إعدادات أسعار الإدارة', 'Admin price settings')}
              onClick={onOpenAdmin}
            >
              <Settings className="w-4 h-4" />
            </ToolbarIcon>

            <span className="print-cta-wrap relative inline-flex shrink-0">
              <button
                type="button"
                disabled={!canPrint && printPhase === 'ready'}
                onClick={() => {
                  if (
                    printPhase === 'printing' ||
                    printPhase === 'preparing' ||
                    (printPhase === 'completed' && queueCount === 0)
                  ) {
                    onOpenPrintMonitor();
                  } else {
                    onPrintNow();
                  }
                }}
                aria-label={printTooltip}
                className={`print-cta print-cta-${printPhase} w-9 h-9 sm:w-10 sm:h-10 rounded-[var(--btn-radius)] inline-flex items-center justify-center cursor-pointer`}
              >
                {printPhase === 'preparing' ? (
                  <Loader2 className="w-4 h-4 sm:w-[18px] sm:h-[18px] animate-spin shrink-0" />
                ) : printPhase === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                ) : (
                  <Printer
                    className={`w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 ${
                      printPhase === 'printing' ? 'animate-pulse' : ''
                    }`}
                  />
                )}
                {queueCount > 0 && printPhase === 'ready' && (
                  <span className="print-cta-count tnum">
                    {queueCount > 99 ? '99+' : queueCount}
                  </span>
                )}
              </button>
              <span className="studio-icon-tooltip" role="tooltip" dir="auto">
                <strong>{phaseLabel}</strong>
                <br />
                {printDetails}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Clear hardware warnings with a one-click recovery action. */}
      {printerWarning && (
        <div
          className={`printer-warning printer-warning-${printerWarning.kind}`}
          role="alert"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <strong>{printerWarning.title}</strong>
            <span>{printerWarning.detail}</span>
          </div>
          <button
            type="button"
            onClick={() => setPrinterMenuOpen(true)}
            className="printer-warning-action"
          >
            {tr('اختيار طابعة', 'Choose printer')}
          </button>
          <button
            type="button"
            onClick={onRescanPrinters}
            className="printer-warning-action"
            disabled={isScanningPrinters}
          >
            {isScanningPrinters
              ? tr('جاري الفحص...', 'Scanning...')
              : tr('إعادة الفحص', 'Rescan')}
          </button>
        </div>
      )}

      {/* Thin live preparation/printing progress directly below the toolbar. */}
      {progress.active && (
        <div
          className={`toolbar-progress toolbar-progress-${progress.phase}`}
          role="progressbar"
          aria-label={progress.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress.percent)}
        >
          <div
            className="toolbar-progress-fill"
            style={{ width: `${Math.max(2, Math.min(100, progress.percent))}%` }}
          />
          <span className="sr-only">{progress.label}</span>
        </div>
      )}
    </header>
  );
};

export default HeroBanner;