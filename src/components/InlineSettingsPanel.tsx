import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  FilePlus2,
  Hash,
  Layers,
  Leaf,
  Minus,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_PRINT_SETTINGS,
  type DuplexMode,
  type LayoutMode,
  type PageRangeMode,
  type PaperSize,
  type PricingConfig,
  type PrintQuality,
  type PrintSettings,
  type QueueItem,
  type ScaleMode,
  type WindowsPrinter,
} from '../types/print';
import { buildSheetPlan, parsePageRange } from '../engine/pdfImposition';
import { DEFAULT_GENERIC_TRAYS } from '../engine/windowsPrinters';
import type { TooltipLanguage } from '../types/preferences';
import { calculateItemCost, formatMoney } from '../utils/pricing';
import { normalizeDigits } from '../utils/security';

interface InlineSettingsPanelProps {
  item: QueueItem | null;
  printers: WindowsPrinter[];
  globalPrinterName: string;
  pricing: PricingConfig;
  onUpdate: (patch: Partial<PrintSettings>) => void;
  onPrintSingleItem: (item: QueueItem) => void;
  onAddFiles: () => void;
  onApplyQuickPreset?: (presetId: string) => void;
  tooltipLanguage?: TooltipLanguage;
}

const LayoutThumbSvg: React.FC<{ mode: LayoutMode; active: boolean }> = ({
  mode,
  active,
}) => {
  const stroke = active ? 'currentColor' : 'var(--ink-muted)';
  const fill = active ? 'rgba(255,255,255,0.28)' : 'var(--accent-soft)';

  if (mode === '1-up') {
    return (
      <svg width="26" height="32" viewBox="0 0 34 42" fill="none">
        <rect
          x="3"
          y="2"
          width="28"
          height="38"
          rx="3"
          fill="transparent"
          stroke={stroke}
          strokeWidth="2"
        />
        <rect x="7.5" y="7.5" width="19" height="27" rx="1.5" fill={fill} />
        <text
          x="17"
          y="25"
          textAnchor="middle"
          fill={stroke}
          fontSize="12"
          fontWeight="900"
        >
          1
        </text>
      </svg>
    );
  }
  if (mode === '2-up') {
    return (
      <svg width="34" height="26" viewBox="0 0 44 34" fill="none">
        <rect
          x="2"
          y="3"
          width="40"
          height="28"
          rx="3"
          fill="transparent"
          stroke={stroke}
          strokeWidth="2"
        />
        <rect x="5.5" y="7" width="15" height="20" rx="1.5" fill={fill} />
        <rect x="23.5" y="7" width="15" height="20" rx="1.5" fill={fill} />
        <text x="13" y="20.5" textAnchor="middle" fill={stroke} fontSize="10" fontWeight="900">
          2
        </text>
        <text x="31" y="20.5" textAnchor="middle" fill={stroke} fontSize="10" fontWeight="900">
          1
        </text>
      </svg>
    );
  }
  if (mode === '4-up') {
    return (
      <svg width="28" height="32" viewBox="0 0 36 42" fill="none">
        <rect
          x="3"
          y="2"
          width="30"
          height="38"
          rx="3"
          fill="transparent"
          stroke={stroke}
          strokeWidth="2"
        />
        <rect x="6.5" y="6" width="10" height="13.5" rx="1.2" fill={fill} />
        <rect x="19.5" y="6" width="10" height="13.5" rx="1.2" fill={fill} />
        <rect x="6.5" y="22.5" width="10" height="13.5" rx="1.2" fill={fill} />
        <rect x="19.5" y="22.5" width="10" height="13.5" rx="1.2" fill={fill} />
      </svg>
    );
  }
  return (
    <svg width="36" height="26" viewBox="0 0 46 34" fill="none">
      <rect
        x="2"
        y="3"
        width="42"
        height="28"
        rx="3"
        fill="transparent"
        stroke={stroke}
        strokeWidth="2"
      />
      <rect x="5.5" y="6.5" width="16" height="21" rx="1.2" fill={fill} />
      <rect x="24.5" y="6.5" width="16" height="21" rx="1.2" fill={fill} />
      <line
        x1="23"
        y1="3"
        x2="23"
        y2="31"
        stroke={stroke}
        strokeWidth="1.8"
        strokeDasharray="2.5 2"
      />
      <text x="13.5" y="20" textAnchor="middle" fill={stroke} fontSize="9" fontWeight="900">
        1
      </text>
      <text x="32.5" y="20" textAnchor="middle" fill={stroke} fontSize="9" fontWeight="900">
        N
      </text>
    </svg>
  );
};

