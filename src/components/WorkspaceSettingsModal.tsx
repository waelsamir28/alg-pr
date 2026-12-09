import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  BookOpen,
  Check,
  Contrast,
  Database,
  FilePlus2,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Layers,
  MousePointer2,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { PrintSettings, QueueItem } from '../types/print';
import type {
  BannerVariant,
  ShortcutAction,
  WorkspacePreferences,
} from '../types/preferences';
import {
  DEFAULT_SHORTCUTS,
  QUICK_PRESETS,
  shortcutFromEvent,
  shortcutLabel,
} from '../utils/preferences';

export type SessionPersistenceStatus =
  | 'loading'
  | 'saving'
  | 'saved'
  | 'disabled'
  | 'error';

interface WorkspaceSettingsModalProps {
  preferences: WorkspacePreferences;
  onChange: (next: WorkspacePreferences) => void;
  onClose: () => void;
  onApplyPreset: (presetId: string) => void;
  onSaveCustomPreset: (name: string, settings: Partial<PrintSettings>) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  onNewSession: () => void;
  sessionStatus: SessionPersistenceStatus;
  queueCount: number;
  selectedItem: QueueItem | null;
}

const BANNER_OPTIONS: Array<{
  id: BannerVariant;
  name: string;
  englishName: string;
  description: string;
  className: string;
}> = [
  {
    id: 'auto',
    name: 'تلقائي حسب الثيم',
    englishName: 'Automatic',
    description: 'يتبدل مع الثيم مع الحفاظ على لون الشريط العلوي',
    className: 'banner-option-auto',
  },
  {
    id: 'classic',
    name: 'الكلاسيكي الداكن',
    englishName: 'Classic Dark',
    description: 'البانر الأصلي ALG PRINT بأسلوبه الليلي',
    className: 'banner-option-classic',
  },
  {
    id: 'light',
    name: 'فاتح متناسق',
    englishName: 'Light Adaptive',
    description: 'نسخة نهارية بيضاء وزرقاء مريحة للعين',
    className: 'banner-option-light',
  },
  {
    id: 'pastel-glass',
    name: 'زجاج الباستيل',
    englishName: 'Pastel Glass',
    description: 'ألواح زجاجية ناعمة مستوحاة من Windows 11',
    className: 'banner-option-pastel-glass',
  },
  {
    id: 'minimal-gold',
    name: 'أبيض وذهبي بسيط',
    englishName: 'Minimal Gold',
    description: 'خلفية بيضاء وخطوط ذهبية راقية',
    className: 'banner-option-minimal-gold',
  },
  {
    id: 'cmyk',
    name: 'CMYK مطبعي',
    englishName: 'CMYK Press',
    description: 'حبر وورق وعلامات تسجيل مطبعية متحركة بهدوء',
    className: 'banner-option-cmyk',
  },
  {
    id: 'blueprint',
    name: 'مخطط هندسي',
    englishName: 'Blueprint',
    description: 'رسم فني لطابعة وأدراج ورق على شبكة هندسية',
    className: 'banner-option-blueprint',
  },
];

const SHORTCUT_ROWS: Array<{
  action: ShortcutAction;
  label: string;
  englishLabel: string;
}> = [
  { action: 'addFiles', label: 'إضافة ملفات', englishLabel: 'Add files' },
  { action: 'print', label: 'معالجة وطباعة', englishLabel: 'Print' },
  { action: 'cycleTheme', label: 'تبديل الثيم', englishLabel: 'Cycle theme' },
  {
    action: 'toggleBanner',
    label: 'إخفاء/إظهار البانر',
    englishLabel: 'Toggle banner',
  },
  {
    action: 'reprintLast',
    label: 'إعادة آخر أمر',
    englishLabel: 'Reprint last job',
  },
];

const SESSION_STATUS_LABEL: Record<SessionPersistenceStatus, string> = {
  loading: 'جاري استعادة الجلسة...',
  saving: 'جاري حفظ الجلسة...',
  saved: 'محفوظة على هذا الجهاز',
  disabled: 'الحفظ التلقائي متوقف',
  error: 'تعذر الحفظ — المساحة قد تكون ممتلئة',
};

