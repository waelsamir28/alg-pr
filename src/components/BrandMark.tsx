import React from 'react';
import algLogoSrc from '../assets/alg-logo.png';
import algIconSrc from '../assets/alg-icon.png';
import algBannerSrc from '../assets/alg-banner-wide.png';

export { algLogoSrc, algIconSrc, algBannerSrc };

interface BrandMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  glow?: boolean;
  onClick?: () => void;
  title?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'md',
  className = '',
  glow = true,
  onClick,
  title,
}) => {
  const dims =
    size === 'xl'
      ? 'w-28 h-28 rounded-[26px]'
      : size === 'lg'
        ? 'w-20 h-20 rounded-[20px]'
        : size === 'md'
          ? 'w-14 h-14 sm:w-16 sm:h-16 rounded-[16px]'
          : size === 'sm'
            ? 'w-10 h-10 rounded-[11px]'
            : 'w-8 h-8 rounded-[9px]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden select-none border border-white/25 bg-[#081224] ${dims} ${
        onClick
          ? 'cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95'
          : ''
      } ${className}`}
      style={{
        boxShadow: glow
          ? '0 0 0 1px rgba(245, 197, 66, 0.35), 0 8px 26px rgba(0, 0, 0, 0.45), var(--accent-glow)'
          : '0 6px 18px rgba(0, 0, 0, 0.35)',
      }}
    >
      <img
        src={algLogoSrc}
        alt="ALG PRINT Logo"
        draggable={false}
        className="w-full h-full object-cover scale-[1.14] select-none pointer-events-none"
      />
      {/* Subtle glossy studio rim highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          background:
            'linear-gradient(155deg, rgba(255,255,255,0.22) 0%, transparent 40%, rgba(0,0,0,0.2) 100%)',
        }}
      />
    </Tag>
  );
};
