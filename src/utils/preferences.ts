import type {
  BannerVariant,
  ResolvedBannerVariant,
  ShortcutBinding,
  ShortcutMap,
  WorkspacePreferences,
  WorkspacePreset,
} from '../types/preferences';
import type { PrintSettings, ThemeId } from '../types/print';

const PREFERENCES_KEY = 'alg_print_workspace_preferences_v1';

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  addFiles: { key: 'o', ctrl: true, shift: false, alt: false },
  print: { key: 'p', ctrl: true, shift: false, alt: false },
  cycleTheme: { key: 't', ctrl: true, shift: false, alt: false },
  toggleBanner: { key: 'b', ctrl: true, shift: false, alt: false },
  reprintLast: { key: 'r', ctrl: true, shift: true, alt: false },
};

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  bannerVariant: 'auto',
  bannerHidden: false,
  showPrinterName: true,
  persistSession: true,
  reducedMotion: false,
  highContrast: false,
  keyboardNavigation: true,
  tooltipLanguage: 'ar',
  shortcuts: DEFAULT_SHORTCUTS,
  customPresets: [],
  lastPresetId: null,
};

/** Ready-made, one-click print recipes. */
export const QUICK_PRESETS: WorkspacePreset[] = [
  {
    id: 'quick-booklet',
    name: 'بوكليت فوري',
    englishName: 'Instant Booklet',
    description: 'ترتيب كعب في المنتصف + وجهين + علامات الطي',
    builtIn: true,
    settings: {
      layout: 'booklet',
      bindingDirection: 'rtl',
      duplex: 'duplex-short',
      drawGuides: true,
      marginPt: 0,
    },
  },
  {
    id: 'quick-duplex',
    name: 'وجهين فوري',
    englishName: 'Instant Duplex',
    description: 'طباعة على الوجهين مع قلب الحافة الطويلة',
    builtIn: true,
    settings: {
      duplex: 'duplex-long',
    },
  },
  {
    id: 'quick-4up',
    name: '4 صفحات / ورقة',
    englishName: '4 Pages per Sheet',
    description: 'تجميع أربع صفحات في وجه واحد لتوفير الورق',
    builtIn: true,
    settings: {
      layout: '4-up',
      bindingDirection: 'rtl',
      orientation: 'portrait',
    },
  },
  {
    id: 'quick-mono',
    name: 'أبيض وأسود فوري',
    englishName: 'Instant Monochrome',
    description: 'تحويل الإخراج إلى أبيض وأسود بدون فقدان التفاصيل',
    builtIn: true,
    settings: {
      color: 'bw',
      forceRasterGrayscale: false,
    },
  },
];

export const ALL_BUILT_IN_PRESETS = [...QUICK_PRESETS];

const BANNER_VARIANTS: BannerVariant[] = [
  'auto',
  'classic',
  'light',
  'pastel-glass',
  'minimal-gold',
  'cmyk',
  'blueprint',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object';
}

function sanitizeBinding(
  value: unknown,
  fallback: ShortcutBinding
): ShortcutBinding {
  if (!isRecord(value) || typeof value.key !== 'string') return fallback;
  const key = value.key.toLowerCase();
  if (!/^([a-z0-9]|f([1-9]|1[0-2]))$/.test(key)) return fallback;
  return {
    key,
    ctrl: Boolean(value.ctrl),
    shift: Boolean(value.shift),
    alt: Boolean(value.alt),
  };
}

function sanitizePreset(value: unknown): WorkspacePreset | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return null;
  if (!isRecord(value.settings)) return null;
  return {
    id: value.id,
    name: value.name,
    englishName:
      typeof value.englishName === 'string' ? value.englishName : undefined,
    description:
      typeof value.description === 'string' ? value.description : undefined,
    settings: value.settings as Partial<PrintSettings>,
    builtIn: false,
    createdAt:
      typeof value.createdAt === 'number' ? value.createdAt : Date.now(),
  };
}

