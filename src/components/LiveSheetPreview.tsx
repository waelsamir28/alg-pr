import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  FileText,
  FlipHorizontal2,
  LayoutGrid,
  Layers,
  Leaf,
  Loader2,
  Maximize2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PlannedOutputSide, QueueItem } from '../types/print';
import {
  PAPER_DIMENSIONS_MM,
  buildSheetPlan,
  parsePageRange,
} from '../engine/pdfImposition';
import { renderPdfPageDataUrl } from '../engine/pdfRenderer';

interface LiveSheetPreviewProps {
  item: QueueItem | null;
  isModal?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
  onAddFiles?: () => void;
}

interface SlotRendererProps {
  cacheKey: string;
  pdfBytes: Uint8Array;
  pageNumber: number | null;
  grayscale: boolean;
  targetDim: number;
  role?: 'cover-front' | 'cover-back' | 'inner';
  compactBadge?: boolean;
  hideBadge?: boolean;
}

const PageSlotImage: React.FC<SlotRendererProps> = ({
  cacheKey,
  pdfBytes,
  pageNumber,
  grayscale,
  targetDim,
  role,
  compactBadge,
  hideBadge,
}) => {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (pageNumber === null) {
      setSrc(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    renderPdfPageDataUrl(cacheKey, pdfBytes, pageNumber, targetDim, {
      grayscale: false,
      jpegQuality: 0.84,
    })
      .then((res) => {
        if (!cancelled) {
          setSrc(res.dataUrl);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSrc(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, pdfBytes, pageNumber, targetDim]);

  if (pageNumber === null) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 border border-dashed border-slate-300 rounded-[2px] select-none text-slate-400">
        {!hideBadge && (
          <>
            <span className="text-[10px] font-bold">صفحة فارغة</span>
            <span className="text-[8.5px] opacity-75">(إكمال التجميع)</span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-white overflow-hidden">
      {loading && !src && (
        <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          {!hideBadge && (
            <span className="text-[9.5px] font-bold tnum">ص {pageNumber}</span>
          )}
        </div>
      )}
      {src && (
        <img
          src={src}
          alt={`صفحة ${pageNumber}`}
          draggable={false}
          className="max-w-full max-h-full object-contain select-none transition-[filter] duration-150"
          style={{
            filter: grayscale ? 'grayscale(100%) contrast(1.05)' : 'none',
          }}
        />
      )}

      {!hideBadge && (
        <div
          dir="rtl"
          className={`absolute bottom-1 right-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-extrabold tnum shadow-sm pointer-events-none ${
            role === 'cover-front'
              ? 'bg-[#0067C0] text-white'
              : role === 'cover-back'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-900/78 text-white'
          } ${compactBadge ? 'text-[8.5px]' : 'text-[10px]'}`}
        >
          <span>ص {pageNumber}</span>
          {role === 'cover-front' && (
            <span className="text-[8px] opacity-90">• غلاف</span>
          )}
          {role === 'cover-back' && (
            <span className="text-[8px] opacity-90">• أخيرة</span>
          )}
        </div>
      )}
    </div>
  );
};

export const LiveSheetPreview: React.FC<LiveSheetPreviewProps> = ({
  item,
  isModal = false,
  onClose,
  onExpand,
  onAddFiles,
}) => {
  const [viewMode, setViewMode] = useState<'imposed' | 'source' | 'grid'>('imposed');
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(100);

  const plan = useMemo(
    () => (item ? buildSheetPlan(item.totalPages, item.settings) : null),
    [item]
  );

  const rangeResult = useMemo(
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

  const totalViews = !item || !plan
    ? 0
    : viewMode === 'source'
      ? item.totalPages
      : plan.sidesPerCopy.length;

  useEffect(() => {
    setIndex(0);
  }, [item?.id, item?.settings.layout]);

  useEffect(() => {
    if (totalViews > 0 && index >= totalViews) {
      setIndex(totalViews - 1);
    }
  }, [totalViews, index]);

  // Pre-warm next page in background for instant flipping
  useEffect(() => {
    if (!item || !plan || totalViews <= 1 || viewMode === 'grid') return;
    const nextIdx = index + 1;
    if (nextIdx >= totalViews) return;
    if (viewMode === 'imposed') {
      plan.sidesPerCopy[nextIdx]?.slots.forEach((slot) => {
        if (slot.pageNumber !== null) {
          renderPdfPageDataUrl(item.id, item.pdfBytes, slot.pageNumber, 480).catch(
            () => {}
          );
        }
      });
    } else {
      renderPdfPageDataUrl(item.id, item.pdfBytes, nextIdx + 1, 560).catch(() => {});
    }
  }, [index, totalViews, viewMode, plan, item]);

  // Keyboard navigation in fullscreen modal
  useEffect(() => {
    if (!isModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) onClose();
      if (e.key === 'ArrowLeft') {
        setIndex((i) => Math.min(Math.max(0, totalViews - 1), i + 1));
      }
      if (e.key === 'ArrowRight') {
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isModal, onClose, totalViews]);

  if (!item || !plan || !rangeResult) {
    return (
      <section className="studio-panel lg:h-full">
        <div className="studio-panel-header flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[12px] font-black shrink-0 tnum"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            3
          </span>
          <div>
            <h2 className="text-[13px] font-extrabold leading-tight">
              المعاينة الحية للورقة
            </h2>
            <p className="text-[10px] studio-panel-sub">
              تظهر الورقة بنفس شكل الطباعة تماماً قبل الإرسال
            </p>
          </div>
        </div>

        <div className="flex-1 preview-stage flex flex-col items-center justify-center p-6 text-center min-h-[340px]">
          <div className="w-36 h-48 rounded-lg border-2 border-dashed border-white/20 bg-white/5 flex flex-col items-center justify-center gap-2 mb-4 shadow-inner">
            <Eye className="w-9 h-9 text-white/40" />
            <span className="text-[10px] font-bold text-white/45 tnum">
              A4 • 210 × 297 mm
            </span>
          </div>
          <h3 className="text-[14px] font-extrabold text-white">
            معاينة مباشرة فائقة الوضوح
          </h3>
          <p className="mt-1 text-[11.5px] text-slate-300/80 max-w-xs leading-relaxed">
            شاهد توزيع البوكليت العربي والإنجليزي، خطوط الطيّ، الأبيض والأسود، والعلامة
            المائية لحظياً قبل الطباعة.
          </p>
          {onAddFiles && (
            <button
              type="button"
              onClick={onAddFiles}
              className="studio-btn-primary mt-4 h-9 px-5 text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>رفع ملف للمعاينة</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const currentSide: PlannedOutputSide | undefined =
    viewMode === 'imposed' ? plan.sidesPerCopy[index] : undefined;
  const isGray = item.settings.color === 'bw';
  const isDuplex = plan.isBooklet || item.settings.duplex !== 'simplex';
  const zoomScale = zoom / 100;

  const aspectRatio =
    viewMode === 'source'
      ? (item.firstPageWidth || 595) / (item.firstPageHeight || 842)
      : plan.sheetWidthPt / plan.sheetHeightPt;

  const isWide = aspectRatio > 1.05;
  const baseWidthPx = isModal
    ? isWide
      ? 680
      : 440
    : isWide
      ? 520
      : 350;

  const slotRenderDim = Math.round(
    (item.settings.layout === '4-up'
      ? 400
      : item.settings.layout === '1-up'
        ? 820
        : 560) * Math.max(1, zoomScale)
  );

  const marginRatio = Math.max(
    0,
    Math.min(4.5, (item.settings.marginPt / 595) * 100)
  );

  const layoutChip =
    item.settings.layout === 'booklet'
      ? item.settings.bindingDirection === 'rtl'
        ? 'بوكليت عربي (يمين)'
        : 'بوكليت إنجليزي (شمال)'
      : item.settings.layout === '4-up'
        ? '4 في ورقة (2×2)'
        : item.settings.layout === '2-up'
          ? '2 في ورقة'
          : 'صفحة كاملة (1-up)';

  // Flip between Front and Back of the current duplex physical sheet
  const canFlipFace =
    viewMode === 'imposed' &&
    isDuplex &&
    currentSide &&
    (currentSide.face === 'front'
      ? index + 1 < plan.sidesPerCopy.length
      : index - 1 >= 0);

  const handleFlipFace = () => {
    if (!currentSide) return;
    if (currentSide.face === 'front' && index + 1 < plan.sidesPerCopy.length) {
      setIndex(index + 1);
    } else if (currentSide.face === 'back' && index - 1 >= 0) {
      setIndex(index - 1);
    }
  };

  const panel = (
    <section
      className={`studio-panel ${
        isModal
          ? 'w-full max-w-5xl h-[92dvh] animate-modal-in shadow-[0_24px_70px_rgba(0,0,0,0.7)]'
          : 'lg:h-full'
      }`}
    >
      {/* DISTINCT DARKER TOP BAR */}
      <div className="studio-panel-header flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {!isModal && (
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[12px] font-black shrink-0 tnum"
              style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              3
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-[13px] font-extrabold leading-tight truncate">
              {isModal ? `معاينة مكبّرة — ${item.name}` : 'المعاينة الحية للورقة'}
            </h2>
            <p className="text-[10px] studio-panel-sub truncate tnum">
              <span style={{ color: 'var(--accent)' }} className="font-bold">
                {layoutChip}
              </span>{' '}
              • {item.settings.paperSize} (
              {plan.effectiveOrientation === 'landscape' ? 'عرضي' : 'طولي'}) •{' '}
              {isGray ? 'أبيض وأسود' : 'ألوان'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {plan.savedSheets > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[9.5px] font-extrabold tnum">
              <Leaf className="w-3 h-3" />
              وفّرت {plan.savedSheets} ورقة ({plan.savingsPercent}%)
            </span>
          )}
          {!isModal && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title="تكبير المعاينة لملء الشاشة"
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              aria-label="تكبير معاينة الورقة"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/40 text-white flex items-center justify-center cursor-pointer"
              aria-label="إغلاق المعاينة"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switch + Zoom Toolbar */}
      <div
        className="shrink-0 px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2"
        style={{
          background: 'var(--panel-bg-subtle)',
          borderColor: 'var(--panel-border)',
        }}
      >
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('imposed')}
            className={`h-7 px-2.5 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer studio-opt ${
              viewMode === 'imposed' ? 'studio-opt-active' : ''
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>على الورقة</span>
            <span className="tnum opacity-80">({plan.sidesPerCopy.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('source')}
            className={`h-7 px-2.5 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer studio-opt ${
              viewMode === 'source' ? 'studio-opt-active' : ''
            }`}
          >
            <FileText className="w-3 h-3" />
            <span>الأصلية</span>
            <span className="tnum opacity-80">({item.totalPages})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`h-7 px-2 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer studio-opt ${
              viewMode === 'grid' ? 'studio-opt-active' : ''
            }`}
            title="عرض شبكة مصغرة لكل الأوراق"
          >
            <LayoutGrid className="w-3 h-3" />
            <span className="hidden sm:inline">الشبكة</span>
          </button>
        </div>

        {/* Zoom Controls */}
        {viewMode !== 'grid' && (
          <div
            className="inline-flex items-center gap-0.5 rounded-lg border px-1 py-0.5"
            style={{
              background: 'var(--input-bg)',
              borderColor: 'var(--card-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 20))}
              disabled={zoom <= 50}
              className="w-6 h-6 rounded flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-white/10"
              style={{ color: 'var(--ink-secondary)' }}
              aria-label="تصغير"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span
              className="w-10 text-center text-[10.5px] font-black tnum"
              style={{ color: 'var(--ink-primary)' }}
            >
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(220, z + 20))}
              disabled={zoom >= 220}
              className="w-6 h-6 rounded flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-white/10"
              style={{ color: 'var(--ink-secondary)' }}
              aria-label="تكبير"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoom !== 100 && (
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="w-6 h-6 rounded flex items-center justify-center cursor-pointer hover:bg-white/10"
                style={{ color: 'var(--accent)' }}
                title="إعادة 100%"
                aria-label="إعادة التكبير"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Drafting Stage */}
      <div className="relative flex-1 min-h-[300px] preview-stage overflow-auto p-4 sm:p-5 flex flex-col">
        {viewMode === 'grid' ? (
          /* MULTI-SHEET THUMBNAIL GRID OVERVIEW */
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
            {plan.sidesPerCopy.slice(0, 48).map((side, sIdx) => {
              const active = sIdx === index;
              return (
                <button
                  key={sIdx}
                  type="button"
                  onClick={() => {
                    setIndex(sIdx);
                    setViewMode('imposed');
                  }}
                  className={`group rounded-xl p-2 flex flex-col items-center gap-1.5 border transition-all cursor-pointer ${
                    active
                      ? 'bg-white/14 border-[var(--accent)] ring-1 ring-[var(--accent)]'
                      : 'bg-black/30 border-white/10 hover:border-white/35'
                  }`}
                >
                  <div
                    dir="ltr"
                    className="w-full bg-white rounded-[2px] overflow-hidden shadow-md relative"
                    style={{
                      aspectRatio: `${side.sheetWidthPt / side.sheetHeightPt}`,
                      padding: '3%',
                    }}
                  >
                    <div
                      className="w-full h-full grid gap-[2%]"
                      style={{
                        gridTemplateColumns: `repeat(${side.cols}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${side.rows}, minmax(0, 1fr))`,
                      }}
                    >
                      {side.slots
                        .slice()
                        .sort((a, b) =>
                          a.row !== b.row ? a.row - b.row : a.col - b.col
                        )
                        .map((slot, si) => (
                          <div key={si} className="w-full h-full overflow-hidden">
                            <PageSlotImage
                              cacheKey={item.id}
                              pdfBytes={item.pdfBytes}
                              pageNumber={slot.pageNumber}
                              grayscale={isGray}
                              targetDim={180}
                              hideBadge
                            />
                          </div>
                        ))}
                    </div>
                    {plan.isBooklet && (
                      <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 border-r border-dashed border-slate-500/70" />
                    )}
                  </div>
                  <div className="w-full flex items-center justify-between text-[9.5px] font-bold text-slate-200 tnum">
                    <span>
                      و{side.physicalSheetNumber} •{' '}
                      {side.face === 'front' ? 'أمام' : 'خلف'}
                    </span>
                    <span dir="ltr" className="text-slate-400">
                      [{side.slots.map((x) => x.pageNumber ?? '∅').join('|')}]
                    </span>
                  </div>
                </button>
              );
            })}
            {plan.sidesPerCopy.length > 48 && (
              <div className="col-span-full text-center text-[11px] font-bold text-slate-300 py-2">
                يتم عرض أول 48 وجه في الشبكة — كل الـ {plan.sidesPerCopy.length} وجه
                ستُطبع كاملة!
              </div>
            )}
          </div>
        ) : (
          <div className="my-auto flex flex-col items-center justify-center w-full">
            {/* Front / Back & Booklet Telemetry Ribbon */}
            {viewMode === 'imposed' && currentSide && (
              <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 text-[10.5px] font-bold">
                <span className="px-2.5 py-0.5 rounded-full bg-black/45 text-white border border-white/18 tnum">
                  ورقة {currentSide.physicalSheetNumber} /{' '}
                  {plan.physicalSheetsPerCopy}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border ${
                    currentSide.face === 'front'
                      ? 'bg-sky-500/80 text-white border-sky-300/50'
                      : 'bg-amber-400/90 text-slate-950 border-amber-200/60'
                  }`}
                >
                  {currentSide.face === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي'}
                </span>
                {canFlipFace && (
                  <button
                    type="button"
                    onClick={handleFlipFace}
                    className="px-2.5 py-0.5 rounded-full bg-white/14 hover:bg-white/25 text-white border border-white/25 inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <FlipHorizontal2 className="w-3 h-3" />
                    <span>
                      {currentSide.face === 'front' ? 'اقلب للخلف' : 'اقلب للأمام'}
                    </span>
                  </button>
                )}
                {item.settings.reverseOrder && (
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-100 border border-purple-300/35">
                    ترتيب عكسي ⇄
                  </span>
                )}
                {currentSide.rotate180 && (
                  <span className="px-2 py-0.5 rounded-full bg-fuchsia-500/30 text-fuchsia-100 border border-fuchsia-300/35 inline-flex items-center gap-1">
                    <RotateCw className="w-3 h-3" />
                    180°
                  </span>
                )}
              </div>
            )}

            {viewMode === 'imposed' && !rangeResult.isValid ? (
              <div className="max-w-xs text-center bg-black/45 border border-rose-400/40 rounded-2xl p-5 text-white">
                <p className="text-sm font-extrabold text-rose-300">
                  نطاق الصفحات فارغ أو غير صالح
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  اكتب نطاقاً صحيحاً مثل:{' '}
                  <span dir="ltr" className="font-bold text-white">
                    1-{item.totalPages}
                  </span>
                </p>
              </div>
            ) : viewMode === 'imposed' && currentSide ? (
              <div
                dir="ltr"
                className="relative bg-white paper-sheet-shadow rounded-[3px] shrink-0 transition-[width,transform] duration-200 overflow-hidden"
                style={{
                  width: `min(calc(100% * ${zoomScale}), ${Math.round(baseWidthPx * zoomScale)}px)`,
                  minWidth:
                    zoom > 100
                      ? `${Math.round(baseWidthPx * zoomScale * 0.72)}px`
                      : undefined,
                  aspectRatio: `${aspectRatio}`,
                  padding: `${marginRatio}%`,
                  transform: currentSide.rotate180 ? 'rotate(180deg)' : undefined,
                }}
              >
                <div
                  className="w-full h-full grid"
                  style={{
                    gridTemplateColumns: `repeat(${currentSide.cols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${currentSide.rows}, minmax(0, 1fr))`,
                    gap: plan.isBooklet
                      ? '1.2%'
                      : `${Math.max(0.8, marginRatio * 0.65)}%`,
                  }}
                >
                  {currentSide.slots
                    .slice()
                    .sort((a, b) =>
                      a.row !== b.row ? a.row - b.row : a.col - b.col
                    )
                    .map((slot, sIdx) => (
                      <div
                        key={`${currentSide.sideIndex}-${sIdx}-${slot.pageNumber}`}
                        className={`w-full h-full overflow-hidden ${
                          item.settings.drawGuides && !plan.isBooklet
                            ? 'border border-slate-300'
                            : ''
                        }`}
                      >
                        <PageSlotImage
                          cacheKey={item.id}
                          pdfBytes={item.pdfBytes}
                          pageNumber={slot.pageNumber}
                          grayscale={isGray}
                          targetDim={slotRenderDim}
                          role={slot.role}
                          compactBadge={item.settings.layout === '4-up'}
                        />
                      </div>
                    ))}
                </div>

                {/* Booklet Center Fold Spine */}
                {plan.isBooklet && (
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-6 flex flex-col items-center justify-between booklet-spine">
                    <div className="w-[2px] h-3.5 bg-slate-600/85" />
                    <div className="flex-1 border-r border-dashed border-slate-500/65" />
                    <div className="w-[2px] h-3.5 bg-slate-600/85" />
                  </div>
                )}

                {/* Non-booklet cut dividers */}
                {!plan.isBooklet &&
                  item.settings.drawGuides &&
                  currentSide.cols === 2 && (
                    <div className="pointer-events-none absolute inset-y-2 left-1/2 border-r border-dashed border-slate-400/75" />
                  )}
                {!plan.isBooklet &&
                  item.settings.drawGuides &&
                  currentSide.rows === 2 && (
                    <div className="pointer-events-none absolute inset-x-2 top-1/2 border-b border-dashed border-slate-400/75" />
                  )}

                {/* Live Diagonal Watermark Preview */}
                {item.settings.watermarkText &&
                  item.settings.watermarkText.trim() && (
                    <div
                      dir="rtl"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
                    >
                      <span
                        className="font-black text-slate-900/14 whitespace-nowrap -rotate-[34deg] text-center px-4"
                        style={{
                          fontSize: `clamp(14px, ${Math.max(16, 36 - item.settings.watermarkText.length * 0.55)}px, 42px)`,
                        }}
                      >
                        {item.settings.watermarkText}
                      </span>
                    </div>
                  )}

                {/* Live Footer Page Number Preview */}
                {item.settings.addPageNumbers && (
                  <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 px-2 py-[1px] rounded bg-white/90 text-[9px] font-black text-slate-700 tnum shadow-2xs border border-slate-200">
                    {index + 1} / {plan.sidesPerCopy.length}
                  </div>
                )}
              </div>
            ) : (
              /* Source Page View */
              <div
                className="relative bg-white paper-sheet-shadow rounded-[3px] shrink-0 overflow-hidden transition-[width] duration-200"
                style={{
                  width: `min(calc(100% * ${zoomScale}), ${Math.round(baseWidthPx * zoomScale)}px)`,
                  aspectRatio: `${aspectRatio}`,
                }}
              >
                <PageSlotImage
                  cacheKey={item.id}
                  pdfBytes={item.pdfBytes}
                  pageNumber={index + 1}
                  grayscale={isGray}
                  targetDim={Math.round(820 * Math.max(1, zoomScale))}
                />
              </div>
            )}

            {/* Booklet Left/Right formula tag */}
            {viewMode === 'imposed' && currentSide && plan.isBooklet && (
              <div
                dir="ltr"
                className="mt-3 px-3 py-1 rounded-full bg-black/45 border border-white/15 text-[10.5px] font-black text-slate-100 tnum flex items-center gap-2"
              >
                <span>L: {currentSide.slots[0]?.pageNumber ?? 'Blank'}</span>
                <span style={{ color: 'var(--accent)' }}>|</span>
                <span>R: {currentSide.slots[1]?.pageNumber ?? 'Blank'}</span>
                <span className="text-slate-400">•</span>
                <span dir="rtl" className="text-emerald-300 font-bold">
                  {item.settings.bindingDirection === 'rtl'
                    ? 'تجليد يمين ◀'
                    : 'تجليد شمال ▶'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Navigation & Dimensions Bar */}
      <div
        className="shrink-0 px-3 py-2.5 border-t space-y-1.5"
        style={{
          background: 'var(--panel-bg-subtle)',
          borderColor: 'var(--panel-border)',
        }}
      >
        {totalViews > 1 && viewMode !== 'grid' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tnum" style={{ color: 'var(--ink-muted)' }}>
              1
            </span>
            <input
              type="range"
              min={0}
              max={totalViews - 1}
              value={index}
              onChange={(e) => setIndex(Number(e.target.value))}
              className="flex-1 h-1.5 cursor-pointer accent-[var(--accent)]"
              aria-label="التنقل السريع بين الصفحات"
            />
            <span className="text-[10px] font-bold tnum" style={{ color: 'var(--ink-muted)' }}>
              {totalViews}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index <= 0 || totalViews === 0 || viewMode === 'grid'}
            className="studio-btn-secondary h-8 px-3 text-[11.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>السابق</span>
          </button>

          <div className="text-center min-w-0">
            <div
              className="text-[11.5px] font-black tnum truncate"
              style={{ color: 'var(--ink-primary)' }}
            >
              {totalViews === 0 ? (
                '0 / 0'
              ) : (
                <>
                  {viewMode === 'source' ? 'أصلية ' : 'وجه PDF '}
                  <span style={{ color: 'var(--accent)' }}>{index + 1}</span>
                  <span style={{ color: 'var(--ink-muted)' }} className="font-bold">
                    {' '}
                    / {totalViews}
                  </span>
                </>
              )}
            </div>
            <div
              className="text-[9.5px] font-semibold tnum"
              style={{ color: 'var(--ink-muted)' }}
            >
              {item.settings.paperSize} ({PAPER_DIMENSIONS_MM[item.settings.paperSize]})
              {plan.blankSlotsAdded > 0 && viewMode === 'imposed'
                ? ` • +${plan.blankSlotsAdded} فارغة`
                : ''}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setIndex((i) => Math.min(Math.max(0, totalViews - 1), i + 1))
            }
            disabled={
              index >= totalViews - 1 || totalViews === 0 || viewMode === 'grid'
            }
            className="studio-btn-secondary h-8 px-3 text-[11.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <span>التالي</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        {panel}
      </div>
    );
  }

  return panel;
};
