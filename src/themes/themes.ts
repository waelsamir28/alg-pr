import type { ThemeId } from '../types/print';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  englishName: string;
  tagline: string;
  styleTag: string;
  isDark: boolean;
  /** Preview swatch colors for Magic Theme Switcher mini 3-panel mockup */
  swatch: {
    canvas: string;
    panel: string;
    headerBar: string;
    accent: string;
    accent2: string;
  };
  buttonRadiusPx: number;
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'dark',
    name: 'أوبسيديان داكن',
    englishName: 'Obsidian Dark',
    tagline: 'ثيم ليلي مريح للعين بلمسة نيون سماوي',
    styleTag: 'أزرار تقنية • وهج ليزر',
    isDark: true,
    swatch: {
      canvas: '#0A0E14',
      panel: '#151B26',
      headerBar: '#070A0F',
      accent: '#38BDF8',
      accent2: '#0284C7',
    },
    buttonRadiusPx: 10,
  },
  {
    id: 'light',
    name: 'بلاتينيوم فاتح',
    englishName: 'Platinum Light',
    tagline: 'أبيض ناصع ببارات علوية فولاذية داكنة',
    styleTag: 'أزرار ناعمة • ارتفاع سلس',
    isDark: false,
    swatch: {
      canvas: '#E6ECF3',
      panel: '#FFFFFF',
      headerBar: '#1B2A3D',
      accent: '#0067C0',
      accent2: '#0284C7',
    },
    buttonRadiusPx: 12,
  },
  {
    id: 'royal',
    name: 'كحلي ملكي وذهبي',
    englishName: 'Royal Gold',
    tagline: 'فخامة الكحلي العميق مع بريق الذهب المصقول',
    styleTag: 'أزرار فاخرة • وميض ذهبي',
    isDark: true,
    swatch: {
      canvas: '#081022',
      panel: '#12203B',
      headerBar: '#040914',
      accent: '#F5C542',
      accent2: '#D97706',
    },
    buttonRadiusPx: 14,
  },
  {
    id: 'emerald',
    name: 'زمردي مطبعي',
    englishName: 'Emerald Press',
    tagline: 'سطح ورقي هادئ ببارات زمردية عميقة',
    styleTag: 'أزرار حادة • ضغطة مطبعية',
    isDark: false,
    swatch: {
      canvas: '#E4EDE9',
      panel: '#FFFFFF',
      headerBar: '#0A3628',
      accent: '#059669',
      accent2: '#0D9488',
    },
    buttonRadiusPx: 7,
  },
  {
    id: 'crimson',
    name: 'جرافيت وعنابي',
    englishName: 'Carbon Ember',
    tagline: 'جرافيت مدخّن بطاقة برتقالي وعنابي متوهج',
    styleTag: 'أزرار كبسولة • حركة مرنة',
    isDark: true,
    swatch: {
      canvas: '#120F12',
      panel: '#1F1A1F',
      headerBar: '#090709',
      accent: '#F97316',
      accent2: '#E11D48',
    },
    buttonRadiusPx: 20,
  },
];

const THEME_STORAGE_KEY = 'alg_print_theme_v3';

export function loadSavedTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
    if (raw && THEMES.some((t) => t.id === raw)) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'royal';
}

export function saveTheme(themeId: ThemeId): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // ignore
  }
}

export function getThemeMeta(themeId: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === themeId) ?? THEMES[0];
}

export function getNextThemeId(current: ThemeId): ThemeId {
  const idx = THEMES.findIndex((t) => t.id === current);
  return THEMES[(idx + 1) % THEMES.length].id;
}
