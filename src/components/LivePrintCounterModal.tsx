import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Loader2,
  Minimize2,
  OctagonX,
  Printer,
  RefreshCw,
  Share2,
  Smartphone,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  ActiveSpoolSession,
  GeneratedPrintJob,
  ImpositionProgress,
} from '../types/print';
import type { TooltipLanguage } from '../types/preferences';
import {
  canWebSharePdf,
  downloadPdfJob,
  formatFileSize,
  isCapacitorNative,
  openPdfInNativeViewer,
  sharePdfFile,
  writeAndSharePdfCapacitor,
} from '../engine/nativePrint';
import {
  isElectronDesktop,
  openJobViaDesktopViewer,
  saveJobViaDesktopDialog,
} from '../engine/windowsPrinters';
import { evictPdfCache, renderPdfPageDataUrl } from '../engine/pdfRenderer';
import { formatMoney } from '../utils/pricing';

interface LivePrintCounterModalProps {
  progress: ImpositionProgress | null;
  job: GeneratedPrintJob | null;
  session: ActiveSpoolSession | null;
  error: string | null;
  statusNote: string | null;
  currencyLabel: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onCancelPrint: () => void;
  onReprint: () => void;
  onMinimize: () => void;
  onClose: () => void;
  tooltipLanguage?: TooltipLanguage;
}

function formatEta(seconds: number): string {
  if (seconds <= 0) return 'لحظات...';
  if (seconds < 60) return `~${Math.ceil(seconds)} ث`;
  const m = Math.floor(seconds / 60);
  const s = Math.ceil(seconds % 60);
  return `${m} د ${s} ث`;
}

