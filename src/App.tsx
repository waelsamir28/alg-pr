import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  History,
  Leaf,
  ListOrdered,
  Loader2,
  Maximize2,
  MessageCircle,
  Printer,
  SlidersHorizontal,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  ActiveSpoolSession,
  GeneratedPrintJob,
  ImpositionProgress,
  LicenseState,
  PricingConfig,
  PrintButtonPhase,
  PrintSettings,
  QueueItem,
  ThemeId,
  WindowsPrinter,
} from './types/print';
import {
  getNextThemeId,
  getThemeMeta,
  loadSavedTheme,
  saveTheme,
} from './themes/themes';
import { useActivation } from './hooks/useActivation';
import { useFullscreen } from './hooks/useFullscreen';
import {
  buildWhatsAppOrderUrl,
  calculateItemCost,
  formatMoney,
  loadPricingConfig,
  savePricingConfig,
} from './utils/pricing';
import {
  createSampleTestPdf,
  ingestFileToQueueItem,
  mergeQueueItemsToSinglePdf,
} from './engine/fileConverter';
import {
  DUPLEX_LABELS,
  formatTrayLabel,
  generateImposedPdf,
  parsePageRange,
} from './engine/pdfImposition';
import { evictPdfCache } from './engine/pdfRenderer';
import {
  isCapacitorNative,
  writeAndSharePdfCapacitor,
} from './engine/nativePrint';
import {
  cancelWindowsSpoolerJob,
  checkDesktopFastEngine,
  discoverWindowsPrinters,
  isElectronDesktop,
  openWindowsPrintQueue,
  openWindowsPrinterProperties,
  playCompletionChime,
  pollWindowsSpooler,
  sendJobToWindowsPrinter,
} from './engine/windowsPrinters';
import { SplashScreen } from './components/SplashScreen';
import { PasswordGate } from './components/PasswordGate';
import { PrinterAndQueuePanel } from './components/PrinterAndQueuePanel';
import { InlineSettingsPanel } from './components/InlineSettingsPanel';
import { LiveSheetPreview } from './components/LiveSheetPreview';
import { AdminPriceModal } from './components/AdminPriceModal';
import { BrandShowcaseModal } from './components/BrandShowcaseModal';
import { LivePrintCounterModal } from './components/LivePrintCounterModal';
import { HeroBanner } from './components/HeroBanner';
import { WorkspaceSettingsModal, type SessionPersistenceStatus } from './components/WorkspaceSettingsModal';
import type {
  ShortcutAction,
  WorkspacePreferences,
} from './types/preferences';
import {
  findPreset,
  loadWorkspacePreferences,
  matchesShortcut,
  resolveBannerVariant,
  saveWorkspacePreferences,
  shortcutLabel,
} from './utils/preferences';
import {
  clearSessionSnapshot,
  loadSessionSnapshot,
  saveSessionSnapshot,
} from './utils/sessionStorage';

type MobileTab = 'queue' | 'settings' | 'preview';

interface ToastNotice {
  id: number;
  kind: 'info' | 'success' | 'error';
  text: string;
}

const ACCEPTED_FILES =
  '.pdf,.docx,.pptx,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp,.bmp,application/pdf,image/*';

