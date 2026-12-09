export type ThemeId = 'dark' | 'light' | 'royal' | 'emerald' | 'crimson';

export type FileSourceType = 'pdf' | 'image' | 'docx' | 'xlsx' | 'pptx';

export type PageRangeMode = 'all' | 'custom' | 'odd' | 'even';

export type LayoutMode = '1-up' | '2-up' | '4-up' | 'booklet';

export type BindingDirection = 'rtl' | 'ltr';

export type PaperSize = 'A4' | 'A3' | 'A5' | 'Letter';

export type Orientation = 'portrait' | 'landscape';

export type DuplexMode = 'simplex' | 'duplex-long' | 'duplex-short';

/** Supports built-in presets ('auto','tray1','tray2','tray3','bypass') OR any exact Windows PaperSource name */
export type PaperTray = string;

export type ColorMode = 'bw' | 'color';

export type PrintQuality = 'draft' | 'normal' | 'high';

export type ScaleMode = 'fit' | 'actual' | 'shrink';

export interface PrinterTrayInfo {
  id: string;
  label: string;
  rawName: string;
  rawKind?: number;
}

export type PrinterStatusCode =
  | 'ready'
  | 'printing'
  | 'paused'
  | 'offline'
  | 'error'
  | 'paper-out';

export interface WindowsPrinter {
  name: string;
  displayName: string;
  isDefault: boolean;
  isOnline: boolean;
  status: PrinterStatusCode;
  statusLabel: string;
  driverName: string;
  portName: string;
  supportsColor: boolean;
  canDuplex: boolean;
  trays: PrinterTrayInfo[];
  activeJobs: number;
  ppmSpeed: number;
  isSimulated?: boolean;
}

export interface WindowsSpoolerJobInfo {
  id: number;
  documentName: string;
  totalPages: number;
  pagesPrinted: number;
  remainingPages: number;
  jobStatus: string;
  sizeBytes?: number;
}

export interface PrintSettings {
  pageRangeMode: PageRangeMode;
  customRange: string;
  layout: LayoutMode;
  bindingDirection: BindingDirection;
  paperSize: PaperSize;
  orientation: Orientation;
  duplex: DuplexMode;
  tray: PaperTray;
  color: ColorMode;
  copies: number;
  /** Subtle page borders / booklet fold marks */
  drawGuides: boolean;
  /** Inner margin in PDF points (0 = edge, 4 = tight, 10 = standard, 20 = wide) */
  marginPt: number;
  /** True raster grayscale conversion when B&W selected (optional) */
  forceRasterGrayscale: boolean;
  /** Rotate back side 180° for long-edge booklet printers */
  rotateBackSide180: boolean;
  /** Print quality hint sent to printer driver */
  quality: PrintQuality;
  /** Fit / Actual 100% / Shrink oversized */
  scaleMode: ScaleMode;
  /** Reverse output order (last sheet printed first for face-up trays) */
  reverseOrder: boolean;
  /** Collate multi-copy jobs (1-2-3, 1-2-3 vs 1-1, 2-2, 3-3) */
  collate: boolean;
  /** Stamp crisp page numbers on bottom center of imposed output sides */
  addPageNumbers: boolean;
  /** Optional translucent diagonal watermark text stamped inside output PDF */
  watermarkText: string;
  /** Enable ultra-fast SumatraPDF direct spooling on Windows Desktop */
  fastDirectSpool: boolean;
  /** Optional dedicated printer name for this specific queue item (overrides global selected printer) */
  printerOverride?: string;
  /** User-defined source-page order used by the live preview and PDF output. */
  pageOrder?: number[];
}

export interface QueueItem {
  id: string;
  name: string;
  sourceType: FileSourceType;
  originalSizeBytes: number;
  totalPages: number;
  /** Canonical normalized PDF bytes ready for pdf-lib & pdfjs-dist */
  pdfBytes: Uint8Array;
  /** Width / height of page 1 in PDF points */
  firstPageWidth: number;
  firstPageHeight: number;
  /** Optional first-page preview data URL thumbnail */
  thumbnailUrl?: string;
  /** Conversion info note (e.g., for Office files) */
  conversionNote?: string;
  addedAt: number;
  settings: PrintSettings;
}

export interface PageRangeResult {
  pages: number[]; // 1-indexed page numbers
  invalidTokens: string[];
  summary: string;
  isValid: boolean;
}

export interface SheetSlot {
  /** 1-indexed original PDF page number, or null for blank padding slot */
  pageNumber: number | null;
  /** Visual grid column index (0-based from left in PDF coordinates) */
  col: number;
  /** Visual grid row index (0-based from top) */
  row: number;
  /** Slot semantic tag for Booklet UI */
  role?: 'cover-front' | 'cover-back' | 'inner';
}

export interface PlannedOutputSide {
  /** 0-indexed output PDF page index (per single copy) */
  sideIndex: number;
  /** 1-indexed physical paper sheet number (per single copy) */
  physicalSheetNumber: number;
  /** Whether this side is front or back of physical paper */
  face: 'front' | 'back';
  /** Number of grid columns on the output sheet */
  cols: number;
  /** Number of grid rows on the output sheet */
  rows: number;
  /** Ordered slots (left-to-right, top-to-bottom visually) */
  slots: SheetSlot[];
  /** Rotate entire side 180 deg in PDF output */
  rotate180?: boolean;
  /** Effective sheet dimensions in PDF points */
  sheetWidthPt: number;
  sheetHeightPt: number;
  /** Effective orientation */
  effectiveOrientation: Orientation;
}

