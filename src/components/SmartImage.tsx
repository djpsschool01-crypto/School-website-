import React, { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { safeExternalUrl } from '../lib/sanitize';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
  objectPosition?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
  objectPosition = 'center',
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = safeExternalUrl(src, '');

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!safeSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--bg-elevated)] text-[var(--text-muted)] ${className}`}
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(212,175,55,0.14), transparent 55%), linear-gradient(135deg, var(--bg-surface), var(--bg-elevated))',
        }}
      >
        <ImageIcon className="h-6 w-6 text-[var(--accent-gold)] opacity-80" strokeWidth={1.5} />
        <span className="max-w-[85%] truncate text-center text-xs tracking-wide text-[var(--text-secondary)]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={{ objectPosition }}
    />
  );
};
