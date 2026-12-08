import type {
  GeneratedPrintJob,
  PrinterTrayInfo,
  WindowsPrinter,
  WindowsSpoolerJobInfo,
} from '../types/print';
import type { ElectronPrintResponse } from '../types/desktop';

export const DEFAULT_GENERIC_TRAYS: PrinterTrayInfo[] = [
  { id: 'auto', label: 'تلقائي (Auto Select)', rawName: 'Auto Select' },
  {
    id: 'tray1',
    label: 'الدرج العلوي / اليدوي (Tray 1)',
    rawName: 'Tray 1',
  },
  { id: 'tray2', label: 'الدرج الرئيسي (Tray 2)', rawName: 'Tray 2' },
  {
    id: 'tray3',
    label: 'الدرج السفلي الإضافي (Tray 3)',
    rawName: 'Tray 3',
  },
  {
    id: 'bypass',
    label: 'تغذية يدوية / كوشيه (Bypass)',
    rawName: 'Bypass Tray',
  },
];

/**
 * Realistic print-shop Windows printers used ONLY in Web browser preview
 * (inside the compiled Windows EXE, 100% real installed Windows printers are returned!).
 */
const WEB_PREVIEW_PRINTERS: WindowsPrinter[] = [
  {
    name: 'HP LaserJet Enterprise M608',
    displayName: 'HP LaserJet Enterprise M608 (سريعة ليزر)',
    isDefault: true,
    isOnline: true,
    status: 'ready',
    statusLabel: 'جاهزة للطباعة',
    driverName: 'HP Universal Printing PCL 6',
    portName: 'USB001 / 192.168.1.50',
    supportsColor: false,
    canDuplex: true,
    activeJobs: 0,
    ppmSpeed: 61,
    isSimulated: true,
    trays: [
      { id: 'auto', label: 'تلقائي (Auto Select)', rawName: 'Automatically Select' },
      { id: 'tray1', label: 'الدرج 1 — يدوي / كوشيه (Tray 1)', rawName: 'Tray 1' },
      { id: 'tray2', label: 'الدرج 2 — رئيسي A4 (Tray 2)', rawName: 'Tray 2' },
      { id: 'tray3', label: 'الدرج 3 — سعة كبيرة A4 (Tray 3)', rawName: 'Tray 3' },
    ],
  },
  {
    name: 'Canon imageRUNNER ADVANCE C5550i',
    displayName: 'Canon iR-ADV C5550i (ألوان + A3 + بوكليت)',
    isDefault: false,
    isOnline: true,
    status: 'ready',
    statusLabel: 'جاهزة للطباعة',
    driverName: 'Canon Generic Plus UFR II',
    portName: 'IP_192.168.1.55',
    supportsColor: true,
    canDuplex: true,
    activeJobs: 0,
    ppmSpeed: 50,
    isSimulated: true,
    trays: [
      { id: 'auto', label: 'تلقائي (Auto Select)', rawName: 'Auto' },
      { id: 'bypass', label: 'التغذية الجانبية / غلاف (Multi-purpose)', rawName: 'Multi-purpose Tray' },
      { id: 'tray1', label: 'الدرج 1 — A4 طولي (Drawer 1)', rawName: 'Drawer 1' },
      { id: 'tray2', label: 'الدرج 2 — A3 عرضي (Drawer 2)', rawName: 'Drawer 2' },
      { id: 'tray3', label: 'الدرج 3 — A4 عرضي بوكليت (Drawer 3)', rawName: 'Drawer 3' },
      { id: 'Drawer 4', label: 'الدرج 4 — A5 / ورق خفيف (Drawer 4)', rawName: 'Drawer 4' },
    ],
  },
  {
    name: 'Ricoh MP C3504ex Color',
    displayName: 'Ricoh MP C3504ex (ألوان ديجيتال)',
    isDefault: false,
    isOnline: true,
    status: 'ready',
    statusLabel: 'جاهزة للطباعة',
    driverName: 'RICOH PCL6 UniversalDriver V4',
    portName: 'IP_192.168.1.62',
    supportsColor: true,
    canDuplex: true,
    activeJobs: 0,
    ppmSpeed: 35,
    isSimulated: true,
    trays: [
      { id: 'auto', label: 'تلقائي (Auto Tray Select)', rawName: 'Auto Tray Select' },
      { id: 'bypass', label: 'الدرج اليدوي (Bypass Tray)', rawName: 'Bypass Tray' },
      { id: 'tray1', label: 'الدرج الرئيسي 1 (Tray 1)', rawName: 'Tray 1' },
      { id: 'tray2', label: 'الدرج الثاني 2 — A3 (Tray 2)', rawName: 'Tray 2' },
    ],
  },
  {
    name: 'Kyocera TASKalfa 4012i',
    displayName: 'Kyocera TASKalfa 4012i (مذكرات أبيض وأسود)',
    isDefault: false,
    isOnline: false,
    status: 'offline',
    statusLabel: 'وضع السكون / غير متصلة',
    driverName: 'Kyocera Classic Universaldriver KX',
    portName: 'WSD-4012i',
    supportsColor: false,
    canDuplex: true,
    activeJobs: 0,
    ppmSpeed: 40,
    isSimulated: true,
    trays: DEFAULT_GENERIC_TRAYS,
  },
];

export function isElectronDesktop(): boolean {
  return Boolean(typeof window !== 'undefined' && window.algDesktop?.isElectron);
}