export function loadWorkspacePreferences(): WorkspacePreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_PREFERENCES;

    const shortcutValues = isRecord(parsed.shortcuts)
      ? parsed.shortcuts
      : {};
    const shortcuts = {
      addFiles: sanitizeBinding(
        shortcutValues.addFiles,
        DEFAULT_SHORTCUTS.addFiles
      ),
      print: sanitizeBinding(shortcutValues.print, DEFAULT_SHORTCUTS.print),
      cycleTheme: sanitizeBinding(
        shortcutValues.cycleTheme,
        DEFAULT_SHORTCUTS.cycleTheme
      ),
      toggleBanner: sanitizeBinding(
        shortcutValues.toggleBanner,
        DEFAULT_SHORTCUTS.toggleBanner
      ),
      reprintLast: sanitizeBinding(
        shortcutValues.reprintLast,
        DEFAULT_SHORTCUTS.reprintLast
      ),
    };

    const customPresets = Array.isArray(parsed.customPresets)
      ? parsed.customPresets
          .map(sanitizePreset)
          .filter((preset): preset is WorkspacePreset => Boolean(preset))
          .slice(0, 40)
      : [];

    const bannerVariant = BANNER_VARIANTS.includes(
      parsed.bannerVariant as BannerVariant
    )
      ? (parsed.bannerVariant as BannerVariant)
      : DEFAULT_PREFERENCES.bannerVariant;

    return {
      bannerVariant,
      bannerHidden: Boolean(parsed.bannerHidden),
      showPrinterName:
        typeof parsed.showPrinterName === 'boolean'
          ? parsed.showPrinterName
          : DEFAULT_PREFERENCES.showPrinterName,
      persistSession:
        typeof parsed.persistSession === 'boolean'
          ? parsed.persistSession
          : DEFAULT_PREFERENCES.persistSession,
      reducedMotion: Boolean(parsed.reducedMotion),
      highContrast: Boolean(parsed.highContrast),
      keyboardNavigation:
        typeof parsed.keyboardNavigation === 'boolean'
          ? parsed.keyboardNavigation
          : DEFAULT_PREFERENCES.keyboardNavigation,
      tooltipLanguage:
        parsed.tooltipLanguage === 'en' || parsed.tooltipLanguage === 'ar'
          ? parsed.tooltipLanguage
          : DEFAULT_PREFERENCES.tooltipLanguage,
      shortcuts,
      customPresets,
      lastPresetId:
        typeof parsed.lastPresetId === 'string' ? parsed.lastPresetId : null,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveWorkspacePreferences(prefs: WorkspacePreferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // Storage can be full or disabled in hardened WebView environments.
  }
}

export function resolveBannerVariant(
  requested: BannerVariant,
  themeId: ThemeId
): ResolvedBannerVariant {
  if (requested !== 'auto') {
    const labels: Record<
      Exclude<BannerVariant, 'auto'>,
      { ar: string; en: string }
    > = {
      classic: { ar: 'الكلاسيكي الداكن', en: 'Classic Dark' },
      light: { ar: 'فاتح متناسق', en: 'Light Adaptive' },
      'pastel-glass': { ar: 'زجاج الباستيل', en: 'Pastel Glass' },
      'minimal-gold': { ar: 'أبيض وذهبي', en: 'Minimal White & Gold' },
      cmyk: { ar: 'CMYK مطبعي', en: 'CMYK Press' },
      blueprint: { ar: 'مخطط هندسي', en: 'Engineering Blueprint' },
    };
    return {
      requested,
      resolved: requested,
      label: labels[requested].ar,
      englishLabel: labels[requested].en,
    };
  }

  const autoMap: Record<ThemeId, Exclude<BannerVariant, 'auto'>> = {
    dark: 'classic',
    light: 'light',
    royal: 'classic',
    emerald: 'light',
    crimson: 'classic',
  };
  const resolved = autoMap[themeId];
  return {
    requested,
    resolved,
    label: 'تلقائي حسب الثيم',
    englishLabel: 'Automatic with theme',
  };
}

export function shortcutLabel(binding: ShortcutBinding): string {
  const parts: string[] = [];
  if (binding.ctrl) parts.push('Ctrl');
  if (binding.alt) parts.push('Alt');
  if (binding.shift) parts.push('Shift');
  const keyLabel =
    binding.key.length === 1 ? binding.key.toUpperCase() : binding.key.toUpperCase();
  parts.push(keyLabel);
  return parts.join('+');
}

export function matchesShortcut(
  event: KeyboardEvent,
  binding: ShortcutBinding
): boolean {
  const ctrlOrMeta = event.ctrlKey || event.metaKey;
  return (
    ctrlOrMeta === binding.ctrl &&
    event.altKey === binding.alt &&
    event.shiftKey === binding.shift &&
    event.key.toLowerCase() === binding.key.toLowerCase()
  );
}

export function shortcutFromEvent(
  event: KeyboardEvent
): ShortcutBinding | null {
  const key = event.key.toLowerCase();
  if (['control', 'shift', 'alt', 'meta'].includes(key)) return null;
  if (!/^([a-z0-9]|f([1-9]|1[0-2]))$/.test(key)) return null;
  // Keep ordinary typing safe; shortcuts must include Ctrl/⌘ or Alt.
  if (!event.ctrlKey && !event.metaKey && !event.altKey) return null;
  return {
    key,
    ctrl: event.ctrlKey || event.metaKey,
    shift: event.shiftKey,
    alt: event.altKey,
  };
}

export function findPreset(
  id: string | null,
  customPresets: WorkspacePreset[]
): WorkspacePreset | undefined {
  if (!id) return undefined;
  return (
    QUICK_PRESETS.find((preset) => preset.id === id) ??
    customPresets.find((preset) => preset.id === id)
  );
}