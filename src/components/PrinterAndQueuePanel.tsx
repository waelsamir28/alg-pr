import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Combine,
  Copy,
  CopyCheck,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Layers,
  ListOrdered,
  Minus,
  Plus,
  Presentation,
  Printer,
  RefreshCw,
  Sliders,
  Star,
  Trash2,
  UploadCloud,
  Zap,
} from 'lucide-react';
import type {
  PricingConfig,
  QueueItem,
  WindowsPrinter,
} from '../types/print';
import type { TooltipLanguage } from '../types/preferences';
import { formatTrayLabel, parsePageRange } from '../engine/pdfImposition';
import {
  calculateItemCost,
  formatMoney,
  getLayoutShortLabel,
} from '../utils/pricing';

interface PrinterAndQueuePanelProps {
  printers: WindowsPrinter[];
  selectedPrinterName: string;
  isLiveWindows: boolean;
  isScanningPrinters: boolean;
  printerError: string | null;
  onSelectPrinter: (name: string) => void;
  onRescanPrinters: () => void;
  onOpenDriverProps: () => void;
  onOpenWindowsQueue: () => void;

  queue: QueueItem[];
  selectedItemId: string | null;
  pricing: PricingConfig;
  importingLabel: string | null;
  onAddFiles: () => void;
  onAddSample: (pages: number) => void;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onDuplicateItem: (id: string) => void;
  onCopiesChange: (id: string, copies: number) => void;
  onMergeImages: () => void;
  onApplySelectedToAll: () => void;
  onClearQueue: () => void;
  onNewSession?: () => void;
  onJumpToPreview?: (id: string) => void;
  onJumpToSettings?: (id: string) => void;
  tooltipLanguage?: TooltipLanguage;
}

const SOURCE_STYLE: Record<
  QueueItem['sourceType'],
  { label: string; color: string; bg: string }
> = {
  pdf: { label: 'PDF', color: '#fb7185', bg: 'rgba(244,63,94,0.18)' },
  image: { label: 'IMG', color: '#38bdf8', bg: 'rgba(56,189,248,0.18)' },
  docx: { label: 'WORD', color: '#60a5fa', bg: 'rgba(59,130,246,0.18)' },
  pptx: { label: 'PPTX', color: '#fb923c', bg: 'rgba(249,115,22,0.18)' },
  xlsx: { label: 'XLSX', color: '#34d399', bg: 'rgba(16,185,129,0.18)' },
};

