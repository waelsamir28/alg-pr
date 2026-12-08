import React from 'react';
import { Download, Image as ImageIcon, Monitor, Sparkles, X } from 'lucide-react';
import { BrandMark, algBannerSrc, algLogoSrc } from './BrandMark';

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
                معرض الهوية البصرية — اللوجو والبانر الرئيسي
              </h2>
              <p className="text-[11px] studio-panel-sub">
                تصميم حصري عالي الدقة لبرنامج ALG | PRINT Desktop (وأيقونة ملف التثبيت EXE)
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

            {/* Live Composed Banner Card */}
            <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl min-h-[168px] sm:min-h-[196px] flex items-center">
              <img
                src={algBannerSrc}
                alt="ALG PRINT Banner Artwork"
                className="absolute inset-0 w-full h-full object-cover object-left"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(6,12,26,0.22) 0%, rgba(8,18,38,0.68) 54%, rgba(5,10,22,0.92) 100%)',
                }}
              />
              <div
                className="absolute top-0 inset-x-0 h-[3px]"
                style={{
                  background:
                    'linear-gradient(90deg, #38bdf8 0%, #c084fc 50%, #f5c542 100%)',
                }}
              />
              <div className="relative z-10 w-full px-6 sm:px-9 py-6 flex flex-col sm:flex-row items-center sm:items-center gap-5">
                <BrandMark size="xl" className="w-24 h-24 sm:w-28 sm:h-28 rounded-[24px]" />
                <div className="text-center sm:text-right">
                  <div
                    dir="ltr"
                    className="inline-flex items-center gap-3 text-3xl sm:text-5xl font-black tracking-tight text-white"
                  >
                    <span>ALG</span>
                    <span className="inline-block w-[3.5px] h-8 sm:h-10 rounded-full bg-[#f5c542]" />
                    <span className="text-[#f5c542]">PRINT</span>
                  </div>
                  <p className="mt-1.5 text-sm sm:text-base font-bold text-slate-100">
                    محطة الطباعة المباشرة والتجميع السريع لويندوز — Desktop Pro
                  </p>
                  <p className="mt-1 text-[11.5px] text-sky-200/90 font-semibold">
                    PDF • Word • Excel • PowerPoint • Booklet • Direct Fast Print
                  </p>
                </div>
              </div>
            </div>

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
                  2. تصميم اللوجو وأيقونة برنامج الويندوز (EXE Icon)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadAsset(algLogoSrc, 'ALG_PRINT_Logo.png')}
                className="studio-btn-primary h-8 px-3.5 text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل اللوجو PNG</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Large Close-up */}
              <div className="rounded-2xl p-5 flex flex-col items-center justify-center gap-3 bg-[#060d1b] border border-white/15">
                <div className="w-36 h-36 rounded-[30px] overflow-hidden border border-[#f5c542]/45 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
                  <img
                    src={algLogoSrc}
                    alt="ALG PRINT Logo Close-up"
                    className="w-full h-full object-cover scale-[1.14]"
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
                    src={algLogoSrc}
                    alt="ALG PRINT Logo Light"
                    className="w-full h-full object-cover scale-[1.14]"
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
                      src={algLogoSrc}
                      alt="Windows Desktop Shortcut"
                      className="w-full h-full object-cover scale-[1.14]"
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
                      src={algLogoSrc}
                      alt=""
                      className="w-full h-full object-cover scale-[1.14]"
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