export function App() {
  const {
    state: activation,
    trialDays,
    finishSplash,
    activate,
    openUpgrade,
    closeUpgrade,
    showExpired,
    canUseWorkspace,
    lock,
  } = useActivation();
  const { stage } = activation;
  const { mode: fullscreenMode, toggle: toggleFullscreen } = useFullscreen();

  // 5-Theme Magic Switcher state
  const [themeId, setThemeId] = useState<ThemeId>(() => loadSavedTheme());
  const [preferences, setPreferences] = useState<WorkspacePreferences>(() =>
    loadWorkspacePreferences()
  );
  const [showWorkspaceSettings, setShowWorkspaceSettings] = useState(false);
  const [sessionStatus, setSessionStatus] =
    useState<SessionPersistenceStatus>('loading');
  const sessionHydratedRef = useRef(false);

  // Windows Printer auto-discovery state
  const [printers, setPrinters] = useState<WindowsPrinter[]>([]);
  const [selectedPrinterName, setSelectedPrinterName] = useState<string>('');
  const [isLiveWindows, setIsLiveWindows] = useState<boolean>(false);
  const [hasSumatra, setHasSumatra] = useState<boolean>(false);
  const [isScanningPrinters, setIsScanningPrinters] = useState<boolean>(false);
  const [printerError, setPrinterError] = useState<string | null>(null);

  // Print queue & pricing
  const [pricing, setPricing] = useState<PricingConfig>(() => loadPricingConfig());
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('queue');

  // Modals
  const [fullscreenPreview, setFullscreenPreview] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showBrandShowcase, setShowBrandShowcase] = useState(false);

  // Drag / import / toast
  const [isDragging, setIsDragging] = useState(false);
  const [importingLabel, setImportingLabel] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // Live Print Counter & Spooler state
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printProgress, setPrintProgress] = useState<ImpositionProgress | null>(
    null
  );
  const [generatedJob, setGeneratedJob] = useState<GeneratedPrintJob | null>(
    null
  );
  const [spoolSession, setSpoolSession] = useState<ActiveSpoolSession | null>(
    null
  );
  const [printError, setPrintError] = useState<string | null>(null);
  const [printStatusNote, setPrintStatusNote] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [lastPrintedItems, setLastPrintedItems] = useState<QueueItem[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const spoolTimerRef = useRef<number | null>(null);
  const documentTokenRef = useRef<string | undefined>(undefined);
  const lastPrintedItemsRef = useRef<QueueItem[]>([]);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Apply data-theme attribute to <html> cleanly
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', themeId);
    const meta = getThemeMeta(themeId);
    const themeColorEl = document.querySelector('meta[name="theme-color"]');
    if (themeColorEl) {
      themeColorEl.setAttribute('content', meta.swatch.headerBar);
    }
    saveTheme(themeId);
  }, [themeId]);

  // Persist workspace preferences and expose accessibility modes to CSS.
  useEffect(() => {
    saveWorkspacePreferences(preferences);
    const root = document.documentElement;
    root.setAttribute(
      'data-reduced-motion',
      preferences.reducedMotion ? 'true' : 'false'
    );
    root.setAttribute(
      'data-contrast',
      preferences.highContrast ? 'high' : 'normal'
    );
    root.setAttribute(
      'data-keyboard-nav',
      preferences.keyboardNavigation ? 'true' : 'false'
    );
  }, [preferences]);

  const resolvedBanner = useMemo(
    () => resolveBannerVariant(preferences.bannerVariant, themeId),
    [preferences.bannerVariant, themeId]
  );

  const toggleBanner = useCallback(() => {
    setPreferences((prev) => ({ ...prev, bannerHidden: !prev.bannerHidden }));
  }, []);

  const showToast = useCallback(
    (kind: ToastNotice['kind'], text: string, duration = 3400) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      const id = Date.now();
      setToast({ id, kind, text });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, duration);
    },
    []
  );

  // Restore the previous local session (files, per-file settings and last job).
  useEffect(() => {
    let cancelled = false;

    if (!preferences.persistSession) {
      sessionHydratedRef.current = true;
      setSessionStatus('disabled');
      return () => {
        cancelled = true;
      };
    }

    setSessionStatus('loading');
    void loadSessionSnapshot().then((snapshot) => {
      if (cancelled) return;
      if (snapshot && snapshot.queue.length > 0) {
        setQueue(snapshot.queue);
        setSelectedId(
          snapshot.selectedId &&
            snapshot.queue.some((item) => item.id === snapshot.selectedId)
            ? snapshot.selectedId
            : (snapshot.queue[0]?.id ?? null)
        );
        setLastPrintedItems(snapshot.lastPrintedItems);
        lastPrintedItemsRef.current = snapshot.lastPrintedItems;
        showToast(
          'info',
          `تمت استعادة ${snapshot.queue.length} ملف وإعداداتها من الجلسة السابقة.`,
          3600
        );
      } else if (snapshot && snapshot.lastPrintedItems.length > 0) {
        setLastPrintedItems(snapshot.lastPrintedItems);
        lastPrintedItemsRef.current = snapshot.lastPrintedItems;
      }
      sessionHydratedRef.current = true;
      setSessionStatus('saved');
    });

    return () => {
      cancelled = true;
    };
    // Intentionally run once on startup; subsequent saves are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save a debounced IndexedDB snapshot so large PDF bytes never touch localStorage.
  useEffect(() => {
    if (!sessionHydratedRef.current) return;
    if (!preferences.persistSession) {
      setSessionStatus('disabled');
      void clearSessionSnapshot();
      return;
    }

    setSessionStatus('saving');
    const timer = window.setTimeout(() => {
      void saveSessionSnapshot(queue, selectedId, lastPrintedItems).then((ok) => {
        setSessionStatus(ok ? 'saved' : 'error');
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [queue, selectedId, lastPrintedItems, preferences.persistSession]);

  // Flush immediately when the window is backgrounded/closed so the latest
  // queue settings and last job are not lost inside the debounce window.
  useEffect(() => {
    const flush = () => {
      if (!sessionHydratedRef.current || !preferences.persistSession) return;
      void saveSessionSnapshot(queue, selectedId, lastPrintedItems);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [lastPrintedItems, preferences.persistSession, queue, selectedId]);

  const applyThemeWithFlash = useCallback(
    (next: ThemeId, announce = true) => {
      const root = document.documentElement;
      root.classList.add('theme-flash');
      setThemeId(next);
      window.setTimeout(() => root.classList.remove('theme-flash'), 340);
      if (announce) {
        const meta = getThemeMeta(next);
        showToast('info', `✨ تم تفعيل ثيم: ${meta.name} (${meta.styleTag})`, 2200);
      }
    },
    [showToast]
  );

  const handleCycleTheme = useCallback(() => {
    const next = getNextThemeId(themeId);
    applyThemeWithFlash(next, stage === 'workspace');
  }, [themeId, applyThemeWithFlash, stage]);

  const stopSpoolTracker = useCallback(() => {
    if (spoolTimerRef.current !== null) {
      window.clearInterval(spoolTimerRef.current);
      spoolTimerRef.current = null;
    }
  }, []);

  // Cleanup Blob URLs & timers on unmount
  useEffect(() => {
    return () => {
      stopSpoolTracker();
      if (generatedJob?.blobUrl) {
        URL.revokeObjectURL(generatedJob.blobUrl);
      }
    };
  }, [generatedJob, stopSpoolTracker]);

  // Auto-discover installed Windows printers immediately on startup
  const scanPrinters = useCallback(
    async (silent = false) => {
      setIsScanningPrinters(true);
      setPrinterError(null);
      try {
        const [engineInfo, discovered] = await Promise.all([
          checkDesktopFastEngine(),
          discoverWindowsPrinters(),
        ]);
        setHasSumatra(engineInfo.hasSumatra);
        setIsLiveWindows(discovered.isLiveWindows);
        setPrinters(discovered.printers);
        setPrinterError(discovered.error ?? null);

        if (discovered.printers.length > 0) {
          setSelectedPrinterName((curr) => {
            if (curr && discovered.printers.some((p) => p.name === curr)) {
              return curr;
            }
            const def =
              discovered.printers.find((p) => p.isDefault && p.isOnline) ??
              discovered.printers.find((p) => p.isDefault) ??
              discovered.printers.find((p) => p.isOnline) ??
              discovered.printers[0];
            return def?.name ?? '';
          });

          if (!silent) {
            showToast(
              'success',
              discovered.isLiveWindows
                ? `تم اكتشاف ${discovered.printers.length} طابعة مثبتة على ويندوز.`
                : `تم تحديث قائمة الطابعات (${discovered.printers.length} طابعات — معاينة ويب).`
            );
          }
        }
      } finally {
        setIsScanningPrinters(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void scanPrinters(true);
  }, [scanPrinters]);

  const activePrinter = useMemo(
    () =>
      printers.find((p) => p.name === selectedPrinterName) ??
      printers.find((p) => p.isDefault) ??
      printers[0] ??
      null,
    [printers, selectedPrinterName]
  );

  const handleUnlocked = useCallback((newLicense: LicenseState) => {
    activate(newLicense);
    if (newLicense.type === 'lifetime') showToast('success', 'تم تفعيل البرنامج مدى الحياة.');
  }, [activate, showToast]);

  useEffect(() => {
    if (stage !== 'gate') return;
    setShowAdminModal(false);
    setShowBrandShowcase(false);
    setFullscreenPreview(false);
    setIsDragging(false);
  }, [stage]);

  const handleSavePricing = useCallback(
    (next: PricingConfig) => {
      setPricing(next);
      savePricingConfig(next);
      showToast('success', 'تم حفظ قائمة الأسعار بنجاح.');
    },
    [showToast]
  );

  const handleOpenDriverProps = useCallback(async () => {
    if (!activePrinter) return;
    if (isElectronDesktop()) {
      const ok = await openWindowsPrinterProperties(activePrinter.name);
      if (!ok) showToast('error', 'تعذر فتح خصائص تعريف الطابعة.');
    } else {
      showToast(
        'info',
        `عند تثبيت البرنامج كملف Windows EXE سيفتح زر "خصائص التعريف" نافذة تعريف (${activePrinter.name}) الأصلية فوراً.`,
        4200
      );
    }
  }, [activePrinter, showToast]);

  const handleOpenWindowsQueue = useCallback(async () => {
    if (!activePrinter) return;
    if (isElectronDesktop()) {
      const ok = await openWindowsPrintQueue(activePrinter.name);
      if (!ok) showToast('error', 'تعذر فتح نافذة طابور الويندوز.');
    } else {
      showToast(
        'info',
        `في نسخة Windows EXE يفتح هذا الزر طابور الطباعة الفعلي في ويندوز لـ (${activePrinter.name}).`,
        4200
      );
    }
  }, [activePrinter, showToast]);

  // Multi-file ingestion
  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const added: QueueItem[] = [];
      const errors: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setImportingLabel(`جاري معالجة (${i + 1}/${files.length}): ${file.name}`);
        try {
          const item = await ingestFileToQueueItem(file);
          added.push(item);
        } catch (err) {
          errors.push(
            err instanceof Error
              ? err.message
              : `تعذر قراءة الملف "${file.name}"`
          );
        }
      }

      setImportingLabel(null);

      if (added.length > 0) {
        setQueue((prev) => [...prev, ...added]);
        setSelectedId(added[0].id);
        const converted = added.filter((a) => a.sourceType !== 'pdf').length;
        showToast(
          'success',
          converted > 0
            ? `تمت إضافة ${added.length} ملف (وتحويل ${converted} تلقائياً إلى PDF).`
            : added.length === 1
              ? `تمت إضافة "${added[0].name}" (${added[0].totalPages} صفحة).`
              : `تمت إضافة ${added.length} ملفات إلى طابور الطباعة.`
        );
      }

      if (errors.length > 0) {
        showToast('error', errors[0], 5000);
      }
    },
    [showToast]
  );

  const handleAddSamplePdf = useCallback(
    async (pages: number) => {
      if (importingLabel) return;
      setImportingLabel(`جاري إنشاء ملف تجريبي (${pages} صفحة)...`);
      try {
        const sample = await createSampleTestPdf(pages);
        setQueue((prev) => [...prev, sample]);
        setSelectedId(sample.id);
        showToast(
          'success',
          `تم إنشاء ملف اختباري حقيقي (${pages} صفحة) — جرّب البوكليت والأدراج والعدّاد المباشر!`
        );
      } catch {
        showToast('error', 'تعذر إنشاء الملف التجريبي.');
      } finally {
        setImportingLabel(null);
      }
    },
    [importingLabel, showToast]
  );

  const handleMergeImages = useCallback(async () => {
    const imgItems = queue.filter((q) => q.sourceType === 'image');
    if (imgItems.length < 2) return;
    setImportingLabel(`جاري دمج ${imgItems.length} صور في ملف PDF واحد...`);
    try {
      const merged = await mergeQueueItemsToSinglePdf(
        imgItems,
        `ألبوم_${imgItems.length}_صور.pdf`
      );
      imgItems.forEach((it) => evictPdfCache(it.id));
      setQueue((prev) => [
        ...prev.filter((q) => q.sourceType !== 'image'),
        merged,
      ]);
      setSelectedId(merged.id);
      showToast(
        'success',
        `تم دمج ${imgItems.length} صور في ملف PDF واحد (${merged.totalPages} صفحة).`
      );
    } catch {
      showToast('error', 'تعذر دمج الصور.');
    } finally {
      setImportingLabel(null);
    }
  }, [queue, showToast]);

  const handleUpdateItemSettings = useCallback(
    (id: string, patch: Partial<PrintSettings>) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, settings: { ...item.settings, ...patch } }
            : item
        )
      );
    },
    []
  );

  const handleDuplicateItem = useCallback(
    (id: string) => {
      setQueue((prev) => {
        const src = prev.find((i) => i.id === id);
        if (!src) return prev;
        const copyId = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        const copy: QueueItem = {
          ...src,
          id: copyId,
          name: `${src.name.replace(/\.[^.]+$/, '')} (نسخة)${src.name.match(/\.[^.]+$/)?.[0] ?? ''}`,
          pdfBytes: src.pdfBytes.slice(),
          addedAt: Date.now(),
          settings: { ...src.settings },
        };
        const idx = prev.findIndex((i) => i.id === id);
        const next = prev.slice();
        next.splice(idx + 1, 0, copy);
        setSelectedId(copyId);
        return next;
      });
      showToast('info', 'تم تكرار الملف في الطابور — يمكنك ضبط إعدادات مختلفة له.');
    },
    [showToast]
  );

  const handleApplySelectedToAll = useCallback(() => {
    setQueue((prev) => {
      const src = prev.find((i) => i.id === selectedId) ?? prev[0];
      if (!src) return prev;
      const {
        layout,
        bindingDirection,
        paperSize,
        orientation,
        duplex,
        tray,
        color,
        copies,
        drawGuides,
        marginPt,
        forceRasterGrayscale,
        rotateBackSide180,
        quality,
        scaleMode,
        reverseOrder,
        collate,
        addPageNumbers,
        watermarkText,
        fastDirectSpool,
      } = src.settings;
      return prev.map((it) => ({
        ...it,
        settings: {
          ...it.settings,
          layout,
          bindingDirection,
          paperSize,
          orientation,
          duplex,
          tray,
          color,
          copies,
          drawGuides,
          marginPt,
          forceRasterGrayscale,
          rotateBackSide180,
          quality,
          scaleMode,
          reverseOrder,
          collate,
          addPageNumbers,
          watermarkText,
          fastDirectSpool,
        },
      }));
    });
    showToast('success', 'تم تعميم إعدادات الملف المحدد على كل ملفات الطابور.');
  }, [selectedId, showToast]);

  const handleRemoveItem = useCallback((id: string) => {
    evictPdfCache(id);
    setQueue((prev) => {
      const next = prev.filter((item) => item.id !== id);
      setSelectedId((curr) => (curr === id ? (next[0]?.id ?? null) : curr));
      return next;
    });
  }, []);

  const handleClearQueue = useCallback(() => {
    queue.forEach((item) => evictPdfCache(item.id));
    setQueue([]);
    setSelectedId(null);
    setMobileTab('queue');
    setFullscreenPreview(false);
    showToast('info', 'تم تفريغ طابور الملفات.');
  }, [queue, showToast]);

  const handleNewSession = useCallback(() => {
    if (
      (queue.length > 0 || lastPrintedItems.length > 0) &&
      !window.confirm(
        'بدء جلسة جديدة؟ سيتم تفريغ الطابور وحذف آخر أمر محفوظ مع الاحتفاظ بالتفضيلات والإعدادات المسبقة.'
      )
    ) {
      return;
    }

    queue.forEach((item) => evictPdfCache(item.id));
    lastPrintedItems.forEach((item) => evictPdfCache(item.id));
    stopSpoolTracker();
    if (generatedJob?.blobUrl) URL.revokeObjectURL(generatedJob.blobUrl);
    setQueue([]);
    setSelectedId(null);
    setLastPrintedItems([]);
    lastPrintedItemsRef.current = [];
    setGeneratedJob(null);
    setSpoolSession(null);
    setPrintProgress(null);
    setPrintError(null);
    setPrintStatusNote(null);
    setPrintModalOpen(false);
    setMobileTab('queue');
    setFullscreenPreview(false);
    sessionHydratedRef.current = true;
    void clearSessionSnapshot().then(() => {
      setSessionStatus(preferences.persistSession ? 'saved' : 'disabled');
    });
    showToast('success', 'بدأت جلسة جديدة — الاحتفاظ بالتفضيلات والإعدادات المسبقة.');
  }, [
    generatedJob,
    lastPrintedItems,
    preferences.persistSession,
    queue,
    showToast,
    stopSpoolTracker,
  ]);

  // Derived Smart Pricing & Paper Savings Totals
  const totals = useMemo(() => {
    let totalPhysicalSheets = 0;
    let totalOutputPdfPages = 0;
    let totalSavedSheets = 0;
    let totalCost = 0;
    let totalSourcePages = 0;
    let hasInvalidRange = false;

    for (const item of queue) {
      const range = parsePageRange(
        item.totalPages,
        item.settings.pageRangeMode,
        item.settings.customRange
      );
      if (!range.isValid) hasInvalidRange = true;
      else totalSourcePages += range.pages.length;
      const b = calculateItemCost(item, pricing);
      totalPhysicalSheets += b.totalPhysicalSheets;
      totalOutputPdfPages += b.totalOutputPdfPages;
      totalSavedSheets += b.savedSheets;
      totalCost += b.totalCost;
    }

    return {
      totalFiles: queue.length,
      totalPhysicalSheets,
      totalOutputPdfPages,
      totalSavedSheets,
      totalSourcePages,
      totalCost: Math.round(totalCost * 100) / 100,
      hasInvalidRange,
    };
  }, [queue, pricing]);

  const selectedItem = useMemo(
    () => queue.find((i) => i.id === selectedId) ?? queue[0] ?? null,
    [queue, selectedId]
  );

  const handleReorderPages = useCallback(
    (pageOrder: number[]) => {
      if (!selectedItem) return;
      handleUpdateItemSettings(selectedItem.id, { pageOrder });
    },
    [handleUpdateItemSettings, selectedItem]
  );

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      if (!selectedItem) {
        showToast('error', 'أضف ملفاً أو حدّد ملفاً لتطبيق الإعداد المسبق.');
        return;
      }
      const preset = findPreset(presetId, preferences.customPresets);
      if (!preset) return;
      setQueue((prev) =>
        prev.map((item) =>
          item.id === selectedItem.id
            ? {
                ...item,
                settings: { ...item.settings, ...preset.settings },
              }
            : item
        )
      );
      setPreferences((prev) => ({ ...prev, lastPresetId: presetId }));
      showToast(
        'success',
        `تم تطبيق «${preset.name}» على ${selectedItem.name} مع الاحتفاظ ببقية إعدادات الملف.`,
        2600
      );
    },
    [preferences.customPresets, selectedItem, showToast]
  );

  const handleSaveCustomPreset = useCallback(
    (name: string, settings: Partial<PrintSettings>) => {
      const id = `custom-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      setPreferences((prev) => ({
        ...prev,
        customPresets: [
          ...prev.customPresets,
          { id, name, settings, createdAt: Date.now() },
        ],
        lastPresetId: id,
      }));
      showToast('success', `تم حفظ الإعداد المسبق «${name}» للاستخدام الدائم.`);
    },
    [showToast]
  );

  const handleDeleteCustomPreset = useCallback(
    (presetId: string) => {
      setPreferences((prev) => ({
        ...prev,
        customPresets: prev.customPresets.filter(
          (preset) => preset.id !== presetId
        ),
        lastPresetId:
          prev.lastPresetId === presetId ? null : prev.lastPresetId,
      }));
      showToast('info', 'تم حذف الإعداد المسبق.');
    },
    [showToast]
  );

  /**
   * Starts either REAL Windows Print Spooler tracking (inside Electron EXE)
   * or realistic live countdown simulation (inside Web browser preview)
   * so the user sees a crystal-clear live "فاضل X ورقة" progress ring!
   */
  const startLiveCounter = useCallback(
    (
      job: GeneratedPrintJob,
      targetPrinter: WindowsPrinter,
      initialSession: ActiveSpoolSession,
      liveWindowsMode: boolean,
      docToken?: string
    ) => {
      stopSpoolTracker();
      documentTokenRef.current = docToken;
      setSpoolSession(initialSession);

      const totalSheets = Math.max(1, job.totalPhysicalSheets);
      const totalPages = Math.max(1, job.totalOutputPdfPages);
      const effectivePpm = Math.max(20, targetPrinter.ppmSpeed || 45);
      const isDuplex = job.hasBooklet || job.primaryDuplex !== 'simplex';
      const sheetsPerSecReal = (effectivePpm / 60) * (isDuplex ? 0.72 : 1);

      // In live Windows EXE, poll real Get-PrintJob spooler every 850ms!
      if (liveWindowsMode) {
        let sawRealJob = false;
        let emptyPollsAfterSeen = 0;
        let emptyPollsBeforeSeen = 0;
        const startedAt = Date.now();

        spoolTimerRef.current = window.setInterval(async () => {
          const jobs = await pollWindowsSpooler(targetPrinter.name);
          const matched = jobs.find(
            (j) =>
              (initialSession.windowsJobId && j.id === initialSession.windowsJobId) ||
              (docToken &&
                j.documentName.toLowerCase().includes(docToken.toLowerCase())) ||
              j.documentName.toLowerCase().includes(job.jobId.toLowerCase())
          );

          const elapsedSec = (Date.now() - startedAt) / 1000;

          if (matched) {
            sawRealJob = true;
            emptyPollsAfterSeen = 0;
            const reportedTotal =
              matched.totalPages > 0 ? matched.totalPages : totalPages;
            const reportedPrinted = Math.max(0, matched.pagesPrinted);
            const ratio = Math.min(1, reportedPrinted / Math.max(1, reportedTotal));
            const printedSheetsFromSpool = Math.round(ratio * totalSheets);

            // Some laser drivers report 0 pagesPrinted while spooling straight into printer RAM;
            // blend smoothly with conservative estimate only if jobStatus says Printing.
            const isPrintingStatus = /print/i.test(matched.jobStatus);
            const estPrinted = isPrintingStatus
              ? Math.min(totalSheets - 1, Math.floor(elapsedSec * sheetsPerSecReal))
              : 0;
            const printedSheets = Math.max(printedSheetsFromSpool, estPrinted);
            const remainingSheets = Math.max(0, totalSheets - printedSheets);
            const eta = remainingSheets / Math.max(0.25, sheetsPerSecReal);

            setSpoolSession((prev) =>
              prev && prev.jobId === job.jobId
                ? {
                    ...prev,
                    phase: 'printing',
                    windowsJobId: matched.id,
                    printedSheets,
                    remainingSheets,
                    printedPdfPages: Math.max(
                      reportedPrinted,
                      Math.round((printedSheets / totalSheets) * totalPages)
                    ),
                    remainingPdfPages: Math.max(
                      0,
                      totalPages -
                        Math.max(
                          reportedPrinted,
                          Math.round((printedSheets / totalSheets) * totalPages)
                        )
                    ),
                    etaSeconds: eta,
                    spoolerStatusText:
                      reportedPrinted > 0
                        ? `طابعة ويندوز تطبع الآن — تم سحب ${printedSheets} من ${totalSheets} ورقة (${matched.jobStatus})`
                        : `جاري الطباعة على ${targetPrinter.name} — فاضل ${remainingSheets} ورقة`,
                  }
                : prev
            );
          } else {
            if (sawRealJob) emptyPollsAfterSeen++;
            else emptyPollsBeforeSeen++;

            const estPrinted = Math.min(
              totalSheets,
              Math.floor(elapsedSec * sheetsPerSecReal)
            );
            const finishedBySpooler =
              (sawRealJob && emptyPollsAfterSeen >= 2) ||
              (emptyPollsBeforeSeen >= 4 && estPrinted >= totalSheets) ||
              elapsedSec > Math.max(4, totalSheets / sheetsPerSecReal + 3);

            if (finishedBySpooler) {
              stopSpoolTracker();
              if (soundEnabledRef.current) playCompletionChime();
              setSpoolSession((prev) =>
                prev && prev.jobId === job.jobId
                  ? {
                      ...prev,
                      phase: 'completed',
                      printedSheets: totalSheets,
                      remainingSheets: 0,
                      printedPdfPages: totalPages,
                      remainingPdfPages: 0,
                      etaSeconds: 0,
                      completedAt: Date.now(),
                      spoolerStatusText: `تم إرسال وطباعة جميع الأوراق (${totalSheets} ورقة) على ${targetPrinter.name} بنجاح ✓`,
                    }
                  : prev
              );
            } else {
              const remainingSheets = Math.max(1, totalSheets - estPrinted);
              const eta = remainingSheets / Math.max(0.25, sheetsPerSecReal);
              setSpoolSession((prev) =>
                prev && prev.jobId === job.jobId
                  ? {
                      ...prev,
                      phase: 'printing',
                      printedSheets: Math.min(totalSheets - 1, estPrinted),
                      remainingSheets,
                      etaSeconds: eta,
                      spoolerStatusText: `تم الإرسال لذاكرة الطابعة — جاري سحب الورق (فاضل ${remainingSheets} ورقة)`,
                    }
                  : prev
              );
            }
          }
        }, 850);
        return;
      }

      // WEB PREVIEW LIVE COUNTDOWN (snappy preview rate so operators can inspect counter UX!)
      const previewTickMs = totalSheets <= 8 ? 550 : totalSheets <= 24 ? 380 : 260;
      const stepSheets = totalSheets > 45 ? Math.ceil(totalSheets / 35) : 1;
      let printed = 0;

      spoolTimerRef.current = window.setInterval(() => {
        printed = Math.min(totalSheets, printed + stepSheets);
        const remaining = Math.max(0, totalSheets - printed);
        const printedPages = Math.round((printed / totalSheets) * totalPages);
        const remainingPages = Math.max(0, totalPages - printedPages);
        const eta = ((remaining / stepSheets) * previewTickMs) / 1000;

        if (remaining === 0) {
          stopSpoolTracker();
          if (soundEnabledRef.current) playCompletionChime();
          setSpoolSession((prev) =>
            prev && prev.jobId === job.jobId
              ? {
                  ...prev,
                  phase: 'completed',
                  printedSheets: totalSheets,
                  remainingSheets: 0,
                  printedPdfPages: totalPages,
                  remainingPdfPages: 0,
                  etaSeconds: 0,
                  completedAt: Date.now(),
                  spoolerStatusText: `ملف PDF (${totalPages} صفحة • ${totalSheets} ورقة) مكتمل وجاهز — اضغط "فتح ملف PDF للطباعة" أو شغّله من EXE للطباعة الصامتة المباشرة ✓`,
                }
              : prev
          );
        } else {
          setSpoolSession((prev) =>
            prev && prev.jobId === job.jobId
              ? {
                  ...prev,
                  phase: 'printing',
                  printedSheets: printed,
                  remainingSheets: remaining,
                  printedPdfPages: printedPages,
                  remainingPdfPages: remainingPages,
                  etaSeconds: eta,
                  spoolerStatusText: `جاري سحب الورقة ${printed} من ${totalSheets} — فاضل ${remaining} ورقة (${targetPrinter.name})`,
                }
              : prev
          );
        }
      }, previewTickMs);
    },
    [stopSpoolTracker]
  );

  /**
   * CORE REAL PDF IMPOSITION + FAST WINDOWS / ANDROID / WEB DISPATCH
   * NEVER uses window.print() on HTML DOM!
   */
  const executePrintBatch = useCallback(
    async (itemsToPrint: QueueItem[]) => {
      if (!canUseWorkspace()) return;
      if (itemsToPrint.length === 0) {
        showToast('error', 'أضف ملفاً واحداً على الأقل قبل الطباعة.');
        return;
      }

      const invalidItem = itemsToPrint.find(
        (it) =>
          !parsePageRange(
            it.totalPages,
            it.settings.pageRangeMode,
            it.settings.customRange
          ).isValid
      );
      if (invalidItem) {
        setSelectedId(invalidItem.id);
        showToast(
          'error',
          `الملف "${invalidItem.name}" يحتوي على نطاق صفحات غير صالح. راجع الإعدادات.`
        );
        return;
      }

      stopSpoolTracker();
      if (generatedJob?.blobUrl) {
        URL.revokeObjectURL(generatedJob.blobUrl);
      }

      lastPrintedItemsRef.current = itemsToPrint;
      setLastPrintedItems(itemsToPrint);

      const batchCost =
        Math.round(
          itemsToPrint.reduce(
            (sum, it) => sum + calculateItemCost(it, pricing).totalCost,
            0
          ) * 100
        ) / 100;

      const desiredPrinterName =
        itemsToPrint[0].settings.printerOverride ||
        activePrinter?.name ||
        'Default Printer';

      const targetPrinter: WindowsPrinter = printers.find(
        (p) => p.name === desiredPrinterName
      ) ??
        activePrinter ?? {
          name: desiredPrinterName,
          displayName: desiredPrinterName,
          isDefault: true,
          isOnline: true,
          status: 'ready',
          statusLabel: 'جاهزة',
          driverName: 'System PDF',
          portName: 'LOCAL',
          supportsColor: true,
          canDuplex: true,
          trays: [],
          activeJobs: 0,
          ppmSpeed: 45,
          isSimulated: !isLiveWindows,
        };

      setGeneratedJob(null);
      setSpoolSession(null);
      setPrintError(null);
      setPrintStatusNote(null);
      setPrintProgress({
        phase: 'preparing',
        percent: 3,
        message: 'جاري تشغيل محرك PDF-Lib وتجهيز الصفحات...',
        currentFileIndex: 0,
        totalFiles: itemsToPrint.length,
        currentFileName: itemsToPrint[0].name,
      });
      setPrintModalOpen(true);

      try {
        const job = await generateImposedPdf(
          itemsToPrint,
          pricing,
          batchCost,
          (prog) => setPrintProgress(prog),
          targetPrinter.name
        );

        const baseSession: ActiveSpoolSession = {
          jobId: job.jobId,
          printerName: targetPrinter.name,
          printerDisplayName: targetPrinter.displayName,
          fileName: job.fileName,
          engineLabel: isElectronDesktop()
            ? hasSumatra && job.fastDirectSpool
              ? 'SumatraPDF Fast Engine'
              : 'Windows Native Spooler'
            : isCapacitorNative()
              ? 'Capacitor Android Cache + Share'
              : 'PDF-Lib Offline Engine (Web)',
          phase: 'spooling',
          totalPhysicalSheets: job.totalPhysicalSheets,
          printedSheets: 0,
          remainingSheets: job.totalPhysicalSheets,
          totalOutputPdfPages: job.totalOutputPdfPages,
          printedPdfPages: 0,
          remainingPdfPages: job.totalOutputPdfPages,
          ppmSpeed: targetPrinter.ppmSpeed || 45,
          etaSeconds: Math.max(
            2,
            Math.round((job.totalPhysicalSheets / Math.max(20, targetPrinter.ppmSpeed || 45)) * 60)
          ),
          startedAt: Date.now(),
          spoolerStatusText: `جاري إرسال ${job.totalOutputPdfPages} صفحة إلى ${targetPrinter.name}...`,
          isSimulated: !isElectronDesktop(),
          trayLabel: formatTrayLabel(job.primaryTray),
          duplexLabel: DUPLEX_LABELS[job.primaryDuplex],
          colorLabel: job.primaryColor === 'color' ? 'ألوان' : 'أبيض وأسود',
        };

        setGeneratedJob(job);

        // 1. WINDOWS DESKTOP EXE (ELECTRON): Fast direct silent print + real spooler counter!
        // Respects independent per-file printer / tray / color / duplex / paperSize settings!
        if (isElectronDesktop()) {
          const hwKey = (it: QueueItem) => {
            const st = it.settings;
            const pName = st.printerOverride || activePrinter?.name || targetPrinter.name;
            const dMode =
              st.layout === 'booklet' && st.duplex === 'simplex'
                ? 'duplex-short'
                : st.duplex;
            return `${pName}|${st.tray}|${st.color}|${dMode}|${st.paperSize}`;
          };

          const distinctHwKeys = new Set(itemsToPrint.map(hwKey));
          setSpoolSession(baseSession);

          if (itemsToPrint.length > 1 && distinctHwKeys.size > 1) {
            let sentCount = 0;
            let lastRes: Awaited<ReturnType<typeof sendJobToWindowsPrinter>> | null = null;
            for (let idx = 0; idx < itemsToPrint.length; idx++) {
              const singleItem = itemsToPrint[idx];
              const pName =
                singleItem.settings.printerOverride ||
                activePrinter?.name ||
                targetPrinter.name;
              const itemPrinter =
                printers.find((p) => p.name === pName) ?? targetPrinter;
              const singleCost = calculateItemCost(singleItem, pricing).totalCost;
              const subJob = await generateImposedPdf(
                [singleItem],
                pricing,
                singleCost,
                undefined,
                itemPrinter.name
              );
              try {
                lastRes = await sendJobToWindowsPrinter(subJob, itemPrinter);
                if (lastRes.ok) sentCount++;
              } finally {
                URL.revokeObjectURL(subJob.blobUrl);
              }
            }

            if (sentCount === 0) {
              const errMsg =
                lastRes?.error ||
                'تعذر الإرسال الصامت للطابعات — يمكنك فتح ملف PDF المدمج يدوياً بالزر أدناه.';
              setPrintStatusNote(errMsg);
              setSpoolSession({
                ...baseSession,
                phase: 'error',
                spoolerStatusText: errMsg,
              });
              return;
            }

            setPrintStatusNote(
              `تم إرسال ${sentCount} من ${itemsToPrint.length} أوامر مستقلة بنجاح مع الحفاظ على درج وألوان ووجه/وجهين وطابعة كل ملف على حدة!`
            );
            startLiveCounter(
              job,
              targetPrinter,
              {
                ...baseSession,
                phase: 'printing',
                engineLabel: lastRes?.engineLabel || baseSession.engineLabel,
                spoolerStatusText: `جاري طباعة ${sentCount} ملفات بإعداداتها المستقلة (${job.totalPhysicalSheets} ورقة إجمالي)...`,
              },
              true,
              lastRes?.documentToken
            );
            return;
          }

          setPrintProgress({
            phase: 'spooling',
            percent: 98,
            message: `جاري الإرسال السريع إلى ${targetPrinter.name}...`,
            currentFileIndex: itemsToPrint.length - 1,
            totalFiles: itemsToPrint.length,
            currentFileName: job.fileName,
          });

          const res = await sendJobToWindowsPrinter(job, targetPrinter);
          if (!res.ok) {
            setPrintStatusNote(
              res.error ||
                'تعذر الإرسال الصامت للطابعة — يمكنك فتح ملف PDF يدوياً بالزر أدناه.'
            );
            setSpoolSession({
              ...baseSession,
              phase: 'error',
              spoolerStatusText:
                res.error || 'تعذر الإرسال للطابعة. افتح ملف PDF يدوياً.',
            });
            return;
          }

          setPrintStatusNote(
            res.message ||
              `تم إرسال أمر الطباعة بنجاح عبر ${res.engineLabel} إلى ${targetPrinter.name}.`
          );

          startLiveCounter(
            job,
            targetPrinter,
            {
              ...baseSession,
              phase: 'printing',
              engineLabel: res.engineLabel,
              windowsJobId: res.windowsJobId,
              tempFilePath: res.tempFilePath,
              spoolerStatusText: `تم الإرسال إلى ${targetPrinter.name} — جاري طباعة ${job.totalPhysicalSheets} ورقة...`,
            },
            true,
            res.documentToken
          );
          return;
        }

        // 2. CAPACITOR ANDROID APK: Write to Directory.Cache & open via @capacitor/share!
        if (isCapacitorNative()) {
          setPrintProgress({
            phase: 'finalizing',
            percent: 99,
            message: 'جاري حفظ ملف PDF في ذاكرة التطبيق وفتح خدمة الطباعة...',
            currentFileIndex: itemsToPrint.length - 1,
            totalFiles: itemsToPrint.length,
            currentFileName: job.fileName,
          });
          const nativeRes = await writeAndSharePdfCapacitor(job);
          setPrintStatusNote(nativeRes.message ?? nativeRes.error ?? null);
          setSpoolSession({
            ...baseSession,
            phase: 'completed',
            printedSheets: job.totalPhysicalSheets,
            remainingSheets: 0,
            printedPdfPages: job.totalOutputPdfPages,
            remainingPdfPages: 0,
            etaSeconds: 0,
            isSimulated: false,
            spoolerStatusText: nativeRes.sent
              ? 'تم تسليم ملف PDF الكامل إلى خدمة طباعة Android / عارض PDF ✓'
              : 'ملف PDF جاهز في الذاكرة المؤقتة — اضغط "فتح للطباعة" أعلاه.',
          });
          return;
        }

        // 3. WEB BROWSER PREVIEW: Run live remaining-pages countdown preview + real PDF viewer!
        setPrintStatusNote(
          `تم توليد ملف PDF حقيقي بـ ${job.totalOutputPdfPages} صفحة كاملة (${job.totalPhysicalSheets} ورقة). العدّاد أعلاه يحاكي سرعة ${targetPrinter.name} — وعند بناء نسخة Windows EXE عبر GitHub Actions يرتبط مباشرةً بطابعتك الحقيقية!`
        );
        startLiveCounter(
          job,
          targetPrinter,
          {
            ...baseSession,
            phase: 'printing',
          },
          false
        );
      } catch (err) {
        setPrintError(
          err instanceof Error
            ? err.message
            : 'حدث خطأ غير متوقع أثناء معالجة ملف PDF.'
        );
      }
    },
    [
      activePrinter,
      canUseWorkspace,
      generatedJob,
      hasSumatra,
      isLiveWindows,
      pricing,
      printers,
      showToast,
      startLiveCounter,
      stopSpoolTracker,
    ]
  );

  const handleReprintLast = useCallback(() => {
    if (!canUseWorkspace()) return;
    const batch =
      lastPrintedItems.length > 0
        ? lastPrintedItems
        : lastPrintedItemsRef.current;
    if (batch.length === 0) {
      showToast('info', 'لا يوجد أمر طباعة سابق محفوظ بعد.');
      return;
    }
    showToast(
      'info',
      `إعادة طباعة آخر أمر (${batch.length} ملف) بنفس الإعدادات المحفوظة.`,
      2400
    );
    void executePrintBatch(batch);
  }, [canUseWorkspace, executePrintBatch, lastPrintedItems, showToast]);

  const handleCancelPrint = useCallback(async () => {
    stopSpoolTracker();
    if (spoolSession && isElectronDesktop()) {
      const ok = await cancelWindowsSpoolerJob(
        spoolSession.printerName,
        spoolSession.windowsJobId,
        documentTokenRef.current
      );
      showToast(
        ok ? 'info' : 'error',
        ok
          ? 'تم إرسال أمر إلغاء الطباعة إلى طابور ويندوز.'
          : 'قد يكون الملف انتقل بالكامل لذاكرة الطابعة الداخلية — ألغِه من زر الطابعة أيضاً.'
      );
    }
    setSpoolSession((prev) =>
      prev
        ? {
            ...prev,
            phase: 'cancelled',
            etaSeconds: 0,
            spoolerStatusText: `تم إيقاف الأمر عند الورقة ${prev.printedSheets} من ${prev.totalPhysicalSheets}.`,
          }
        : null
    );
  }, [spoolSession, stopSpoolTracker, showToast]);

  const handleSendWhatsApp = useCallback(() => {
    if (queue.length === 0) {
      showToast('error', 'أضف ملفاً واحداً على الأقل لإرسال الطلب.');
      return;
    }
    const url = buildWhatsAppOrderUrl(queue, pricing);
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [queue, pricing, showToast]);

  const focusWorkspaceZone = useCallback((zone: MobileTab) => {
    setMobileTab(zone);
    window.setTimeout(() => {
      document
        .querySelector<HTMLElement>(`[data-workspace-zone="${zone}"]`)
        ?.focus();
    }, 20);
  }, []);

  // Fully customizable pro shortcuts + accessible region navigation.
  useEffect(() => {
    if (stage !== 'workspace') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (
        showWorkspaceSettings ||
        showAdminModal ||
        showBrandShowcase ||
        fullscreenPreview ||
        printModalOpen
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if (preferences.keyboardNavigation && event.altKey && !event.ctrlKey) {
        if (event.key === '1') {
          event.preventDefault();
          focusWorkspaceZone('queue');
          return;
        }
        if (event.key === '2') {
          event.preventDefault();
          focusWorkspaceZone('settings');
          return;
        }
        if (event.key === '3') {
          event.preventDefault();
          focusWorkspaceZone('preview');
          return;
        }
      }

      if (preferences.keyboardNavigation && event.key === 'F6') {
        event.preventDefault();
        const zones = Array.from(
          document.querySelectorAll<HTMLElement>('[data-workspace-zone]')
        ).filter((zone) => zone.getClientRects().length > 0);
        const currentIndex = zones.findIndex((zone) =>
          zone.contains(document.activeElement)
        );
        const next = zones[(currentIndex + 1 + zones.length) % zones.length];
        next?.focus();
        return;
      }

      const actions: Array<[ShortcutAction, () => void]> = [
        [
          'toggleBanner',
          () => {
            toggleBanner();
            showToast(
              'info',
              preferences.bannerHidden
                ? 'تم إظهار البانر.'
                : 'تم إخفاء البانر وتوسيع مساحة العمل.',
              1600
            );
          },
        ],
        [
          'addFiles',
          () => {
            fileInputRef.current?.click();
          },
        ],
        [
          'print',
          () => {
            if (queue.length > 0 && !importingLabel) {
              void executePrintBatch(queue);
            }
          },
        ],
        ['cycleTheme', handleCycleTheme],
        ['reprintLast', handleReprintLast],
      ];

      for (const [action, run] of actions) {
        if (matchesShortcut(event, preferences.shortcuts[action])) {
          event.preventDefault();
          run();
          return;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    executePrintBatch,
    focusWorkspaceZone,
    fullscreenPreview,
    handleCycleTheme,
    handleReprintLast,
    importingLabel,
    preferences.bannerHidden,
    preferences.keyboardNavigation,
    preferences.shortcuts,
    printModalOpen,
    queue,
    showAdminModal,
    showBrandShowcase,
    showWorkspaceSettings,
    showToast,
    stage,
    toggleBanner,
  ]);

  // Drag-and-drop handlers
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };
  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.currentTarget === e.target) setIsDragging(false);
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void handleFilesSelected(e.dataTransfer.files);
    }
  };

  if (activation.stage === 'splash') {
    return <SplashScreen onComplete={finishSplash} />;
  }

  if (activation.stage === 'gate' || activation.stage === 'upgrade') {
    const mode = activation.stage === 'upgrade' ? 'upgrade' : activation.mode;
    return (
      <PasswordGate
        key={mode}
        mode={mode}
        themeId={themeId}
        fullscreenMode={fullscreenMode}
        onToggleFullscreen={toggleFullscreen}
        onCycleTheme={handleCycleTheme}
        onUnlocked={handleUnlocked}
        onExpired={showExpired}
        onBack={activation.stage === 'upgrade' ? closeUpgrade : undefined}
      />
    );
  }

  const { license } = activation;
  const isBackgroundPrinting =
    !printModalOpen &&
    spoolSession &&
    (spoolSession.phase === 'printing' || spoolSession.phase === 'spooling');

  const isBackgroundCompleted =
    !printModalOpen && spoolSession && spoolSession.phase === 'completed';

  const hasFailedPrint =
    Boolean(printError) ||
    spoolSession?.phase === 'error' ||
    spoolSession?.phase === 'cancelled';
  const isPreparingPrint = Boolean(
    printProgress && !spoolSession && !hasFailedPrint
  );
  const isActivelyPrinting = Boolean(
    spoolSession &&
      (spoolSession.phase === 'building' ||
        spoolSession.phase === 'spooling' ||
        spoolSession.phase === 'printing' ||
        spoolSession.phase === 'paused')
  );
  const printButtonPhase: PrintButtonPhase = hasFailedPrint
    ? 'ready'
    : isPreparingPrint
      ? 'preparing'
      : isActivelyPrinting
        ? 'printing'
        : spoolSession?.phase === 'completed'
          ? 'completed'
          : 'ready';

  const bannerProgress = {
    active: isPreparingPrint || isActivelyPrinting,
    percent: isPreparingPrint
      ? (printProgress?.percent ?? 4)
      : isActivelyPrinting && spoolSession
        ? spoolSession.phase === 'spooling'
          ? Math.max(96, printProgress?.percent ?? 96)
          : Math.round(
              (spoolSession.printedSheets /
                Math.max(1, spoolSession.totalPhysicalSheets)) *
                100
            )
        : 0,
    label:
      printProgress?.message ||
      spoolSession?.spoolerStatusText ||
      'جاري تجهيز الطباعة...',
    phase: (isPreparingPrint ? 'preparing' : 'printing') as
      | 'preparing'
      | 'printing',
  };

  const printSummary = {
    fileCount: totals.totalFiles,
    pageCount: totals.totalSourcePages,
    costLabel: formatMoney(totals.totalCost, pricing.currencyLabel),
  };

  return (
    <div
      className={`min-h-dvh lg:h-dvh flex flex-col studio-app lg:overflow-hidden${fullscreenMode === 'expanded' ? ' workspace-expanded' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <a
        href="#main-workspace"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          document
            .getElementById('main-workspace')
            ?.focus();
        }}
      >
        تخطَّ إلى مساحة العمل
      </a>

      {/* Hidden Multi-File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILES}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleFilesSelected(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* BIG HERO HEADER BANNER (Logo + Name + Live Telemetry + Magic 5-Theme Button!) */}
      <HeroBanner
        themeId={themeId}
        onSelectTheme={(id) => applyThemeWithFlash(id, true)}
        onCycleTheme={handleCycleTheme}
        license={license}
        trialDays={trialDays}
        onOpenLifetimeActivation={openUpgrade}
        fullscreenMode={fullscreenMode}
        onToggleFullscreen={toggleFullscreen}
        activePrinter={activePrinter}
        printers={printers}
        selectedPrinterName={selectedPrinterName}
        onSelectPrinter={(name) => {
          setSelectedPrinterName(name);
          showToast('info', `تم الارتباط بالطابعة: ${name}`, 2000);
        }}
        isLiveWindows={isLiveWindows}
        hasSumatra={hasSumatra}
        isScanningPrinters={isScanningPrinters}
        preferences={preferences}
        resolvedBanner={resolvedBanner}
        onToggleBanner={toggleBanner}
        onOpenWorkspaceSettings={() => setShowWorkspaceSettings(true)}
        onAddFiles={() => fileInputRef.current?.click()}
        onRescanPrinters={() => void scanPrinters(false)}
        onOpenDriverProps={() => void handleOpenDriverProps()}
        onOpenWindowsQueue={() => void handleOpenWindowsQueue()}
        onOpenBrandShowcase={() => setShowBrandShowcase(true)}
        onOpenAdmin={() => setShowAdminModal(true)}
        onPrintNow={() => void executePrintBatch(queue)}
        onOpenPrintMonitor={() => setPrintModalOpen(true)}
        onReprintLast={handleReprintLast}
        canReprint={lastPrintedItems.length > 0}
        canPrint={queue.length > 0 && !importingLabel}
        queueCount={queue.length}
        importing={Boolean(importingLabel)}
        printPhase={printButtonPhase}
        printSummary={printSummary}
        progress={bannerProgress}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-[100px] sm:top-[135px] lg:top-[175px] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-md animate-studio-in pointer-events-auto">
          <div
            className={`rounded-xl px-3.5 py-2.5 shadow-2xl backdrop-blur-md flex items-center justify-between gap-2 text-[12px] font-bold ${
              toast.kind === 'error'
                ? 'badge-danger'
                : toast.kind === 'success'
                  ? 'badge-ok'
                  : 'badge-accent'
            }`}
            style={{ backgroundColor: 'var(--panel-bg)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {toast.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span className="leading-snug">{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-0.5 rounded hover:bg-white/10 cursor-pointer shrink-0"
              aria-label="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Drag-and-Drop Overlay */}
      {isDragging && (
        <div
          className="fixed inset-0 z-50 backdrop-blur-sm border-4 border-dashed flex items-center justify-center p-6 pointer-events-none"
          style={{
            background: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
          }}
        >
          <div className="studio-panel px-10 py-8 text-center max-w-sm shadow-2xl">
            <UploadCloud
              className="w-14 h-14 mx-auto mb-3"
              style={{ color: 'var(--accent)' }}
            />
            <p
              className="text-lg font-black"
              style={{ color: 'var(--ink-primary)' }}
            >
              أفلت الملفات هنا لإضافتها للطابور
            </p>
            <p
              className="text-xs font-bold mt-1"
              style={{ color: 'var(--ink-secondary)' }}
            >
              PDF • Word • PowerPoint • Excel • JPG / PNG
            </p>
          </div>
        </div>
      )}

      {/* Importing Progress Strip */}
      {importingLabel && (
        <div className="shrink-0 max-w-[1680px] w-full mx-auto px-3.5 sm:px-5 pt-2.5">
          <div className="rounded-xl px-4 py-2 badge-accent flex items-center gap-2.5 text-[12px] font-extrabold animate-studio-in">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span className="truncate">{importingLabel}</span>
          </div>
        </div>
      )}

      {/* Mobile / Tablet 3-Tab Switcher (< lg) */}
      <div className="lg:hidden shrink-0 px-3.5 pt-3">
        <div className="studio-card p-1 grid grid-cols-3 gap-1">
          {(
            [
              {
                id: 'queue',
                label: '1. الملفات',
                icon: ListOrdered,
                count: queue.length,
              },
              { id: 'settings', label: '2. الإعدادات', icon: SlidersHorizontal },
              { id: 'preview', label: '3. المعاينة', icon: Eye },
            ] as Array<{
              id: MobileTab;
              label: string;
              icon: React.FC<{ className?: string }>;
              count?: number;
            }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                className={`h-9 px-1 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer studio-opt ${
                  active ? 'studio-opt-active' : ''
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="px-1.5 rounded-full bg-black/20 text-[9.5px] tnum">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          MAIN 3-COLUMN SIDE-BY-SIDE STUDIO WORKSTATION
          RTL order: Right = Panel 1 (Printers & Queue) | Center = Panel 2 (Settings) | Left = Panel 3 (Live Preview)
          ===================================================================== */}
      <main
        id="main-workspace"
        tabIndex={-1}
        className="flex-1 lg:min-h-0 max-w-[1680px] w-full mx-auto px-3 sm:px-5 py-3 pb-36 lg:pb-3"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[315px_370px_minmax(0,1fr)] xl:grid-cols-[345px_410px_minmax(0,1fr)] gap-3 sm:gap-3.5 lg:h-full">
          {/* COLUMN 1 (RIGHT IN RTL): WINDOWS PRINTERS & FILE QUEUE */}
          <div
            data-workspace-zone="queue"
            tabIndex={-1}
            className={`lg:h-full lg:min-h-0 ${
              mobileTab === 'queue' ? 'block' : 'hidden lg:block'
            }`}
          >
            <PrinterAndQueuePanel
              printers={printers}
              selectedPrinterName={selectedPrinterName}
              isLiveWindows={isLiveWindows}
              isScanningPrinters={isScanningPrinters}
              printerError={printerError}
              onSelectPrinter={(name) => {
                setSelectedPrinterName(name);
                showToast('info', `تم الارتباط بالطابعة: ${name}`, 2000);
              }}
              onRescanPrinters={() => void scanPrinters(false)}
              onOpenDriverProps={() => void handleOpenDriverProps()}
              onOpenWindowsQueue={() => void handleOpenWindowsQueue()}
              queue={queue}
              selectedItemId={selectedItem?.id ?? null}
              pricing={pricing}
              importingLabel={importingLabel}
              onAddFiles={() => fileInputRef.current?.click()}
              onAddSample={(pages) => void handleAddSamplePdf(pages)}
              onSelectItem={(id) => setSelectedId(id)}
              onRemoveItem={handleRemoveItem}
              onDuplicateItem={handleDuplicateItem}
              onCopiesChange={(id, copies) =>
                handleUpdateItemSettings(id, { copies })
              }
              onMergeImages={() => void handleMergeImages()}
              onApplySelectedToAll={handleApplySelectedToAll}
              onClearQueue={handleClearQueue}
              onNewSession={handleNewSession}
              onJumpToSettings={(id) => {
                setSelectedId(id);
                setMobileTab('settings');
              }}
              onJumpToPreview={(id) => {
                setSelectedId(id);
                setMobileTab('preview');
              }}
              tooltipLanguage={preferences.tooltipLanguage}
            />
          </div>

          {/* COLUMN 2 (CENTER IN RTL): INDEPENDENT PER-FILE PRINT SETTINGS */}
          <div
            data-workspace-zone="settings"
            tabIndex={-1}
            className={`lg:h-full lg:min-h-0 ${
              mobileTab === 'settings' ? 'block' : 'hidden lg:block'
            }`}
          >
            <InlineSettingsPanel
              item={selectedItem}
              printers={printers}
              globalPrinterName={activePrinter?.name ?? ''}
              pricing={pricing}
              onUpdate={(patch) => {
                if (selectedItem) {
                  handleUpdateItemSettings(selectedItem.id, patch);
                }
              }}
              onPrintSingleItem={(it) => void executePrintBatch([it])}
              onAddFiles={() => fileInputRef.current?.click()}
              onApplyQuickPreset={handleApplyPreset}
              tooltipLanguage={preferences.tooltipLanguage}
            />
          </div>

          {/* COLUMN 3 (LEFT IN RTL): LIVE INTERACTIVE SHEET PREVIEW */}
          <div
            data-workspace-zone="preview"
            tabIndex={-1}
            className={`lg:h-full lg:min-h-0 ${
              mobileTab === 'preview' ? 'block min-h-[540px]' : 'hidden lg:block'
            }`}
          >
            <LiveSheetPreview
              item={selectedItem}
              onExpand={() => setFullscreenPreview(true)}
              onAddFiles={() => fileInputRef.current?.click()}
              onReorderPages={handleReorderPages}
              tooltipLanguage={preferences.tooltipLanguage}
            />
          </div>
        </div>
      </main>

      {/* STICKY BOTTOM COMMAND BAR + MINIMIZED LIVE COUNTER + FIXED DEVELOPER FOOTER */}
      <div className="fixed lg:static bottom-0 inset-x-0 z-30 shrink-0 studio-footer-bar">
        {/* Minimized Live Remaining-Pages Ticker Pill (when user minimizes an active print job!) */}
        {(isBackgroundPrinting || isBackgroundCompleted) && spoolSession && (
          <div
            className="border-b px-3.5 sm:px-6 py-1.5"
            style={{
              background: isBackgroundCompleted
                ? 'rgba(16, 185, 129, 0.16)'
                : 'var(--accent-soft)',
              borderColor: 'var(--footer-border)',
            }}
          >
            <div className="max-w-[1680px] mx-auto flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPrintModalOpen(true)}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-right cursor-pointer"
              >
                {isBackgroundCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Printer
                    className="w-4 h-4 animate-pulse shrink-0"
                    style={{ color: 'var(--accent)' }}
                  />
                )}
                <span className="text-[11.5px] font-black text-white tnum truncate">
                  {isBackgroundCompleted
                    ? `✓ اكتملت طباعة ${spoolSession.totalPhysicalSheets} ورقة على ${spoolSession.printerName}`
                    : `جاري الطباعة: فاضل ${spoolSession.remainingSheets} ورقة (تم ${spoolSession.printedSheets}/${spoolSession.totalPhysicalSheets})`}
                </span>
                <div className="hidden sm:block w-36 h-1.5 rounded-full bg-white/15 overflow-hidden shrink-0">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${
                        isBackgroundCompleted
                          ? 100
                          : Math.round(
                              (spoolSession.printedSheets /
                                Math.max(1, spoolSession.totalPhysicalSheets)) *
                                100
                            )
                      }%`,
                      background: isBackgroundCompleted
                        ? '#10b981'
                        : 'var(--accent)',
                    }}
                  />
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPrintModalOpen(true)}
                  className="px-2.5 py-0.5 rounded-lg bg-white/12 hover:bg-white/22 text-[10.5px] font-extrabold text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>فتح العدّاد</span>
                </button>
                {isBackgroundCompleted && (
                  <button
                    type="button"
                    onClick={() => setSpoolSession(null)}
                    className="p-1 rounded hover:bg-white/15 text-slate-300 cursor-pointer"
                    aria-label="إخفاء الشريط"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="max-w-[1680px] mx-auto px-3.5 sm:px-6 py-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            {/* Totals Telemetry */}
            <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div>
                  <div className="text-[9.5px] font-bold text-slate-400">
                    الملفات
                  </div>
                  <div className="text-[14px] sm:text-[15px] font-black text-white tnum leading-tight">
                    {totals.totalFiles}
                  </div>
                </div>
                <div className="h-6 w-px bg-white/15" />
                <div>
                  <div className="text-[9.5px] font-bold text-slate-400">
                    الأوراق الفعلية
                  </div>
                  <div className="text-[14px] sm:text-[15px] font-black text-white tnum leading-tight">
                    {totals.totalPhysicalSheets}
                    {totals.totalOutputPdfPages > 0 && (
                      <span className="text-[10px] font-semibold text-slate-400 mr-1">
                        ({totals.totalOutputPdfPages} ص PDF)
                      </span>
                    )}
                  </div>
                </div>
                {totals.totalSavedSheets > 0 && (
                  <>
                    <div className="h-6 w-px bg-white/15 hidden md:block" />
                    <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/18 border border-emerald-400/35 text-emerald-300 text-[10.5px] font-extrabold tnum">
                      <Leaf className="w-3 h-3" />
                      <span>توفير {totals.totalSavedSheets} ورقة</span>
                    </div>
                  </>
                )}
              </div>

              <div className="h-6 w-px bg-white/15 hidden sm:block" />

              <div className="text-left sm:text-right">
                <div className="text-[9.5px] font-bold text-slate-400">
                  الإجمالي التقديري
                </div>
                <div
                  className="text-[17px] sm:text-[19px] font-black tnum leading-tight"
                  style={{ color: 'var(--accent)' }}
                >
                  {formatMoney(totals.totalCost, pricing.currencyLabel)}
                </div>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="grid grid-cols-12 sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={
                  printButtonPhase === 'ready' &&
                  (queue.length === 0 || Boolean(importingLabel))
                }
                onClick={() => {
                  if (
                    printButtonPhase === 'printing' ||
                    printButtonPhase === 'preparing' ||
                    (printButtonPhase === 'completed' && queue.length === 0)
                  ) {
                    setPrintModalOpen(true);
                  } else {
                    void executePrintBatch(queue);
                  }
                }}
                title={`${printSummary.fileCount} ملف • ${printSummary.pageCount} صفحة • ${printSummary.costLabel} — ${shortcutLabel(preferences.shortcuts.print)}`}
                className={`print-cta print-cta-${printButtonPhase} col-span-6 sm:w-auto h-10 sm:h-11 px-4 sm:px-6 text-[12.5px] sm:text-[13.5px] font-black inline-flex items-center justify-center gap-2 cursor-pointer`}
              >
                {printButtonPhase === 'preparing' ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                ) : printButtonPhase === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Printer
                    className={`w-4 h-4 shrink-0 ${
                      printButtonPhase === 'printing' ? 'animate-pulse' : ''
                    }`}
                  />
                )}
                <span className="truncate">
                  {printButtonPhase === 'preparing'
                    ? 'جاري تجهيز الصفحات...'
                    : printButtonPhase === 'printing'
                      ? 'جاري الطباعة — فتح العدّاد'
                      : printButtonPhase === 'completed'
                        ? 'اكتملت الطباعة'
                        : 'معالجة وطباعة الآن'}
                  {printButtonPhase === 'ready' && queue.length > 1
                    ? ` (${queue.length})`
                    : ''}
                </span>
              </button>

              <button
                type="button"
                disabled={lastPrintedItems.length === 0}
                onClick={handleReprintLast}
                title={`إعادة طباعة آخر أمر بنفس الإعدادات (${shortcutLabel(preferences.shortcuts.reprintLast)})`}
                aria-label="إعادة طباعة آخر أمر"
                className="col-span-2 sm:w-10 studio-btn-secondary h-10 sm:h-11 px-2 inline-flex items-center justify-center cursor-pointer disabled:opacity-35"
              >
                <History className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={queue.length === 0 || Boolean(importingLabel)}
                onClick={handleSendWhatsApp}
                className="col-span-4 sm:w-auto studio-btn-whatsapp h-10 sm:h-11 px-3 sm:px-4 text-[11.5px] sm:text-[12.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">إرسال الطلب واتساب</span>
              </button>
            </div>
          </div>
        </div>

        {/* Fixed Exact Developer Footer */}
        <footer className="border-t border-white/10 bg-black/30 px-3 py-1.5 text-center text-[10.5px] sm:text-[11px] font-semibold text-slate-300 pb-safe flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
          <span>
            برمجة ودعم فني : م / وائل الجمال | تليفون :{' '}
            <a
              href="tel:01222355769"
              dir="ltr"
              className="tnum font-black text-white hover:underline"
            >
              01222355769
            </a>
          </span>
          <span className="hidden xl:inline text-[10px] text-slate-400">
            اختصارات:{' '}
            <kbd className="px-1 rounded bg-white/10 text-slate-200">
              {shortcutLabel(preferences.shortcuts.addFiles)}
            </kbd>{' '}
            إضافة •{' '}
            <kbd className="px-1 rounded bg-white/10 text-slate-200">
              {shortcutLabel(preferences.shortcuts.print)}
            </kbd>{' '}
            طباعة •{' '}
            <kbd className="px-1 rounded bg-white/10 text-slate-200">
              {shortcutLabel(preferences.shortcuts.cycleTheme)}
            </kbd>{' '}
            الثيم •{' '}
            <kbd className="px-1 rounded bg-white/10 text-slate-200">
              {shortcutLabel(preferences.shortcuts.toggleBanner)}
            </kbd>{' '}
            البانر
          </span>
        </footer>
      </div>

      {/* Fullscreen Live Sheet Preview Modal */}
      {fullscreenPreview && selectedItem && (
        <LiveSheetPreview
          item={selectedItem}
          isModal
          onClose={() => setFullscreenPreview(false)}
          onReorderPages={handleReorderPages}
          tooltipLanguage={preferences.tooltipLanguage}
        />
      )}

      {/* Brand Identity Showcase Modal (Logo + Banner full view & download) */}
      {showBrandShowcase && (
        <BrandShowcaseModal onClose={() => setShowBrandShowcase(false)} />
      )}

      {/* Admin Price Settings Modal (PIN: 1234) */}
      {showAdminModal && (
        <AdminPriceModal
          pricing={pricing}
          license={license}
          onSavePricing={handleSavePricing}
          onLockApp={lock}
          onClose={() => setShowAdminModal(false)}
        />
      )}

      {/* Workspace appearance, shortcuts, presets, persistence and accessibility */}
      {showWorkspaceSettings && (
        <WorkspaceSettingsModal
          preferences={preferences}
          onChange={setPreferences}
          onClose={() => setShowWorkspaceSettings(false)}
          onApplyPreset={handleApplyPreset}
          onSaveCustomPreset={handleSaveCustomPreset}
          onDeleteCustomPreset={handleDeleteCustomPreset}
          onNewSession={handleNewSession}
          sessionStatus={sessionStatus}
          queueCount={queue.length}
          selectedItem={selectedItem}
        />
      )}

      {/* Live Remaining-Pages Print Counter & Fast Spooler Modal */}
      {printModalOpen && (
        <LivePrintCounterModal
          progress={printProgress}
          job={generatedJob}
          session={spoolSession}
          error={printError}
          statusNote={printStatusNote}
          currencyLabel={pricing.currencyLabel}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onCancelPrint={() => void handleCancelPrint()}
          onReprint={handleReprintLast}
          onMinimize={() => setPrintModalOpen(false)}
          onClose={() => setPrintModalOpen(false)}
          tooltipLanguage={preferences.tooltipLanguage}
        />
      )}
    </div>
  );
}

export default App;