export const PrinterAndQueuePanel: React.FC<PrinterAndQueuePanelProps> = ({
  printers,
  selectedPrinterName,
  isLiveWindows,
  isScanningPrinters,
  printerError,
  onSelectPrinter,
  onRescanPrinters,
  onOpenDriverProps,
  onOpenWindowsQueue,
  queue,
  selectedItemId,
  pricing,
  importingLabel,
  onAddFiles,
  onAddSample,
  onSelectItem,
  onRemoveItem,
  onDuplicateItem,
  onCopiesChange,
  onMergeImages,
  onApplySelectedToAll,
  onClearQueue,
  onNewSession,
  onJumpToPreview,
  onJumpToSettings,
  tooltipLanguage = 'ar',
}) => {
  const tr = (ar: string, en: string) =>
    tooltipLanguage === 'en' ? en : ar;
  const activePrinter = useMemo(
    () =>
      printers.find((p) => p.name === selectedPrinterName) ??
      printers.find((p) => p.isDefault) ??
      printers[0] ??
      null,
    [printers, selectedPrinterName]
  );

  const imageCount = useMemo(
    () => queue.filter((q) => q.sourceType === 'image').length,
    [queue]
  );

  return (
    <section className="studio-panel lg:h-full">
      {/* DISTINCT DARKER TOP BAR */}
      <div className="studio-panel-header flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[12px] font-black shrink-0 tnum"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            1
          </span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-extrabold leading-tight truncate">
              الطابعات وطابور الملفات
            </h2>
            <p className="text-[10px] studio-panel-sub truncate">
              {isLiveWindows
                ? `${printers.length} طابعة ويندوز مكتشفة`
                : `${printers.length} طابعات (وضع المعاينة)`}{' '}
              • <span className="tnum">{queue.length}</span> ملف بالطابور
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRescanPrinters}
          disabled={isScanningPrinters}
          title={tr('إعادة البحث عن الطابعات المثبتة على الويندوز', 'Rescan installed Windows printers')}
          className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3 h-3 ${isScanningPrinters ? 'animate-spin' : ''}`}
            style={{ color: 'var(--accent)' }}
          />
          <span>بحث</span>
        </button>
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* MODULE A: WINDOWS PRINTER CONNECTION */}
        <div className="studio-card p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Printer
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--accent)' }}
              />
              <span
                className="text-[11.5px] font-extrabold"
                style={{ color: 'var(--ink-primary)' }}
              >
                الطابعة المتصلة (الافتراضية للطباعة)
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                isLiveWindows ? 'badge-ok' : 'badge-info'
              }`}
            >
              {isLiveWindows ? 'Windows مباشر' : 'محاكاة ويب'}
            </span>
          </div>

          {printerError && (
            <div className="rounded-lg badge-danger px-2.5 py-2 text-[11px] font-bold flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{printerError}</span>
            </div>
          )}

          {/* Printer Selector Dropdown */}
          <select
            value={activePrinter?.name ?? ''}
            onChange={(e) => onSelectPrinter(e.target.value)}
            disabled={isScanningPrinters || printers.length === 0}
            aria-label={tr('اختيار طابعة ويندوز', 'Select Windows printer')}
            className="studio-input w-full h-9 px-2.5 text-[12px] font-bold cursor-pointer"
          >
            {printers.length === 0 ? (
              <option value="">
                {isScanningPrinters
                  ? 'جاري البحث عن الطابعات...'
                  : 'لم يتم العثور على طابعات'}
              </option>
            ) : (
              printers.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.isDefault ? '★ ' : ''}
                  {p.name} {p.isOnline ? '● جاهزة' : '○ غير متصلة'}
                </option>
              ))
            )}
          </select>

          {/* Compact Connected Printer Status Card */}
          {activePrinter && (
            <div
              className="rounded-xl p-2.5 space-y-2 border"
              style={{
                background: 'var(--panel-bg-subtle)',
                borderColor: 'var(--card-border)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        activePrinter.isOnline
                          ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                          : 'bg-rose-400'
                      }`}
                    />
                    <span
                      className="text-[11px] font-extrabold truncate"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {activePrinter.statusLabel}
                    </span>
                    {activePrinter.isDefault && (
                      <Star
                        className="w-3 h-3 shrink-0 fill-current"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                  </div>
                  <div
                    dir="ltr"
                    className="text-[9.5px] font-medium truncate text-right mt-0.5"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {activePrinter.driverName} • {activePrinter.portName}
                  </div>
                </div>
                <span className="shrink-0 px-1.5 py-0.5 rounded-md badge-accent text-[9.5px] font-black tnum inline-flex items-center gap-0.5">
                  <Zap className="w-2.5 h-2.5" />
                  {activePrinter.ppmSpeed} ص/د
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
                <span
                  className={`px-1.5 py-0.5 rounded ${
                    activePrinter.supportsColor ? 'badge-info' : 'badge-warn'
                  }`}
                >
                  {activePrinter.supportsColor ? 'ألوان + أسود' : 'ليزر أبيض وأسود'}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded ${
                    activePrinter.canDuplex ? 'badge-ok' : 'badge-warn'
                  }`}
                >
                  {activePrinter.canDuplex ? 'وجهين تلقائي' : 'وجهين يدوي'}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded border tnum"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {activePrinter.trays.length} أدراج
                </span>
              </div>

              {/* Quick Windows Driver Action Buttons */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={onOpenDriverProps}
                  className="studio-btn-secondary h-7 px-2 text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  title={tr('فتح نافذة تفضيلات تعريف الطابعة في ويندوز', 'Open Windows driver preferences')}
                >
                  <Sliders className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  <span>خصائص التعريف</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenWindowsQueue}
                  className="studio-btn-secondary h-7 px-2 text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  title={tr('فتح نافذة طابور الطباعة في ويندوز', 'Open Windows print queue')}
                >
                  <ExternalLink className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  <span>طابور الويندوز</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* MODULE B: DROPZONE & QUICK ADD */}
        <div
          onClick={() => !importingLabel && onAddFiles()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !importingLabel) {
              e.preventDefault();
              onAddFiles();
            }
          }}
          className="rounded-2xl border-2 border-dashed p-3 text-center cursor-pointer transition-all group"
          style={{
            borderColor: 'var(--accent-border)',
            background: 'var(--accent-soft)',
          }}
        >
          <div className="flex items-center justify-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
              style={{
                background: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="text-right min-w-0">
              <div
                className="text-[12px] font-extrabold leading-tight"
                style={{ color: 'var(--ink-primary)' }}
              >
                اسحب وأفلت الملفات أو اضغط للإضافة
              </div>
              <div
                dir="ltr"
                className="text-[9.5px] font-bold mt-0.5 text-right truncate"
                style={{ color: 'var(--ink-secondary)' }}
              >
                PDF • DOCX • PPTX • XLSX • JPG • PNG
              </div>
            </div>
          </div>
        </div>

        {/* Instant Sample PDF Tester Row */}
        <div className="flex items-center justify-between gap-1.5">
          <span
            className="text-[10.5px] font-bold inline-flex items-center gap-1"
            style={{ color: 'var(--ink-muted)' }}
          >
            <FlaskConical className="w-3 h-3" style={{ color: 'var(--accent)' }} />
            <span>اختبار سريع:</span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={Boolean(importingLabel)}
              onClick={() => onAddSample(16)}
              className="studio-btn-secondary h-7 px-2.5 text-[10.5px] font-bold cursor-pointer tnum"
            >
              + 16 ص
            </button>
            <button
              type="button"
              disabled={Boolean(importingLabel)}
              onClick={() => onAddSample(32)}
              className="studio-btn-secondary h-7 px-2.5 text-[10.5px] font-bold cursor-pointer tnum"
            >
              + 32 ص
            </button>
          </div>
        </div>

        {/* MODULE C: ACTIVE PRINT QUEUE */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-0.5">
            <div className="flex items-center gap-1.5">
              <ListOrdered
                className="w-3.5 h-3.5"
                style={{ color: 'var(--accent)' }}
              />
              <span
                className="text-[12px] font-extrabold"
                style={{ color: 'var(--ink-primary)' }}
              >
                طابور الملفات
              </span>
              <span className="px-1.5 py-0.2 rounded-full badge-accent text-[10px] font-black tnum">
                {queue.length}
              </span>
            </div>

            {queue.length > 0 && (
              <div className="flex items-center gap-1">
                {imageCount >= 2 && (
                  <button
                    type="button"
                    disabled={Boolean(importingLabel)}
                    onClick={onMergeImages}
                    title={tr('دمج كل الصور في ملف PDF واحد لدعم 2-up و 4-up والبوكليت', 'Merge images into one PDF for N-up and booklet')}
                    className="studio-btn-secondary h-6 px-2 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Combine className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                    <span>دمج الصور</span>
                  </button>
                )}
                {queue.length > 1 && (
                  <button
                    type="button"
                    onClick={onApplySelectedToAll}
                    title={tr('تطبيق إعدادات الملف المحدد على جميع الملفات', 'Apply selected file settings to all files')}
                    className="studio-btn-secondary h-6 px-2 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CopyCheck className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                    <span>تعميم</span>
                  </button>
                )}
                {onNewSession && (
                  <button
                    type="button"
                    onClick={onNewSession}
                    title={tr('بدء جلسة جديدة مع الاحتفاظ بالتفضيلات', 'Start a new session and keep preferences')}
                    className="studio-btn-secondary h-6 px-2 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FilePlus2 className="w-3 h-3" />
                    <span>جلسة جديدة</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClearQueue}
                  title={tr('تفريغ الطابور بالكامل', 'Clear the entire queue')}
                  className="studio-btn-danger h-6 px-2 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>مسح</span>
                </button>
              </div>
            )}
          </div>

          {queue.length === 0 ? (
            <div
              className="rounded-2xl border p-6 text-center space-y-2"
              style={{
                background: 'var(--panel-bg-subtle)',
                borderColor: 'var(--card-border)',
              }}
            >
              <Layers
                className="w-8 h-8 mx-auto opacity-45"
                style={{ color: 'var(--ink-muted)' }}
              />
              <p
                className="text-[12px] font-extrabold"
                style={{ color: 'var(--ink-primary)' }}
              >
                الطابور فارغ حالياً
              </p>
              <p
                className="text-[10.5px] leading-relaxed"
                style={{ color: 'var(--ink-muted)' }}
              >
                يمكنك رفع عدة ملفات معاً وضبط{' '}
                <strong>إعدادات مستقلة لكل ملف</strong> (درج، ألوان، نطاق، بوكليت، نسخ).
              </p>
              <button
                type="button"
                disabled={Boolean(importingLabel)}
                onClick={onAddFiles}
                className="studio-btn-primary mt-2 h-8 px-4 text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>اختر ملفاتك الآن</span>
              </button>
            </div>
          ) : (
            <div
              className="space-y-2"
              role="listbox"
              aria-label="طابور الملفات — استخدم الأسهم للتنقل"
            >
              {queue.map((item, idx) => {
                const isSelected = item.id === selectedItemId;
                const s = item.settings;
                const rangeInfo = parsePageRange(
                  item.totalPages,
                  s.pageRangeMode,
                  s.customRange
                );
                const cost = calculateItemCost(item, pricing);
                const srcBadge = SOURCE_STYLE[item.sourceType];
                const isDuplex = s.layout === 'booklet' || s.duplex !== 'simplex';

                const FallbackIcon =
                  item.sourceType === 'image'
                    ? ImageIcon
                    : item.sourceType === 'xlsx'
                      ? FileSpreadsheet
                      : item.sourceType === 'pptx'
                        ? Presentation
                        : FileText;

                return (
                  <article
                    key={item.id}
                    data-queue-index={idx}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => onSelectItem(item.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelectItem(item.id);
                      }
                      if (
                        event.key === 'ArrowDown' ||
                        event.key === 'ArrowUp' ||
                        event.key === 'Home' ||
                        event.key === 'End'
                      ) {
                        event.preventDefault();
                        const targetIndex =
                          event.key === 'Home'
                            ? 0
                            : event.key === 'End'
                              ? queue.length - 1
                              : event.key === 'ArrowDown'
                                ? Math.min(queue.length - 1, idx + 1)
                                : Math.max(0, idx - 1);
                        const target = document.querySelector<HTMLElement>(
                          `[data-queue-index="${targetIndex}"]`
                        );
                        target?.focus();
                        const targetItem = queue[targetIndex];
                        if (targetItem) onSelectItem(targetItem.id);
                      }
                    }}
                    className={`relative p-2.5 cursor-pointer studio-card overflow-hidden ${
                      isSelected ? 'studio-card-active' : 'studio-card-hover'
                    }`}
                  >
                    {/* Right RTL active neon/accent vertical pill */}
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 top-2.5 bottom-2.5 w-[3.5px] rounded-l-full"
                        style={{ background: 'var(--accent)' }}
                      />
                    )}

                    <div className="flex items-start gap-2.5">
                      {/* Page 1 Thumbnail */}
                      <div
                        className="relative w-11 h-[58px] rounded-lg overflow-hidden shrink-0 border flex items-center justify-center bg-slate-900/30"
                        style={{ borderColor: 'var(--card-border)' }}
                      >
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            style={{
                              filter: s.color === 'bw' ? 'grayscale(100%)' : 'none',
                            }}
                          />
                        ) : (
                          <FallbackIcon
                            className="w-5 h-5"
                            style={{ color: 'var(--ink-muted)' }}
                          />
                        )}
                        <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded bg-black/75 text-white text-[9px] font-black flex items-center justify-center tnum">
                          {idx + 1}
                        </span>
                        <span
                          className="absolute bottom-0 inset-x-0 text-center text-[8px] font-black py-[1px] backdrop-blur-xs"
                          style={{
                            color: srcBadge.color,
                            background: 'rgba(6,10,18,0.82)',
                          }}
                        >
                          {srcBadge.label}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1.5">
                          <h3
                            className="text-[12px] font-extrabold truncate leading-tight"
                            style={{ color: 'var(--ink-primary)' }}
                            title={item.name}
                          >
                            {item.name}
                          </h3>
                          <span
                            className="text-[12px] font-black shrink-0 tnum"
                            style={{ color: 'var(--accent)' }}
                          >
                            {formatMoney(cost.totalCost, pricing.currencyLabel)}
                          </span>
                        </div>

                        <div
                          className="text-[10px] font-semibold tnum mt-0.5 truncate"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          <span>{item.totalPages} ص</span>
                          <span className="mx-1 opacity-50">•</span>
                          <span
                            style={{
                              color: rangeInfo.isValid
                                ? 'var(--ink-secondary)'
                                : 'var(--danger-fg)',
                            }}
                          >
                            {rangeInfo.summary}
                          </span>
                          <span className="mx-1 opacity-50">•</span>
                          <strong>{cost.totalPhysicalSheets} ورقة</strong>
                        </div>

                        {/* Per-file independent tags */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[9px] font-bold">
                          <span className="px-1.5 py-[1px] rounded badge-accent">
                            {getLayoutShortLabel(item)}
                          </span>
                          <span
                            className="px-1.5 py-[1px] rounded border tnum"
                            style={{
                              background: 'var(--input-bg)',
                              borderColor: 'var(--card-border)',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {s.paperSize} • {isDuplex ? 'وجهين' : 'وجه'}
                          </span>
                          <span
                            className={`px-1.5 py-[1px] rounded ${
                              s.color === 'color' ? 'badge-info' : ''
                            }`}
                            style={
                              s.color === 'bw'
                                ? {
                                    background: 'var(--input-bg)',
                                    color: 'var(--ink-muted)',
                                    border: '1px solid var(--card-border)',
                                  }
                                : undefined
                            }
                          >
                            {s.color === 'color' ? 'ألوان' : 'أسود'}
                          </span>
                          {s.tray !== 'auto' && (
                            <span
                              className="px-1.5 py-[1px] rounded badge-warn truncate max-w-[92px]"
                              title={formatTrayLabel(s.tray)}
                            >
                              {formatTrayLabel(s.tray).split('(')[0].trim()}
                            </span>
                          )}
                          {s.printerOverride && (
                            <span
                              className="px-1.5 py-[1px] rounded badge-ok truncate max-w-[90px]"
                              title={`طابعة خاصة: ${s.printerOverride}`}
                            >
                              🖨 {s.printerOverride.split(' ')[0]}
                            </span>
                          )}
                        </div>

                        {/* Compact bottom action bar */}
                        <div
                          className="mt-2 pt-1.5 border-t flex items-center justify-between gap-1.5"
                          style={{ borderColor: 'var(--card-border)' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Copies stepper */}
                          <div
                            className="inline-flex items-center gap-0.5 rounded-lg p-[2px] border"
                            style={{
                              background: 'var(--input-bg)',
                              borderColor: 'var(--card-border)',
                            }}
                          >
                            <button
                              type="button"
                              disabled={s.copies <= 1}
                              onClick={() =>
                                onCopiesChange(item.id, Math.max(1, s.copies - 1))
                              }
                              className="w-5 h-5 rounded flex items-center justify-center cursor-pointer disabled:opacity-35 hover:bg-white/10"
                              style={{ color: 'var(--ink-primary)' }}
                              aria-label={tr('إنقاص النسخ', 'Decrease copies')}
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span
                              className="px-1.5 text-[10px] font-black tnum min-w-[38px] text-center"
                              style={{ color: 'var(--ink-primary)' }}
                            >
                              {s.copies}×
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onCopiesChange(
                                  item.id,
                                  Math.min(999, s.copies + 1)
                                )
                              }
                              className="w-5 h-5 rounded flex items-center justify-center cursor-pointer hover:bg-white/10"
                              style={{ color: 'var(--ink-primary)' }}
                              aria-label={tr('زيادة النسخ', 'Increase copies')}
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            {/* On small screens allow quick jump to Settings/Preview tabs */}
                            {onJumpToSettings && (
                              <button
                                type="button"
                                onClick={() => onJumpToSettings(item.id)}
                                className="lg:hidden studio-btn-secondary h-6 px-1.5 text-[9.5px] font-bold cursor-pointer"
                              >
                                إعدادات
                              </button>
                            )}
                            {onJumpToPreview && (
                              <button
                                type="button"
                                onClick={() => onJumpToPreview(item.id)}
                                className="lg:hidden studio-btn-secondary h-6 px-1.5 text-[9.5px] font-bold cursor-pointer"
                              >
                                معاينة
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDuplicateItem(item.id)}
                              title={tr('تكرار الملف في الطابور بإعدادات منفصلة', 'Duplicate file with independent settings')}
                              className="studio-btn-secondary w-6 h-6 flex items-center justify-center cursor-pointer"
                              aria-label={`${tr('تكرار', 'Duplicate')} ${item.name}`}
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              title={tr('حذف الملف من الطابور', 'Remove file from queue')}
                              className="studio-btn-danger w-6 h-6 flex items-center justify-center cursor-pointer"
                              aria-label={`${tr('حذف', 'Delete')} ${item.name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