export const InlineSettingsPanel: React.FC<InlineSettingsPanelProps> = ({
  item,
  printers,
  globalPrinterName,
  pricing,
  onUpdate,
  onPrintSingleItem,
  onAddFiles,
  onApplyQuickPreset,
  tooltipLanguage = 'ar',
}) => {
  const tr = (ar: string, en: string) =>
    tooltipLanguage === 'en' ? en : ar;
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [fromPage, setFromPage] = useState('1');
  const [toPage, setToPage] = useState('');

  const effectivePrinter = useMemo(() => {
    const targetName = item?.settings.printerOverride || globalPrinterName;
    return (
      printers.find((p) => p.name === targetName) ??
      printers.find((p) => p.isDefault) ??
      printers[0] ??
      null
    );
  }, [item?.settings.printerOverride, globalPrinterName, printers]);

  const availableTrays = effectivePrinter?.trays?.length
    ? effectivePrinter.trays
    : DEFAULT_GENERIC_TRAYS;

  const rangeInfo = useMemo(
    () =>
      item
        ? parsePageRange(
            item.totalPages,
            item.settings.pageRangeMode,
            item.settings.customRange
          )
        : null,
    [item]
  );

  const plan = useMemo(
    () => (item ? buildSheetPlan(item.totalPages, item.settings) : null),
    [item]
  );

  const cost = useMemo(
    () => (item ? calculateItemCost(item, pricing) : null),
    [item, pricing]
  );

  if (!item || !rangeInfo || !plan || !cost) {
    return (
      <section className="studio-panel lg:h-full">
        <div className="studio-panel-header flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[12px] font-black shrink-0 tnum"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            2
          </span>
          <div>
            <h2 className="text-[13px] font-extrabold leading-tight">
              إعدادات الطباعة والتجميع
            </h2>
            <p className="text-[10px] studio-panel-sub">
              إعدادات مستقلة لكل ملف داخل الطابور
            </p>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center border"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent)',
            }}
          >
            <SlidersHorizontal className="w-7 h-7" />
          </div>
          <h3
            className="text-[14px] font-extrabold"
            style={{ color: 'var(--ink-primary)' }}
          >
            أضف ملفاً لتخصيص إعدادات طباعته
          </h3>
          <p
            className="text-[11.5px] max-w-xs leading-relaxed"
            style={{ color: 'var(--ink-muted)' }}
          >
            يمكنك ضبط الألوان، الدرج، نطاق الصفحات، وجه/وجهين، نظام البوكليت العربي
            والإنجليزي، العلامة المائية، الترقيم، والنسخ لكل ملف بشكل مستقل تماماً.
          </p>
          <button
            type="button"
            onClick={onAddFiles}
            className="studio-btn-primary h-9 px-5 text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>إضافة ملف الآن</span>
          </button>
        </div>
      </section>
    );
  }

  const s = item.settings;
  const effectiveDuplex: DuplexMode =
    s.layout === 'booklet' && s.duplex === 'simplex' ? 'duplex-short' : s.duplex;

  const handleLayoutChange = (nextLayout: LayoutMode) => {
    if (nextLayout === 'booklet') {
      onUpdate({
        layout: 'booklet',
        orientation: 'landscape',
        duplex: s.duplex === 'simplex' ? 'duplex-short' : s.duplex,
        drawGuides: true,
      });
    } else if (nextLayout === '2-up') {
      const srcPortrait = item.firstPageHeight >= item.firstPageWidth;
      onUpdate({
        layout: '2-up',
        orientation: srcPortrait ? 'landscape' : 'portrait',
        rotateBackSide180: false,
      });
    } else if (nextLayout === '4-up') {
      const srcLandscape = item.firstPageWidth > item.firstPageHeight * 1.1;
      onUpdate({
        layout: '4-up',
        orientation: srcLandscape ? 'landscape' : 'portrait',
        rotateBackSide180: false,
      });
    } else {
      const srcLandscape = item.firstPageWidth > item.firstPageHeight * 1.1;
      onUpdate({
        layout: '1-up',
        orientation: srcLandscape ? 'landscape' : 'portrait',
        rotateBackSide180: false,
      });
    }
  };

  const applyPreset = (
    preset: 'standard' | 'eco' | 'booklet-ar' | 'booklet-en' | 'slides' | 'color-pro'
  ) => {
    if (preset === 'standard') {
      onUpdate({
        layout: '1-up',
        paperSize: 'A4',
        orientation: item.firstPageWidth > item.firstPageHeight * 1.1 ? 'landscape' : 'portrait',
        duplex: 'simplex',
        color: 'bw',
        drawGuides: false,
        marginPt: 10,
        quality: 'normal',
        rotateBackSide180: false,
      });
    } else if (preset === 'eco') {
      onUpdate({
        layout: '2-up',
        paperSize: 'A4',
        orientation: 'landscape',
        duplex: 'duplex-short',
        color: 'bw',
        drawGuides: true,
        marginPt: 4,
        quality: 'draft',
      });
    } else if (preset === 'booklet-ar') {
      onUpdate({
        layout: 'booklet',
        bindingDirection: 'rtl',
        paperSize: 'A4',
        orientation: 'landscape',
        duplex: 'duplex-short',
        drawGuides: true,
        marginPt: 8,
      });
    } else if (preset === 'booklet-en') {
      onUpdate({
        layout: 'booklet',
        bindingDirection: 'ltr',
        paperSize: 'A4',
        orientation: 'landscape',
        duplex: 'duplex-short',
        drawGuides: true,
        marginPt: 8,
      });
    } else if (preset === 'slides') {
      onUpdate({
        layout: '4-up',
        paperSize: 'A4',
        orientation: 'landscape',
        duplex: 'duplex-short',
        drawGuides: true,
        marginPt: 8,
      });
    } else {
      onUpdate({
        layout: '1-up',
        paperSize: 'A4',
        duplex: 'simplex',
        color: 'color',
        forceRasterGrayscale: false,
        quality: 'high',
        marginPt: 4,
      });
    }
  };

  const applyFromToRange = () => {
    const start = Math.max(
      1,
      Math.min(item.totalPages, parseInt(normalizeDigits(fromPage) || '1', 10) || 1)
    );
    const end = Math.max(
      1,
      Math.min(
        item.totalPages,
        parseInt(normalizeDigits(toPage) || String(item.totalPages), 10) ||
          item.totalPages
      )
    );
    onUpdate({
      pageRangeMode: 'custom',
      customRange: start === end ? `${start}` : `${start}-${end}`,
    });
  };

  const firstFront = plan.sidesPerCopy[0];
  const firstBack = plan.sidesPerCopy[1];

  return (
    <section className="studio-panel lg:h-full">
      {/* DISTINCT DARKER TOP BAR */}
      <div className="studio-panel-header flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[12px] font-black shrink-0 tnum"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            2
          </span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-extrabold leading-tight truncate">
              إعدادات الملف والتجميع
            </h2>
            <p className="text-[10px] studio-panel-sub truncate" title={item.name}>
              خاص بـ: <strong className="text-white">{item.name}</strong> (
              <span className="tnum">{item.totalPages}</span> ص)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdate({
              ...DEFAULT_PRINT_SETTINGS,
              orientation:
                item.firstPageWidth > item.firstPageHeight * 1.1
                  ? 'landscape'
                  : 'portrait',
            })
          }
          title={tr('إعادة إعدادات هذا الملف للافتراضي', 'Reset this file to default settings')}
          className="h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>افتراضي</span>
        </button>
      </div>

      {/* SCROLLABLE SETTINGS BODY */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {/* 0. Quick 1-Click Presets */}
        <div className="studio-card p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold" style={{ color: 'var(--ink-secondary)' }}>
            <Sparkles className="w-3 h-3" style={{ color: 'var(--accent)' }} />
            <span>بروفايلات سريعة (ضغطة واحدة):</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 pb-1">
            {[
              { id: 'quick-booklet', label: 'بوكليت فوري' },
              { id: 'quick-duplex', label: 'وجهين فوري' },
              { id: 'quick-4up', label: '4 صفحات/ورقة' },
              { id: 'quick-mono', label: 'أبيض وأسود' },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={!onApplyQuickPreset}
                onClick={() => onApplyQuickPreset?.(preset.id)}
                className="studio-btn-primary h-7 px-1.5 text-[9.5px] font-black cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'standard', label: 'قياسي A4' },
              { id: 'eco', label: 'اقتصادي 2×وجهين' },
              { id: 'booklet-ar', label: 'بوكليت عربي' },
              { id: 'booklet-en', label: 'بوكليت إنجليزي' },
              { id: 'slides', label: 'شرائح 4×1' },
              { id: 'color-pro', label: 'ألوان فاخر' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  applyPreset(
                    p.id as
                      | 'standard'
                      | 'eco'
                      | 'booklet-ar'
                      | 'booklet-en'
                      | 'slides'
                      | 'color-pro'
                  )
                }
                className="studio-btn-secondary h-6 px-2 text-[10px] font-bold cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Color, Copies & Real Paper Tray */}
        <div className="studio-card p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Color Mode */}
            <div>
              <div
                className="text-[11px] font-extrabold mb-1.5 flex items-center justify-between"
                style={{ color: 'var(--ink-primary)' }}
              >
                <span className="inline-flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  <span>الألوان</span>
                </span>
                {effectivePrinter && !effectivePrinter.supportsColor && s.color === 'color' && (
                  <span className="text-[9px] text-amber-400 font-bold">
                    طابعة أسود
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdate({ color: 'bw' })}
                  className={`h-9 px-2 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer studio-opt ${
                    s.color === 'bw' ? 'studio-opt-active' : ''
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-slate-900 to-slate-300 border border-white/50" />
                  <span>أبيض وأسود</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ color: 'color', forceRasterGrayscale: false })
                  }
                  className={`h-9 px-2 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer studio-opt ${
                    s.color === 'color' ? 'studio-opt-active' : ''
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/50"
                    style={{
                      background:
                        'conic-gradient(#06B6D4, #EC4899, #F59E0B, #10B981, #06B6D4)',
                    }}
                  />
                  <span>ألوان</span>
                </button>
              </div>
            </div>

            {/* Copies Stepper */}
            <div>
              <div
                className="text-[11px] font-extrabold mb-1.5"
                style={{ color: 'var(--ink-primary)' }}
              >
                عدد النسخ
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={s.copies <= 1}
                  onClick={() =>
                    onUpdate({ copies: Math.max(1, (s.copies || 1) - 1) })
                  }
                  className="studio-btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
                  aria-label={tr('تقليل النسخ', 'Decrease copies')}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={String(s.copies)}
                  onChange={(e) => {
                    const clean = normalizeDigits(e.target.value).replace(/\D/g, '');
                    onUpdate({
                      copies: clean
                        ? Math.max(1, Math.min(999, parseInt(clean, 10)))
                        : 1,
                    });
                  }}
                  aria-label={tr('عدد النسخ', 'Number of copies')}
                  className="studio-input flex-1 min-w-0 h-9 text-center text-[14px] font-black tnum"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ copies: Math.min(999, (s.copies || 1) + 1) })
                  }
                  className="studio-btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
                  aria-label={tr('زيادة النسخ', 'Increase copies')}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Copies Chips */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-bold ml-1" style={{ color: 'var(--ink-muted)' }}>
              سريع:
            </span>
            {[1, 2, 5, 10, 20, 50].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onUpdate({ copies: n })}
                className={`h-5 px-2 text-[10px] font-extrabold tnum cursor-pointer studio-opt ${
                  s.copies === n ? 'studio-opt-active' : ''
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          {/* Dynamic Paper Tray Selector */}
          <div className="pt-1 border-t" style={{ borderColor: 'var(--card-border)' }}>
            <label
              htmlFor="inline-tray-select"
              className="flex items-center justify-between text-[11px] font-extrabold mb-1"
              style={{ color: 'var(--ink-primary)' }}
            >
              <span className="inline-flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>اختيار الدرج (Paper Tray)</span>
              </span>
              <span className="text-[9.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                {availableTrays.length} متاح
              </span>
            </label>
            <select
              id="inline-tray-select"
              value={s.tray}
              onChange={(e) => onUpdate({ tray: e.target.value })}
              className="studio-input w-full h-9 px-2.5 text-[11.5px] font-bold cursor-pointer"
            >
              {availableTrays.map((tray) => (
                <option key={tray.id} value={tray.id}>
                  {tray.label}
                </option>
              ))}
              {!availableTrays.some((t) => t.id === s.tray) && (
                <option value={s.tray}>{s.tray}</option>
              )}
            </select>
          </div>
        </div>

        {/* 2. Page Range Selection (تحديد عدد ورق معين) */}
        <div className="studio-card p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[11.5px] font-extrabold"
              style={{ color: 'var(--ink-primary)' }}
            >
              تحديد الصفحات (نطاق الطباعة)
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tnum ${
                rangeInfo.isValid ? 'badge-accent' : 'badge-danger'
              }`}
            >
              {rangeInfo.isValid
                ? `${rangeInfo.pages.length} / ${item.totalPages} ص`
                : 'نطاق غير صالح'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'custom', label: 'مخصص' },
                { id: 'odd', label: 'فردي' },
                { id: 'even', label: 'زوجي' },
              ] as Array<{ id: PageRangeMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdate({ pageRangeMode: opt.id })}
                className={`h-8 text-[11px] font-extrabold cursor-pointer studio-opt ${
                  s.pageRangeMode === opt.id ? 'studio-opt-active' : ''
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {s.pageRangeMode === 'custom' && (
            <div className="space-y-2 pt-1">
              <input
                type="text"
                dir="ltr"
                value={s.customRange}
                onChange={(e) => onUpdate({ customRange: e.target.value })}
                placeholder={`مثال: 1-5, 8, 12-${Math.max(12, item.totalPages)}`}
                className="studio-input w-full h-9 px-3 text-[12.5px] font-bold tnum text-left placeholder:text-right"
              />

              {/* Quick From -> To numeric picker */}
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                <span style={{ color: 'var(--ink-muted)' }}>من ص</span>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={fromPage}
                  onChange={(e) =>
                    setFromPage(normalizeDigits(e.target.value).replace(/\D/g, ''))
                  }
                  className="studio-input w-14 h-7 text-center text-[11px] font-black tnum"
                />
                <span style={{ color: 'var(--ink-muted)' }}>إلى</span>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={toPage}
                  placeholder={String(item.totalPages)}
                  onChange={(e) =>
                    setToPage(normalizeDigits(e.target.value).replace(/\D/g, ''))
                  }
                  className="studio-input w-14 h-7 text-center text-[11px] font-black tnum"
                />
                <button
                  type="button"
                  onClick={applyFromToRange}
                  className="studio-btn-secondary h-7 px-2.5 text-[10.5px] font-extrabold cursor-pointer mr-auto"
                >
                  تطبيق
                </button>
              </div>

              {/* Instant slice pills */}
              {item.totalPages >= 4 && (
                <div className="flex flex-wrap gap-1">
                  {[
                    {
                      label: `أول ${Math.min(5, item.totalPages)}`,
                      val: `1-${Math.min(5, item.totalPages)}`,
                    },
                    ...(item.totalPages >= 10
                      ? [{ label: 'أول 10', val: '1-10' }]
                      : []),
                    {
                      label: `آخر ${Math.min(4, item.totalPages)}`,
                      val: `${Math.max(1, item.totalPages - 3)}-${item.totalPages}`,
                    },
                    {
                      label: 'النصف الأول',
                      val: `1-${Math.ceil(item.totalPages / 2)}`,
                    },
                    {
                      label: 'النصف الثاني',
                      val: `${Math.ceil(item.totalPages / 2) + 1}-${item.totalPages}`,
                    },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => onUpdate({ customRange: chip.val })}
                      className="studio-btn-secondary h-6 px-2 text-[9.5px] font-bold tnum cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}

              {rangeInfo.invalidTokens.length > 0 && (
                <div className="flex items-center gap-1.5 text-[10.5px] font-bold badge-danger px-2.5 py-1.5 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    خارج النطاق (1-{item.totalPages}):{' '}
                    <span dir="ltr">{rangeInfo.invalidTokens.join(', ')}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          {s.pageRangeMode === 'even' && item.totalPages < 2 && (
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold badge-warn px-2.5 py-1.5 rounded-lg">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>الملف صفحة واحدة فقط (لا توجد صفحات زوجية).</span>
            </div>
          )}
        </div>

        {/* 3. Page Layout & Booklet Imposition */}
        <div className="studio-card p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span
              className="text-[11.5px] font-extrabold"
              style={{ color: 'var(--ink-primary)' }}
            >
              تخطيط الورقة والبوكليت (Imposition)
            </span>
            <span
              className="text-[10px] font-bold tnum"
              style={{ color: 'var(--ink-muted)' }}
            >
              {plan.sidesPerCopy.length} وجه / نسخة
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: '1-up', title: '1 في ورقة', sub: '1-up' },
                { id: '2-up', title: '2 في ورقة', sub: '2-up' },
                { id: '4-up', title: '4 في ورقة', sub: '4-up' },
                { id: 'booklet', title: 'بوكليت', sub: 'Booklet' },
              ] as Array<{ id: LayoutMode; title: string; sub: string }>
            ).map((opt) => {
              const active = s.layout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLayoutChange(opt.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-center cursor-pointer studio-opt ${
                    active ? 'studio-opt-active' : ''
                  }`}
                >
                  <div className="h-8 flex items-center justify-center">
                    <LayoutThumbSvg mode={opt.id} active={active} />
                  </div>
                  <span className="text-[10px] font-extrabold leading-tight">
                    {opt.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Booklet Binding Controls */}
          {s.layout === 'booklet' && (
            <div
              className="rounded-xl p-2.5 space-y-2 border"
              style={{
                background: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
              }}
            >
              <div
                className="flex items-center gap-1.5 text-[11px] font-extrabold"
                style={{ color: 'var(--ink-primary)' }}
              >
                <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>اتجاه تجليد البوكليت:</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdate({ bindingDirection: 'rtl' })}
                  className={`px-2 py-2 text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer studio-opt ${
                    s.bindingDirection === 'rtl' ? 'studio-opt-active' : ''
                  }`}
                >
                  {s.bindingDirection === 'rtl' && <Check className="w-3 h-3" />}
                  <span>عربي (تجليد يمين)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ bindingDirection: 'ltr' })}
                  className={`px-2 py-2 text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer studio-opt ${
                    s.bindingDirection === 'ltr' ? 'studio-opt-active' : ''
                  }`}
                >
                  {s.bindingDirection === 'ltr' && <Check className="w-3 h-3" />}
                  <span>إنجليزي (شمال)</span>
                </button>
              </div>

              {firstFront && firstBack && (
                <div
                  dir="ltr"
                  className="flex items-center justify-center gap-2 text-[10px] font-black tnum py-1 px-2 rounded-lg border"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <span style={{ color: 'var(--accent)' }}>
                    Front: [{firstFront.slots[0]?.pageNumber ?? '∅'} |{' '}
                    {firstFront.slots[1]?.pageNumber ?? '∅'}]
                  </span>
                  <span className="opacity-40">•</span>
                  <span style={{ color: 'var(--warn-fg)' }}>
                    Back: [{firstBack.slots[0]?.pageNumber ?? '∅'} |{' '}
                    {firstBack.slots[1]?.pageNumber ?? '∅'}]
                  </span>
                </div>
              )}

              {plan.blankSlotsAdded > 0 && (
                <div className="text-[10px] font-bold tnum" style={{ color: 'var(--warn-fg)' }}>
                  + {plan.blankSlotsAdded} صفحة فارغة تلقائياً لإكمال مضاعفات 4 ({plan.paddedPageCount} ص)
                </div>
              )}

              <label
                className="flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer"
                style={{ color: 'var(--ink-primary)' }}
              >
                <input
                  type="checkbox"
                  checked={s.rotateBackSide180}
                  onChange={(e) =>
                    onUpdate({ rotateBackSide180: e.target.checked })
                  }
                  className="w-3.5 h-3.5 rounded cursor-pointer accent-[var(--accent)]"
                />
                <RotateCw className="w-3 h-3" />
                <span>تدوير الوجه الخلفي 180° (لطابعات الحافة الطويلة)</span>
              </label>
            </div>
          )}

          {/* Reading direction for 2-up / 4-up */}
          {(s.layout === '2-up' || s.layout === '4-up') && (
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-bold" style={{ color: 'var(--ink-secondary)' }}>
                اتجاه الترتيب:
              </span>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onUpdate({ bindingDirection: 'rtl' })}
                  className={`h-6 px-2 text-[10px] font-bold cursor-pointer studio-opt ${
                    s.bindingDirection === 'rtl' ? 'studio-opt-active' : ''
                  }`}
                >
                  عربي (يمين←يسار)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ bindingDirection: 'ltr' })}
                  className={`h-6 px-2 text-[10px] font-bold cursor-pointer studio-opt ${
                    s.bindingDirection === 'ltr' ? 'studio-opt-active' : ''
                  }`}
                >
                  إنجليزي (شمال←يمين)
                </button>
              </div>
            </div>
          )}

          {/* Margins & Cut/Fold Marks */}
          <div
            className="pt-2 border-t flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: 'var(--card-border)' }}
          >
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold ml-1" style={{ color: 'var(--ink-muted)' }}>
                الهامش:
              </span>
              {[
                { label: 'بدون', val: 0 },
                { label: 'ضيق', val: 4 },
                { label: 'قياسي', val: 10 },
                { label: 'واسع', val: 20 },
              ].map((m) => (
                <button
                  key={m.val}
                  type="button"
                  onClick={() => onUpdate({ marginPt: m.val })}
                  className={`h-6 px-1.5 text-[9.5px] font-bold cursor-pointer studio-opt ${
                    s.marginPt === m.val ? 'studio-opt-active' : ''
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {s.layout !== '1-up' && (
              <label
                className="inline-flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer"
                style={{ color: 'var(--ink-primary)' }}
              >
                <input
                  type="checkbox"
                  checked={s.drawGuides}
                  onChange={(e) => onUpdate({ drawGuides: e.target.checked })}
                  className="w-3.5 h-3.5 rounded cursor-pointer accent-[var(--accent)]"
                />
                <span>{s.layout === 'booklet' ? 'علامات الطيّ' : 'خطوط فصل'}</span>
              </label>
            )}
          </div>
        </div>

        {/* 4. Duplex, Paper Size & Orientation */}
        <div className="studio-card p-3 space-y-2.5">
          <div>
            <div
              className="text-[11px] font-extrabold mb-1.5"
              style={{ color: 'var(--ink-primary)' }}
            >
              الوجه / الوجهين (Duplex)
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  {
                    id: 'simplex',
                    label: 'وجه واحد',
                    disabled: s.layout === 'booklet',
                  },
                  { id: 'duplex-long', label: 'وجهين (طويلة)', disabled: false },
                  { id: 'duplex-short', label: 'وجهين (قصيرة)', disabled: false },
                ] as Array<{ id: DuplexMode; label: string; disabled: boolean }>
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={d.disabled}
                  onClick={() => onUpdate({ duplex: d.id })}
                  className={`h-8 px-1 text-[10.5px] font-extrabold cursor-pointer studio-opt ${
                    effectiveDuplex === d.id ? 'studio-opt-active' : ''
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-7">
              <div
                className="text-[10.5px] font-bold mb-1"
                style={{ color: 'var(--ink-secondary)' }}
              >
                مقاس الورق
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(['A4', 'A3', 'A5', 'Letter'] as PaperSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdate({ paperSize: sz })}
                    className={`h-8 text-[10px] font-black tnum cursor-pointer studio-opt ${
                      s.paperSize === sz ? 'studio-opt-active' : ''
                    }`}
                  >
                    {sz === 'Letter' ? 'LTR' : sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-5">
              <div
                className="text-[10.5px] font-bold mb-1"
                style={{ color: 'var(--ink-secondary)' }}
              >
                الاتجاه
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  disabled={s.layout === 'booklet'}
                  onClick={() => onUpdate({ orientation: 'portrait' })}
                  className={`h-8 text-[10px] font-extrabold cursor-pointer studio-opt ${
                    plan.effectiveOrientation === 'portrait'
                      ? 'studio-opt-active'
                      : ''
                  }`}
                >
                  طولي
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ orientation: 'landscape' })}
                  className={`h-8 text-[10px] font-extrabold cursor-pointer studio-opt ${
                    plan.effectiveOrientation === 'landscape'
                      ? 'studio-opt-active'
                      : ''
                  }`}
                >
                  عرضي
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Extra Pro Features (Collapsible) */}
        <div className="studio-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full px-3 py-2.5 flex items-center justify-between text-[11.5px] font-extrabold cursor-pointer hover:bg-white/5 transition-colors"
            style={{ color: 'var(--ink-primary)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>خصائص متقدمة إضافية (سرعة • ترقيم • علامة مائية)</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                showAdvanced ? 'rotate-180' : ''
              }`}
              style={{ color: 'var(--ink-muted)' }}
            />
          </button>

          {showAdvanced && (
            <div
              className="px-3 pb-3 pt-2 border-t space-y-2.5"
              style={{ borderColor: 'var(--card-border)' }}
            >
              {/* Quality & Scale */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div
                    className="text-[10px] font-bold mb-1"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    جودة الطباعة
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'draft', label: 'سريعة' },
                        { id: 'normal', label: 'قياسي' },
                        { id: 'high', label: 'عالي' },
                      ] as Array<{ id: PrintQuality; label: string }>
                    ).map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onUpdate({ quality: q.id })}
                        className={`h-7 text-[9.5px] font-bold cursor-pointer studio-opt ${
                          (s.quality ?? 'normal') === q.id
                            ? 'studio-opt-active'
                            : ''
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div
                    className="text-[10px] font-bold mb-1"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    ملائمة الصفحة
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'fit', label: 'احتواء' },
                        { id: 'actual', label: '100%' },
                        { id: 'shrink', label: 'تقليص' },
                      ] as Array<{ id: ScaleMode; label: string }>
                    ).map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => onUpdate({ scaleMode: sc.id })}
                        className={`h-7 text-[9.5px] font-bold cursor-pointer studio-opt ${
                          (s.scaleMode ?? 'fit') === sc.id
                            ? 'studio-opt-active'
                            : ''
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pro Checkboxes Grid */}
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-bold">
                <label
                  className="flex items-center gap-1.5 p-1.5 rounded-lg border cursor-pointer"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={s.fastDirectSpool !== false}
                    onChange={(e) =>
                      onUpdate({ fastDirectSpool: e.target.checked })
                    }
                    className="w-3.5 h-3.5 cursor-pointer accent-[var(--accent)]"
                  />
                  <Zap className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="truncate">طباعة سريعة مباشرة</span>
                </label>

                <label
                  className="flex items-center gap-1.5 p-1.5 rounded-lg border cursor-pointer"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(s.reverseOrder)}
                    onChange={(e) =>
                      onUpdate({ reverseOrder: e.target.checked })
                    }
                    className="w-3.5 h-3.5 cursor-pointer accent-[var(--accent)]"
                  />
                  <span className="truncate">طباعة عكسية (آخر←أول)</span>
                </label>

                <label
                  className="flex items-center gap-1.5 p-1.5 rounded-lg border cursor-pointer"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={s.collate !== false}
                    onChange={(e) => onUpdate({ collate: e.target.checked })}
                    className="w-3.5 h-3.5 cursor-pointer accent-[var(--accent)]"
                  />
                  <span className="truncate">ترتيب النسخ (1-2-3)</span>
                </label>

                <label
                  className="flex items-center gap-1.5 p-1.5 rounded-lg border cursor-pointer"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(s.addPageNumbers)}
                    onChange={(e) =>
                      onUpdate({ addPageNumbers: e.target.checked })
                    }
                    className="w-3.5 h-3.5 cursor-pointer accent-[var(--accent)]"
                  />
                  <Hash className="w-3 h-3 shrink-0" />
                  <span className="truncate">ترقيم الصفحات أسفل</span>
                </label>
              </div>

              {s.color === 'bw' && (
                <label
                  className="flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <input
                    type="checkbox"
                    checked={s.forceRasterGrayscale}
                    onChange={(e) =>
                      onUpdate({ forceRasterGrayscale: e.target.checked })
                    }
                    className="w-3.5 h-3.5 cursor-pointer accent-[var(--accent)]"
                  />
                  <span>
                    تحويل إجباري للأبيض والأسود داخل ملف PDF (لطابعات الألوان)
                  </span>
                </label>
              )}

              {/* Watermark Text */}
              <div>
                <label
                  htmlFor="inline-watermark"
                  className="flex items-center gap-1 text-[10px] font-bold mb-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <Stamp className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  <span>علامة مائية اختيارية (تظهر شفافة على كل ورقة):</span>
                </label>
                <input
                  id="inline-watermark"
                  type="text"
                  maxLength={40}
                  value={s.watermarkText ?? ''}
                  onChange={(e) => onUpdate({ watermarkText: e.target.value })}
                  placeholder="مثال: سنتر الجمال — نسخة أصلية (اختياري)"
                  className="studio-input w-full h-8 px-2.5 text-[11px] font-bold"
                />
              </div>

              {/* Per-File Printer Override */}
              <div>
                <label
                  htmlFor="inline-printer-override"
                  className="flex items-center gap-1 text-[10px] font-bold mb-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <Printer className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  <span>توجيه هذا الملف لطابعة مختلفة (اختياري):</span>
                </label>
                <select
                  id="inline-printer-override"
                  value={s.printerOverride ?? ''}
                  onChange={(e) =>
                    onUpdate({
                      printerOverride: e.target.value || undefined,
                      tray: 'auto',
                    })
                  }
                  className="studio-input w-full h-8 px-2 text-[11px] font-bold cursor-pointer"
                >
                  <option value="">
                    استخدام الطابعة الرئيسية ({globalPrinterName || 'الافتراضية'})
                  </option>
                  {printers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} ({p.supportsColor ? 'ألوان' : 'أسود'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PANEL 2 COMPACT FOOTER: PER-FILE SUMMARY & PRINT SINGLE BUTTON */}
      <div
        className="shrink-0 px-3 py-2.5 border-t flex items-center justify-between gap-2"
        style={{
          background: 'var(--panel-bg-subtle)',
          borderColor: 'var(--panel-border)',
        }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className="text-[13.5px] font-black tnum"
              style={{ color: 'var(--accent)' }}
            >
              {formatMoney(cost.totalCost, pricing.currencyLabel)}
            </span>
            {cost.savedSheets > 0 && (
              <span className="px-1.5 py-[1px] rounded-full badge-ok text-[9px] font-black tnum inline-flex items-center gap-0.5">
                <Leaf className="w-2.5 h-2.5" />
                وفّرت {cost.savingsPercent}%
              </span>
            )}
          </div>
          <div
            className="text-[10px] font-semibold tnum truncate"
            style={{ color: 'var(--ink-muted)' }}
          >
            {cost.totalPhysicalSheets} ورقة فعلية • {cost.totalOutputPdfPages} ص PDF
          </div>
        </div>

        <button
          type="button"
          disabled={!rangeInfo.isValid}
          onClick={() => onPrintSingleItem(item)}
          className="studio-btn-secondary h-8 px-3 text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          title={tr('طباعة هذا الملف وحده فوراً دون باقي الطابور', 'Print this file only, not the whole queue')}
        >
          <Printer className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          <span>طباعة الملف فقط</span>
        </button>
      </div>
    </section>
  );
};