export const LivePrintCounterModal: React.FC<LivePrintCounterModalProps> = ({
  progress,
  job,
  session,
  error,
  statusNote,
  currencyLabel,
  soundEnabled,
  onToggleSound,
  onCancelPrint,
  onReprint,
  onMinimize,
  onClose,
  tooltipLanguage = 'ar',
}) => {
  const tr = (ar: string, en: string) =>
    tooltipLanguage === 'en' ? en : ar;
  const [actionMsg, setActionMsg] = useState<string | null>(statusNote);
  const [busyAction, setBusyAction] = useState(false);

  // Built-in final generated PDF page verifier
  const [showVerifier, setShowVerifier] = useState(false);
  const [verifyPage, setVerifyPage] = useState(1);
  const [verifyImg, setVerifyImg] = useState<string | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);

  const outputCacheKey = job ? `out_${job.jobId}` : '';

  useEffect(() => {
    setActionMsg(statusNote);
  }, [statusNote, job?.jobId]);

  useEffect(() => {
    setVerifyPage(1);
    setVerifyImg(null);
    setShowVerifier(false);
  }, [job?.jobId]);

  useEffect(() => {
    return () => {
      if (outputCacheKey) evictPdfCache(outputCacheKey);
    };
  }, [outputCacheKey]);

  useEffect(() => {
    if (!showVerifier || !job) return;
    let cancelled = false;
    setVerifyLoading(true);
    renderPdfPageDataUrl(outputCacheKey, job.pdfBytes, verifyPage, 620, {
      jpegQuality: 0.85,
    })
      .then((res) => {
        if (!cancelled) {
          setVerifyImg(res.dataUrl);
          setVerifyLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVerifyImg(null);
          setVerifyLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [showVerifier, job, outputCacheKey, verifyPage]);

  const isDesktop = isElectronDesktop();
  const isCapacitor = isCapacitorNative();
  const supportsShare = job ? canWebSharePdf(job) : false;

  const isBuilding = !job && !error && Boolean(progress);
  const isPrintingActive =
    session?.phase === 'printing' || session?.phase === 'spooling';
  const isCompleted = session?.phase === 'completed';
  const isCancelled = session?.phase === 'cancelled';

  const totalSheets = Math.max(
    1,
    session?.totalPhysicalSheets ?? job?.totalPhysicalSheets ?? 1
  );
  const printedSheets = Math.min(
    totalSheets,
    Math.max(0, session?.printedSheets ?? 0)
  );
  const remainingSheets = Math.max(0, totalSheets - printedSheets);
  const pct = isCompleted
    ? 100
    : Math.min(99, Math.round((printedSheets / totalSheets) * 100));

  // Circular SVG gauge geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  const stepIndex = isBuilding
    ? 0
    : session?.phase === 'spooling'
      ? 1
      : session?.phase === 'printing'
        ? 2
        : isCompleted
          ? 3
          : 2;

  const handleOpenViewer = async () => {
    if (!job) return;
    setBusyAction(true);
    try {
      if (isDesktop) {
        const res = await openJobViaDesktopViewer(job);
        setActionMsg(
          res.ok
            ? 'تم فتح ملف PDF في عارض الويندوز الافتراضي.'
            : res.error || 'تعذر فتح الملف.'
        );
      } else if (isCapacitor) {
        const res = await writeAndSharePdfCapacitor(job);
        setActionMsg(
          res.message || res.error || 'تم إرسال الملف إلى خدمة طباعة Android.'
        );
      } else {
        const ok = openPdfInNativeViewer(job);
        setActionMsg(
          ok
            ? `تم فتح ملف PDF الحقيقي (${job.totalOutputPdfPages} صفحة) في عارض النظام — اضغط طباعة داخل العارض.`
            : 'قام المتصفح بحظر النافذة المنبثقة — استخدم زر "حفظ PDF" ثم افتحه للطباعة.'
        );
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleSavePdf = async () => {
    if (!job) return;
    setBusyAction(true);
    try {
      if (isDesktop) {
        const res = await saveJobViaDesktopDialog(job);
        if (res.ok && res.path) {
          setActionMsg(`تم حفظ الملف في: ${res.path}`);
        } else if (!res.cancelled && res.error) {
          setActionMsg(`تعذر الحفظ: ${res.error}`);
        }
      } else {
        const res = await downloadPdfJob(job);
        setActionMsg(res.message);
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleShare = async () => {
    if (!job) return;
    setBusyAction(true);
    try {
      const res = await sharePdfFile(job);
      if (res.ok) {
        setActionMsg(res.message || 'تمت مشاركة ملف PDF بنجاح.');
      } else if (!res.cancelled && res.message) {
        setActionMsg(res.message);
      }
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/72 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBuilding) {
          if (isPrintingActive) onMinimize();
          else onClose();
        }
      }}
    >
      <div className="w-full max-w-xl max-h-[93dvh] studio-panel animate-modal-in shadow-[0_26px_76px_rgba(0,0,0,0.68)]">
        {/* DARKER TOP HEADER BAR */}
        <div className="studio-panel-header flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: error
                  ? 'var(--danger-soft)'
                  : isCompleted
                    ? 'var(--ok-soft)'
                    : 'var(--accent-soft)',
                color: error
                  ? 'var(--danger-fg)'
                  : isCompleted
                    ? 'var(--ok-fg)'
                    : 'var(--accent)',
                border: '1px solid var(--accent-border)',
              }}
            >
              {error ? (
                <AlertCircle className="w-5 h-5" />
              ) : isCompleted ? (
                <FileCheck2 className="w-5 h-5" />
              ) : (
                <Printer
                  className={`w-5 h-5 ${isPrintingActive || isBuilding ? 'animate-pulse' : ''}`}
                />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] font-extrabold truncate">
                {error
                  ? 'تعذر تجهيز / إرسال الطباعة'
                  : isBuilding
                    ? 'جاري تجهيز وتجميع ملف PDF...'
                    : isCompleted
                      ? 'اكتملت الطباعة بنجاح!'
                      : isCancelled
                        ? 'تم إلغاء أمر الطباعة'
                        : 'عدّاد الطباعة المباشر'}
              </h2>
              <p className="text-[10.5px] studio-panel-sub truncate tnum">
                {job
                  ? `#${job.jobId} • ${formatFileSize(job.fileSizeBytes)} • ${session?.printerName || job.primaryPrinterName}`
                  : 'محرك PDF-Lib + الطباعة المباشرة السريعة'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              title={
                soundEnabled
                  ? tr('إيقاف صوت التنبيه عند الانتهاء', 'Mute completion sound')
                  : tr('تشغيل صوت تنبيه عند انتهاء الطباعة', 'Play a sound when printing completes')
              }
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              aria-label={tr('تنبيه صوتي', 'Sound notification')}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              ) : (
                <VolumeX className="w-4 h-4 opacity-60" />
              )}
            </button>

            {isPrintingActive && (
              <button
                type="button"
                onClick={onMinimize}
                title={tr('تصغير العدّاد في الشريط السفلي والعمل على ملفات أخرى', 'Minimize counter to the bottom bar and keep working')}
                className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">تصغير</span>
              </button>
            )}

            {!isBuilding && (
              <button
                type="button"
                onClick={isPrintingActive ? onMinimize : onClose}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/40 text-white flex items-center justify-center cursor-pointer"
                aria-label={tr('إغلاق', 'Close')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* 4-STEP PIPELINE STEPPER */}
          {!error && (
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {[
                { label: '1. تجميع PDF' },
                { label: '2. إرسال سريع' },
                { label: '3. جاري الطباعة' },
                { label: '4. مكتمل' },
              ].map((st, idx) => {
                const done = idx < stepIndex || (isCompleted && idx === 3);
                const active = idx === stepIndex && !isCompleted && !isCancelled;
                return (
                  <div key={st.label} className="space-y-1">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        active ? 'animate-pulse' : ''
                      }`}
                      style={{
                        background: done
                          ? '#10b981'
                          : active
                            ? 'var(--accent)'
                            : 'var(--card-border)',
                      }}
                    />
                    <span
                      className="block text-[9.5px] font-extrabold truncate"
                      style={{
                        color: done
                          ? 'var(--ok-fg)'
                          : active
                            ? 'var(--accent)'
                            : 'var(--ink-muted)',
                      }}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* PHASE 1: BUILDING PDF */}
          {isBuilding && progress && (
            <div className="py-8 px-3 text-center space-y-4">
              <div
                className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center border"
                style={{
                  background: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent)',
                }}
              >
                <Loader2 className="w-10 h-10 animate-spin" />
              </div>
              <div>
                <p
                  className="text-[15px] font-extrabold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {progress.message}
                </p>
                <p
                  className="text-[12px] mt-1 tnum font-semibold"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  ملف {progress.currentFileIndex + 1} من {progress.totalFiles} — يتم
                  بناء ملف PDF حقيقي بجميع الصفحات بجودة فيكتور أصلية
                </p>
              </div>
              <div className="max-w-sm mx-auto">
                <div
                  className="h-2.5 w-full rounded-full overflow-hidden"
                  style={{ background: 'var(--input-bg)' }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{
                      width: `${progress.percent}%`,
                      background: 'var(--panel-header-stripe)',
                    }}
                  />
                </div>
                <div
                  className="mt-2 text-sm font-black tnum"
                  style={{ color: 'var(--accent)' }}
                >
                  {progress.percent}%
                </div>
              </div>
            </div>
          )}

          {/* ERROR VIEW */}
          {error && (
            <div className="space-y-4">
              <div className="rounded-2xl badge-danger p-4 text-[13px] font-bold leading-relaxed">
                {error}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="studio-btn-secondary w-full h-10 text-sm font-extrabold cursor-pointer"
              >
                العودة لطابور الطباعة
              </button>
            </div>
          )}

          {/* PHASE 2-4: LIVE REMAINING-PAGES SPOOLER HUD */}
          {job && session && (
            <>
              {/* Hero Circular Countdown Card */}
              <div
                className="studio-card p-5 relative overflow-hidden"
                style={{
                  background: 'var(--panel-bg-subtle)',
                  borderColor: isCompleted
                    ? 'var(--ok-border)'
                    : isCancelled
                      ? 'var(--danger-border)'
                      : 'var(--accent-border)',
                }}
              >
                {/* Mode badge row */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-accent text-[10px] font-black">
                    <Zap className="w-3 h-3" />
                    <span>{session.engineLabel}</span>
                  </span>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                      session.isSimulated ? 'badge-info' : 'badge-ok'
                    }`}
                  >
                    {session.isSimulated
                      ? 'عدّاد معاينة ويب • PDF جاهز'
                      : session.windowsJobId
                        ? `Windows Job #${session.windowsJobId}`
                        : 'Windows Spooler المباشر'}
                  </span>
                </div>

                {/* Giant Circular Remaining Sheets Gauge */}
                <div className="flex flex-col items-center justify-center">
                  <div className="relative w-[176px] h-[176px] flex items-center justify-center">
                    {isPrintingActive && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-2 rounded-full border-2 animate-ring-pulse"
                        style={{ borderColor: 'var(--accent)' }}
                      />
                    )}

                    <svg
                      className="w-full h-full -rotate-90"
                      viewBox="0 0 176 176"
                    >
                      <circle
                        cx="88"
                        cy="88"
                        r={radius}
                        fill="none"
                        stroke="var(--card-border)"
                        strokeWidth="12"
                      />
                      <circle
                        cx="88"
                        cy="88"
                        r={radius}
                        fill="none"
                        stroke={
                          isCompleted
                            ? '#10b981'
                            : isCancelled
                              ? '#f43f5e'
                              : 'var(--accent)'
                        }
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        style={{
                          transition: 'stroke-dashoffset 450ms ease',
                          filter: isCompleted
                            ? 'drop-shadow(0 0 8px rgba(16,185,129,0.55))'
                            : 'drop-shadow(0 0 8px var(--accent-border))',
                        }}
                      />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-1" />
                          <span
                            className="text-[15px] font-black"
                            style={{ color: 'var(--ok-fg)' }}
                          >
                            مكتملة 100%
                          </span>
                          <span
                            className="text-[11px] font-bold tnum mt-0.5"
                            style={{ color: 'var(--ink-secondary)' }}
                          >
                            {totalSheets} ورقة مطبوعة
                          </span>
                        </>
                      ) : isCancelled ? (
                        <>
                          <OctagonX className="w-10 h-10 text-rose-400 mb-1" />
                          <span
                            className="text-[14px] font-black"
                            style={{ color: 'var(--danger-fg)' }}
                          >
                            تم الإلغاء
                          </span>
                          <span
                            className="text-[10.5px] font-bold tnum"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            طُبع {printedSheets} / {totalSheets}
                          </span>
                        </>
                      ) : (
                        <>
                          <span
                            className="text-[10.5px] font-extrabold tracking-wide"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            فاضل للطباعة
                          </span>
                          <span
                            className="text-[46px] font-black leading-none tnum my-0.5"
                            style={{ color: 'var(--accent)' }}
                          >
                            {remainingSheets}
                          </span>
                          <span
                            className="text-[11.5px] font-extrabold"
                            style={{ color: 'var(--ink-primary)' }}
                          >
                            {remainingSheets === 1 ? 'ورقة واحدة' : 'ورقة'} •{' '}
                            <span className="tnum">{pct}%</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Live status sentence */}
                  <p
                    className="mt-2.5 text-[12px] font-bold text-center"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {session.spoolerStatusText}
                  </p>
                </div>

                {/* Animated Paper-Feed Conveyor Track */}
                {isPrintingActive && (
                  <div className="mt-4 space-y-1">
                    <div
                      className="relative h-9 rounded-xl overflow-hidden border flex items-center justify-center animate-conveyor"
                      style={{
                        backgroundColor: 'var(--input-bg)',
                        borderColor: 'var(--accent-border)',
                      }}
                    >
                      {[0, 0.55, 1.1].map((delay, i) => (
                        <div
                          key={i}
                          className="absolute flex items-center justify-center w-6 h-7 rounded-[3px] bg-white border border-slate-300 shadow-md animate-sheet-feed"
                          style={{ animationDelay: `${delay}s` }}
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-700" />
                        </div>
                      ))}
                      <div className="relative z-10 px-2.5 py-0.5 rounded-full bg-black/65 text-[10px] font-black text-white tnum backdrop-blur-xs">
                        سرعة السحب: ~{session.ppmSpeed} ورقة / دقيقة
                      </div>
                    </div>
                  </div>
                )}

                {/* 4 Live Counter Tiles */}
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="studio-card p-2">
                    <div
                      className="text-[9.5px] font-bold"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      فاضل (المتبقي)
                    </div>
                    <div
                      className="text-lg font-black tnum"
                      style={{ color: 'var(--accent)' }}
                    >
                      {remainingSheets}
                    </div>
                  </div>
                  <div className="studio-card p-2">
                    <div
                      className="text-[9.5px] font-bold"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      تمت طباعتها
                    </div>
                    <div
                      className="text-lg font-black tnum"
                      style={{ color: 'var(--ok-fg)' }}
                    >
                      {printedSheets}
                    </div>
                  </div>
                  <div className="studio-card p-2">
                    <div
                      className="text-[9.5px] font-bold"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      الإجمالي (ورق)
                    </div>
                    <div
                      className="text-lg font-black tnum"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {totalSheets}
                    </div>
                  </div>
                  <div className="studio-card p-2">
                    <div
                      className="text-[9.5px] font-bold inline-flex items-center gap-0.5 justify-center"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Clock className="w-2.5 h-2.5" />
                      <span>الوقت المتبقي</span>
                    </div>
                    <div
                      className="text-[14px] font-black tnum leading-7"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {isCompleted
                        ? 'تم ✓'
                        : isCancelled
                          ? '—'
                          : formatEta(session.etaSeconds)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Controls */}
              <div className="space-y-2">
                {isPrintingActive && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onMinimize}
                      className="studio-btn-secondary h-10 text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Minimize2 className="w-4 h-4" />
                      <span>تصغير ومتابعة العمل</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCancelPrint}
                      className="studio-btn-danger h-10 text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <OctagonX className="w-4 h-4" />
                      <span>إلغاء أمر الطباعة</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleOpenViewer}
                  className="studio-btn-primary w-full h-11 text-[13px] font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isCapacitor ? (
                    <Smartphone className="w-4 h-4" />
                  ) : (
                    <ExternalLink className="w-4 h-4" />
                  )}
                  <span>
                    {isDesktop
                      ? 'فتح ملف PDF الناتج للمراجعة'
                      : isCapacitor
                        ? 'فتح للطباعة (Android Print / PDF)'
                        : `فتح ملف PDF للطباعة (${job.totalOutputPdfPages} صفحة)`}
                  </span>
                </button>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleSavePdf}
                    className="studio-btn-secondary h-9 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    <span>{isDesktop ? 'حفظ باسم PDF' : 'تحميل PDF'}</span>
                  </button>

                  {!isDesktop && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleShare}
                      className="studio-btn-secondary h-9 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                      <span>{supportsShare ? 'مشاركة / طابعة' : 'مشاركة'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isPrintingActive}
                    onClick={onReprint}
                    className={`studio-btn-secondary h-9 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      isDesktop ? '' : 'col-span-2 sm:col-span-1'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    <span>إعادة الطباعة</span>
                  </button>
                </div>
              </div>

              {actionMsg && (
                <div className="rounded-xl badge-info px-3 py-2 text-[11.5px] font-bold leading-relaxed">
                  {actionMsg}
                </div>
              )}

              {/* Expandable Final PDF Verifier */}
              <div className="studio-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowVerifier((v) => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11.5px] font-extrabold hover:bg-white/5 cursor-pointer"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <span className="inline-flex items-center gap-2">
                    {showVerifier ? (
                      <EyeOff className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    ) : (
                      <Eye className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    )}
                    <span>
                      فحص صفحات الـ PDF الناتج ({job.totalOutputPdfPages} ص)
                    </span>
                  </span>
                  <span className="text-[10.5px] font-bold" style={{ color: 'var(--accent)' }}>
                    {showVerifier ? 'إخفاء' : 'عرض'}
                  </span>
                </button>

                {showVerifier && (
                  <div
                    className="border-t"
                    style={{ borderColor: 'var(--card-border)' }}
                  >
                    <div className="preview-stage p-3 flex flex-col items-center justify-center min-h-[210px]">
                      {verifyLoading && !verifyImg ? (
                        <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                      ) : verifyImg ? (
                        <img
                          src={verifyImg}
                          alt={`صفحة ناتجة ${verifyPage}`}
                          className="max-h-[260px] max-w-full rounded-[2px] paper-sheet-shadow bg-white"
                        />
                      ) : (
                        <span className="text-xs text-slate-300">
                          تعذر عرض الصفحة
                        </span>
                      )}
                    </div>
                    <div
                      className="px-3 py-2 flex items-center justify-between gap-2"
                      style={{ background: 'var(--panel-bg-subtle)' }}
                    >
                      <button
                        type="button"
                        disabled={verifyPage <= 1}
                        onClick={() => setVerifyPage((p) => Math.max(1, p - 1))}
                        className="studio-btn-secondary h-7 px-2.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                        <span>السابق</span>
                      </button>
                      <span
                        className="text-[11.5px] font-black tnum"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        صفحة{' '}
                        <span style={{ color: 'var(--accent)' }}>{verifyPage}</span>{' '}
                        / {job.totalOutputPdfPages}
                      </span>
                      <button
                        type="button"
                        disabled={verifyPage >= job.totalOutputPdfPages}
                        onClick={() =>
                          setVerifyPage((p) =>
                            Math.min(job.totalOutputPdfPages, p + 1)
                          )
                        }
                        className="studio-btn-secondary h-7 px-2.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>التالي</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Job Ticket Summary */}
              <div className="studio-card p-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-extrabold"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    تذكرة أمر الطباعة (Job Ticket)
                  </span>
                  <span
                    className="font-black tnum"
                    style={{ color: 'var(--ok-fg)' }}
                  >
                    {formatMoney(job.totalCost, currencyLabel)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded badge-warn">
                    الدرج: {session.trayLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded badge-info">
                    {session.duplexLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded badge-accent">
                    {session.colorLabel}
                  </span>
                </div>
                <div
                  className="pt-1.5 border-t max-h-24 overflow-y-auto space-y-0.5 text-[10px]"
                  style={{
                    borderColor: 'var(--card-border)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  {job.summaryLines.map((ln, idx) => (
                    <div
                      key={idx}
                      style={
                        ln.startsWith('•')
                          ? { color: 'var(--ink-primary)', fontWeight: 800 }
                          : undefined
                      }
                    >
                      {ln}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