export async function checkDesktopFastEngine(): Promise<{
  isDesktop: boolean;
  hasSumatra: boolean;
  engineName: string;
}> {
  if (!isElectronDesktop() || !window.algDesktop) {
    return {
      isDesktop: false,
      hasSumatra: false,
      engineName: 'PDF-Lib Offline Engine (Web/Mobile)',
    };
  }
  try {
    const res = await window.algDesktop.checkFastEngine();
    return {
      isDesktop: true,
      hasSumatra: res.hasSumatra,
      engineName: res.engineName,
    };
  } catch {
    return {
      isDesktop: true,
      hasSumatra: false,
      engineName: 'Windows Native Print Spooler',
    };
  }
}

export async function discoverWindowsPrinters(): Promise<{
  printers: WindowsPrinter[];
  isLiveWindows: boolean;
  error?: string;
}> {
  if (isElectronDesktop() && window.algDesktop) {
    try {
      const res = await window.algDesktop.getPrinters();
      if (res.ok && res.printers.length > 0) {
        return {
          printers: res.printers.map((p) => ({
            ...p,
            trays: p.trays && p.trays.length > 0 ? p.trays : DEFAULT_GENERIC_TRAYS,
            isSimulated: false,
          })),
          isLiveWindows: true,
        };
      }
      return {
        printers: [],
        isLiveWindows: true,
        error: res.error || 'لم يتم العثور على طابعات مثبتة على نظام ويندوز.',
      };
    } catch (err) {
      return {
        printers: [],
        isLiveWindows: true,
        error:
          err instanceof Error
            ? err.message
            : 'تعذر قراءة قائمة طابعات ويندوز.',
      };
    }
  }

  // Brief natural scan animation delay inside web preview
  await new Promise((r) => setTimeout(r, 420));
  return {
    printers: WEB_PREVIEW_PRINTERS,
    isLiveWindows: false,
  };
}

export async function encodeBlobToBase64(
  blob: Blob,
  fallbackBytes: Uint8Array
): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Invalid reader result'));
        reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
        reader.readAsDataURL(blob);
      });
      const idx = dataUrl.indexOf(',');
      if (idx !== -1) return dataUrl.slice(idx + 1);
    } catch {
      // fall through
    }
  }
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < fallbackBytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...fallbackBytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

export async function sendJobToWindowsPrinter(
  job: GeneratedPrintJob,
  targetPrinter: WindowsPrinter
): Promise<ElectronPrintResponse> {
  if (!isElectronDesktop() || !window.algDesktop) {
    return {
      ok: false,
      engine: 'electron',
      engineLabel: 'Web Preview',
      error: 'غير متصل بتطبيق سطح المكتب Electron.',
    };
  }

  const matchedTray = targetPrinter.trays.find(
    (t) => t.id === job.primaryTray || t.rawName === job.primaryTray
  );
  const resolvedTray =
    job.primaryTray === 'auto'
      ? 'auto'
      : matchedTray?.rawName || job.primaryTray;

  const pdfBase64 = await encodeBlobToBase64(job.blob, job.pdfBytes);
  return window.algDesktop.printPdf({
    jobId: job.jobId,
    fileName: job.fileName,
    pdfBase64,
    printerName: targetPrinter.name,
    color: job.primaryColor,
    duplex: job.primaryDuplex,
    tray: resolvedTray,
    paperSize: job.primaryPaperSize,
    orientation: job.primaryOrientation,
    scaleMode: job.primaryScaleMode,
    quality: job.primaryQuality,
    totalOutputPdfPages: job.totalOutputPdfPages,
    fastDirectSpool: job.fastDirectSpool,
  });
}

export async function pollWindowsSpooler(
  printerName: string
): Promise<WindowsSpoolerJobInfo[]> {
  if (!isElectronDesktop() || !window.algDesktop) return [];
  try {
    const res = await window.algDesktop.getSpoolerJobs(printerName);
    return res.ok ? res.jobs : [];
  } catch {
    return [];
  }
}

export async function cancelWindowsSpoolerJob(
  printerName: string,
  windowsJobId?: number,
  documentToken?: string
): Promise<boolean> {
  if (!isElectronDesktop() || !window.algDesktop) return true;
  try {
    const res = await window.algDesktop.cancelPrintJob(
      printerName,
      windowsJobId,
      documentToken
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function openWindowsPrinterProperties(
  printerName: string
): Promise<boolean> {
  if (!isElectronDesktop() || !window.algDesktop) return false;
  const res = await window.algDesktop.openPrinterProperties(printerName);
  return res.ok;
}

export async function openWindowsPrintQueue(
  printerName: string
): Promise<boolean> {
  if (!isElectronDesktop() || !window.algDesktop) return false;
  const res = await window.algDesktop.openPrintQueueWindow(printerName);
  return res.ok;
}

export async function saveJobViaDesktopDialog(
  job: GeneratedPrintJob
): Promise<{ ok: boolean; cancelled?: boolean; path?: string; error?: string }> {
  if (!isElectronDesktop() || !window.algDesktop) {
    return { ok: false, error: 'Desktop dialog unavailable' };
  }
  const pdfBase64 = await encodeBlobToBase64(job.blob, job.pdfBytes);
  return window.algDesktop.savePdfDialog(job.fileName, pdfBase64);
}

export async function openJobViaDesktopViewer(
  job: GeneratedPrintJob
): Promise<{ ok: boolean; path?: string; error?: string }> {
  if (!isElectronDesktop() || !window.algDesktop) {
    return { ok: false, error: 'Desktop viewer unavailable' };
  }
  const pdfBase64 = await encodeBlobToBase64(job.blob, job.pdfBytes);
  return window.algDesktop.openPdfExternal(job.fileName, pdfBase64);
}

/**
 * Play a subtle, pleasant studio completion chime using Web Audio API (100% offline).
 */
export function playCompletionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5 crisp pleasant ding
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.11;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // ignore audio block
  }
}
