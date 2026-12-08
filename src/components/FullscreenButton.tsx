import { Maximize, Minimize } from 'lucide-react';
import type { FullscreenMode } from '../hooks/useFullscreen';

interface FullscreenButtonProps {
  mode: FullscreenMode;
  onToggle: () => void;
  compact?: boolean;
}

export function FullscreenButton({ mode, onToggle, compact = false }: FullscreenButtonProps) {
  const active = mode !== 'windowed';
  const label = mode === 'expanded'
    ? 'إنهاء العرض الموسّع'
    : active ? 'الخروج من ملء الشاشة' : 'ملء الشاشة';
  const Icon = active ? Minimize : Maximize;

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`window-mode-button${compact ? ' window-mode-button--compact' : ''}`}
      aria-label={label}
      aria-pressed={active}
      aria-keyshortcuts="F11"
      title={`${label} (F11)`}
    >
      <Icon size={16} aria-hidden="true" />
      {!compact && <span>{label}</span>}
    </button>
  );
}