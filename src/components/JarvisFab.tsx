import React from 'react';
import { useApp } from '../context/AppContext';
import { DjpsRobotAvatar } from './DjpsRobotAvatar';
import type { RoutePath } from '../types/school';

interface JarvisFabProps {
  route: RoutePath;
  navigate: (to: RoutePath) => void;
}

export const JarvisFab: React.FC<JarvisFabProps> = ({ route, navigate }) => {
  const { siteConfig, lang } = useApp();
  if (!siteConfig.jarvisEnabled || route === '/djps-bot' || route === '/dashboard') {
    return null;
  }

  const label = lang === 'hi' ? 'DJPS बॉट से पूछें' : 'Ask DJPS Bot';

  return (
    <button
      type="button"
      onClick={() => navigate('/djps-bot')}
      aria-label={label}
      title={label}
      className="group fixed bottom-4 right-3 z-[850] flex items-end gap-2 bg-transparent p-1 focus-visible:outline-none sm:bottom-5 sm:right-5"
    >
      <span className="pointer-events-none mb-7 hidden translate-x-1 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] opacity-0 shadow-md transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 sm:inline-block">
        {label}
      </span>
      <span className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-x-2 bottom-2 h-6 rounded-full bg-[var(--accent-gold)]/20 blur-md transition-opacity duration-200 group-hover:opacity-100"
        />
        <DjpsRobotAvatar size="fab" interactive />
      </span>
    </button>
  );
};
