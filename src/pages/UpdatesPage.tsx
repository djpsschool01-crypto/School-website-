import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { ArrowLeft, Bell, ExternalLink, RefreshCw, Search, Inbox } from 'lucide-react';
import { fetchNotices } from '../services/schoolService';
import { humanizeFirestoreError } from '../lib/firebase';
import { formatIndianDate, safeExternalUrl } from '../lib/sanitize';
import type { NoticeRecord, RoutePath } from '../types/school';

interface UpdatesPageProps {
  navigate: (to: RoutePath) => void;
}

export const UpdatesPage: React.FC<UpdatesPageProps> = ({ navigate }) => {
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchNotices(60);
      setNotices(data);
    } catch (err) {
      setErrorMsg(humanizeFirestoreError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notices;
    return notices.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q)
    );
  }, [notices, search]);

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

      <header className="border-b border-[var(--border-hairline)] pb-8 text-center">
        <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
          Live Notice Board
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
          Official <span className="text-[var(--accent-gold)]">Notices &amp; Updates</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
          Announcements published live from the school office portal.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notices..."
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
            >
              <div className="h-5 w-2/3 rounded bg-[var(--bg-elevated)]" />
              <div className="mt-3 h-4 w-full rounded bg-[var(--bg-elevated)]" />
              <div className="mt-2 h-4 w-4/5 rounded bg-[var(--bg-elevated)]" />
            </div>
          ))
        ) : errorMsg ? (
          <div className="rounded-xl border border-rose-500/35 bg-[var(--bg-surface)] p-8 text-center">
            <p className="text-sm text-rose-500">{errorMsg}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 text-sm font-semibold text-[var(--accent-gold-contrast)]"
            >
              Try Again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
            <Inbox className="mx-auto mb-3 h-9 w-9 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              {search ? 'No notices match your search.' : 'No new notices available at the moment.'}
            </p>
          </div>
        ) : (
          filtered.map((notice) => (
            <article
              key={notice.id}
              className="animate-fade-up rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 transition hover:border-[var(--border-accent)]"
            >
              <div className="flex items-start gap-3">
                <Bell className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {notice.title}
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                    {notice.description}
                  </p>
                  {notice.link && (
                    <a
                      href={safeExternalUrl(notice.link)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-gold)] transition hover:underline underline-offset-4"
                    >
                      View Document / Link
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
                    <span className="font-mono-nums">{formatIndianDate(notice.timestampMs)}</span>
                    <span>{notice.category || 'Official Notice'} · By Admin (DJPS)</span>
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
