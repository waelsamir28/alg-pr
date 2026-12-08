import type {
  ColorMode,
  DuplexMode,
  Orientation,
  PaperSize,
  PrintQuality,
  ScaleMode,
  WindowsPrinter,
  WindowsSpoolerJobInfo,
} from './print';

export interface ElectronPrintRequest {
  jobId: string;
  fileName: string;
  pdfBase64: string;
  printerName: string;
  color: ColorMode;
  duplex: DuplexMode;
  tray: string;
  paperSize: PaperSize;
  orientation: Orientation;
  scaleMode: ScaleMode;
  quality: PrintQuality;
  totalOutputPdfPages: number;
  fastDirectSpool: boolean;
}

export interface ElectronPrintResponse {
  ok: boolean;
  engine: 'sumatra' | 'electron' | 'shell';
  engineLabel: string;
  tempFilePath?: string;
  documentToken?: string;
  windowsJobId?: number;
  message?: string;
  error?: string;
}

export interface AlgDesktopBridge {
  isElectron: true;
  platform: string;
  arch: string;
  appVersion: string;
  getFullscreen?: () => Promise<boolean>;
  toggleFullscreen?: () => Promise<void>;
  onFullscreenChange?: (callback: (active: boolean) => void) => () => void;
  checkFastEngine: () => Promise<{
    hasSumatra: boolean;
    sumatraPath?: string;
    engineName: string;
  }>;
  getPrinters: () => Promise<{
    ok: boolean;
    printers: WindowsPrinter[];
    error?: string;
  }>;
  printPdf: (req: ElectronPrintRequest) => Promise<ElectronPrintResponse>;
  getSpoolerJobs: (
    printerName: string
  ) => Promise<{
    ok: boolean;
    jobs: WindowsSpoolerJobInfo[];
    error?: string;
  }>;
  cancelPrintJob: (
    printerName: string,
    windowsJobId?: number,
    documentToken?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  openPrinterProperties: (printerName: string) => Promise<{ ok: boolean }>;
  openPrintQueueWindow: (printerName: string) => Promise<{ ok: boolean }>;
  openPdfExternal: (
    fileName: string,
    pdfBase64: string
  ) => Promise<{ ok: boolean; path?: string; error?: string }>;
  savePdfDialog: (
    defaultName: string,
    pdfBase64: string
  ) => Promise<{ ok: boolean; cancelled?: boolean; path?: string; error?: string }>;
}

declare global {
  interface Window {
    algDesktop?: AlgDesktopBridge;
  }
}
