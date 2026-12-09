import type { PrintSettings } from './print';

export type BannerVariant =
  | 'auto'
  | 'classic'
  | 'light'
  | 'pastel-glass'
  | 'minimal-gold'
  | 'cmyk'
  | 'blueprint';

export type TooltipLanguage = 'ar' | 'en';

export type ShortcutAction =
  | 'addFiles'
  | 'print'
  | 'cycleTheme'
  | 'toggleBanner'
  | 'reprintLast';

export interface ShortcutBinding {
  /** Lowercase KeyboardEvent.key value (letter, digit, or F1..F12) */
  key: string;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
}

export type ShortcutMap = Record<ShortcutAction, ShortcutBinding>;

export interface WorkspacePreset {
  id: string;
  name: string;
  englishName?: string;
  description?: string;
  settings: Partial<PrintSettings>;
  builtIn?: boolean;
  createdAt?: number;
}

export interface WorkspacePreferences {
  /** Banner artwork selection. `auto` follows the active color theme. */
  bannerVariant: BannerVariant;
  bannerHidden: boolean;
  showPrinterName: boolean;
  /** Restore files, per-file settings and the last job between sessions. */
  persistSession: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  keyboardNavigation: boolean;
  tooltipLanguage: TooltipLanguage;
  shortcuts: ShortcutMap;
  customPresets: WorkspacePreset[];
  lastPresetId: string | null;
}

export interface ResolvedBannerVariant {
  requested: BannerVariant;
  resolved: Exclude<BannerVariant, 'auto'>;
  label: string;
  englishLabel: string;
}