import { useCallback, useEffect, useState } from 'react';
import type { LicenseState } from '../types/print';
import { clearLicense, loadActiveLicense } from '../utils/security';

export type ActivationMode = 'initial' | 'upgrade' | 'expired';

type ActivationState =
  | { stage: 'splash' }
  | { stage: 'gate'; mode: 'initial' | 'expired' }
  | { stage: 'workspace'; license: LicenseState }
  | { stage: 'upgrade'; license: LicenseState };

const DAY_MS = 24 * 60 * 60 * 1000;
const expiredGate = { stage: 'gate', mode: 'expired' } as const;
const hasExpired = (license: LicenseState) =>
  license.type === 'trial' && (license.expiresAt ?? 0) <= Date.now();

export function useActivation() {
  const [state, setState] = useState<ActivationState>({ stage: 'splash' });
  const [trialDays, setTrialDays] = useState(0);
  const trialDeadline = 'license' in state && state.license.type === 'trial'
    ? state.license.expiresAt
    : undefined;

  const finishSplash = useCallback(() => {
    const { license, expired } = loadActiveLicense();
    setState(license ? { stage: 'workspace', license } : { stage: 'gate', mode: expired ? 'expired' : 'initial' });
  }, []);

  const activate = useCallback((license: LicenseState) => {
    setState(hasExpired(license) ? expiredGate : { stage: 'workspace', license });
  }, []);

  const openUpgrade = useCallback(() => {
    setState((current) => current.stage === 'workspace' && current.license.type === 'trial'
      ? hasExpired(current.license) ? expiredGate : { ...current, stage: 'upgrade' }
      : current);
  }, []);

  const closeUpgrade = useCallback(() => {
    setState((current) => current.stage === 'upgrade'
      ? hasExpired(current.license) ? expiredGate : { ...current, stage: 'workspace' }
      : current);
  }, []);

  const lock = useCallback(() => {
    clearLicense();
    const { expired } = loadActiveLicense();
    setState({ stage: 'gate', mode: expired ? 'expired' : 'initial' });
  }, []);

  const showExpired = useCallback(() => setState(expiredGate), []);

  const canUseWorkspace = useCallback(() => {
    if (state.stage !== 'workspace') return false;
    if (hasExpired(state.license)) {
      showExpired();
      return false;
    }
    return true;
  }, [state, showExpired]);

  useEffect(() => {
    if (trialDeadline === undefined) return;
    let timer: number | undefined;

    const checkTime = () => {
      window.clearTimeout(timer);
      const msLeft = trialDeadline - Date.now();
      if (msLeft <= 0) {
        setState((current) => 'license' in current && current.license.type === 'trial' &&
          current.license.expiresAt === trialDeadline ? expiredGate : current);
        return;
      }

      setTrialDays(Math.ceil(msLeft / DAY_MS));
      // Re-check the wall clock on resume or clock changes, as well as at the actual deadline.
      timer = window.setTimeout(checkTime, Math.min(msLeft % DAY_MS || DAY_MS, 60_000));
    };

    checkTime();
    window.addEventListener('focus', checkTime);
    document.addEventListener('visibilitychange', checkTime);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', checkTime);
      document.removeEventListener('visibilitychange', checkTime);
    };
  }, [trialDeadline]);

  return { state, trialDays, finishSplash, activate, openUpgrade, closeUpgrade, showExpired, canUseWorkspace, lock };
}