export interface SheetPlan {
  selectedPages: number[];
  paddedPageCount: number;
  blankSlotsAdded: number;
  sidesPerCopy: PlannedOutputSide[];
  /** Physical paper sheets required for ONE copy */
  physicalSheetsPerCopy: number;
  /** Whether an extra blank back side is added between copies/files for duplex integrity */
  needsDuplexCopyPadding: boolean;
  /** Total output PDF pages for all copies (including duplex padding if enabled) */
  totalOutputPdfPages: number;
  /** Total physical paper sheets for all copies */
  totalPhysicalSheets: number;
  /** Physical sheets saved compared to naive 1-up simplex printing */
  savedSheets: number;
  /** Paper savings percentage (0..88) */
  savingsPercent: number;
  effectiveOrientation: Orientation;
  sheetWidthPt: number;
  sheetHeightPt: number;
  /** Whether Booklet mode forced landscape & duplex behavior */
  isBooklet: boolean;
}

export interface PricingConfig {
  a4BwSimplex: number;
  a4BwDuplex: number;
  a4ColorSimplex: number;
  a4ColorDuplex: number;
  a3Multiplier: number;
  a5Multiplier: number;
  bookletBindFeePerCopy: number;
  includeJobTicketPage: boolean;
  currencyLabel: string;
}

export interface ItemCostBreakdown {
  selectedPagesCount: number;
  sidesPerCopy: number;
  physicalSheetsPerCopy: number;
  totalPhysicalSheets: number;
  totalOutputPdfPages: number;
  savedSheets: number;
  savingsPercent: number;
  unitSheetPrice: number;
  sheetsSubtotal: number;
  bookletFeeTotal: number;
  totalCost: number;
  isDuplexPriced: boolean;
}

export type LicenseType = 'trial' | 'lifetime';

export interface LicenseState {
  type: LicenseType;
  activatedAt: number;
  expiresAt?: number;
}

export interface ImpositionProgress {
  phase: 'preparing' | 'processing' | 'finalizing' | 'spooling' | 'done';
  percent: number;
  message: string;
  currentFileIndex: number;
  totalFiles: number;
  currentFileName: string;
}

export interface GeneratedPrintJob {
  jobId: string;
  fileName: string;
  blob: Blob;
  blobUrl: string;
  pdfBytes: Uint8Array;
  fileSizeBytes: number;
  totalOutputPdfPages: number;
  totalPhysicalSheets: number;
  totalFiles: number;
  totalCost: number;
  createdAt: number;
  summaryLines: string[];
  traysUsed: string[];
  duplexNotes: string[];
  hasBooklet: boolean;
  primaryPrinterName: string;
  primaryColor: ColorMode;
  primaryDuplex: DuplexMode;
  primaryTray: string;
  primaryPaperSize: PaperSize;
  primaryOrientation: Orientation;
  primaryScaleMode: ScaleMode;
  primaryQuality: PrintQuality;
  fastDirectSpool: boolean;
}

export type LivePrintPhase =
  | 'building'
  | 'spooling'
  | 'printing'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'ready-web'
  | 'error';

export interface ActiveSpoolSession {
  jobId: string;
  printerName: string;
  printerDisplayName: string;
  fileName: string;
  engineLabel: string;
  phase: LivePrintPhase;
  totalPhysicalSheets: number;
  printedSheets: number;
  remainingSheets: number;
  totalOutputPdfPages: number;
  printedPdfPages: number;
  remainingPdfPages: number;
  ppmSpeed: number;
  etaSeconds: number;
  startedAt: number;
  completedAt?: number;
  windowsJobId?: number;
  spoolerStatusText: string;
  isSimulated: boolean;
  trayLabel: string;
  duplexLabel: string;
  colorLabel: string;
  tempFilePath?: string;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  pageRangeMode: 'all',
  customRange: '',
  layout: '1-up',
  bindingDirection: 'rtl',
  paperSize: 'A4',
  orientation: 'portrait',
  duplex: 'simplex',
  tray: 'auto',
  color: 'bw',
  copies: 1,
  drawGuides: false,
  marginPt: 10,
  forceRasterGrayscale: false,
  rotateBackSide180: false,
  quality: 'normal',
  scaleMode: 'fit',
  reverseOrder: false,
  collate: true,
  addPageNumbers: false,
  watermarkText: '',
  fastDirectSpool: true,
  pageOrder: [],
};

export const DEFAULT_PRICING: PricingConfig = {
  a4BwSimplex: 1.5,
  a4BwDuplex: 2.0,
  a4ColorSimplex: 5.0,
  a4ColorDuplex: 8.0,
  a3Multiplier: 2.0,
  a5Multiplier: 0.75,
  bookletBindFeePerCopy: 0,
  includeJobTicketPage: false,
  currencyLabel: 'ج.م',
};

export type PrintButtonPhase = 'ready' | 'preparing' | 'printing' | 'completed';
