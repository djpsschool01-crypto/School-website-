import React from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DjpsRobotAvatar } from '../components/DjpsRobotAvatar';
import { safeExternalUrl } from '../lib/sanitize';
import type { RoutePath } from '../types/school';

interface JarvisPageProps {
  navigate: (to: RoutePath) => void;
}

export const JarvisPage: React.FC<JarvisPageProps> = ({ navigate }) => {
  const { siteConfig, lang } = useApp();
  const isHi = lang === 'hi';
  const safeUrl = safeExternalUrl(siteConfig.jarvisUrl, 'https://jarvis.ashutoshsingh.online?source=djps');

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-[var(--bg-canvas)]">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            {isHi ? 'होम' : 'Back'}
          </button>
          <div className="flex items-center gap-2.5">
            <DjpsRobotAvatar size="header" />
            <div>
              <h1 className="font-display text-base font-bold leading-tight text-[var(--text-primary)] sm:text-lg">
                {isHi ? 'DJPS सहायक बॉट' : 'DJPS Bot'}
              </h1>
              <p className="hidden text-xs text-[var(--text-muted)] sm:block">
                {isHi
                  ? 'प्रवेश, सूचनाओं और स्कूल से जुड़ी त्वरित मदद'
                  : `Quick help with notices, admissions & campus info at ${siteConfig.shortName}`}
              </p>
            </div>
          </div>
        </div>
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-hairline)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
        >
          {isHi ? 'नई विंडो में खोलें' : 'Open in new tab'}
          <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
        </a>
      </div>

      <div className="min-h-0 flex-1 bg-[#050508]">
        <iframe
          src={safeUrl}
          title="DJPS Bot"
          allow="microphone; camera"
          allowFullScreen
          loading="eager"
          className="block h-full w-full border-0"
        />
      </div>
    </div>
  );
};