export const WorkspaceSettingsModal: React.FC<WorkspaceSettingsModalProps> = ({
  preferences,
  onChange,
  onClose,
  onApplyPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onNewSession,
  sessionStatus,
  queueCount,
  selectedItem,
}) => {
  const [recording, setRecording] = useState<ShortcutAction | null>(null);
  const [presetName, setPresetName] = useState('');
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const tr = (ar: string, en: string) =>
    preferences.tooltipLanguage === 'en' ? en : ar;

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!recording) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') {
        setRecording(null);
        return;
      }
      const binding = shortcutFromEvent(event);
      if (!binding) return;
      onChange({
        ...preferences,
        shortcuts: {
          ...preferences.shortcuts,
          [recording]: binding,
        },
      });
      setRecording(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, onChange, preferences]);

  useEffect(() => {
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !recording) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [onClose, recording]);

  const duplicateShortcuts = useMemo(() => {
    const seen = new Map<string, ShortcutAction>();
    const duplicates = new Set<ShortcutAction>();
    for (const row of SHORTCUT_ROWS) {
      const label = shortcutLabel(preferences.shortcuts[row.action]);
      const previous = seen.get(label);
      if (previous) {
        duplicates.add(previous);
        duplicates.add(row.action);
      }
      seen.set(label, row.action);
    }
    return duplicates;
  }, [preferences.shortcuts]);

  const update = (patch: Partial<WorkspacePreferences>) => {
    onChange({ ...preferences, ...patch });
  };

  const savePreset = () => {
    const name = presetName.trim();
    if (!name || !selectedItem) return;
    onSaveCustomPreset(name, {
      pageRangeMode: selectedItem.settings.pageRangeMode,
      customRange: selectedItem.settings.customRange,
      layout: selectedItem.settings.layout,
      bindingDirection: selectedItem.settings.bindingDirection,
      paperSize: selectedItem.settings.paperSize,
      orientation: selectedItem.settings.orientation,
      duplex: selectedItem.settings.duplex,
      tray: selectedItem.settings.tray,
      color: selectedItem.settings.color,
      copies: selectedItem.settings.copies,
      drawGuides: selectedItem.settings.drawGuides,
      marginPt: selectedItem.settings.marginPt,
      forceRasterGrayscale: selectedItem.settings.forceRasterGrayscale,
      rotateBackSide180: selectedItem.settings.rotateBackSide180,
      quality: selectedItem.settings.quality,
      scaleMode: selectedItem.settings.scaleMode,
      reverseOrder: selectedItem.settings.reverseOrder,
      collate: selectedItem.settings.collate,
      addPageNumbers: selectedItem.settings.addPageNumbers,
      watermarkText: selectedItem.settings.watermarkText,
      fastDirectSpool: selectedItem.settings.fastDirectSpool,
    });
    setPresetName('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-settings-title"
        className="studio-panel w-full max-w-4xl max-h-[94dvh] animate-modal-in shadow-[0_24px_70px_rgba(0,0,0,0.7)]"
      >
        <div className="studio-panel-header flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Sparkles className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h2
                id="workspace-settings-title"
                className="text-[14px] font-black leading-tight"
              >
                تخصيص مساحة العمل
              </h2>
              <p className="text-[10px] studio-panel-sub mt-0.5">
                المظهر، البانر، اختصاراتك، الإعدادات المسبقة والإتاحة — تُحفظ تلقائياً
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/40 text-white flex items-center justify-center cursor-pointer"
            aria-label={tr('إغلاق التخصيص', 'Close customization')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {/* Banner and appearance */}
          <section className="studio-card p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <div>
                <h3 className="text-[12.5px] font-extrabold">المظهر والبانر</h3>
                <p className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  كل التصاميم بارتفاع النصف نفسه، والشريط العلوي وحده يعرض ألوان الثيمات الخمسة.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {BANNER_OPTIONS.map((option) => {
                const active = preferences.bannerVariant === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => update({ bannerVariant: option.id })}
                    aria-pressed={active}
                    className={`text-right p-2.5 cursor-pointer studio-card ${active ? 'studio-card-active' : 'studio-card-hover'}`}
                  >
                    <span className={`banner-option-preview ${option.className}`}>
                      <span className="banner-option-strip" />
                    </span>
                    <span className="flex items-center justify-between gap-2 mt-2">
                      <span
                        className="text-[11.5px] font-extrabold"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {option.name}
                      </span>
                      {active && (
                        <Check
                          className="w-3.5 h-3.5"
                          style={{ color: 'var(--accent)' }}
                        />
                      )}
                    </span>
                    <span
                      className="block text-[9px] mt-0.5"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {option.englishName} — {option.description}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="setting-toggle-row">
                <input
                  type="checkbox"
                  checked={preferences.bannerHidden}
                  onChange={(event) =>
                    update({ bannerHidden: event.target.checked })
                  }
                />
                <span>
                  <strong>إخفاء البانر</strong>
                  <small>
                    توسيع مساحة العمل —{' '}
                    {shortcutLabel(preferences.shortcuts.toggleBanner)}
                  </small>
                </span>
              </label>
              <label className="setting-toggle-row">
                <input
                  type="checkbox"
                  checked={preferences.showPrinterName}
                  onChange={(event) =>
                    update({ showPrinterName: event.target.checked })
                  }
                />
                <span>
                  <strong>اسم الطابعة بجوار الأيقونة</strong>
                  <small>يظهر تلقائياً على الشاشات العريضة فقط</small>
                </span>
              </label>
            </div>
          </section>

          {/* Quick and custom presets */}
          <section className="studio-card p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <div>
                <h3 className="text-[12.5px] font-extrabold">إعدادات الطباعة بنقرة واحدة</h3>
                <p className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  تُطبق على الملف المحدد وتبقى محفوظة مع الطابور والجلسة.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {QUICK_PRESETS.map((preset) => {
                const active = preferences.lastPresetId === preset.id;
                const Icon =
                  preset.id === 'quick-booklet'
                    ? BookOpen
                    : preset.id === 'quick-duplex'
                      ? Layers
                      : preset.id === 'quick-4up'
                        ? FilePlus2
                        : Printer;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!selectedItem}
                    onClick={() => onApplyPreset(preset.id)}
                    className={`p-2.5 text-right cursor-pointer studio-card disabled:opacity-40 ${active ? 'studio-card-active' : 'studio-card-hover'}`}
                  >
                    <Icon className="w-4 h-4 mb-1.5" style={{ color: 'var(--accent)' }} />
                    <span
                      className="block text-[11px] font-extrabold"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {preset.name}
                    </span>
                    <span
                      className="block text-[9px] mt-0.5 leading-relaxed"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {preset.description}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="rounded-xl border p-2.5 space-y-2"
              style={{
                background: 'var(--panel-bg-subtle)',
                borderColor: 'var(--card-border)',
              }}
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={presetName}
                  onChange={(event) => setPresetName(event.target.value)}
                  placeholder="اسم إعداد مسبق جديد — مثال: بوكليت الملخصات"
                  className="studio-input flex-1 h-9 px-3 text-[11px]"
                  maxLength={60}
                  aria-label="اسم الإعداد المسبق"
                />
                <button
                  type="button"
                  disabled={!selectedItem || !presetName.trim()}
                  onClick={savePreset}
                  className="studio-btn-primary h-9 px-3.5 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  حفظ إعدادات الملف المحدد
                </button>
              </div>

              {preferences.customPresets.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {preferences.customPresets.map((preset) => (
                    <div
                      key={preset.id}
                      className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--card-border)',
                      }}
                    >
                      <button
                        type="button"
                        disabled={!selectedItem}
                        onClick={() => onApplyPreset(preset.id)}
                        className="flex-1 min-w-0 text-right cursor-pointer disabled:opacity-40"
                      >
                        <span
                          className="block text-[10.5px] font-extrabold truncate"
                          style={{ color: 'var(--ink-primary)' }}
                        >
                          {preset.name}
                        </span>
                        <span
                          className="block text-[9px]"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          إعداد محفوظ — انقر للتطبيق
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPreset(preset.id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer hover:bg-rose-500/20"
                        style={{ color: 'var(--danger-fg)' }}
                        aria-label={`حذف ${preset.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[9.5px]" style={{ color: 'var(--ink-muted)' }}>
                  يمكنك حفظ إعدادات أي ملف محدد كوصفة دائمة وإعادة استخدامها على الملفات الجديدة.
                </p>
              )}
            </div>
          </section>

          {/* Shortcuts */}
          <section className="studio-card p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Keyboard className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <div>
                <h3 className="text-[12.5px] font-extrabold">الاختصارات المخصصة</h3>
                <p className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  انقر على الاختصار ثم اضغط التركيبة الجديدة — تظهر فوراً في التلميحات.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SHORTCUT_ROWS.map((row) => (
                <div
                  key={row.action}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                  style={{
                    background: 'var(--panel-bg-subtle)',
                    borderColor: duplicateShortcuts.has(row.action)
                      ? 'var(--warn-border)'
                      : 'var(--card-border)',
                  }}
                >
                  <span className="min-w-0">
                    <strong
                      className="block text-[11px]"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {row.label}
                    </strong>
                    <small
                      className="text-[9px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {row.englishLabel}
                    </small>
                  </span>
                  <button
                    type="button"
                    onClick={() => setRecording(row.action)}
                    className={`min-w-[108px] h-8 px-2 rounded-lg border text-[10.5px] font-black tnum cursor-pointer ${
                      recording === row.action ? 'badge-warn animate-pulse' : 'badge-accent'
                    }`}
                    aria-label={`تغيير اختصار ${row.label}`}
                  >
                    {recording === row.action
                      ? 'اضغط المفاتيح...'
                      : shortcutLabel(preferences.shortcuts[row.action])}
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[9.5px]" style={{ color: 'var(--ink-muted)' }}>
                استخدم Ctrl أو Alt مع حرف/رقم. Esc يلغي التسجيل، وF11 لملء الشاشة.
                {duplicateShortcuts.size > 0 &&
                  ' يوجد تكرار في الاختصارات — أول إجراء مطابق في القائمة هو الذي سيعمل.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  update({
                    shortcuts: { ...DEFAULT_SHORTCUTS },
                  })
                }
                className="studio-btn-secondary h-7 px-2.5 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                استعادة الافتراضي
              </button>
            </div>
          </section>

          {/* Session persistence */}
          <section className="studio-card p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <div>
                <h3 className="text-[12.5px] font-extrabold">استمرارية الجلسة</h3>
                <p className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  الملفات نفسها وإعدادات كل ملف وآخر أمر طباعة تبقى بعد إغلاق البرنامج.
                </p>
              </div>
            </div>

            <label className="setting-toggle-row">
              <input
                type="checkbox"
                checked={preferences.persistSession}
                onChange={(event) =>
                  update({ persistSession: event.target.checked })
                }
              />
              <span>
                <strong>استعادة الطابور وآخر أمر تلقائياً</strong>
                <small>{SESSION_STATUS_LABEL[sessionStatus]}</small>
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                {queueCount} ملف محفوظ في الجلسة الحالية — الحفظ محلي فقط دون رفع للإنترنت.
              </span>
              <button
                type="button"
                onClick={onNewSession}
                className="studio-btn-danger h-8 px-3 text-[10.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                جلسة جديدة وتفريغ الطابور
              </button>
            </div>
          </section>

          {/* Accessibility */}
          <section className="studio-card p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Accessibility className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <div>
                <h3 className="text-[12.5px] font-extrabold">الإتاحة وسهولة الاستخدام</h3>
                <p className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  تباين أعلى، حركة أقل، تنقل بلوحة المفاتيح وتلميحات عربية أو إنجليزية.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="setting-toggle-row">
                <input
                  type="checkbox"
                  checked={preferences.reducedMotion}
                  onChange={(event) =>
                    update({ reducedMotion: event.target.checked })
                  }
                />
                <span>
                  <strong>تقليل الحركة</strong>
                  <small>إيقاف الوميض والأنيميشن الزخرفي تدريجياً</small>
                </span>
              </label>

              <label className="setting-toggle-row">
                <input
                  type="checkbox"
                  checked={preferences.highContrast}
                  onChange={(event) =>
                    update({ highContrast: event.target.checked })
                  }
                />
                <span>
                  <strong>
                    <Contrast className="w-3 h-3 inline ml-1" />
                    تباين أعلى
                  </strong>
                  <small>نصوص أوضح وحدود أقوى ومؤشر تركيز ظاهر</small>
                </span>
              </label>

              <label className="setting-toggle-row">
                <input
                  type="checkbox"
                  checked={preferences.keyboardNavigation}
                  onChange={(event) =>
                    update({ keyboardNavigation: event.target.checked })
                  }
                />
                <span>
                  <strong>
                    <MousePointer2 className="w-3 h-3 inline ml-1" />
                    تنقل محسّن بلوحة المفاتيح
                  </strong>
                  <small>Alt+1/2/3 للأقسام، والأسهم داخل الطابور، وF6 للتنقل</small>
                </span>
              </label>

              <div className="setting-toggle-row">
                <Languages className="w-4 h-4 shrink-0" />
                <span className="flex-1">
                  <strong>لغة التلميحات — Tooltip language</strong>
                  <small>Arabic / English</small>
                </span>
                <span className="inline-flex rounded-lg overflow-hidden border" style={{ borderColor: 'var(--card-border)' }}>
                  {(['ar', 'en'] as const).map((language) => (
                    <button
                      key={language}
                      type="button"
                      onClick={() => update({ tooltipLanguage: language })}
                      className={`h-7 px-2.5 text-[10px] font-black cursor-pointer ${
                        preferences.tooltipLanguage === language
                          ? 'badge-accent'
                          : ''
                      }`}
                      aria-pressed={preferences.tooltipLanguage === language}
                    >
                      {language === 'ar' ? 'عربي' : 'EN'}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          </section>
        </div>

        <div
          className="shrink-0 px-3.5 py-2.5 border-t flex items-center justify-between gap-2"
          style={{
            background: 'var(--panel-bg-subtle)',
            borderColor: 'var(--panel-border)',
          }}
        >
          <span className="text-[9.5px]" style={{ color: 'var(--ink-muted)' }}>
            <Palette className="w-3 h-3 inline ml-1" />
            كل التفضيلات تُحفظ محلياً 100% دون إنترنت.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="studio-btn-primary h-8 px-5 text-[11px] font-extrabold cursor-pointer"
          >
            تم
          </button>
        </div>
      </section>
    </div>
  );
};

export default WorkspaceSettingsModal;