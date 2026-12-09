import React from 'react';
import { Download, Image as ImageIcon, Monitor, Sparkles, X } from 'lucide-react';
import { algBannerSrc, algIconSrc } from './BrandMark';

interface BrandShowcaseModalProps {
  onClose: () => void;
}

function downloadAsset(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const BrandShowcaseModal: React.FC<BrandShowcaseModalProps> = ({
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92dvh] studio-panel animate-modal-in">
        {/* Darker Top Header Bar */}
        <div className="studio-panel-header flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[14.5px] font-extrabold">
                معرض الهوية البصرية — البانر والأيقونة
              </h2>
              <p className="text-[11px] studio-panel-sub">
                بانر البرنامج وأيقونة ملف التثبيت EXE بتصميم موحّد
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* 1. Composed Header Banner Showcase */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3
                  className="text-[14px] font-extrabold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  1. تصميم البانر الرئيسي الكامل (Header Banner)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadAsset(algBannerSrc, 'ALG_PRINT_Banner.png')}
                className="studio-btn-secondary h-8 px-3 text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>تحميل خلفية البانر PNG</span>
              </button>
            </div>

            {/* Supplied banner artwork, shown without any overlaid logo/title. */}
            <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-[#021135]">
              <img
                src={algBannerSrc}
                alt="ALG PRINT — محطة الطباعة المباشرة"
                className="block w-full h-auto"
              />
              <div
                className="absolute top-0 inset-x-0 h-[3px]"
                style={{
                  background:
                    'linear-gradient(90deg, #38bdf8 0%, #c084fc 50%, #f5c542 100%)',
                }}
              />
            </div>
            <p
              className="text-center text-[12px] font-bold"
              style={{ color: 'var(--ink-secondary)' }}
            >
              محطة الطباعة المباشرة
            </p>

            {/* Raw Panoramic Artwork Strip */}
            <div className="studio-card p-2">
              <div
                className="text-[10.5px] font-bold mb-1.5 px-1"
                style={{ color: 'var(--ink-muted)' }}
              >
                الخلفية البانورامية الأصلية (تتناسق ألوانها تلقائياً مع الـ 5 ثيمات):
              </div>
              <img
                src={algBannerSrc}
                alt="خلفية البانر"
                className="w-full h-24 sm:h-32 object-cover rounded-xl border border-white/10"
              />
            </div>
          </section>

          {/* 2. Logo & Windows EXE Icon Showcase */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3
                  className="text-[14px] font-extrabold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  2. أيقونة المثبت وبرنامج الويندوز (EXE Icon)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadAsset(algIconSrc, 'ALG_PRINT_Icon.png')}
                className="studio-btn-primary h-8 px-3.5 text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل أيقونة المثبت PNG</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Large Close-up */}
              <div className="rounded-2xl p-5 flex flex-col items-center justify-center gap-3 bg-[#060d1b] border border-white/15">
                <div className="w-36 h-36 rounded-[30px] overflow-hidden border border-[#f5c542]/45 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
                  <img
                    src={algIconSrc}
                    alt="ALG PRINT Installer Icon"
                    className="w-full h-full object-contain p-1"
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-300">
                  على خلفية داكنة (Dark / Royal)
                </span>
              </div>

              {/* Light Background Mockup */}
              <div className="rounded-2xl p-5 flex flex-col items-center justify-center gap-3 bg-[#f1f5f9] border border-slate-300">
                <div className="w-36 h-36 rounded-[30px] overflow-hidden border border-slate-300 shadow-[0_14px_34px_rgba(15,23,42,0.22)]">
                  <img
                    src={algIconSrc}
                    alt="ALG PRINT Logo Light"
                    className="w-full h-full object-contain p-1"
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-700">
                  على خلفية فاتحة (Light / Press)
                </span>
              </div>

              {/* Windows Desktop Shortcut Mockup */}
              <div
                className="rounded-2xl p-5 flex flex-col items-center justify-center gap-3 border border-white/15"
                style={{
                  background:
                    'linear-gradient(145deg, #1d4ed8 0%, #0f172a 62%, #064e3b 100%)',
                }}
              >
                <div className="flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-xl border border-white/30">
                    <img
                      src={algIconSrc}
                      alt="Windows Desktop Shortcut"
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <span
                    dir="ltr"
                    className="text-[11px] font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
                  >
                    ALG PRINT.exe
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/45 border border-white/15">
                  <div className="w-6 h-6 rounded-md overflow-hidden">
                    <img
                      src={algIconSrc}
                      alt=""
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-200">
                    شكل الأيقونة في شريط المهام
                  </span>
                </div>
                <span className="text-[10.5px] font-bold text-sky-100/90">
                  تتحول تلقائياً لـ icon.ico في GitHub Actions
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
