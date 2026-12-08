import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowDownLeft, ArrowLeft, ArrowRight, KeyRound, Loader2, MessageCircle, ShieldCheck, Wand2 } from 'lucide-react';
import type { ActivationMode } from '../hooks/useActivation';
import type { FullscreenMode } from '../hooks/useFullscreen';
import type { LicenseState, ThemeId } from '../types/print';
import { getThemeMeta } from '../themes/themes';
import { verifyActivationPassword } from '../utils/security';
import { BrandMark } from './BrandMark';
import { EntryBackdrop, EntryCredits, EntryWordmark } from './EntryBrand';
import { FullscreenButton } from './FullscreenButton';

interface PasswordGateProps {
  mode: ActivationMode;
  themeId: ThemeId;
  fullscreenMode: FullscreenMode;
  onToggleFullscreen: () => void;
  onCycleTheme: () => void;
  onUnlocked: (license: LicenseState) => void;
  onExpired: () => void;
  onBack?: () => void;
}

const whatsappUrl = 'https://wa.me/201222355769?text=' +
  encodeURIComponent('السلام عليكم، أريد طلب كود تفعيل برنامج ALG | PRINT مدى الحياة.');

export function PasswordGate({
  mode,
  themeId,
  fullscreenMode,
  onToggleFullscreen,
  onCycleTheme,
  onUnlocked,
  onExpired,
  onBack,
}: PasswordGateProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const lifetimeOnly = mode !== 'initial';
  const fieldLabel = lifetimeOnly ? 'كود التفعيل' : 'كلمة مرور التشغيل';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) return;
    if (!code.trim()) {
      setError(lifetimeOnly ? 'أدخل كود التفعيل أولاً.' : 'أدخل كلمة مرور التشغيل أولاً.');
      return;
    }

    setError(null);
    setChecking(true);
    try {
      const result = await verifyActivationPassword(code, lifetimeOnly);
      setCode('');
      if (result.valid) {
        onUnlocked(result.license);
      } else if (result.reason === 'trial-expired') {
        onExpired();
      } else {
        setError(lifetimeOnly ? 'الكود غير صحيح. تأكد من كود التفعيل مدى الحياة.' : 'كلمة المرور غير صحيحة. حاول مرة أخرى.');
      }
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className={`entry-screen${fullscreenMode === 'expanded' ? ' entry-screen--expanded' : ''}`}>
      <EntryBackdrop />
      <header className="entry-bar">
        <div className="entry-bar-brand">
          <BrandMark size="xs" glow={false} />
          <span>محطة الطباعة</span>
        </div>
        <div className="entry-bar-actions">
          <button
            type="button"
            className="entry-theme-button"
            onClick={onCycleTheme}
            aria-label="تغيير المظهر"
            title={`الثيم الحالي: ${getThemeMeta(themeId).name}`}
          >
            <Wand2 size={15} aria-hidden="true" />
            <span>المظهر</span>
          </button>
          <FullscreenButton mode={fullscreenMode} onToggle={onToggleFullscreen} compact />
        </div>
      </header>

      <main className="entry-content">
        <div className="activation-content">
          <EntryWordmark />
          <p className="entry-kicker">محطة الطباعة الاحترافية</p>

          <div className="activation-intro">
            <h1>تفعيل البرنامج{lifetimeOnly && <> <span className="whitespace-nowrap">مدى الحياة</span></>}</h1>
            {mode === 'expired' ? (
              <p className="entry-expired" role="status">انتهت الفترة التجريبية بعد 7 أيام. فعّل البرنامج لمتابعة عملك.</p>
            ) : (
              <p>{lifetimeOnly ? 'أدخل كود التفعيل للانتقال إلى النسخة الكاملة.' : 'ابدأ النسخة التجريبية لمدة 7 أيام، أو فعّل البرنامج مدى الحياة.'}</p>
            )}
          </div>

          <form className="activation-form" onSubmit={handleSubmit} autoComplete="off" noValidate>
            <div>
              <label htmlFor="alg-activation-code">{fieldLabel}</label>
              <div className="activation-field">
                <KeyRound size={16} className="activation-field-icon" aria-hidden="true" />
                <input
                  id="alg-activation-code"
                  type="password"
                  dir="ltr"
                  value={code}
                  required
                  placeholder={lifetimeOnly ? 'أدخل كود التفعيل' : 'أدخل كلمة مرور التشغيل'}
                  onChange={(event) => {
                    setCode(event.target.value);
                    setError(null);
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'activation-error' : undefined}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={64}
                  readOnly={checking}
                  autoFocus={mode === 'upgrade'}
                />
              </div>
            </div>

            {error && (
              <div id="activation-error" role="alert" className="activation-error">
                <AlertCircle size={15} aria-hidden="true" />
                {error}
              </div>
            )}

            <button type="submit" className="activation-submit" disabled={checking}>
              {checking ? 'جاري التحقق...' : lifetimeOnly ? 'تفعيل مدى الحياة' : 'تفعيل وفتح البرنامج'}
              {checking ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <ArrowLeft size={17} aria-hidden="true" />}
            </button>
          </form>

          <a className="activation-support" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={20} aria-hidden="true" />
            <span>
              اطلب كود التفعيل عبر واتساب
              <small dir="ltr">01222355769</small>
            </span>
            <ArrowDownLeft size={16} className="support-arrow" aria-hidden="true" />
          </a>

          {onBack && (
            <button type="button" className="activation-back" onClick={onBack} disabled={checking}>
              <ArrowRight size={15} aria-hidden="true" />
              العودة إلى النسخة التجريبية
            </button>
          )}
        </div>
      </main>

      <footer className="entry-footer">
        <EntryCredits />
        <span className="entry-offline"><ShieldCheck size={14} aria-hidden="true" /> التحقق محلي على جهازك</span>
      </footer>
    </div>
  );
}