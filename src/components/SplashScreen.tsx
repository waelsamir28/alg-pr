import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';
import { EntryBackdrop, EntryCredits, EntryWordmark } from './EntryBrand';

interface SplashScreenProps {
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 2500;

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let done = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / SPLASH_DURATION_MS);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!done) {
        done = true;
        onComplete();
      }
    };

    rafId = requestAnimationFrame(tick);
    const safetyTimer = window.setTimeout(() => {
      if (!done) {
        done = true;
        onComplete();
      }
    }, SPLASH_DURATION_MS + 120);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
    };
  }, [onComplete]);

  const statusText = progress < 68 ? 'جاري تهيئة محطة الطباعة' : 'جاري التحقق من الترخيص';

  return (
    <div className="entry-screen entry-splash">
      <EntryBackdrop />
      <main className="entry-splash-body">
        <div className="entry-splash-brand">
          <div className="entry-splash-mark"><BrandMark size="xl" /></div>
          <EntryWordmark />
          <p className="entry-kicker">محطة الطباعة الاحترافية</p>
        </div>
        <div className="splash-progress">
          <div
            className="splash-track"
            role="progressbar"
            aria-label="تحميل البرنامج"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="splash-fill" style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <div className="splash-status"><span>{statusText}</span><b dir="ltr">{progress}%</b></div>
        </div>
      </main>
      <footer className="entry-footer"><EntryCredits /></footer>
    </div>
  );
}
