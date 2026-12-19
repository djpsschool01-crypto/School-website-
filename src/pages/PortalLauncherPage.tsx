import React from 'react';
import { ArrowLeft, CloudDownload, Laptop, Globe, ExternalLink } from 'lucide-react';
import { PORTAL_CARDS } from '../data/defaultSiteData';
import type { RoutePath } from '../types/school';

interface PortalLauncherPageProps {
  portal: 'digilocker' | 'pariksha' | 'cbse';
  navigate: (to: RoutePath) => void;
}

export const PortalLauncherPage: React.FC<PortalLauncherPageProps> = ({ portal, navigate }) => {
  const data = PORTAL_CARDS[portal];
  const Icon = portal === 'digilocker' ? CloudDownload : portal === 'pariksha' ? Laptop : Globe;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-8 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--accent-gold)] transition hover:underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      {/* Academic Switcher Strip */}
      <div className="mb-10 flex flex-wrap justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5">
        {[
          { label: 'CBSE Papers', path: '/papers' as RoutePath },
          { label: 'CBSE Curricular', path: '/curricular' as RoutePath },
          { label: 'NCERT E-Books', path: '/ebook' as RoutePath },
          { label: 'DigiLocker', path: '/digilocker' as RoutePath },
          { label: 'Pariksha Sangam', path: '/pariksha' as RoutePath },
          { label: 'CBSE Official', path: '/cbse' as RoutePath },
        ].map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => navigate(item.path)}
            className={`min-h-[38px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition ${
              item.path === `/${portal}`
                ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-xl rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-6 py-12 text-center sm:px-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border-accent)] text-[var(--accent-gold)]">
          <Icon className="h-8 w-8" />
        </div>
        <p className="mt-5 text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
          {data.eyebrow}
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-[var(--text-primary)]">
          {data.title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          {data.description}
        </p>
        <a
          href={data.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-7 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)]"
        >
          {data.ctaLabel}
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
};
